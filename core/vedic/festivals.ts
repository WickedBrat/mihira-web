// core/vedic/festivals.ts
// Festival dates for any year and place, from the precise panchang in panchang.ts.
// Rules follow Drik Panchang's Smarta conventions (where Drik lists a second
// Vaishnava / ISKCON / Gauna date, the Smarta date is the one returned here).
import {
  lunarMonthsBetween, monthLabel, nakshatraAt, preciseSunriseSunset, solveSunSidereal,
  tithiName, tithiSpan, isBhadra, yogaAt,
  type LunarMonth, type LunarMonthName, type MonthConvention, type Paksha, type Place,
} from './panchang';
import { siderealAscendant } from './lakshmiPuja';
import { addDays, localDateOf, localIso } from './localTime';

const MIN = 60000;
const HOUR = 3600000;

export type FestivalId =
  | 'makar-sankranti' | 'maha-shivaratri' | 'holika-dahan' | 'holi'
  | 'chaitra-navratri' | 'ram-navami' | 'hanuman-jayanti' | 'janmashtami'
  | 'ganesh-chaturthi' | 'shardiya-navratri' | 'diwali';

export type WindowKind =
  | 'punya-kala' | 'nishita' | 'pradosh' | 'madhyahna' | 'ghatasthapana' | 'lakshmi-puja' | 'holika-dahan';

export interface LocalWindow {
  kind: WindowKind;
  /** Local time with the zone's offset, to the minute, e.g. 2026-02-16T00:09+05:30. */
  start: string;
  end: string;
}

export interface TithiInfo {
  name: string;
  paksha: Paksha;
  start: string;
  end: string;
}

export interface MonthInfo {
  name: LunarMonthName;
  adhik: boolean;
  convention: MonthConvention;
  /** e.g. "Phalguna Shukla Purnima", "Adhik Jyeshtha Krishna Ekadashi". */
  label: string;
}

export interface FestivalResult {
  id: FestivalId;
  name: string;
  /** Local civil date YYYY-MM-DD at the place. */
  date: string;
  /** The deciding window in local time, where the rule has one. */
  window: LocalWindow | null;
  /** The tithi the festival is tied to (null for the solar Makar Sankranti). */
  tithi: TithiInfo | null;
  month: MonthInfo | null;
  /** Short description of the rule that picked the date. */
  rule: string;
  /** Solar festivals: the sankranti moment. */
  sankranti?: string;
}

export interface EkadashiResult {
  name: string;
  /** Smarta date (local). */
  date: string;
  tithi: TithiInfo;
  month: MonthInfo;
  /** True when the Ekadashi tithi contains no local sunrise. */
  touchesNoSunrise: boolean;
  /** Window to break the fast on the next day (Drik Panchang's parana rule). */
  parana: ParanaInfo;
}

export interface ParanaInfo {
  /** Local date of the parana (the day after the Ekadashi date). */
  date: string;
  start: string;
  end: string;
  /** Which part of the rule set the window. */
  rule: string;
  /** Dwadashi end and Hari Vasara end, local; Dwadashi end can fall before the parana sunrise. */
  dwadashiEnd: string;
  hariVasaraEnd: string;
}

export type MoonDayKind = 'purnima' | 'amavasya';

export interface MoonDayResult {
  kind: MoonDayKind;
  /** e.g. "Margashirsha Purnima", "Adhik Jyeshtha Amavasya". */
  name: string;
  /** Day whose sunrise falls in the tithi (or the day it begins when it touches no sunrise). */
  date: string;
  /**
   * Day the vrat is kept: the first day whose Madhyahna the tithi touches (Drik's "Purnima Vrat"
   * and "Darsha Amavasya"). Often the same as `date`.
   */
  vratDate: string;
  tithi: TithiInfo;
  month: MonthInfo;
}

export interface PakshaInfo {
  month: LunarMonthName;
  adhik: boolean;
  paksha: Paksha;
  label: string;
  start: string;
  end: string;
}

