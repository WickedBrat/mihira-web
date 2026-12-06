import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { apiFetch } from '@/lib/apiFetch';
import { useUser } from '@/lib/auth';
import { useMuhuratHistory } from '@/features/muhurat/useMuhuratHistory';
import type { SavedMuhurat } from '@core/types/muhurat';

jest.mock('@/lib/apiFetch', () => ({ apiFetch: jest.fn() }));
jest.mock('@/lib/authHeaders', () => ({ getOptionalAuthHeaders: jest.fn(async () => ({ Authorization: 'Bearer t' })) }));
jest.mock('@/lib/auth', () => ({ useUser: jest.fn() }));

function saved(id: string, eventDescription = `Event ${id}`): SavedMuhurat {
  return {
    id,
    eventDescription,
    startDate: '2027-01-01',
    endDate: '2027-01-07',
    createdAt: '2026-12-06T10:00:00.000Z',
    result: { rankedWindows: [], recommendation: 'Yes', suggestion: null, reasoning: null },
  };
}

function ok(items: SavedMuhurat[]) {
  return { ok: true, status: 200, json: async () => ({ items }) };
}

const signedInAs = (id: string | null) =>
  (useUser as jest.Mock).mockReturnValue({ isLoaded: true, user: id ? { id } : null });

const cacheKey = (userId: string) => `@mihira/muhurat-history:v1:${userId}`;

describe('useMuhuratHistory', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => (console.error as jest.Mock).mockRestore());

  it('loads items for a signed-in user and caches them under their id', async () => {
    signedInAs('user-a');
    (apiFetch as jest.Mock).mockResolvedValue(ok([saved('1'), saved('2')]));

    const { result } = renderHook(() => useMuhuratHistory());

    await waitFor(() => expect(result.current.items).toHaveLength(2));
    expect(apiFetch).toHaveBeenCalledWith('/api/muhurat/history', expect.objectContaining({ headers: { Authorization: 'Bearer t' } }));
    expect(JSON.parse((await AsyncStorage.getItem(cacheKey('user-a')))!)).toHaveLength(2);
  });

  it('shows the cached list when the fetch fails', async () => {
    signedInAs('user-a');
    await AsyncStorage.setItem(cacheKey('user-a'), JSON.stringify([saved('cached')]));
    (apiFetch as jest.Mock).mockRejectedValue(new Error('offline'));

    const { result } = renderHook(() => useMuhuratHistory());

    await waitFor(() => expect(result.current.items.map((i) => i.id)).toEqual(['cached']));
    await waitFor(() => expect(apiFetch).toHaveBeenCalled());
    expect(result.current.items.map((i) => i.id)).toEqual(['cached']);
  });

  it('signed out: empty list and no request', async () => {
    signedInAs(null);

    const { result } = renderHook(() => useMuhuratHistory());
    await act(async () => {});

    expect(result.current.items).toEqual([]);
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it('switching accounts never shows the other account’s list', async () => {
    await AsyncStorage.setItem(cacheKey('user-a'), JSON.stringify([saved('a-item')]));
    (apiFetch as jest.Mock).mockReturnValue(new Promise(() => {}));
    signedInAs('user-a');
    const { result, rerender } = renderHook(() => useMuhuratHistory());
    await waitFor(() => expect(result.current.items.map((i) => i.id)).toEqual(['a-item']));

    signedInAs('user-b');
    rerender({});
    await act(async () => {});

    expect(result.current.items).toEqual([]);
  });

  it('refresh() refetches and puts the new search first', async () => {
    signedInAs('user-a');
    (apiFetch as jest.Mock).mockResolvedValueOnce(ok([saved('1')]));
    const { result } = renderHook(() => useMuhuratHistory());
    await waitFor(() => expect(result.current.items).toHaveLength(1));

    (apiFetch as jest.Mock).mockResolvedValueOnce(ok([saved('new'), saved('1')]));
    await act(async () => {
      await result.current.refresh();
    });

    expect(apiFetch).toHaveBeenCalledTimes(2);
    expect(result.current.items.map((i) => i.id)).toEqual(['new', '1']);
  });

  it('prepend() shows a just-finished search first without waiting for the server', async () => {
    signedInAs('user-a');
    (apiFetch as jest.Mock).mockResolvedValueOnce(ok([saved('1')]));
    const { result } = renderHook(() => useMuhuratHistory());
    await waitFor(() => expect(result.current.items).toHaveLength(1));

    act(() => result.current.prepend(saved('just-now')));

    expect(result.current.items.map((i) => i.id)).toEqual(['just-now', '1']);
    expect(apiFetch).toHaveBeenCalledTimes(1);
  });

  it('an answer for the previous account that lands after a switch is dropped', async () => {
    let answerForA: (value: unknown) => void = () => {};
    (apiFetch as jest.Mock).mockReturnValueOnce(new Promise((resolve) => (answerForA = resolve)));
    (apiFetch as jest.Mock).mockReturnValue(new Promise(() => {}));
    signedInAs('user-a');
    const { result, rerender } = renderHook(() => useMuhuratHistory());
    await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(1));

    signedInAs('user-b');
    rerender({});
    await act(async () => {
      answerForA(ok([saved('a-item')]));
    });

    expect(result.current.items).toEqual([]);
  });
});
