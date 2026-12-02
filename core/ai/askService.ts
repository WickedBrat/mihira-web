import type {
  AskContextV2,
  AskHistoryTurn,
  AskResponseMode,
  AskTopic,
  ScriptureGuideResponse,
} from '../types/ask';
import { parseModelJson } from './parseModelJson';
import { claudeChat } from './claude';
import type { Message } from './claude';
import { ASK_GUIDANCE_SYSTEM, buildAskPrompt, buildAskRepairPrompt, buildAskSchema } from './prompts';
import { checkGrounding, stripIssues } from './groundingCheck';
import type { GroundingIssue } from './groundingCheck';
import { getScriptureModeConfig } from './scriptureModes';
import type { ModelScriptureGuidePayload } from './askValidators';
import { validateModelScriptureGuidePayload } from './askValidators';
import { rankScriptureCandidates } from './scriptureRanking';
import { classifyAskQuestion, retrieveScriptureCandidates } from './scriptureRetrieval';
import { buildSafetyResponse, detectAskSafetyBoundary } from './scriptureSafety';
import { getScriptureCorpus, toScriptureSource } from './scriptureCorpus';
import type { RetrievalCandidate } from './scriptureRetrieval';

export interface AskRequestPayload {
  message: string;
  mode: AskResponseMode;
  userContext?: AskContextV2;
  history?: AskHistoryTurn[];
}

function normalizeMode(mode: string | undefined): AskResponseMode {
  return mode === 'deep' || mode === 'compare' ? mode : 'quick';
}

function defaultContext(mode: AskResponseMode): AskContextV2 {
  return {
    userName: 'Seeker',
    interactionCount: 0,
    lastMode: mode,
    lastTopic: null,
    lastQuestion: null,
  };
}

function buildEmptyRetrievalResponse(mode: AskResponseMode, topic: AskTopic): ScriptureGuideResponse {
  return {
    mode,
    topic,
    answer: {
      title: 'Try A More Specific Question',
      summary: 'The current text set does not have a strong enough match for this exact phrasing yet.',
      practical_guidance: 'Try naming the real tension more directly: duty, grief, fear, family, money, anger, or purpose.',
    },
    sources: [],
    interpretation: {
      synthesis: 'Mihira is intentionally avoiding a weak or theatrical answer here. A tighter question will produce a more grounded response.',
    },
    action_steps: [
      'Rewrite your question around one concrete dilemma.',
      'Name the emotion under the dilemma in one word.',
      'Ask again with one real decision you are facing this week.',
    ],
    follow_up_prompts: [
      'Help me phrase this as a clearer question.',
      'What do the texts say about fear and duty?',
      'Which text should I start with for this problem?',
    ],
    safety: {
      has_boundary: false,
    },
  };
}

const clean = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

/**
 * The schema returns null for optional fields; the app expects them absent.
 * Over-long lists are trimmed rather than failing the whole answer.
 */
function normalizeModelPayload(
  payload: ModelScriptureGuidePayload,
  maxSources: number,
  maxFollowUps: number,
): ModelScriptureGuidePayload {
  const seen = new Set<string>();
  const sourceReasons = (Array.isArray(payload.source_reasons) ? payload.source_reasons : [])
    .filter((entry) => entry && !seen.has(entry.source_id) && seen.add(entry.source_id))
    .slice(0, maxSources);
  const strings = (list: unknown) =>
    (Array.isArray(list) ? list : []).map(clean).filter((item): item is string => Boolean(item));

  return {
    ...payload,
    evidence_fit: payload.evidence_fit === 'none' || payload.evidence_fit === 'partial' ? payload.evidence_fit : 'strong',
    answer: {
      title: clean(payload.answer?.title),
      summary: clean(payload.answer?.summary) ?? '',
      practical_guidance: clean(payload.answer?.practical_guidance) ?? '',
    },
    source_reasons: sourceReasons,
    interpretation: {
      synthesis: clean(payload.interpretation?.synthesis) ?? '',
      alternate_view: clean(payload.interpretation?.alternate_view),
    },
    action_steps: strings(payload.action_steps),
    follow_up_prompts: strings(payload.follow_up_prompts).slice(0, maxFollowUps),
  };
}

