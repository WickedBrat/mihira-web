import { act, renderHook, waitFor } from '@testing-library/react-native';
import { apiFetch } from '@/lib/apiFetch';
import { useProfile } from '@/features/profile/useProfile';
import {
  getCachedDailyAlignment,
  getLastDailyAlignment,
  saveCachedDailyAlignment,
} from '@/lib/dailyAlignmentStorage';
import { useDailyAlignment } from '@/features/horoscope/useDailyAlignment';

jest.mock('@/lib/apiFetch', () => ({ apiFetch: jest.fn() }));
jest.mock('@/features/profile/useProfile', () => ({ useProfile: jest.fn() }));
jest.mock('@/lib/connectivity', () => ({ checkInternetReachable: jest.fn(() => Promise.resolve(true)) }));
jest.mock('@/lib/dailyAlignmentStorage', () => ({
  getCachedDailyAlignment: jest.fn(),
  getLastDailyAlignment: jest.fn(),
  saveCachedDailyAlignment: jest.fn(),
  getDailyAlignmentProfileKey: (dt: string, place: string) => `${dt}::${place}`,
}));

const online = () => Promise.resolve(true);
const offline = () => Promise.resolve(false);

const earlierArea = { area: 'Career', summary: 'earlier' };
const todayArea = { area: 'Health', summary: 'today' };

function jsonResponse(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => 'application/json' },
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

function setProfile(profile: Record<string, string>) {
  (useProfile as jest.Mock).mockReturnValue({ profile });
}

describe('useDailyAlignment', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    setProfile({ birth_dt: '1990-01-01T06:00', birth_place: 'Pune', gender: '' });
    (getCachedDailyAlignment as jest.Mock).mockResolvedValue(null);
    (getLastDailyAlignment as jest.Mock).mockResolvedValue(null);
    (saveCachedDailyAlignment as jest.Mock).mockResolvedValue(undefined);
  });

  afterEach(() => {
    (console.error as jest.Mock).mockRestore();
  });

  it('keeps an earlier saved reading on screen when today’s refresh fails', async () => {
    (getLastDailyAlignment as jest.Mock).mockResolvedValue({ chart: null, focusAreas: [earlierArea], dateKey: '2026-12-03' });
    (apiFetch as jest.Mock).mockResolvedValue(jsonResponse(500, { error: 'Daily API failed with status 500' }));

    const { result } = renderHook(() => useDailyAlignment({ checkOnline: online }));
    await waitFor(() => expect(result.current.errorKind).toBe('server'));

    expect(result.current.focusAreas).toEqual([earlierArea]);
    expect(result.current.isShowingEarlier).toBe(true);
    expect(result.current).not.toHaveProperty('error');
  });

  it('reports the error kind with nothing saved to fall back on', async () => {
    (apiFetch as jest.Mock).mockRejectedValue(new TypeError('Network request failed'));

    const { result } = renderHook(() => useDailyAlignment({ checkOnline: offline }));
    await waitFor(() => expect(result.current.errorKind).toBe('offline'));

    expect(result.current.focusAreas).toEqual([]);
    expect(result.current.isShowingEarlier).toBe(false);
  });

  it('retry fetches today’s reading and replaces the earlier one', async () => {
    (getLastDailyAlignment as jest.Mock).mockResolvedValue({ chart: null, focusAreas: [earlierArea], dateKey: '2026-12-03' });
    (apiFetch as jest.Mock)
      .mockResolvedValueOnce(jsonResponse(503, { error: 'busy' }))
      .mockResolvedValueOnce(jsonResponse(200, { chart: null, focusAreas: [todayArea] }));

    const { result } = renderHook(() => useDailyAlignment({ checkOnline: online }));
    await waitFor(() => expect(result.current.isShowingEarlier).toBe(true));

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.focusAreas).toEqual([todayArea]));

    expect(result.current.errorKind).toBeNull();
    expect(result.current.isShowingEarlier).toBe(false);
    expect(saveCachedDailyAlignment).toHaveBeenCalledWith('1990-01-01T06:00::Pune', { chart: null, focusAreas: [todayArea] });
  });

  it('names the missing birth detail and asks for nothing', () => {
    setProfile({ birth_dt: '1990-01-01T06:00', birth_place: '', gender: '' });
    const { result } = renderHook(() => useDailyAlignment({ checkOnline: online }));

    expect(result.current.missingBirthField).toBe('birth_place');
    expect(apiFetch).not.toHaveBeenCalled();
  });
});
