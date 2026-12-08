// Pure helpers for the personal layer of Sacred Timing: what a day means for the person (Tara Bala
// and Chandra Bala from their birth Moon) and which dates hold one of their saved Muhurat plans.
import type { SavedMuhurat } from '@core/types/muhurat';
import {
  nakshatraName, signName, type BirthMoon, type DayFeel, type PersonalReading, type TaraName,
} from '@core/vedic/personalDay';
import { todayIn } from '../calendar/calendarModel';

export const FEEL_TITLE: Record<DayFeel, string> = {
  strong: 'A strong day for you',
  steady: 'A steady day for you',
  careful: 'A day to go gently',
};

/** One-line marks for the calendar legend and accessibility labels. */
export const FEEL_SHORT: Record<DayFeel, string> = {
  strong: 'strong day for you',
  steady: 'steady day for you',
  careful: 'go gently',
};

const TARA_MEANING: Record<TaraName, string> = {
  Janma: 'your birth star, keep it simple',
  Sampat: 'the star of gain',
  Vipat: 'the star of obstacles',
  Kshema: 'the star of wellbeing',
  Pratyak: 'the star of resistance',
  Sadhana: 'the star of achievement',
  Naidhana: 'the star of loss',
  Mitra: 'the friendly star',
  'Parama Mitra': 'the most friendly star',
};

export function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
  return `${n}${s}`;
}

export interface PersonalCopy {
  title: string;
  /** "Moon in Hasta, your Sampat tara: the star of gain." */
  tara: string;
  /** "Moon in Virgo, 5th from your Moon sign Taurus." */
  chandra: string;
}

export function personalCopy(reading: PersonalReading, birth: BirthMoon): PersonalCopy {
  const { tara, chandra } = reading;
  const chandraNote = chandra.chandrashtama
    ? ': Chandrashtama, not a day to begin new things'
    : chandra.quality === 'good' ? ', which supports you' : chandra.quality === 'avoid' ? ', which weighs on you' : '';
  return {
    title: FEEL_TITLE[reading.feel],
    tara: `Moon in ${nakshatraName(reading.nakshatra)}, your ${tara.name} tara: ${TARA_MEANING[tara.name]}.`,
    chandra: `Moon in ${signName(reading.sign)}, ${ordinal(chandra.house)} from your Moon sign ${signName(birth.sign)}${chandraNote}.`,
  };
}

export interface DatedPlan {
  /** Local date of the plan's best window (YYYY-MM-DD). */
  date: string;
  /** Best window start (ISO). */
  start: string;
  timeZone: string | null;
  item: SavedMuhurat;
}

/** Saved Muhurat plans by the date of their best window, read on the clock they were searched for. */
export function plansByDate(items: SavedMuhurat[]): Map<string, DatedPlan[]> {
  const out = new Map<string, DatedPlan[]>();
  for (const item of items) {
    const best = item.result.rankedWindows?.[0];
    if (!best?.start) continue;
    const ms = Date.parse(best.start);
    if (Number.isNaN(ms)) continue;
    const timeZone = item.result.location?.timeZone ?? null;
    const date = todayIn(timeZone, new Date(ms));
    const list = out.get(date) ?? [];
    list.push({ date, start: best.start, timeZone, item });
    out.set(date, list);
  }
  return out;
}

/** "Housewarming" from a saved search's description, kept short for one line. */
export function planTitle(item: SavedMuhurat): string {
  const text = item.eventDescription.trim().replace(/\s+/g, ' ');
  return text.length > 48 ? `${text.slice(0, 47).trimEnd()}…` : text || 'Your plan';
}