export async function generateScriptureGuide(
  payload: AskRequestPayload,
): Promise<ScriptureGuideResponse> {
  const mode = normalizeMode(payload.mode);
  const userContext = payload.userContext ?? defaultContext(mode);
  const history = Array.isArray(payload.history) ? payload.history.slice(-4) : [];
  const classification = classifyAskQuestion(payload.message);
  const safety = detectAskSafetyBoundary(payload.message);

  if (safety.has_boundary) {
    return buildSafetyResponse(mode, payload.message, safety);
  }

  const retrieved = retrieveScriptureCandidates(payload.message, mode, classification);
  const ranked = rankScriptureCandidates(retrieved, mode);

  if (ranked.length === 0) {
    return buildEmptyRetrievalResponse(mode, classification.primary_topic);
  }

  const config = getScriptureModeConfig(mode);
  const prompt = buildAskPrompt({
    question: payload.message,
    mode,
    classification,
    userContext,
    history,
    sources: ranked,
    config,
  });

  const messages: Message[] = [
    { role: 'system', content: ASK_GUIDANCE_SYSTEM },
    { role: 'user', content: prompt },
  ];
  const chatOptions = {
    schema: buildAskSchema(ranked.map((source) => source.id), config.includeAlternateView),
    effort: mode === 'quick' ? 'low' as const : 'medium' as const,
  };
  const draft = async (turns: Message[]) => {
    const raw = await claudeChat(turns, chatOptions);
    const parsed = normalizeModelPayload(
      parseModelJson<ModelScriptureGuidePayload>(raw, [
        'answer',
        'source_reasons',
        'interpretation',
        'action_steps',
        'follow_up_prompts',
      ]),
      config.finalSourceCount,
      config.followUpPromptCount,
    );
    validateModelScriptureGuidePayload(parsed, ranked, mode);
    return { raw, payload: parsed };
  };

  const corpus = getScriptureCorpus();
  const check = (candidate: ModelScriptureGuidePayload) =>
    checkGrounding(groundingFields(candidate), citedPassages(candidate, ranked), corpus, payload.message);

  // Grounding: verse references must point to cited passages, quotes must exist in them,
  // Sanskrit must exist in the corpus. One repair turn, then strip whatever still fails.
  const first = await draft(messages);
  let modelPayload = first.payload;
  let issues = check(modelPayload);
  let repaired = false;
  if (issues.length > 0) {
    try {
      const second = await draft([
        ...messages,
        { role: 'assistant', content: first.raw },
        { role: 'user', content: buildAskRepairPrompt(issues) },
      ]);
      modelPayload = second.payload;
      issues = check(modelPayload);
      repaired = true;
    } catch (err) {
      console.warn('[ask] grounding repair failed; stripping instead', err);
    }
  }
  let removed = 0;
  if (issues.length > 0) {
    console.warn('[ask] grounding issues after repair', issues.map((i) => `${i.kind}: ${i.text}`));
    ({ payload: modelPayload, removed } = stripPayload(modelPayload, issues));
    if (!modelPayload.answer.summary) {
      return buildEmptyRetrievalResponse(mode, classification.primary_topic);
    }
  }

  const evidenceFit = modelPayload.evidence_fit ?? 'strong';
  if (evidenceFit === 'none') {
    modelPayload.source_reasons = [];
    modelPayload.interpretation = {
      synthesis: [
        'None of the texts Mihira holds speak closely to this, so this is general guidance rather than scripture.',
        modelPayload.interpretation.synthesis,
      ].filter(Boolean).join(' '),
    };
  }

  // Keep the model's order: it lists the passages that matter most first.
  const rankedById = new Map(ranked.map((source) => [source.id, source]));
  const sources = modelPayload.source_reasons.flatMap((entry) => {
    const source = rankedById.get(entry.source_id);
    return source
      ? [toScriptureSource(source, clean(entry.relevance_reason) ?? 'Selected for thematic relevance.', source.confidence)]
      : [];
  });

  return {
    mode,
    topic: classification.primary_topic,
    answer: {
      title: modelPayload.answer.title,
      summary: modelPayload.answer.summary,
      practical_guidance: modelPayload.answer.practical_guidance,
    },
    sources,
    interpretation: modelPayload.interpretation,
    action_steps: modelPayload.action_steps,
    follow_up_prompts: modelPayload.follow_up_prompts,
    safety,
    grounding: { evidence_fit: evidenceFit, repaired, removed },
  };
}

function groundingFields(payload: ModelScriptureGuidePayload): Record<string, string | undefined> {
  const fields: Record<string, string | undefined> = {
    'answer.title': payload.answer.title,
    'answer.summary': payload.answer.summary,
    'answer.practical_guidance': payload.answer.practical_guidance,
    'interpretation.synthesis': payload.interpretation.synthesis,
    'interpretation.alternate_view': payload.interpretation.alternate_view,
  };
  payload.action_steps.forEach((step, i) => { fields[`action_steps[${i}]`] = step; });
  payload.source_reasons.forEach((entry, i) => { fields[`source_reasons[${i}].relevance_reason`] = entry.relevance_reason; });
  return fields;
}

function citedPassages(payload: ModelScriptureGuidePayload, ranked: RetrievalCandidate[]): RetrievalCandidate[] {
  const ids = new Set(payload.source_reasons.map((entry) => entry.source_id));
  return ranked.filter((source) => ids.has(source.id));
}

/** Drops sentences (or whole action steps) that still fail the grounding check. */
function stripPayload(
  payload: ModelScriptureGuidePayload,
  issues: GroundingIssue[],
): { payload: ModelScriptureGuidePayload; removed: number } {
  let removed = 0;
  const forField = (field: string) => issues.filter((issue) => issue.field === field);
  const fix = (field: string, text: string | undefined) => {
    const found = forField(field);
    if (!text || found.length === 0) return text;
    removed += found.length;
    return clean(stripIssues(text, found));
  };
  const actionSteps = payload.action_steps.filter((_, i) => {
    const bad = forField(`action_steps[${i}]`).length > 0;
    if (bad) removed += 1;
    return !bad;
  });
  const cleaned: ModelScriptureGuidePayload = {
    ...payload,
    answer: {
      title: fix('answer.title', payload.answer.title),
      summary: fix('answer.summary', payload.answer.summary) ?? '',
      practical_guidance: fix('answer.practical_guidance', payload.answer.practical_guidance) ?? '',
    },
    interpretation: {
      synthesis: fix('interpretation.synthesis', payload.interpretation.synthesis) ?? '',
      alternate_view: fix('interpretation.alternate_view', payload.interpretation.alternate_view),
    },
    source_reasons: payload.source_reasons.map((entry, i) => ({
      ...entry,
      relevance_reason: fix(`source_reasons[${i}].relevance_reason`, entry.relevance_reason) ?? 'Selected for thematic relevance.',
    })),
    action_steps: actionSteps,
  };
  return { payload: cleaned, removed };
}
