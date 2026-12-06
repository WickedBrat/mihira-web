// Pure helpers for the Sacred Timing calendar: the month grid and what falls on each date.
import type { SacredCalendar } from './timingClient';
import type { DayPeriod } from '@core/vedic/timing';
import type { EclipseResult } from '@core/vedic/eclipses';

export type CalendarEventKind = 'festival' | 'ekadashi' | 'eclipse' | 'purnima' | 'amavasya';

export interface CalendarEvent {
  key: string;
  kind: CalendarEventKind;
  date: string;
  title: string;
  /** e.g. "Parana 5 Dec, 6:59 – 9:04 AM", "Vrat on 1 Apr". */
  detail: string | null;
  /** Opens /sacred-day/<id> when set. */
  sacredDayId: string | null;
}

export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT_MONTHS = MONTH_NAMES.map((m) => m.slice(0, 3));
export const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function dateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Local date (YYYY-MM-DD) of an instant in a time zone. */
export function todayIn(timeZone: string | null, now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timeZone ?? undefined, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
    return `${get('year')}-${get('month')}-${get('day')}`;
  } catch {
    return dateKey(now.getFullYear(), now.getMonth(), now.getDate());
  }
}

/** Weeks of the month (Sunday first); null pads the days outside the month. */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: first }, () => null);
  for (let d = 1; d <= days; d++) cells.push(dateKey(year, month, d));
  while (cells.length % 7) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** "17:37" from "2026-06-21T17:37+05:30" → "5:37 PM". The place's own clock, not the phone's. */
export function clockOf(iso: string): string {
  const h = Number(iso.slice(11, 13));
  const m = iso.slice(14, 16);
  return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
}

/** "5 Dec" from a date or local ISO time. */
export function shortDate(isoOrDate: string): string {
  return `${Number(isoOrDate.slice(8, 10))} ${SHORT_MONTHS[Number(isoOrDate.slice(5, 7)) - 1]}`;
}

/** Epoch ms of a local ISO time with offset ("2026-06-21T17:37+05:30"), without relying on Date.parse. */
export function instantOf(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?([+-])(\d{2}):(\d{2})$/.exec(iso);
  if (!m) return NaN;
  const utc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
  const off = (Number(m[7]) * 60 + Number(m[8])) * (m[6] === '-' ? -1 : 1);
  return utc - off * 60000;
}

/** Every calendar entry, grouped by local date. */
export function eventsByDate(calendar: SacredCalendar | null): Map<string, CalendarEvent[]> {
  const out = new Map<string, CalendarEvent[]>();
  if (!calendar) return out;
  const add = (e: CalendarEvent) => {
    const list = out.get(e.date) ?? [];
    list.push(e);
    out.set(e.date, list);
  };
  for (const f of calendar.festivals) {
    add({ key: f.sacredDayId, kind: 'festival', date: f.date, title: f.name, detail: f.month?.label ?? null, sacredDayId: f.sacredDayId });
  }
  for (const e of calendar.ekadashis) {
    add({
      key: e.sacredDayId, kind: 'ekadashi', date: e.date, title: e.name,
      detail: `Parana ${shortDate(e.parana.date)}, ${clockOf(e.parana.start)} – ${clockOf(e.parana.end)}`,
      sacredDayId: e.sacredDayId,
    });
  }
  for (const m of calendar.moonDays) {
    const differs = m.vratDate !== m.date;
    // Shown on the vrat day; the note says when the tithi is at sunrise if that's the next day.
    add({
      key: `${m.kind}-${m.date}`, kind: m.kind, date: m.vratDate, title: m.name,
      detail: differs ? `Vrat today · ${m.kind === 'purnima' ? 'Purnima' : 'Amavasya'} at sunrise ${shortDate(m.date)}` : `${clockOf(m.tithi.start)} ${shortDate(m.tithi.start)} – ${clockOf(m.tithi.end)} ${shortDate(m.tithi.end)}`,
      sacredDayId: null,
    });
  }
  for (const e of calendar.eclipses ?? []) {
    add({ key: `eclipse-${e.kind}-${e.greatest.slice(0, 10)}`, kind: 'eclipse', date: e.date, title: e.name, detail: eclipseDetail(e), sacredDayId: null });
  }
  const order: CalendarEventKind[] = ['festival', 'ekadashi', 'eclipse', 'purnima', 'amavasya'];
  for (const list of out.values()) list.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  return out;
}

/** "Visible 6:26 – 6:46 PM (partial, from moonrise) · Sutak from 9:39 AM", or why it isn't. */
export function eclipseDetail(e: EclipseResult): string {
  const l = e.local;
  if (!l.visible || !l.start || !l.end) return 'Not visible from your city · no sutak';
  const day = (iso: string) => (iso.slice(0, 10) === e.date ? '' : ` ${shortDate(iso)}`);
  const edge = l.startsWith === 'moonrise' ? ', from moonrise' : l.startsWith === 'sunrise' ? ', from sunrise'
    : l.endsWith === 'moonset' ? ', until moonset' : l.endsWith === 'sunset' ? ', until sunset' : '';
  const seen = `Visible ${clockOf(l.start)} – ${clockOf(l.end)}${day(l.end)} (${l.type}${edge})`;
  if (!e.sutak) return `${seen} · no sutak`;
  return `${seen} · Sutak from ${clockOf(e.sutak.start)}${day(e.sutak.start)}`;
}

/** Events of one month, in date order. */
export function eventsInMonth(events: Map<string, CalendarEvent[]>, year: number, month: number): CalendarEvent[] {
  const prefix = dateKey(year, month, 1).slice(0, 8);
  return [...events.entries()]
    .filter(([d]) => d.startsWith(prefix))
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([, list]) => list);
}

export type TimelineFilter = 'key' | 'chaughadiya' | 'hora';

export function filterOf(p: DayPeriod): TimelineFilter {
  if (p.kind === 'chaughadiya') return 'chaughadiya';
  if (p.kind === 'hora') return 'hora';
  return 'key';
}

/** Index of the period to scroll to: the first one still running or upcoming at `now`. */
export function currentIndex(periods: DayPeriod[], now: number): number {
  const i = periods.findIndex((p) => instantOf(p.end) > now);
  return i < 0 ? periods.length - 1 : i;
}

/** True while `now` is inside the period. */
export function isRunning(p: DayPeriod, now: number): boolean {
  return instantOf(p.start) <= now && now < instantOf(p.end);
}
