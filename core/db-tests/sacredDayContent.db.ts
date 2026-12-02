import type { Client } from 'pg';
import { asRole, connect, count } from './helpers';

const USER = 'eeeeeeee-5555-4555-8555-555555555555';

describe('sacred_day_content (20261204000000)', () => {
  let client: Client;

  beforeAll(async () => {
    client = await connect();
  });

  afterAll(async () => {
    await client.query(`delete from public.sacred_day_content where content_key like 'festival:test-%'`);
    await client.end();
  });

  it('the server writes and reads it', async () => {
    await asRole(client, 'service_role', null, (c) => c.query(
      `insert into public.sacred_day_content (content_key, title, short_description, significance, mantra, rituals)
       values ('festival:test-diwali', 'Diwali', 'Festival of lights', 'Why it matters', 'Om', '{Lamps,Puja}')`,
    ));
    const rows = await asRole(client, 'service_role', null, (c) => c.query(
      `select rituals from public.sacred_day_content where content_key = 'festival:test-diwali'`,
    ));
    expect(rows.rows[0].rituals).toEqual(['Lamps', 'Puja']);
  });

  it.each(['anon', 'authenticated'] as const)('%s can neither read nor write it', async (role) => {
    const userId = role === 'authenticated' ? USER : null;
    await expect(asRole(client, role, userId, (c) => c.query('select * from public.sacred_day_content'))).rejects.toThrow(/permission denied/);
    await expect(asRole(client, role, userId, (c) => c.query(
      `insert into public.sacred_day_content (content_key, title, short_description, significance) values ('festival:test-x', 'x', 'x', 'x')`,
    ))).rejects.toThrow(/permission denied/);
    expect(await count(client, `select 1 from public.sacred_day_content where content_key = 'festival:test-x'`)).toBe(0);
  });

  it('only takes keys the engine produces', async () => {
    await expect(asRole(client, 'service_role', null, (c) => c.query(
      `insert into public.sacred_day_content (content_key, title, short_description, significance) values ('Diwali 2026', 'x', 'x', 'x')`,
    ))).rejects.toThrow(/check constraint/);
  });
});