export interface FestivalCalendar {
  year: number;
  timeZone: string;
  convention: MonthConvention;
  festivals: FestivalResult[];
  ekadashis: EkadashiResult[];
  /** Purnimas and Amavasyas dated in the year. */
  moonDays: MoonDayResult[];
  pakshas: PakshaInfo[];
}

interface Span { start: number; end: number }
interface TithiInstance extends Span { month: LunarMonth; tithi: number }

// ---------------------------------------------------------------------------

class Calc {
  private sun = new Map<string, { sunrise: number; sunset: number }>();
  constructor(readonly place: Place, readonly convention: MonthConvention) {}

  day(ms: number): string { return localDateOf(ms, this.place.timeZone); }
  iso(ms: number): string { return localIso(ms, this.place.timeZone); }

  sunOn(date: string) {
    let v = this.sun.get(date);
    if (!v) { v = preciseSunriseSunset(date, this.place); this.sun.set(date, v); }
    return v;
  }
  sunrise(date: string) { return this.sunOn(date).sunrise; }
  sunset(date: string) { return this.sunOn(date).sunset; }

  /** Hindu night of `date`: its sunset to the next sunrise. */
  night(date: string): Span { return { start: this.sunset(date), end: this.sunrise(addDays(date, 1)) }; }
  /** Nishita: the 8th of the 15 night muhurtas. */
  nishita(date: string): Span {
    const n = this.night(date); const m = (n.end - n.start) / 15;
    return { start: n.start + 7 * m, end: n.start + 8 * m };
  }
  /** Pradosh: first fifth of the night (three night muhurtas). */
  pradosh(date: string): Span {
    const n = this.night(date);
    return { start: n.start, end: n.start + (n.end - n.start) / 5 };
  }
  /** Madhyahna: third of the five parts of the day. */
  madhyahna(date: string): Span {
    const r = this.sunrise(date); const p = (this.sunset(date) - r) / 5;
    return { start: r + 2 * p, end: r + 3 * p };
  }
  firstThirdOfDay(date: string): Span {
    const r = this.sunrise(date);
    return { start: r, end: r + (this.sunset(date) - r) / 3 };
  }
  abhijit(date: string): Span {
    const r = this.sunrise(date); const s = this.sunset(date); const m = (s - r) / 15;
    return { start: r + 7 * m, end: r + 8 * m };
  }

  /** Civil dates whose events could touch the span. */
  candidateDays(span: Span): string[] {
    const out: string[] = [];
    const last = addDays(this.day(span.end), 1);
    for (let d = addDays(this.day(span.start), -1); d <= last; d = addDays(d, 1)) out.push(d);
    return out;
  }

  /**
   * Udaya (sunrise) rule: the first day whose sunrise falls in the tithi. A tithi
   * that touches no sunrise is kept on the day it begins (the day of the last
   * sunrise before it starts), so it still gives exactly one date.
   */
  udayaDay(span: Span): { date: string; touchesNoSunrise: boolean } {
    const days = this.candidateDays(span);
    const hit = days.find((d) => { const r = this.sunrise(d); return r >= span.start && r < span.end; });
    if (hit) return { date: hit, touchesNoSunrise: false };
    const before = days.filter((d) => this.sunrise(d) < span.start);
    return { date: before[before.length - 1], touchesNoSunrise: true };
  }

  tithiInfo(inst: TithiInstance): TithiInfo {
    const { name, paksha } = tithiName(inst.tithi);
    return { name, paksha, start: this.iso(inst.start), end: this.iso(inst.end) };
  }

  monthInfo(inst: TithiInstance): MonthInfo {
    const { name: tName, paksha } = tithiName(inst.tithi);
    const m = monthLabel(inst.month, paksha, this.convention);
    return {
      name: m.name, adhik: m.adhik, convention: this.convention,
      label: `${m.adhik ? 'Adhik ' : ''}${m.name} ${paksha} ${tName}`,
    };
  }

