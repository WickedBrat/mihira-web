// Offline-first sync of Ask, Narad and guide data with the signed-in account (F3).
//
// The phone stays the source of what is shown: saving and showing never wait on the network. This
// engine runs at sign-in, at app start, shortly after a change, and when the app comes back to the
// foreground, and retries with back-off after a failure. Each round sends what the account doesn't
// have yet (new items, saved-passage removals, clears, newer single values), then merges the
// account copy back into the phone with the same rules as the server:
//   - lists: union by id, no duplicates, ordered by creation time, trimmed to the phone's caps
//   - single values (guide, ask context, mode, Narad context): newest change wins
//   - a clear removes everything created before it, here and on every other phone
// What is still unsent survives restarts (lib/historyLedger.ts). Data created while signed out moves
// into the account at sign-in. At sign-out the account's unsent changes are set aside for that
// account only and the phone's copy is cleared.

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  HISTORY_CAPS,
  HISTORY_COLLECTIONS,
  HISTORY_VALUE_KEYS,
  mergeItems,
  mergeValue,
  type HistoryCollection,
  type HistorySnapshot,
  type HistorySyncRequest,
  type HistoryValueKey,
  type SyncItem,
  type SyncValue,
} from '@core/history/sync';
import { apiFetch } from '@/lib/apiFetch';
import { getOptionalAuthHeaders } from '@/lib/authHeaders';
import {
  LOCAL_OWNER,
  emptyLedger,
  getHistoryOwner,
  onHistoryChanged,
  readLedger,
  removeLedger,
  serialized,
  setHistoryOwner,
  withoutChangeTracking,
  writeLedger,
  type HistoryLedger,
} from '@/lib/historyLedger';

// Where each piece lives on the phone (the keys the storage modules already use).
export const COLLECTION_STORAGE_KEYS: Record<HistoryCollection, string> = {
  ask_messages: 'ask_v2_messages',
  ask_history: 'ask_v2_history',
  saved_passages: 'ask_v2_saved_passages',
  narad_messages: 'narad_messages',
  narad_history: 'narad_history',
  ask_chats: 'ask_v2_chats',
};

const VALUE_STORAGE: Record<HistoryValueKey, { key: string; json: boolean }> = {
  ask_context: { key: 'ask_v2_context', json: true },
  ask_mode: { key: 'ask_v2_mode', json: false },
  narad_context: { key: 'narad_context', json: true },
  guide: { key: '@aksha/guide', json: false },
};

const PENDING_PREFIX = '@mihira/history-pending:v1:';
const EPOCH = '1970-01-01T00:00:00.000Z';

type Payload = Record<string, unknown>;
export type HistoryTransport = (request: HistorySyncRequest) => Promise<HistorySnapshot>;

// ── Ids and times for stored items ────────────────────────────────────────────────────────────

function fnv1a(text: string, seed: number): string {
  let hash = seed >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(36);
}

/** Stable id for items stored without one (Ask and Narad history entries). */
export function contentId(payload: unknown): string {
  const text = JSON.stringify(payload);
  return `h-${fnv1a(text, 2166136261)}${fnv1a(text, 3141592653)}`;
}

function itemIdOf(collection: HistoryCollection, payload: Payload): string {
  if (collection === 'ask_messages' || collection === 'narad_messages' || collection === 'ask_chats') {
    if (typeof payload.id === 'string' && payload.id) return payload.id;
  }
  if (collection === 'saved_passages') {
    const sourceId = (payload.source as { id?: unknown } | undefined)?.id;
    if (typeof sourceId === 'string' && sourceId) return sourceId;
  }
  return contentId(payload);
}

function isoOrNull(value: unknown): string | null {
  if (typeof value !== 'string' && !(value instanceof Date)) return null;
  const time = new Date(value as string).getTime();
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

function ownTimeOf(collection: HistoryCollection, payload: Payload): string | null {
  if (collection === 'saved_passages') return isoOrNull(payload.savedAt);
  if (collection === 'ask_chats') return isoOrNull(payload.archivedAt);
  if (collection === 'ask_messages' || collection === 'narad_messages') return isoOrNull(payload.timestamp);
  return null;
}

// ── Reading and writing the phone's copy ──────────────────────────────────────────────────────

async function readList(collection: HistoryCollection): Promise<Payload[]> {
  try {
    const raw = await AsyncStorage.getItem(COLLECTION_STORAGE_KEYS[collection]);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed.filter((p) => p && typeof p === 'object') as Payload[]) : [];
  } catch {
    return [];
  }
}

async function writeList(collection: HistoryCollection, payloads: unknown[]): Promise<void> {
  if (payloads.length === 0) await AsyncStorage.removeItem(COLLECTION_STORAGE_KEYS[collection]);
  else await AsyncStorage.setItem(COLLECTION_STORAGE_KEYS[collection], JSON.stringify(payloads));
}

