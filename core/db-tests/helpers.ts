import { Client, type QueryResultRow } from 'pg';
import { getTestDatabaseUrl } from './globalSetup';

export async function connect(): Promise<Client> {
  const client = new Client({ connectionString: getTestDatabaseUrl() });
  await client.connect();
  return client;
}

export type DbRole = 'anon' | 'authenticated' | 'service_role';

/**
 * Runs `fn` in a transaction as an API role, the way PostgREST does for a request: `set local role`
 * plus the request.jwt.* settings, so both auth.uid() and auth.jwt() ->> 'sub' see `userId`.
 * The transaction is committed when `fn` resolves and rolled back when it throws.
 */
export async function asRole<T>(
  client: Client,
  role: DbRole,
  userId: string | null,
  fn: (client: Client) => Promise<T>
): Promise<T> {
  await client.query('begin');
  try {
    await client.query(`set local role ${role}`);
    const claims = userId ? { sub: userId, role } : { role };
    await client.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)]);
    await client.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? '']);
    await client.query(`select set_config('request.jwt.claim.role', $1, true)`, [role]);
    const result = await fn(client);
    await client.query('commit');
    return result;
  } catch (error) {
    await client.query('rollback');
    throw error;
  }
}

export function asUser<T>(client: Client, userId: string, fn: (client: Client) => Promise<T>): Promise<T> {
  return asRole(client, 'authenticated', userId, fn);
}

export async function createAuthUser(client: Client, id: string, name = 'Test User'): Promise<void> {
  await client.query(
    `insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`,
    [id, `${id}@example.test`, JSON.stringify({ full_name: name })]
  );
}

export async function count(client: Client, sql: string, params: unknown[] = []): Promise<number> {
  const { rows } = await client.query<QueryResultRow & { n: number }>(
    `select count(*)::int as n from (${sql}) as counted`,
    params
  );
  return rows[0].n;
}
