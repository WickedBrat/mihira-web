import { useCallback, useEffect, useState } from 'react';
import {
  chooseVow,
  computeVowStatus,
  loadVowProgress,
  loadVowState,
  onVowChanged,
  type VowId,
  type VowStatus,
} from '@/lib/vow';

/** The user's vow and today's progress; reloads whenever a part is recorded or sync merges. */
export function useVow() {
  const [status, setStatus] = useState<VowStatus | null>(null);

  const reload = useCallback(async () => {
    const now = new Date();
    const [state, progress] = await Promise.all([loadVowState(now), loadVowProgress()]);
    setStatus(computeVowStatus(state, progress, now));
  }, []);

  useEffect(() => {
    void reload();
    return onVowChanged(() => {
      void reload();
    });
  }, [reload]);

  const changeVow = useCallback(async (vow: VowId) => {
    await chooseVow(vow);
  }, []);

  return { status, changeVow };
}
