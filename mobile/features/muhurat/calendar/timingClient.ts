// Sacred Timing calendar and day view data (/api/wisdom/calendar, /api/wisdom/timing).
// Worked out for the city chosen in Sacred Timing, else the server finds the city from the
// connection (as Muhurat and sacred-days do) and the app sends its time zone. Neither route calls Claude or counts against the free limits. The last calendar
// per year and the last few day views are kept on the phone so the tab opens offline.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiFetch } from '@/lib/apiFetch';
import type { DayTimings } from '@core/vedic/timing';
import type { EkadashiResult, FestivalResult, MoonDayResult } from '@core/vedic/festivals';
import type { EclipseResult } from '@core/vedic/eclipses';
import { placeKey, placeParams, type TimingPlace } from '@/features/muhurat/place/timingPlace';

export interface CalendarLocation {
  label: string | null;
  timeZone: string;
  source: 'client' | 'ip' | 'default';
}

export interface SacredCalendar {
  year: number;
  timeZone: string;
  location: CalendarLocation;
  festivals: (FestivalResult & { sacredDayId: string })[];
  ekadashis: (EkadashiResult & { sacredDayId: string })[];
  moonDays: MoonDayResult[];
  /** Missing in calendars saved by builds before eclipses were added. */
  eclipses?: EclipseResult[];
}

export interface DayTimingsResponse extends DayTimings {
  location: CalendarLocation;
}

export const CALENDAR_CACHE_KEY = '@mihira/sacred-calendar:v1';
export const DAY_TIMINGS_CACHE_KEY = '@mihira/day-timings:v1';
const DAY_CACHE_LIMIT = 14;
const CALENDAR_CACHE_LIMIT = 6;

/** Where a saved copy is filed: the year or date alone for "where I am" (as before), else with the place. */
export function cacheKeyFor(key: string, place: TimingPlace | null): string {
  return place ? `${key}@${placeKey(place)}` : key;
}

function deviceTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

function query(extra: Record<string, string>, place: TimingPlace | null): string {
  const params = new URLSearchParams(extra);
  if (place) {
    for (const [k, v] of Object.entries(placeParams(place))) params.set(k, v);
  } else {
    const tz = deviceTimeZone();
    if (tz) params.set('timeZone', tz);
  }
  return params.toString();
}

async function readCache<T>(key: string): Promise<Record<string, T>> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, T>) : {};
  } catch {
    return {};
  }
}

async function writeCache<T>(key: string, value: Record<string, T>): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // a cache miss only costs a fetch later
  }
}

function isCalendar(v: unknown): v is SacredCalendar {
  const c = v as SacredCalendar | null;
  return !!c && Array.isArray(c.festivals) && Array.isArray(c.ekadashis) && Array.isArray(c.moonDays);
}

function isDayTimings(v: unknown): v is DayTimingsResponse {
  const d = v as DayTimingsResponse | null;
  return !!d && typeof d.date === 'string' && Array.isArray(d.periods);
}

export async function getRememberedCalendar(year: number, place: TimingPlace | null = null): Promise<SacredCalendar | null> {
  return (await readCache<SacredCalendar>(CALENDAR_CACHE_KEY))[cacheKeyFor(String(year), place)] ?? null;
}

/** The year's calendar for the chosen city (or the user's own). Throws on failure. */
export async function fetchSacredCalendar(year: number, place: TimingPlace | null = null): Promise<SacredCalendar> {
  const response = await apiFetch(`/api/wisdom/calendar?${query({ year: String(year) }, place)}`, { timeoutMs: 30000 });
  if (!response.ok) throw new Error(`calendar ${response.status}`);
  const body = (await response.json()) as unknown;
  if (!isCalendar(body)) throw new Error('calendar: unexpected response');
  const cache = await readCache<SacredCalendar>(CALENDAR_CACHE_KEY);
  // Only the latest few years and places are worth keeping; the newest goes first.
  const key = cacheKeyFor(String(year), place);
  const { [key]: _previous, ...rest } = cache;
  const kept = Object.fromEntries([[key, body] as const, ...Object.entries(rest)].slice(0, CALENDAR_CACHE_LIMIT));
  await writeCache(CALENDAR_CACHE_KEY, kept);
  return body;
}

export async function getRememberedDayTimings(date: string, place: TimingPlace | null = null): Promise<DayTimingsResponse | null> {
  return (await readCache<DayTimingsResponse>(DAY_TIMINGS_CACHE_KEY))[cacheKeyFor(date, place)] ?? null;
}

/** Day view periods for a local date at the chosen city (or the user's own). Throws on failure. */
export async function fetchDayTimings(date: string, place: TimingPlace | null = null): Promise<DayTimingsResponse> {
  const response = await apiFetch(`/api/wisdom/timing?${query({ date }, place)}`, { timeoutMs: 20000 });
  if (!response.ok) throw new Error(`timing ${response.status}`);
  const body = (await response.json()) as unknown;
  if (!isDayTimings(body)) throw new Error('timing: unexpected response');
  const cache = await readCache<DayTimingsResponse>(DAY_TIMINGS_CACHE_KEY);
  cache[cacheKeyFor(date, place)] = body;
  const kept = Object.fromEntries(Object.entries(cache).sort(([a], [b]) => b.localeCompare(a)).slice(0, DAY_CACHE_LIMIT));
  await writeCache(DAY_TIMINGS_CACHE_KEY, kept);
  return body;
}
