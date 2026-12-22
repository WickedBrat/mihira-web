// lib/sankranti.ts — Makar Sankranti 2027 times for the homepage table, computed
// from the same engine as the app (core/vedic).
import tzlookup from 'tz-lookup';
import { makarSankrantiInstant } from '@core/vedic/lakshmiPuja';
import { sunriseSunset } from '@core/vedic/muhurat';

export const SANKRANTI_DATE_LABEL = 'Thursday, January 14, 2027';

/** Midnight in Los Angeles after the festival: the last US city in the table is done. */
const SANKRANTI_OVER = new Date('2027-01-15T08:00:00Z');

export function isSankrantiUpcoming(now: Date = new Date()): boolean {
  return now < SANKRANTI_OVER;
}

/** Punya Kala: from the Sankranti moment (or sunrise, if the sun is not up yet) to sunset. */
export function sankrantiFor(lat: number, lng: number) {
  const timeZone = tzlookup(lat, lng);
  // Nearest minute: toLocaleTimeString alone drops the seconds.
  const fmt = (d: Date) =>
    new Date(Math.round(d.getTime() / 60000) * 60000).toLocaleTimeString('en-US', { timeZone, hour: 'numeric', minute: '2-digit' });
  const moment = makarSankrantiInstant(new Date(Date.UTC(2027, 0, 14)));
  const { sunrise, sunset } = sunriseSunset(new Date(Date.UTC(2027, 0, 14, 12)), lat, lng);
  return {
    start: fmt(moment > sunrise ? moment : sunrise),
    end: fmt(sunset),
    moment: fmt(moment),
    tzAbbr: moment.toLocaleTimeString('en-US', { timeZone, timeZoneName: 'short' }).split(' ').pop() ?? '',
  };
}