  window(kind: WindowKind, s: Span): LocalWindow { return { kind, start: this.iso(s.start), end: this.iso(s.end) }; }
}

function overlap(a: Span, b: Span): number {
  return Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));
}
function intersect(a: Span, b: Span): Span | null {
  const s = Math.max(a.start, b.start); const e = Math.min(a.end, b.end);
  return e > s ? { start: s, end: e } : null;
}

/** Sub-spans of `span` (minute resolution) where `ok` holds. */
function segments(span: Span, ok: (t: number) => boolean): Span[] {
  const out: Span[] = [];
  let cur: number | null = null;
  for (let t = span.start; t < span.end; t += MIN) {
    const good = ok(t);
    if (good && cur === null) cur = t;
    if (!good && cur !== null) { out.push({ start: cur, end: t }); cur = null; }
  }
  if (cur !== null) out.push({ start: cur, end: span.end });
  return out;
}

// ---------------------------------------------------------------------------
// Festival rules

interface Def {
  id: Exclude<FestivalId, 'makar-sankranti' | 'holi'>;
  name: string;
  /** Amanta month and tithi (1–30). */
  month: LunarMonthName;
  tithi: number;
  decide: (c: Calc, inst: TithiInstance) => { date: string; window: LocalWindow | null; rule: string };
}

/** Day whose `win` overlaps the tithi; 'first' or 'max' overlap; null if none. */
function byWindow(c: Calc, inst: TithiInstance, win: (d: string) => Span, pick: 'first' | 'max') {
  const scored = c.candidateDays(inst)
    .map((d) => ({ d, w: win(d), o: overlap(win(d), inst) }))
    .filter((x) => x.o > 0);
  if (!scored.length) return null;
  return pick === 'first' ? scored[0] : scored.reduce((a, b) => (b.o > a.o ? b : a));
}

function nishitaRule(c: Calc, inst: TithiInstance) {
  const hit = byWindow(c, inst, (d) => c.nishita(d), 'first');
  if (hit) return { date: hit.d, window: c.window('nishita', hit.w), rule: 'Tithi prevails at Nishita (midnight muhurta)' };
  const d = c.udayaDay(inst).date;
  return { date: d, window: c.window('nishita', c.nishita(d)), rule: 'Tithi misses every Nishita; tithi at sunrise' };
}

function madhyahnaRule(clip: boolean) {
  return (c: Calc, inst: TithiInstance) => {
    const hit = byWindow(c, inst, (d) => c.madhyahna(d), 'first');
    if (hit) {
      const w = clip ? intersect(hit.w, inst) ?? hit.w : hit.w;
      return { date: hit.d, window: c.window('madhyahna', w), rule: 'Tithi prevails at Madhyahna (midday)' };
    }
    const d = c.udayaDay(inst).date;
    return { date: d, window: c.window('madhyahna', c.madhyahna(d)), rule: 'Tithi misses every Madhyahna; tithi at sunrise' };
  };
}

function udayaRule(c: Calc, inst: TithiInstance) {
  const u = c.udayaDay(inst);
  return {
    date: u.date, window: null,
    rule: u.touchesNoSunrise ? 'Tithi touches no sunrise; day it begins' : 'Tithi at local sunrise',
  };
}

/** Navratri day 1: Pratipada at sunrise; Ghatasthapana in the first third of the day
 *  while Pratipada lasts, avoiding Chitra nakshatra and Vaidhriti yoga where possible
 *  (Abhijit muhurta when Pratipada misses the first third). */
function navratriRule(c: Calc, inst: TithiInstance) {
  const u = c.udayaDay(inst);
  const base = intersect(c.firstThirdOfDay(u.date), inst);
  let win: LocalWindow | null = null;
  if (base) {
    // Chitra and Vaidhriti are to be avoided, not prohibited: when they cover the
    // whole first third (Shardiya 2026), Drik keeps the first third.
    const good = segments(base, (t) => nakshatraAt(t) !== 13 && yogaAt(t) !== 26);
    win = c.window('ghatasthapana', good[0] ?? base);
  } else {
    win = c.window('ghatasthapana', c.abhijit(u.date));
  }
  return {
    date: u.date, window: win,
    rule: u.touchesNoSunrise ? 'Pratipada touches no sunrise; day it begins' : 'Pratipada at local sunrise',
  };
}

