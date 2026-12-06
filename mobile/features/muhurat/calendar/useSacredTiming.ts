// Hooks for the Sacred Timing calendar and day view: show the phone's copy at once, then the
// server's answer; on failure keep the phone's copy and report why.
import { useCallback, useEffect, useState } from 'react';
import { resolveRequestErrorKind, type RequestErrorKind } from '@/lib/requestError';
import {
  fetchDayTimings, fetchSacredCalendar, getRememberedCalendar, getRememberedDayTimings,
  type DayTimingsResponse, type SacredCalendar,
} from './timingClient';

interface Loaded<T> {
  data: T | null;
  isLoading: boolean;
  errorKind: RequestErrorKind | null;
  retry: () => void;
}

function useLoaded<T>(key: string | null, remembered: (k: string) => Promise<T | null>, fetcher: (k: string) => Promise<T>): Loaded<T> {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ key: string | null; data: T | null; isLoading: boolean; errorKind: RequestErrorKind | null }>({
    key: null, data: null, isLoading: Boolean(key), errorKind: null,
  });

  useEffect(() => {
    if (!key) return;
    let active = true;
    setState((s) => ({ key, data: s.key === key ? s.data : null, isLoading: true, errorKind: null }));
    void remembered(key).then((saved) => {
      if (active && saved) setState((s) => (s.data ? s : { ...s, data: saved }));
    });
    fetcher(key)
      .then((data) => { if (active) setState({ key, data, isLoading: false, errorKind: null }); })
      .catch(async (err: unknown) => {
        const errorKind = await resolveRequestErrorKind(err);
        if (active) setState((s) => ({ ...s, isLoading: false, errorKind }));
      });
    return () => { active = false; };
  }, [key, attempt, remembered, fetcher]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  return { data: state.key === key ? state.data : null, isLoading: state.isLoading, errorKind: state.errorKind, retry };
}

const rememberCalendar = (k: string) => getRememberedCalendar(Number(k));
const loadCalendar = (k: string) => fetchSacredCalendar(Number(k));

export function useSacredCalendar(year: number): Loaded<SacredCalendar> {
  return useLoaded(String(year), rememberCalendar, loadCalendar);
}

export function useDayTimings(date: string | null): Loaded<DayTimingsResponse> {
  return useLoaded(date, getRememberedDayTimings, fetchDayTimings);
}
