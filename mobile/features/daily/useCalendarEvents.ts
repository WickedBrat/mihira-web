import { useState, useEffect, useCallback } from 'react';
import { getSupabaseClient } from '@/lib/supabase';
import { withTimeout } from '@/lib/withTimeout';
import {
  fetchEngineSacredDayById,
  fetchEngineSacredDays,
  getRememberedSacredDaysOn,
  isEngineSacredDayId,
} from '@/lib/sacredDaysClient';

const SUPABASE_TIMEOUT_MS = 15000;

export function getLocalCalendarDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export interface CalendarEvent {
  /** A number for hand-entered aksha_calendar rows; a string like "diwali-2026-11-08" for engine days. */
  id: number | string;
  title: string;
  date: string;
  tag: string | null;
  short_description: string | null;
  significance: string | null;
  mantra: string | null;
  rituals: string[] | null;
  image_url: string | null;
}

function sameTitle(a: string, b: string): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');
  return norm(a) === norm(b);
}

/**
 * Hand-entered aksha_calendar rows and the festival engine's days for the user's city, merged.
 * A table row wins over an engine day with the same title on the same date. Either source failing
 * leaves the other's days; both failing is an error.
 */
export function mergeCalendarEvents(tableRows: CalendarEvent[], engineDays: CalendarEvent[]): CalendarEvent[] {
  const extra = engineDays.filter((day) => !tableRows.some((row) => row.date === day.date && sameTitle(row.title, day.title)));
  return [...tableRows, ...extra].sort((a, b) => a.date.localeCompare(b.date));
}

export function useCalendarEvents(dateOverride?: string) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getClient = useCallback(async () => {
    return getSupabaseClient();
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const fetch = async () => {
      try {
        const today = dateOverride ?? getLocalCalendarDateKey();
        const client = await getClient();
        const [table, engine] = await Promise.allSettled([
          withTimeout(
            client
              .from('aksha_calendar')
              .select('*')
              .eq('date', today),
            SUPABASE_TIMEOUT_MS,
            'Calendar request timed out. Check Supabase connectivity.'
          ).then(({ data, error: err }) => {
            if (err) throw err;
            return (data ?? []) as CalendarEvent[];
          }),
          // Offline (or the engine is down): today's days saved on the phone, if any were fetched.
          fetchEngineSacredDays(today, 1).catch(async (engineError) => {
            const remembered = await getRememberedSacredDaysOn(today);
            if (remembered.length) return remembered;
            throw engineError;
          }),
        ]);

        if (table.status === 'rejected' && engine.status === 'rejected') throw table.reason;
        const merged = mergeCalendarEvents(
          table.status === 'fulfilled' ? table.value : [],
          engine.status === 'fulfilled' ? engine.value : [],
        );
        if (!isCancelled) setEvents(merged);
      } catch (e) {
        if (!isCancelled) setError(e instanceof Error ? e.message : 'Failed to fetch events');
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    };

    void fetch();
    return () => { isCancelled = true; };
  }, [getClient, dateOverride]);

  return { events, isLoading, error };
}

/** `id` is a table row's number or an engine day's string id, as found in the route. */
export function useCalendarEventById(id: number | string | null) {
  const [event, setEvent] = useState<CalendarEvent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const getClient = useCallback(async () => {
    return getSupabaseClient();
  }, []);

  useEffect(() => {
    if (id === null) {
      setIsLoading(false);
      return;
    }

    let isCancelled = false;
    setIsLoading(true);
    setError(null);

    const fetch = async () => {
      try {
        if (isEngineSacredDayId(id)) {
          const day = await fetchEngineSacredDayById(id);
          if (!day) throw new Error('Sacred day not found');
          if (!isCancelled) setEvent(day);
          return;
        }

        const client = await getClient();
        const { data, error: err } = await withTimeout(
          client
            .from('aksha_calendar')
            .select('*')
            .eq('id', id)
            .single(),
          SUPABASE_TIMEOUT_MS,
          'Calendar detail request timed out. Check Supabase connectivity.'
        );

        if (err) throw err;
        if (!isCancelled) setEvent(data);
      } catch (e) {
        if (!isCancelled) setError(e instanceof Error ? e.message : 'Failed to fetch event');
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    };

    void fetch();
    return () => { isCancelled = true; };
  }, [getClient, id, attempt]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  return { event, isLoading, error, retry };
}
