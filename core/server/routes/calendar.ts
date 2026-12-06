// core/server/routes/calendar.ts
// GET /api/wisdom/calendar?year=2026[&lat=..&lng=..][&timeZone=..][&convention=amanta|purnimanta]
//
// The Sacred Timing month grid for the user's city: festivals, Ekadashis (with parana),
// Purnimas, Amavasyas and eclipses (local visibility and sutak). Computed by the festival engine, no Claude call and no usage count.
// The calendar is cached per city (coordinates rounded to 0.1°) and year, so every user in a
// city shares one computation. Festivals and Ekadashis carry `sacredDayId`, the id the
// /sacred-day/<id> screen and the sacred-days route use.
import { serverErrorResponse } from '../errorResponse';
import { resolvePlace } from '../placeResolution';
import { cachedEclipses, cachedFestivalCalendar, cityPlace } from '../../vedic/calendarCache';
import { ekadashiOccurrenceId, festivalOccurrenceId } from '../../vedic/sacredDays';
import type { MonthConvention } from '../../vedic/panchang';

export const CALENDAR_YEAR_MIN = 2025;
export const CALENDAR_YEAR_MAX = 2030;

function badRequest(error: string): Response {
  return Response.json({ error }, { status: 400 });
}

export async function handleCalendarRequest(request: Request): Promise<Response> {
  try {
    const params = new URL(request.url).searchParams;
    const yearRaw = params.get('year');
    if (yearRaw === null || yearRaw.trim() === '') return badRequest('Missing required parameter: year');
    const year = Number(yearRaw);
    if (!/^\d{4}$/.test(yearRaw.trim()) || !Number.isInteger(year)) return badRequest('year must be a whole number, e.g. 2026');
    if (year < CALENDAR_YEAR_MIN || year > CALENDAR_YEAR_MAX) {
      return badRequest(`year must be between ${CALENDAR_YEAR_MIN} and ${CALENDAR_YEAR_MAX}`);
    }

    const conventionRaw = params.get('convention');
    let convention: MonthConvention = 'purnimanta';
    if (conventionRaw !== null && conventionRaw !== '') {
      if (conventionRaw !== 'amanta' && conventionRaw !== 'purnimanta') return badRequest('convention must be "amanta" or "purnimanta"');
      convention = conventionRaw;
    }

    const resolved = resolvePlace(params, request.headers);
    if ('error' in resolved) return badRequest(resolved.error);

    const calendar = cachedFestivalCalendar(year, resolved.place, convention);
    const city = cityPlace(resolved.place);
    return Response.json(
      {
        year,
        timeZone: calendar.timeZone,
        convention: calendar.convention,
        location: { ...resolved.location, computedFor: { latitude: city.latitude, longitude: city.longitude } },
        festivals: calendar.festivals.map((f) => ({ ...f, sacredDayId: festivalOccurrenceId(f) })),
        ekadashis: calendar.ekadashis.map((e) => ({ ...e, sacredDayId: ekadashiOccurrenceId(e) })),
        moonDays: calendar.moonDays,
        eclipses: cachedEclipses(year, resolved.place),
      },
      // Private: the location may come from the caller's IP, so shared caches must not reuse it.
      { headers: { 'Cache-Control': 'private, max-age=3600' } },
    );
  } catch (err: unknown) {
    return serverErrorResponse('calendar', err, 500);
  }
}
