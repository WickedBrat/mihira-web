import { getFestivalCalendar, type FestivalCalendar, type FestivalId, type FestivalResult } from '@core/vedic/festivals';
import { timeZoneForCoordinates } from '@core/vedic/timeZone';

// Expected values: core/__tests__/vedic/fixtures/drik-reference-values.md (Drik Panchang),
// plus the full 2027 New Delhi Ekadashi list from drikpanchang.com/vrats/ekadashidates.html?year=2027
// (fetched 2026-11-30). Drik prints times to the minute; we allow 3 minutes.
const TOL_MIN = 3;

const DELHI = { latitude: 28.6139, longitude: 77.209 };
const NEW_YORK = { latitude: 40.7128, longitude: -74.006 };

function place(p: { latitude: number; longitude: number }) {
  return { ...p, timeZone: timeZoneForCoordinates(p.latitude, p.longitude) };
}

const cache = new Map<string, FestivalCalendar>();
function cal(year: number, p: { latitude: number; longitude: number }, convention: 'amanta' | 'purnimanta' = 'purnimanta') {
  const key = `${year}:${p.latitude}:${p.longitude}:${convention}`;
  if (!cache.has(key)) cache.set(key, getFestivalCalendar(year, place(p), { convention }));
  return cache.get(key)!;
}

function fest(c: FestivalCalendar, id: FestivalId): FestivalResult {
  const all = c.festivals.filter((f) => f.id === id);
  expect(all).toHaveLength(1);
  return all[0];
}

/** Our local ISO (YYYY-MM-DDTHH:MM±hh:mm) vs an expected local "YYYY-MM-DD HH:MM" in the same offset. */
function expectNear(actual: string | undefined, expectedLocal: string) {
  expect(actual).toBeDefined();
  const offset = actual!.slice(16);
  const a = Date.parse(actual!);
  const e = Date.parse(`${expectedLocal.replace(' ', 'T')}${offset}`);
  const diffMin = Math.abs(a - e) / 60000;
  if (diffMin > TOL_MIN) throw new Error(`expected ${expectedLocal}, got ${actual} (${diffMin.toFixed(1)} min off)`);
}

describe('time zone from coordinates (offline)', () => {
  it('finds the IANA zone', () => {
    expect(timeZoneForCoordinates(DELHI.latitude, DELHI.longitude)).toBe('Asia/Kolkata');
    expect(timeZoneForCoordinates(NEW_YORK.latitude, NEW_YORK.longitude)).toBe('America/New_York');
    expect(timeZoneForCoordinates(-33.87, 151.21)).toBe('Australia/Sydney');
  });
});

