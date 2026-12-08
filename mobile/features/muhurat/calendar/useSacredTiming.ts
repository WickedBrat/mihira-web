// Hooks for the Sacred Timing calendar and day view: show the phone's copy at once, then the
// server's answer; on failure keep the phone's copy and report why.
import { useCallback, useEffect, useState } from 'react';
import { noteAutoLocation, placeKey, useTimingPlace } from '@/features/muhurat/place/timingPlace';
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

// Keys carry the place ("2026|auto", "2026|34.05,-118.24") so a new place loads afresh.

/** The year's calendar for the place chosen in Sacred Timing (waits until the choice is loaded). */
export function useSacredCalendar(year: number): Loaded<SacredCalendar> {
  const { place, isLoaded } = useTimingPlace();
  const remember = useCallback((k: string) => getRememberedCalendar(Number(k.split('|')[0]), place), [place]);
  const load = useCallback(async (k: string) => {
    const calendar = await fetchSacredCalendar(Number(k.split('|')[0]), place);
    noteAutoLocation(calendar.location);
    return calendar;
  }, [place]);
  return useLoaded(isLoaded ? `${year}|${placeKey(place)}` : null, remember, load);
}

/** One day's periods for the place chosen in Sacred Timing. */
export function useDayTimings(date: string | null): Loaded<DayTimingsResponse> {
  const { place, isLoaded } = useTimingPlace();
  const remember = useCallback((k: string) => getRememberedDayTimings(k.split('|')[0], place), [place]);
  const load = useCallback(async (k: string) => {
    const timings = await fetchDayTimings(k.split('|')[0], place);
    noteAutoLocation(timings.location);
    return timings;
  }, [place]);
  return useLoaded(isLoaded && date ? `${date}|${placeKey(place)}` : null, remember, load);
}
