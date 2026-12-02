/// <reference path="./tz-lookup.d.ts" />
// core/vedic/timeZone.ts
// Offline coordinates → IANA time zone. The local-calendar helpers live in localTime.ts.
import tzlookup from 'tz-lookup';

/** IANA time zone for a place, found offline from its coordinates. */
export function timeZoneForCoordinates(latitude: number, longitude: number): string {
  return tzlookup(latitude, longitude);
}

export { utcOffsetMinutes, localDateOf, localIso, addDays } from './localTime';
