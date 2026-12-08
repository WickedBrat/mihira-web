// Streaks: one each for Daily alignment, Guidance and Gurukul, counted from the parts recorded per
// local date (lib/vow.ts stores and syncs them: alignment, saarthi, study).
//
// A day counts when its part was done that day. Today isn't missed until it ends. One missed day a
// week is forgiven: the streak holds (it doesn't grow), and the next miss within 7 days of it resets
// the streak to zero. Best is the longest run in the days kept on the phone.
// Any streak reaching UNLOCK_STREAK days opens Gurukul's extras (The Steady Mind and a badge),
// permanently.

export type StreakId = 'alignment' | 'guidance' | 'gurukul';
export type StreakPart = 'alignment' | 'saarthi' | 'study';

export const STREAK_IDS: StreakId[] = ['alignment', 'guidance', 'gurukul'];
export const STREAK_PART: Record<StreakId, StreakPart> = { alignment: 'alignment', guidance: 'saarthi', gurukul: 'study' };
export const STREAK_LABEL: Record<StreakId, string> = { alignment: 'Daily alignment', guidance: 'Guidance', gurukul: 'Gurukul' };
/** What keeps each streak alive, for the person. */
export const STREAK_HOW: Record<StreakId, string> = {
  alignment: 'Open your daily alignment',
  guidance: 'Ask for guidance',
  gurukul: 'Finish a lesson',
};
export const UNLOCK_STREAK = 7;
const FREE_MISS_EVERY_DAYS = 7;

export interface Streak {
  id: StreakId;
  /** Days in the current run (forgiven misses hold it, they don't add). */
  count: number;
  /** Longest run. */
  best: number;
  doneToday: boolean;
  /** The forgiven miss in the last 7 days, if one was used; another miss before then resets. */
  freeMissUsedOn: string | null;
}

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function toDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function nextDay(key: string): string {
  const d = toDate(key);
  return dateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1));
}

/** Whole days from a to b (local dates). */
export function daysBetween(a: string, b: string): number {
  return Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86400000);
}

export function computeStreak(id: StreakId, days: Record<string, readonly string[]>, now: Date = new Date()): Streak {
  const part = STREAK_PART[id];
  const today = dateKey(now);
  const done = Object.keys(days).filter((day) => day <= today && days[day]?.includes(part)).sort();
  if (!done.length) return { id, count: 0, best: 0, doneToday: false, freeMissUsedOn: null };

  const doneSet = new Set(done);
  let count = 0;
  let best = 0;
  let freeMiss: string | null = null;
  for (let day = done[0]; day <= today; day = nextDay(day)) {
    if (doneSet.has(day)) {
      count += 1;
      best = Math.max(best, count);
    } else if (day < today && count > 0) {
      if (!freeMiss || daysBetween(freeMiss, day) >= FREE_MISS_EVERY_DAYS) {
        freeMiss = day;
      } else {
        count = 0;
        freeMiss = null;
      }
    }
  }
  const freeMissUsedOn = count > 0 && freeMiss && daysBetween(freeMiss, today) < FREE_MISS_EVERY_DAYS ? freeMiss : null;
  return { id, count, best, doneToday: doneSet.has(today), freeMissUsedOn };
}

export function computeStreaks(days: Record<string, readonly string[]>, now: Date = new Date()): Record<StreakId, Streak> {
  return {
    alignment: computeStreak('alignment', days, now),
    guidance: computeStreak('guidance', days, now),
    gurukul: computeStreak('gurukul', days, now),
  };
}

/** Some streak has reached UNLOCK_STREAK days (now or before). */
export function reachedUnlock(streaks: Record<StreakId, Streak>): boolean {
  return STREAK_IDS.some((id) => streaks[id].best >= UNLOCK_STREAK);
}
