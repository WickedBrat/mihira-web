jest.mock('@core/ai/claude', () => ({ claudeChat: jest.fn() }));
jest.mock('@core/server/auth', () => ({ getAuthenticatedSupabaseClient: jest.fn() }));

import { claudeChat } from '@core/ai/claude';
import { getAuthenticatedSupabaseClient } from '@core/server/auth';
import { handleMuhuratWisdomRequest } from '@core/server/routes/muhurat';
import { createFakeSupabase } from '../../testing/fakeSupabase';

const USER = '11111111-1111-4111-8111-111111111111';

const muhuratBody = {
  eventDescription: 'Griha pravesh',
  startDate: new Date(Date.now() + 86400000).toISOString(),
  endDate: new Date(Date.now() + 3 * 86400000).toISOString(),
  lat: 28.61,
  lng: 77.21,
  timeZone: 'Asia/Kolkata',
};

function post(body: unknown, signedIn = true) {
  return handleMuhuratWisdomRequest(new Request('http://localhost/api/wisdom/muhurat', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(signedIn ? { authorization: 'Bearer t' } : {}) },
    body: JSON.stringify(body),
  }));
}

async function waitFor(check: () => boolean, ms = 1000) {
  const end = Date.now() + ms;
  while (!check() && Date.now() < end) await new Promise((r) => setTimeout(r, 5));
}

describe('saving muhurat results', () => {
  let fake: ReturnType<typeof createFakeSupabase>;

  beforeEach(() => {
    jest.clearAllMocks();
    fake = createFakeSupabase();
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue({ userId: USER, supabase: fake.client });
    (claudeChat as jest.Mock).mockResolvedValue(
      JSON.stringify({ recommendation: 'Yes', confidence: 'High', suggestion: 's', technicalBasis: 't', warnings: 'None', festivalNote: null, ranked: [{ id: 0, score: 9 }] })
    );
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => (console.error as jest.Mock).mockRestore());

  it('saves the answered result for a signed-in search', async () => {
    const response = await post(muhuratBody);
    await waitFor(() => fake.tables.user_muhurat_results.length > 0);

    expect(response.status).toBe(200);
    expect(fake.tables.user_muhurat_results).toEqual([
      expect.objectContaining({
        user_id: USER,
        event_description: 'Griha pravesh',
        start_date: new Date(muhuratBody.startDate).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
        end_date: new Date(muhuratBody.endDate).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
      }),
    ]);
    const result = fake.tables.user_muhurat_results[0].result as Record<string, unknown>;
    expect(result.recommendation).toBe('Yes');
    expect(Array.isArray(result.rankedWindows)).toBe(true);
    expect('computedLocally' in result).toBe(false);
  });

  it('saves nothing without a token', async () => {
    const response = await post(muhuratBody, false);
    await waitFor(() => fake.tables.user_muhurat_results.length > 0, 100);

    expect(response.status).toBe(200);
    expect(fake.tables.user_muhurat_results).toEqual([]);
  });

  it('saves nothing when the answer fails', async () => {
    // Without any location the answer comes only from the model, so a model failure is a 5xx.
    (claudeChat as jest.Mock).mockRejectedValue(new Error('model down'));
    const { lat: _lat, lng: _lng, timeZone: _tz, ...noLocation } = muhuratBody;
    const response = await post(noLocation);
    await waitFor(() => fake.tables.user_muhurat_results.length > 0, 100);

    expect(response.status).toBeGreaterThanOrEqual(500);
    expect(fake.tables.user_muhurat_results).toEqual([]);
  });

  it('saves nothing for a 400', async () => {
    const { endDate: _endDate, ...missingEnd } = muhuratBody;
    const response = await post(missingEnd);
    await waitFor(() => fake.tables.user_muhurat_results.length > 0, 100);

    expect(response.status).toBe(400);
    expect(fake.tables.user_muhurat_results).toEqual([]);
  });

  it('a database error does not change the response', async () => {
    fake = createFakeSupabase({ failWith: { message: 'down' } });
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue({ userId: USER, supabase: fake.client });

    const response = await post(muhuratBody);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ recommendation: 'Yes' });
    await waitFor(() => (console.error as jest.Mock).mock.calls.length >= 2);
  });

  it('hands the save to defer, so the host can keep it running after the response', async () => {
    const deferred: Promise<unknown>[] = [];
    const response = await handleMuhuratWisdomRequest(
      new Request('http://localhost/api/wisdom/muhurat', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer t' },
        body: JSON.stringify(muhuratBody),
      }),
      { defer: (work) => deferred.push(work) }
    );

    expect(response.status).toBe(200);
    expect(deferred).toHaveLength(1);
    await deferred[0];
    expect(fake.tables.user_muhurat_results).toHaveLength(1);
  });

  it('stores the dates as the user\'s own calendar days (Auckland, UTC+13)', async () => {
    // The app sends local noon as UTC: noon on Dec 9 in Auckland (NZDT) is 23:00 UTC on Dec 8.
    const response = await post({
      ...muhuratBody,
      startDate: '2026-12-08T23:00:00.000Z',
      endDate: '2026-12-14T23:00:00.000Z',
      lat: -36.85,
      lng: 174.76,
      timeZone: 'Pacific/Auckland',
    });
    await waitFor(() => fake.tables.user_muhurat_results.length > 0);

    expect(response.status).toBe(200);
    expect(fake.tables.user_muhurat_results[0]).toMatchObject({ start_date: '2026-12-09', end_date: '2026-12-15' });
  });
});
