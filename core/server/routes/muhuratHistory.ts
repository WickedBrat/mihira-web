import { getAuthenticatedSupabaseClient } from '../auth';
import { withTimeout } from '../timeout';
import type { SavedMuhurat, SavedMuhuratResult } from '../../types/muhurat';

const HISTORY_LIMIT = 20;

interface Row {
  id: string;
  event_description: string;
  start_date: string;
  end_date: string;
  result: SavedMuhuratResult;
  created_at: string;
}

/**
 * GET the signed-in user's saved Muhurat results, newest first (at most 20).
 * No token (or an invalid one): 401. Database unavailable: 503.
 */
export async function handleMuhuratHistoryRequest(request: Request): Promise<Response> {
  const auth = await getAuthenticatedSupabaseClient(request).catch(() => null);
  if (!auth) return Response.json({ error: 'Sign in to see your saved searches.' }, { status: 401 });

  try {
    const { data, error } = await withTimeout(
      auth.supabase
        .from('user_muhurat_results')
        .select('id, event_description, start_date, end_date, result, created_at')
        .eq('user_id', auth.userId)
        .order('created_at', { ascending: false })
        .limit(HISTORY_LIMIT),
      'user_muhurat_results select'
    );
    if (error) throw new Error(error.message);

    const items: SavedMuhurat[] = ((data ?? []) as Row[]).map((r) => ({
      id: r.id,
      eventDescription: r.event_description,
      startDate: r.start_date,
      endDate: r.end_date,
      createdAt: r.created_at,
      result: r.result,
    }));
    return Response.json({ items });
  } catch (err) {
    console.error('[muhurat history route] error', err);
    return Response.json({ error: 'Saved searches are unavailable right now. Please try again.' }, { status: 503 });
  }
}
