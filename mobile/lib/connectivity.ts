// Is the phone online? When this says offline, the root layout shows a slim "You're offline" banner
// and screens keep working from what is saved on the phone; actions that need the network say so
// inline (useIsOffline).
//
// No network-status package is installed, so this asks the app's own Supabase project: any HTTP
// answer (even an error status) means the internet is reachable; a network error or no answer
// within the timeout means it is not.

import React, { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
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

export interface ConnectivityValue {
  status: ConnectivityStatus;
  isChecking: boolean;
  recheck: () => Promise<void>;
}

// Outside the provider (tests, isolated screens) the app is treated as online: nothing is blocked
// on a check that never ran.
const ConnectivityContext = createContext<ConnectivityValue>({
  status: 'unknown',
  isChecking: false,
  recheck: async () => {},
});

/** One connectivity check for the whole app; mounted once in the root layout. */
export function ConnectivityProvider({ children, check }: { children: ReactNode; check?: () => Promise<boolean> }) {
  const { status, isChecking, recheck } = useConnectivity(check);
  const value = React.useMemo(() => ({ status, isChecking, recheck }), [status, isChecking, recheck]);
  return React.createElement(ConnectivityContext.Provider, { value }, children);
}

export function useConnectivityStatus(): ConnectivityValue {
  return useContext(ConnectivityContext);
}

/** True only once a check has found the internet unreachable. */
export function useIsOffline(): boolean {
  return useContext(ConnectivityContext).status === 'offline';
}
