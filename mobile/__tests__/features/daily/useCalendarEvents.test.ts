import { act, renderHook, waitFor } from '@testing-library/react-native';
import { getLocalCalendarDateKey, useCalendarEvents } from '@/features/daily/useCalendarEvents';
import { fetchEngineSacredDays } from '@/lib/sacredDaysClient';
import { refreshDaily } from '@/lib/dailyRefresh';

const mockEq = jest.fn();
jest.mock('@/lib/supabase', () => ({
  getSupabaseClient: () => ({ from: () => ({ select: () => ({ eq: (...args: unknown[]) => mockEq(...args) }) }) }),
}));
jest.mock('@/lib/sacredDaysClient', () => ({
  fetchEngineSacredDays: jest.fn(),
  fetchEngineSacredDayById: jest.fn(),
  getRememberedSacredDaysOn: jest.fn(async () => []),
  isEngineSacredDayId: () => false,
}));


describe('getLocalCalendarDateKey', () => {
  it('formats a local calendar date for Supabase queries', () => {
    expect(getLocalCalendarDateKey(new Date(2026, 4, 10, 3, 13))).toBe('2026-05-10');
  });

  it('zero-pads month and day', () => {
    expect(getLocalCalendarDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

// Pulls down and waits for every daily piece to finish (state updates apply as they happen).
async function pull() {
  let outcome: string | null = null;
  act(() => {
    void refreshDaily().then((o) => { outcome = o; });
  });
  await waitFor(() => expect(outcome).not.toBeNull());
  return outcome;
}

describe('useCalendarEvents refresh', () => {
  const day = (date: string, title: string) => ({
    id: `${title}-${date}`, title, date, tag: 'Festival', short_description: null, significance: null, mantra: null, rituals: null, image_url: null,
  });

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 8, 23, 50), doNotFake: ['nextTick', 'setImmediate'] });
    mockEq.mockReset().mockResolvedValue({ data: [], error: null });
    (fetchEngineSacredDays as jest.Mock).mockReset().mockImplementation(async (date: string) =>
      date === '2026-12-08' ? [day(date, 'Gita Jayanti')] : [day(date, 'Kalabhairav Jayanti')]);
  });
  afterEach(() => jest.useRealTimers());

  it('does nothing on a pull the same day, and loads the new day after midnight', async () => {
    const { result } = renderHook(() => useCalendarEvents());
    await waitFor(() => expect(result.current.events.map((e) => e.title)).toEqual(['Gita Jayanti']));

    expect(await pull()).toBe('fresh');
    expect(fetchEngineSacredDays).toHaveBeenCalledTimes(1);

    jest.setSystemTime(new Date(2026, 11, 9, 0, 10));
    expect(await pull()).toBe('updated');
    expect(fetchEngineSacredDays).toHaveBeenLastCalledWith('2026-12-09', 1);
    expect(result.current.events.map((e) => e.title)).toEqual(['Kalabhairav Jayanti']);
  });
});
