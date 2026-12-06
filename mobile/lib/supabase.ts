import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let supabaseClient: SupabaseClient | null = null;
let hasRegisteredAutoRefresh = false;
let autoRefreshSubscription: { remove: () => void } | null = null;

function getSupabaseConfig() {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key =
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      'Missing EXPO_PUBLIC_SUPABASE_URL and a public Supabase key (EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY or EXPO_PUBLIC_SUPABASE_ANON_KEY)'
    );
  }

  return { url, key };
}

/**
 * Where the session is kept on the phone. This is supabase-js's own default key
 * (`sb-<project ref>-auth-token`), written out so the app can read the saved session while offline
 * (see readStoredSession). Changing it would sign everyone out.
 */
export function getSupabaseAuthStorageKey(url: string = getSupabaseConfig().url): string {
  return `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;
}

function registerAutoRefresh(client: SupabaseClient) {
  if (hasRegisteredAutoRefresh || Platform.OS === 'web') return;

  hasRegisteredAutoRefresh = true;
  if (AppState.currentState === 'active') {
    client.auth.startAutoRefresh();
  }

  autoRefreshSubscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      client.auth.startAutoRefresh();
    } else {
      client.auth.stopAutoRefresh();
    }
  });
}

export function getSupabaseClient() {
  if (supabaseClient) return supabaseClient;

  const { url, key } = getSupabaseConfig();
  supabaseClient = createClient(url, key, {
    auth: {
      storage: AsyncStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: getSupabaseAuthStorageKey(url),
    },
  });

  registerAutoRefresh(supabaseClient);
  return supabaseClient;
}

export function resetSupabaseClientForTests() {
  supabaseClient = null;
  hasRegisteredAutoRefresh = false;
  autoRefreshSubscription?.remove();
  autoRefreshSubscription = null;
}

/**
 * The session saved on the phone, read without asking the server. Used only when getSession()
 * could not refresh an expired token because the network is down: the saved session is still
 * valid to show the app offline, and supabase-js refreshes it once the connection is back.
 */
export async function readStoredSession(): Promise<import('@supabase/supabase-js').Session | null> {
  try {
    const raw = await AsyncStorage.getItem(getSupabaseAuthStorageKey());
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { access_token?: unknown; refresh_token?: unknown; user?: { id?: unknown } };
    if (typeof parsed.access_token !== 'string' || typeof parsed.refresh_token !== 'string') return null;
    if (!parsed.user || typeof parsed.user.id !== 'string') return null;
    return parsed as unknown as import('@supabase/supabase-js').Session;
  } catch {
    return null;
  }
}
