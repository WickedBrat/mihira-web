import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  REFLECTION_DONE_KEY,
  getReflectionDone,
  isReflectionDoneOn,
  markReflectionDone,
  toLocalDateKey,
} from '@/lib/reflectionDone';

const originalTz = process.env.TZ;

describe('reflection done (phone only)', () => {
  beforeAll(() => {
    process.env.TZ = 'Asia/Kolkata';
  });

  afterAll(() => {
    process.env.TZ = originalTz;
  });

  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('is not done for a day nothing was marked (opening the screen records nothing)', async () => {
    await expect(isReflectionDoneOn(new Date('2026-12-01T06:00:00+05:30'))).resolves.toBe(false);
    await expect(AsyncStorage.getItem(REFLECTION_DONE_KEY)).resolves.toBeNull();
  });

  it('marking done records the local date', async () => {
    await markReflectionDone(42, new Date('2026-12-01T08:00:00+05:30'));

    await expect(isReflectionDoneOn(new Date('2026-12-01T22:00:00+05:30'))).resolves.toBe(true);
    await expect(isReflectionDoneOn(new Date('2026-12-02T08:00:00+05:30'))).resolves.toBe(false);
    await expect(getReflectionDone('2026-12-01')).resolves.toMatchObject({ quoteId: 42 });
  });

  it('uses the local calendar day: 2026-12-01T19:00Z counts for 2 December in Kolkata', async () => {
    const moment = new Date('2026-12-01T19:00:00Z');
    expect(toLocalDateKey(moment)).toBe('2026-12-02');

    await markReflectionDone(7, moment);

    await expect(getReflectionDone('2026-12-02')).resolves.toMatchObject({ quoteId: 7 });
    await expect(getReflectionDone('2026-12-01')).resolves.toBeNull();
  });

  it('a date counts once: marking again the same day keeps the first entry', async () => {
    await markReflectionDone(1, new Date('2026-12-01T08:00:00+05:30'));
    await markReflectionDone(2, new Date('2026-12-01T20:00:00+05:30'));

    const log = JSON.parse((await AsyncStorage.getItem(REFLECTION_DONE_KEY)) ?? '{}');
    expect(Object.keys(log)).toEqual(['2026-12-01']);
    expect(log['2026-12-01'].quoteId).toBe(1);
  });
});