async function readValue(key: HistoryValueKey): Promise<unknown | undefined> {
  const { key: storageKey, json } = VALUE_STORAGE[key];
  try {
    const raw = await AsyncStorage.getItem(storageKey);
    if (raw === null) return undefined;
    return json ? JSON.parse(raw) : raw;
  } catch {
    return undefined;
  }
}

async function writeValue(key: HistoryValueKey, value: unknown): Promise<void> {
  const { key: storageKey, json } = VALUE_STORAGE[key];
  if (value === null || value === undefined) await AsyncStorage.removeItem(storageKey);
  else await AsyncStorage.setItem(storageKey, json ? JSON.stringify(value) : String(value));
}

/** The phone's items as sync items. Items without a time of their own get the first time seen. */
async function readLocalItems(collection: HistoryCollection, ledger: HistoryLedger, now: Date): Promise<SyncItem<Payload>[]> {
  const payloads = await readList(collection);
  return payloads.map((payload, index) => {
    const id = itemIdOf(collection, payload);
    let createdAt = ownTimeOf(collection, payload) ?? ledger.firstSeen[id];
    if (!createdAt) {
      // Keep the stored order for entries first seen together.
      createdAt = new Date(now.getTime() + index).toISOString();
      ledger.firstSeen[id] = createdAt;
    }
    return { id, payload, createdAt };
  });
}

// ── Building a request, and keeping requests for later ────────────────────────────────────────

function mergeRequests(a: HistorySyncRequest, b: HistorySyncRequest): HistorySyncRequest {
  const merged: HistorySyncRequest = { items: {}, values: {}, clears: {} };
  for (const collection of HISTORY_COLLECTIONS) {
    const byId = new Map<string, SyncItem>();
    for (const item of [...(a.items?.[collection] ?? []), ...(b.items?.[collection] ?? [])]) {
      const existing = byId.get(item.id);
      byId.set(item.id, existing?.deletedAt ? existing : item);
    }
    if (byId.size) merged.items![collection] = [...byId.values()];
    const clears = [a.clears?.[collection], b.clears?.[collection]].filter(Boolean) as string[];
    if (clears.length) merged.clears![collection] = clears.sort().at(-1)!;
  }
  for (const key of HISTORY_VALUE_KEYS) {
    const value = mergeValue(a.values?.[key], b.values?.[key]);
    if (value) merged.values![key] = value;
  }
  return merged;
}

function isEmptyRequest(request: HistorySyncRequest): boolean {
  return (
    !Object.values(request.items ?? {}).some((list) => list && list.length) &&
    !Object.keys(request.values ?? {}).length &&
    !Object.keys(request.clears ?? {}).length
  );
}

async function readPending(owner: string): Promise<HistorySyncRequest> {
  try {
    const raw = await AsyncStorage.getItem(`${PENDING_PREFIX}${owner}`);
    return raw ? (JSON.parse(raw) as HistorySyncRequest) : {};
  } catch {
    return {};
  }
}

async function writePending(owner: string, request: HistorySyncRequest): Promise<void> {
  if (isEmptyRequest(request)) await AsyncStorage.removeItem(`${PENDING_PREFIX}${owner}`);
  else await AsyncStorage.setItem(`${PENDING_PREFIX}${owner}`, JSON.stringify(request));
}

/** Everything on the phone that the owner's account does not have yet. */
async function buildRequest(ledger: HistoryLedger, now: Date): Promise<{ request: HistorySyncRequest; local: Record<HistoryCollection, SyncItem<Payload>[]> }> {
  const request: HistorySyncRequest = { items: {}, values: {}, clears: { ...ledger.pendingClears } };
  const local = {} as Record<HistoryCollection, SyncItem<Payload>[]>;

  for (const collection of HISTORY_COLLECTIONS) {
    const items = await readLocalItems(collection, ledger, now);
    local[collection] = items;
    const synced = new Set(ledger.syncedIds[collection] ?? []);
    const toSend: SyncItem[] = items.filter((item) => !synced.has(item.id));

    const deletes = new Map((ledger.pendingDeletes[collection] ?? []).map((d) => [d.id, d.deletedAt]));
    if (collection === 'saved_passages' || collection === 'ask_chats') {
      // A saved passage or past chat the account has but the phone no longer has was removed here.
      const present = new Set(items.map((item) => item.id));
      for (const id of synced) if (!present.has(id) && !deletes.has(id)) deletes.set(id, now.toISOString());
    }
    for (const [id, deletedAt] of deletes) toSend.push({ id, payload: null, createdAt: deletedAt, deletedAt });

    if (toSend.length) request.items![collection] = toSend;
  }

  for (const key of HISTORY_VALUE_KEYS) {
    const changedAt = ledger.valueChangedAt[key];
    const value = await readValue(key);
    if (value === undefined && !changedAt) continue;
    const effective = changedAt ?? EPOCH;
    if (ledger.valueSyncedAt[key] && ledger.valueSyncedAt[key]! >= effective) continue;
    request.values![key] = { value: value ?? null, changedAt: effective };
  }

  return { request, local };
}

