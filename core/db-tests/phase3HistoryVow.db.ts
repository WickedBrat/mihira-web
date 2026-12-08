import type { Client } from 'pg';
import { asRole, asUser, connect, count, createAuthUser } from './helpers';

const USER_A = 'aaaaaaaa-1111-4111-8111-111111111111'; // "user-a-1111" in the plan
const USER_B = 'bbbbbbbb-2222-4222-8222-222222222222'; // "user-b-2222"
// Vow days must not be in the future relative to the database clock.
const DAY = new Date().toISOString().slice(0, 10);
const HISTORY_TABLES = ['user_history_items', 'user_history_values', 'user_history_clears'];
const VOW_TABLES = ['user_vow', 'user_vow_progress'];

async function seedHistory(client: Client, userId: string) {
  await client.query(
    `insert into public.user_history_items (user_id, collection, item_id, payload, created_at)
     values ($1, 'ask_messages', 'a1', '{"text":"What is dharma?"}', '2026-12-01T10:00:00Z')`,
    [userId]
  );
  await client.query(
    `insert into public.user_history_values (user_id, key, value, changed_at) values ($1, 'guide', '"Krishna"', now())`,
    [userId]
  );
  await client.query(
    `insert into public.user_history_clears (user_id, collection, cleared_at) values ($1, 'narad_messages', now())`,
    [userId]
  );
}