/**
 * Janmashtami (Smarta): Ashtami at Nishita, with Rohini taking precedence —
 * 1. a day whose Nishita has both Ashtami and Rohini;
 * 2. else the day whose sunrise is in Ashtami if Ashtami and Rohini meet that day (Jayanti yoga);
 * 3. else the first day with Ashtami at Nishita.
 */
function janmashtamiRule(c: Calc, inst: TithiInstance) {
  const days = c.candidateDays(inst);
  const ROHINI = 3;
  for (const d of days) {
    const n = c.nishita(d);
    const both = intersect(n, inst);
    if (both && segments(both, (t) => nakshatraAt(t) === ROHINI).length) {
      return { date: d, window: c.window('nishita', n), rule: 'Ashtami and Rohini at Nishita' };
    }
  }
  const sunriseDay = days.find((d) => { const r = c.sunrise(d); return r >= inst.start && r < inst.end; });
  if (sunriseDay) {
    const hinduDay = { start: c.sunrise(sunriseDay), end: c.sunrise(addDays(sunriseDay, 1)) };
    const ashtamiThatDay = intersect(hinduDay, inst);
    const hasNishitaDayBefore = days.some((d) => d < sunriseDay && overlap(c.nishita(d), inst) > 0);
    if (hasNishitaDayBefore && ashtamiThatDay && segments(ashtamiThatDay, (t) => nakshatraAt(t) === ROHINI).length) {
      return { date: sunriseDay, window: c.window('nishita', c.nishita(sunriseDay)), rule: 'Ashtami at sunrise joined by Rohini (Jayanti yoga)' };
    }
  }
  return nishitaRule(c, inst);
}

/**
 * Holika Dahan: Purnima in Pradosh, free of Bhadra (Vishti karana).
 * If Bhadra covers it, the next evening is used when Purnima lasts at least
 * 3½ yamas after that day's sunrise and Pratipada is longer than Purnima
 * (Dharmasindhu); otherwise after Bhadra if it ends before midnight, else the
 * first evening's Pradosh.
 */
function holikaRule(c: Calc, inst: TithiInstance) {
  const days = c.candidateDays(inst);
  const withPurnima = days.filter((d) => overlap(c.pradosh(d), inst) > 0);
  for (const d of withPurnima) {
    const p = intersect(c.pradosh(d), inst)!;
    const free = segments(p, (t) => !isBhadra(t));
    if (free.length) return { date: d, window: c.window('holika-dahan', free[0]), rule: 'Purnima in Pradosh, free of Bhadra' };
  }
  const d1 = withPurnima[0] ?? c.day(inst.start);
  const d2 = addDays(d1, 1);
  const rise2 = c.sunrise(d2);
  const yama = (c.sunset(d2) - rise2) / 4;
  const pratipada = tithiSpan(inst.month.start, inst.tithi + 1);
  const purnimaLen = inst.end - inst.start;
  if (inst.end > rise2 && inst.end - rise2 >= 3.5 * yama && pratipada.end - pratipada.start > purnimaLen) {
    return { date: d2, window: c.window('holika-dahan', c.pradosh(d2)), rule: 'Bhadra at first Pradosh; Purnima ≥ 3½ yamas next day with growing Pratipada' };
  }
  const night = c.night(d1);
  const midnight = (night.start + night.end) / 2;
  const bhadraEnd = segments({ start: night.start, end: night.end }, (t) => !isBhadra(t))[0]?.start;
  if (bhadraEnd !== undefined && bhadraEnd < midnight) {
    return { date: d1, window: c.window('holika-dahan', { start: bhadraEnd, end: midnight }), rule: 'After Bhadra ends, before midnight' };
  }
  return { date: d1, window: c.window('holika-dahan', c.pradosh(d1)), rule: 'Bhadra past midnight; Pradosh of Purnima evening' };
}

