import type { Client } from 'pg';
import { asRole, asUser, connect, count, createAuthUser } from './helpers';

const SEED_USER = '33333333-3333-4333-8333-333333333333';
const ORPHAN_USER = '44444444-4444-4444-8444-444444444444';
const USER_A = '55555555-5555-4555-8555-555555555555';
const USER_B = '66666666-6666-4666-8666-666666666666';
const SERVER_ONLY_TABLES = ['user_queries', 'usage_counters', 'subscription_records', 'revenuecat_events'];

function consume(c: Client, userId: string, feature: 'ask' | 'muhurat', limit: number, now?: string) {
  return c.query<{ allowed: boolean; used: number; period_start: Date; period_end: Date }>(
    now
      ? 'select * from public.consume_usage($1, $2, $3, $4::timestamptz)'
      : 'select * from public.consume_usage($1, $2, $3)',
    now ? [userId, feature, limit, now] : [userId, feature, limit]
  );
}

describe('Phase 2 server-only tables', () => {
  let client: Client;

  beforeAll(async () => {
    client = await connect();
  });

  afterAll(async () => {
    await client.end();
  });

  beforeEach(async () => {
    await client.query('delete from auth.users where id = any($1::uuid[])', [[USER_A, USER_B]]);
    await client.query('delete from public.revenuecat_events where app_user_id = any($1::text[])', [[USER_A, USER_B]]);
    await createAuthUser(client, USER_A, 'Asha');
    await createAuthUser(client, USER_B, 'Bina');
  });

  describe('migration of saved Ask questions', () => {
    it('copies a 3-entry user_ask_queries row into 3 user_queries rows (route ask, answered, original times)', async () => {
      const { rows } = await client.query(
        `select route, query_text, answered, created_at from public.user_queries
         where user_id = $1 order by created_at`,
        [SEED_USER]
      );

      expect(rows.map((r) => [r.route, r.query_text, r.answered])).toEqual([
        ['ask', 'What is dharma?', true],
        ['ask', 'How do I handle anger?', true],
        ['ask', 'Explain BG 2.47', true],
      ]);
      expect(rows[0].created_at.toISOString()).toBe('2026-11-01T10:00:00.000Z');
    });

    it('removes user_ask_queries rows whose user no longer exists, and copies nothing for them', async () => {
      await expect(count(client, 'select 1 from public.user_ask_queries where user_id = $1', [ORPHAN_USER])).resolves.toBe(0);
      await expect(count(client, 'select 1 from public.user_queries where query_text = $1', ['Orphaned question'])).resolves.toBe(0);
      // The existing user's old row stays for older readers.
      await expect(count(client, 'select 1 from public.user_ask_queries where user_id = $1', [SEED_USER])).resolves.toBe(1);
    });
  });

  describe('row-level security', () => {
    it.each(SERVER_ONLY_TABLES)('a signed-in user can neither read nor write %s', async (table) => {
      await client.query(
        `insert into public.user_queries (user_id, route, query_text, answered) values ($1, 'ask', 'mine', true)`,
        [USER_A]
      );

      await expect(asUser(client, USER_A, (c) => c.query(`select * from public.${table}`))).rejects.toThrow(
        /permission denied/
      );
      await expect(
        asUser(client, USER_A, (c) => c.query(`delete from public.${table}`))
      ).rejects.toThrow(/permission denied/);
    });

    it('anon and authenticated inserts into user_queries fail', async () => {
      for (const role of ['anon', 'authenticated'] as const) {
        await expect(
          asRole(client, role, role === 'anon' ? null : USER_A, (c) =>
            c.query(`insert into public.user_queries (user_id, route, query_text, answered) values ($1, 'ask', 'x', true)`, [
              USER_A,
            ])
          )
        ).rejects.toThrow(/permission denied/);
      }
    });

    it('a signed-in user cannot call the counting functions', async () => {
      await expect(
        asUser(client, USER_A, (c) => c.query(`select * from public.consume_usage($1, 'ask', 5)`, [USER_A]))
      ).rejects.toThrow(/permission denied/);
      await expect(
        asUser(client, USER_A, (c) => c.query(`select public.release_usage($1, 'ask')`, [USER_A]))
      ).rejects.toThrow(/permission denied/);
    });

    it('the service role can write user_queries; two saves at once leave two rows', async () => {
      const other = await connect();
      try {
        await Promise.all([
          asRole(client, 'service_role', null, (c) =>
            c.query(`insert into public.user_queries (user_id, route, query_text, answered) values ($1, 'muhurat', 'a', true)`, [USER_A])
          ),
          asRole(other, 'service_role', null, (c) =>
            c.query(`insert into public.user_queries (user_id, route, query_text, answered) values ($1, 'chat', 'b', false)`, [USER_A])
          ),
        ]);
      } finally {
        await other.end();
      }
      await expect(count(client, 'select 1 from public.user_queries where user_id = $1', [USER_A])).resolves.toBe(2);
    });
  });

  describe('consume_usage / release_usage', () => {
    it('allows 5 asks, refuses the sixth, and counts features separately', async () => {
      const results: boolean[] = [];
      for (let i = 0; i < 6; i += 1) {
        const { rows } = await asRole(client, 'service_role', null, (c) => consume(c, USER_A, 'ask', 5));
        results.push(rows[0].allowed);
      }
      expect(results).toEqual([true, true, true, true, true, false]);

      const { rows } = await asRole(client, 'service_role', null, (c) => consume(c, USER_A, 'muhurat', 3));
      expect(rows[0]).toMatchObject({ allowed: true, used: 1 });
    });

    it('two simultaneous attempts with one use left give exactly one success', async () => {
      for (let i = 0; i < 2; i += 1) {
        await asRole(client, 'service_role', null, (c) => consume(c, USER_A, 'muhurat', 3));
      }
      const other = await connect();
      try {
        const outcomes = await Promise.all([
          asRole(client, 'service_role', null, (c) => consume(c, USER_A, 'muhurat', 3)),
          asRole(other, 'service_role', null, (c) => consume(c, USER_A, 'muhurat', 3)),
        ]);
        expect(outcomes.map((o) => o.rows[0].allowed).sort()).toEqual([false, true]);
      } finally {
        await other.end();
      }
      await expect(
        client.query('select muhurat_count from public.usage_counters where user_id = $1', [USER_A])
      ).resolves.toMatchObject({ rows: [{ muhurat_count: 3 }] });
    });

    it('release gives a use back (a failed answer does not count)', async () => {
      await asRole(client, 'service_role', null, (c) => consume(c, USER_A, 'ask', 5));
      await asRole(client, 'service_role', null, (c) => c.query(`select public.release_usage($1, 'ask')`, [USER_A]));
      await expect(
        client.query('select ask_count from public.usage_counters where user_id = $1', [USER_A])
      ).resolves.toMatchObject({ rows: [{ ask_count: 0 }] });
    });

    it('a new 30-day period resets the counts', async () => {
      for (let i = 0; i < 5; i += 1) {
        await asRole(client, 'service_role', null, (c) => consume(c, USER_A, 'ask', 5, '2026-11-01T00:00:00Z'));
      }
      const blocked = await asRole(client, 'service_role', null, (c) => consume(c, USER_A, 'ask', 5, '2026-11-30T23:59:00Z'));
      expect(blocked.rows[0]).toMatchObject({ allowed: false, used: 5 });
      expect(blocked.rows[0].period_end.toISOString()).toBe('2026-12-01T00:00:00.000Z');

      const fresh = await asRole(client, 'service_role', null, (c) => consume(c, USER_A, 'ask', 5, '2026-12-01T00:00:00Z'));
      expect(fresh.rows[0]).toMatchObject({ allowed: true, used: 1 });
    });

    it("a value the user wrote into user_details does not touch the server's counts or plan", async () => {
      await asUser(client, USER_A, (c) =>
        c.query(`update public.user_details set subscription_plan = 'plus', ask_count = 0 where user_id = $1`, [USER_A])
      );
      await expect(count(client, 'select 1 from public.subscription_records where user_id = $1', [USER_A])).resolves.toBe(0);
    });
  });

  describe('delete_current_user()', () => {
    it("removes A's rows from every new table and leaves B's alone", async () => {
      for (const user of [USER_A, USER_B]) {
        await client.query(`insert into public.user_queries (user_id, route, query_text, answered) values ($1, 'ask', 'q', true)`, [user]);
        await client.query(`insert into public.usage_counters (user_id, ask_count) values ($1, 2)`, [user]);
        await client.query(
          `insert into public.subscription_records (user_id, is_plus, source) values ($1, true, 'webhook')`,
          [user]
        );
        await client.query(
          `insert into public.revenuecat_events (id, app_user_id, event_type) values ($1, $2, 'RENEWAL')`,
          [`evt-${user}`, user]
        );
      }

      await asUser(client, USER_A, (c) => c.query('select public.delete_current_user()'));

      for (const table of SERVER_ONLY_TABLES) {
        const column = table === 'revenuecat_events' ? 'app_user_id::uuid' : 'user_id';
        await expect(count(client, `select 1 from public.${table} where ${column} = $1`, [USER_A])).resolves.toBe(0);
        await expect(count(client, `select 1 from public.${table} where ${column} = $1`, [USER_B])).resolves.toBe(1);
      }
    });
  });
});

