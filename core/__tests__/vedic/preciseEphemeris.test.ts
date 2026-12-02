import { preciseMoonLongitude, preciseSunLongitude, preciseElongation } from '@core/vedic/preciseEphemeris';
import { moonTropicalLongitude } from '@core/vedic/ephemeris';

describe('precise ephemeris (festival engine only)', () => {
  it('Moon matches Meeus example 47.a (1992 Apr 12, λ = 133.162655°)', () => {
    expect(Math.abs(preciseMoonLongitude(2448724.5) - 133.162655)).toBeLessThan(0.00001);
  });

  it('Sun matches Meeus example 25.b without nutation (1992 Oct 13, 199.90164°)', () => {
    expect(Math.abs(preciseSunLongitude(2448908.5) - 199.901642)).toBeLessThan(0.0001);
  });

  it('elongation is 0–360', () => {
    const e = preciseElongation(Date.UTC(2026, 10, 9, 7, 2));
    expect(e).toBeGreaterThanOrEqual(0);
    expect(e).toBeLessThan(360);
  });

  it('leaves the old short Moon series alone', () => {
    // Value from the unchanged ~1° series; it differs from the precise one.
    expect(moonTropicalLongitude(2448724.5)).not.toBeCloseTo(preciseMoonLongitude(2448724.5), 3);
  });
});
