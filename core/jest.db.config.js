// Jest config for `npm run test:db`: tests against a real Postgres in TEST_DATABASE_URL.
// globalSetup fails the run when TEST_DATABASE_URL is unset, then rebuilds the database from
// db-tests/standin.sql plus every file in ../supabase/migrations/ (filename order).
/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/db-tests'],
  testMatch: ['**/*.db.ts'],
  globalSetup: '<rootDir>/db-tests/globalSetup.ts',
  moduleNameMapper: {
    '^@core/(.*)$': '<rootDir>/$1',
  },
};
