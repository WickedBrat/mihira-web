// Gurukul progress on the phone (F7): completed lessons with the reflection answer that completed
// each, the badges the account has awarded, where the reader left off, and reflection drafts.
//
// Phone first: a lesson completed here is stored at once (and works offline) and marked unsent.
// lib/gurukulSync.ts sends unsent completions to the server for signed-in users; the server awards
// badges and returns the account copy, which is merged in here. Signed-out completions stay unsent
// and move into the account at the next sign-in. Badges are only ever granted by the server; until
// then the app shows them as "to keep" (signed out) or "on the way" (signed in, not yet synced).

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { EarnedBadge, GurukulRecordSnapshot, LessonCompletion } from '@core/gurukul/types';

export const GURUKUL_PROGRESS_KEY = 'gurukul_progress_v2';
export const GURUKUL_DRAFTS_KEY = 'gurukul_reflection_drafts_v1';
export const GURUKUL_CHAPTER_CACHE_PREFIX = 'gurukul_gita_chapter_v1:';
export const GURUKUL_EXPLANATION_CACHE_PREFIX = 'gurukul_explanation_v1:';
/** Keys the older build used (progress without reflections); removed on sign-out. */
const LEGACY_KEYS = ['gurukul_progress_v1', 'gurukul_reflections_v1'];

export interface GurukulProgress {
  version: 2;
  /** Every completion this phone knows: its own and the account's. */
  completed: Record<string, LessonCompletion>;
  /** Badges the account has awarded (server-confirmed, permanent). */
  badges: Record<string, EarnedBadge>;
  /** Lesson ids completed here that the account has not confirmed yet. */
  unsent: string[];
  /** The account has kept a vow (as last reported by the server). */
  vowKept: boolean;
  current: { lessonId: string; step: number } | null;
}

export function emptyProgress(): GurukulProgress {
  return { version: 2, completed: {}, badges: {}, unsent: [], vowKept: false, current: null };
}

// ─── dates ──────────────────────────────────────────────────────────────────

const pad = (n: number) => String(n).padStart(2, '0');

/** YYYY-MM-DD for `date` in the device's time zone, or in `timeZone` when given. */
export function localDayKey(date: Date, timeZone?: string): string {
  if (!timeZone) return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function shiftDay(day: string, delta: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + delta));
  return `${utc.getUTCFullYear()}-${pad(utc.getUTCMonth() + 1)}-${pad(utc.getUTCDate())}`;
}

/**
 * Days in a row, ending today, with at least one completed lesson. A streak whose last day was
 * yesterday is still alive (today isn't over yet); one that ended earlier is 0.
 */
export function computeStreak(completedDays: string[], now: Date = new Date(), timeZone?: string): number {
  const days = new Set(completedDays);
  const today = localDayKey(now, timeZone);
  let cursor = days.has(today) ? today : shiftDay(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = shiftDay(cursor, -1);
  }
  return streak;
}

export function streakOf(progress: GurukulProgress, now: Date = new Date(), timeZone?: string): number {
  return computeStreak(Object.values(progress.completed).map((c) => localDayKey(new Date(c.completedAt), timeZone)), now, timeZone);
}

// ─── merge ──────────────────────────────────────────────────────────────────

/** Union by lesson; the first completion time stays, the newer reflection wins. */
export function mergeCompletions(
  local: Record<string, LessonCompletion>,
  remote: LessonCompletion[],
): Record<string, LessonCompletion> {
  const out: Record<string, LessonCompletion> = { ...local };
  for (const row of remote) {
    if (!row?.lessonId || Number.isNaN(Date.parse(row.completedAt))) continue;
    const mine = out[row.lessonId];
    if (!mine) {
      out[row.lessonId] = { ...row, completedAt: new Date(row.completedAt).toISOString(), reflectionAt: new Date(row.reflectionAt).toISOString() };
      continue;
    }
    const completedAt = Date.parse(row.completedAt) < Date.parse(mine.completedAt) ? new Date(row.completedAt).toISOString() : mine.completedAt;
    const theirsNewer = Date.parse(row.reflectionAt) > Date.parse(mine.reflectionAt);
    out[row.lessonId] = theirsNewer
      ? { ...mine, completedAt, reflection: row.reflection, reflectionAt: new Date(row.reflectionAt).toISOString() }
      : { ...mine, completedAt };
  }
  return out;
}

