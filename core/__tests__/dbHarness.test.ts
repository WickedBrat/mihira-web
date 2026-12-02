import { getTestDatabaseUrl, listMigrationFiles } from '../db-tests/globalSetup';

describe('test:db harness', () => {
  const original = process.env.TEST_DATABASE_URL;

  afterEach(() => {
    if (original === undefined) delete process.env.TEST_DATABASE_URL;
    else process.env.TEST_DATABASE_URL = original;
  });

  it('fails instead of skipping when TEST_DATABASE_URL is unset or blank', () => {
    delete process.env.TEST_DATABASE_URL;
    expect(() => getTestDatabaseUrl()).toThrow(/TEST_DATABASE_URL is not set/);

    process.env.TEST_DATABASE_URL = '  ';
    expect(() => getTestDatabaseUrl()).toThrow(/TEST_DATABASE_URL is not set/);
  });

  it('applies the migrations in filename order, ending with the delete_current_user ask-queries fix', () => {
    const files = listMigrationFiles();

    expect(files).toEqual([...files].sort());
    expect(files[0]).toBe('20260412000000_add_user_narad_context.sql');
    expect(files).toContain('20261129000000_delete_current_user_removes_ask_queries.sql');
  });
});
