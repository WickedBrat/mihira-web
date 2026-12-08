import { act, renderHook, waitFor } from '@testing-library/react-native';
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

describe('useMuhurat errors and retry', () => {
  const online = () => Promise.resolve(true);
  const offline = () => Promise.resolve(false);

  function serverError() {
    return {
      ok: false,
      status: 500,
      headers: { get: () => 'application/json' },
      json: async () => ({ error: 'Muhurat API failed with status 500' }),
    };
  }

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockSession(jest.fn().mockResolvedValue({ data: { session: null } }));
  });

  afterEach(() => {
    (console.error as jest.Mock).mockRestore();
  });

  it('reports a server failure as a kind, never the raw message', async () => {
    (apiFetch as jest.Mock).mockResolvedValue(serverError());

    const { result } = renderHook(() => useMuhurat(request, { checkOnline: online }));
    await waitFor(() => expect(result.current.errorKind).toBe('server'));

    expect(result.current).not.toHaveProperty('error');
    expect(result.current.isLoading).toBe(false);
  });

  it('reports offline when the request never reached a server and the internet is unreachable', async () => {
    (apiFetch as jest.Mock).mockRejectedValue(new TypeError('Network request failed'));

    const { result } = renderHook(() => useMuhurat(request, { checkOnline: offline }));
    await waitFor(() => expect(result.current.errorKind).toBe('offline'));
  });

  it('retry sends the same request again and clears the error', async () => {
    (apiFetch as jest.Mock).mockResolvedValueOnce(serverError()).mockResolvedValueOnce(okResponse());

    const { result } = renderHook(() => useMuhurat(request, { checkOnline: online }));
    await waitFor(() => expect(result.current.errorKind).toBe('server'));

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.recommendation).toBe('Go'));

    expect(result.current.errorKind).toBeNull();
    expect(apiFetch).toHaveBeenCalledTimes(2);
    const bodies = (apiFetch as jest.Mock).mock.calls.map(([, options]) => JSON.parse(options.body));
    expect(bodies[1]).toEqual(bodies[0]);
  });
});

describe('useMuhurat place', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (apiFetch as jest.Mock).mockResolvedValue(okResponse());
    mockSession(jest.fn().mockResolvedValue({ data: { session: null } }));
  });

  it('sends a chosen city with its own time zone', async () => {
    const place = { name: 'Toronto', detail: 'Ontario, Canada', latitude: 43.6532, longitude: -79.3832, timeZone: 'America/Toronto' };
    const withPlace = { ...request, place };
    const { result } = renderHook(() => useMuhurat(withPlace));
    await waitFor(() => expect(result.current.recommendation).toBe('Go'));
    expect(JSON.parse((apiFetch as jest.Mock).mock.calls[0][1].body)).toMatchObject({
      lat: 43.6532, lng: -79.3832, timeZone: 'America/Toronto', locationLabel: 'Toronto, Ontario',
    });
  });

  it('sends only the phone\'s time zone for "where I am"', async () => {
    const { result } = renderHook(() => useMuhurat(request));
    await waitFor(() => expect(result.current.recommendation).toBe('Go'));
    const body = JSON.parse((apiFetch as jest.Mock).mock.calls[0][1].body);
    expect(body.lat).toBeUndefined();
    expect(typeof body.timeZone).toBe('string');
  });
});
