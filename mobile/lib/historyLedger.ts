// What the phone knows about syncing Ask, Narad and guide data (F3), per owner: the signed-in user
// id, or 'local' when signed out. Kept in AsyncStorage so it survives restarts.
//
// Storage modules (askStorage, naradStorage, guideStore) report changes here — a value changed, a
// list was cleared, a saved passage removed — and the sync engine (lib/historySync.ts) reads it to
// decide what to send. This file imports no storage module, so there are no import cycles.

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { HistoryCollection, HistoryValueKey } from '@core/history/sync';

export const LOCAL_OWNER = 'local';
const OWNER_KEY = '@mihira/history-owner:v1';
const LEDGER_PREFIX = '@mihira/history-ledger:v1:';

export interface HistoryLedger {
  /** Item ids the account already has, per collection. */
  syncedIds: Partial<Record<HistoryCollection, string[]>>;
  /** Saved passages removed on this phone and not yet sent. */
  pendingDeletes: Partial<Record<HistoryCollection, { id: string; deletedAt: string }[]>>;
  /** Clears not yet sent (latest per collection). */
  pendingClears: Partial<Record<HistoryCollection, string>>;
  /** When each single value last changed on this phone, and the change the account already has. */
  valueChangedAt: Partial<Record<HistoryValueKey, string>>;
  valueSyncedAt: Partial<Record<HistoryValueKey, string>>;
  /** First time this phone saw an item that has no timestamp of its own (Ask / Narad history). */
  firstSeen: Record<string, string>;
}

export function emptyLedger(): HistoryLedger {
  return { syncedIds: {}, pendingDeletes: {}, pendingClears: {}, valueChangedAt: {}, valueSyncedAt: {}, firstSeen: {} };
}

let queue: Promise<unknown> = Promise.resolve();
/** Ledger reads and writes run one at a time. */
export function serialized<T>(work: () => Promise<T>): Promise<T> {
  const next = queue.then(work, work);
  queue = next.catch(() => undefined);
  return next;
}

export async function getHistoryOwner(): Promise<string> {
  try {
    return (await AsyncStorage.getItem(OWNER_KEY)) ?? LOCAL_OWNER;
  } catch {
    return LOCAL_OWNER;
  }
}

export async function setHistoryOwner(owner: string): Promise<void> {
  await AsyncStorage.setItem(OWNER_KEY, owner);
}

export async function readLedger(owner: string): Promise<HistoryLedger> {
  try {
    const raw = await AsyncStorage.getItem(`${LEDGER_PREFIX}${owner}`);
    return raw ? { ...emptyLedger(), ...(JSON.parse(raw) as Partial<HistoryLedger>) } : emptyLedger();
  } catch {
    return emptyLedger();
  }
}

export async function writeLedger(owner: string, ledger: HistoryLedger): Promise<void> {
  await AsyncStorage.setItem(`${LEDGER_PREFIX}${owner}`, JSON.stringify(ledger));
}

export async function removeLedger(owner: string): Promise<void> {
  await AsyncStorage.removeItem(`${LEDGER_PREFIX}${owner}`);
}

// ── Change notifications from the storage modules ─────────────────────────────────────────────

type ChangeListener = () => void;
const changeListeners = new Set<ChangeListener>();
let silent = 0;

/** The sync engine listens to schedule an upload after a change. */
export function onHistoryChanged(listener: ChangeListener): () => void {
  changeListeners.add(listener);
  return () => changeListeners.delete(listener);
}

/** While the engine writes merged data back, storage writes are not reported as new changes. */
export async function withoutChangeTracking<T>(work: () => Promise<T>): Promise<T> {
  silent += 1;
  try {
    return await work();
  } finally {
    silent -= 1;
  }
}

function notify() {
  if (silent > 0) return;
  for (const listener of changeListeners) listener();
}

async function update(mutator: (ledger: HistoryLedger) => void): Promise<void> {
  if (silent > 0) return;
  await serialized(async () => {
    const owner = await getHistoryOwner();
    const ledger = await readLedger(owner);
    mutator(ledger);
    await writeLedger(owner, ledger);
  }).catch((error) => console.error('[historyLedger] update failed', error));
  notify();
}

/** A list changed (items added or trimmed): nothing to record, the engine diffs; just schedule. */
export function noteHistoryListChanged(): void {
  notify();
}

export function noteHistoryValueChanged(key: HistoryValueKey, at: Date = new Date()): Promise<void> {
  return update((ledger) => {
    ledger.valueChangedAt[key] = at.toISOString();
  });
}

export function noteHistoryCleared(collections: HistoryCollection[], at: Date = new Date()): Promise<void> {
  return update((ledger) => {
    for (const collection of collections) {
      ledger.pendingClears[collection] = at.toISOString();
      ledger.syncedIds[collection] = [];
      ledger.pendingDeletes[collection] = [];
    }
  });
}

export function noteHistoryItemsRemoved(collection: HistoryCollection, ids: string[], at: Date = new Date()): Promise<void> {
  if (!ids.length) return Promise.resolve();
  return update((ledger) => {
    const existing = ledger.pendingDeletes[collection] ?? [];
    const known = new Set(existing.map((d) => d.id));
    ledger.pendingDeletes[collection] = [
      ...existing,
      ...ids.filter((id) => !known.has(id)).map((id) => ({ id, deletedAt: at.toISOString() })),
    ];
  });
}