/** Diwali: Amavasya in Pradosh (largest overlap); window Pradosh ∩ Vrishabha lagna ∩ Amavasya. */
function diwaliRule(c: Calc, inst: TithiInstance) {
  const hit = byWindow(c, inst, (d) => c.pradosh(d), 'max');
  const date = hit ? hit.d : c.udayaDay(inst).date;
  const pradosh = c.pradosh(date);
  const { latitude, longitude } = c.place;
  const scan = { start: pradosh.start - 2 * HOUR, end: pradosh.end + 4 * HOUR };
  const vrishabha = segments(scan, (t) => {
    const a = siderealAscendant(new Date(t), latitude, longitude);
    return a >= 30 && a < 60;
  });
  let win: Span | null = null;
  for (const v of vrishabha) {
    const w = intersect(intersect(v, pradosh) ?? { start: 0, end: 0 }, inst);
    if (w) { win = w; break; }
  }
  return {
    date,
    window: c.window(win ? 'lakshmi-puja' : 'pradosh', win ?? intersect(pradosh, inst) ?? pradosh),
    rule: hit ? 'Amavasya in Pradosh' : 'Amavasya misses Pradosh; tithi at sunrise',
  };
}

const DEFS: Def[] = [
  { id: 'maha-shivaratri', name: 'Maha Shivaratri', month: 'Magha', tithi: 29, decide: nishitaRule },
  { id: 'holika-dahan', name: 'Holika Dahan', month: 'Phalguna', tithi: 15, decide: holikaRule },
  { id: 'chaitra-navratri', name: 'Chaitra Navratri (day 1)', month: 'Chaitra', tithi: 1, decide: navratriRule },
  { id: 'ram-navami', name: 'Ram Navami', month: 'Chaitra', tithi: 9, decide: madhyahnaRule(false) },
  { id: 'hanuman-jayanti', name: 'Hanuman Jayanti', month: 'Chaitra', tithi: 15, decide: udayaRule },
  { id: 'janmashtami', name: 'Krishna Janmashtami', month: 'Shravana', tithi: 23, decide: janmashtamiRule },
  { id: 'ganesh-chaturthi', name: 'Ganesh Chaturthi', month: 'Bhadrapada', tithi: 4, decide: madhyahnaRule(true) },
  { id: 'shardiya-navratri', name: 'Shardiya Navratri (day 1)', month: 'Ashwin', tithi: 1, decide: navratriRule },
  { id: 'diwali', name: 'Diwali (Lakshmi Puja)', month: 'Ashwin', tithi: 30, decide: diwaliRule },
];

/** Ekadashi names by amanta month: [Shukla, Krishna]. */
const EKADASHI_NAMES: Record<LunarMonthName, [string, string]> = {
  Chaitra: ['Kamada', 'Varuthini'],
  Vaishakha: ['Mohini', 'Apara'],
  Jyeshtha: ['Nirjala', 'Yogini'],
  Ashadha: ['Devshayani', 'Kamika'],
  Shravana: ['Shravana Putrada', 'Aja'],
  Bhadrapada: ['Parsva', 'Indira'],
  Ashwin: ['Papankusha', 'Rama'],
  Kartika: ['Devutthana', 'Utpanna'],
  Margashirsha: ['Mokshada', 'Saphala'],
  Pausha: ['Pausha Putrada', 'Shattila'],
  Magha: ['Jaya', 'Vijaya'],
  Phalguna: ['Amalaki', 'Papmochani'],
};
const ADHIK_EKADASHI_NAMES: [string, string] = ['Padmini', 'Parama'];

function instance(month: LunarMonth, tithi: number): TithiInstance {
  return { month, tithi, ...tithiSpan(month.start, tithi) };
}

