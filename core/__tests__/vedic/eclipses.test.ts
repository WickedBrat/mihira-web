import { eclipsesBetween, eclipsesOfYear, type EclipseResult } from '@core/vedic/eclipses';

const MIN = 60000;
const DELHI = { latitude: 28.6139, longitude: 77.209, timeZone: 'Asia/Kolkata' };
const NEW_YORK = { latitude: 40.7128, longitude: -74.006, timeZone: 'America/New_York' };
const LONDON = { latitude: 51.5074, longitude: -0.1278, timeZone: 'Europe/London' };
const DELTA_T_S = 69; // NASA lists greatest eclipse in TD; UT = TD − ΔT.

// NASA GSFC eclipse catalogue, decade 2021–2030 (eclipse.gsfc.nasa.gov SEdecade2021 / LEdecade2021):
// greatest eclipse (TD), type, and umbral magnitude for lunar eclipses.
const NASA: Array<[string, 'solar' | 'lunar', string, number?]> = [
  ['2025-03-14T06:59:56', 'lunar', 'total', 1.178],
  ['2025-03-29T10:48:36', 'solar', 'partial'],
  ['2025-09-07T18:12:58', 'lunar', 'total', 1.362],
  ['2025-09-21T19:43:04', 'solar', 'partial'],
  ['2026-02-17T12:13:05', 'solar', 'annular'],
  ['2026-03-03T11:34:52', 'lunar', 'total', 1.151],
  ['2026-08-12T17:47:05', 'solar', 'total'],
  ['2026-08-28T04:14:04', 'lunar', 'partial', 0.930],
  ['2027-02-06T16:00:47', 'solar', 'annular'],
  ['2027-02-20T23:14:06', 'lunar', 'penumbral'],
  ['2027-07-18T16:04:09', 'lunar', 'penumbral'],
  ['2027-08-02T10:07:49', 'solar', 'total'],
  ['2027-08-17T07:14:59', 'lunar', 'penumbral'],
  ['2028-01-12T04:14:13', 'lunar', 'partial', 0.066],
  ['2028-01-26T15:08:58', 'solar', 'annular'],
  ['2028-07-06T18:20:57', 'lunar', 'partial', 0.389],
  ['2028-07-22T02:56:39', 'solar', 'total'],
  ['2028-12-31T16:53:15', 'lunar', 'total', 1.246],
  ['2029-01-14T17:13:47', 'solar', 'partial'],
  ['2029-06-12T04:06:13', 'solar', 'partial'],
  ['2029-06-26T03:23:22', 'lunar', 'total', 1.844],
  ['2029-07-11T15:37:18', 'solar', 'partial'],
  ['2029-12-05T15:03:57', 'solar', 'partial'],
  ['2029-12-20T22:43:12', 'lunar', 'total', 1.117],
  ['2030-06-01T06:29:13', 'solar', 'annular'],
  ['2030-06-15T18:34:34', 'lunar', 'partial', 0.502],
  ['2030-11-25T06:51:37', 'solar', 'total'],
  ['2030-12-09T22:28:51', 'lunar', 'penumbral'],
];

const ms = (iso: string) => Date.parse(iso);
const offMin = (a: number, b: number) => Math.abs(a - b) / MIN;
const contact = (e: EclipseResult, name: string) => {
  const c = e.contacts.find((x) => x.name === name);
  if (!c) throw new Error(`${name} missing`);
  return ms(c.at);
};

describe('eclipse finder against NASA, 2025–2030', () => {
  const all = eclipsesBetween(Date.UTC(2025, 0, 1), Date.UTC(2031, 0, 1), DELHI);

  it('finds exactly NASA\'s 28 eclipses, none extra', () => {
    expect(all.map((e) => e.kind)).toEqual(NASA.map((n) => n[1]));
  });

  it.each(NASA.map((n, i) => [`${n[0].slice(0, 10)} ${n[1]} ${n[2]}`, n, i] as const))('%s', (_l, [td, kind, type, mag], i) => {
    const e = all[i];
    expect(e.kind).toBe(kind);
    expect(e.type).toBe(type);
    // Lunar greatest within 2 minutes; solar (geocentric conjunction-in-separation, not NASA's
    // shadow-axis definition) within 3.
    const ut = Date.parse(`${td}Z`) - DELTA_T_S * 1000;
    expect(offMin(ms(e.greatest), ut)).toBeLessThanOrEqual(kind === 'lunar' ? 2 : 3);
    if (mag !== undefined) expect(Math.abs(e.magnitude - mag)).toBeLessThan(0.01);
    if (type === 'penumbral') expect(e.magnitude).toBeLessThan(0);
  });
});