/**
 * The account's answer to a round. `sent` were the lesson ids in the request: those the account now
 * has are no longer unsent; deferred ones (and anything completed while the round was out) stay.
 */
export function applySnapshot(progress: GurukulProgress, snapshot: GurukulRecordSnapshot, sent: string[]): GurukulProgress {
  const accountHas = new Set(snapshot.lessons.map((l) => l.lessonId));
  const deferred = new Set(snapshot.deferred);
  const sentSet = new Set(sent);
  const badges = { ...progress.badges };
  for (const badge of snapshot.badges) badges[badge.id] = badge;
  return {
    ...progress,
    completed: mergeCompletions(progress.completed, snapshot.lessons),
    badges,
    vowKept: snapshot.vowKept,
    unsent: progress.unsent.filter((id) => !(sentSet.has(id) && accountHas.has(id) && !deferred.has(id))),
  };
}

// ─── storage ────────────────────────────────────────────────────────────────

type Listener = (progress: GurukulProgress) => void;
const listeners = new Set<Listener>();
const recordedListeners = new Set<() => void>();

export function subscribeGurukulProgress(listener: Listener): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Only local completions: the sync engine sends after these (sync itself never fires it). */
export function onGurukulRecorded(listener: () => void): () => void {
  recordedListeners.add(listener);
  return () => { recordedListeners.delete(listener); };
}

function isProgress(value: unknown): value is GurukulProgress {
  const v = value as GurukulProgress | null;
  return Boolean(v) && v?.version === 2 && typeof v.completed === 'object' && Array.isArray(v.unsent);
}

