// core/vedic/timing.ts
// Day timings for the Sacred Timing day view (FEATURE_PLAN F9): Rahu Kaal, Yamaganda, Gulika,
// Durmuhurta, Abhijit, Brahma muhurta, day and night Chaughadiya, Hora, Bhadra spans and the
// tithi / nakshatra / yoga changes inside the day, and any eclipse visible at the place with its sutak.
//
// Built only on panchang.ts / preciseEphemeris.ts (precise sunrise and Moon), never on the
// low-precision muhurat.ts, so the day view, the calendar and the planner never disagree.
// Conventions follow Drik Panchang (checked against its pages for New Delhi, Mumbai,
// New York and London across 2026; see __tests__/vedic/fixtures/drik-day-timings-2026.ts).
import {
  isBhadra, nakshatraAt, preciseSunriseSunset, preciseTithiAt, tithiName, yogaAt,
  type Place,
} from './panchang';
import { addDays, localIso } from './localTime';
import { eclipsesBetween } from './eclipses';

export type PeriodKind =
  | 'brahma-muhurta' | 'rahu-kaal' | 'yamaganda' | 'gulika' | 'durmuhurta' | 'abhijit'
  | 'chaughadiya' | 'hora' | 'bhadra' | 'tithi-change' | 'nakshatra-change' | 'yoga-change'
  | 'eclipse' | 'sutak';

export type PeriodQuality = 'good' | 'avoid' | 'neutral';

export interface DayPeriod {
  kind: PeriodKind;
  /** Display name, e.g. "Rahu Kaal", "Amrit", "Hora of Jupiter", "Rohini begins". */
  name: string;
  /** Local time with the zone's offset, to the minute, e.g. 2026-06-21T17:37+05:30. */
  start: string;
  end: string;
  quality: PeriodQuality;
  /** One line on why the period is good, to avoid or neutral. */
  reason: string;
  /** The rule used and where it comes from. */
  source: string;
  /** True for periods after sunset (night Chaughadiya, night Hora, night Durmuhurta). */
  night?: boolean;
  /** Abhijit on Wednesday: shown, but weak. */
  weak?: boolean;
}

export interface DayTimings {
  date: string;
  timeZone: string;
  /** 0 = Sunday … 6 = Saturday (civil weekday of `date`, the vara from sunrise). */
  weekday: number;
  sunrise: string;
  sunset: string;
  nextSunrise: string;
  /** All periods ordered by start (instants such as a tithi change have start = end). */
  periods: DayPeriod[];
}

const MIN = 60000;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// ---------------------------------------------------------------------------
// Weekday tables (index 0 = Sunday). Parts are 1-based.

/** Daytime in 8 equal parts: which part is Rahu Kaal, Yamaganda, Gulika (standard table). */
export const RAHU_PART = [8, 2, 7, 5, 6, 4, 3];
export const YAMAGANDA_PART = [5, 4, 3, 2, 1, 7, 6];
export const GULIKA_PART = [7, 6, 5, 4, 3, 2, 1];

/**
 * Durmuhurta by weekday: day muhurtas (1–15 from sunrise) and night muhurtas (1–15 from sunset).
 * Sun 14; Mon 9, 12; Tue 4 and night 7; Wed 8; Thu 6, 12; Fri 4, 9; Sat 1, 2 — the table
 * Drik Panchang prints.
 */
export const DURMUHURTA: { day: number[]; night: number[] }[] = [
  { day: [14], night: [] },
  { day: [9, 12], night: [] },
  { day: [4], night: [7] },
  { day: [8], night: [] },
  { day: [6, 12], night: [] },
  { day: [4, 9], night: [] },
  { day: [1, 2], night: [] },
];

