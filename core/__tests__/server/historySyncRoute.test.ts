jest.mock('@core/server/auth', () => ({ getAuthenticatedSupabaseClient: jest.fn() }));

import { getAuthenticatedSupabaseClient } from '@core/server/auth';
import { handleHistorySyncRequest, validateHistorySyncRequest } from '@core/server/routes/historySync';
import { mergeItems, mergeValue } from '@core/history/sync';

const USER_A = 'aaaaaaaa-1111-4111-8111-111111111111';

function post(body: unknown, signedIn = true) {
  return new Request('http://localhost/api/history', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(signedIn ? { authorization: 'Bearer t' } : {}) },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('history sync route', () => {
  let rpc: jest.Mock;

  beforeEach(() => {
    rpc = jest.fn().mockResolvedValue({ data: { items: { ask_messages: [] }, values: {}, clears: {} }, error: null });
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue({ userId: USER_A, supabase: { rpc } });
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => (console.error as jest.Mock).mockRestore());

  it('401 without a user', async () => {
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue(null);
    expect((await handleHistorySyncRequest(post({}, false))).status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("works only on the caller's own account: the user id comes from the token, never the body", async () => {
    await handleHistorySyncRequest(post({ userId: 'someone-else', items: { ask_messages: [] } }));
    expect(rpc).toHaveBeenCalledWith('history_sync', { p_user_id: USER_A, p_request: { items: { ask_messages: [] } } });
  });

  it('returns the merged snapshot with every section present', async () => {
    const response = await handleHistorySyncRequest(post({}));
    await expect(response.json()).resolves.toEqual({ items: { ask_messages: [] }, deleted: {}, values: {}, clears: {} });
  });

  it.each([
    ['unknown collection', { items: { secrets: [] } }],
    ['item without id', { items: { ask_messages: [{ createdAt: '2026-12-01T10:00:00Z' }] } }],
    ['bad createdAt', { items: { ask_messages: [{ id: 'a1', createdAt: 'yesterday' }] } }],
    ['unknown value key', { values: { theme: { value: 'dark', changedAt: '2026-12-01T10:00:00Z' } } }],
    ['bad clear', { clears: { ask_messages: 'now' } }],
    ['array body', []],
  ])('400 for %s', async (_label, body) => {
    expect((await handleHistorySyncRequest(post(body))).status).toBe(400);
  });

  it('400 for invalid JSON; an empty body just reads', async () => {
    expect((await handleHistorySyncRequest(post('{nope'))).status).toBe(400);
    expect((await handleHistorySyncRequest(post(''))).status).toBe(200);
  });

  it('503 when the database fails, so the phone retries later', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'down' } });
    expect((await handleHistorySyncRequest(post({}))).status).toBe(503);
  });

  it('refuses too many items in one request', () => {
    const items = Array.from({ length: 601 }, (_, i) => ({ id: `a${i}`, createdAt: '2026-12-01T10:00:00Z' }));
    expect(validateHistorySyncRequest({ items: { ask_messages: items } })).toMatchObject({ ok: false });
  });
});

describe('shared merge rules', () => {
  const at = (minute: number) => new Date(Date.UTC(2026, 11, 1, 10, minute)).toISOString();
  const item = (id: string, minute: number) => ({ id, payload: id, createdAt: at(minute) });

  it('{a1, a2} + {a2, a3} = a1, a2, a3 with a2 once', () => {
    expect(mergeItems([item('a1', 1), item('a2', 2)], [item('a2', 2), item('a3', 3)]).map((i) => i.id)).toEqual(['a1', 'a2', 'a3']);
  });

  it('85 messages trimmed to 80 keep a6–a85', () => {
    const merged = mergeItems(Array.from({ length: 85 }, (_, i) => item(`a${i + 1}`, i)), [], { cap: 80 });
    expect(merged[0].id).toBe('a6');
    expect(merged).toHaveLength(80);
  });

  it('drops cleared and deleted items', () => {
    const merged = mergeItems([item('a1', 1), item('a2', 2), item('a3', 3)], [], { clearedAt: at(1), deletedIds: ['a3'] });
    expect(merged.map((i) => i.id)).toEqual(['a2']);
  });

  it('newest value wins: 10:05 over 10:00', () => {
    expect(mergeValue({ value: 'Krishna', changedAt: at(0) }, { value: 'Shiva', changedAt: at(5) })?.value).toBe('Shiva');
    expect(mergeValue({ value: 'Shiva', changedAt: at(5) }, { value: 'Krishna', changedAt: at(0) })?.value).toBe('Shiva');
  });
});
