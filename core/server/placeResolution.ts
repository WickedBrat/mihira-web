// core/server/placeResolution.ts
// Where the calendar and timing routes compute for: coordinates the app sends, else the
// request's IP location (as Muhurat and sacred-days do), else New Delhi.
import { isValidTimeZone, resolveLocation } from './location';
import type { Place } from '../vedic/panchang';

export const DEFAULT_PLACE = { latitude: 28.6139, longitude: 77.209, timeZone: 'Asia/Kolkata', label: 'New Delhi' };
/** Sunrise-based rules aren't supported nearer the poles (same limit as the festival engine). */
export const MAX_ABS_LATITUDE = 60;

export interface ResolvedPlace {
  place: Place;
  location: { label: string | null; timeZone: string; source: 'client' | 'ip' | 'default'; latitude: number; longitude: number };
}

function optionalNumber(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === '') return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

/** Resolved place, or an error message for a 400. */
export function resolvePlace(params: URLSearchParams, headers: Headers): ResolvedPlace | { error: string } {
  const hintZone = params.get('timeZone') ?? undefined;
  if (hintZone !== undefined && hintZone !== '' && !isValidTimeZone(hintZone)) {
    return { error: 'timeZone must be an IANA time zone, e.g. Asia/Kolkata' };
  }
  const lat = optionalNumber(params.get('lat'));
  const lng = optionalNumber(params.get('lng'));
  if ((params.get('lat') !== null || params.get('lng') !== null) && (lat === undefined || lng === undefined || Math.abs(lat) > 90 || Math.abs(lng) > 180)) {
    return { error: 'lat and lng must both be numbers (lat −90 to 90, lng −180 to 180)' };
  }
  // label: the city the person chose, shown back to them (only used with lat and lng).
  const label = params.get('label')?.trim() || undefined;
  const resolved = resolveLocation({ lat, lng, timeZone: hintZone || undefined, locationLabel: label }, headers);
  // resolveLocation drops coordinates beyond ±66°; don't let those fall back to New Delhi.
  const sentLat = lat !== undefined ? lat : resolved?.lat;
  if (sentLat !== undefined && Math.abs(sentLat) > MAX_ABS_LATITUDE) {
    return { error: `latitude must be between -${MAX_ABS_LATITUDE} and ${MAX_ABS_LATITUDE}; sunrise-based rules are not supported nearer the poles` };
  }
  if (!resolved) {
    const { label, ...place } = DEFAULT_PLACE;
    return { place, location: { label, timeZone: place.timeZone, source: 'default', latitude: place.latitude, longitude: place.longitude } };
  }
  return {
    place: { latitude: resolved.lat, longitude: resolved.lng, timeZone: resolved.timeZone },
    location: { label: resolved.label, timeZone: resolved.timeZone, source: resolved.source, latitude: resolved.lat, longitude: resolved.lng },
  };
}
