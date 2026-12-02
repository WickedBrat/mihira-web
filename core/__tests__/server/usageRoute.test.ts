jest.mock('@core/ai/askService', () => ({ generateScriptureGuide: jest.fn() }));
jest.mock('@core/server/auth', () => ({ getAuthenticatedSupabaseClient: jest.fn() }));

import { generateScriptureGuide } from '@core/ai/askService';
import { getAuthenticatedSupabaseClient } from '@core/server/auth';
import { handleUsageRequest } from '@core/server/routes/usage';
import { handleAskRequest } from '@core/server/routes/ask';
import { createFakeSupabase } from '../../testing/fakeSupabase';

const USER = '11111111-1111-4111-8111-111111111111';
const get = () => handleUsageRequest(new Request('http://localhost/api/usage', { headers: { authorization: 'Bearer t' } }));

describe('GET usage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.REVENUECAT_SECRET_KEY;
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => (console.error as jest.Mock).mockRestore());

  it('no token: 401', async () => {
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue(null);
    const response = await handleUsageRequest(new Request('http://localhost/api/usage'));
    expect(response.status).toBe(401);
  });

  it('a new user has everything left and no period yet', async () => {
    const fake = createFakeSupabase();
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue({ userId: USER, supabase: fake.client });

    await expect((await get()).json()).resolves.toEqual({
      plus: false,
      ask: { used: 0, limit: 5, remaining: 5 },
      muhurat: { used: 0, limit: 3, remaining: 3 },
      periodStart: null,
      resetsAt: null,
    });
  });

  it('matches the 429 the sixth ask returns', async () => {
    const fake = createFakeSupabase();
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue({ userId: USER, supabase: fake.client });
    (generateScriptureGuide as jest.Mock).mockResolvedValue({ topic: 'general' });
    const ask = () =>
      handleAskRequest(
        new Request('http://localhost/api/ask', {
          method: 'POST',
          headers: { authorization: 'Bearer t' },
          body: JSON.stringify({ message: 'q', mode: 'quick' }),
        })
      );
    for (let i = 0; i < 5; i += 1) await ask();
    const limited = await (await ask()).json();
    const usage = await (await get()).json();

    expect(usage.ask).toEqual({ used: 5, limit: 5, remaining: 0 });
    expect(usage.resetsAt).toBe(limited.resetsAt);
  });

  it('Plus: plus true and no remaining count', async () => {
    const fake = createFakeSupabase();
    fake.tables.subscription_records.push({ user_id: USER, is_plus: true, expires_at: null, source: 'webhook' });
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue({ userId: USER, supabase: fake.client });

    await expect((await get()).json()).resolves.toMatchObject({ plus: true, ask: { remaining: null } });
  });

  it('database unavailable: 503', async () => {
    const failing = createFakeSupabase({ failWith: { message: 'down' } });
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue({ userId: USER, supabase: failing.client });
    expect((await get()).status).toBe(503);
  });
});