/** Makar Sankranti: Sun enters sidereal Makara; Punya Kala from the moment to sunset,
 *  or the whole next day when it happens after sunset. */
function makarSankranti(c: Calc, year: number): FestivalResult {
  const moment = solveSunSidereal(270, Date.UTC(year, 0, 14, 12));
  const d = c.day(moment);
  const before = moment < c.sunset(d);
  const date = before ? d : addDays(d, 1);
  const win = before
    ? { start: Math.max(moment, c.sunrise(d)), end: c.sunset(d) }
    : { start: c.sunrise(date), end: c.sunset(date) };
  return {
    id: 'makar-sankranti', name: 'Makar Sankranti', date,
    window: c.window('punya-kala', win), tithi: null, month: null,
    rule: before ? 'Sankranti before sunset; Punya Kala to sunset' : 'Sankranti after sunset; observed next day',
    sankranti: c.iso(moment),
  };
}

/**
 * Smarta Ekadashi (matches Drik Panchang's main listing):
 * - Ekadashi at two sunrises (vriddhi): the second day (Padmini, 27 May 2026);
 * - at one sunrise: that day, unless Dwadashi then misses the next sunrise
 *   (no Dwadashi for parana), in which case the day before (Pausha Putrada, 18 Jan 2027);
 * - at no sunrise: the day it begins (Yogini, 10 Jul 2026).
 */
function ekadashiDay(c: Calc, inst: TithiInstance): { date: string; touchesNoSunrise: boolean } {
  const hits = c.candidateDays(inst).filter((d) => { const r = c.sunrise(d); return r >= inst.start && r < inst.end; });
  if (hits.length >= 2) return { date: hits[1], touchesNoSunrise: false };
  if (hits.length === 1) {
    const dwadashi = tithiSpan(inst.month.start, inst.tithi + 1);
    const nextRise = c.sunrise(addDays(hits[0], 1));
    const paranaOk = nextRise >= dwadashi.start && nextRise < dwadashi.end;
    return { date: paranaOk ? hits[0] : addDays(hits[0], -1), touchesNoSunrise: false };
  }
  return c.udayaDay(inst);
}

/**
 * Parana (Drik Panchang): on the day after the fast, after Hari Vasara (the first quarter of
 * Dwadashi) and within Dwadashi, preferably in Pratahkal (the first fifth of the day). When Hari
 * Vasara runs past Pratahkal, after Madhyahna until the end of the fourth fifth. When Dwadashi
 * is over before sunrise, Pratahkal.
 */
function paranaFor(c: Calc, fastDate: string, inst: TithiInstance): ParanaInfo {
  const date = addDays(fastDate, 1);
  const rise = c.sunrise(date);
  const fifth = (c.sunset(date) - rise) / 5;
  const dw = tithiSpan(inst.month.start, inst.tithi + 1);
  const hv = dw.start + (dw.end - dw.start) / 4;
  let start: number; let end: number; let rule: string;
  if (dw.end <= rise) {
    start = rise; end = rise + fifth; rule = 'Dwadashi over before sunrise; Pratahkal';
  } else if (Math.max(rise, hv) < rise + fifth) {
    start = Math.max(rise, hv); end = Math.min(dw.end, rise + fifth);
    rule = hv > rise ? 'After Hari Vasara, within Pratahkal' : 'Pratahkal, within Dwadashi';
  } else {
    start = Math.max(rise + 3 * fifth, hv); end = Math.min(dw.end, rise + 4 * fifth);
    if (end <= start) { start = hv; end = dw.end; }
    rule = 'Hari Vasara runs past Pratahkal; after Madhyahna';
  }
  return { date, start: c.iso(start), end: c.iso(end), rule, dwadashiEnd: c.iso(dw.end), hariVasaraEnd: c.iso(hv) };
}

