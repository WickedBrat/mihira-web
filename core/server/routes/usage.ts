import { getAuthenticatedSupabaseClient } from '../auth';
import { getUsageSummary } from '../usage';

/**
 * GET usage for the signed-in user: asks and muhurats used/left, the limits, when the period
 * resets, and whether they have Plus. Matches what a 429 from ask or muhurat would say.
 * No token (or an invalid one): 401. Database unavailable: 503.
 */
export async function handleUsageRequest(request: Request): Promise<Response> {
  const auth = await getAuthenticatedSupabaseClient(request).catch(() => null);
  if (!auth) return Response.json({ error: 'Sign in to see your usage.' }, { status: 401 });

  try {
    return Response.json(await getUsageSummary(auth.supabase, auth.userId));
  } catch (err) {
    console.error('[usage route] error', err);
    return Response.json({ error: 'Usage is unavailable right now. Please try again.' }, { status: 503 });
  }
}
