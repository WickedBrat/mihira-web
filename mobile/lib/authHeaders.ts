import { getSupabaseClient } from '@/lib/supabase';

/**
 * `Authorization: Bearer <token>` for the signed-in user, or `{}` when signed out. Best effort: a
 * failing session read never blocks the request, which then goes out without a token as before.
 */
export async function getOptionalAuthHeaders(): Promise<Record<string, string>> {
  try {
    const {
      data: { session },
    } = await getSupabaseClient().auth.getSession();
    return session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
  } catch {
    return {};
  }
}
