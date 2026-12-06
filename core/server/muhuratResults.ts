import type { SupabaseClient } from '@supabase/supabase-js';
import { withTimeout } from './timeout';

export interface MuhuratResultEntry {
  eventDescription: string;
  /** ISO date or date-time; stored as the calendar day in timeZone. */
  startDate: string;
  endDate: string;
  /** The user's IANA zone, as the app sends it; dates are stored as calendar days there. */
  timeZone?: string;
  /** The response body the user got (without computedLocally). */
  result: Record<string, unknown>;
}

/**
 * The calendar day of an ISO date-time in the user's zone ("2026-12-08T23:00Z" in Auckland → "2026-12-09").
 * Falls back to the string's own date part without a usable zone.
 */
export function calendarDay(isoDateTime: string, timeZone?: string): string {
  const fallback = isoDateTime.slice(0, 10);
  if (!timeZone) return fallback;
  const at = new Date(isoDateTime);
  if (Number.isNaN(at.getTime())) return fallback;
  try {
    return at.toLocaleDateString('en-CA', { timeZone });
  } catch {
    return fallback; // unknown zone
  }
}

/**
 * Saves one answered, signed-in Muhurat search with its full result to user_muhurat_results
 * (server only). Never throws and gives up after 3 s, so it can never change or hold up the response.
 */
export async function saveMuhuratResult(
  supabase: SupabaseClient,
  userId: string,
  entry: MuhuratResultEntry
): Promise<void> {
  const text = entry.eventDescription.trim();
  if (!text || !entry.startDate || !entry.endDate) return;

  try {
    const { error } = await withTimeout(
      supabase.from('user_muhurat_results').insert({
        user_id: userId,
        event_description: text.slice(0, 4000),
        start_date: calendarDay(entry.startDate, entry.timeZone),
        end_date: calendarDay(entry.endDate, entry.timeZone),
        result: entry.result,
      }),
      'user_muhurat_results insert'
    );
    if (error) console.error('[muhuratResults] insert error', error.message);
  } catch (err) {
    console.error('[muhuratResults] error', err);
  }
}
