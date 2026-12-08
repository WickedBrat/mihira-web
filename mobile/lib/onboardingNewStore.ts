// lib/onboardingNewStore.ts
// Module-level store for the onboarding-new (hook-model redesign) flow.
// Kept fully separate from lib/onboardingStore.ts so the two flows never interfere.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSupabaseClient } from '@/lib/supabase';
import { USER_DETAILS_TABLE, USER_DETAILS_USER_ID_COLUMN } from '@/lib/userDetails';
import { NAKSHATRA_INSIGHTS } from '@/lib/onboardingShared';
import { formatBirthDateTime, mergeDateAndTime } from '@/features/profile/utils';
import type { SignName } from '@core/vedic/types';
import { Flower2, Leaf, Sprout, type LucideIcon } from 'lucide-react-native';

export const RASHI_SANSKRIT: Record<SignName, string> = {
  Aries: 'Mesha',
  Taurus: 'Vrishabha',
  Gemini: 'Mithuna',
  Cancer: 'Karka',
  Leo: 'Simha',
  Virgo: 'Kanya',
  Libra: 'Tula',
  Scorpio: 'Vrishchika',
  Sagittarius: 'Dhanu',
  Capricorn: 'Makara',
  Aquarius: 'Kumbha',
  Pisces: 'Meena',
};

export interface ChartResult {
  nakshatra: string;
  rashi: SignName;
  rashiSanskrit: string;
  moonHouse: number | null;
  insight: string;
}

const FALLBACK_CHART: ChartResult = {
  nakshatra: 'Uttara Phalguni',
  rashi: 'Leo',
  rashiSanskrit: 'Simha',
  moonHouse: 9,
  insight: NAKSHATRA_INSIGHTS['Uttara Phalguni'] ?? 'Turn loyalty inward.',
};

export function buildChartResult(nakshatra: string, rashi: SignName, moonHouse: number | null): ChartResult {
  return {
    nakshatra,
    rashi,
    rashiSanskrit: RASHI_SANSKRIT[rashi] ?? rashi,
    moonHouse,
    insight: NAKSHATRA_INSIGHTS[nakshatra] ?? FALLBACK_CHART.insight,
  };
}

export function getFallbackChart(): ChartResult {
  return FALLBACK_CHART;
}

export interface Ache {
  id: 'burnout' | 'direction' | 'restless' | 'reconnect';
  label: string;
  ack: string;
  noun: string;
  title: string;
}

export const ACHES: Ache[] = [
  { id: 'burnout', label: 'Burned out', ack: 'That takes more out of you than people know.', noun: 'burnout', title: 'Burnout' },
  { id: 'direction', label: 'Seeking direction', ack: "Not knowing which way to face is its own kind of tired.", noun: 'a search for direction', title: 'A search for direction' },
  { id: 'restless', label: "Mind won't settle", ack: "A mind that won't settle is asking for rhythm, not more effort.", noun: 'a restless mind', title: 'A restless mind' },
  { id: 'reconnect', label: 'Want to reconnect with myself', ack: "You can't be far from something that lives in you.", noun: 'a distance from yourself', title: 'A distance from self' },
];

export interface Context {
  id: 'work' | 'family' | 'relationship' | 'spiritual' | 'identity' | 'money' | 'health' | 'notsure';
  label: string;
}

export const CONTEXTS: Context[] = [
  { id: 'work', label: 'Work' },
  { id: 'family', label: 'Family' },
  { id: 'relationship', label: 'Relationship' },
  { id: 'spiritual', label: 'Spiritual practice' },
  { id: 'identity', label: 'Identity' },
  { id: 'money', label: 'Money' },
  { id: 'health', label: 'Health' },
  { id: 'notsure', label: 'Not sure' },
];

export interface Vow {
  id: 'seed' | 'growth' | 'mastery';
  icon: LucideIcon;
  name: string;
  short: string;
  min: number;
  line: string;
  recommended?: boolean;
}

export const VOWS: Vow[] = [
  { id: 'seed', icon: Sprout, name: 'The Seed', short: 'Seed', min: 3, line: 'A single alignment, read with attention.' },
  { id: 'growth', icon: Leaf, name: 'The Growth', short: 'Growth', min: 10, line: 'Alignment, one reflection, one timing check.', recommended: true },
  { id: 'mastery', icon: Flower2, name: 'The Mastery', short: 'Mastery', min: 20, line: 'The full practice — alignment, Saarthi, study.' },
];

export const MAPPING_CRUMBS = [
  'Finding the moon where it stood the day you arrived…',
  'Locating your nakshatra…',
  'Cross-referencing four timing systems used across the Puranas…',
  'Preparing what this means for how you live now…',
];

export const GENDERS = ['Woman', 'Man', 'Prefer not to say'] as const;

export interface OnboardingNewData {
  aches: string[];
  lastAche: string | null;
  contexts: string[];
  name: string;
  firstQuestion: string;
  gender: string;
  birthDate: Date;
  birthTime: Date;
  unknownBirthTime: boolean;
  birthPlace: string;
  vow: Vow['id'];
  alignMode: 'suggested' | 'fresh';
  alignMinutes: number;
  reservedPages: number;
  chart: ChartResult | null;
}

