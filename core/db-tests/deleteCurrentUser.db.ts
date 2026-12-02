import type { Client } from 'pg';
import { asRole, asUser, connect, count, createAuthUser } from './helpers';

const USER_A = '11111111-1111-4111-8111-111111111111';
const USER_B = '22222222-2222-4222-8222-222222222222';

async function seedUser(client: Client, userId: string, name: string): Promise<void> {
  await createAuthUser(client, userId, name);
  await client.query(
    `insert into public.user_narad_context (user_id, last_deity, last_theme, interaction_count)
     values ($1, 'Krishna', 'dharma', 3)`,
    [userId]
  );
  await client.query(
    `insert into public.user_ask_queries (user_id, queries)
     values ($1, $2::jsonb)`,
    [
      userId,
      JSON.stringify([
        { question: 'What is dharma?', at: '2026-11-01T10:00:00Z' },
        { question: 'How do I handle anger?', at: '2026-11-02T10:00:00Z' },
        { question: 'Explain BG 2.47', at: '2026-11-03T10:00:00Z' },
      ]),
    ]
  );
}

async function rowsFor(client: Client, userId: string) {
  return {
    authUsers: await count(client, 'select 1 from auth.users where id = $1', [userId]),
    userDetails: await count(client, 'select 1 from public.user_details where user_id = $1', [userId]),
    naradContext: await count(client, 'select 1 from public.user_narad_context where user_id = $1', [userId]),
    askQueries: await count(client, 'select 1 from public.user_ask_queries where user_id = $1', [userId]),
  };
}

describe('delete_current_user()', () => {
  let client: Client;

  beforeAll(async () => {
    client = await connect();
  });

  afterAll(async () => {
    await client.end();
  });

  beforeEach(async () => {
    // Only this file's users: other test files and seed data share the database.
    const ids = [USER_A, USER_B];
    await client.query('delete from public.user_ask_queries where user_id = any($1::text[])', [ids]);
    await client.query('delete from public.user_narad_context where user_id = any($1::text[])', [ids]);
    await client.query('delete from auth.users where id = any($1::uuid[])', [ids]);
    await seedUser(client, USER_A, 'Asha');
    await seedUser(client, USER_B, 'Bina');
  });

  it('starts with rows for both users in every per-user table', async () => {
    const expected = { authUsers: 1, userDetails: 1, naradContext: 1, askQueries: 1 };
    await expect(rowsFor(client, USER_A)).resolves.toEqual(expected);
    await expect(rowsFor(client, USER_B)).resolves.toEqual(expected);
  });

  it("removes every row of the calling user, including user_ask_queries, and leaves other users' rows alone", async () => {
    await asUser(client, USER_A, (c) => c.query('select public.delete_current_user()'));

    await expect(rowsFor(client, USER_A)).resolves.toEqual({
      authUsers: 0,
      userDetails: 0,
      naradContext: 0,
      askQueries: 0,
    });
    await expect(rowsFor(client, USER_B)).resolves.toEqual({
      authUsers: 1,
      userDetails: 1,
      naradContext: 1,
      askQueries: 1,
    });
    await expect(
      client.query(`select jsonb_array_length(queries) as n from public.user_ask_queries where user_id = $1`, [USER_B])
    ).resolves.toMatchObject({ rows: [{ n: 3 }] });
  });

  it('refuses a call without a signed-in user and deletes nothing', async () => {
    await expect(
      asRole(client, 'anon', null, (c) => c.query('select public.delete_current_user()'))
    ).rejects.toThrow(/not authenticated/);

    await expect(rowsFor(client, USER_A)).resolves.toMatchObject({ authUsers: 1, askQueries: 1 });
    await expect(rowsFor(client, USER_B)).resolves.toMatchObject({ authUsers: 1, askQueries: 1 });
  });

  it('keeps the signature older app builds call (no arguments, returns void, executable by authenticated)', async () => {
    const { rows } = await client.query<{ args: string; result: string; can_execute: boolean }>(`
      select
        pg_get_function_identity_arguments(p.oid) as args,
        pg_get_function_result(p.oid) as result,
        has_function_privilege('authenticated', p.oid, 'execute') as can_execute
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname = 'delete_current_user'
    `);

    expect(rows).toEqual([{ args: '', result: 'void', can_execute: true }]);
  });
});
