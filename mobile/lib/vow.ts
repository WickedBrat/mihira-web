// Practice tracking. The vow itself is retired: what shows now are three streaks (lib/streaks.ts),
// counted from the parts recorded here, and "kept" means some streak reached 7 days (it opens
// Gurukul's extras and stays). The storage, sync and vow fields below are kept so accounts and
// phones carry on unchanged.
//
// Original notes (F6). Everyone keeps a vow; it defaults to Growth (onboarding no longer asks), or the
// vow chosen in onboarding by people who saw that screen. Profile can change it.
//
// A practice day is a local calendar day on which every part of the vow was done:
//   Seed:    alignment (the Daily tab's alignment loaded)
//   Growth:  alignment + a reflection marked done + a timing (muhurat) result
//   Mastery: alignment + a reflection marked done + an answered Saarthi (Ask) question + study
//            (a completed Gurukul lesson: read, and its reflection prompt answered)
// A date counts once. A date is missed only after it ends, and a missed date resets the count to
// zero. The vow is kept when the count reaches its length, and stays kept; changing the vow restarts
// the count, but "ever kept" is permanent.
//
// Progress is stored on the phone first; lib/vowSync.ts merges it with the account (union of parts
// per date) and sends what the account doesn't have yet.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { getOnboardingNewData, getVow } from '@/lib/onboardingNewStore';
import { computeStreaks, reachedUnlock, type Streak, type StreakId } from '@/lib/streaks';

export type VowId = 'seed' | 'growth' | 'mastery';
export type VowPart = 'alignment' | 'reflection' | 'timing' | 'saarthi' | 'study';

export const DEFAULT_VOW: VowId = 'growth';
export const VOW_PARTS: Record<VowId, VowPart[]> = {
  seed: ['alignment'],
  growth: ['alignment', 'reflection', 'timing'],
  mastery: ['alignment', 'reflection', 'saarthi', 'study'],
};

export const VOW_PART_LABEL: Record<VowPart, string> = {
  alignment: 'Daily alignment',
  reflection: 'Reflection',
  timing: 'Timing check',
  saarthi: 'Ask Saarthi',
  study: 'Study',
};

export function vowLength(vow: VowId): number {
  return getVow(vow).min;
}

export function isVowId(value: unknown): value is VowId {
  return value === 'seed' || value === 'growth' || value === 'mastery';
}

export interface VowState {
  vow: VowId;
  /** Local date the current vow's count started. */
  startedOn: string;
  /** A vow was kept at some point (permanent, across changes). */
  everKept: boolean;
  keptAt: string | null;
  /** When the vow was last chosen (newest wins across phones). */
  changedAt: string;
}

export interface VowProgress {
  /** Parts done per local date. */
  days: Record<string, VowPart[]>;
  /** Parts not yet sent to the account. */
  unsent: Record<string, VowPart[]>;
}

/** YYYY-MM-DD in the phone's time zone. */
export function localDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function nextDateKey(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return localDateKey(new Date(y, m - 1, d + 1));
}

export function isPracticeDay(vow: VowId, parts: VowPart[] | undefined): boolean {
  const done = new Set(parts ?? []);
  return VOW_PARTS[vow].every((part) => done.has(part));
}

export interface VowStatus {
  vow: VowId;
  length: number;
  /** Practice days in the current run (capped at length once kept). */
  count: number;
  /** The current vow has been kept. */
  kept: boolean;
  /** Any vow has ever been kept (opens Gurukul's extras: a special badge and The Steady Mind). */
  everKept: boolean;
  /** Date the current vow was kept, if it was. */
  keptOn: string | null;
  todayDone: VowPart[];
  todayRemaining: VowPart[];
  isPracticeDayToday: boolean;
  /** The three streaks (Daily alignment, Guidance, Gurukul). */
  streaks: Record<StreakId, Streak>;
}

export function computeVowStatus(state: VowState, progress: Pick<VowProgress, 'days'>, now: Date = new Date()): VowStatus {
  const length = vowLength(state.vow);
  const today = localDateKey(now);
  let count = 0;
  let keptOn: string | null = null;

  if (state.startedOn <= today) {
    for (let day = state.startedOn; day <= today; day = nextDateKey(day)) {
      const practiced = isPracticeDay(state.vow, progress.days[day]);
      if (practiced) count += 1;
      else if (day < today) count = 0; // a date is missed only after it ends
      if (count >= length) {
        keptOn = day;
        break;
      }
    }
  }

  const todayDone = (progress.days[today] ?? []).filter((part) => VOW_PARTS[state.vow].includes(part));
  const streaks = computeStreaks(progress.days, now);
  // Kept: a streak reached 7 days (the old vow's own count no longer decides it).
  const kept = reachedUnlock(streaks);
  // The old vow count's date no longer applies: when it was marked kept, else today.
  keptOn = kept ? (state.keptAt ? localDateKey(new Date(state.keptAt)) : today) : null;
  return {
    vow: state.vow,
    length,
    count: kept ? length : count,
    kept,
    everKept: state.everKept || kept,
    keptOn,
    todayDone,
    todayRemaining: VOW_PARTS[state.vow].filter((part) => !todayDone.includes(part)),
    isPracticeDayToday: isPracticeDay(state.vow, progress.days[today]),
    streaks,
  };
}