const DEFAULT: OnboardingNewData = {
  aches: [],
  lastAche: null,
  contexts: [],
  name: '',
  firstQuestion: '',
  gender: '',
  birthDate: new Date(2000, 0, 1),
  birthTime: new Date(2000, 0, 1, 9, 0),
  unknownBirthTime: false,
  birthPlace: '',
  vow: 'growth',
  alignMode: 'suggested',
  alignMinutes: 374,
  reservedPages: 20,
  chart: null,
};

// Answers are kept in memory for synchronous reads during render, and mirrored to AsyncStorage on
// every change so a restart mid-onboarding keeps them. hydrateOnboardingNewData() loads them back
// at launch (app/_layout.tsx awaits it before routing to a saved onboarding step).
export const ONBOARDING_NEW_DATA_KEY = '@mihira/onboarding-new-data:v1';

let _data: OnboardingNewData = { ...DEFAULT };
// Changes made in this session before hydration finished; they win over what was on disk.
let _sessionChanges: Partial<OnboardingNewData> = {};
let _hydration: Promise<void> | null = null;

type StoredOnboardingNewData = Omit<Partial<OnboardingNewData>, 'birthDate' | 'birthTime'> & {
  birthDate?: string;
  birthTime?: string;
};

function toStored(data: OnboardingNewData): StoredOnboardingNewData {
  return { ...data, birthDate: data.birthDate.toISOString(), birthTime: data.birthTime.toISOString() };
}

function parseDate(value: unknown): Date | undefined {
  if (typeof value !== 'string') return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function fromStored(raw: string | null): Partial<OnboardingNewData> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as StoredOnboardingNewData | null;
    if (!parsed || typeof parsed !== 'object') return {};
    const { birthDate, birthTime, ...rest } = parsed;
    const result: Partial<OnboardingNewData> = { ...rest };
    const date = parseDate(birthDate);
    const time = parseDate(birthTime);
    if (date) result.birthDate = date;
    if (time) result.birthTime = time;
    return result;
  } catch {
    return {};
  }
}

async function persist(): Promise<void> {
  // Load the saved copy first, so a change made before launch-time loading finished is merged into
  // it instead of overwriting it with defaults.
  await hydrateOnboardingNewData();
  try {
    await AsyncStorage.setItem(ONBOARDING_NEW_DATA_KEY, JSON.stringify(toStored(_data)));
  } catch (error) {
    console.error('[onboarding-new] could not save answers', error);
  }
}

export function getOnboardingNewData(): OnboardingNewData {
  return _data;
}

/** Updates the answers in memory at once and saves them on the phone (the promise never rejects). */
export function setOnboardingNewData(partial: Partial<OnboardingNewData>): Promise<void> {
  _data = { ..._data, ...partial };
  _sessionChanges = { ..._sessionChanges, ...partial };
  return persist();
}

/** Loads saved answers from the phone into memory. Runs once per app session; safe to call repeatedly. */
export function hydrateOnboardingNewData(): Promise<void> {
  if (!_hydration) {
    _hydration = (async () => {
      let raw: string | null = null;
      try {
        raw = await AsyncStorage.getItem(ONBOARDING_NEW_DATA_KEY);
      } catch (error) {
        console.error('[onboarding-new] could not load answers', error);
      }
      _data = { ...DEFAULT, ...fromStored(raw), ..._sessionChanges };
    })();
  }
  return _hydration;
}

/** Hour used when someone doesn't know their birth time: midday, the usual convention. */
export const UNKNOWN_BIRTH_HOUR = 12;

/** The profile's birth_dt for onboarding answers. An unknown time is read as midday. */
export function onboardingBirthDt(data: Pick<OnboardingNewData, 'birthDate' | 'birthTime' | 'unknownBirthTime'>): string {
  const time = data.unknownBirthTime ? new Date(2000, 0, 1, UNKNOWN_BIRTH_HOUR, 0) : data.birthTime;
  return formatBirthDateTime(mergeDateAndTime(data.birthDate, time));
}

/**
 * birth_dt from the onboarding answers saved on this phone, or '' if none were saved. For accounts
 * that finished onboarding before an unknown time was saved as midday (no birth_dt was saved then).
 */
export async function savedOnboardingBirthDt(): Promise<string> {
  let raw: string | null = null;
  try {
    raw = await AsyncStorage.getItem(ONBOARDING_NEW_DATA_KEY);
  } catch {
    return '';
  }
  const saved = fromStored(raw);
  if (!saved.birthDate) return '';
  return onboardingBirthDt({
    birthDate: saved.birthDate,
    birthTime: saved.birthTime ?? new Date(2000, 0, 1, UNKNOWN_BIRTH_HOUR, 0),
    unknownBirthTime: saved.unknownBirthTime ?? !saved.birthTime,
  });
}

