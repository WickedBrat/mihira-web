// The Sacred Timing calendar and timing routes: no Claude call, no usage, one cached calendar
// per city and year (FEATURE_PLAN F9 checks).
jest.mock('@core/ai/claude', () => new Proxy({}, {
  get: (_t, name) => (name === '__esModule' ? true : jest.fn(() => { throw new Error(`Claude called: ${String(name)}`); })),
}));
jest.mock('@core/server/usage', () => ({
  reserveUsage: jest.fn(), releaseUsage: jest.fn(), getUsageSummary: jest.fn(), limitReachedResponse: jest.fn(),
  FREE_LIMITS: { ask: 5, muhurat: 3 }, USAGE_PERIOD_DAYS: 30,
}));

import * as claude from '@core/ai/claude';
import * as usage from '@core/server/usage';
import * as festivals from '@core/vedic/festivals';
import * as eclipses from '@core/vedic/eclipses';
import { handleCalendarRequest } from '@core/server/routes/calendar';
import { handleTimingRequest } from '@core/server/routes/timing';
import { handleFestivalsRequest } from '@core/server/routes/festivals';
import { clearCalendarCache } from '@core/vedic/calendarCache';

const NY_IP = {
  'x-vercel-ip-latitude': '40.7128',
  'x-vercel-ip-longitude': '-74.006',
  'x-vercel-ip-timezone': 'America/New_York',
  'x-vercel-ip-city': 'New%20York',
  'x-vercel-ip-country-region': 'NY',
};

const calendar = (q: string, headers: Record<string, string> = {}) =>
  handleCalendarRequest(new Request(`http://localhost/api/wisdom/calendar${q}`, { headers }));
const timing = (q: string, headers: Record<string, string> = {}) =>
  handleTimingRequest(new Request(`http://localhost/api/wisdom/timing${q}`, { headers }), { now: () => new Date('2026-12-06T06:00:00Z') });

let fetchSpy: jest.SpyInstance;
beforeEach(() => {
  clearCalendarCache();
  fetchSpy = jest.spyOn(globalThis, 'fetch').mockImplementation(() => { throw new Error('network call'); });
});
afterEach(() => {
  fetchSpy.mockRestore();
  jest.restoreAllMocks();
});

function expectNoClaudeNoUsage() {
  expect(fetchSpy).not.toHaveBeenCalled();
  for (const fn of Object.values(usage)) if (jest.isMockFunction(fn)) expect(fn).not.toHaveBeenCalled();
  for (const key of Object.keys(claude)) {
    const fn = (claude as Record<string, unknown>)[key];
    if (jest.isMockFunction(fn)) expect(fn).not.toHaveBeenCalled();
  }
}

