import { describe, expect, it } from '@jest/globals';
import { getCity } from '@/lib/diwali';
import { isSankrantiUpcoming, sankrantiFor } from '@/lib/sankranti';

// Expected windows are the ones published in content/blog/makar-sankranti-2027-usa.json,
// so the homepage and the post never disagree.
function minutes(clock: string): number {
  const [, h, m, half] = clock.match(/(\d+):(\d+)\s(AM|PM)/)!;
  return (Number(h) % 12) * 60 + Number(m) + (half === 'PM' ? 720 : 0);
}

describe('sankrantiFor', () => {
  it.each([
    ['san-jose-ca', '7:45 AM', '5:13 PM'],
    ['seattle-wa', '7:53 AM', '4:44 PM'], // sunrise is after the Sankranti moment
    ['dallas-tx', '9:45 AM', '5:43 PM'],
    ['chicago-il', '9:45 AM', '4:43 PM'],
    ['new-york-ny', '10:45 AM', '4:54 PM'],
  ])('%s', (slug, start, end) => {
    const city = getCity(slug)!;
    const t = sankrantiFor(city.lat, city.lng);
    // The post used a different sunrise/sunset formula, so allow 2 minutes.
    expect(Math.abs(minutes(t.start) - minutes(start))).toBeLessThanOrEqual(2);
    expect(Math.abs(minutes(t.end) - minutes(end))).toBeLessThanOrEqual(2);
  });
});

describe('isSankrantiUpcoming', () => {
  it('stays on through January 14 everywhere in the US, then turns off', () => {
    expect(isSankrantiUpcoming(new Date('2027-01-15T07:59:00Z'))).toBe(true);
    expect(isSankrantiUpcoming(new Date('2027-01-15T08:00:00Z'))).toBe(false);
  });
});
