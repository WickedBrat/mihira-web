// lib/usage.ts
// Free-tier usage as the server counts it (Phase 2). The app no longer reads or writes the count
// columns in user_details; the server enforces the limit (429) and GET /api/usage reports it.
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { fetchUsage, type UsageFeature } from '@/lib/usageClient';

export type Feature = UsageFeature;

/** Free uses per 30 days, for display. The server's numbers win when it reports them. */
export const LIMITS: Record<Feature, number> = {
  muhurat: 3,
  ask: 5,
};

interface UseUsageReturn {
  count: number;
  limit: number;
  /** null for Plus or when unknown. */
  remaining: number | null;
  resetsAt: string | null;
  isPlus: boolean;
  isNearLimit: boolean;
  isAtLimit: boolean;
  isLoaded: boolean;
  /** Re-reads usage from the server (after an answer, or after a 429). */
  refresh: () => Promise<void>;
}

export function useUsage(feature: Feature): UseUsageReturn {
  const { isSignedIn, userId } = useAuth();
  const [state, setState] = useState<{
    count: number;
    limit: number;
    remaining: number | null;
    resetsAt: string | null;
    isPlus: boolean;
  }>({ count: 0, limit: LIMITS[feature], remaining: null, resetsAt: null, isPlus: false });
  const [isLoaded, setIsLoaded] = useState(false);

  const refresh = useCallback(async () => {
    if (!isSignedIn || !userId) {
      setState({ count: 0, limit: LIMITS[feature], remaining: null, resetsAt: null, isPlus: false });
      setIsLoaded(true);
      return;
    }

    const summary = await fetchUsage();
    if (summary) {
      const entry = summary[feature];
      setState({
        count: entry.used,
        limit: entry.limit,
        remaining: entry.remaining,
        resetsAt: summary.resetsAt,
        isPlus: summary.plus,
      });
    }
    // Server unreachable: keep what we had; the server still enforces the limit on the request.
    setIsLoaded(true);
  }, [feature, isSignedIn, userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const { count, limit, remaining, resetsAt, isPlus } = state;
  return {
    count,
    limit,
    remaining,
    resetsAt,
    isPlus,
    isNearLimit: !isPlus && remaining === 1,
    isAtLimit: !isPlus && remaining === 0,
    isLoaded,
    refresh,
  };
}