describe('GET /api/wisdom/calendar', () => {
  it('serves the month grid data for the caller\'s city with sacred-day ids', async () => {
    const res = await calendar('?year=2026', NY_IP);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.location).toMatchObject({ label: 'New York, NY', source: 'ip', timeZone: 'America/New_York' });
    expect(body.location.computedFor).toEqual({ latitude: 40.7, longitude: -74 });
    const j = body.festivals.find((f: { id: string }) => f.id === 'janmashtami');
    expect(j.date).toBe('2026-09-03');
    expect(j.sacredDayId).toBe('janmashtami-2026-09-03');
    expect(body.ekadashis.length).toBeGreaterThanOrEqual(24);
    expect(body.ekadashis[0].sacredDayId).toMatch(/^ekadashi-[a-z-]+-2026-\d\d-\d\d$/);
    expect(body.ekadashis[0].parana.date).toBeDefined();
    expect(body.moonDays.filter((m: { kind: string }) => m.kind === 'purnima').length).toBeGreaterThanOrEqual(12);
    expect(res.headers.get('Cache-Control')).toBe('private, max-age=3600');
    expectNoClaudeNoUsage();
  });

  it('lists the year\'s eclipses with visibility and sutak for the city, cached per city', async () => {
    const spy = jest.spyOn(eclipses, 'eclipsesOfYear');
    const ny = await (await calendar('?year=2026', NY_IP)).json();
    expect(ny.eclipses.map((e: { date: string; kind: string }) => `${e.date} ${e.kind}`)).toEqual([
      '2026-02-17 solar', '2026-03-03 lunar', '2026-08-12 solar', '2026-08-27 lunar',
    ]);
    const march = ny.eclipses[1];
    expect(march.local).toMatchObject({ visible: true, type: 'total', endsWith: 'moonset' });
    expect(march.sutak.start).toMatch(/^2026-03-02T17:4\d-05:00$/);
    await calendar('?year=2026&convention=amanta', NY_IP);
    expect(spy).toHaveBeenCalledTimes(1);
    const delhi = await (await calendar('?year=2026')).json();
    expect(delhi.eclipses.filter((e: { local: { visible: boolean } }) => e.local.visible)).toHaveLength(1);
    expect(spy).toHaveBeenCalledTimes(2);
    expectNoClaudeNoUsage();
  });

  it('computes for a city the person chose, in its own zone, whatever the connection says', async () => {
    const res = await calendar('?year=2026&lat=34.0522&lng=-118.2437&timeZone=America/Los_Angeles&label=Los%20Angeles%2C%20California', NY_IP);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.location).toEqual(expect.objectContaining({ label: 'Los Angeles, California', timeZone: 'America/Los_Angeles', source: 'client' }));
    const diwali = body.festivals.find((f: { id: string }) => f.id === 'diwali');
    expect(diwali.date).toBe('2026-11-08');
    expect(diwali.window.start).toBe('2026-11-08T17:15-08:00');
    expectNoClaudeNoUsage();
  });

  it('falls back to New Delhi without any location', async () => {
    const body = await (await calendar('?year=2026')).json();
    expect(body.location).toMatchObject({ label: 'New Delhi', source: 'default', timeZone: 'Asia/Kolkata' });
  });

  it('gives two users in the same city the same cached calendar', async () => {
    const spy = jest.spyOn(festivals, 'getFestivalCalendar');
    const a = await (await calendar('?year=2026&lat=28.6139&lng=77.209&timeZone=Asia/Kolkata')).json();
    const b = await (await calendar('?year=2026&lat=28.6402&lng=77.2311&timeZone=Asia/Kolkata')).json();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(b.festivals).toEqual(a.festivals);
    expect(b.ekadashis).toEqual(a.ekadashis);
    expect(b.moonDays).toEqual(a.moonDays);
    expect(b.eclipses).toEqual(a.eclipses);
    // A different city, or a different year, is a new computation.
    await calendar('?year=2026&lat=19.076&lng=72.8777&timeZone=Asia/Kolkata');
    await calendar('?year=2027&lat=28.6139&lng=77.209&timeZone=Asia/Kolkata');
    expect(spy).toHaveBeenCalledTimes(3);
    expectNoClaudeNoUsage();
  });

  it('shares the cache with the festivals route', async () => {
    const spy = jest.spyOn(festivals, 'getFestivalCalendar');
    await handleFestivalsRequest(new Request('http://localhost/api/wisdom/festivals?year=2026&latitude=28.6139&longitude=77.209'));
    await calendar('?year=2026&lat=28.62&lng=77.21&timeZone=Asia/Kolkata');
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['', /Missing required parameter: year/],
    ['?year=26', /whole number/],
    ['?year=2031', /between 2025 and 2030/],
    ['?year=2026&convention=solar', /convention/],
    ['?year=2026&lat=abc&lng=1', /lat and lng/],
    ['?year=2026&lat=64&lng=10&timeZone=Europe/Oslo', /between -60 and 60/],
    ['?year=2026&timeZone=Mars/Base', /IANA/],
  ])('400 for %s', async (q, msg) => {
    const res = await calendar(q);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(msg);
  });
});

describe('GET /api/wisdom/timing', () => {
  it('returns the day periods for a date at the caller\'s city', async () => {
    const res = await timing('?date=2026-06-21&lat=28.6139&lng=77.209&timeZone=Asia/Kolkata');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.date).toBe('2026-06-21');
    expect(body.weekday).toBe(0);
    const rahu = body.periods.find((p: { kind: string }) => p.kind === 'rahu-kaal');
    // Drik: Rahu Kalam 05:37 PM to 07:22 PM.
    expect(rahu.start.slice(11, 16)).toMatch(/^17:3[6-8]$/);
    expect(rahu.end.slice(11, 16)).toMatch(/^19:2[1-3]$/);
    expect(body.periods.some((p: { kind: string }) => p.kind === 'hora')).toBe(true);
    expectNoClaudeNoUsage();
  });

  it('defaults to today in the place\'s zone', async () => {
    const body = await (await timing('', NY_IP)).json();
    expect(body.date).toBe('2026-12-06');
    expect(body.timeZone).toBe('America/New_York');
    expectNoClaudeNoUsage();
  });

  it('works with no auth header and never reads one', async () => {
    const res = await timing('?date=2026-12-06', { Authorization: 'Bearer nonsense' });
    expect(res.status).toBe(200);
    expectNoClaudeNoUsage();
  });

  it.each([
    ['?date=2026-13-01', /YYYY-MM-DD/],
    ['?date=yesterday', /YYYY-MM-DD/],
    ['?date=2024-06-01', /2025–2030/],
    ['?date=2026-06-01&lat=70&lng=20&timeZone=Europe/Oslo', /between -60 and 60/],
  ])('400 for %s', async (q, msg) => {
    const res = await timing(q);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(msg);
  });
});