describe('apply_subscription_event', () => {
  const USER = '77777777-7777-4777-8777-777777777777';
  let client: Client;

  beforeAll(async () => {
    client = await connect();
  });
  afterAll(async () => {
    await client.end();
  });
  beforeEach(async () => {
    await client.query('delete from auth.users where id = $1', [USER]);
    await createAuthUser(client, USER, 'Chandra');
  });

  function apply(isPlus: boolean, expires: string | null, ts: number, user = USER) {
    return asRole(client, 'service_role', null, (c) =>
      c.query<{ result: string }>('select public.apply_subscription_event($1, $2, $3, $4) as result', [user, isPlus, expires, ts])
    ).then((r) => r.rows[0].result);
  }

  it('applies a newer event and ignores an older one', async () => {
    await expect(apply(true, '2026-12-31T00:00:00Z', 2000)).resolves.toBe('applied');
    await expect(apply(false, null, 1000)).resolves.toBe('stale');
    await expect(
      client.query('select is_plus, last_event_timestamp_ms from public.subscription_records where user_id = $1', [USER])
    ).resolves.toMatchObject({ rows: [{ is_plus: true, last_event_timestamp_ms: '2000' }] });

    await expect(apply(false, null, 3000)).resolves.toBe('applied');
    await expect(
      client.query('select is_plus from public.subscription_records where user_id = $1', [USER])
    ).resolves.toMatchObject({ rows: [{ is_plus: false }] });
  });

  it('returns unknown_user for an id that is not a Supabase user', async () => {
    await expect(apply(true, null, 1, '88888888-8888-4888-8888-888888888888')).resolves.toBe('unknown_user');
  });

  it('a signed-in user cannot call it', async () => {
    await expect(
      asUser(client, USER, (c) => c.query('select public.apply_subscription_event($1, true, null, 1)', [USER]))
    ).rejects.toThrow(/permission denied/);
  });
});