export type ChaughadiyaName = 'Udveg' | 'Char' | 'Labh' | 'Amrit' | 'Kaal' | 'Shubh' | 'Rog';
export const CHAUGHADIYA_ORDER: ChaughadiyaName[] = ['Udveg', 'Char', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog'];
/** First day Chaughadiya by weekday, as an index into CHAUGHADIYA_ORDER. */
export const CHAUGHADIYA_DAY_START = [0, 3, 6, 2, 5, 1, 4];

/** Day: start at the weekday's entry and step +1. Night: start 5 further on and step +5. */
export function chaughadiyaSequence(weekday: number, night: boolean): ChaughadiyaName[] {
  const start = (CHAUGHADIYA_DAY_START[weekday] + (night ? 5 : 0)) % 7;
  const step = night ? 5 : 1;
  return Array.from({ length: 8 }, (_, i) => CHAUGHADIYA_ORDER[(start + i * step) % 7]);
}

const CHAUGHADIYA_INFO: Record<ChaughadiyaName, { quality: PeriodQuality; meaning: string }> = {
  Amrit: { quality: 'good', meaning: 'Amrit (nectar), the best Chaughadiya for any work' },
  Shubh: { quality: 'good', meaning: 'Shubh (auspicious), good for ceremonies and new starts' },
  Labh: { quality: 'good', meaning: 'Labh (gain), good for business, study and purchases' },
  Char: { quality: 'neutral', meaning: 'Char (moving), fine for travel and routine work' },
  Udveg: { quality: 'avoid', meaning: 'Udveg (anxiety), ruled by the Sun; avoid new beginnings' },
  Rog: { quality: 'avoid', meaning: 'Rog (illness), ruled by Mars; avoid new beginnings' },
  Kaal: { quality: 'avoid', meaning: 'Kaal (loss), ruled by Saturn; avoid new beginnings' },
};

export type HoraLord = 'Sun' | 'Venus' | 'Mercury' | 'Moon' | 'Saturn' | 'Jupiter' | 'Mars';
/** Chaldean order (slowest to fastest), the order successive horas follow. */
export const CHALDEAN_ORDER: HoraLord[] = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'];
export const WEEKDAY_LORD: HoraLord[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

/** The 24 hora lords from sunrise: the first is the weekday's lord, then Chaldean order. */
export function horaSequence(weekday: number): HoraLord[] {
  const first = CHALDEAN_ORDER.indexOf(WEEKDAY_LORD[weekday]);
  return Array.from({ length: 24 }, (_, i) => CHALDEAN_ORDER[(first + i) % 7]);
}

const HORA_USE: Record<HoraLord, string> = {
  Sun: 'government work, authority and health',
  Moon: 'travel, family and anything to do with water',
  Mars: 'property, courage and physical effort',
  Mercury: 'study, writing, trade and communication',
  Jupiter: 'learning, worship, marriage and finance',
  Venus: 'arts, relationships, clothes and comforts',
  Saturn: 'labour, repairs and long-term work',
};

const NAKSHATRAS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
  'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada',
  'Uttara Bhadrapada', 'Revati',
];
const YOGAS = [
  'Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula',
  'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyan', 'Parigha',
  'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti',
];
export const nakshatraName = (i: number) => NAKSHATRAS[i];
export const yogaName = (i: number) => YOGAS[i];

const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;

// ---------------------------------------------------------------------------

interface Span { start: number; end: number }

/** Instants in (from, to] where `f` changes value: 10-minute scan, then bisection to 1 s. */
function changes(from: number, to: number, f: (t: number) => number): { at: number; before: number; after: number }[] {
  const out: { at: number; before: number; after: number }[] = [];
  const step = 10 * MIN;
  let t0 = from;
  let v0 = f(t0);
  while (t0 < to) {
    const t1 = Math.min(t0 + step, to);
    const v1 = f(t1);
    if (v1 !== v0) {
      let lo = t0; let hi = t1;
      while (hi - lo > 1000) { const mid = (lo + hi) / 2; if (f(mid) === v0) lo = mid; else hi = mid; }
      out.push({ at: hi, before: v0, after: f(hi) });
      // A second change inside the same 10 minutes is impossible for tithi, nakshatra and yoga.
    }
    t0 = t1; v0 = v1;
  }
  return out;
}

function weekdayOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/**
 * All day-view periods for a local civil date at a place. The day runs from local sunrise to
 * the next sunrise (the Hindu day), with Brahma muhurta just before sunrise.
 */
export function dayPeriods(date: string, place: Place): DayTimings {
  const tz = place.timeZone;
  const iso = (ms: number) => localIso(ms, tz);
  const { sunrise, sunset } = preciseSunriseSunset(date, place);
  const nextSunrise = preciseSunriseSunset(addDays(date, 1), place).sunrise;
  const prevSunset = preciseSunriseSunset(addDays(date, -1), place).sunset;
  const weekday = weekdayOf(date);
  const day = WEEKDAYS[weekday];

  const dayLen = sunset - sunrise;
  const nightLen = nextSunrise - sunset;
  const eighth = dayLen / 8;
  const dayMuhurta = dayLen / 15;
  const nightMuhurta = nightLen / 15;
  const periods: DayPeriod[] = [];
  const push = (p: Omit<DayPeriod, 'start' | 'end'>, s: Span) => periods.push({ ...p, start: iso(s.start), end: iso(s.end) });

  // Brahma muhurta: night (previous sunset → sunrise) in 15 muhurtas; the 14th.
  const prevNightMuhurta = (sunrise - prevSunset) / 15;
  push({
    kind: 'brahma-muhurta', name: 'Brahma Muhurta', quality: 'good',
    reason: 'The quiet hour before dawn, best for meditation, prayer and study',
    source: 'Night from sunset to sunrise in 15 muhurtas; the 14th (one muhurta, ending one muhurta before sunrise), as Drik Panchang',
  }, { start: sunrise - 2 * prevNightMuhurta, end: sunrise - prevNightMuhurta });

  // Rahu Kaal, Yamaganda, Gulika.
  const part = (n: number): Span => ({ start: sunrise + (n - 1) * eighth, end: sunrise + n * eighth });
  push({
    kind: 'rahu-kaal', name: 'Rahu Kaal', quality: 'avoid',
    reason: 'Ruled by Rahu; avoid starting anything new, travel or signing',
    source: `Sunrise to sunset in 8 equal parts; the ${ordinal(RAHU_PART[weekday])} on ${day} (standard weekday table)`,
  }, part(RAHU_PART[weekday]));
  push({
    kind: 'yamaganda', name: 'Yamaganda', quality: 'avoid',
    reason: 'Ruled by Yama; inauspicious for new work and journeys',
    source: `Sunrise to sunset in 8 equal parts; the ${ordinal(YAMAGANDA_PART[weekday])} on ${day} (standard weekday table)`,
  }, part(YAMAGANDA_PART[weekday]));
  push({
    kind: 'gulika', name: 'Gulika Kaal', quality: 'avoid',
    reason: 'Ruled by Gulika (son of Saturn); what starts now tends to repeat, so avoid auspicious work',
    source: `Sunrise to sunset in 8 equal parts; the ${ordinal(GULIKA_PART[weekday])} on ${day} (standard weekday table)`,
  }, part(GULIKA_PART[weekday]));

  // Durmuhurta.
  const dm = DURMUHURTA[weekday];
  for (const n of dm.day) {
    push({
      kind: 'durmuhurta', name: 'Durmuhurta', quality: 'avoid',
      reason: 'An inauspicious muhurta for this weekday; avoid ceremonies and new starts',
      source: `Sunrise to sunset in 15 muhurtas; the ${ordinal(n)} on ${day} (weekday table as Drik Panchang)`,
    }, { start: sunrise + (n - 1) * dayMuhurta, end: sunrise + n * dayMuhurta });
  }
  for (const n of dm.night) {
    push({
      kind: 'durmuhurta', name: 'Durmuhurta', quality: 'avoid', night: true,
      reason: 'An inauspicious night muhurta for this weekday; avoid ceremonies and new starts',
      source: `Sunset to next sunrise in 15 muhurtas; the ${ordinal(n)} on ${day} night (weekday table)`,
    }, { start: sunset + (n - 1) * nightMuhurta, end: sunset + n * nightMuhurta });
  }

  // Abhijit: the 8th of 15 day muhurtas; weak on Wednesday.
  const wednesday = weekday === 3;
  push({
    kind: 'abhijit', name: 'Abhijit Muhurta', quality: wednesday ? 'neutral' : 'good',
    ...(wednesday ? { weak: true } : {}),
    reason: wednesday
      ? 'Abhijit is weak on Wednesday (it coincides with Durmuhurta); not recommended for important work'
      : 'The midday muhurta, strong enough to outweigh many faults; good for any important work',
    source: 'Sunrise to sunset in 15 muhurtas; the 8th (not noon ± 24 min). Drik Panchang lists none on Wednesday',
  }, { start: sunrise + 7 * dayMuhurta, end: sunrise + 8 * dayMuhurta });

  // Chaughadiya, day and night.
  for (const night of [false, true]) {
    const base = night ? sunset : sunrise;
    const len = (night ? nightLen : dayLen) / 8;
    chaughadiyaSequence(weekday, night).forEach((name, i) => {
      const info = CHAUGHADIYA_INFO[name];
      push({
        kind: 'chaughadiya', name, quality: info.quality, ...(night ? { night: true } : {}),
        reason: info.meaning,
        source: night
          ? `Sunset to next sunrise in 8 parts; ${day} night starts with ${chaughadiyaSequence(weekday, true)[0]} and steps 5 places through Udveg, Char, Labh, Amrit, Kaal, Shubh, Rog`
          : `Sunrise to sunset in 8 parts; ${day} starts with ${chaughadiyaSequence(weekday, false)[0]} and follows Udveg, Char, Labh, Amrit, Kaal, Shubh, Rog`,
      }, { start: base + i * len, end: base + (i + 1) * len });
    });
  }

  // Hora: 12 unequal hours by day, 12 by night.
  horaSequence(weekday).forEach((lord, i) => {
    const night = i >= 12;
    const len = (night ? nightLen : dayLen) / 12;
    const start = (night ? sunset : sunrise) + (i % 12) * len;
    push({
      kind: 'hora', name: `Hora of ${lord}`, quality: 'neutral', ...(night ? { night: true } : {}),
      reason: `Suited to ${HORA_USE[lord]}`,
      source: `${night ? 'Sunset to next sunrise' : 'Sunrise to sunset'} in 12 horas; the first of the day belongs to ${WEEKDAY_LORD[weekday]} (lord of ${day}), then Chaldean order Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon`,
    }, { start, end: start + len });
  });

  // Bhadra (Vishti karana) spans touching the day.
  const bhadraEdges = changes(sunrise, nextSunrise, (t) => (isBhadra(t) ? 1 : 0));
  const spans: Span[] = [];
  let open: number | null = isBhadra(sunrise) ? findEdgeBackward(sunrise) : null;
  for (const e of bhadraEdges) {
    if (e.after === 1) open = e.at;
    else if (open !== null) { spans.push({ start: open, end: e.at }); open = null; }
  }
  if (open !== null) spans.push({ start: open, end: findEdgeForward(nextSunrise) });
  for (const s of spans) {
    push({
      kind: 'bhadra', name: 'Bhadra (Vishti)', quality: 'avoid',
      reason: 'Vishti karana; auspicious ceremonies are avoided while Bhadra lasts',
      source: 'Karana = half a tithi (6° of Moon–Sun elongation); the 8th of each 7-karana cycle is Vishti (Bhadra). Precise Moon (Meeus ch. 47)',
    }, s);
  }

  // Eclipses seen from the place, and their sutak, where they touch this Hindu day.
  for (const e of eclipsesBetween(sunrise - 1.5 * 86400000, nextSunrise + 1.5 * 86400000, place)) {
    const l = e.local;
    if (!l.visible || !l.start || !l.end) continue;
    const seenStart = Date.parse(l.start), seenEnd = Date.parse(l.end);
    const body = e.kind === 'lunar' ? 'Moon' : 'Sun';
    const grahan = e.kind === 'lunar' ? 'Chandra Grahan' : 'Surya Grahan';
    if (e.sutak) {
      const sStart = Date.parse(e.sutak.start);
      if (sStart < nextSunrise && seenEnd > sunrise) {
        periods.push({
          kind: 'sutak', name: `Sutak (${grahan})`, start: e.sutak.start, end: e.sutak.end, quality: 'avoid',
          reason: `Inauspicious span before the eclipse: new work, ceremonies and, by tradition, cooking and eating are avoided. For children, the elderly and the sick it begins at ${e.sutak.vulnerableStart.slice(11, 16)}`,
          source: e.sutak.rule,
        });
      }
    }
    if (seenStart < nextSunrise && seenEnd > sunrise) {
      const edge = l.startsWith === 'moonrise' ? '; the Moon rises already eclipsed'
        : l.startsWith === 'sunrise' ? '; the Sun rises already eclipsed'
        : l.endsWith === 'moonset' ? '; the Moon sets still eclipsed'
        : l.endsWith === 'sunset' ? '; the Sun sets still eclipsed' : '';
      periods.push({
        kind: 'eclipse', name: `${grahan} (${l.type})`, start: l.start, end: l.end,
        quality: l.type === 'penumbral' ? 'neutral' : 'avoid',
        reason: l.type === 'penumbral'
          ? `Penumbral lunar eclipse: the Moon dims only faintly, and no sutak is observed${edge}`
          : `The ${body} is eclipsed (${l.type} here) while above the horizon${edge}. Japa and prayer are favoured; other activity is avoided`,
        source: e.source,
      });
    }
  }

  // Tithi, nakshatra and yoga changes between sunrise and next sunrise.
  for (const c of changes(sunrise, nextSunrise, preciseTithiAt)) {
    const t = tithiName(c.after);
    push({
      kind: 'tithi-change', name: `${t.paksha} ${t.name} begins`, quality: 'neutral',
      reason: `${tithiName(c.before).name} ends and ${t.name} begins`,
      source: 'Tithi = 12° of Moon–Sun elongation; precise Sun (VSOP87) and Moon (Meeus ch. 47)',
    }, { start: c.at, end: c.at });
  }
  for (const c of changes(sunrise, nextSunrise, nakshatraAt)) {
    push({
      kind: 'nakshatra-change', name: `${NAKSHATRAS[c.after]} begins`, quality: 'neutral',
      reason: `The Moon leaves ${NAKSHATRAS[c.before]} and enters ${NAKSHATRAS[c.after]}`,
      source: 'Nakshatra = 13°20′ of sidereal (Lahiri) Moon longitude; precise Moon (Meeus ch. 47)',
    }, { start: c.at, end: c.at });
  }
  for (const c of changes(sunrise, nextSunrise, yogaAt)) {
    push({
      kind: 'yoga-change', name: `${YOGAS[c.after]} yoga begins`, quality: 'neutral',
      reason: `${YOGAS[c.before]} yoga ends and ${YOGAS[c.after]} begins`,
      source: 'Yoga = 13°20′ of sidereal Sun + Moon longitude (Lahiri)',
    }, { start: c.at, end: c.at });
  }

  const order: PeriodKind[] = [
    'tithi-change', 'nakshatra-change', 'yoga-change', 'brahma-muhurta', 'rahu-kaal', 'yamaganda', 'gulika',
    'sutak', 'eclipse', 'durmuhurta', 'abhijit', 'bhadra', 'chaughadiya', 'hora',
  ];
  periods.sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || order.indexOf(a.kind) - order.indexOf(b.kind));

  return { date, timeZone: tz, weekday, sunrise: iso(sunrise), sunset: iso(sunset), nextSunrise: iso(nextSunrise), periods };
}

/** Start of the Bhadra span containing `t` (scans back at most a day). */
function findEdgeBackward(t: number): number {
  const e = changes(t - 86400000, t, (x) => (isBhadra(x) ? 1 : 0)).filter((c) => c.after === 1);
  return e.length ? e[e.length - 1].at : t;
}
/** End of the Bhadra span containing `t` (scans forward at most a day). */
function findEdgeForward(t: number): number {
  const e = changes(t, t + 86400000, (x) => (isBhadra(x) ? 1 : 0)).find((c) => c.after === 0);
  return e ? e.at : t;
}
