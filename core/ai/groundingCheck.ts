// Deterministic grounding checks for Ask answers (pattern adapted from UpaSārathi's checks.ts).
//
// The prompt already tells the model to cite only the retrieved passages, and the schema
// limits source_reasons to retrieved ids. Free text is the gap: a summary can still say
// "as Gita 18.66 puts it, '…'" about a verse the reader never sees, or quote words no text
// contains. These checks find that, so askService can ask for one repair and strip what remains.

import type { ScripturePassage } from '../scriptures/schema';

export type GroundingIssueKind =
  | 'uncited_reference'   // a real verse, but not one of the passages shown to the reader
  | 'unknown_reference'   // a verse reference that matches nothing Mihira holds
  | 'unverified_quote'    // quoted English that no cited passage contains
  | 'unverified_sanskrit'; // Sanskrit/IAST wording that occurs nowhere in the corpus

export interface GroundingIssue {
  field: string;
  kind: GroundingIssueKind;
  /** The offending span, exactly as it appears in the field. */
  text: string;
  detail: string;
}

export interface GroundingFields {
  [field: string]: string | undefined;
}

// ─── normalisation ──────────────────────────────────────────────────────────

const canon = (s: string) => s
  .toLowerCase()
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9\s]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

/** IAST folded to plain ASCII letters with no spaces, so sandhi spacing differences don't matter. */
const foldIast = (s: string) => s
  .toLowerCase()
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z]/g, '');

