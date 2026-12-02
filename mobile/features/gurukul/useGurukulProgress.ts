import { useEffect, useMemo, useState } from 'react';
import { badgeKind, badgesEarned } from '@core/gurukul/catalog';
import type { BadgeKind } from '@core/gurukul/types';
import { emptyProgress, loadGurukulProgress, streakOf, subscribeGurukulProgress, type GurukulProgress } from '@/lib/gurukulProgress';

export interface BadgeView {
  id: string;
  kind: BadgeKind;
  /** Awarded by the account (permanent). False: earned on this phone, not yet kept by the server. */
  kept: boolean;
}

/**
 * Badges to show: the account's, plus the ones this phone's completions (and a kept vow) earn but
 * the server hasn't awarded yet. Course badges first, then the vow badge, then lessons.
 */
export function badgeViews(progress: GurukulProgress, vowKept: boolean): BadgeView[] {
  const kept = new Set(Object.keys(progress.badges));
  const local = badgesEarned(Object.keys(progress.completed), vowKept || progress.vowKept);
  const order: Record<BadgeKind, number> = { course: 0, vow: 1, lesson: 2 };
  return [...new Set([...kept, ...local])]
    .map((id) => ({ id, kind: badgeKind(id), kept: kept.has(id) }))
    .filter((b): b is BadgeView => b.kind !== null)
    .sort((a, b) => order[a.kind] - order[b.kind]);
}

/** Live view of the stored Gurukul progress (updates when any screen writes to it, or sync merges). */
export function useGurukulProgress() {
  const [progress, setProgress] = useState<GurukulProgress>(emptyProgress);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeGurukulProgress((p) => { if (active) setProgress(p); });
    void loadGurukulProgress().then((p) => {
      if (!active) return;
      setProgress(p);
      setIsLoaded(true);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const streak = useMemo(() => streakOf(progress), [progress]);
  return { progress, isLoaded, completedCount: Object.keys(progress.completed).length, streak };
}
