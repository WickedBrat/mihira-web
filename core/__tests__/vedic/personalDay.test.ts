import { deriveMoonProfileFromBirthDt } from '@core/vedic/moonProfile';
import {
  birthMoonOf, localInstant, moonAt, nakshatraName, personalDay, personalMonth, personalSpans, readingFor, signName,
} from '@core/vedic/personalDay';

const DELHI = { lat: 28.6139, lng: 77.209 };
const ROHINI_TAURUS = { nakshatra: 3, sign: 1 };

describe('readingFor', () => {
  it('counts the tara from the birth nakshatra, inclusive, in cycles of nine', () => {
    expect(readingFor(ROHINI_TAURUS, { nakshatra: 3, sign: 1 }).tara).toEqual({ name: 'Janma', number: 1, quality: 'neutral' });
    expect(readingFor(ROHINI_TAURUS, { nakshatra: 4, sign: 1 }).tara).toEqual({ name: 'Sampat', number: 2, quality: 'good' });
    expect(readingFor(ROHINI_TAURUS, { nakshatra: 5, sign: 2 }).tara.name).toBe('Vipat');
    // 10th from Rohini starts the next cycle of nine.
    expect(readingFor(ROHINI_TAURUS, { nakshatra: 12, sign: 5 }).tara.name).toBe('Janma');
    // Counting wraps past Revati: Krittika (2) is the 27th from Rohini, the 9th tara.
    expect(readingFor(ROHINI_TAURUS, { nakshatra: 2, sign: 0 }).tara.name).toBe('Parama Mitra');
  });

  it('counts the Moon house from the birth Moon sign and flags the 8th', () => {
    const r = readingFor(ROHINI_TAURUS, { nakshatra: 21, sign: 8 });
    expect(r.chandra).toEqual({ house: 8, quality: 'avoid', chandrashtama: true });
    expect(readingFor(ROHINI_TAURUS, { nakshatra: 4, sign: 1 }).chandra.house).toBe(1);
    expect(readingFor(ROHINI_TAURUS, { nakshatra: 0, sign: 0 }).chandra.house).toBe(12);
  });

  it('feels strong only when both checks favour, careful on a bad tara or Chandrashtama', () => {
    // Sampat tara, Moon in the 1st.
    expect(readingFor(ROHINI_TAURUS, { nakshatra: 4, sign: 1 }).feel).toBe('strong');
    // Vipat tara.
    expect(readingFor(ROHINI_TAURUS, { nakshatra: 5, sign: 2 }).feel).toBe('careful');
    // Mitra tara (Uttara Phalguni, 8th from Rohini) but Moon in the 8th from Taurus (Sagittarius).
    expect(readingFor(ROHINI_TAURUS, { nakshatra: 10, sign: 8 }).feel).toBe('careful');
    // Janma tara, Moon in the 1st: neither bad nor both good.
    expect(readingFor(ROHINI_TAURUS, { nakshatra: 3, sign: 1 }).feel).toBe('steady');
  });
});

describe('birthMoonOf', () => {
  it('agrees with the profile Moon for the same birth', () => {
    const birthDt = '03/12/1987, 11:45 PM';
    const moon = birthMoonOf(birthDt, DELHI)!;
    const profile = deriveMoonProfileFromBirthDt(birthDt, DELHI)!;
    expect(nakshatraName(moon.nakshatra)).toBe(profile.nakshatra);
    expect(signName(moon.sign)).toBe(profile.rashi);
  });

  it('returns null without a usable birth_dt', () => {
    expect(birthMoonOf('')).toBeNull();
    expect(birthMoonOf('not a date')).toBeNull();
  });
});

describe('localInstant', () => {
  it('reads the wall clock of the place, across daylight saving', () => {
    expect(new Date(localInstant('2026-11-08', 6, 'America/Los_Angeles')).toISOString()).toBe('2026-11-08T14:00:00.000Z');
    expect(new Date(localInstant('2026-07-01', 6, 'America/Los_Angeles')).toISOString()).toBe('2026-07-01T13:00:00.000Z');
    expect(new Date(localInstant('2026-11-08', 6, 'Asia/Kolkata')).toISOString()).toBe('2026-11-08T00:30:00.000Z');
  });
});

describe('personalDay and personalSpans', () => {
  const birth = birthMoonOf('03/12/1987, 11:45 PM', DELHI)!;

  it('reads the day at 6 AM local time', () => {
    const r = personalDay('2026-12-08', 'Asia/Kolkata', birth);
    const moon = moonAt(localInstant('2026-12-08', 6, 'Asia/Kolkata'));
    expect(r.nakshatra).toBe(moon.nakshatra);
    expect(r.sign).toBe(moon.sign);
  });

  it('covers 6 AM to 6 AM without gaps, splitting where the Moon changes', () => {
    for (const date of ['2026-12-01', '2026-12-08', '2026-12-15']) {
      const spans = personalSpans(date, 'Asia/Kolkata', birth);
      expect(spans[0].start).toBe(localInstant(date, 6, 'Asia/Kolkata'));
      expect(spans[spans.length - 1].end - spans[0].start).toBe(24 * 3600000);
      for (let i = 1; i < spans.length; i++) {
        expect(spans[i].start).toBe(spans[i - 1].end);
        const before = spans[i - 1].reading;
        const after = spans[i].reading;
        expect(before.nakshatra !== after.nakshatra || before.sign !== after.sign).toBe(true);
        // The change is real to within a minute.
        expect(moonAt(spans[i].start)).toEqual({ nakshatra: after.nakshatra, sign: after.sign });
        expect(moonAt(spans[i].start - 60000)).toEqual({ nakshatra: before.nakshatra, sign: before.sign });
      }
    }
  });

  it('the Moon changes nakshatra about once a day', () => {
    const changes = Array.from({ length: 30 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`)
      .map((d) => personalSpans(d, 'Asia/Kolkata', birth).length - 1)
      .reduce((a, b) => a + b, 0);
    // 27 nakshatras in ~27.3 days, plus a few sign changes that fall between nakshatra edges.
    expect(changes).toBeGreaterThanOrEqual(30);
    expect(changes).toBeLessThanOrEqual(45);
  });

  it('personalMonth reads every day of the month', () => {
    const month = personalMonth(2026, 1, 'Asia/Kolkata', birth);
    expect(month.size).toBe(28);
    expect(month.get('2026-02-10')).toEqual(personalDay('2026-02-10', 'Asia/Kolkata', birth));
  });
});
