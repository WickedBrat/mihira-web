import { computeStreak, computeStreaks, reachedUnlock } from '@/lib/streaks';

// Local noon on a date, so the phone's time zone doesn't matter.
const at = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};
const run = (from: number, to: number, part = 'alignment', month = '2026-12') => Object.fromEntries(
  Array.from({ length: to - from + 1 }, (_, i) => [`${month}-${String(from + i).padStart(2, '0')}`, [part]])
);

describe('computeStreak', () => {
  it('counts days in a row, and today counts once done', () => {
    const s = computeStreak('alignment', run(1, 5), at('2026-12-05'));
    expect(s).toEqual({ id: 'alignment', count: 5, best: 5, doneToday: true, freeMissUsedOn: null });
  });

  it("doesn't break before today ends", () => {
    const s = computeStreak('alignment', run(1, 4), at('2026-12-05'));
    expect(s.count).toBe(4);
    expect(s.doneToday).toBe(false);
  });

  it('forgives one missed day a week: the streak holds without growing', () => {
    const days = { ...run(1, 3), ...run(5, 7) };
    const s = computeStreak('alignment', days, at('2026-12-07'));
    expect(s.count).toBe(6);
    expect(s.freeMissUsedOn).toBe('2026-12-04');
  });

  it('resets on a second miss within 7 days of the forgiven one', () => {
    const days = { ...run(1, 3), ...run(5, 6), ...run(8, 9) };
    const s = computeStreak('alignment', days, at('2026-12-09'));
    expect(s.count).toBe(2);
    expect(s.best).toBe(5);
    expect(s.freeMissUsedOn).toBeNull();
  });

  it('forgives again once 7 days have passed since the last forgiven miss', () => {
    // Misses on 4 Dec and 11 Dec: a week apart, both forgiven.
    const days = { ...run(1, 3), ...run(5, 10), ...run(12, 13) };
    const s = computeStreak('alignment', days, at('2026-12-13'));
    expect(s.count).toBe(11);
    expect(s.freeMissUsedOn).toBe('2026-12-11');
  });

  it('two missed days in a row reset it', () => {
    const days = { ...run(1, 4), ...run(7, 8) };
    expect(computeStreak('alignment', days, at('2026-12-08')).count).toBe(2);
  });

  it('runs across months', () => {
    const days = { ...run(28, 30, 'alignment', '2026-11'), ...run(1, 2) };
    expect(computeStreak('alignment', days, at('2026-12-02')).count).toBe(5);
  });

  it('is zero with nothing recorded, and ignores other parts', () => {
    expect(computeStreak('guidance', run(1, 5), at('2026-12-05')).count).toBe(0);
  });
});

describe('computeStreaks', () => {
  it('keeps a separate streak per part', () => {
    const days = { '2026-12-04': ['alignment', 'saarthi'], '2026-12-05': ['alignment', 'study'] };
    const s = computeStreaks(days, at('2026-12-05'));
    expect(s.alignment.count).toBe(2);
    expect(s.guidance.count).toBe(1);
    expect(s.gurukul.count).toBe(1);
  });

  it('a 7-day best in any streak opens the extras, and stays after a reset', () => {
    expect(reachedUnlock(computeStreaks(run(1, 6, 'study'), at('2026-12-06')))).toBe(false);
    expect(reachedUnlock(computeStreaks(run(1, 7, 'study'), at('2026-12-07')))).toBe(true);
    expect(reachedUnlock(computeStreaks(run(1, 7, 'study'), at('2026-12-20')))).toBe(true);
  });
});
