// Is the phone online? The app has no offline experience: when this says offline, the root layout
// covers everything with a "No internet connection" screen until the connection is back.
//
// No network-status package is installed, so this asks the app's own Supabase project: any HTTP
// answer (even an error status) means the internet is reachable; a network error or no answer
// within the timeout means it is not.

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

export const CONNECTIVITY_CHECK_TIMEOUT_MS = 5000;
export const CONNECTIVITY_POLL_MS = 15000;

export type ConnectivityStatus = 'unknown' | 'online' | 'offline';

function getProbeUrl(): string | null {
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL;
  return base ? `${base.replace(/\/$/, '')}/auth/v1/health` : null;
}

export async function checkInternetReachable(
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = CONNECTIVITY_CHECK_TIMEOUT_MS
): Promise<boolean> {
  const url = getProbeUrl();
  if (!url) return true; // Nothing to ask; never lock the app out because of configuration.

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    await fetchImpl(url, { method: 'GET', cache: 'no-store', signal: controller.signal });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Checks at mount, when the app comes back to the foreground, and every 15 s while in front. */
export function useConnectivity(check: () => Promise<boolean> = checkInternetReachable) {
  const [status, setStatus] = useState<ConnectivityStatus>('unknown');
  const [isChecking, setIsChecking] = useState(false);
  const inFlight = useRef(false);
  const mounted = useRef(true);

  const recheck = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setIsChecking(true);
    try {
      const online = await check();
      if (mounted.current) setStatus(online ? 'online' : 'offline');
    } finally {
      inFlight.current = false;
      if (mounted.current) setIsChecking(false);
    }
  }, [check]);

  useEffect(() => {
    mounted.current = true;
    void recheck();

    const interval = setInterval(() => {
      if (AppState.currentState === 'active') void recheck();
    }, CONNECTIVITY_POLL_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void recheck();
    });

    return () => {
      mounted.current = false;
      clearInterval(interval);
      subscription.remove();
    };
  }, [recheck]);

  return { status, isChecking, recheck };
}
