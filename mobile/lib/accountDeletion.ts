// Runs after the server-side account delete (the delete_current_user RPC) succeeded: removes
// everything the app kept on this phone for the account. If the RPC fails, nothing here runs and
// the error goes back to the caller, so the user still has their data and sees the error.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { posthog } from '@/lib/posthog';
import { loadRevenueCatModules } from '@/lib/revenuecat';

type RpcClient = {
  rpc: (fn: 'delete_current_user') => PromiseLike<{ error: unknown }>;
  auth: { signOut: () => Promise<unknown> };
};

async function logOutOfRevenueCat(): Promise<void> {
  try {
    const { purchases } = loadRevenueCatModules();
    await purchases?.logOut?.();
  } catch (error) {
    // Not configured, anonymous user, or no native module (Expo Go / web): nothing to log out of.
    console.warn('[account] RevenueCat log-out skipped', error);
  }
}

/**
 * Deletes the signed-in account on the server, then clears all AsyncStorage (ask, Narad, chat,
 * cached profile, daily alignment, guide, onboarding, reminder settings, theme and the stored
 * Supabase session), resets PostHog, logs out of RevenueCat and signs out.
 */
export async function deleteAccountAndLocalData(client: RpcClient): Promise<void> {
  const { error } = await client.rpc('delete_current_user');
  if (error) throw error;

  await AsyncStorage.clear().catch((clearError) => {
    console.error('[account] could not clear local storage', clearError);
  });

  try {
    posthog.reset();
  } catch (resetError) {
    console.warn('[account] PostHog reset failed', resetError);
  }

  await logOutOfRevenueCat();

  await client.auth.signOut().catch(() => {});
}
