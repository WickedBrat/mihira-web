import { generateScriptureGuide } from '../../ai/askService';
import { serverErrorResponse } from '../errorResponse';
import { getAuthenticatedSupabaseClient } from '../auth';
import { logAskQuery } from '../askQueryLog';
import { saveUserQuery } from '../queryLog';
import { limitReachedResponse, releaseUsage, reserveUsage } from '../usage';
import type { AskHistoryTurn, AskResponseMode, AskContextV2 } from '../../types/ask';

function isMode(value: unknown): value is AskResponseMode {
  return value === 'quick' || value === 'deep' || value === 'compare';
}

export async function handleAskRequest(request: Request): Promise<Response> {
  try {
    const body = await request.json() as {
      message?: string;
      mode?: AskResponseMode;
      userContext?: AskContextV2;
      history?: AskHistoryTurn[];
    };

    if (!body.message || typeof body.message !== 'string') {
      return Response.json({ error: 'message is required' }, { status: 400 });
    }

    if (body.message.length > 2000) {
      return Response.json({ error: 'message exceeds 2000 characters' }, { status: 400 });
    }

    if (!isMode(body.mode)) {
      return Response.json({ error: 'mode must be quick, deep, or compare' }, { status: 400 });
    }

    const message = body.message;
    const mode = body.mode;

    // Signed-in free users are counted (5 per 30 days); tokenless requests behave as before.
    const auth = await getAuthenticatedSupabaseClient(request).catch(() => null);
    const reservation = auth ? await reserveUsage(auth, 'ask') : null;
    if (reservation?.status === 'limited') return limitReachedResponse(reservation);

    let response;
    try {
      response = await generateScriptureGuide({
        message,
        mode,
        userContext: body.userContext,
        history: body.history,
      });
    } catch (err) {
      if (auth && reservation) {
        // Only answered requests count; the failed one is still saved, after the response.
        void releaseUsage(auth, reservation);
        void saveUserQuery(auth.supabase, auth.userId, { route: 'ask', text: message, answered: false });
      }
      throw err;
    }

    if (auth) {
      Promise.resolve()
        .then(() => logAskQuery(auth.supabase, auth.userId, {
          question: message,
          topic: response.topic,
          mode,
          timestamp: new Date().toISOString(),
        }))
        .catch(() => {});
    }

    return Response.json(response);
  } catch (err) {
    return serverErrorResponse('ask', err);
  }
}
