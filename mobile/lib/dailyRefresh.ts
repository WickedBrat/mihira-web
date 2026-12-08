// Pull-to-refresh on the Daily tab: each daily piece (alignment, Sacred Today, the quote) listens,
// and reloads only if what it shows is from an earlier day or failed to load. Each says how it went,
// so the tab can tell the person (up to date, updated, or couldn't refresh).
import { useEffect, useRef } from 'react';

/** fresh: already today's, nothing loaded. updated: loaded today's. failed: tried and couldn't. */
export type RefreshOutcome = 'fresh' | 'updated' | 'failed';

type Listener = () => Promise<RefreshOutcome>;
const listeners = new Set<Listener>();

/** The overall outcome: any failure wins, then any update, else everything was fresh. */
export function combineOutcomes(outcomes: RefreshOutcome[]): RefreshOutcome {
  if (outcomes.includes('failed')) return 'failed';
  if (outcomes.includes('updated')) return 'updated';
  return 'fresh';
}

/** Asks every daily piece to refresh; resolves with the overall outcome once all have finished. */
export async function refreshDaily(): Promise<RefreshOutcome> {
  const results = await Promise.allSettled([...listeners].map((listener) => listener()));
  return combineOutcomes(results.map((r) => (r.status === 'fulfilled' ? r.value : 'failed')));
}

/** Runs `onRefresh` (awaited) whenever the Daily tab is pulled down. */
export function useDailyRefresh(onRefresh: Listener): void {
  const latest = useRef(onRefresh);
  latest.current = onRefresh;
  useEffect(() => {
    const listener: Listener = () => latest.current();
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
}