describe('Phase 3: history and vow tables', () => {
  let client: Client;

  beforeAll(async () => {
    client = await connect();
  });
  afterAll(async () => {
    await client.end();
  });
  beforeEach(async () => {
    await client.query('delete from auth.users where id = any($1::uuid[])', [[USER_A, USER_B]]);
    await createAuthUser(client, USER_A, 'Asha');
    await createAuthUser(client, USER_B, 'Bina');
  });

  describe('history (server only)', () => {
    it.each(HISTORY_TABLES)('B reads 0 of A\'s rows in %s (no direct access at all)', async (table) => {
      await seedHistory(client, USER_A);
      await expect(asUser(client, USER_B, (c) => c.query(`select * from public.${table}`))).rejects.toThrow(/permission denied/);
      await expect(asUser(client, USER_A, (c) => c.query(`select * from public.${table}`))).rejects.toThrow(/permission denied/);
    });

    it('anon and authenticated inserts fail', async () => {
      for (const role of ['anon', 'authenticated'] as const) {
        await expect(
          asRole(client, role, role === 'anon' ? null : USER_A, (c) =>
            c.query(
              `insert into public.user_history_items (user_id, collection, item_id, payload, created_at)
               values ($1, 'ask_messages', 'x', '{}', now())`,
              [USER_A]
            )
          )
        ).rejects.toThrow(/permission denied/);
      }
    });

    it('rejects unknown collections and keys', async () => {
      await expect(
        client.query(
          `insert into public.user_history_items (user_id, collection, item_id, payload, created_at) values ($1, 'other', 'x', '{}', now())`,
          [USER_A]
        )
      ).rejects.toThrow(/collection_check/);
      await expect(
        client.query(`insert into public.user_history_values (user_id, key, value, changed_at) values ($1, 'theme', '1', now())`, [USER_A])
      ).rejects.toThrow(/key_check/);
    });
  });

  describe('vow progress', () => {
    it("user 2 reads 0 of user 1's rows; user 1 reads their own", async () => {
      await asUser(client, USER_A, (c) =>
        c.query(`select public.record_vow_parts($1::jsonb)`, [JSON.stringify([{ day: DAY, part: 'alignment' }])])
      );
      await expect(asUser(client, USER_B, (c) => count(c, 'select 1 from public.user_vow_progress'))).resolves.toBe(0);
      await expect(asUser(client, USER_A, (c) => count(c, 'select 1 from public.user_vow_progress'))).resolves.toBe(1);
    });

    it("user 1's direct insert, update or delete is refused; the server function succeeds", async () => {
      await expect(
        asUser(client, USER_A, (c) =>
          c.query(`insert into public.user_vow_progress (user_id, day, part) values ($1, '2026-12-01', 'alignment')`, [USER_A])
        )
      ).rejects.toThrow(/permission denied/);
      await expect(
        asUser(client, USER_A, (c) => c.query(`insert into public.user_vow (user_id, vow, started_on) values ($1, 'seed', '2026-12-01')`, [USER_A]))
      ).rejects.toThrow(/permission denied/);

      const stored = await asUser(client, USER_A, (c) =>
        c.query<{ n: number }>(
          `select public.record_vow_parts($1::jsonb) as n`,
          [JSON.stringify([{ day: DAY, part: 'alignment' }, { day: DAY, part: 'reflection' }, { day: DAY, part: 'alignment' }])]
        )
      );
      expect(stored.rows[0].n).toBe(2);

      await expect(
        asUser(client, USER_A, (c) => c.query(`update public.user_vow_progress set part = 'study'`))
      ).rejects.toThrow(/permission denied/);
      await expect(asUser(client, USER_A, (c) => c.query(`delete from public.user_vow_progress`))).rejects.toThrow(/permission denied/);
    });

    it('recording is a union: a part already stored stays stored once', async () => {
      const record = () =>
        asUser(client, USER_A, (c) => c.query(`select public.record_vow_parts($1::jsonb)`, [JSON.stringify([{ day: DAY, part: 'timing' }])]));
      await record();
      await record();
      await expect(count(client, 'select 1 from public.user_vow_progress where user_id = $1', [USER_A])).resolves.toBe(1);
    });

    it('refuses dates more than a day in the future, and anonymous callers', async () => {
      const far = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
      await asUser(client, USER_A, (c) =>
        c.query(`select public.record_vow_parts($1::jsonb)`, [JSON.stringify([{ day: far, part: 'alignment' }])])
      );
      await expect(count(client, 'select 1 from public.user_vow_progress where user_id = $1', [USER_A])).resolves.toBe(0);

      await expect(
        asRole(client, 'anon', null, (c) => c.query(`select public.record_vow_parts('[]'::jsonb)`))
      ).rejects.toThrow(/permission denied/);
    });

    it('set_vow: newest change wins; mark_vow_kept is permanent across vow changes', async () => {
      await asUser(client, USER_A, (c) => c.query(`select public.set_vow('growth', '2026-12-01', '2026-12-01T10:00:00Z')`));
      await asUser(client, USER_A, (c) => c.query(`select public.set_vow('seed', '2026-11-20', '2026-11-20T10:00:00Z')`));
      await expect(client.query('select vow from public.user_vow where user_id = $1', [USER_A])).resolves.toMatchObject({
        rows: [{ vow: 'growth' }],
      });

      await asUser(client, USER_A, (c) => c.query(`select public.mark_vow_kept('2026-12-10T10:00:00Z')`));
      await asUser(client, USER_A, (c) => c.query(`select public.set_vow('mastery', '2026-12-11', '2026-12-11T10:00:00Z')`));
      await expect(
        client.query('select vow, ever_kept from public.user_vow where user_id = $1', [USER_A])
      ).resolves.toMatchObject({ rows: [{ vow: 'mastery', ever_kept: true }] });
    });
  });

  it("delete_current_user() removes A's history and vow rows only", async () => {
    for (const user of [USER_A, USER_B]) {
      await seedHistory(client, user);
      await asUser(client, user, (c) => c.query(`select public.set_vow('growth', '2026-12-01', now())`));
      await asUser(client, user, (c) => c.query(`select public.record_vow_parts($1::jsonb)`, [JSON.stringify([{ day: DAY, part: 'alignment' }])]));
    }

    await asUser(client, USER_A, (c) => c.query('select public.delete_current_user()'));

    for (const table of [...HISTORY_TABLES, ...VOW_TABLES]) {
      await expect(count(client, `select 1 from public.${table} where user_id = $1`, [USER_A])).resolves.toBe(0);
      await expect(count(client, `select 1 from public.${table} where user_id = $1`, [USER_B])).resolves.toBe(1);
    }
  });
});

