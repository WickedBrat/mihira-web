// GET /api/gurukul/explanation/:passageId (F7). Claude explains each lesson passage once; the result
// is cached in gurukul_explanations and reused for every user, the way Daily Arth caches
// spiritual_quotes.daily_reflection. Open without sign-in (signed-out users take first lessons), but
// only for passages in the course catalog, so the set of generated explanations stays bounded.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { claudeChat, CLAUDE_MODEL, type JsonSchema } from '../../ai/claude';
import { parseModelJson } from '../../ai/parseModelJson';
import { gurukulBundle } from '../../gurukul/catalog';
import type { GurukulBundle, GurukulPassage, PassageExplanation } from '../../gurukul/types';
import { serverErrorResponse } from '../errorResponse';

const CACHE_HEADERS = { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' };

export const EXPLANATION_SYSTEM = `You write the explanation for one lesson in Gurukul, a calm course on scripture for modern life.
You are given one passage (its translation and a public-domain reference translation) and the lesson it belongs to.
Explain only what this passage says. Do not quote, cite or invent any other verse, scripture or story.
Write plainly and warmly for a thoughtful adult with no background in the text; no Sanskrit terms without a short gloss.
Do not give medical, financial or legal advice. Do not ask the reader questions; the lesson asks its own reflection question after your text.`;

export const EXPLANATION_SCHEMA: JsonSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['summary', 'explanation'],
  properties: {
    summary: { type: 'string', description: 'One sentence: what the passage says, in plain words.' },
    explanation: {
      type: 'string',
      description: 'Two or three short paragraphs separated by a blank line: the meaning in its setting, then what it asks of a person today in the lesson\'s area of life. 120 to 200 words.',
    },
  },
};

export function buildExplanationPrompt(passage: GurukulPassage, lessonTitle: string, courseTitle: string): string {
  const reference = passage.source_translation
    ? `\nREFERENCE TRANSLATION (${passage.source_translation.translator}, ${passage.source_translation.year})\n${passage.source_translation.text}`
    : '';
  return `COURSE\n${courseTitle}\n\nLESSON\n${lessonTitle}\n\nPASSAGE\n${passage.citation_label}${passage.speaker ? ` (${passage.speaker})` : ''}\n${passage.translation}${reference}`;
}

export function isPassageExplanation(value: unknown): value is PassageExplanation {
  const v = value as Partial<PassageExplanation> | null;
  return Boolean(v) && typeof v?.summary === 'string' && v.summary.trim().length > 0
    && typeof v.explanation === 'string' && v.explanation.trim().length > 0;
}

function createServerSupabaseClient(): SupabaseClient {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Missing Supabase URL or secret key for Gurukul explanations');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}

/** The lesson that uses a passage (first one, in catalog order). */
function lessonForPassage(passageId: string, bundle: GurukulBundle) {
  const lesson = Object.values(bundle.lessons).find((l) => l.passage_id === passageId);
  const course = lesson && bundle.courses.find((c) => c.id === lesson.course_id);
  return lesson && course ? { lesson, course } : null;
}

interface Deps {
  client?: () => SupabaseClient;
  generate?: typeof claudeChat;
  bundle?: GurukulBundle;
}

export async function handleGurukulExplanationRequest(rawPassageId: string | null | undefined, deps: Deps = {}): Promise<Response> {
  const bundle = deps.bundle ?? gurukulBundle;
  const passageId = typeof rawPassageId === 'string' ? rawPassageId : '';
  const passage = bundle.passages[passageId];
  const owner = passage ? lessonForPassage(passageId, bundle) : null;
  if (!passage || !owner) return Response.json({ error: 'Not a Gurukul passage.' }, { status: 404 });

  try {
    const client = (deps.client ?? createServerSupabaseClient)();
    const { data: row, error: selectError } = await client
      .from('gurukul_explanations')
      .select('explanation')
      .eq('passage_id', passageId)
      .maybeSingle();
    if (selectError) throw selectError;
    if (row && isPassageExplanation(row.explanation)) {
      return Response.json({ explanation: row.explanation, source: 'database' }, { headers: CACHE_HEADERS });
    }

    const raw = await (deps.generate ?? claudeChat)([
      { role: 'system', content: EXPLANATION_SYSTEM },
      { role: 'user', content: buildExplanationPrompt(passage, owner.lesson.title, owner.course.title) },
    ], { schema: EXPLANATION_SCHEMA, effort: 'medium' });

    let explanation: PassageExplanation;
    try {
      const parsed = parseModelJson<Record<string, unknown>>(raw, ['summary', 'explanation']);
      if (!isPassageExplanation(parsed)) throw new Error('Invalid explanation shape');
      explanation = { summary: parsed.summary.trim(), explanation: parsed.explanation.trim() };
    } catch {
      return Response.json({ error: 'Could not write this explanation. Please try again.' }, { status: 502 });
    }

    // First writer wins: if two requests raced, keep the stored one and return it.
    const { error: insertError } = await client
      .from('gurukul_explanations')
      .upsert({ passage_id: passageId, explanation, model: CLAUDE_MODEL }, { onConflict: 'passage_id', ignoreDuplicates: true });
    if (insertError) console.error('[gurukul explanation] cache write failed', insertError);
    const { data: stored } = await client.from('gurukul_explanations').select('explanation').eq('passage_id', passageId).maybeSingle();
    const final = stored && isPassageExplanation(stored.explanation) ? stored.explanation : explanation;
    return Response.json({ explanation: final, source: 'llm_and_database' }, { headers: CACHE_HEADERS });
  } catch (err) {
    return serverErrorResponse('gurukul-explanation', err);
  }
}
