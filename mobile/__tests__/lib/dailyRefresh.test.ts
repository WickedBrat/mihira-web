import { combineOutcomes } from '@/lib/dailyRefresh';

describe('combineOutcomes', () => {
  it('is fresh only when every piece was', () => {
    expect(combineOutcomes(['fresh', 'fresh', 'fresh'])).toBe('fresh');
    expect(combineOutcomes([])).toBe('fresh');
  });
  it('says updated when anything loaded, and failed when anything failed', () => {
    expect(combineOutcomes(['fresh', 'updated', 'fresh'])).toBe('updated');
    expect(combineOutcomes(['updated', 'failed', 'fresh'])).toBe('failed');
  });
});