// ── Applying the account copy ─────────────────────────────────────────────────────────────────

async function applySnapshot(owner: string, sent: HistorySyncRequest, snapshot: HistorySnapshot, now: Date): Promise<void> {
  await serialized(async () => {
    const ledger = await readLedger(owner);

    await withoutChangeTracking(async () => {
      for (const collection of HISTORY_COLLECTIONS) {
        const localItems = await readLocalItems(collection, ledger, now);
        const serverItems = (snapshot.items[collection] ?? []) as SyncItem<Payload>[];
        const deleted = (snapshot.deleted[collection] ?? []).map((d) => d.id);
        const pendingClear = ledger.pendingClears[collection];
        const serverClear = snapshot.clears[collection];
        const clearedAt = [pendingClear, serverClear].filter(Boolean).sort().at(-1);

        const merged = mergeItems(localItems, serverItems, {
          cap: HISTORY_CAPS[collection],
          clearedAt,
          deletedIds: deleted,
        });
        for (const item of merged) if (!ownTimeOf(collection, item.payload)) ledger.firstSeen[item.id] = item.createdAt;
        await writeList(collection, merged.map((item) => item.payload));

        ledger.syncedIds[collection] = [...new Set([...serverItems.map((i) => i.id), ...deleted])];
        const sentDeletes = new Set((sent.items?.[collection] ?? []).filter((i) => i.deletedAt).map((i) => i.id));
        ledger.pendingDeletes[collection] = (ledger.pendingDeletes[collection] ?? []).filter(
          (d) => !sentDeletes.has(d.id) && !deleted.includes(d.id)
        );
        if (pendingClear && serverClear && serverClear >= pendingClear) delete ledger.pendingClears[collection];
      }

      for (const key of HISTORY_VALUE_KEYS) {
        const server = snapshot.values[key] as SyncValue | undefined;
        const localValue = await readValue(key);
        const localChangedAt = ledger.valueChangedAt[key] ?? (localValue === undefined ? undefined : EPOCH);
        const local = localChangedAt ? { value: localValue ?? null, changedAt: localChangedAt } : undefined;
        const winner = mergeValue(local, server);
        if (winner && server && winner === server) {
          await writeValue(key, server.value);
          ledger.valueChangedAt[key] = server.changedAt;
        }
        if (server) ledger.valueSyncedAt[key] = server.changedAt;
      }
    });

    await writeLedger(owner, ledger);
  });
}

// ── Updates to screens ────────────────────────────────────────────────────────────────────────

type UpdateListener = () => void;
const updateListeners = new Set<UpdateListener>();

/** Screens reload from storage when the phone's copy changed through sync or sign-out. */
export function onHistoryUpdated(listener: UpdateListener): () => void {
  updateListeners.add(listener);
  return () => updateListeners.delete(listener);
}

function emitUpdated() {
  for (const listener of updateListeners) listener();
}

// ── The engine ────────────────────────────────────────────────────────────────────────────────

const defaultTransport: HistoryTransport = async (request) => {
  const authHeaders = await getOptionalAuthHeaders();
  if (!authHeaders.Authorization) throw new Error('not signed in');
  const response = await apiFetch('/api/history', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify(request),
    timeoutMs: 20000,
  });
  if (!response.ok) throw new Error(`history sync failed: ${response.status}`);
  return (await response.json()) as HistorySnapshot;
};

let transport: HistoryTransport = defaultTransport;
let clock: () => Date = () => new Date();

/** For tests: replace the network call and the clock. */
export function configureHistorySync(options: { transport?: HistoryTransport; now?: () => Date }): void {
  if (options.transport) transport = options.transport;
  if (options.now) clock = options.now;
}

/** Clears local Ask/Narad/guide data (sign-out). */
async function clearLocalHistory(): Promise<void> {
  await withoutChangeTracking(async () => {
    await AsyncStorage.multiRemove([
      ...Object.values(COLLECTION_STORAGE_KEYS),
      ...Object.values(VALUE_STORAGE).map((v) => v.key),
    ]);
  });
}

