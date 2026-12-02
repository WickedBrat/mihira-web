import AsyncStorage from '@react-native-async-storage/async-storage';
import { posthog } from '@/lib/posthog';
import { loadRevenueCatModules } from '@/lib/revenuecat';
import { deleteAccountAndLocalData } from '@/lib/accountDeletion';

jest.mock('@/lib/posthog', () => ({ posthog: { reset: jest.fn() } }));
jest.mock('@/lib/revenuecat', () => ({ loadRevenueCatModules: jest.fn() }));

const KEYS: [string, string][] = [
  ['@mihira/ask-messages', '[]'],
  ['@mihira/onboarding-completed:v3', 'true'],
  ['@mihira/onboarding-new-data:v1', '{"name":"Asha"}'],
  ['@mihira/daily-reminder:v1', '{"enabled":true,"minutes":450}'],
  ['sb-project-auth-token', '{"access_token":"t"}'],
];

function makeClient(rpcError: unknown = null) {
  const calls: string[] = [];
  const client = {
    rpc: jest.fn(async () => {
      calls.push('rpc');
      return { error: rpcError };
    }),
    auth: {
      signOut: jest.fn(async () => {
        calls.push('signOut');
        return { error: null };
      }),
    },
  };
  return { client, calls };
}

describe('deleteAccountAndLocalData', () => {
  let logOut: jest.Mock;

  beforeEach(async () => {
    await AsyncStorage.clear();
    await AsyncStorage.multiSet(KEYS);
    jest.clearAllMocks();
    logOut = jest.fn().mockResolvedValue(undefined);
    (loadRevenueCatModules as jest.Mock).mockReturnValue({ purchases: { logOut }, ui: null });
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    (console.warn as jest.Mock).mockRestore();
  });

  it('after a successful delete, empties AsyncStorage, resets PostHog, logs out of RevenueCat, then signs out', async () => {
    const { client, calls } = makeClient();
    const order: string[] = [];
    (posthog.reset as jest.Mock).mockImplementation(() => order.push('posthog'));
    logOut.mockImplementation(async () => order.push('revenuecat'));
    client.auth.signOut.mockImplementation(async () => {
      order.push('signOut');
      // Storage is already empty by the time we sign out.
      expect(await AsyncStorage.getAllKeys()).toEqual([]);
      return { error: null };
    });

    await deleteAccountAndLocalData(client);

    expect(client.rpc).toHaveBeenCalledWith('delete_current_user');
    await expect(AsyncStorage.getAllKeys()).resolves.toEqual([]);
    expect(posthog.reset).toHaveBeenCalledTimes(1);
    expect(logOut).toHaveBeenCalledTimes(1);
    expect(order).toEqual(['posthog', 'revenuecat', 'signOut']);
    expect(calls[0]).toBe('rpc');
  });

  it('a RevenueCat log-out that throws does not stop the rest', async () => {
    logOut.mockRejectedValue(new Error('LogOut was called but the current user is anonymous'));
    const { client } = makeClient();

    await deleteAccountAndLocalData(client);

    await expect(AsyncStorage.getAllKeys()).resolves.toEqual([]);
    expect(client.auth.signOut).toHaveBeenCalledTimes(1);
  });

  it('a missing RevenueCat module (Expo Go / web) does not stop the rest', async () => {
    (loadRevenueCatModules as jest.Mock).mockReturnValue({ purchases: null, ui: null });
    const { client } = makeClient();

    await deleteAccountAndLocalData(client);

    expect(posthog.reset).toHaveBeenCalledTimes(1);
    expect(client.auth.signOut).toHaveBeenCalledTimes(1);
  });

  it('when the delete RPC fails, nothing local is cleared and the error is passed on', async () => {
    const rpcError = { message: 'permission denied for function delete_current_user' };
    const { client } = makeClient(rpcError);

    await expect(deleteAccountAndLocalData(client)).rejects.toBe(rpcError);

    const keys = await AsyncStorage.getAllKeys();
    expect([...keys].sort()).toEqual(KEYS.map(([key]) => key).sort());
    expect(posthog.reset).not.toHaveBeenCalled();
    expect(logOut).not.toHaveBeenCalled();
    expect(client.auth.signOut).not.toHaveBeenCalled();
  });
});
