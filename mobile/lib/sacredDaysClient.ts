// Sacred days computed by the festival engine for the user's own city (/api/wisdom/sacred-days).
// The server finds the city from the connection (as Muhurat does); the app sends its time zone.
// Days come back shaped like aksha_calendar rows, with string ids such as "diwali-2026-11-08".
// The last days fetched are kept on the phone so the detail screen opens without another call.

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface EngineSacredDay {
  id: string;
  title: string;
  date: string;
  tag: string | null;
  short_description: string | null;
  significance: string | null;
  mantra: string | null;
  rituals: string[] | null;
  image_url: string | null;
}

export const SACRED_DAYS_CACHE_KEY = '@mihira/sacred-days-cache:v1';
const CACHE_LIMIT = 80;

/** Engine ids end with the day's date; table ids are numbers. */
export function isEngineSacredDayId(id: string | number): id is string {
  return typeof id === 'string' && /-\d{4}-\d{2}-\d{2}$/.test(id);
}

export function engineSacredDayDate(id: string): string {
  return id.slice(-10);
}

function isEngineSacredDay(value: unknown): value is EngineSacredDay {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'string' && typeof v.title === 'string' && typeof v.date === 'string';
}

function deviceTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

async function remember(days: EngineSacredDay[]): Promise<void> {
  if (!days.length) return;
  try {
    const raw = await AsyncStorage.getItem(SACRED_DAYS_CACHE_KEY);
    const cache = raw ? (JSON.parse(raw) as Record<string, EngineSacredDay>) : {};
    for (const day of days) cache[day.id] = day;
    const kept = Object.values(cache).sort((a, b) => b.date.localeCompare(a.date)).slice(0, CACHE_LIMIT);
    await AsyncStorage.setItem(SACRED_DAYS_CACHE_KEY, JSON.stringify(Object.fromEntries(kept.map((d) => [d.id, d]))));
  } catch {
    // a cache miss only costs a fetch later
  }
}

export async function getRememberedSacredDay(id: string): Promise<EngineSacredDay | null> {
  try {
    const raw = await AsyncStorage.getItem(SACRED_DAYS_CACHE_KEY);
    const cache = raw ? (JSON.parse(raw) as Record<string, EngineSacredDay>) : {};
    return cache[id] ?? null;
  } catch {
    return null;
  }
}

/** Saved engine days on one local date (yyyy-mm-dd): what the Daily card shows while offline. */
export async function getRememberedSacredDaysOn(date: string): Promise<EngineSacredDay[]> {
  try {
    const raw = await AsyncStorage.getItem(SACRED_DAYS_CACHE_KEY);
    const cache = raw ? (JSON.parse(raw) as Record<string, EngineSacredDay>) : {};
    return Object.values(cache).filter((day) => day.date === date);
  } catch {
    return [];
  }
}

/** Sacred days dated `from` through `from + days - 1` (local dates). Throws on failure. */
export async function fetchEngineSacredDays(from: string, days: number): Promise<EngineSacredDay[]> {
  const params = new URLSearchParams({ from, days: String(days) });
  const timeZone = deviceTimeZone();
  if (timeZone) params.set('timeZone', timeZone);
  // Loaded on first use: the reminders module imports this file, and loading apiFetch (through
  // expo-constants) up front would make that module need the full native runtime just to load.
  const { apiFetch } = require('@/lib/apiFetch') as typeof import('@/lib/apiFetch');
  const response = await apiFetch(`/api/wisdom/sacred-days?${params.toString()}`, { timeoutMs: 30000 });
  if (!response.ok) throw new Error(`sacred-days ${response.status}`);
  const body = (await response.json()) as { days?: unknown };
  const list = Array.isArray(body.days) ? body.days.filter(isEngineSacredDay) : [];
  await remember(list);
  return list;
}

/** One engine day by id: from the phone if seen before, else fetched for its date. */
export async function fetchEngineSacredDayById(id: string): Promise<EngineSacredDay | null> {
  const remembered = await getRememberedSacredDay(id);
  if (remembered?.significance) return remembered;
  try {
    const list = await fetchEngineSacredDays(engineSacredDayDate(id), 1);
    return list.find((day) => day.id === id) ?? remembered;
  } catch (error) {
    if (remembered) return remembered;
    throw error;
  }
}
