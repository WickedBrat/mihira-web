import { createHash } from 'crypto';
import { getTithiAt } from '@core/vedic/muhurat';

// "Stays the same" check (FEATURE_PLAN F8): the festival engine uses its own
// precise Moon; getTithiAt must keep its exact results. The hash below was
// computed from the unchanged muhurat.ts/ephemeris.ts before the engine was
// added, over every 10 minutes of 2026 (52,560 moments).
const FROZEN_SHA256 = '4d92fe5aeb2d863f67f0fcd8f65626279c9979a51e1748c00a4a4633621e8be1';

describe('getTithiAt is unchanged', () => {
  it('matches the frozen snapshot at every 10 minutes of 2026', () => {
    const h = createHash('sha256');
    let n = 0;
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2027, 0, 1); t += 600000) {
      const r = getTithiAt(new Date(t));
      h.update(`${r.index}${r.paksha}${r.name};`);
      n++;
    }
    expect(n).toBe(52560);
    expect(h.digest('hex')).toBe(FROZEN_SHA256);
  });
});
