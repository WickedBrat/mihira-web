import { getAuthenticatedSupabaseClient } from '../auth';
import { withTimeout } from '../timeout';
import { catalogForServer, getLesson, isReflectionAnswer, MAX_REFLECTION_CHARS } from '../../gurukul/catalog';
import type { GurukulRecordRequest, GurukulRecordSnapshot, LessonCompletion } from '../../gurukul/types';

/**
 * POST /api/gurukul/progress (F7). The signed-in phone sends the lessons it completed that the
 * account may not have yet (each with the reflection answer that completed it) and gets back the
 * account copy: every completion, every badge, whether a vow was kept, and anything deferred.
 * Badges are awarded here, on the server (gurukul_record), never by the app. An empty body reads.
 * No token: 401. Invalid input: 400. Database unavailable: 503 (the phone keeps its outbox).
 */

const MAX_BODY_BYTES = 500_000;
const MAX_COMPLETIONS = 200;

function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

export function validateGurukulRecordRequest(body: unknown): { ok: true; completions: LessonCompletion[] } | { ok: false; error: string } {
  if (body === null || body === undefined) return { ok: true, completions: [] };
  if (typeof body !== 'object' || Array.isArray(body)) return { ok: false, error: 'Body must be a JSON object.' };
  const raw = (body as GurukulRecordRequest).completions;
  if (raw === undefined) return { ok: true, completions: [] };
  if (!Array.isArray(raw)) return { ok: false, error: 'completions must be an array.' };
  if (raw.length > MAX_COMPLETIONS) return { ok: false, error: `At most ${MAX_COMPLETIONS} completions per request.` };

  const completions: LessonCompletion[] = [];
  for (const item of raw as unknown[]) {
    const c = (item ?? {}) as Record<string, unknown>;
    const lesson = typeof c.lessonId === 'string' ? getLesson(c.lessonId) : undefined;
    if (!lesson) return { ok: false, error: `Unknown lesson: ${String(c.lessonId)}.` };
    if (!isIsoDate(c.completedAt)) return { ok: false, error: `${lesson.id} needs an ISO completedAt.` };
    if (!isIsoDate(c.reflectionAt)) return { ok: false, error: `${lesson.id} needs an ISO reflectionAt.` };
    if (!isReflectionAnswer(c.reflection)) {
      return { ok: false, error: `${lesson.id} needs a reflection answer of a few words (at most ${MAX_REFLECTION_CHARS} characters).` };
    }
    completions.push({
      lessonId: lesson.id,
      courseId: lesson.course_id, // from the catalog, not the phone
      completedAt: new Date(c.completedAt).toISOString(),
      reflection: c.reflection.trim(),
      reflectionAt: new Date(c.reflectionAt).toISOString(),
    });
  }
  return { ok: true, completions };
}

function normalizeSnapshot(data: unknown): GurukulRecordSnapshot {
  const raw = (data ?? {}) as Partial<GurukulRecordSnapshot>;
  return {
    lessons: Array.isArray(raw.lessons) ? raw.lessons : [],
    badges: Array.isArray(raw.badges) ? raw.badges : [],
    vowKept: Boolean(raw.vowKept),
    deferred: Array.isArray(raw.deferred) ? raw.deferred : [],
  };
}

export async function handleGurukulRecordRequest(request: Request): Promise<Response> {
  const auth = await getAuthenticatedSupabaseClient(request).catch(() => null);
  if (!auth) return Response.json({ error: 'Sign in to keep your Gurukul progress.' }, { status: 401 });

  const text = await request.text().catch(() => '');
  if (text.length > MAX_BODY_BYTES) return Response.json({ error: 'Request too large.' }, { status: 413 });

  let body: unknown = null;
  if (text.trim()) {
    try {
      body = JSON.parse(text);
    } catch {
      return Response.json({ error: 'Body must be valid JSON.' }, { status: 400 });
    }
  }

  const validated = validateGurukulRecordRequest(body);
  if (!validated.ok) return Response.json({ error: validated.error }, { status: 400 });

  try {
    const { data, error } = await withTimeout(
      auth.supabase.rpc('gurukul_record', {
        p_user_id: auth.userId,
        p_completions: validated.completions,
        p_courses: catalogForServer(),
      }),
      'gurukul_record',
      8000
    );
    if (error) throw error;
    return Response.json(normalizeSnapshot(data));
  } catch (err) {
    console.error('[gurukul record] error', err);
    return Response.json({ error: 'Gurukul progress is unavailable right now.' }, { status: 503 });
  }
}
