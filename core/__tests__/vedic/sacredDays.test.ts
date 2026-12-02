import { allSacredDayContentKeys, listSacredDays, sacredDaysOfYear, slugify } from '@core/vedic/sacredDays';

// Dates checked against core/__tests__/vedic/fixtures/drik-reference-values.md (Drik Panchang).
const DELHI = { latitude: 28.6139, longitude: 77.209, timeZone: 'Asia/Kolkata' };
const NEW_YORK = { latitude: 40.7128, longitude: -74.006, timeZone: 'America/New_York' };

describe('sacred days from the festival engine', () => {
  it('lists festivals and Ekadashis in a range at the place, in date order', () => {
    const days = listSacredDays('2026-12-01', 60, DELHI);
    expect(days.map((d) => d.id)).toEqual([
      'ekadashi-utpanna-2026-12-04',
      'ekadashi-mokshada-2026-12-20',
      'ekadashi-saphala-2027-01-03',
      'makar-sankranti-2027-01-15',
      'ekadashi-pausha-putrada-2027-01-18',
    ]);
    const mokshada = days[1];
    expect(mokshada).toMatchObject({
      contentKey: 'ekadashi:mokshada', kind: 'ekadashi', tag: 'Ekadashi', title: 'Mokshada Ekadashi', date: '2026-12-20',
    });
    expect(days[3]).toMatchObject({ contentKey: 'festival:makar-sankranti', kind: 'festival', tag: 'Festival', monthLabel: null });
  });

  it('gives each city its own dates (Janmashtami 2026: 4 Sep in New Delhi, 3 Sep in New York)', () => {
    const delhi = listSacredDays('2026-09-01', 7, DELHI).find((d) => d.contentKey === 'festival:janmashtami');
    const ny = listSacredDays('2026-09-01', 7, NEW_YORK).find((d) => d.contentKey === 'festival:janmashtami');
    expect(delhi?.date).toBe('2026-09-04');
    expect(ny?.date).toBe('2026-09-03');
    expect(delhi?.id).toBe('janmashtami-2026-09-04');
    expect(ny?.id).toBe('janmashtami-2026-09-03');
  });

  it('finds Diwali 2026 on 8 November in New Delhi', () => {
    expect(listSacredDays('2026-11-08', 1, DELHI).map((d) => d.id)).toEqual(['diwali-2026-11-08']);
  });

  it('includes both ends of the range and nothing outside it', () => {
    expect(listSacredDays('2026-12-04', 1, DELHI).map((d) => d.id)).toEqual(['ekadashi-utpanna-2026-12-04']);
    expect(listSacredDays('2026-12-05', 15, DELHI)).toEqual([]);
    expect(listSacredDays('2026-12-05', 16, DELHI).map((d) => d.id)).toEqual(['ekadashi-mokshada-2026-12-20']);
    expect(listSacredDays('2026-12-01', 0, DELHI)).toEqual([]);
  });

  it('gives the same ids every time (reminders never duplicate)', () => {
    expect(listSacredDays('2026-01-01', 120, DELHI)).toEqual(listSacredDays('2026-01-01', 120, DELHI));
  });

  it('covers 2025–2030 only', () => {
    expect(listSacredDays('2031-01-01', 60, DELHI)).toEqual([]);
    expect(listSacredDays('2024-12-01', 60, DELHI).every((d) => d.date >= '2025-01-01')).toBe(true);
  });

  it('has 24 Ekadashis in 2026 at New Delhi (Drik count) plus the 11 festivals', () => {
    const year = sacredDaysOfYear(2026, DELHI);
    expect(year.filter((d) => d.kind === 'ekadashi')).toHaveLength(24);
    expect(year.filter((d) => d.kind === 'festival')).toHaveLength(11);
  });

  it('knows every observance it can produce, once each', () => {
    const keys = allSacredDayContentKeys(DELHI);
    expect(keys.size).toBe(37); // 11 festivals + 24 regular Ekadashi names + Padmini/Parama (adhik months)
    expect(keys.has('ekadashi:padmini')).toBe(true);
    expect([...keys.keys()].every((k) => /^(festival|ekadashi):[a-z0-9-]+$/.test(k))).toBe(true);
  });

  it('slugs names', () => {
    expect(slugify('Pausha Putrada Ekadashi')).toBe('pausha-putrada');
    expect(slugify('Mokshada Ekadashi')).toBe('mokshada');
  });
});
