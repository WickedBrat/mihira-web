import { createHash } from 'node:crypto';
import type { BlindLabel, ConditionId } from './types';
import { CONDITIONS, LABELS } from './types';

/** 32-bit seed from a hash of the prompt and the run number. */
export function seedFor(prompt: string, run: number): number {
  return createHash('sha256').update(`${prompt}\u0000${run}`).digest().readUInt32BE(0);
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic A/B/C → X/Y/Z assignment for one prompt and run. */
export function blindMapping(prompt: string, run: number): Record<BlindLabel, ConditionId> {
  const order = [...CONDITIONS];
  const rand = mulberry32(seedFor(prompt, run));
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { X: order[0], Y: order[1], Z: order[2] } as Record<BlindLabel, ConditionId>;
}

export function labelFor(mapping: Record<BlindLabel, ConditionId>, condition: ConditionId): BlindLabel {
  const label = LABELS.find((l) => mapping[l] === condition);
  if (!label) throw new Error(`No label for condition ${condition}`);
  return label;
}

// ─── verbatim evidence ──────────────────────────────────────────────────────

/**
 * Normalisation applied to both sides before the substring test. It only irons out
 * typography a copy can change without changing words: curly vs straight quotes, dash
 * styles, markdown emphasis markers and runs of whitespace. Case and wording must match.
 */
export function normaliseForEvidence(s: string): string {
  return s
    .replace(/[“”„]/g, '"')
    .replace(/[‘’‚]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/\*\*|__|\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const MIN_EVIDENCE_CHARS = 8;

/** True when the judge's evidence string is a verbatim excerpt of the answer. */
export function evidenceIsVerbatim(evidence: string, answer: string): boolean {
  const e = normaliseForEvidence(evidence)
    .replace(/^["'\s]+|["'\s]+$/g, '')     // the judge may wrap the excerpt in quotes
    .replace(/^(?:\.\.\.|…)\s*|\s*(?:\.\.\.|…)$/g, ''); // or trail it off at either end
  if (e.length < MIN_EVIDENCE_CHARS) return false;
  return normaliseForEvidence(answer).includes(e);
}
