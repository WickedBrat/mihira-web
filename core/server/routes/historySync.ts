import { getAuthenticatedSupabaseClient } from '../auth';
import { withTimeout } from '../timeout';
import {
  HISTORY_COLLECTIONS,
  HISTORY_VALUE_KEYS,
  isHistoryCollection,
  isHistoryValueKey,
  type HistorySnapshot,
  type HistorySyncRequest,
} from '../../history/sync';

/**
 * POST history sync (F3). The signed-in phone sends what it has that the account may not
 * (items, single values, clears) and gets back the merged account copy. An empty body just reads.
 * No token: 401. Invalid input: 400. Database unavailable: 503 (the phone keeps its outbox and
 * retries). The merge itself is the history_sync() database function.
 */

const MAX_BODY_BYTES = 2_000_000;
const MAX_ITEMS = 600;

function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

export function validateHistorySyncRequest(body: unknown): { ok: true; request: HistorySyncRequest } | { ok: false; error: string } {
  if (body === null || body === undefined) return { ok: true, request: {} };
  if (typeof body !== 'object' || Array.isArray(body)) return { ok: false, error: 'Body must be a JSON object.' };
  const raw = body as Record<string, unknown>;
  const request: HistorySyncRequest = {};

  if (raw.clears !== undefined) {
    if (typeof raw.clears !== 'object' || raw.clears === null) return { ok: false, error: 'clears must be an object.' };
    request.clears = {};
    for (const [key, value] of Object.entries(raw.clears)) {
      if (!isHistoryCollection(key)) return { ok: false, error: `Unknown collection in clears: ${key}.` };
      if (!isIsoDate(value)) return { ok: false, error: `clears.${key} must be an ISO date.` };
      request.clears[key] = value;
    }
  }

  if (raw.items !== undefined) {
    if (typeof raw.items !== 'object' || raw.items === null) return { ok: false, error: 'items must be an object.' };
    request.items = {};
    let total = 0;
    for (const [key, list] of Object.entries(raw.items)) {
      if (!isHistoryCollection(key)) return { ok: false, error: `Unknown collection in items: ${key}.` };
      if (!Array.isArray(list)) return { ok: false, error: `items.${key} must be an array.` };
      total += list.length;
      for (const item of list) {
        if (!item || typeof item !== 'object') return { ok: false, error: `items.${key} has an invalid item.` };
        const { id, createdAt, deletedAt } = item as Record<string, unknown>;
        if (typeof id !== 'string' || !id || id.length > 200) return { ok: false, error: `items.${key} has an item without a valid id.` };
        if (!isIsoDate(createdAt)) return { ok: false, error: `items.${key}[${id}] needs an ISO createdAt.` };
        if (deletedAt !== undefined && !isIsoDate(deletedAt)) return { ok: false, error: `items.${key}[${id}] has an invalid deletedAt.` };
      }
      request.items[key] = list;
    }
    if (total > MAX_ITEMS) return { ok: false, error: `At most ${MAX_ITEMS} items per request.` };
  }

  if (raw.values !== undefined) {
    if (typeof raw.values !== 'object' || raw.values === null) return { ok: false, error: 'values must be an object.' };
    request.values = {};
    for (const [key, entry] of Object.entries(raw.values)) {
      if (!isHistoryValueKey(key)) return { ok: false, error: `Unknown value key: ${key}.` };
      const changedAt = (entry as Record<string, unknown> | null)?.changedAt;
      if (!isIsoDate(changedAt)) return { ok: false, error: `values.${key} needs an ISO changedAt.` };
      request.values[key] = { value: (entry as { value?: unknown }).value ?? null, changedAt };
    }
  }

  return { ok: true, request };
}

function emptySnapshot(): HistorySnapshot {
  return { items: {}, deleted: {}, values: {}, clears: {} };
}

export async function handleHistorySyncRequest(request: Request): Promise<Response> {
  const auth = await getAuthenticatedSupabaseClient(request).catch(() => null);
  if (!auth) return Response.json({ error: 'Sign in to sync your history.' }, { status: 401 });

  const text = await request.text().catch(() => '');
  if (text.length > MAX_BODY_BYTES) return Response.json({ error: 'Request too large.' }, { status: 413 });

  let body: unknown = null;
  if (text.trim()) {
    try {
      body = JSON.parse(text);
    } catch {
      return Response.json({ error: 'Body must be valid JSON.' }, { status: 400 });
    }
  }

  const validated = validateHistorySyncRequest(body);
  if (!validated.ok) return Response.json({ error: validated.error }, { status: 400 });

  try {
    const { data, error } = await withTimeout(
      auth.supabase.rpc('history_sync', { p_user_id: auth.userId, p_request: validated.request }),
      'history_sync',
      8000
    );
    if (error) throw error;
    const snapshot = { ...emptySnapshot(), ...((data as HistorySnapshot | null) ?? {}) };
    return Response.json(snapshot);
  } catch (err) {
    console.error('[history sync] error', err);
    return Response.json({ error: 'History sync is unavailable right now.' }, { status: 503 });
  }
}

export { HISTORY_COLLECTIONS, HISTORY_VALUE_KEYS };