describe('New Delhi 2026 against Drik Panchang', () => {
  const c = () => cal(2026, DELHI);

  it('Makar Sankranti: 14 Jan, Punya Kala 15:13–17:45', () => {
    const f = fest(c(), 'makar-sankranti');
    expect(f.date).toBe('2026-01-14');
    expectNear(f.sankranti, '2026-01-14 15:13');
    expectNear(f.window?.start, '2026-01-14 15:13');
    expectNear(f.window?.end, '2026-01-14 17:45');
  });

  it('Maha Shivaratri: 15 Feb, Nishita 00:09–01:01', () => {
    const f = fest(c(), 'maha-shivaratri');
    expect(f.date).toBe('2026-02-15');
    expect(f.window?.kind).toBe('nishita');
    expectNear(f.window?.start, '2026-02-16 00:09');
    expectNear(f.window?.end, '2026-02-16 01:01');
    expectNear(f.tithi?.start, '2026-02-15 17:04');
    expectNear(f.tithi?.end, '2026-02-16 17:34');
  });

  it('Holika Dahan 3 Mar (18:22–20:50) and Holi 4 Mar', () => {
    const f = fest(c(), 'holika-dahan');
    expect(f.date).toBe('2026-03-03');
    expectNear(f.window?.start, '2026-03-03 18:22');
    expectNear(f.window?.end, '2026-03-03 20:50');
    expectNear(f.tithi?.start, '2026-03-02 17:55');
    expectNear(f.tithi?.end, '2026-03-03 17:07');
    expect(fest(c(), 'holi').date).toBe('2026-03-04');
  });

  it('Chaitra Navratri: skipped Pratipada still gives exactly one date, 19 Mar', () => {
    const f = fest(c(), 'chaitra-navratri');
    expect(f.date).toBe('2026-03-19');
    expect(f.rule).toMatch(/no sunrise/);
    expectNear(f.tithi?.start, '2026-03-19 06:52');
    expectNear(f.tithi?.end, '2026-03-20 04:52');
  });

  it('Ram Navami (Smarta): 26 Mar, Madhyahna 11:13–13:41', () => {
    const f = fest(c(), 'ram-navami');
    expect(f.date).toBe('2026-03-26');
    expectNear(f.window?.start, '2026-03-26 11:13');
    expectNear(f.window?.end, '2026-03-26 13:41');
    expectNear(f.tithi?.start, '2026-03-26 11:48');
    expectNear(f.tithi?.end, '2026-03-27 10:06');
  });

  it('Janmashtami (Smarta): 4 Sep, Nishita 23:57–00:43', () => {
    const f = fest(c(), 'janmashtami');
    expect(f.date).toBe('2026-09-04');
    expectNear(f.window?.start, '2026-09-04 23:57');
    expectNear(f.window?.end, '2026-09-05 00:43');
    expectNear(f.tithi?.start, '2026-09-04 02:25');
    expectNear(f.tithi?.end, '2026-09-05 00:13');
  });

  it('Ganesh Chaturthi: 14 Sep, Madhyahna 11:02–13:31', () => {
    const f = fest(c(), 'ganesh-chaturthi');
    expect(f.date).toBe('2026-09-14');
    expectNear(f.window?.start, '2026-09-14 11:02');
    expectNear(f.window?.end, '2026-09-14 13:31');
    expectNear(f.tithi?.start, '2026-09-14 07:06');
    expectNear(f.tithi?.end, '2026-09-15 07:44');
  });

  it('Shardiya Navratri: 11 Oct, Ghatasthapana 06:19–10:12', () => {
    const f = fest(c(), 'shardiya-navratri');
    expect(f.date).toBe('2026-10-11');
    expectNear(f.window?.start, '2026-10-11 06:19');
    expectNear(f.window?.end, '2026-10-11 10:12');
    expectNear(f.tithi?.start, '2026-10-10 21:19');
    expectNear(f.tithi?.end, '2026-10-11 21:30');
  });

  it('Diwali Lakshmi Puja: 8 Nov, 17:54–19:50, Amavasya from 11:27', () => {
    const f = fest(c(), 'diwali');
    expect(f.date).toBe('2026-11-08');
    expect(f.window?.kind).toBe('lakshmi-puja');
    expectNear(f.window?.start, '2026-11-08 17:54');
    expectNear(f.window?.end, '2026-11-08 19:50');
    expectNear(f.tithi?.start, '2026-11-08 11:27');
  });

  it('Hanuman Jayanti falls on Chaitra Purnima at sunrise', () => {
    const f = fest(c(), 'hanuman-jayanti');
    expect(f.tithi?.name).toBe('Purnima');
    expect(f.month?.name).toBe('Chaitra');
  });

  it('every festival is listed exactly once with a date in the year', () => {
    const ids = c().festivals.map((f) => f.id).sort();
    expect(ids).toEqual([
      'chaitra-navratri', 'diwali', 'ganesh-chaturthi', 'hanuman-jayanti', 'holi', 'holika-dahan',
      'janmashtami', 'maha-shivaratri', 'makar-sankranti', 'ram-navami', 'shardiya-navratri',
    ]);
    for (const f of c().festivals) expect(f.date.startsWith('2026-')).toBe(true);
  });

  it('Ekadashis: 24 in 2026, incl. Yogini/Devutthana (no sunrise) and the two adhik ones', () => {
    const e = c().ekadashis;
    expect(e).toHaveLength(24);
    const byName = (n: string) => e.filter((x) => x.name === n);
    const yogini = byName('Yogini Ekadashi')[0];
    expect(yogini.date).toBe('2026-07-10');
    expect(yogini.touchesNoSunrise).toBe(true);
    expectNear(yogini.tithi.start, '2026-07-10 08:16');
    expectNear(yogini.tithi.end, '2026-07-11 05:22');
    const dev = byName('Devutthana Ekadashi')[0];
    expect(dev.date).toBe('2026-11-20');
    expectNear(dev.tithi.start, '2026-11-20 07:15');
    expectNear(dev.tithi.end, '2026-11-21 06:31');
    const padmini = byName('Padmini Ekadashi');
    const parama = byName('Parama Ekadashi');
    expect(padmini.map((x) => x.date)).toEqual(['2026-05-27']);
    expect(parama.map((x) => x.date)).toEqual(['2026-06-11']);
    expect(padmini[0].month.adhik).toBe(true);
    expect(padmini[0].month.label).toBe('Adhik Jyeshtha Shukla Ekadashi');
  });

  it('adhik Jyeshtha 17 May – 15 Jun is labelled; festivals use regular months', () => {
    const adhik = c().pakshas.filter((p) => p.adhik);
    expect(adhik.map((p) => `${p.label}`)).toEqual(['Adhik Jyeshtha Shukla', 'Adhik Jyeshtha Krishna']);
    expect(adhik[0].start.slice(0, 10)).toBe('2026-05-17');
    expect(adhik[1].end.slice(0, 10)).toBe('2026-06-15');
    expect(c().festivals.every((f) => !f.month?.adhik)).toBe(true);
  });

  it('month naming follows the chosen convention (purnimanta default)', () => {
    expect(fest(c(), 'janmashtami').month?.label).toBe('Bhadrapada Krishna Ashtami');
    expect(fest(c(), 'diwali').month?.name).toBe('Kartika');
    const am = cal(2026, DELHI, 'amanta');
    expect(fest(am, 'janmashtami').month?.label).toBe('Shravana Krishna Ashtami');
    expect(fest(am, 'diwali').month?.name).toBe('Ashwin');
    expect(fest(am, 'janmashtami').date).toBe('2026-09-04'); // dates do not depend on naming
    expect(c().convention).toBe('purnimanta');
  });
});

