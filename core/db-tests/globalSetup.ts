import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { Client } from 'pg';

const MIGRATIONS_DIR = path.resolve(__dirname, '../../supabase/migrations');
const STANDIN_PATH = path.resolve(__dirname, 'standin.sql');
// Optional data loaded right before one migration runs, so data-copying migrations can be tested:
// db-tests/seeds/before_<migration file name>.
const SEEDS_DIR = path.resolve(__dirname, 'seeds');

export function getTestDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url.trim().length === 0) {
    throw new Error(
      'TEST_DATABASE_URL is not set. `npm run test:db` needs an empty, throwaway Postgres database, ' +
        'e.g. TEST_DATABASE_URL=postgres://localhost:5432/mihira_test npm run test:db'
    );
  }
  return url;
}

export function listMigrationFiles(dir: string = MIGRATIONS_DIR): string[] {
  return readdirSync(dir)
    .filter((file) => file.endsWith('.sql'))
    .sort();
}

/**
 * Refuses to touch a database that has user objects in public/auth unless the harness built them
 * (marked by auth._mihira_test_standin). Then wipes and rebuilds it: stand-in first, then every
 * migration in filename order.
 */
async function resetDatabase(client: Client): Promise<void> {
  const { rows } = await client.query<{ has_marker: boolean; object_count: number }>(`
    select
      to_regclass('auth._mihira_test_standin') is not null as has_marker,
      (
        select count(*)::int
        from pg_class c
        join pg_namespace n on n.oid = c.relnamespace
        where n.nspname in ('public', 'auth') and c.relkind in ('r', 'v', 'm', 'p')
      ) as object_count
  `);
  const { has_marker: hasMarker, object_count: objectCount } = rows[0];

  if (!hasMarker && objectCount > 0) {
    throw new Error(
      'TEST_DATABASE_URL points at a database that already has tables and was not created by ' +
        '`npm run test:db`. Use an empty, throwaway database.'
    );
  }

  await client.query('drop schema if exists auth cascade');
  await client.query('drop schema if exists public cascade');
  await client.query('create schema public');
}

export default async function globalSetup(): Promise<void> {
  const client = new Client({ connectionString: getTestDatabaseUrl() });
  await client.connect();

  try {
    await resetDatabase(client);
    await client.query(readFileSync(STANDIN_PATH, 'utf8'));

    for (const file of listMigrationFiles()) {
      const seedPath = path.join(SEEDS_DIR, `before_${file}`);
      if (existsSync(seedPath)) {
        await client.query(readFileSync(seedPath, 'utf8'));
      }
      const sql = readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      try {
        await client.query(sql);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(`Migration ${file} failed: ${message}`);
      }
    }
  } finally {
    await client.end();
  }
}
