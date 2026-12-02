// Daily Arth reflections the user marked done, by local calendar date. Phone only for now; the vow
// tracking in a later phase reads this ("a reflection marked done" is one part of a Growth or
// Mastery practice day). Opening the reflection screen and leaving records nothing.

import AsyncStorage from '@react-native-async-storage/async-storage';

export const REFLECTION_DONE_KEY = '@mihira/reflection-done:v1';
const KEEP_DAYS = 120;

export type ReflectionDoneEntry = { quoteId: number; doneAt: string };
type ReflectionDoneLog = Record<string, ReflectionDoneEntry>;

/** YYYY-MM-DD in the phone's local time zone. */
export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function loadLog(): Promise<ReflectionDoneLog> {
  try {
    const raw = await AsyncStorage.getItem(REFLECTION_DONE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as ReflectionDoneLog) : {};
  } catch {
    return {};
  }
}

function prune(log: ReflectionDoneLog): ReflectionDoneLog {
  const keys = Object.keys(log).sort();
  return Object.fromEntries(keys.slice(-KEEP_DAYS).map((key) => [key, log[key]]));
}

/** Records that today's (local date of `now`) reflection was done. A date counts once. */
export async function markReflectionDone(quoteId: number, now: Date = new Date()): Promise<void> {
  const log = await loadLog();
  const key = toLocalDateKey(now);
  if (!log[key]) log[key] = { quoteId, doneAt: now.toISOString() };
  await AsyncStorage.setItem(REFLECTION_DONE_KEY, JSON.stringify(prune(log)));
}

export async function getReflectionDone(dateKey: string): Promise<ReflectionDoneEntry | null> {
  return (await loadLog())[dateKey] ?? null;
}

export async function isReflectionDoneOn(date: Date): Promise<boolean> {
  return (await getReflectionDone(toLocalDateKey(date))) !== null;
}
