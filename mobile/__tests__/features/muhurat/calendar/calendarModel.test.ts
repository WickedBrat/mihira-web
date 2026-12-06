import {
  clockOf, currentIndex, eventsByDate, eventsInMonth, instantOf, isRunning, monthGrid, shortDate, todayIn,
} from '@/features/muhurat/calendar/calendarModel';
import { CALENDAR_2026, DAY_2026_12_06 } from '@/features/muhurat/calendar/__fixtures__/sacredTiming';

describe('calendarModel', () => {
  it('builds a Sunday-first month grid', () => {
    const weeks = monthGrid(2026, 11); // December 2026 starts on a Tuesday
    expect(weeks[0]).toEqual([null, null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });

  it('reads the place\'s own clock from local ISO times', () => {
    expect(clockOf('2026-06-21T17:37+05:30')).toBe('5:37 PM');
    expect(clockOf('2026-06-21T00:05-04:00')).toBe('12:05 AM');
    expect(clockOf('2026-06-21T12:00+00:00')).toBe('12:00 PM');
    expect(shortDate('2026-12-05T06:59+05:30')).toBe('5 Dec');
    expect(instantOf('2026-06-21T17:37+05:30')).toBe(Date.UTC(2026, 5, 21, 12, 7));
    expect(instantOf('2026-03-08T07:19-04:00')).toBe(Date.UTC(2026, 2, 8, 11, 19));
  });

  it('gives today\'s date in a time zone', () => {
    const now = new Date('2026-12-06T20:00:00Z');
    expect(todayIn('Asia/Kolkata', now)).toBe('2026-12-07');
    expect(todayIn('America/New_York', now)).toBe('2026-12-06');
  });

  it('groups festivals, Ekadashis (with parana) and moon days by date', () => {
    const events = eventsByDate(CALENDAR_2026);
    expect(events.get('2026-11-08')![0]).toMatchObject({ kind: 'festival', sacredDayId: 'diwali-2026-11-08' });
    expect(events.get('2026-12-04')![0]).toMatchObject({ kind: 'ekadashi', detail: 'Parana 5 Dec, 6:59 AM – 9:04 AM', sacredDayId: 'ekadashi-utpanna-2026-12-04' });
    // A Purnima whose vrat is the day before is shown on the vrat day, with a note.
    expect(events.get('2026-12-22')![0]).toMatchObject({ kind: 'purnima', sacredDayId: null });
    expect(events.get('2026-12-22')![0].detail).toMatch(/Vrat today · Purnima at sunrise 23 Dec/);
    expect(eventsInMonth(events, 2026, 11).map((e) => e.date)).toEqual(['2026-12-04', '2026-12-08', '2026-12-22']);
    expect(eventsByDate(null).size).toBe(0);
  });

  it('puts eclipses on their local date with visibility and sutak', () => {
    const events = eventsByDate(CALENDAR_2026);
    expect(events.get('2026-03-03')![0]).toMatchObject({
      kind: 'eclipse', title: 'Total Lunar Eclipse (Chandra Grahan)', sacredDayId: null,
      detail: 'Visible 6:26 PM – 6:47 PM (partial, from moonrise) · Sutak from 9:39 AM',
    });
    expect(events.get('2026-08-28')![0].detail).toBe('Not visible from your city · no sutak');
  });

  it('accepts a saved calendar from before eclipses were added', () => {
    const { eclipses: _drop, ...old } = CALENDAR_2026;
    expect([...eventsByDate(old).values()].flat().some((e) => e.kind === 'eclipse')).toBe(false);
  });

  it('finds the period running now', () => {
    const periods = DAY_2026_12_06.periods;
    const now = instantOf('2026-12-06T12:00+05:30');
    const i = currentIndex(periods, now);
    expect(periods[i].name).toBe('Abhijit Muhurta');
    expect(isRunning(periods[i], now)).toBe(true);
    expect(currentIndex(periods, instantOf('2026-12-08T00:00+05:30'))).toBe(periods.length - 1);
  });
});
