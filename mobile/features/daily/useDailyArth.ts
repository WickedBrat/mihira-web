import { useState, useEffect, useCallback, useRef } from 'react';
import { useDailyRefresh } from '@/lib/dailyRefresh';
import { getSupabaseClient } from '@/lib/supabase';
import { withTimeout } from '@/lib/withTimeout';
import type { DailyArthReflection } from '@core/types/dailyArthReflection';
import { isDailyArthReflection } from '@core/types/dailyArthReflection';

const SUPABASE_TIMEOUT_MS = 15000;

export interface ArthData {
  id: number;
  quote: string;
  source: string;
  dailyReflection: DailyArthReflection | null;
}

/** Today's date as the quote's seed (YYYYMMDD on the phone's clock). */
function todaySeed(now = new Date()): number {
  return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
}

export function useDailyArth() {
  const [arth, setArth] = useState<ArthData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // The day the quote on screen was picked for, and whether it's the offline fallback.
  const loadedFor = useRef<number | null>(null);
  const failed = useRef(false);
  const run = useRef(0);

  const load = useCallback(async () => {
    const id = ++run.current;
    // Pick a deterministic quote of the day based on the current date
    const dateSeed = todaySeed();
    try {
      const client = getSupabaseClient();
      if (!client) {
        throw new Error('Could not instantiate Supabase client');
      }

      // Fetch up to 1000 quotes to avoid dealing with sequence gaps in ID
      const { data, error: fetchError } = await withTimeout(
        client
          .from('spiritual_quotes')
          .select('id, quote, source, daily_reflection')
          .limit(1000),
        SUPABASE_TIMEOUT_MS,
        'Daily quote request timed out. Check Supabase connectivity.'
      );

      if (fetchError) {
        console.error('[useDailyArth] SUPABASE ERROR:', fetchError);
        throw fetchError;
      }
      if (id !== run.current) return;
      if (!data || data.length === 0) throw new Error('Table is empty or no data returned');

      // Pick deterministically from whatever is returned
      const quote = data[dateSeed % data.length];
      setArth({
        id: Number(quote.id),
        quote: quote.quote,
        source: quote.source,
        dailyReflection: isDailyArthReflection(quote.daily_reflection) ? quote.daily_reflection : null,
      });
      setError(null);
      loadedFor.current = dateSeed;
      failed.current = false;
    } catch (err) {
      if (id !== run.current) return;
      console.log(err);
      setError(err instanceof Error ? err.message : 'Failed to fetch quote');
      failed.current = true;
      // Provide a fallback quote if the DB fetch fails
      setArth((current) => current ?? {
        id: 0,
        quote: '"You have a right to your actions, but never to their fruits."',
        source: 'The Bhagavad Gita',
        dailyReflection: null,
      });
    } finally {
      if (id === run.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    return () => {
      run.current++;
    };
  }, [load]);

  // Pulled down: pick again if the quote is an earlier day's or the fallback.
  useDailyRefresh(async () => {
    if (loadedFor.current === todaySeed() && !failed.current) return 'fresh';
    await load();
    return failed.current ? 'failed' : 'updated';
  });

  return { arth, isLoading, error };
}