function moonDay(c: Calc, inst: TithiInstance): MoonDayResult {
  const kind: MoonDayKind = inst.tithi === 15 ? 'purnima' : 'amavasya';
  const month = c.monthInfo(inst);
  const vrat = byWindow(c, inst, (d) => c.madhyahna(d), 'first');
  const date = c.udayaDay(inst).date;
  return {
    kind,
    name: `${month.adhik ? 'Adhik ' : ''}${month.name} ${kind === 'purnima' ? 'Purnima' : 'Amavasya'}`,
    date,
    vratDate: vrat ? vrat.d : date,
    tithi: c.tithiInfo(inst),
    month,
  };
}

export interface FestivalOptions { convention?: MonthConvention }

/** All supported festivals, Ekadashis and pakshas for a civil year at a place. */
export function getFestivalCalendar(year: number, place: Place, options: FestivalOptions = {}): FestivalCalendar {
  const convention = options.convention ?? 'purnimanta';
  const c = new Calc(place, convention);
  const inYear = (date: string) => date.startsWith(`${year}-`);
  const months = lunarMonthsBetween(Date.UTC(year - 1, 10, 1), Date.UTC(year + 1, 1, 28));

  const festivals: FestivalResult[] = [makarSankranti(c, year)];
  for (const def of DEFS) {
    for (const m of months) {
      if (m.adhik || m.name !== def.month) continue; // festivals fall in the regular month
      const inst = instance(m, def.tithi);
      const r = def.decide(c, inst);
      if (!inYear(r.date)) continue;
      festivals.push({ id: def.id, name: def.name, date: r.date, window: r.window, rule: r.rule, tithi: c.tithiInfo(inst), month: c.monthInfo(inst) });
      if (def.id === 'holika-dahan') {
        const pr = instance(m, 16);
        const holi = addDays(r.date, 1);
        if (inYear(holi)) {
          festivals.push({ id: 'holi', name: 'Holi (Rangwali)', date: holi, window: null, rule: 'Day after Holika Dahan', tithi: c.tithiInfo(pr), month: c.monthInfo(pr) });
        }
      }
    }
  }
  festivals.sort((a, b) => a.date.localeCompare(b.date));

  const ekadashis: EkadashiResult[] = [];
  for (const m of months) {
    for (const t of [11, 26]) {
      const inst = instance(m, t);
      const u = ekadashiDay(c, inst);
      if (!inYear(u.date)) continue;
      const names = m.adhik ? ADHIK_EKADASHI_NAMES : EKADASHI_NAMES[m.name];
      ekadashis.push({
        name: `${names[t === 11 ? 0 : 1]} Ekadashi`, date: u.date,
        tithi: c.tithiInfo(inst), month: c.monthInfo(inst), touchesNoSunrise: u.touchesNoSunrise,
        parana: paranaFor(c, u.date, inst),
      });
    }
  }
  ekadashis.sort((a, b) => a.date.localeCompare(b.date));

  const moonDays: MoonDayResult[] = [];
  for (const m of months) {
    for (const t of [15, 30]) {
      const r = moonDay(c, instance(m, t));
      if (inYear(r.date) || inYear(r.vratDate)) moonDays.push(r);
    }
  }
  moonDays.sort((a, b) => a.vratDate.localeCompare(b.vratDate));

  const pakshas: PakshaInfo[] = [];
  for (const m of months) {
    const full = tithiSpan(m.start, 15).end;
    for (const [paksha, s, e] of [['Shukla', m.start, full], ['Krishna', full, m.end]] as const) {
      if (c.day(e) < `${year}-01-01` || c.day(s) > `${year}-12-31`) continue;
      const ml = monthLabel(m, paksha, convention);
      pakshas.push({
        month: ml.name, adhik: ml.adhik, paksha,
        label: `${ml.adhik ? 'Adhik ' : ''}${ml.name} ${paksha}`,
        start: c.iso(s), end: c.iso(e),
      });
    }
  }

  return { year, timeZone: place.timeZone, convention, festivals, ekadashis, moonDays, pakshas };
}
