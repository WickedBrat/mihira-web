jest.mock('@core/ai/askService', () => ({ generateScriptureGuide: jest.fn() }));
jest.mock('@core/ai/claude', () => ({ claudeChat: jest.fn(), claudeStream: jest.fn() }));
jest.mock('@core/server/auth', () => ({ getAuthenticatedSupabaseClient: jest.fn() }));

import { generateScriptureGuide } from '@core/ai/askService';
import { claudeChat, claudeStream } from '@core/ai/claude';
import { getAuthenticatedSupabaseClient } from '@core/server/auth';
import { handleAskRequest } from '@core/server/routes/ask';
import { handleChatRequest } from '@core/server/routes/chat';
import { handleMuhuratWisdomRequest } from '@core/server/routes/muhurat';
import { saveUserQuery } from '@core/server/queryLog';
import { createFakeSupabase } from '../../testing/fakeSupabase';

const USER = '11111111-1111-4111-8111-111111111111';

function post(url: string, body: unknown, signedIn = true) {
  return new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(signedIn ? { authorization: 'Bearer t' } : {}) },
    body: JSON.stringify(body),
  });
}

const muhuratBody = {
  eventDescription: 'Best day for griha pravesh in March?',
  startDate: new Date(Date.now() + 86400000).toISOString(),
  endDate: new Date(Date.now() + 3 * 86400000).toISOString(),
  lat: 28.61,
  lng: 77.21,
  timeZone: 'Asia/Kolkata',
};

async function waitFor(check: () => boolean, ms = 1000) {
  const end = Date.now() + ms;
  while (!check() && Date.now() < end) await new Promise((r) => setTimeout(r, 5));
}

describe('saving every signed-in query', () => {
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

  it('muhurat "Best day for griha pravesh in March?" saves one row with route muhurat', async () => {
    const response = await handleMuhuratWisdomRequest(post('http://localhost/api/wisdom/muhurat', muhuratBody));
    await waitFor(() => fake.tables.user_queries.length > 0);

    expect(response.status).toBe(200);
    expect(fake.tables.user_queries).toEqual([
      expect.objectContaining({ user_id: USER, route: 'muhurat', query_text: 'Best day for griha pravesh in March?', answered: true }),
    ]);
  });

  it('ask saves the question as its own row (route ask, answered)', async () => {
    (generateScriptureGuide as jest.Mock).mockResolvedValue({ topic: 'general', mode: 'quick' });
    await handleAskRequest(post('http://localhost/api/ask', { message: 'What is dharma?', mode: 'quick' }));
    await handleAskRequest(post('http://localhost/api/ask', { message: 'Explain BG 2.47', mode: 'quick' }));
    await waitFor(() => fake.tables.user_queries.length === 2);

    expect(fake.tables.user_queries.map((r) => [r.route, r.query_text, r.answered])).toEqual([
      ['ask', 'What is dharma?', true],
      ['ask', 'Explain BG 2.47', true],
    ]);
  });

  it('a failed Claude call is saved as failed', async () => {
    (generateScriptureGuide as jest.Mock).mockRejectedValue(new Error('Claude 529'));
    const response = await handleAskRequest(post('http://localhost/api/ask', { message: 'What is dharma?', mode: 'quick' }));
    await waitFor(() => fake.tables.user_queries.length > 0);

    expect(response.status).toBeGreaterThanOrEqual(500);
    expect(fake.tables.user_queries[0]).toMatchObject({ route: 'ask', answered: false });
  });

  it('chat saves after the stream ends', async () => {
    let finishStream: () => void = () => {};
    (claudeStream as jest.Mock).mockImplementation(
      (_messages: unknown, onToken: (t: string) => void) =>
        new Promise<void>((resolve) => {
          onToken('Hello');
          finishStream = resolve;
        })
    );

    const response = await handleChatRequest(post('http://localhost/api/chat', { message: 'Namaste', history: [] }));
    const reader = response.body!.getReader();
    await reader.read();
    expect(fake.tables.user_queries).toHaveLength(0);

    finishStream();
    while (!(await reader.read()).done) {
      // drain
    }
    await waitFor(() => fake.tables.user_queries.length > 0);

    expect(fake.tables.user_queries[0]).toMatchObject({ route: 'chat', query_text: 'Namaste', answered: true });
  });

  it('a failed chat stream is saved as failed', async () => {
    (claudeStream as jest.Mock).mockRejectedValue(new Error('overloaded'));
    const response = await handleChatRequest(post('http://localhost/api/chat', { message: 'Namaste', history: [] }));
    await response.text();
    await waitFor(() => fake.tables.user_queries.length > 0);

    expect(fake.tables.user_queries[0]).toMatchObject({ route: 'chat', answered: false });
  });

  it('tokenless requests save nothing', async () => {
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue(null);
    (generateScriptureGuide as jest.Mock).mockResolvedValue({ topic: 'general' });
    (claudeStream as jest.Mock).mockResolvedValue(undefined);

    await handleAskRequest(post('http://localhost/api/ask', { message: 'q', mode: 'quick' }, false));
    await handleMuhuratWisdomRequest(post('http://localhost/api/wisdom/muhurat', muhuratBody, false));
    await (await handleChatRequest(post('http://localhost/api/chat', { message: 'm', history: [] }, false))).text();
    await new Promise((r) => setTimeout(r, 20));

    expect(fake.tables.user_queries).toHaveLength(0);
  });

  it('a slow save (over 3 s) leaves the response unchanged and gives up', async () => {
    const slow = createFakeSupabase({ delayMs: 3500 });
    const started = Date.now();
    await saveUserQuery(slow.client, USER, { route: 'ask', text: 'q', answered: true });
    expect(Date.now() - started).toBeLessThan(3400);

    // And through a route: the answer comes back without waiting for the save.
    fake.tables.subscription_records.push({ user_id: USER, is_plus: true, expires_at: null, source: 'webhook' });
    (generateScriptureGuide as jest.Mock).mockResolvedValue({ topic: 'general', answer: 'unchanged' });
    type FromClient = { from: (table: string) => unknown; rpc: (...args: unknown[]) => unknown };
    const fast = fake.client as unknown as FromClient;
    const slowSaves = slow.client as unknown as FromClient;
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue({
      userId: USER,
      supabase: {
        from: (table: string) => (table === 'user_queries' ? slowSaves.from(table) : fast.from(table)),
        rpc: fast.rpc,
      },
    });
    const routeStarted = Date.now();
    const response = await handleAskRequest(post('http://localhost/api/ask', { message: 'q', mode: 'quick' }));
    expect(Date.now() - routeStarted).toBeLessThan(500);
    await expect(response.json()).resolves.toEqual({ topic: 'general', answer: 'unchanged' });
  }, 10000);
});