describe('New York 2026: a different city gives a different date', () => {
  it('Janmashtami (Smarta) 3 Sep, Nishita 00:33–01:18 EDT', () => {
    const c = cal(2026, NEW_YORK);
    expect(c.timeZone).toBe('America/New_York');
    const f = fest(c, 'janmashtami');
    expect(f.date).toBe('2026-09-03');
    expectNear(f.window?.start, '2026-09-04 00:33');
    expectNear(f.window?.end, '2026-09-04 01:18');
    expectNear(f.tithi?.start, '2026-09-03 16:55');
    expectNear(f.tithi?.end, '2026-09-04 14:43');
    expect(f.tithi?.start.endsWith('-04:00')).toBe(true);
  });
});

describe('New Delhi 2027 against Drik Panchang', () => {
  const c = () => cal(2027, DELHI);

  it('Makar Sankranti after sunset is observed next day: 15 Jan, 07:15–17:46', () => {
    const f = fest(c(), 'makar-sankranti');
    expect(f.date).toBe('2027-01-15');
    expectNear(f.sankranti, '2027-01-14 21:14');
    expectNear(f.window?.start, '2027-01-15 07:15');
    expectNear(f.window?.end, '2027-01-15 17:46');
  });

  it('Maha Shivaratri 6 Mar, Nishita 00:07–00:57', () => {
    const f = fest(c(), 'maha-shivaratri');
    expect(f.date).toBe('2027-03-06');
    expectNear(f.window?.start, '2027-03-07 00:07');
    expectNear(f.window?.end, '2027-03-07 00:57');
  });

  it('Holika Dahan 21 Mar (18:33–20:55), Holi 22 Mar', () => {
    const f = fest(c(), 'holika-dahan');
    expect(f.date).toBe('2027-03-21');
    expectNear(f.window?.start, '2027-03-21 18:33');
    expectNear(f.window?.end, '2027-03-21 20:55');
    expectNear(f.tithi?.start, '2027-03-21 18:21');
    expectNear(f.tithi?.end, '2027-03-22 16:13');
    expect(fest(c(), 'holi').date).toBe('2027-03-22');
  });

  it('Chaitra Navratri 7 Apr, Ghatasthapana 06:05–07:26 (Vaidhriti avoided)', () => {
    const f = fest(c(), 'chaitra-navratri');
    expect(f.date).toBe('2027-04-07');
    expectNear(f.window?.start, '2027-04-07 06:05');
    expectNear(f.window?.end, '2027-04-07 07:26');
    expectNear(f.tithi?.start, '2027-04-07 05:20');
    expectNear(f.tithi?.end, '2027-04-08 04:28');
  });

  it('Ram Navami 15 Apr (Navami starts after midday on the 14th)', () => {
    const f = fest(c(), 'ram-navami');
    expect(f.date).toBe('2027-04-15');
    expectNear(f.window?.start, '2027-04-15 11:04');
    expectNear(f.window?.end, '2027-04-15 13:38');
    expectNear(f.tithi?.start, '2027-04-14 15:23');
    expectNear(f.tithi?.end, '2027-04-15 13:20');
  });

  it('Janmashtami 25 Aug, Nishita 00:01–00:45', () => {
    const f = fest(c(), 'janmashtami');
    expect(f.date).toBe('2027-08-25');
    expectNear(f.window?.start, '2027-08-26 00:01');
    expectNear(f.window?.end, '2027-08-26 00:45');
    expectNear(f.tithi?.start, '2027-08-24 20:24');
    expectNear(f.tithi?.end, '2027-08-25 19:19');
  });

  it('Ganesh Chaturthi 4 Sep, 11:04–12:25', () => {
    const f = fest(c(), 'ganesh-chaturthi');
    expect(f.date).toBe('2027-09-04');
    expectNear(f.window?.start, '2027-09-04 11:04');
    expectNear(f.window?.end, '2027-09-04 12:25');
    expectNear(f.tithi?.start, '2027-09-03 14:18');
  });

  it('Shardiya Navratri: skipped Pratipada gives one date, 30 Sep, 08:05–10:12', () => {
    const f = fest(c(), 'shardiya-navratri');
    expect(f.date).toBe('2027-09-30');
    expect(f.rule).toMatch(/no sunrise/);
    expectNear(f.window?.start, '2027-09-30 08:05');
    expectNear(f.window?.end, '2027-09-30 10:12');
    expectNear(f.tithi?.start, '2027-09-30 08:05');
    expectNear(f.tithi?.end, '2027-10-01 05:34');
  });

  it('Diwali 29 Oct, Lakshmi Puja 18:34–19:05', () => {
    const f = fest(c(), 'diwali');
    expect(f.date).toBe('2027-10-29');
    expectNear(f.window?.start, '2027-10-29 18:34');
    expectNear(f.window?.end, '2027-10-29 19:05');
  });

  it('no adhik month in 2027', () => {
    expect(c().pakshas.some((p) => p.adhik)).toBe(false);
  });

  it('Ekadashis: all 25 Smarta dates match Drik (Saphala twice)', () => {
    expect(c().ekadashis.map((e) => `${e.date} ${e.name}`)).toEqual([
      '2027-01-03 Saphala Ekadashi', '2027-01-18 Pausha Putrada Ekadashi', '2027-02-02 Shattila Ekadashi',
      '2027-02-17 Jaya Ekadashi', '2027-03-04 Vijaya Ekadashi', '2027-03-18 Amalaki Ekadashi',
      '2027-04-02 Papmochani Ekadashi', '2027-04-17 Kamada Ekadashi', '2027-05-02 Varuthini Ekadashi',
      '2027-05-16 Mohini Ekadashi', '2027-06-01 Apara Ekadashi', '2027-06-14 Nirjala Ekadashi',
      '2027-06-30 Yogini Ekadashi', '2027-07-14 Devshayani Ekadashi', '2027-07-29 Kamika Ekadashi',
      '2027-08-12 Shravana Putrada Ekadashi', '2027-08-28 Aja Ekadashi', '2027-09-11 Parsva Ekadashi',
      '2027-09-26 Indira Ekadashi', '2027-10-11 Papankusha Ekadashi', '2027-10-25 Rama Ekadashi',
      '2027-11-10 Devutthana Ekadashi', '2027-11-24 Utpanna Ekadashi', '2027-12-09 Mokshada Ekadashi',
      '2027-12-23 Saphala Ekadashi',
    ]);
    const get = (n: string) => c().ekadashis.find((e) => e.name === n)!;
    expectNear(get('Kamika Ekadashi').tithi.start, '2027-07-29 07:33');
    expectNear(get('Kamika Ekadashi').tithi.end, '2027-07-30 05:12');
    expectNear(get('Pausha Putrada Ekadashi').tithi.start, '2027-01-18 10:26');
    expectNear(get('Pausha Putrada Ekadashi').tithi.end, '2027-01-19 07:49');
    expectNear(get('Rama Ekadashi').tithi.start, '2027-10-25 05:40');
    expectNear(get('Rama Ekadashi').tithi.end, '2027-10-26 03:22');
  });
});