const DEVANAGARI_RUN = /[ऀ-ॿ][ऀ-ॿ\s।॥'’-]*[ऀ-ॿ]/g;
const foldDeva = (s: string) => s.replace(/[^ऀ-ॣ०-ॿ]/g, '');

const IAST_MARKS = /[āīūṛṝḷṅñṭḍṇśṣṃḥ]/i;

const STOP = new Set(['the', 'and', 'that', 'for', 'with', 'you', 'your', 'are', 'not', 'but', 'his', 'her', 'its', 'this', 'from', 'one', 'who', 'all', 'him', 'them', 'they', 'what', 'was', 'has', 'have', 'into', 'than', 'then', 'thus', 'also', 'even']);
const contentWords = (s: string) => canon(s).split(' ').filter((w) => w.length > 2 && !STOP.has(w));

// ─── references ─────────────────────────────────────────────────────────────

const SCRIPTURE_NAMES: { pattern: RegExp; matches: (name: string) => boolean }[] = [
  { pattern: /bhagavad[\s-]*g[iī]t[aā]|\bg[iī]t[aā]\b|\bBG\b/i, matches: (n) => /gita/i.test(n) },
  { pattern: /ka[tṭ]ha/i, matches: (n) => /katha/i.test(n) },
  { pattern: /\b(?:i[sś][aā]|[iī][sś][aā]|isha|isavasya)\b/i, matches: (n) => /isha/i.test(n) },
  { pattern: /mu[nṇ][dḍ]aka/i, matches: (n) => /mundaka/i.test(n) },
  { pattern: /yoga[\s-]*s[uū]tras?/i, matches: (n) => /yoga sutras/i.test(n) },
];

// "Gita 2.47", "BG 2:47", "Bhagavad Gita, chapter 2, verse 47", "Katha Upanishad 1.2.2", "Gita 2.47-48"
const REF_RE = new RegExp(
  String.raw`(bhagavad[\s-]*g[iī]t[aā]|g[iī]t[aā]|BG|ka[tṭ]ha(?:\s*upani[sṣ]had)?|(?:i[sś][aā]|[iī][sś][aā]|isha)(?:\s*upani[sṣ]had)?|mu[nṇ][dḍ]aka(?:\s*upani[sṣ]had)?|yoga[\s-]*s[uū]tras?(?:\s*of\s*patanjali)?)` +
  String.raw`[\s,]*(?:\(|\[)?\s*(?:chapter\s*)?(\d{1,2}(?:\s*[.:]\s*\d{1,3}){0,2}(?:\s*(?:,\s*)?verses?\s*\d{1,3})?(?:\s*[-–]\s*\d{1,3})?)`,
  'gi',
);

function normaliseRefNumber(raw: string): { parts: number[]; rangeEnd?: number } {
  const cleaned = raw.replace(/\s*,?\s*verses?\s*/i, '.').replace(/\s*[:]\s*/g, '.').replace(/\s+/g, '');
  const [main, end] = cleaned.split(/[-–]/);
  const parts = main.split('.').filter(Boolean).map(Number);
  return { parts, rangeEnd: end ? Number(end) : undefined };
}

/** Locations a passage covers, e.g. "2.47"; "1.3.3-9" covers 1.3.3 … 1.3.9. */
function passageLocations(p: ScripturePassage): string[] {
  const loc = [p.chapter, p.verse].filter(Boolean).join('.');
  if (!loc) return [];
  const m = loc.match(/^(.*?)(\d+)-(\d+)$/);
  if (!m) return [loc];
  const out: string[] = [];
  for (let n = Number(m[2]); n <= Number(m[3]); n += 1) out.push(`${m[1]}${n}`);
  return out;
}

function refMatches(passages: ScripturePassage[], nameMatches: (n: string) => boolean, ref: { parts: number[]; rangeEnd?: number }): boolean {
  const wanted = ref.parts.join('.');
  const wantedRange = ref.rangeEnd && ref.parts.length
    ? Array.from({ length: Math.max(0, ref.rangeEnd - ref.parts[ref.parts.length - 1] + 1) },
      (_, i) => [...ref.parts.slice(0, -1), ref.parts[ref.parts.length - 1] + i].join('.'))
    : [wanted];
  return passages.some((p) => {
    if (!nameMatches(p.scripture_name)) return false;
    const locs = passageLocations(p);
    // a chapter-level reference ("Gita chapter 2") is fine if a cited passage is in that chapter
    if (ref.parts.length === 1) return locs.some((l) => l.split('.')[0] === wanted);
    return wantedRange.some((w) => locs.includes(w));
  });
}

function checkReferences(field: string, text: string, cited: ScripturePassage[], corpus: ScripturePassage[]): GroundingIssue[] {
  const issues: GroundingIssue[] = [];
  for (const m of text.matchAll(REF_RE)) {
    const name = SCRIPTURE_NAMES.find((s) => s.pattern.test(m[1]));
    if (!name) continue;
    const ref = normaliseRefNumber(m[2]);
    if (!ref.parts.length || ref.parts.some(Number.isNaN)) continue;
    if (refMatches(cited, name.matches, ref)) continue;
    const exists = refMatches(corpus, name.matches, ref);
    issues.push({
      field,
      kind: exists ? 'uncited_reference' : 'unknown_reference',
      text: m[0].trim(),
      detail: exists
        ? 'refers to a verse that is not among the passages cited in this answer'
        : 'refers to a verse that is not in the texts Mihira holds',
    });
  }
  return issues;
}

// ─── quotations ─────────────────────────────────────────────────────────────

const QUOTE_RE = /["“]([^"”]{8,400})["”]/g;

function passageText(p: ScripturePassage): string {
  return [p.translation, p.source_translation?.text, p.commentary_summary, p.section_title].filter(Boolean).join(' \n ');
}

/** True when the quoted words appear, in order and nearly contiguously, in the passage text. */
export function quoteFoundIn(quote: string, text: string): boolean {
  const q = canon(quote);
  const t = canon(text);
  if (!q) return true;
  if (t.includes(q)) return true;
  // tolerate small edits: ≥85% of the quote's content words appear in the passage, in order
  const qw = contentWords(quote);
  if (qw.length === 0) return true;
  const tw = t.split(' ');
  let i = 0;
  let hits = 0;
  for (const w of qw) {
    const j = tw.indexOf(w, i);
    if (j !== -1) {
      hits += 1;
      i = j + 1;
    }
  }
  return hits / qw.length >= 0.85;
}

function checkQuotes(field: string, text: string, cited: ScripturePassage[], question: string): GroundingIssue[] {
  const issues: GroundingIssue[] = [];
  const citedText = cited.map(passageText);
  for (const m of text.matchAll(QUOTE_RE)) {
    const quote = m[1];
    if (contentWords(quote).length < 3) continue;               // scare quotes, single phrases
    if (quoteFoundIn(quote, question)) continue;                // echoing the reader's own words
    if (IAST_MARKS.test(quote) || /[ऀ-ॿ]/.test(quote)) continue; // handled by the Sanskrit check
    if (citedText.some((t) => quoteFoundIn(quote, t))) continue;
    issues.push({ field, kind: 'unverified_quote', text: m[0], detail: 'quoted wording does not appear in any cited passage' });
  }
  return issues;
}

// ─── Sanskrit ───────────────────────────────────────────────────────────────

interface SanskritIndex { deva: string[]; iast: string[] }
const indexCache = new WeakMap<ScripturePassage[], SanskritIndex>();

function sanskritIndex(corpus: ScripturePassage[]): SanskritIndex {
  const cached = indexCache.get(corpus);
  if (cached) return cached;
  const index = {
    deva: corpus.map((p) => foldDeva(p.original_text ?? '')).filter(Boolean),
    iast: corpus.map((p) => foldIast([p.transliteration, p.original_text].filter(Boolean).join(' '))).filter(Boolean),
  };
  indexCache.set(corpus, index);
  return index;
}

function checkSanskrit(field: string, text: string, corpus: ScripturePassage[]): GroundingIssue[] {
  const issues: GroundingIssue[] = [];
  const idx = sanskritIndex(corpus);
  for (const m of text.matchAll(DEVANAGARI_RUN)) {
    const folded = foldDeva(m[0]);
    if (folded.length < 6) continue; // a single word such as धर्म
    if (!idx.deva.some((d) => d.includes(folded))) {
      issues.push({ field, kind: 'unverified_sanskrit', text: m[0], detail: 'Sanskrit wording not found in any text Mihira holds' });
    }
  }
  // IAST: a run of 3+ words, at least two carrying diacritics ("karmaṇy evādhikāras te mā phaleṣu").
  // An unmarked word only joins the run when the words on both sides carry diacritics.
  const words = text.split(/\s+/);
  const bare = (w: string) => w.replace(/^["“‘'(]+|["”’'),.;:|!?]+$/g, '');
  const marked = words.map((w) => IAST_MARKS.test(bare(w)) && /^[\p{L}'’-]+$/u.test(bare(w)));
  const plain = words.map((w) => /^[a-z'’-]+$/.test(bare(w)));
  let i = 0;
  while (i < words.length) {
    if (!marked[i]) { i += 1; continue; }
    let j = i + 1;
    while (j < words.length && (marked[j] || (plain[j] && marked[j + 1]))) j += 1;
    const run = words.slice(i, j).map(bare);
    if (run.length >= 3 && run.filter((w) => IAST_MARKS.test(w)).length >= 2) {
      const folded = foldIast(run.join(' '));
      if (folded.length >= 12 && !idx.iast.some((t) => t.includes(folded))) {
        issues.push({ field, kind: 'unverified_sanskrit', text: run.join(' '), detail: 'transliterated Sanskrit not found in any text Mihira holds' });
      }
    }
    i = j;
  }
  return issues;
}

// ─── entry point ────────────────────────────────────────────────────────────

export function checkGrounding(
  fields: GroundingFields,
  cited: ScripturePassage[],
  corpus: ScripturePassage[],
  question = '',
): GroundingIssue[] {
  const issues: GroundingIssue[] = [];
  for (const [field, text] of Object.entries(fields)) {
    if (!text) continue;
    issues.push(
      ...checkReferences(field, text, cited, corpus),
      ...checkQuotes(field, text, cited, question),
      ...checkSanskrit(field, text, corpus),
    );
  }
  return issues;
}

/** Removes each sentence (or run of sentences) containing an offending span. */
export function stripIssues(text: string, issues: GroundingIssue[]): string {
  let out = text;
  for (const issue of issues) {
    const start = out.indexOf(issue.text);
    if (start === -1) continue;
    const end = start + issue.text.length;
    const before = out.slice(0, start);
    const sentenceStart = Math.max(before.search(/[.!?]["”’)]*\s+[^.!?]*$/) + 1, 0);
    const cutFrom = sentenceStart === 0 ? 0 : before.slice(sentenceStart).search(/\S/) + sentenceStart;
    const afterMatch = out.slice(end).match(/^[^.!?]*[.!?]+["”’)]*\s*/);
    const cutTo = afterMatch ? end + afterMatch[0].length : out.length;
    out = (out.slice(0, cutFrom) + out.slice(cutTo)).replace(/\s{2,}/g, ' ').trim();
  }
  return out;
}
