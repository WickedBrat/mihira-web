// core/server/routes/sacredDays.ts
// GET /api/wisdom/sacred-days?from=YYYY-MM-DD&days=60[&timeZone=Asia/Kolkata][&lat=..&lng=..]
//
// Festivals and Ekadashis dated in the range, computed for the user's own city: coordinates the
// app sends, else the request's IP location (as Muhurat does), else New Delhi. Each day carries
// the same fields as an aksha_calendar row (id, title, date, tag, short_description, significance,
// mantra, rituals, image_url) so the app shows both the same way; ids are strings like
// "diwali-2026-11-08". The text is written once per observance by Claude and cached.
//
// Imports nothing that needs tz-lookup: the app's own server bundle (Metro) can't load it.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { serverErrorResponse } from '../errorResponse';
import { isValidTimeZone, resolveLocation } from '../location';
import {
  contentForSacredDays,
  supabaseSacredDayContentStore,
  type ContentOptions,
  type SacredDayContent,
  type SacredDayContentStore,
} from '../sacredDayContent';
import { listSacredDays, SACRED_DAYS_MAX_ABS_LATITUDE, type SacredDayOccurrence } from '../../vedic/sacredDays';
import { localDateOf } from '../../vedic/localTime';

export const SACRED_DAYS_MAX_RANGE = 120;
export const DEFAULT_SACRED_DAY_PLACE = {
  latitude: 28.6139,
  longitude: 77.209,
  timeZone: 'Asia/Kolkata',
  label: 'New Delhi',
};

export interface SacredDayResponseItem {
  id: string;
  title: string;
  date: string;
  tag: string;
  kind: SacredDayOccurrence['kind'];
  short_description: string | null;
  significance: string | null;
  mantra: string | null;
  rituals: string[] | null;
  image_url: string | null;
}

export interface SacredDaysResponse {
  location: { label: string | null; timeZone: string; source: 'client' | 'ip' | 'default' };
  from: string;
  days: SacredDayResponseItem[];
}

function badRequest(error: string): Response {
  return Response.json({ error }, { status: 400 });
}

function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function optionalNumber(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === '') return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

function defaultStore(): SacredDayContentStore | null {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  const client: SupabaseClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return supabaseSacredDayContentStore(client);
}

export function toResponseItem(day: SacredDayOccurrence, content: SacredDayContent | undefined): SacredDayResponseItem {
  return {
    id: day.id,
    title: day.title,
    date: day.date,
    tag: day.tag,
    kind: day.kind,
    short_description: content?.short_description ?? null,
    significance: content?.significance ?? null,
    mantra: content?.mantra || null,
    rituals: content?.rituals.length ? content.rituals : null,
    image_url: null,
  };
}

export interface SacredDaysRouteOptions extends ContentOptions {
  /** For tests; defaults to the service-role Supabase cache (none when env is missing). */
  store?: SacredDayContentStore | null;
  now?: () => Date;
}

export async function handleSacredDaysRequest(request: Request, options: SacredDaysRouteOptions = {}): Promise<Response> {
  try {
    const params = new URL(request.url).searchParams;

    const daysRaw = params.get('days');
    const days = daysRaw === null || daysRaw.trim() === '' ? 1 : Number(daysRaw);
    if (!Number.isInteger(days) || days < 1 || days > SACRED_DAYS_MAX_RANGE) {
      return badRequest(`days must be a whole number from 1 to ${SACRED_DAYS_MAX_RANGE}`);
    }

    const hintZone = params.get('timeZone') ?? undefined;
    if (hintZone !== undefined && hintZone !== '' && !isValidTimeZone(hintZone)) {
      return badRequest('timeZone must be an IANA time zone, e.g. Asia/Kolkata');
    }

    const resolved = resolveLocation(
      { lat: optionalNumber(params.get('lat')), lng: optionalNumber(params.get('lng')), timeZone: hintZone || undefined },
      request.headers,
    );
    const usable = resolved && Math.abs(resolved.lat) <= SACRED_DAYS_MAX_ABS_LATITUDE ? resolved : null;
    const place = usable
      ? { latitude: usable.lat, longitude: usable.lng, timeZone: usable.timeZone }
      : { latitude: DEFAULT_SACRED_DAY_PLACE.latitude, longitude: DEFAULT_SACRED_DAY_PLACE.longitude, timeZone: DEFAULT_SACRED_DAY_PLACE.timeZone };

    const fromRaw = params.get('from');
    const now = options.now?.() ?? new Date();
    const from = fromRaw && fromRaw.trim() !== '' ? fromRaw.trim() : localDateOf(now.getTime(), place.timeZone);
    if (!isDateKey(from)) return badRequest('from must be a date, YYYY-MM-DD');

    const occurrences = listSacredDays(from, days, place);
    const store = options.store === undefined ? defaultStore() : options.store;
    const content = await contentForSacredDays(occurrences, store, options);

    const body: SacredDaysResponse = {
      location: usable
        ? { label: usable.label, timeZone: usable.timeZone, source: usable.source }
        : { label: DEFAULT_SACRED_DAY_PLACE.label, timeZone: DEFAULT_SACRED_DAY_PLACE.timeZone, source: 'default' },
      from,
      days: occurrences.map((day) => toResponseItem(day, content.get(day.contentKey))),
    };
    return Response.json(body);
  } catch (err: unknown) {
    return serverErrorResponse('sacred-days', err);
  }
}
