// Shared by the app (merging on the phone) and the server route (validation). The authoritative
// merge on the server is the history_sync() database function; these mirror its rules so the
// phone shows the same result offline.

export const HISTORY_COLLECTIONS = ['ask_messages', 'ask_history', 'saved_passages', 'narad_messages', 'narad_history', 'ask_chats'] as const;
export type HistoryCollection = (typeof HISTORY_COLLECTIONS)[number];

export const HISTORY_VALUE_KEYS = ['ask_context', 'ask_mode', 'narad_context', 'guide'] as const;
export type HistoryValueKey = (typeof HISTORY_VALUE_KEYS)[number];

/** The phone's caps; null = uncapped. */
export const HISTORY_CAPS: Record<HistoryCollection, number | null> = {
  ask_messages: 80,
  ask_history: 8,
  saved_passages: null,
  narad_messages: 60,
  narad_history: 5,
  /** Guidance › Past chats: earlier conversations set aside with "New chat". */
  ask_chats: 30,
};

export interface SyncItem<T = unknown> {
  id: string;
  payload: T;
  createdAt: string;
  deletedAt?: string;
}

export interface SyncValue<T = unknown> {
  value: T;
  changedAt: string;
}

export interface HistorySyncRequest {
  clears?: Partial<Record<HistoryCollection, string>>;
  items?: Partial<Record<HistoryCollection, SyncItem[]>>;
  values?: Partial<Record<HistoryValueKey, SyncValue>>;
}

export interface HistorySnapshot {
  items: Partial<Record<HistoryCollection, SyncItem[]>>;
  deleted: Partial<Record<HistoryCollection, { id: string; deletedAt: string }[]>>;
  values: Partial<Record<HistoryValueKey, SyncValue>>;
  clears: Partial<Record<HistoryCollection, string>>;
}

export function isHistoryCollection(value: unknown): value is HistoryCollection {
  return typeof value === 'string' && (HISTORY_COLLECTIONS as readonly string[]).includes(value);
}

export function isHistoryValueKey(value: unknown): value is HistoryValueKey {
  return typeof value === 'string' && (HISTORY_VALUE_KEYS as readonly string[]).includes(value);
}

const time = (iso: string | undefined) => (iso ? new Date(iso).getTime() : Number.NEGATIVE_INFINITY);

/**
 * Union by id, no duplicates, ordered by creation time, trimmed to the cap (newest kept). Items
 * created at or before `clearedAt` and ids in `deletedIds` are dropped.
 */
export function mergeItems<T>(
  a: SyncItem<T>[],
  b: SyncItem<T>[],
  options: { cap?: number | null; clearedAt?: string; deletedIds?: Iterable<string> } = {}
): SyncItem<T>[] {
  const deleted = new Set(options.deletedIds ?? []);
  const cleared = time(options.clearedAt);
  const byId = new Map<string, SyncItem<T>>();
  for (const item of [...a, ...b]) {
    if (!item.id || item.deletedAt || deleted.has(item.id)) continue;
    if (time(item.createdAt) <= cleared) continue;
    if (!byId.has(item.id)) byId.set(item.id, item);
  }
  const sorted = [...byId.values()].sort(
    (x, y) => time(x.createdAt) - time(y.createdAt) || x.id.localeCompare(y.id)
  );
  const cap = options.cap ?? null;
  return cap === null ? sorted : sorted.slice(-cap);
}

/** Newest change wins; equal times keep `a`. */
export function mergeValue<T>(a: SyncValue<T> | undefined, b: SyncValue<T> | undefined): SyncValue<T> | undefined {
  if (!a) return b;
  if (!b) return a;
  return time(b.changedAt) > time(a.changedAt) ? b : a;
}
