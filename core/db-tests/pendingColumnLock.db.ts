import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Client } from 'pg';
import { asRole, asUser, connect, createAuthUser } from './helpers';

// supabase/pending/ is not deployed; this applies the lock on top of all migrations for the test
// and removes it again afterwards.
const LOCK_SQL = readFileSync(path.resolve(__dirname, '../../supabase/pending/lock_user_details_plan_and_counts.sql'), 'utf8');

const USER = 'dddddddd-4444-4444-8444-444444444444';

describe('pending: lock the plan and count columns of user_details', () => {
  let client: Client;

  beforeAll(async () => {
    client = await connect();
    await client.query(LOCK_SQL);
  });

  afterAll(async () => {
    await client.query('drop trigger if exists protect_user_details_server_columns on public.user_details');
    await client.query('drop function if exists public.protect_user_details_server_columns()');
    await client.end();
  });

  beforeEach(async () => {
    await client.query('delete from auth.users where id = $1', [USER]);
    await createAuthUser(client, USER, 'Asha'); // handle_new_user_details still creates the row
  });

  it.each([
    ["subscription_plan = 'plus'"],
    ["subscription_status = 'active'"],
    ["subscription_source = 'revenuecat'"],
    ['subscription_updated_at = now()'],
    ['ask_count = 0'],
    ['ask_count = 3'],
    ['muhurat_count = 1'],
    ["period_start = now() - interval '1 day'"],
    ["period_end = now() + interval '90 days'"],
  ])("a user's own update setting %s fails", async (assignment) => {
    if (assignment === 'ask_count = 0') {
      await client.query('update public.user_details set ask_count = 4 where user_id = $1', [USER]);
    }
    await expect(
      asUser(client, USER, (c) => c.query(`update public.user_details set ${assignment} where user_id = $1`, [USER]))
    ).rejects.toThrow(/only be changed by the server/);
  });

  it('an update to name or birth_place still works, and so do onboarding columns', async () => {
    await asUser(client, USER, (c) =>
      c.query(
        `update public.user_details
         set name = 'Asha R', birth_place = 'Mumbai', onboarding_completed = true, onboarding_data = '{"flow":"onboarding-new"}'
         where user_id = $1`,
        [USER]
      )
    );
    await expect(
      client.query('select name, birth_place, onboarding_completed from public.user_details where user_id = $1', [USER])
    ).resolves.toMatchObject({ rows: [{ name: 'Asha R', birth_place: 'Mumbai', onboarding_completed: true }] });
  });

  it("the app's profile upsert (only profile columns) still works", async () => {
    await asUser(client, USER, (c) =>
      c.query(
        `insert into public.user_details (user_id, name, updated_at) values ($1, 'Asha', now())
         on conflict (user_id) do update set name = excluded.name, updated_at = excluded.updated_at`,
        [USER]
      )
    );
  });

  it('a user cannot insert a row that starts as Plus', async () => {
    await client.query('delete from public.user_details where user_id = $1', [USER]);
    await expect(
      asUser(client, USER, (c) =>
        c.query(`insert into public.user_details (user_id, subscription_plan) values ($1, 'plus')`, [USER])
      )
    ).rejects.toThrow(/only be set by the server/);
  });

  it('the server (service role) can still write them', async () => {
    await asRole(client, 'service_role', null, (c) =>
      c.query(`update public.user_details set subscription_plan = 'plus', ask_count = 2 where user_id = $1`, [USER])
    );
    await expect(
      client.query('select subscription_plan, ask_count from public.user_details where user_id = $1', [USER])
    ).resolves.toMatchObject({ rows: [{ subscription_plan: 'plus', ask_count: 2 }] });
  });

  it('account deletion still works', async () => {
    await asUser(client, USER, (c) => c.query('select public.delete_current_user()'));
    await expect(client.query('select 1 from public.user_details where user_id = $1', [USER])).resolves.toMatchObject({ rowCount: 0 });
  });
});
