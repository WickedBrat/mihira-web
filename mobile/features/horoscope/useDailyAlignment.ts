import { useCallback, useEffect, useRef, useState } from 'react';
import { useProfile } from '@/features/profile/useProfile';
import type { BirthChart } from '@core/vedic/types';
import type { DailyFocusArea } from '@core/types/dailyAlignment';
import { apiFetch } from '@/lib/apiFetch';
import { useDailyRefresh, type RefreshOutcome } from '@/lib/dailyRefresh';
import {
  getCachedDailyAlignment,
  getDailyAlignmentProfileKey,
  getLastDailyAlignment,
  saveCachedDailyAlignment,
} from '@/lib/dailyAlignmentStorage';
import { ApiError, resolveRequestErrorKind, type RequestErrorKind } from '@/lib/requestError';

interface DailyAlignmentData {
  chart: BirthChart | null;
  focusAreas: DailyFocusArea[];
  gender: string | null;
  isLoading: boolean;
  /** Why today's reading couldn't be fetched; null when it could (or hasn't been asked for). */
  errorKind: RequestErrorKind | null;
  /** The focus areas are an earlier saved reading, shown because today's couldn't be fetched. */
  isShowingEarlier: boolean;
}

export interface DailyAlignmentState extends DailyAlignmentData {
  /** Asks for today's reading again. */
  retry: () => void;
  /**
   * Pull to refresh: shows today's saved reading, or asks for a new one if the one on screen has
   * expired (it's from an earlier day). Resolves once that's done.
   */
  refresh: () => Promise<RefreshOutcome>;
  /** The birth detail still missing from the profile (nothing can be read without it). */
  missingBirthField: 'birth_dt' | 'birth_place' | null;
}

export interface UseDailyAlignmentOptions {
  /** Injected in tests; defaults to checkInternetReachable. */
  checkOnline?: () => Promise<boolean>;
}

export function useDailyAlignment(options: UseDailyAlignmentOptions = {}): DailyAlignmentState {
  const { checkOnline } = options;
  const { profile } = useProfile();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<DailyAlignmentData>({
    chart: null, focusAreas: [], gender: null, isLoading: false, errorKind: null, isShowingEarlier: false,
  });
  // Pull-to-refresh promises waiting for the next load to finish.
  const pendingRefresh = useRef<((outcome: RefreshOutcome) => void)[]>([]);
  // How the last load went: today's saved reading (fresh), a new one (updated) or an error (failed).
  const lastOutcome = useRef<RefreshOutcome>('fresh');
  const settleRefresh = () => {
    const waiting = pendingRefresh.current;
    pendingRefresh.current = [];
    waiting.forEach((resolve) => resolve(lastOutcome.current));
  };

  useEffect(() => {
    if (!profile.birth_dt || !profile.birth_place) {
      lastOutcome.current = 'fresh';
      settleRefresh();
      return;
    }

    const profileKey = getDailyAlignmentProfileKey(profile.birth_dt, profile.birth_place);
    let isCancelled = false;

    const loadDailyAlignment = async () => {
      const cached = await getCachedDailyAlignment(profileKey);
      if (cached) {
        lastOutcome.current = 'fresh';
        if (!isCancelled) {
          setState({
            chart: cached.chart,
            focusAreas: cached.focusAreas ?? [],
            gender: profile.gender || null,
            isLoading: false,
            errorKind: null,
            isShowingEarlier: false,
          });
        }
        return;
      }

      if (!isCancelled) {
        // Keep whatever is on screen (an earlier reading) while asking again.
        setState((current) => ({ ...current, isLoading: true, errorKind: null }));
      }

      try {
        const response = await apiFetch('/api/wisdom/daily', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            birthDt: profile.birth_dt,
            birthPlace: profile.birth_place,
          }),
        });
        const contentType = response.headers.get('content-type') ?? '';

        if (!contentType.includes('application/json')) {
          const raw = await response.text();
          throw new ApiError(
            `Daily API returned ${contentType || 'non-JSON content'} (${response.status}). ` +
            `Check Expo API routes config; response started with: ${raw.slice(0, 80)}`,
            response.status,
          );
        }

        const data = await response.json();
        if (!response.ok) throw new ApiError(data.error ?? `Daily API failed with status ${response.status}`, response.status);
        if (data.error) throw new ApiError(data.error, response.status);

        const nextState = {
          chart: data.chart,
          focusAreas: Array.isArray(data.focusAreas) ? data.focusAreas : [],
        };

        await saveCachedDailyAlignment(profileKey, nextState);
        lastOutcome.current = 'updated';

        if (!isCancelled) {
          setState({ ...nextState, gender: profile.gender || null, isLoading: false, errorKind: null, isShowingEarlier: false });
        }
      } catch (err) {
        console.error('[useDailyAlignment] fetch failed:', err);
        lastOutcome.current = 'failed';
        const [errorKind, earlier] = await Promise.all([
          resolveRequestErrorKind(err, checkOnline),
          getLastDailyAlignment(profileKey),
        ]);
        if (isCancelled) return;
        setState((current) => {
          if (current.focusAreas.length > 0) {
            return { ...current, isLoading: false, errorKind, isShowingEarlier: true };
          }
          if (earlier) {
            return {
              chart: earlier.chart,
              focusAreas: earlier.focusAreas,
              gender: profile.gender || null,
              isLoading: false,
              errorKind,
              isShowingEarlier: true,
            };
          }
          return { ...current, isLoading: false, errorKind, isShowingEarlier: false };
        });
      }
    };

    void loadDailyAlignment().finally(() => {
      // A newer load (a later attempt) settles them instead.
      if (!isCancelled) settleRefresh();
    });
    return () => { isCancelled = true; };
  }, [profile.birth_dt, profile.birth_place, profile.gender, attempt, checkOnline]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  const refresh = useCallback(
    () => new Promise<RefreshOutcome>((resolve) => {
      pendingRefresh.current.push(resolve);
      setAttempt((a) => a + 1);
    }),
    []
  );

  // Pulled down on the Daily tab: today's saved reading, or a new one if this one has expired.
  useDailyRefresh(refresh);

  const missingBirthField = !profile.birth_dt ? 'birth_dt' : !profile.birth_place ? 'birth_place' : null;

  return { ...state, gender: profile.gender || state.gender, retry, refresh, missingBirthField };
}