describe('New York 2027', () => {
  const c = () => cal(2027, NEW_YORK);
  it('Janmashtami 25 Aug (same as New Delhi), Nishita 00:37–01:20', () => {
    const f = fest(c(), 'janmashtami');
    expect(f.date).toBe('2027-08-25');
    expectNear(f.window?.start, '2027-08-26 00:37');
    expectNear(f.window?.end, '2027-08-26 01:20');
    expectNear(f.tithi?.start, '2027-08-24 10:54');
    expectNear(f.tithi?.end, '2027-08-25 09:49');
  });
  it('Maha Shivaratri 6 Mar, Nishita 23:42–00:32', () => {
    const f = fest(c(), 'maha-shivaratri');
    expect(f.date).toBe('2027-03-06');
    expectNear(f.window?.start, '2027-03-06 23:42');
    expectNear(f.window?.end, '2027-03-07 00:32');
  });
});

describe('Diwali and Ganesh Chaturthi in other years (New Delhi)', () => {
  it.each([
    [2025, '2025-10-20', '2025-08-27'],
    [2027, '2027-10-29', '2027-09-04'],
  ])('%i', (year, diwali, ganesh) => {
    const c = cal(year, DELHI);
    expect(fest(c, 'diwali').date).toBe(diwali);
    expect(fest(c, 'ganesh-chaturthi').date).toBe(ganesh);
  });
});

describe('any year 2025–2030, any city', () => {
  it.each([2025, 2028, 2029, 2030])('%i gives every festival once and 24–26 Ekadashis', (year) => {
    for (const p of [DELHI, NEW_YORK, { latitude: -33.87, longitude: 151.21 }]) {
      const c = cal(year, p);
      expect(new Set(c.festivals.map((f) => f.id)).size).toBe(11);
      expect(c.festivals).toHaveLength(11);
      expect(c.ekadashis.length).toBeGreaterThanOrEqual(24);
      expect(c.ekadashis.length).toBeLessThanOrEqual(26);
      for (const f of c.festivals) {
        expect(f.date.startsWith(`${year}-`)).toBe(true);
        if (f.tithi) expect(Date.parse(f.tithi.end)).toBeGreaterThan(Date.parse(f.tithi.start));
      }
    }
  });
});