export async function loadGurukulProgress(): Promise<GurukulProgress> {
  try {
    const raw = await AsyncStorage.getItem(GURUKUL_PROGRESS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return isProgress(parsed) ? { ...emptyProgress(), ...parsed } : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

export async function saveGurukulProgress(progress: GurukulProgress): Promise<void> {
  try {
    await AsyncStorage.setItem(GURUKUL_PROGRESS_KEY, JSON.stringify(progress));
  } catch (err) {
    console.error('[gurukulProgress] save error', err);
  }
  listeners.forEach((l) => l(progress));
}

let writeQueue: Promise<unknown> = Promise.resolve();
/** Every read-modify-write of progress goes through here, so a sync never loses a completion. */
export function serializedGurukulWrite<T>(work: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(work, work);
  writeQueue = next.catch(() => undefined);
  return next;
}

function update(fn: (p: GurukulProgress) => GurukulProgress): Promise<GurukulProgress> {
  return serializedGurukulWrite(async () => {
    const next = fn(await loadGurukulProgress());
    await saveGurukulProgress(next);
    return next;
  });
}

/**
 * Completes a lesson with the reflection answer that completed it (the caller checks the answer is
 * long enough). Completing again keeps the first completion time and updates the answer.
 */
export async function markLessonComplete(
  lesson: { id: string; course_id: string },
  reflection: string,
  now: Date = new Date(),
): Promise<GurukulProgress> {
  const answer = reflection.trim();
  const next = await update((p) => {
    const at = now.toISOString();
    const existing = p.completed[lesson.id];
    const completion: LessonCompletion = {
      lessonId: lesson.id,
      courseId: lesson.course_id,
      completedAt: existing?.completedAt ?? at,
      reflection: answer,
      reflectionAt: at,
    };
    return {
      ...p,
      completed: { ...p.completed, [lesson.id]: completion },
      unsent: p.unsent.includes(lesson.id) ? p.unsent : [...p.unsent, lesson.id],
      current: p.current?.lessonId === lesson.id ? null : p.current,
    };
  });
  await clearReflectionDraft(lesson.id);
  recordedListeners.forEach((l) => l());
  return next;
}

export function setCurrentStep(lessonId: string, step: number): Promise<GurukulProgress> {
  return update((p) => ({ ...p, current: { lessonId, step } }));
}

// Reflection drafts: what the user is typing before the lesson is complete. Phone only; the answer
// is sent to the account only as part of a completion.

async function readDrafts(): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(GURUKUL_DRAFTS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export async function loadReflectionDraft(lessonId: string): Promise<string> {
  return (await readDrafts())[lessonId] ?? '';
}

export async function saveReflectionDraft(lessonId: string, text: string): Promise<void> {
  try {
    const all = await readDrafts();
    all[lessonId] = text;
    await AsyncStorage.setItem(GURUKUL_DRAFTS_KEY, JSON.stringify(all));
  } catch (err) {
    console.error('[gurukulProgress] saveReflectionDraft error', err);
  }
}

async function clearReflectionDraft(lessonId: string): Promise<void> {
  const all = await readDrafts();
  if (!(lessonId in all)) return;
  delete all[lessonId];
  await AsyncStorage.setItem(GURUKUL_DRAFTS_KEY, JSON.stringify(all)).catch(() => undefined);
}

// Practice: the action a reader chose to try on a lesson's "Carry it" card. The next lesson they open
// (a different one) asks how it went. Phone only; the answer is never sent anywhere.

export const GURUKUL_PRACTICE_KEY = 'gurukul_practice_v1';

export type PracticeOutcome = 'did' | 'partly' | 'not_yet';

export interface PracticeCommitment {
  lessonId: string;
  /** The practice in one line, as the lesson showed it. */
  carry: string;
  committedAt: string;
  outcome?: PracticeOutcome;
  answeredAt?: string;
}

export async function loadPractice(): Promise<PracticeCommitment | null> {
  try {
    const raw = await AsyncStorage.getItem(GURUKUL_PRACTICE_KEY);
    const parsed = raw ? (JSON.parse(raw) as PracticeCommitment) : null;
    return parsed?.lessonId && parsed.carry && parsed.committedAt ? parsed : null;
  } catch {
    return null;
  }
}

/** Replaces any earlier practice: only the latest one is asked about. */
export async function commitPractice(lessonId: string, carry: string, now: Date = new Date()): Promise<void> {
  const commitment: PracticeCommitment = { lessonId, carry, committedAt: now.toISOString() };
  await AsyncStorage.setItem(GURUKUL_PRACTICE_KEY, JSON.stringify(commitment)).catch(() => undefined);
}

/** The practice to ask about when `openingLessonId` opens: unanswered, and from another lesson. */
export async function pendingCheckIn(openingLessonId: string): Promise<PracticeCommitment | null> {
  const practice = await loadPractice();
  return practice && !practice.outcome && practice.lessonId !== openingLessonId ? practice : null;
}

export async function answerCheckIn(outcome: PracticeOutcome, now: Date = new Date()): Promise<void> {
  const practice = await loadPractice();
  if (!practice) return;
  await AsyncStorage.setItem(
    GURUKUL_PRACTICE_KEY,
    JSON.stringify({ ...practice, outcome, answeredAt: now.toISOString() }),
  ).catch(() => undefined);
}

/** Clears the person's Gurukul data from the phone (sign-out; unsent completions are kept apart first). */
export async function clearGurukulState(): Promise<void> {
  const keys = await AsyncStorage.getAllKeys().catch(() => [] as readonly string[]);
  await AsyncStorage.multiRemove([
    GURUKUL_PROGRESS_KEY,
    GURUKUL_DRAFTS_KEY,
    GURUKUL_PRACTICE_KEY,
    ...LEGACY_KEYS,
    ...keys.filter((k) => k.startsWith(GURUKUL_CHAPTER_CACHE_PREFIX)),
  ]);
  listeners.forEach((l) => l(emptyProgress()));
}
