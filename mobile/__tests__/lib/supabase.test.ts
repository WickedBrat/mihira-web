jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSupabaseAuthStorageKey, getSupabaseClient, readStoredSession, resetSupabaseClientForTests } from '@/lib/supabase';

describe('getSupabaseClient', () => {
  beforeEach(() => {
    resetSupabaseClientForTests();
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-key-test';
    delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  });

  afterEach(() => {
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    resetSupabaseClientForTests();
  });

  it('returns a client with a from() method', () => {
    const client = getSupabaseClient();
    expect(typeof client.from).toBe('function');
  });

  it('throws if EXPO_PUBLIC_SUPABASE_URL is missing', () => {
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    expect(() => getSupabaseClient()).toThrow(
      'Missing EXPO_PUBLIC_SUPABASE_URL and a public Supabase key (EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY or EXPO_PUBLIC_SUPABASE_ANON_KEY)'
    );
  });

  it('throws if EXPO_PUBLIC_SUPABASE_ANON_KEY is missing', () => {
    delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    expect(() => getSupabaseClient()).toThrow(
      'Missing EXPO_PUBLIC_SUPABASE_URL and a public Supabase key (EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY or EXPO_PUBLIC_SUPABASE_ANON_KEY)'
    );
  });

  it('falls back to EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY', () => {
    delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'publishable-key-test';

    const client = getSupabaseClient();

    expect(typeof client.from).toBe('function');
  });
});

describe('stored session', () => {
  beforeEach(async () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://abcd1234.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-key-test';
    await AsyncStorage.clear();
  });

  afterEach(() => {
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  });

  it('uses supabase-js’s default key, so existing sessions are kept', () => {
    expect(getSupabaseAuthStorageKey()).toBe('sb-abcd1234-auth-token');
  });

  it('reads the saved session without the network', async () => {
    const session = { access_token: 'a', refresh_token: 'r', expires_at: 1, user: { id: 'user-1' } };
    await AsyncStorage.setItem('sb-abcd1234-auth-token', JSON.stringify(session));
    await expect(readStoredSession()).resolves.toEqual(session);
  });

  it('ignores a missing or malformed session', async () => {
    await expect(readStoredSession()).resolves.toBeNull();
    await AsyncStorage.setItem('sb-abcd1234-auth-token', JSON.stringify({ access_token: 'a' }));
    await expect(readStoredSession()).resolves.toBeNull();
  });
});