/** Makes the phone's data belong to `userId`, moving signed-out data into the account. */
async function takeOwnership(userId: string, now: Date): Promise<void> {
  await serialized(async () => {
    const owner = await getHistoryOwner();
    if (owner === userId) return;

    if (owner === LOCAL_OWNER) {
      // Signed-out data moves into the account: nothing of it is synced yet, so all of it goes up.
      const local = await readLedger(LOCAL_OWNER);
      const target = await readLedger(userId);
      const ledger: HistoryLedger = {
        ...emptyLedger(),
        pendingClears: { ...target.pendingClears, ...local.pendingClears },
        valueChangedAt: { ...target.valueChangedAt, ...local.valueChangedAt },
        firstSeen: { ...target.firstSeen, ...local.firstSeen },
      };
      await writeLedger(userId, ledger);
      await removeLedger(LOCAL_OWNER);
    } else {
      // Another account's data is still on the phone (sign-out cleanup never ran). Set its unsent
      // changes aside for that account, and never show or send them under this one.
      const other = await readLedger(owner);
      const { request } = await buildRequest(other, now);
      await writePending(owner, mergeRequests(await readPending(owner), request));
      await removeLedger(owner);
      await clearLocalHistory();
      await writeLedger(userId, emptyLedger());
    }
    await setHistoryOwner(userId);
  });
}

let inFlight: Promise<boolean> | null = null;
let again = false;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let failures = 0;
let currentUserId: string | null = null;

function scheduleRetry() {
  if (retryTimer || !currentUserId) return;
  const delay = Math.min(60000, 2000 * 2 ** Math.min(failures - 1, 5));
  retryTimer = setTimeout(() => {
    retryTimer = null;
    if (currentUserId) void syncHistory(currentUserId);
  }, delay);
}

async function runRound(userId: string): Promise<boolean> {
  const now = clock();
  await takeOwnership(userId, now);

  const { request } = await serialized(async () => {
    const ledger = await readLedger(userId);
    const built = await buildRequest(ledger, now);
    await writeLedger(userId, ledger); // keeps first-seen times
    return built;
  });
  const pending = await readPending(userId);
  const toSend = mergeRequests(pending, request);

  const snapshot = await transport(toSend);

  // Another account may have signed in while the request was out: never apply it to them.
  if ((await getHistoryOwner()) !== userId) return false;
  await applySnapshot(userId, toSend, snapshot, now);
  await writePending(userId, {});
  emitUpdated();
  return true;
}

/**
 * One sync round for the signed-in user (coalesced: a call while one is running runs once more
 * after it). Resolves true when the account and phone are in step; false after a failure, which
 * is retried with back-off. Never throws.
 */
export function syncHistory(userId: string | null): Promise<boolean> {
  currentUserId = userId;
  if (!userId) return Promise.resolve(false);
  if (inFlight) {
    again = true;
    return inFlight;
  }
  inFlight = (async () => {
    let ok = false;
    try {
      do {
        again = false;
        ok = await runRound(userId);
      } while (again && currentUserId === userId);
      failures = 0;
    } catch (error) {
      failures += 1;
      console.warn('[historySync] round failed, will retry', error);
      scheduleRetry();
      ok = false;
    } finally {
      inFlight = null;
    }
    return ok;
  })();
  return inFlight;
}

/**
 * Sign-out: set this account's unsent changes aside for it alone, then clear the phone's Ask,
 * Narad and guide data. They are sent the next time the same account signs in.
 */
export async function prepareHistoryForSignOut(userId: string | null): Promise<void> {
  const now = clock();
  currentUserId = null;
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  await inFlight?.catch(() => undefined);

  await serialized(async () => {
    const owner = await getHistoryOwner();
    const account = userId ?? (owner === LOCAL_OWNER ? null : owner);
    if (account) {
      const ledger = await readLedger(account);
      const { request } = await buildRequest(ledger, now);
      await writePending(account, mergeRequests(await readPending(account), request));
      await removeLedger(account);
    }
    await clearLocalHistory();
    await removeLedger(LOCAL_OWNER);
    await setHistoryOwner(LOCAL_OWNER);
  });
  emitUpdated();
}

/** After a local change, sync soon (debounced). */
let changeTimer: ReturnType<typeof setTimeout> | null = null;
onHistoryChanged(() => {
  if (!currentUserId) return;
  if (changeTimer) clearTimeout(changeTimer);
  changeTimer = setTimeout(() => {
    changeTimer = null;
    if (currentUserId) void syncHistory(currentUserId);
  }, 1500);
});

/** For tests: forget in-memory engine state (timers, current user). */
export function resetHistorySyncForTests(): void {
  if (retryTimer) clearTimeout(retryTimer);
  if (changeTimer) clearTimeout(changeTimer);
  retryTimer = null;
  changeTimer = null;
  inFlight = null;
  again = false;
  failures = 0;
  currentUserId = null;
  transport = defaultTransport;
  clock = () => new Date();
}