export function resetOnboardingNewData(): Promise<void> {
  _data = { ...DEFAULT };
  _sessionChanges = {};
  const removal = AsyncStorage.removeItem(ONBOARDING_NEW_DATA_KEY).catch((error) => {
    console.error('[onboarding-new] could not clear answers', error);
  });
  // A later hydrate must not bring the cleared answers back.
  _hydration = removal;
  return removal;
}

// ─── Shared derived-copy helpers (ported 1:1 from the HTML mock's DCLogic) ────

function joinWithAnd(items: string[]): string {
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

export function buildContextLine(selectedContextIds: string[]): string {
  const selectedLabels = CONTEXTS.filter((c) => selectedContextIds.includes(c.id)).map((c) => c.label);
  if (selectedLabels.length === 0) {
    return "Choose where it's showing up. Once we know, Mihira can tell you exactly when the day is on your side — not a generic slot.";
  }
  const words = selectedLabels.filter((label) => label !== 'Not sure').map((label) => label.toLowerCase());
  if (words.length === 0) {
    return "Even without a name for it yet, there's still a right window for what you're carrying. We'll need your birth rhythm to find it.";
  }
  const phrase = joinWithAnd(words);
  const isPlural = words.length > 1;
  const verbPhrase = isPlural ? 'each have their own timing' : 'has its own timing';
  const easesPhrase = isPlural ? 'they ease' : 'it eases';
  return `You're not imagining it — ${phrase} ${verbPhrase}. We'll need your birth rhythm to find the moment ${easesPhrase}.`;
}

const CONTEXT_ACTION_NOUN: Record<Context['id'], string> = {
  work: 'decision',
  family: 'conversation',
  relationship: 'conversation',
  spiritual: 'practice',
  identity: 'reflection',
  money: 'decision',
  health: 'check-in',
  notsure: 'move',
};

function stripLeadingArticle(noun: string): string {
  return noun.replace(/^(a|an)\s+/i, '');
}

function getFirstNamedContext(data: OnboardingNewData): Context | null {
  return CONTEXTS.find((c) => data.contexts.includes(c.id) && c.id !== 'notsure') ?? null;
}

export function buildTimingHeadline(data: OnboardingNewData): string {
  const ache = getFirstSelectedAche(data);
  const context = getFirstNamedContext(data);
  const contextWord = context?.label.toLowerCase() ?? 'your days';
  return `For your ${stripLeadingArticle(ache.noun)}, living in ${contextWord} — here's Sacred Timing.`;
}

export function buildTimingActionLine(data: OnboardingNewData): string {
  const context = getFirstNamedContext(data);
  if (!context) {
    return "Favorable for the conversation you've been postponing — or the decision you keep deferring.";
  }
  const actionNoun = CONTEXT_ACTION_NOUN[context.id];
  return `Favorable for the ${actionNoun} you've been putting off — the one about ${context.label.toLowerCase()}.`;
}

export function formatMinutesAsClock(mins: number): string {
  let h = Math.floor(mins / 60);
  const m = mins % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function getFirstSelectedAche(data: OnboardingNewData): Ache {
  const first = ACHES.find((a) => data.aches.includes(a.id));
  return first ?? ACHES[0];
}

export function getVow(id: Vow['id']): Vow {
  return VOWS.find((v) => v.id === id) ?? VOWS[1];
}

// ─── Persistence — writes into the existing user_details.onboarding_data jsonb column ──
// No schema changes: this reuses the same table/column the legacy onboarding flow
// (lib/onboardingStatus.ts) already writes to, just with onboarding-new's own data shape.

function serializeOnboardingNewData(data: OnboardingNewData) {
  const vow = getVow(data.vow);
  return {
    flow: 'onboarding-new',
    aches: data.aches,
    contexts: data.contexts,
    firstQuestion: data.firstQuestion,
    vow: data.vow,
    vowName: vow.name,
    vowDays: vow.min,
    alignMode: data.alignMode,
    alignMinutes: data.alignMinutes,
    alignmentTimeLabel: formatMinutesAsClock(data.alignMinutes),
    chart: data.chart,
  };
}

export async function saveOnboardingNewCompletion(userId: string, data: OnboardingNewData): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client
    .from(USER_DETAILS_TABLE)
    .upsert(
      {
        user_id: userId,
        onboarding_completed: true,
        onboarding_step: 'completed',
        onboarding_data: serializeOnboardingNewData(data),
        updated_at: new Date().toISOString(),
      },
      { onConflict: USER_DETAILS_USER_ID_COLUMN }
    );

  if (error) throw error;
}

export type SavedAlignmentPreference = { alignMode: 'suggested' | 'fresh'; alignMinutes: number };

export async function getSavedAlignmentPreference(userId: string): Promise<SavedAlignmentPreference | null> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from(USER_DETAILS_TABLE)
    .select('onboarding_data')
    .eq(USER_DETAILS_USER_ID_COLUMN, userId)
    .maybeSingle();

  if (error || !data?.onboarding_data) return null;

  const { alignMode, alignMinutes } = data.onboarding_data as { alignMode?: unknown; alignMinutes?: unknown };
  if ((alignMode !== 'suggested' && alignMode !== 'fresh') || typeof alignMinutes !== 'number') return null;

  return { alignMode, alignMinutes };
}
