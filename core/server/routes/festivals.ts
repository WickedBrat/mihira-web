import { serverErrorResponse } from '../errorResponse';
import { cachedFestivalCalendar } from '../../vedic/calendarCache';
import type { MonthConvention } from '../../vedic/panchang';
import { timeZoneForCoordinates } from '../../vedic/timeZone';

export const FESTIVAL_YEAR_MIN = 2025;
export const FESTIVAL_YEAR_MAX = 2030;
export const FESTIVAL_MAX_ABS_LATITUDE = 60;

function badRequest(error: string): Response {
  return Response.json({ error }, { status: 400 });
}

/** Strict decimal number from a query string value; null when missing or not a number. */
function parseNumber(raw: string | null): number | null {
  if (raw === null || raw.trim() === '' || !/^[-+]?(\d+\.?\d*|\.\d+)$/.test(raw.trim())) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

/**
 * Cached per city (coordinates rounded to 0.1°) and year: see vedic/calendarCache.ts.
 * GET /api/wisdom/festivals?year=2026&latitude=28.61&longitude=77.21[&convention=amanta|purnimanta]
 * Festival dates, Ekadashis and pakshas for a civil year at a place, in the
 * place's own time zone (found offline from the coordinates).
 */
export async function handleFestivalsRequest(request: Request): Promise<Response> {
  try {
    const params = new URL(request.url).searchParams;
    const yearRaw = params.get('year');
    const latRaw = params.get('latitude');
    const lngRaw = params.get('longitude');
    const conventionRaw = params.get('convention');

    const missing = [['year', yearRaw], ['latitude', latRaw], ['longitude', lngRaw]]
      .filter(([, v]) => v === null || v.trim() === '').map(([k]) => k);
    if (missing.length) return badRequest(`Missing required parameter${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}`);

    const year = parseNumber(yearRaw);
    if (year === null || !Number.isInteger(year)) return badRequest('year must be a whole number, e.g. 2026');
    if (year < FESTIVAL_YEAR_MIN || year > FESTIVAL_YEAR_MAX) {
      return badRequest(`year must be between ${FESTIVAL_YEAR_MIN} and ${FESTIVAL_YEAR_MAX}`);
    }

    const latitude = parseNumber(latRaw);
    if (latitude === null || Math.abs(latitude) > 90) return badRequest('latitude must be a number between -90 and 90');
    if (Math.abs(latitude) > FESTIVAL_MAX_ABS_LATITUDE) {
      return badRequest(`latitude must be between -${FESTIVAL_MAX_ABS_LATITUDE} and ${FESTIVAL_MAX_ABS_LATITUDE}; sunrise-based rules are not supported nearer the poles`);
    }
    const longitude = parseNumber(lngRaw);
    if (longitude === null || Math.abs(longitude) > 180) return badRequest('longitude must be a number between -180 and 180');

    let convention: MonthConvention = 'purnimanta';
    if (conventionRaw !== null && conventionRaw !== '') {
      if (conventionRaw !== 'amanta' && conventionRaw !== 'purnimanta') {
        return badRequest('convention must be "amanta" or "purnimanta"');
      }
      convention = conventionRaw;
    }

    const timeZone = timeZoneForCoordinates(latitude, longitude);
    const calendar = cachedFestivalCalendar(year, { latitude, longitude, timeZone }, convention);
    return Response.json(
      { ...calendar, location: { latitude, longitude, timeZone } },
      { headers: { 'Cache-Control': 'public, max-age=86400' } },
    );
  } catch (err: unknown) {
    return serverErrorResponse('festivals', err, 500);
  }
}
