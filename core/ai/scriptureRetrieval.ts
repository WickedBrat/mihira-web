import type { AskResponseMode, AskTopic } from '../types/ask';
import type { ScripturePassage } from '../scriptures/schema';
import { getScriptureCorpus, editorialConfidenceToResponseConfidence, withCitation } from './scriptureCorpus';

export interface AskClassification {
  primary_topic: AskTopic;
  secondary_topics: AskTopic[];
  emotional_tone: 'steady' | 'anxious' | 'grieving' | 'angry' | 'searching';
}

export interface RetrievalCandidate extends ScripturePassage {
  citation_label: string;
  score: number;
  confidence: 'high' | 'medium' | 'low';
}

const TOPIC_KEYWORDS: Record<AskTopic, string[]> = {
  career_dharma: ['job', 'career', 'work', 'promotion', 'boss', 'duty', 'calling', 'office', 'profession'],
  relationships: ['relationship', 'partner', 'marriage', 'dating', 'love', 'breakup', 'friend'],
  family: ['family', 'parents', 'mother', 'father', 'sibling', 'child', 'home'],
  grief: ['grief', 'loss', 'death', 'mourning', 'missing', 'bereavement'],
  anger: ['angry', 'anger', 'resentment', 'rage', 'furious', 'bitter'],
  fear: ['fear', 'afraid', 'anxious', 'panic', 'worry', 'uncertain', 'scared'],
  discipline: ['discipline', 'habit', 'routine', 'focus', 'restless', 'mind', 'practice', 'consistency'],
  self_worth: ['comparison', 'worthy', 'worthless', 'not enough', 'envy', 'validation', 'confidence'],
  purpose: ['purpose', 'meaning', 'empty', 'lost', 'direction', 'calling', 'why'],
  wealth: ['money', 'wealth', 'abundance', 'salary', 'success', 'greed', 'prosperity'],
  devotion: ['devotion', 'faith', 'god', 'prayer', 'surrender', 'bhakti'],
  general: [],
};

const EMOTIONAL_TONE_RULES = [
  { tone: 'grieving' as const, pattern: /\b(grief|loss|mourning|death|bereaved|heartbroken)\b/i },
  { tone: 'angry' as const, pattern: /\b(angry|rage|resentment|furious|bitter)\b/i },
  { tone: 'anxious' as const, pattern: /\b(anxious|panic|worried|fear|afraid|scared|uncertain)\b/i },
  { tone: 'searching' as const, pattern: /\b(purpose|meaning|lost|direction|calling|empty)\b/i },
];

