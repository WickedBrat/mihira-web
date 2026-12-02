import { renderHook, waitFor } from '@testing-library/react-native';
import { apiFetch } from '@/lib/apiFetch';
import { getSupabaseClient } from '@/lib/supabase';
import { useMuhurat, type MuhuratRequest } from '@/features/muhurat/useMuhurat';

jest.mock('@/lib/apiFetch', () => ({ apiFetch: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));

const request: MuhuratRequest = {
  eventDescription: 'Best day for griha pravesh in March?',
  startDate: '2027-03-01',
  endDate: '2027-03-31',
};

function mockSession(getSession: jest.Mock) {
  (getSupabaseClient as jest.Mock).mockReturnValue({ auth: { getSession } });
}

function okResponse() {
  return {
    ok: true,
    status: 200,
    headers: { get: () => 'application/json' },
    json: async () => ({ rankedWindows: [], recommendation: 'Go', suggestion: null, reasoning: null }),
  };
}

function sentHeaders(): Record<string, string> {
  const [, options] = (apiFetch as jest.Mock).mock.calls[0];
  return options.headers;
}

describe('useMuhurat auth header', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (apiFetch as jest.Mock).mockResolvedValue(okResponse());
  });

  it('sends the signed-in token', async () => {
    mockSession(jest.fn().mockResolvedValue({ data: { session: { access_token: 'token-a' } } }));

    const { result } = renderHook(() => useMuhurat(request));
    await waitFor(() => expect(result.current.recommendation).toBe('Go'));

    expect(apiFetch).toHaveBeenCalledWith('/api/wisdom/muhurat', expect.objectContaining({ method: 'POST' }));
    expect(sentHeaders()).toEqual({ 'Content-Type': 'application/json', Authorization: 'Bearer token-a' });
    expect(JSON.parse((apiFetch as jest.Mock).mock.calls[0][1].body)).toMatchObject({
      eventDescription: 'Best day for griha pravesh in March?',
    });
  });

  it('still works signed out, without an Authorization header', async () => {
    mockSession(jest.fn().mockResolvedValue({ data: { session: null } }));

    const { result } = renderHook(() => useMuhurat(request));
    await waitFor(() => expect(result.current.recommendation).toBe('Go'));

    expect(sentHeaders()).toEqual({ 'Content-Type': 'application/json' });
  });

  it('a failing session read does not block the request', async () => {
    mockSession(jest.fn().mockRejectedValue(new Error('storage unavailable')));

    const { result } = renderHook(() => useMuhurat(request));
    await waitFor(() => expect(result.current.recommendation).toBe('Go'));

    expect(sentHeaders()).toEqual({ 'Content-Type': 'application/json' });
  });
});
