// core/server/routes/timing.ts
// GET /api/wisdom/timing?date=YYYY-MM-DD[&lat=..&lng=..][&timeZone=..]
//
// The Sacred Timing day view: Rahu Kaal, Yamaganda, Gulika, Durmuhurta, Abhijit, Brahma
// muhurta, Chaughadiya, Hora, Bhadra and the tithi / nakshatra / yoga changes for one local date
// at the user's city (core/vedic/timing.ts). No Claude call; not counted against usage.
// (The signed-in Bala overlay is step 2 of FEATURE_PLAN F9 and is not here yet.)
import { serverErrorResponse } from '../errorResponse';
import { resolvePlace } from '../placeResolution';
import { cityPlace } from '../../vedic/calendarCache';
import { dayPeriods } from '../../vedic/timing';
import { localDateOf } from '../../vedic/localTime';

export const TIMING_YEAR_MIN = 2025;
export const TIMING_YEAR_MAX = 2030;

function badRequest(error: string): Response {
  return Response.json({ error }, { status: 400 });
}

function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export interface TimingRouteOptions {
  now?: () => Date;
}

export async function handleTimingRequest(request: Request, options: TimingRouteOptions = {}): Promise<Response> {
  try {
    const params = new URL(request.url).searchParams;
    const resolved = resolvePlace(params, request.headers);
    if ('error' in resolved) return badRequest(resolved.error);

    const dateRaw = params.get('date');
    const date = dateRaw && dateRaw.trim() !== ''
      ? dateRaw.trim()
      : localDateOf((options.now?.() ?? new Date()).getTime(), resolved.place.timeZone);
    if (!isDateKey(date)) return badRequest('date must be a date, YYYY-MM-DD');
    const year = Number(date.slice(0, 4));
    if (year < TIMING_YEAR_MIN || year > TIMING_YEAR_MAX) {
      return badRequest(`date must be in ${TIMING_YEAR_MIN}–${TIMING_YEAR_MAX}`);
    }

    // Same city bucket as the calendar, so the day view and the month grid agree.
    const city = cityPlace(resolved.place);
    const timings = dayPeriods(date, city);
    return Response.json(
      { ...timings, location: { ...resolved.location, computedFor: { latitude: city.latitude, longitude: city.longitude } } },
      { headers: { 'Cache-Control': 'private, max-age=3600' } },
    );
  } catch (err: unknown) {
    return serverErrorResponse('timing', err, 500);
  }
}