function normalizeText(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Light suffix stripping so "comparing" meets "comparison" and "grieving" meets "grieve". */
export function stem(word: string): string {
  if (word.length <= 4) return word;
  const rules: [RegExp, string][] = [
    [/ies$/, 'y'], [/(ss)$/, '$1'], [/ings?$/, ''], [/edly$/, ''], [/ed$/, ''], [/ness$/, ''],
    [/ments?$/, ''], [/ful$/, ''], [/ly$/, ''], [/(ations?|itions?|isons?|ions?)$/, ''], [/ers?$/, ''], [/es$/, ''], [/s$/, ''],
  ];
  for (const [pattern, replacement] of rules) {
    if (pattern.test(word)) {
      const out = word.replace(pattern, replacement);
      return out.length >= 4 ? out : word;
    }
  }
  return word;
}

// Everyday phrasing -> the vocabulary passages are tagged with (themes / life_topics).
const SITUATION_SYNONYMS: [RegExp, string[]][] = [
  [/\b(passed away|died|dying|death|funeral|lost my|bereave)/, ['grief', 'loss', 'mortality']],
  [/\b(compar|instagram|social media|jealous|envious|left behind|everyone else)/, ['comparison', 'envy', 'self-worth']],
  [/\b(exhaust|drained|tired|overwork|burn(ed|t)? out|no energy)/, ['burnout', 'stress']],
  [/\b(worr|nervous|panic|overwhelm|uneasy)/, ['anxiety', 'fear', 'stress']],
  [/\b(procrastinat|lazy|scroll|phone|distract|can.?t focus|cannot focus)/, ['discipline', 'habits', 'focus', 'restlessness']],
  [/\b(boss|manager|office|promotion|quit|resign|startup|interview|layoff|laid off|salary hike)/, ['career', 'work']],
  [/\b(husband|wife|girlfriend|boyfriend|partner|spouse|marriage|divorce|breakup|broke up|dating)/, ['relationships']],
  [/\b(parents?|mom|mum|dad|mother|father|in.?laws?|sibling|brother|sister)/, ['family']],
  [/\b(money|salary|debt|loan|rich|poor|financ|invest)/, ['wealth']],
  [/\b(pointless|meaningless|empty|why bother|no direction|what.?s the point)/, ['purpose', 'meaning']],
  [/\b(furious|rage|irritat|resent|snap(ped)? at|yell)/, ['anger']],
  [/\b(decide|decision|choice|choose|confused|torn between|should i)/, ['decision-making']],
  [/\b(meditat|mind wander|thoughts race|racing thoughts|overthink)/, ['meditation', 'focus', 'overthinking', 'mind']],
  [/\b(tempt|addict|urge|craving|binge|drink|smok)/, ['temptation', 'impulse', 'desire']],
  [/\b(pride|arrogan|ego|disrespect|insult)/, ['ego']],
  [/\b(guilt|shame|regret|mistake|forgive)/, ['forgiveness', 'self-worth']],
  [/\b(lonely|alone|isolat)/, ['relationships', 'meaning']],
  [/\b(god|pray|faith|surrender|devot|bhakti)/, ['devotion', 'surrender', 'faith']],
];

function tokenize(input: string): string[] {
  const normalized = normalizeText(input);
  const base = normalized.split(' ').filter(Boolean);
  const expanded = SITUATION_SYNONYMS
    .filter(([pattern]) => pattern.test(normalized))
    .flatMap(([, tags]) => tags.map(normalizeText));
  return [...new Set([...base, ...expanded])];
}

function includesAny(text: string, keywords: string[]): boolean {
  return keywords.some((keyword) => text.includes(keyword));
}

export function classifyAskQuestion(question: string): AskClassification {
  const normalized = normalizeText(question);
  const scoredTopics = (Object.keys(TOPIC_KEYWORDS) as AskTopic[])
    .filter((topic) => topic !== 'general')
    .map((topic) => ({
      topic,
      score: TOPIC_KEYWORDS[topic].reduce((acc, keyword) => acc + (normalized.includes(keyword) ? 1 : 0), 0),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  const primary_topic = scoredTopics[0]?.topic ?? 'general';
  const secondary_topics = scoredTopics.slice(1, 3).map((entry) => entry.topic);
  const emotional_tone = EMOTIONAL_TONE_RULES.find((rule) => rule.pattern.test(question))?.tone ?? 'steady';

  return {
    primary_topic,
    secondary_topics,
    emotional_tone,
  };
}

/** Added to every hand-curated passage's score; see computePassageScore. */
export const CURATED_BONUS = 3;

function computePassageScore(
  passage: ScripturePassage,
  tokens: string[],
  topic: AskTopic,
  secondaryTopics: AskTopic[],
): number {
  // Curated fields (what the passage is about) count more than incidental words in the
  // translation; otherwise a name list or battle verse that happens to say "father" wins.
  const curated = normalizeText([
    passage.section_title,
    passage.commentary_summary,
    passage.themes.join(' '),
    passage.life_topics.join(' '),
  ].filter(Boolean).join(' '));
  const translation = normalizeText([
    passage.scripture_name,
    passage.book,
    passage.chapter,
    passage.verse,
    passage.translation,
  ].filter(Boolean).join(' '));

  let score = 0;
  for (const token of tokens) {
    if (token.length < 3) continue;
    const root = stem(token);
    if (curated.includes(token) || (root.length >= 4 && curated.includes(root))) score += 2;
    else if (translation.includes(token) || (root.length >= 5 && translation.includes(root))) score += 1;
  }

  if (topic !== 'general' && includesAny(curated, TOPIC_KEYWORDS[topic])) {
    score += 5;
  } else if (topic !== 'general' && includesAny(translation, TOPIC_KEYWORDS[topic])) {
    score += 2;
  }

  for (const secondary of secondaryTopics) {
    if (includesAny(curated, TOPIC_KEYWORDS[secondary])) {
      score += 2;
    }
  }

  if (passage.life_topics.some((entry) => tokens.some((token) => token.length >= 3 && entry.toLowerCase().includes(stem(token))))) {
    score += 1;
  }

  // Narration and questions (Sanjaya, Dhritarashtra, Arjuna) give context, not teaching.
  if (passage.speaker && passage.speaker !== 'Krishna') score -= 3;
  // Verses with no life topics are narrative or cosmological; keep them out of advice.
  if (passage.life_topics.length === 0) score -= 3;

  if (passage.editorial_confidence === 'high') score += 1;
  // "Ask unchanged" as the corpus grows: hand-curated passages (everything not an unreviewed
  // draft) keep their place ahead of bulk draft verses that match about as well. Only passages
  // that already match get it, so it never lets an unrelated passage through the filter.
  if (score > 1 && passage.review_status !== 'unreviewed') score += CURATED_BONUS;
  return score;
}

/** Keeps one large scripture (700 Gita verses) from crowding every other text out of the pool. */
function capPerScripture<T extends { scripture_name: string }>(sorted: T[], count: number, cap: number): T[] {
  const picked: T[] = [];
  const perScripture = new Map<string, number>();
  for (const entry of sorted) {
    const used = perScripture.get(entry.scripture_name) ?? 0;
    if (used >= cap) continue;
    picked.push(entry);
    perScripture.set(entry.scripture_name, used + 1);
    if (picked.length === count) break;
  }
  return picked;
}

export function retrieveScriptureCandidates(
  question: string,
  mode: AskResponseMode,
  classification: AskClassification,
): RetrievalCandidate[] {
  const tokens = tokenize(question);
  const retrievalCount = mode === 'quick' ? 6 : mode === 'deep' ? 8 : 10;

  const scored = getScriptureCorpus()
    .map((passage) => {
      const score = computePassageScore(
        passage,
        tokens,
        classification.primary_topic,
        classification.secondary_topics,
      );

      return {
        ...withCitation(passage),
        score,
        confidence: editorialConfidenceToResponseConfidence(passage.editorial_confidence),
      };
    })
    .filter((passage) => passage.score > 1)
    .sort((a, b) => b.score - a.score);

  return capPerScripture(scored, retrievalCount, Math.max(2, retrievalCount - 2));
}
