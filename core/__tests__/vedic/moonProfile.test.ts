import { buildBirthChart, birthInstantUTC } from '@core/vedic/chart';
import { deriveMoonProfileFromBirthDt, moonProfileAt } from '@core/vedic/moonProfile';

const DELHI = { lat: 28.6139, lng: 77.209 };

describe('deriveMoonProfileFromBirthDt', () => {
  it('reads the birth time in the birthplace time zone when coordinates are given', () => {
    const viaString = deriveMoonProfileFromBirthDt('15/08/1990, 10:30 AM', DELHI);
    const direct = moonProfileAt(birthInstantUTC(1990, 8, 15, 10, 30, DELHI.lat, DELHI.lng));
    expect(viaString).toEqual(direct);
  });

  it('agrees with the birth chart Moon for the same place', async () => {
    const birthDt = '03/12/1987, 11:45 PM';
    const chart = await buildBirthChart(birthDt, DELHI.lat, DELHI.lng);
    const profile = deriveMoonProfileFromBirthDt(birthDt, DELHI);
    expect(profile?.nakshatra).toBe(chart.nakshatra);
    expect(profile?.rashi).toBe(chart.planets.find((p) => p.name === 'Moon')?.sign);
  });

  it('reads the same wall-clock time by the birthplace, not the phone', () => {
    // 12:00 in Delhi (+5:30) and 12:00 in New York (-5) are 10.5h apart, ~6° of Moon motion.
    const delhi = birthInstantUTC(2000, 1, 1, 12, 0, DELHI.lat, DELHI.lng);
    const ny = birthInstantUTC(2000, 1, 1, 12, 0, 40.7128, -74.006);
    expect((ny - delhi) / 3600000).toBe(10.5);
  });

  it('returns null for an empty or malformed string', () => {
    expect(deriveMoonProfileFromBirthDt('')).toBeNull();
    expect(deriveMoonProfileFromBirthDt('not a date')).toBeNull();
  });
});