// Drik Panchang eclipse pages (drikpanchang.com/eclipse/lunar-eclipse-date-time-duration.html and
// solar-eclipse-…, ?date=DD/MM/YYYY&geoname-id=…), fetched December 2026. Local times.
describe('local circumstances and sutak against Drik Panchang (within 2 minutes)', () => {
  const near = (got: string | null | undefined, want: string) => {
    if (!got) throw new Error(`expected ${want}, got ${got}`);
    expect(offMin(ms(got), ms(want))).toBeLessThanOrEqual(2);
  };
  const one = (place: typeof DELHI, from: string, to: string) => {
    const list = eclipsesBetween(ms(from), ms(to), place);
    expect(list).toHaveLength(1);
    return list[0];
  };

  it('New Delhi, 3 Mar 2026 total lunar: rises eclipsed, seen as partial, sutak from 09:39', () => {
    const e = one(DELHI, '2026-03-02', '2026-03-04');
    near(new Date(contact(e, 'Penumbral phase begins')).toISOString(), '2026-03-03T14:16+05:30');
    near(new Date(contact(e, 'Partial phase begins')).toISOString(), '2026-03-03T15:21+05:30');
    near(new Date(contact(e, 'Total phase begins')).toISOString(), '2026-03-03T16:35+05:30');
    near(new Date(contact(e, 'Greatest eclipse')).toISOString(), '2026-03-03T17:04+05:30');
    near(new Date(contact(e, 'Total phase ends')).toISOString(), '2026-03-03T17:33+05:30');
    near(new Date(contact(e, 'Partial phase ends')).toISOString(), '2026-03-03T18:46+05:30');
    near(new Date(contact(e, 'Penumbral phase ends')).toISOString(), '2026-03-03T19:52+05:30');
    expect(e.local).toMatchObject({ visible: true, type: 'partial', startsWith: 'moonrise', endsWith: null });
    near(e.local.start, '2026-03-03T18:26+05:30');
    near(e.local.end, '2026-03-03T18:46+05:30');
    near(e.sutak?.start, '2026-03-03T09:39+05:30');
    near(e.sutak?.vulnerableStart, '2026-03-03T15:28+05:30');
    near(e.sutak?.end, '2026-03-03T18:46+05:30');
    expect(e.date).toBe('2026-03-03');
  });

  it('New York, 3 Mar 2026: total, sets eclipsed, sutak from the previous evening', () => {
    const e = one(NEW_YORK, '2026-03-02', '2026-03-04');
    near(new Date(contact(e, 'Partial phase begins')).toISOString(), '2026-03-03T04:51-05:00');
    expect(e.local).toMatchObject({ visible: true, type: 'total', startsWith: null, endsWith: 'moonset' });
    near(e.local.start, '2026-03-03T04:51-05:00');
    near(e.local.end, '2026-03-03T06:24-05:00');
    near(e.sutak?.start, '2026-03-02T17:49-05:00');
    near(e.sutak?.vulnerableStart, '2026-03-03T00:08-05:00');
    near(e.sutak?.end, '2026-03-03T06:24-05:00');
  });

  it('New Delhi, 7–8 Sep 2025 total lunar, wholly visible', () => {
    const e = one(DELHI, '2025-09-06', '2025-09-09');
    expect(e.local).toMatchObject({ visible: true, type: 'total', startsWith: null, endsWith: null });
    near(e.local.start, '2025-09-07T21:58+05:30');
    near(e.local.end, '2025-09-08T01:26+05:30');
    near(e.local.maximum, '2025-09-07T23:42+05:30');
    near(e.sutak?.start, '2025-09-07T12:19+05:30');
    near(e.sutak?.vulnerableStart, '2025-09-07T18:36+05:30');
    expect(e.date).toBe('2025-09-07');
  });

  it('28 Aug 2026 partial lunar: not visible in New Delhi (no sutak), visible in New York', () => {
    const d = one(DELHI, '2026-08-27', '2026-08-29');
    expect(d.local.visible).toBe(false);
    expect(d.sutak).toBeNull();
    near(new Date(contact(d, 'Greatest eclipse')).toISOString(), '2026-08-28T09:43+05:30');

    const n = one(NEW_YORK, '2026-08-27', '2026-08-29');
    expect(n.local).toMatchObject({ visible: true, type: 'partial' });
    near(n.local.start, '2026-08-27T22:34-04:00');
    near(n.local.end, '2026-08-28T01:51-04:00');
    near(n.sutak?.start, '2026-08-27T12:57-04:00');
    near(n.sutak?.vulnerableStart, '2026-08-27T19:36-04:00');
    expect(n.date).toBe('2026-08-27');
  });

  it('London, 12 Aug 2026: the total solar eclipse is seen as partial (0.92), sutak from 03:24', () => {
    const e = one(LONDON, '2026-08-11', '2026-08-13');
    expect(e.type).toBe('total');
    expect(e.local).toMatchObject({ visible: true, type: 'partial' });
    near(e.local.start, '2026-08-12T18:17+01:00');
    near(e.local.maximum, '2026-08-12T19:13+01:00');
    near(e.local.end, '2026-08-12T20:06+01:00');
    expect(Math.abs((e.local.magnitude ?? 0) - 0.92)).toBeLessThan(0.015);
    near(e.sutak?.start, '2026-08-12T03:24+01:00');
    near(e.sutak?.vulnerableStart, '2026-08-12T13:05+01:00');
  });

  it.each([['17 Feb 2026 annular', '2026-02-16', '2026-02-18'], ['12 Aug 2026 total', '2026-08-11', '2026-08-13']])(
    'New Delhi, %s solar: not visible, no sutak', (_l, a, b) => {
      const e = one(DELHI, a, b);
      expect(e.local.visible).toBe(false);
      expect(e.sutak).toBeNull();
    },
  );
});

describe('eclipsesOfYear', () => {
  it('gives the four 2026 eclipses at New Delhi, only 3 Mar visible there', () => {
    const y = eclipsesOfYear(2026, DELHI);
    expect(y.map((e) => `${e.date} ${e.kind}`)).toEqual([
      '2026-02-17 solar', '2026-03-03 lunar', '2026-08-12 solar', '2026-08-28 lunar',
    ]);
    expect(y.filter((e) => e.local.visible)).toHaveLength(1);
  });

  it('penumbral eclipses carry no sutak even when visible', () => {
    for (const e of eclipsesOfYear(2027, DELHI).filter((x) => x.type === 'penumbral')) expect(e.sutak).toBeNull();
  });
});
