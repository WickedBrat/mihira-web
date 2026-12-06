import {
  chaughadiyaSequence, dayPeriods, horaSequence, CHALDEAN_ORDER, WEEKDAY_LORD, type DayPeriod,
} from '@core/vedic/timing';
import { addDays, utcOffsetMinutes } from '@core/vedic/localTime';
import { CHOGHADIYA_FULL, CITIES, DRIK_DAYS } from './fixtures/drik-day-timings-2026';

const MIN = 60000;
const TOLERANCE_MIN = 2;

/** "05:37 PM" (or "05:37 AM+1") on `date` in `timeZone` → epoch ms. */
function wall(date: string, text: string, timeZone: string): number {
  const m = /^(\d{2}):(\d{2}) (AM|PM)(\+1)?$/.exec(text.trim());
  if (!m) throw new Error(`bad time ${text}`);
  let h = Number(m[1]) % 12;
  if (m[3] === 'PM') h += 12;
  const d = m[4] ? addDays(date, 1) : date;
  const [y, mo, da] = d.split('-').map(Number);
  const asUtc = Date.UTC(y, mo - 1, da, h, Number(m[2]));
  let t = asUtc - utcOffsetMinutes(asUtc, timeZone) * MIN;
  t = asUtc - utcOffsetMinutes(t, timeZone) * MIN;
  return t;
}

function range(date: string, text: string, tz: string): [number, number] {
  const [a, b] = text.split('-');
  return [wall(date, a, tz), wall(date, b, tz)];
}

const ms = (iso: string) => Date.parse(iso);
const offMin = (a: number, b: number) => Math.abs(a - b) / MIN;

function expectSpan(p: DayPeriod | undefined, [s, e]: [number, number], label: string) {
  if (!p) throw new Error(`${label}: period missing`);
  const ds = offMin(ms(p.start), s);
  const de = offMin(ms(p.end), e);
  if (ds > TOLERANCE_MIN || de > TOLERANCE_MIN) {
    throw new Error(`${label}: got ${p.start}–${p.end}, Drik ${new Date(s).toISOString()}–${new Date(e).toISOString()} (off ${ds.toFixed(1)} / ${de.toFixed(1)} min)`);
  }
}

describe('dayPeriods against Drik Panchang (within 2 minutes)', () => {
  it.each(DRIK_DAYS.map((d) => [`${d.city} ${d.date}`, d] as const))('%s', (_label, d) => {
    const place = CITIES[d.city];
    const tz = place.timeZone;
    const t = dayPeriods(d.date, place);
    const find = (kind: DayPeriod['kind']) => t.periods.filter((p) => p.kind === kind);

    expect(offMin(ms(t.sunrise), wall(d.date, d.sunrise, tz))).toBeLessThanOrEqual(TOLERANCE_MIN);
    expect(offMin(ms(t.sunset), wall(d.date, d.sunset, tz))).toBeLessThanOrEqual(TOLERANCE_MIN);
    expectSpan(find('rahu-kaal')[0], range(d.date, d.rahu, tz), 'Rahu Kaal');
    expectSpan(find('yamaganda')[0], range(d.date, d.yama, tz), 'Yamaganda');
    expectSpan(find('gulika')[0], range(d.date, d.gulika, tz), 'Gulika');
    expectSpan(find('brahma-muhurta')[0], range(d.date, d.brahma, tz), 'Brahma muhurta');

    const abhijit = find('abhijit')[0];
    if (d.abhijit) {
      expectSpan(abhijit, range(d.date, d.abhijit, tz), 'Abhijit');
      expect(abhijit.weak).toBeUndefined();
      expect(abhijit.quality).toBe('good');
    } else {
      // Drik prints "None" on Wednesday; we keep it, flagged weak.
      expect(t.weekday).toBe(3);
      expect(abhijit.weak).toBe(true);
      expect(abhijit.quality).toBe('neutral');
    }

    const durs = find('durmuhurta');
    for (const r of [...d.dur, ...(d.durUnlabelled ?? [])]) {
      const want = range(d.date, r, tz);
      const hit = durs.find((p) => offMin(ms(p.start), want[0]) <= TOLERANCE_MIN && offMin(ms(p.end), want[1]) <= TOLERANCE_MIN);
      if (!hit) throw new Error(`Durmuhurta ${r} not found in ${durs.map((p) => `${p.start}–${p.end}`).join(', ')}`);
    }

    if (d.chog) {
      const day = find('chaughadiya').filter((p) => !p.night);
      const night = find('chaughadiya').filter((p) => p.night);
      expect(day).toHaveLength(8);
      expect(night).toHaveLength(8);
      const picks = [day[0], day[7], night[0], night[7]];
      d.chog.forEach(([name, r], i) => {
        expect(picks[i].name).toBe(name);
        expectSpan(picks[i], range(d.date, r, tz), `Chaughadiya ${i}`);
      });
    }
  });

  it('matches Drik\'s full Choghadiya sequence (New York, Thursday 15 Jan 2026)', () => {
    const t = dayPeriods(CHOGHADIYA_FULL.date, CITIES[CHOGHADIYA_FULL.city]);
    const c = t.periods.filter((p) => p.kind === 'chaughadiya');
    expect(c.filter((p) => !p.night).map((p) => p.name)).toEqual(CHOGHADIYA_FULL.day);
    expect(c.filter((p) => p.night).map((p) => p.name)).toEqual(CHOGHADIYA_FULL.night);
  });
});

