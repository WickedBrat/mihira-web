import type { SupabaseClient } from '@supabase/supabase-js';
import type { AskQueryLogEntry } from '../types/ask';
import { saveUserQuery } from './queryLog';

/**
 * Saves an answered Ask question. Since Phase 2 this writes one row to user_queries (route ask)
 * instead of appending to the single jsonb row in user_ask_queries, so two asks at once can no
 * longer lose one. Signature unchanged for the ask route.
 */
export async function logAskQuery(
  supabase: SupabaseClient,
  userId: string,
  entry: AskQueryLogEntry,
): Promise<void> {
  await saveUserQuery(supabase, userId, {
    route: 'ask',
    text: entry.question,
    answered: true,
    at: entry.timestamp,
  });
}
