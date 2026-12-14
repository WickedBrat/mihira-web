import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  compareVersions,
  getUpdateKind,
  checkForUpdate,
  dismissUpdate,
  getDismissedUpdateVersion,
  IOS_STORE_URL,
} from '@/lib/appUpdate';
import { getSupabaseClient } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));
jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.1.3' }));
jest.mock('react-native', () => ({ Platform: { OS: 'ios' }, Linking: { openURL: jest.fn() } }));

function tableReturning(row: unknown, error: unknown = null) {
  const chain: Record<string, jest.Mock> = {};
  for (const name of ['select', 'eq']) chain[name] = jest.fn(() => chain);
  chain.maybeSingle = jest.fn(async () => ({ data: row, error }));
  (getSupabaseClient as jest.Mock).mockReturnValue({ from: jest.fn(() => chain) });
}

const row = (latest: string, min = '0.0.0', extra: Record<string, unknown> = {}) => ({
  latest_version: latest,
  min_version: min,
  store_url: null,
  message: null,
  ...extra,
});

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('compareVersions', () => {
  it('compares numerically, part by part', () => {
    expect(compareVersions('1.1.3', '1.1.10')).toBeLessThan(0);
    expect(compareVersions('1.2', '1.1.9')).toBeGreaterThan(0);
    expect(compareVersions('1.1', '1.1.0')).toBe(0);
    expect(compareVersions(' 2.0.0 ', '1.9.9')).toBeGreaterThan(0);
  });

  it('gives null for text it cannot read', () => {
    expect(compareVersions('1.1.3-beta', '1.1.3')).toBeNull();
    expect(compareVersions('', '1.0')).toBeNull();
  });
});

describe('getUpdateKind', () => {
  it('is required below min, optional below latest, otherwise none', () => {
    expect(getUpdateKind('1.0.0', row('1.2.0', '1.1.0'))).toBe('required');
    expect(getUpdateKind('1.1.3', row('1.2.0', '1.1.0'))).toBe('optional');
    expect(getUpdateKind('1.2.0', row('1.2.0', '1.1.0'))).toBe('none');
    expect(getUpdateKind('1.3.0', row('1.2.0'))).toBe('none');
  });

  it('never prompts without a version, a row, or readable versions', () => {
    expect(getUpdateKind(null, row('9.0.0'))).toBe('none');
    expect(getUpdateKind('1.0.0', null)).toBe('none');
    expect(getUpdateKind('1.0.0', row('soon', 'later'))).toBe('none');
  });
});

describe('checkForUpdate', () => {
  it('reports an optional update with the default App Store link', async () => {
    tableReturning(row('1.2.0'));
    await expect(checkForUpdate()).resolves.toEqual({
      kind: 'optional',
      installedVersion: '1.1.3',
      latestVersion: '1.2.0',
      storeUrl: IOS_STORE_URL,
      message: null,
    });
  });

  it('uses the row\'s store link and message when set', async () => {
    tableReturning(row('1.2.0', '1.2.0', { store_url: 'https://example.test/app', message: ' New Gurukul lessons ' }));
    const info = await checkForUpdate();
    expect(info.kind).toBe('required');
    expect(info.storeUrl).toBe('https://example.test/app');
    expect(info.message).toBe('New Gurukul lessons');
  });

  it('reports none when the query fails', async () => {
    tableReturning(null, new Error('offline'));
    const info = await checkForUpdate();
    expect(info.kind).toBe('none');
    expect(info.latestVersion).toBeNull();
  });
});

describe('dismissal', () => {
  it('remembers the dismissed version', async () => {
    expect(await getDismissedUpdateVersion()).toBeNull();
    await dismissUpdate('1.2.0');
    expect(await getDismissedUpdateVersion()).toBe('1.2.0');
  });
});
