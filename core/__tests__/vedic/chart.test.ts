import { birthInstantUTC, buildBirthChart } from '@core/vedic/chart';

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 16);

describe('birthInstantUTC', () => {
  it('uses IST (+5:30) for India, not the longitude-based +5:08', () => {
    // New Delhi, 10:30 AM local → 05:00 UTC
    expect(iso(birthInstantUTC(1990, 8, 15, 10, 30, 28.6139, 77.209))).toBe('1990-08-15T05:00');
  });

  it('applies daylight saving time where the place observes it', () => {
    // New York: EDT (-4) in July, EST (-5) in January
    expect(iso(birthInstantUTC(1995, 7, 4, 9, 0, 40.7128, -74.006))).toBe('1995-07-04T13:00');
    expect(iso(birthInstantUTC(1995, 1, 4, 9, 0, 40.7128, -74.006))).toBe('1995-01-04T14:00');
  });

  it('crosses the date line correctly for early-morning births', () => {
    // Mumbai, 2:00 AM local on 1 Mar → 20:30 UTC on 28 Feb
    expect(iso(birthInstantUTC(2000, 3, 1, 2, 0, 19.076, 72.8777))).toBe('2000-02-29T20:30');
  });

  it('falls back to local mean time when the coordinates are invalid', () => {
    // lat 100 is rejected by tz-lookup; lng 90 → +6h
    expect(iso(birthInstantUTC(2000, 1, 1, 12, 0, 100, 90))).toBe('2000-01-01T06:00');
  });
});

describe('buildBirthChart', () => {
  it('builds a chart from a DD/MM/YYYY birth string', async () => {
    const chart = await buildBirthChart('15/08/1990, 10:30 AM', 28.6139, 77.209);
    expect(chart.planets).toHaveLength(9);
    expect(typeof chart.nakshatra).toBe('string');
  });
});