describe('history_sync()', () => {
  const USER = 'cccccccc-3333-4333-8333-333333333333';
  let client: Client;

  beforeAll(async () => {
    client = await connect();
  });
  afterAll(async () => {
    await client.end();
  });
  beforeEach(async () => {
    await client.query('delete from auth.users where id = $1', [USER]);
    await createAuthUser(client, USER, 'Asha');
  });

  type Snapshot = {
    items: Record<string, { id: string; payload: unknown; createdAt: string }[]>;
    deleted: Record<string, { id: string }[]>;
    values: Record<string, { value: unknown; changedAt: string }>;
    clears: Record<string, string>;
  };

  async function sync(request: unknown): Promise<Snapshot> {
    const { rows } = await asRole(client, 'service_role', null, (c) =>
      c.query<{ s: Snapshot }>('select public.history_sync($1, $2::jsonb) as s', [USER, JSON.stringify(request)])
    );
    return rows[0].s;
  }

  const item = (id: string, minute: number, payload: unknown = { text: id }) => ({
    id,
    payload,
    createdAt: new Date(Date.UTC(2026, 11, 1, 10, minute)).toISOString(),
  });
  const ids = (snap: Snapshot, collection: string) => (snap.items[collection] ?? []).map((i) => i.id);

  it('phone {a1, a2} + server {a2, a3} merge to a1, a2, a3 with a2 once, in creation order', async () => {
    await sync({ items: { ask_messages: [item('a2', 2), item('a3', 3)] } });
    const merged = await sync({ items: { ask_messages: [item('a1', 1), item('a2', 2)] } });
    expect(ids(merged, 'ask_messages')).toEqual(['a1', 'a2', 'a3']);
  });

  it('85 messages keep the newest 80: a6–a85', async () => {
    const all = Array.from({ length: 85 }, (_, i) => item(`a${i + 1}`, i));
    const snap = await sync({ items: { ask_messages: all } });
    const kept = ids(snap, 'ask_messages');
    expect(kept).toHaveLength(80);
    expect(kept[0]).toBe('a6');
    expect(kept[79]).toBe('a85');
  });

  it('caps per list: ask history 8, narad messages 60, narad history 5, past chats 30, saved passages uncapped', async () => {
    const many = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => item(`${prefix}${i}`, i));
    const snap = await sync({
      items: {
        ask_history: many('h', 12),
        narad_messages: many('n', 70),
        narad_history: many('d', 9),
        saved_passages: many('p', 120),
        ask_chats: many('c', 34),
      },
    });
    expect(ids(snap, 'ask_history')).toHaveLength(8);
    expect(ids(snap, 'narad_messages')).toHaveLength(60);
    expect(ids(snap, 'narad_history')).toHaveLength(5);
    expect(ids(snap, 'saved_passages')).toHaveLength(120);
    // Guidance › Past chats: the newest 30.
    expect(ids(snap, 'ask_chats')).toHaveLength(30);
    expect(ids(snap, 'ask_chats')[0]).toBe('c4');
  });

  it('guide set at 10:00 on the phone and 10:05 on the server: 10:05 wins', async () => {
    await sync({ values: { guide: { value: 'Shiva', changedAt: '2026-12-01T10:05:00Z' } } });
    const snap = await sync({ values: { guide: { value: 'Krishna', changedAt: '2026-12-01T10:00:00Z' } } });
    expect(snap.values.guide.value).toBe('Shiva');

    const newer = await sync({ values: { guide: { value: 'Krishna', changedAt: '2026-12-01T10:06:00Z' } } });
    expect(newer.values.guide.value).toBe('Krishna');
  });

  it("clear ask: the server copy is gone and doesn't come back from a second phone's older copy", async () => {
    await sync({ items: { ask_messages: [item('a1', 1), item('a2', 2)] } });
    const cleared = await sync({ clears: { ask_messages: '2026-12-01T11:00:00Z' } });
    expect(ids(cleared, 'ask_messages')).toEqual([]);

    const fromOldPhone = await sync({ items: { ask_messages: [item('a1', 1), item('a2', 2)] } });
    expect(ids(fromOldPhone, 'ask_messages')).toEqual([]);

    // A message asked after the clear is kept.
    const later = await sync({ items: { ask_messages: [{ ...item('a3', 0), createdAt: '2026-12-01T11:30:00Z' }] } });
    expect(ids(later, 'ask_messages')).toEqual(['a3']);
  });

  it('an unsaved passage stays deleted on every phone, and saving it again later brings it back', async () => {
    await sync({ items: { saved_passages: [item('bg-2-47', 1)] } });
    const removed = await sync({
      items: { saved_passages: [{ ...item('bg-2-47', 1), deletedAt: '2026-12-01T10:30:00Z' }] },
    });
    expect(ids(removed, 'saved_passages')).toEqual([]);
    expect(removed.deleted.saved_passages.map((d) => d.id)).toEqual(['bg-2-47']);

    const stale = await sync({ items: { saved_passages: [item('bg-2-47', 1)] } });
    expect(ids(stale, 'saved_passages')).toEqual([]);

    const resaved = await sync({ items: { saved_passages: [{ ...item('bg-2-47', 0), createdAt: '2026-12-01T12:00:00Z' }] } });
    expect(ids(resaved, 'saved_passages')).toEqual(['bg-2-47']);
  });

  it('ignores unknown collections and keys, and an empty request just reads', async () => {
    const snap = await sync({ items: { other: [item('x', 1)] }, values: { theme: { value: 1, changedAt: '2026-12-01T10:00:00Z' } } });
    expect(snap).toEqual({ items: {}, deleted: {}, values: {}, clears: {} });
    await expect(sync({})).resolves.toEqual({ items: {}, deleted: {}, values: {}, clears: {} });
  });

  it('only the service role may call it', async () => {
    await expect(
      asUser(client, USER, (c) => c.query(`select public.history_sync($1, '{}'::jsonb)`, [USER]))
    ).rejects.toThrow(/permission denied/);
  });
});
