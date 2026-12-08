// core/vedic/personalDay.ts
// How a day sits with one person's birth Moon, the two classic checks for choosing a day:
//  - Tara Bala: the day's nakshatra counted from the birth nakshatra, in cycles of nine taras.
//  - Chandra Bala: the day's Moon sign counted from the birth Moon sign (the 8th is Chandrashtama).
// The day is read at 6 AM local time (near sunrise everywhere timings are offered), and spans()
// splits a day where the Moon changes nakshatra or sign.
import { siderealMoonLongitude } from './preciseEphemeris';
import { parseBirthDt } from './ayanamsha';
import { birthInstantUTC, NAKSHATRAS } from './chart';
import { utcOffsetMinutes } from './localTime';
import { SIGNS, type SignName } from './types';

const NAK_SPAN = 360 / 27;
const MINUTE = 60000;
const DAY_HOUR = 6;

export interface BirthMoon {
  /** 0–26 (3 = Rohini). */
  nakshatra: number;
  /** 0–11 (0 = Aries). */
  sign: number;
}

export type TaraName = 'Janma' | 'Sampat' | 'Vipat' | 'Kshema' | 'Pratyak' | 'Sadhana' | 'Naidhana' | 'Mitra' | 'Parama Mitra';
export type Quality = 'good' | 'neutral' | 'avoid';
/** strong: both checks favour you; careful: an unfavourable tara or Chandrashtama; steady: the rest. */
export type DayFeel = 'strong' | 'steady' | 'careful';

export const TARA_NAMES: TaraName[] = ['Janma', 'Sampat', 'Vipat', 'Kshema', 'Pratyak', 'Sadhana', 'Naidhana', 'Mitra', 'Parama Mitra'];
const TARA_QUALITY: Quality[] = ['neutral', 'good', 'avoid', 'good', 'avoid', 'good', 'avoid', 'good', 'good'];
/** Moon's house from the birth Moon sign → quality (1, 3, 6, 7, 10, 11 favour; 4, 8, 12 don't). */
const CHANDRA_QUALITY: Quality[] = ['good', 'neutral', 'good', 'avoid', 'neutral', 'good', 'good', 'avoid', 'neutral', 'good', 'good', 'avoid'];

export interface PersonalReading {
  /** The day's Moon: nakshatra 0–26 and sign 0–11. */
  nakshatra: number;
  sign: number;
  tara: { name: TaraName; /** 1–9 */ number: number; quality: Quality };
  chandra: { /** 1–12 from the birth Moon sign */ house: number; quality: Quality; chandrashtama: boolean };
  feel: DayFeel;
}

export interface PersonalSpan {
  /** Epoch ms. */
  start: number;
  end: number;
  reading: PersonalReading;
}

export function nakshatraName(i: number): string {
  return NAKSHATRAS[((i % 27) + 27) % 27];
}

export function signName(i: number): SignName {
  return SIGNS[((i % 12) + 12) % 12];
}

export function moonAt(ms: number): { nakshatra: number; sign: number } {
  const lng = siderealMoonLongitude(ms);
  return { nakshatra: Math.floor(lng / NAK_SPAN) % 27, sign: Math.floor(lng / 30) % 12 };
}

/**
 * The birth Moon from a `DD/MM/YYYY, h:mm AM/PM` birth_dt. With the birthplace's coordinates the
 * time is read on that place's clock; without them, on the phone's.
 */
export function birthMoonOf(birthDt: string, coords?: { lat: number; lng: number } | null): BirthMoon | null {
  if (!birthDt) return null;
  try {
    const { year, month, day, hour, minute } = parseBirthDt(birthDt);
    const ms = coords
      ? birthInstantUTC(year, month, day, hour, minute, coords.lat, coords.lng)
      : new Date(year, month - 1, day, hour, minute).getTime();
    if (!Number.isFinite(ms)) return null;
    return moonAt(ms);
  } catch {
    return null;
  }
}

export function readingFor(birth: BirthMoon, moon: { nakshatra: number; sign: number }): PersonalReading {
  const count = ((moon.nakshatra - birth.nakshatra + 27) % 27) + 1;
  const taraIdx = (count - 1) % 9;
  const house = ((moon.sign - birth.sign + 12) % 12) + 1;
  const tara = { name: TARA_NAMES[taraIdx], number: taraIdx + 1, quality: TARA_QUALITY[taraIdx] };
  const chandra = { house, quality: CHANDRA_QUALITY[house - 1], chandrashtama: house === 8 };
  const feel: DayFeel = tara.quality === 'avoid' || chandra.chandrashtama
    ? 'careful'
    : tara.quality === 'good' && chandra.quality === 'good' ? 'strong' : 'steady';
  return { nakshatra: moon.nakshatra, sign: moon.sign, tara, chandra, feel };
}

/** Epoch ms of a local wall time (YYYY-MM-DD, hour) in a time zone. */
export function localInstant(date: string, hour: number, timeZone: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const wall = Date.UTC(y, m - 1, d, hour);
  let ms = wall - utcOffsetMinutes(wall, timeZone) * MINUTE;
  // Once more, in case the guess crossed a daylight-saving change.
  ms = wall - utcOffsetMinutes(ms, timeZone) * MINUTE;
  return ms;
}

/** The day as it reads for this person, at 6 AM local time. */
export function personalDay(date: string, timeZone: string, birth: BirthMoon): PersonalReading {
  return readingFor(birth, moonAt(localInstant(date, DAY_HOUR, timeZone)));
}

/** Every day of a month (month 0–11) → its reading. */
export function personalMonth(year: number, month: number, timeZone: string, birth: BirthMoon): Map<string, PersonalReading> {
  const out = new Map<string, PersonalReading>();
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  for (let d = 1; d <= days; d++) {
    const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    out.set(date, personalDay(date, timeZone, birth));
  }
  return out;
}

const sameMoon = (a: { nakshatra: number; sign: number }, b: { nakshatra: number; sign: number }) =>
  a.nakshatra === b.nakshatra && a.sign === b.sign;

/**
 * The day from 6 AM to 6 AM the next morning, split where the Moon changes nakshatra or sign
 * (to the minute). Usually one or two spans.
 */
export function personalSpans(date: string, timeZone: string, birth: BirthMoon): PersonalSpan[] {
  const from = localInstant(date, DAY_HOUR, timeZone);
  const [y, m, d] = date.split('-').map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
  const to = localInstant(next, DAY_HOUR, timeZone);
  const step = 30 * MINUTE;
  const spans: PersonalSpan[] = [];
  let start = from;
  let current = moonAt(from);
  for (let t = from + step; t <= to; t = Math.min(t + step, to)) {
    const moon = moonAt(t);
    if (!sameMoon(moon, current)) {
      // The change is inside (t - step, t]: narrow it to the minute.
      let lo = t - step;
      let hi = t;
      while (hi - lo > MINUTE) {
        const mid = Math.floor((lo + hi) / 2);
        if (sameMoon(moonAt(mid), current)) lo = mid; else hi = mid;
      }
      spans.push({ start, end: hi, reading: readingFor(birth, current) });
      start = hi;
      current = moonAt(hi);
    }
    if (t === to) break;
  }
  spans.push({ start, end: to, reading: readingFor(birth, current) });
  return spans;
}
