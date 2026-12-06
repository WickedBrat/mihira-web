import { createHash } from 'crypto';
import { getMuhuratWindows } from '@core/vedic/muhurat';

// "Stays the same" check (FEATURE_PLAN F8/F9): old app builds rely on getMuhuratWindows, and the
// Sacred Timing planner must not change it. The hash below was computed from the unchanged
// muhurat.ts / ephemeris.ts (commit 92fb773) before timing.ts was added: every 10 minutes of 2026
// at New Delhi, plus every day of 2026 at Mumbai, New York and London.
const FROZEN_SHA256 = '2e441b462b497f698f6143833900af433bd8fa2783bbd6f14f969da2a9c57a9f';

const CITIES: [number, number][] = [[19.076, 72.8777], [40.7128, -74.006], [51.5074, -0.1278]];

function digest(): { n: number; hex: string } {
  const h = createHash('sha256');
  let n = 0;
  const add = (t: number, lat: number, lng: number) => {
    for (const w of getMuhuratWindows(new Date(t), lat, lng, 'wedding')) {
      h.update(`${w.start}|${w.end}|${w.quality}|${w.type}|${w.isAuspicious};`);
    }
    n++;
  };
  for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2027, 0, 1); t += 600000) add(t, 28.6139, 77.209);
  for (const [lat, lng] of CITIES) {
    for (let t = Date.UTC(2026, 0, 1, 12); t < Date.UTC(2027, 0, 1); t += 86400000) add(t, lat, lng);
  }
  return { n, hex: h.digest('hex') };
}

describe('getMuhuratWindows is unchanged', () => {
  it('matches the frozen snapshot across 2026', () => {
    const { n, hex } = digest();
    expect(n).toBe(52560 + 3 * 365);
    expect(hex).toBe(FROZEN_SHA256);
  });
});
