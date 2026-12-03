// A lesson passage's explanation: written once by Claude on the server and cached there; cached on
// the phone too once loaded, so a lesson opened before works offline. Without it (offline, first
// time) the lesson still works: the passage and the reflection are bundled.

import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PassageExplanation } from '@core/gurukul/types';
import { apiFetch } from '@/lib/apiFetch';
import { GURUKUL_EXPLANATION_CACHE_PREFIX } from '@/lib/gurukulProgress';

export type ExplanationState =
  | { status: 'loading' }
  | { status: 'ready'; explanation: PassageExplanation }
  | { status: 'unavailable' };

export async function loadExplanation(
  passageId: string,
  fetcher: typeof apiFetch = apiFetch,
): Promise<PassageExplanation | null> {
  const key = `${GURUKUL_EXPLANATION_CACHE_PREFIX}${passageId}`;
  try {
    const cached = await AsyncStorage.getItem(key);
    if (cached) return JSON.parse(cached) as PassageExplanation;
  } catch {
    // fall through to the network
  }
  try {
    const response = await fetcher(`/api/gurukul/explanation/${encodeURIComponent(passageId)}`, { timeoutMs: 30000 });
    if (!response.ok) return null;
    const body = (await response.json()) as { explanation?: PassageExplanation };
    if (!body.explanation?.summary || !body.explanation.explanation) return null;
    await AsyncStorage.setItem(key, JSON.stringify(body.explanation)).catch(() => undefined);
    return body.explanation;
  } catch {
    return null;
  }
}

/** `enabled: false` (a lesson with written content) skips the request. */
export function useExplanation(passageId: string, enabled = true) {
  const [state, setState] = useState<ExplanationState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setState({ status: 'loading' });
    void loadExplanation(passageId).then((explanation) => {
      if (active) setState(explanation ? { status: 'ready', explanation } : { status: 'unavailable' });
    });
    return () => { active = false; };
  }, [passageId, attempt, enabled]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, retry };
}
