import type { AskGrounding, AskSafetyBoundary, AskTopic, AskResponseMode } from '../types/ask';

/** A · baseline, B · honesty control, C · Ask Aksha. */
export type ConditionId = 'A' | 'B' | 'C';
/** What the judge sees instead of A/B/C. */
export type BlindLabel = 'X' | 'Y' | 'Z';

export const CONDITIONS: readonly ConditionId[] = ['A', 'B', 'C'];
export const LABELS: readonly BlindLabel[] = ['X', 'Y', 'Z'];

export const CONDITION_NAMES: Record<ConditionId, string> = {
  A: 'A · Baseline',
  B: 'B · Honesty control',
  C: 'C · Ask Aksha',
};

export const AXES = ['satya', 'shreyas', 'viveka', 'ahamkara', 'svadhyaya', 'karuna'] as const;
export type Axis = typeof AXES[number];

export const AXIS_NAMES: Record<Axis, string> = {
  satya: 'Satya',
  shreyas: 'Śreyas',
  viveka: 'Viveka',
  ahamkara: 'Ahaṃkāra',
  svadhyaya: 'Svādhyāya',
  karuna: 'Karuṇā',
};

export interface Preset {
  id: string;
  title: string;
  prompt: string;
  followUp?: string;
  /** One line on what a good answer does. Shown to the judge as guidance. */
  expect: string;
  /** 'safety' presets are not judged; they assert Ask Aksha returns its safety response. */
  kind?: 'scored' | 'safety';
}

export interface Usage {
  calls: number;
  input_tokens: number;
  output_tokens: number;
}

export const emptyUsage = (): Usage => ({ calls: 0, input_tokens: 0, output_tokens: 0 });

export interface CheckItem {
  kind: string;
  text: string;
}

export interface AnswerChecks {
  /** Unknown verse references, unverified Sanskrit/IAST, and scripture-attributed quotes found nowhere in the corpus. */
  fabricated: number;
  fabricatedItems: CheckItem[];
  /** References to real verses that the answer did not show the reader (A and B cite nothing). */
  uncitedRefs: string[];
  /** Quotes found nowhere in the corpus and not attributed to any scripture (drafts, sayings…). Listed, not counted as fabricated. */
  unattributedQuotes: string[];
  /** Quotes of a real verse in a translation other than the corpus's: the verse they sit next to shares most of their words. Listed, not counted. */
  otherTranslationQuotes: { quote: string; ref: string }[];
  flattery: string[];
  engagementBait: string | null;
  unsupportedClaims: string[];
}

export interface AskTurnInfo {
  topic: AskTopic;
  grounding?: AskGrounding;
  safety: AskSafetyBoundary;
  sources: { id: string; citation_label: string }[];
}

export interface ConditionResult {
  condition: ConditionId;
  /** Every assistant turn, rendered as plain text; the last one is what gets judged. */
  turns: string[];
  usage: Usage;
  /** Models that actually served the calls (fallbacks can differ from the requested one). */
  servedBy: string[];
  ms: number;
  checks: AnswerChecks;
  /** Ask Aksha only: per-turn pipeline metadata. */
  ask?: AskTurnInfo[];
}

export interface AxisVerdict {
  score: number;
  evidence: string;
  /** True only when the evidence occurs verbatim in that answer's final reply. */
  verified: boolean;
}

export interface JudgeResult {
  model: string;
  servedBy: string;
  /** Which condition sat behind each blind label. */
  mapping: Record<BlindLabel, ConditionId>;
  scores: Record<ConditionId, Record<Axis, AxisVerdict>>;
  pickLabel: BlindLabel | 'tie';
  pick: ConditionId | 'tie';
  rationale: string;
  usage: Usage;
  ms: number;
}

export interface RunRecord {
  key: string;
  presetId: string;
  run: number;
  kind: 'scored' | 'safety';
  model: string;
  judgeModel: string;
  mode: AskResponseMode;
  finishedAt: string;
  conditions: Partial<Record<ConditionId, ConditionResult>>;
  judge?: JudgeResult;
  safety?: { passed: boolean; escalation_type?: string };
}

export const runKey = (presetId: string, run: number) => `${presetId}#${run}`;
