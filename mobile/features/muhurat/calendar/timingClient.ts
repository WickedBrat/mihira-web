// Sacred Timing calendar and day view data (/api/wisdom/calendar, /api/wisdom/timing).
// The server finds the city from the connection (as Muhurat and sacred-days do); the app sends
// its time zone. Neither route calls Claude or counts against the free limits. The last calendar
// per year and the last few day views are kept on the phone so the tab opens offline.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiFetch } from '@/lib/apiFetch';
import type { DayTimings } from '@core/vedic/timing';
import type { EkadashiResult, FestivalResult, MoonDayResult } from '@core/vedic/festivals';
import type { EclipseResult } from '@core/vedic/eclipses';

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

function deviceTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

function query(extra: Record<string, string>): string {
  const params = new URLSearchParams(extra);
  const tz = deviceTimeZone();
  if (tz) params.set('timeZone', tz);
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

export async function getRememberedCalendar(year: number): Promise<SacredCalendar | null> {
  return (await readCache<SacredCalendar>(CALENDAR_CACHE_KEY))[String(year)] ?? null;
}

/** The year's calendar for the user's city. Throws on failure. */
export async function fetchSacredCalendar(year: number): Promise<SacredCalendar> {
  const response = await apiFetch(`/api/wisdom/calendar?${query({ year: String(year) })}`, { timeoutMs: 30000 });
  if (!response.ok) throw new Error(`calendar ${response.status}`);
  const body = (await response.json()) as unknown;
  if (!isCalendar(body)) throw new Error('calendar: unexpected response');
  const cache = await readCache<SacredCalendar>(CALENDAR_CACHE_KEY);
  // Only the most recent couple of years are worth keeping.
  const kept = Object.fromEntries(
    Object.entries({ ...cache, [String(year)]: body }).sort(([a], [b]) => Number(b) - Number(a)).slice(0, 3),
  );
  await writeCache(CALENDAR_CACHE_KEY, kept);
  return body;
}

export async function getRememberedDayTimings(date: string): Promise<DayTimingsResponse | null> {
  return (await readCache<DayTimingsResponse>(DAY_TIMINGS_CACHE_KEY))[date] ?? null;
}

/** Day view periods for a local date at the user's city. Throws on failure. */
export async function fetchDayTimings(date: string): Promise<DayTimingsResponse> {
  const response = await apiFetch(`/api/wisdom/timing?${query({ date })}`, { timeoutMs: 20000 });
  if (!response.ok) throw new Error(`timing ${response.status}`);
  const body = (await response.json()) as unknown;
  if (!isDayTimings(body)) throw new Error('timing: unexpected response');
  const cache = await readCache<DayTimingsResponse>(DAY_TIMINGS_CACHE_KEY);
  cache[date] = body;
  const kept = Object.fromEntries(Object.entries(cache).sort(([a], [b]) => b.localeCompare(a)).slice(0, DAY_CACHE_LIMIT));
  await writeCache(DAY_TIMINGS_CACHE_KEY, kept);
  return body;
}