export function unionDays(a: Record<string, VowPart[]>, b: Record<string, VowPart[]>): Record<string, VowPart[]> {
  const out: Record<string, VowPart[]> = {};
  for (const source of [a, b]) {
    for (const [day, parts] of Object.entries(source)) {
      out[day] = [...new Set([...(out[day] ?? []), ...parts])];
    }
  }
  return out;
}

// ── Phone storage ──────────────────────────────────────────────────────────────────────────

export const VOW_STATE_KEY = '@mihira/vow:v1';
export const VOW_PROGRESS_KEY = '@mihira/vow-progress:v1';

export function initialVowState(now: Date = new Date()): VowState {
  const fromOnboarding = getOnboardingNewData().vow;
  return {
    vow: isVowId(fromOnboarding) ? fromOnboarding : DEFAULT_VOW,
    startedOn: localDateKey(now),
    everKept: false,
    keptAt: null,
    changedAt: new Date(0).toISOString(), // a vow chosen on any phone wins over this default
  };
}

export async function loadVowState(now: Date = new Date()): Promise<VowState> {
  try {
    const raw = await AsyncStorage.getItem(VOW_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VowState>;
      if (isVowId(parsed.vow) && typeof parsed.startedOn === 'string') {
        return { ...initialVowState(now), ...parsed } as VowState;
      }
    }
  } catch {
    // fall through to a fresh default
  }
  const fresh = initialVowState(now);
  await saveVowState(fresh);
  return fresh;
}

export async function saveVowState(state: VowState): Promise<void> {
  await AsyncStorage.setItem(VOW_STATE_KEY, JSON.stringify(state));
}

export async function loadVowProgress(): Promise<VowProgress> {
  try {
    const raw = await AsyncStorage.getItem(VOW_PROGRESS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VowProgress>;
      return { days: parsed.days ?? {}, unsent: parsed.unsent ?? {} };
    }
  } catch {
    // empty
  }
  return { days: {}, unsent: {} };
}

export async function saveVowProgress(progress: VowProgress): Promise<void> {
  // Keep about three years of recorded days, so long streaks and best runs count in full.
  const keys = Object.keys(progress.days).sort();
  const keep = new Set(keys.slice(-1100));
  const days = Object.fromEntries(Object.entries(progress.days).filter(([day]) => keep.has(day)));
  await AsyncStorage.setItem(VOW_PROGRESS_KEY, JSON.stringify({ days, unsent: progress.unsent }));
}

type Listener = () => void;
const listeners = new Set<Listener>();
export function onVowChanged(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function emitVowChanged(): void {
  for (const listener of listeners) listener();
}

// Only local changes (a part recorded, a vow chosen): the sync engine uploads after these. Kept
// separate from onVowChanged, which also fires after a sync, so a sync never triggers itself.
const recordedListeners = new Set<Listener>();
export function onVowRecorded(listener: Listener): () => void {
  recordedListeners.add(listener);
  return () => recordedListeners.delete(listener);
}
function emitVowRecorded(): void {
  for (const listener of recordedListeners) listener();
}

let writeQueue: Promise<unknown> = Promise.resolve();
function serialized<T>(work: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(work, work);
  writeQueue = next.catch(() => undefined);
  return next;
}
export { serialized as serializedVowWrite };

/**
 * Records that a part was done now (local date). A date counts once per part. Marks it unsent for
 * the account sync, and marks the vow kept when this completes it.
 */
export async function recordVowPart(part: VowPart, now: Date = new Date()): Promise<void> {
  await serialized(async () => {
    const day = localDateKey(now);
    const progress = await loadVowProgress();
    const already = progress.days[day]?.includes(part);
    if (!already) {
      progress.days[day] = [...(progress.days[day] ?? []), part];
      progress.unsent[day] = [...new Set([...(progress.unsent[day] ?? []), part])];
      await saveVowProgress(progress);
    }

    const state = await loadVowState(now);
    const status = computeVowStatus(state, progress, now);
    if (status.kept && !state.everKept) {
      await saveVowState({ ...state, everKept: true, keptAt: now.toISOString() });
    }
  });
  emitVowChanged();
  emitVowRecorded();
}

/**
 * Profile: choose a vow. The count starts again from tomorrow (parts already done today were done
 * for the old vow, so the new count is 0 right after the change); "ever kept" stays.
 */
export async function chooseVow(vow: VowId, now: Date = new Date()): Promise<VowState> {
  const next = await serialized(async () => {
    const state = await loadVowState(now);
    const updated: VowState = { ...state, vow, startedOn: nextDateKey(localDateKey(now)), changedAt: now.toISOString() };
    await saveVowState(updated);
    return updated;
  });
  emitVowChanged();
  emitVowRecorded();
  return next;
}