describe('Hora', () => {
  it.each([0, 1, 2, 3, 4, 5, 6])('weekday %i starts with its lord and follows the Chaldean order', (w) => {
    const seq = horaSequence(w);
    expect(seq).toHaveLength(24);
    expect(seq[0]).toBe(WEEKDAY_LORD[w]);
    for (let i = 1; i < 24; i++) {
      expect(CHALDEAN_ORDER.indexOf(seq[i])).toBe((CHALDEAN_ORDER.indexOf(seq[i - 1]) + 1) % 7);
    }
    // The 25th hora (next sunrise) is the next weekday's lord: the classic check on the order.
    expect(CHALDEAN_ORDER[(CHALDEAN_ORDER.indexOf(seq[0]) + 24) % 7]).toBe(WEEKDAY_LORD[(w + 1) % 7]);
  });

  it('gives 12 day horas from sunrise to sunset and 12 night horas to the next sunrise', () => {
    // 2026-12-06 is a Sunday.
    const t = dayPeriods('2026-12-06', CITIES['New Delhi']);
    const h = t.periods.filter((p) => p.kind === 'hora');
    expect(h).toHaveLength(24);
    expect(h[0].name).toBe('Hora of Sun');
    expect(h[0].start).toBe(t.sunrise);
    expect(h[11].end).toBe(t.sunset);
    expect(h[12].start).toBe(t.sunset);
    expect(h[23].end).toBe(t.nextSunrise);
  });
});

describe('dayPeriods structure', () => {
  const t = dayPeriods('2026-12-06', CITIES['New Delhi']);

  it('gives every period a quality, a reason and a source, in time order', () => {
    for (const p of t.periods) {
      expect(['good', 'avoid', 'neutral']).toContain(p.quality);
      expect(p.reason.length).toBeGreaterThan(10);
      expect(p.source.length).toBeGreaterThan(10);
      expect(ms(p.end)).toBeGreaterThanOrEqual(ms(p.start));
    }
    const starts = t.periods.map((p) => ms(p.start));
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
  });

  it('lists the tithi, nakshatra and yoga changes inside the day as instants', () => {
    const changes = t.periods.filter((p) => p.kind.endsWith('-change'));
    expect(changes.length).toBeGreaterThan(0);
    for (const c of changes) {
      expect(c.start).toBe(c.end);
      expect(ms(c.start)).toBeGreaterThan(ms(t.sunrise));
      expect(ms(c.start)).toBeLessThanOrEqual(ms(t.nextSunrise));
    }
  });

  it('chaughadiya night order steps five places', () => {
    expect(chaughadiyaSequence(4, true)).toEqual(CHOGHADIYA_FULL.night);
    expect(chaughadiyaSequence(4, false)).toEqual(CHOGHADIYA_FULL.day);
  });

  it('finds Bhadra spans that touch the day', () => {
    // Scan a month: every Bhadra span returned is about half a tithi long and marked avoid.
    let found = 0;
    for (let i = 0; i < 30; i++) {
      const day = dayPeriods(addDays('2026-12-01', i), CITIES['New Delhi']);
      for (const b of day.periods.filter((p) => p.kind === 'bhadra')) {
        found++;
        const len = (ms(b.end) - ms(b.start)) / 3600000;
        expect(len).toBeGreaterThan(8);
        expect(len).toBeLessThan(15);
        expect(b.quality).toBe('avoid');
      }
    }
    expect(found).toBeGreaterThanOrEqual(7);
  });
});

describe('eclipses in the day view (Drik Panchang eclipse pages)', () => {
  const kinds = (t: ReturnType<typeof dayPeriods>) => t.periods.filter((p) => p.kind === 'eclipse' || p.kind === 'sutak');

  it('New Delhi, 3 Mar 2026: sutak 09:39–18:46 and the eclipse from moonrise 18:26', () => {
    const t = dayPeriods('2026-03-03', CITIES['New Delhi']);
    const sutak = t.periods.find((p) => p.kind === 'sutak');
    const ecl = t.periods.find((p) => p.kind === 'eclipse');
    expectSpan(sutak, [ms('2026-03-03T09:39+05:30'), ms('2026-03-03T18:46+05:30')], 'Sutak');
    expectSpan(ecl, [ms('2026-03-03T18:26+05:30'), ms('2026-03-03T18:46+05:30')], 'Eclipse');
    expect(sutak?.quality).toBe('avoid');
    expect(sutak?.reason).toContain('15:28');
    expect(ecl?.name).toBe('Chandra Grahan (partial)');
    expect(ecl?.reason).toContain('rises already eclipsed');
  });

  it('New York: the 3 Mar 2026 eclipse belongs to the Hindu day of 2 Mar (it sets before sunrise)', () => {
    const t = dayPeriods('2026-03-02', CITIES['New York']);
    expectSpan(t.periods.find((p) => p.kind === 'sutak'), [ms('2026-03-02T17:49-05:00'), ms('2026-03-03T06:24-05:00')], 'Sutak');
    expectSpan(t.periods.find((p) => p.kind === 'eclipse'), [ms('2026-03-03T04:51-05:00'), ms('2026-03-03T06:24-05:00')], 'Eclipse');
    expect(kinds(dayPeriods('2026-03-03', CITIES['New York']))).toHaveLength(0);
  });

  it('adds nothing for an eclipse not visible at the place', () => {
    expect(kinds(dayPeriods('2026-08-28', CITIES['New Delhi']))).toHaveLength(0);
    expect(kinds(dayPeriods('2026-08-12', CITIES['New Delhi']))).toHaveLength(0);
  });
});
