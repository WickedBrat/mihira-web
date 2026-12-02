import type { SupabaseClient } from '@supabase/supabase-js';
import { withTimeout } from './timeout';

export type QueryRoute = 'ask' | 'muhurat' | 'chat';

export interface UserQuery {
  route: QueryRoute;
  /** The text the user sent: the question, the muhurat eventDescription, or the chat message. */
  text: string;
  /** Whether an answer came back. Failed answers are saved too. */
  answered: boolean;
  at?: string;
}

/**
 * Saves one signed-in request as its own row in user_queries (server only). Never throws and gives
 * up after 3 s, so it can never change or hold up the response.
 */
export async function saveUserQuery(supabase: SupabaseClient, userId: string, query: UserQuery): Promise<void> {
  const text = query.text.trim();
  if (!text) return;

  try {
    const { error } = await withTimeout(
      supabase.from('user_queries').insert({
        user_id: userId,
        route: query.route,
        query_text: text.slice(0, 4000),
        answered: query.answered,
        ...(query.at ? { created_at: query.at } : {}),
      }),
      'user_queries insert'
    );
    if (error) console.error('[queryLog] insert error', error.message);
  } catch (err) {
    console.error('[queryLog] error', err);
  }
}
