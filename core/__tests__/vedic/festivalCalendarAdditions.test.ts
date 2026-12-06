import { getFestivalCalendar } from '@core/vedic/festivals';

// Drik Panchang, New Delhi 2026, collected 2026-12-06 from drikpanchang.com:
//   vrats/purnimasidates.html, vrats/amavasyadates.html (New Delhi, 2026) and the Ekadashi
//   detail pages ekadashis/<name>/<name>-ekadashi-date-time.html?year=2026.
const DELHI = { latitude: 28.6139, longitude: 77.209, timeZone: 'Asia/Kolkata' };
const cal = getFestivalCalendar(2026, DELHI);
const minutesApart = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / 60000;
/** "2026-01-02 18:53" → ISO with the IST offset. */
const ist = (s: string) => `${s.replace(' ', 'T')}+05:30`;

describe('Purnima and Amavasya (New Delhi 2026 vs Drik Panchang)', () => {
  // [vrat date, sunrise date, tithi begins, tithi ends]. Drik lists "<Month> Purnima Vrat" and
  // "Darsha Amavasya" on the vrat date and "<Month> Purnima/Amavasya" on the sunrise date.
  const PURNIMA: [string, string, string, string][] = [
    ['2026-01-03', '2026-01-03', '2026-01-02 18:53', '2026-01-03 15:32'],
    ['2026-02-01', '2026-02-01', '2026-02-01 05:52', '2026-02-02 03:38'],
    ['2026-03-03', '2026-03-03', '2026-03-02 17:55', '2026-03-03 17:07'],
    ['2026-04-01', '2026-04-02', '2026-04-01 07:06', '2026-04-02 07:41'],
    ['2026-05-01', '2026-05-01', '2026-04-30 21:12', '2026-05-01 22:52'],
    ['2026-05-30', '2026-05-31', '2026-05-30 11:57', '2026-05-31 14:14'],
    ['2026-06-29', '2026-06-29', '2026-06-29 03:06', '2026-06-30 05:26'],
    ['2026-07-29', '2026-07-29', '2026-07-28 18:18', '2026-07-29 20:05'],
    ['2026-08-27', '2026-08-28', '2026-08-27 09:08', '2026-08-28 09:48'],
    ['2026-09-26', '2026-09-26', '2026-09-25 23:06', '2026-09-26 22:18'],
    ['2026-10-25', '2026-10-26', '2026-10-25 11:55', '2026-10-26 09:41'],
    ['2026-11-24', '2026-11-24', '2026-11-23 23:42', '2026-11-24 20:23'],
    ['2026-12-23', '2026-12-23', '2026-12-23 10:47', '2026-12-24 06:57'],
  ];
  const AMAVASYA: [string, string, string, string][] = [
    ['2026-01-18', '2026-01-18', '2026-01-18 00:03', '2026-01-19 01:21'],
    ['2026-02-17', '2026-02-17', '2026-02-16 17:34', '2026-02-17 17:30'],
    ['2026-03-18', '2026-03-19', '2026-03-18 08:25', '2026-03-19 06:52'],
    ['2026-04-17', '2026-04-17', '2026-04-16 20:11', '2026-04-17 17:21'],
    ['2026-05-16', '2026-05-16', '2026-05-16 05:11', '2026-05-17 01:30'],
    ['2026-06-14', '2026-06-15', '2026-06-14 12:19', '2026-06-15 08:23'],
    ['2026-07-14', '2026-07-14', '2026-07-13 18:49', '2026-07-14 15:12'],
    ['2026-08-12', '2026-08-12', '2026-08-12 01:52', '2026-08-12 23:06'],
    ['2026-09-10', '2026-09-11', '2026-09-10 10:33', '2026-09-11 08:56'],
    ['2026-10-10', '2026-10-10', '2026-10-09 21:35', '2026-10-10 21:19'],
    ['2026-11-08', '2026-11-09', '2026-11-08 11:27', '2026-11-09 12:31'],
    ['2026-12-08', '2026-12-08', '2026-12-08 04:12', '2026-12-09 06:21'],
  ];

  it.each([['purnima', PURNIMA], ['amavasya', AMAVASYA]] as const)('%s: dates and tithi times', (kind, expected) => {
    const got = cal.moonDays.filter((m) => m.kind === kind);
    expect(got.map((m) => [m.vratDate, m.date])).toEqual(expected.map(([v, d]) => [v, d]));
    got.forEach((m, i) => {
      expect(minutesApart(m.tithi.start, ist(expected[i][2]))).toBeLessThanOrEqual(3);
      expect(minutesApart(m.tithi.end, ist(expected[i][3]))).toBeLessThanOrEqual(3);
    });
  });

  it('names months the purnimanta way and labels the adhik month', () => {
    const names = cal.moonDays.map((m) => `${m.date} ${m.name}`);
    expect(names).toContain('2026-01-18 Magha Amavasya');
    expect(names).toContain('2026-05-31 Adhik Jyeshtha Purnima');
    expect(names).toContain('2026-06-15 Adhik Jyeshtha Amavasya');
    expect(names).toContain('2026-12-23 Margashirsha Purnima');
  });
});

describe('Ekadashi parana (New Delhi 2026 vs Drik Panchang, within 2 minutes)', () => {
  it.each([
    ['Shattila Ekadashi', '2026-01-15', '07:15', '09:21'],
    ['Yogini Ekadashi', '2026-07-11', '13:50', '16:36'],
    ['Kamika Ekadashi', '2026-08-10', '05:47', '08:00'],
    ['Papankusha Ekadashi', '2026-10-23', '06:27', '08:42'],
    ['Devutthana Ekadashi', '2026-11-21', '13:11', '15:18'],
    ['Utpanna Ekadashi', '2026-12-05', '06:59', '09:04'],
  ])('%s: parana on %s %s–%s', (name, date, start, end) => {
    const e = cal.ekadashis.find((x) => x.name === name)!;
    expect(e.parana.date).toBe(date);
    expect(minutesApart(e.parana.start, ist(`${date} ${start}`))).toBeLessThanOrEqual(2);
    expect(minutesApart(e.parana.end, ist(`${date} ${end}`))).toBeLessThanOrEqual(2);
  });

  it('uses Drik\'s Hari Vasara end where it prints one', () => {
    const dev = cal.ekadashis.find((x) => x.name === 'Devutthana Ekadashi')!;
    expect(minutesApart(dev.parana.hariVasaraEnd, ist('2026-11-21 12:07'))).toBeLessThanOrEqual(3);
    const yog = cal.ekadashis.find((x) => x.name === 'Yogini Ekadashi')!;
    expect(minutesApart(yog.parana.hariVasaraEnd, ist('2026-07-11 10:32'))).toBeLessThanOrEqual(3);
  });
});
