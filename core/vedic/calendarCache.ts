// core/vedic/calendarCache.ts
// The festival calendar is the same for everyone in a city, so it is computed once per city and
// year and kept in memory. "City" = coordinates rounded to 0.1° (about 11 km); the calendar is
// computed AT the rounded point, so two users in the same bucket get identical answers. Moving
// 0.05° shifts sunrise by under 30 seconds, far inside the 2-minute tolerance used against Drik.
// No tz-lookup here (the caller supplies the zone), to keep route bundles small.
import { eclipsesOfYear, type EclipseResult } from './eclipses';
import { getFestivalCalendar, type FestivalCalendar } from './festivals';
import type { MonthConvention, Place } from './panchang';

export const CALENDAR_COORD_DECIMALS = 1;
const LIMIT = 128;
const cache = new Map<string, FestivalCalendar>();
const eclipseCache = new Map<string, EclipseResult[]>();

export function roundCoord(value: number): number {
  const f = 10 ** CALENDAR_COORD_DECIMALS;
  return Math.round(value * f) / f;
}

/** The place a cached calendar is computed for: coordinates rounded to the city bucket. */
export function cityPlace(place: Place): Place {
  return { latitude: roundCoord(place.latitude), longitude: roundCoord(place.longitude), timeZone: place.timeZone };
}

export function calendarCacheKey(year: number, place: Place, convention: MonthConvention): string {
  const p = cityPlace(place);
  return `${year}|${p.latitude.toFixed(CALENDAR_COORD_DECIMALS)}|${p.longitude.toFixed(CALENDAR_COORD_DECIMALS)}|${p.timeZone}|${convention}`;
}

/** Festival calendar for a year at the city containing `place` (cached, least recently used out). */
export function cachedFestivalCalendar(year: number, place: Place, convention: MonthConvention = 'purnimanta'): FestivalCalendar {
  const key = calendarCacheKey(year, place, convention);
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const calendar = getFestivalCalendar(year, cityPlace(place), { convention });
  cache.set(key, calendar);
  if (cache.size > LIMIT) cache.delete(cache.keys().next().value as string);
  return calendar;
}

/** Eclipses of a year with local visibility and sutak at the city containing `place` (cached). */
export function cachedEclipses(year: number, place: Place): EclipseResult[] {
  const p = cityPlace(place);
  const key = `${year}|${p.latitude.toFixed(CALENDAR_COORD_DECIMALS)}|${p.longitude.toFixed(CALENDAR_COORD_DECIMALS)}|${p.timeZone}`;
  const hit = eclipseCache.get(key);
  if (hit) {
    eclipseCache.delete(key);
    eclipseCache.set(key, hit);
    return hit;
  }
  const list = eclipsesOfYear(year, p);
  eclipseCache.set(key, list);
  if (eclipseCache.size > LIMIT) eclipseCache.delete(eclipseCache.keys().next().value as string);
  return list;
}

/** For tests. */
export function clearCalendarCache(): void {
  cache.clear();
  eclipseCache.clear();
}
