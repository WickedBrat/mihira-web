// core/vedic/sacredDays.ts
// Sacred days (festivals and Ekadashis) for a date range at the user's own place, from the
// festival engine. Each occurrence has a stable id (the same day at the same place always gets the
// same id, so reminders never duplicate) and a content key shared by every year's occurrence of
// the same observance (the cached description is written once per key, not per year).
import { getFestivalCalendar, type EkadashiResult, type FestivalCalendar, type FestivalResult } from './festivals';
import type { Place } from './panchang';
import { addDays } from './localTime';

export const SACRED_DAYS_YEAR_MIN = 2025;
export const SACRED_DAYS_YEAR_MAX = 2030;
/** Sunrise-based rules aren't supported nearer the poles (same limit as the festivals route). */
export const SACRED_DAYS_MAX_ABS_LATITUDE = 60;

export type SacredDayKind = 'festival' | 'ekadashi';

export interface SacredDayOccurrence {
  /** Stable per day, e.g. "diwali-2026-11-08", "ekadashi-mokshada-2026-12-20". */
  id: string;
  /** Shared by every year's occurrence, e.g. "festival:diwali", "ekadashi:mokshada". */
  contentKey: string;
  kind: SacredDayKind;
  title: string;
  /** Local civil date at the place, YYYY-MM-DD. */
  date: string;
  tag: 'Festival' | 'Ekadashi';
  /** Lunar month label, e.g. "Margashirsha Shukla Ekadashi"; null for the solar Makar Sankranti. */
  monthLabel: string | null;
}

export function slugify(name: string): string {
  return name.toLowerCase().replace(/ekadashi/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Stable id of a festival occurrence, e.g. "diwali-2026-11-08". */
export function festivalOccurrenceId(f: Pick<FestivalResult, 'id' | 'date'>): string {
  return `${f.id}-${f.date}`;
}

/** Stable id of an Ekadashi occurrence, e.g. "ekadashi-mokshada-2026-12-20". */
export function ekadashiOccurrenceId(e: Pick<EkadashiResult, 'name' | 'date'>): string {
  return `ekadashi-${slugify(e.name)}-${e.date}`;
}

// The engine computes a whole year; the same (rounded) place is asked for often, so keep a few.
const CACHE_LIMIT = 64;
const calendarCache = new Map<string, FestivalCalendar>();

function calendarFor(year: number, place: Place): FestivalCalendar {
  const key = `${year}|${place.latitude.toFixed(2)}|${place.longitude.toFixed(2)}|${place.timeZone}`;
  const hit = calendarCache.get(key);
  if (hit) {
    calendarCache.delete(key);
    calendarCache.set(key, hit);
    return hit;
  }
  const calendar = getFestivalCalendar(year, place);
  calendarCache.set(key, calendar);
  if (calendarCache.size > CACHE_LIMIT) calendarCache.delete(calendarCache.keys().next().value as string);
  return calendar;
}

/** Every sacred day of one civil year at a place, in date order. */
export function sacredDaysOfYear(year: number, place: Place): SacredDayOccurrence[] {
  const calendar = calendarFor(year, place);
  const out: SacredDayOccurrence[] = [];
  for (const f of calendar.festivals) {
    out.push({
      id: festivalOccurrenceId(f),
      contentKey: `festival:${f.id}`,
      kind: 'festival',
      title: f.name,
      date: f.date,
      tag: 'Festival',
      monthLabel: f.month?.label ?? null,
    });
  }
  for (const e of calendar.ekadashis) {
    const slug = slugify(e.name);
    out.push({
      id: ekadashiOccurrenceId(e),
      contentKey: `ekadashi:${slug}`,
      kind: 'ekadashi',
      title: e.name,
      date: e.date,
      tag: 'Ekadashi',
      monthLabel: e.month.label,
    });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

/**
 * Sacred days dated from `from` through `from + days - 1` (inclusive, local dates at the place).
 * Years outside 2025–2030 contribute nothing.
 */
export function listSacredDays(from: string, days: number, place: Place): SacredDayOccurrence[] {
  if (days < 1) return [];
  const to = addDays(from, days - 1);
  const firstYear = Math.max(Number(from.slice(0, 4)), SACRED_DAYS_YEAR_MIN);
  const lastYear = Math.min(Number(to.slice(0, 4)), SACRED_DAYS_YEAR_MAX);
  const out: SacredDayOccurrence[] = [];
  for (let year = firstYear; year <= lastYear; year += 1) {
    for (const day of sacredDaysOfYear(year, place)) {
      if (day.date >= from && day.date <= to) out.push(day);
    }
  }
  return out;
}

/** Every content key the engine can produce (for pre-writing the descriptions), with a sample title. */
export function allSacredDayContentKeys(place: Place): Map<string, SacredDayOccurrence> {
  const keys = new Map<string, SacredDayOccurrence>();
  for (let year = SACRED_DAYS_YEAR_MIN; year <= SACRED_DAYS_YEAR_MAX; year += 1) {
    for (const day of sacredDaysOfYear(year, place)) {
      if (!keys.has(day.contentKey)) keys.set(day.contentKey, day);
    }
  }
  return keys;
}
