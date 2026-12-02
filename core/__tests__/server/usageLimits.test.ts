jest.mock('@core/ai/askService', () => ({ generateScriptureGuide: jest.fn() }));
jest.mock('@core/ai/claude', () => ({ claudeChat: jest.fn(), claudeStream: jest.fn() }));
jest.mock('@core/server/auth', () => ({ getAuthenticatedSupabaseClient: jest.fn() }));

import { generateScriptureGuide } from '@core/ai/askService';
import { claudeChat } from '@core/ai/claude';
import { getAuthenticatedSupabaseClient } from '@core/server/auth';
import { handleAskRequest } from '@core/server/routes/ask';
import { handleMuhuratWisdomRequest } from '@core/server/routes/muhurat';
import { isPlusUser } from '@core/server/plan';
import { createFakeSupabase } from '../../testing/fakeSupabase';
import type { ScriptureGuideResponse } from '@core/types/ask';

const USER = '11111111-1111-4111-8111-111111111111';
const answer: ScriptureGuideResponse = {
  mode: 'quick',
  topic: 'general',
  answer: { title: 't', summary: 's', practical_guidance: 'g' },
  sources: [],
  interpretation: { synthesis: 'x' },
  action_steps: [],
  follow_up_prompts: [],
  safety: { has_boundary: false },
};

function ask(signedIn = true) {
  return handleAskRequest(
    new Request('http://localhost/api/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(signedIn ? { authorization: 'Bearer t' } : {}) },
      body: JSON.stringify({ message: 'What is dharma?', mode: 'quick' }),
    })
  );
}

function muhurat(signedIn = true) {
  const start = new Date(Date.now() + 86400000).toISOString();
  const end = new Date(Date.now() + 3 * 86400000).toISOString();
  return handleMuhuratWisdomRequest(
    new Request('http://localhost/api/wisdom/muhurat', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(signedIn ? { authorization: 'Bearer t' } : {}) },
      body: JSON.stringify({
        eventDescription: 'Best day for griha pravesh in March?',
        startDate: start,
        endDate: end,
        lat: 28.61,
        lng: 77.21,
        timeZone: 'Asia/Kolkata',
      }),
    })
  );
}

const rankJson = JSON.stringify({
  recommendation: 'Yes', confidence: 'High', suggestion: 's', technicalBasis: 't',
  warnings: 'None', festivalNote: null, ranked: [{ id: 0, score: 9 }],
});

async function flush() {
  await new Promise((resolve) => setTimeout(resolve, 5));
}

describe('server-side free limits', () => {
  const originalKey = process.env.REVENUECAT_SECRET_KEY;
  let fake: ReturnType<typeof createFakeSupabase>;

  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.REVENUECAT_SECRET_KEY;
    fake = createFakeSupabase();
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue({ userId: USER, supabase: fake.client });
    (generateScriptureGuide as jest.Mock).mockResolvedValue(answer);
    (claudeChat as jest.Mock).mockResolvedValue(rankJson);
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    (console.error as jest.Mock).mockRestore();
    jest.useRealTimers();
    if (originalKey === undefined) delete process.env.REVENUECAT_SECRET_KEY;
    else process.env.REVENUECAT_SECRET_KEY = originalKey;
  });

  it('six asks in a row: 5 × 200, then 429 with limit 5, the count and the reset time', async () => {
    const statuses: number[] = [];
    let last: Response | null = null;
    for (let i = 0; i < 6; i += 1) {
      last = await ask();
      statuses.push(last.status);
    }

    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
    const body = await last!.json();
    expect(body).toMatchObject({ code: 'usage_limit_reached', feature: 'ask', limit: 5, used: 5 });
    expect(body.error).toMatch(/5 free questions/);
    expect(new Date(body.resetsAt).getTime()).toBeGreaterThan(Date.now() + 29 * 86400000);
    expect(generateScriptureGuide).toHaveBeenCalledTimes(5);
  });

  it('four muhurats: 429 on the fourth with limit 3', async () => {
    const statuses: number[] = [];
    let last: Response | null = null;
    for (let i = 0; i < 4; i += 1) {
      last = await muhurat();
      statuses.push(last.status);
    }

    expect(statuses).toEqual([200, 200, 200, 429]);
    await expect(last!.json()).resolves.toMatchObject({ feature: 'muhurat', limit: 3, used: 3 });
  });

  it('a failed Claude call does not use one up', async () => {
    (generateScriptureGuide as jest.Mock).mockRejectedValueOnce(new Error('Claude 529'));

    const failed = await ask();
    await flush();

    expect(failed.status).toBeGreaterThanOrEqual(500);
    expect(fake.tables.usage_counters[0]).toMatchObject({ ask_count: 0 });
  });

  it('a failed muhurat answer (502) does not use one up', async () => {
    // Without a location the model estimates the windows; an unreadable answer is a 502.
    // (With a location a failed ranking still answers with the computed windows, which counts.)
    (claudeChat as jest.Mock).mockResolvedValueOnce('not json at all');

    const failed = await handleMuhuratWisdomRequest(
      new Request('http://localhost/api/wisdom/muhurat', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer t' },
        body: JSON.stringify({
          eventDescription: 'Best day for griha pravesh in March?',
          startDate: new Date(Date.now() + 86400000).toISOString(),
          endDate: new Date(Date.now() + 3 * 86400000).toISOString(),
        }),
      })
    );
    await flush();

    expect(failed.ok).toBe(false);
    expect(fake.tables.usage_counters[0]).toMatchObject({ muhurat_count: 0 });
  });

  it('the count resets after 30 days (faked clock)', async () => {
    jest.useFakeTimers({
      now: new Date('2026-11-01T09:00:00Z'),
      doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'clearTimeout', 'setInterval', 'queueMicrotask'],
    });
    for (let i = 0; i < 5; i += 1) await ask();
    expect((await ask()).status).toBe(429);

    jest.setSystemTime(new Date('2026-12-01T09:00:00Z'));
    expect((await ask()).status).toBe(200);
  });

  it('tokenless requests stay unlimited and are not counted', async () => {
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue(null);
    const statuses: number[] = [];
    for (let i = 0; i < 7; i += 1) statuses.push((await ask(false)).status);

    expect(statuses.every((s) => s === 200)).toBe(true);
    expect(fake.tables.usage_counters).toHaveLength(0);
  });

  it('a client without database methods (supabase: {}) means "database unavailable": the request goes ahead', async () => {
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue({ userId: USER, supabase: {} });
    for (let i = 0; i < 7; i += 1) expect((await ask()).status).toBe(200);
  });

  it('a database error lets the request go ahead uncounted', async () => {
    const failing = createFakeSupabase({ failWith: { message: 'connection refused' } });
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue({ userId: USER, supabase: failing.client });
    for (let i = 0; i < 7; i += 1) expect((await ask()).status).toBe(200);
  });

  it('a database that does not answer within 3 s lets the request go ahead uncounted', async () => {
    const slow = createFakeSupabase({ delayMs: 3500 });
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue({ userId: USER, supabase: slow.client });

    const started = Date.now();
    const response = await ask();

    expect(response.status).toBe(200);
    expect(Date.now() - started).toBeLessThan(7000);
  }, 15000);

  it('Plus (from the server record) is unlimited', async () => {
    fake.tables.subscription_records.push({ user_id: USER, is_plus: true, expires_at: null, source: 'webhook' });
    for (let i = 0; i < 7; i += 1) expect((await ask()).status).toBe(200);
    expect(fake.tables.usage_counters).toHaveLength(0);
  });

  it('an expired Plus record and no RevenueCat answer means free', async () => {
    fake.tables.subscription_records.push({
      user_id: USER, is_plus: true, expires_at: '2020-01-01T00:00:00Z', source: 'webhook',
    });
    await expect(isPlusUser(fake.client, USER)).resolves.toBe(false);
  });
});

describe('plan lookup without a record', () => {
  const originalKey = process.env.REVENUECAT_SECRET_KEY;
  afterEach(() => {
    if (originalKey === undefined) delete process.env.REVENUECAT_SECRET_KEY;
    else process.env.REVENUECAT_SECRET_KEY = originalKey;
  });

  it('asks RevenueCat with the secret key and keeps the answer', async () => {
    process.env.REVENUECAT_SECRET_KEY = 'sk_test';
    const fake = createFakeSupabase();
    const fetchImpl = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ subscriber: { entitlements: { plus: { expires_date: '2099-01-01T00:00:00Z' } } } }),
    });

    await expect(isPlusUser(fake.client, USER, { fetchImpl })).resolves.toBe(true);
    expect(fetchImpl).toHaveBeenCalledWith(
      `https://api.revenuecat.com/v1/subscribers/${USER}`,
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer sk_test' }) })
    );
    expect(fake.tables.subscription_records[0]).toMatchObject({ is_plus: true, source: 'revenuecat_api' });

    // Kept: the next lookup does not ask RevenueCat again.
    await expect(isPlusUser(fake.client, USER, { fetchImpl })).resolves.toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('RevenueCat failing with no record means free', async () => {
    process.env.REVENUECAT_SECRET_KEY = 'sk_test';
    const fake = createFakeSupabase();
    const fetchImpl = jest.fn().mockRejectedValue(new Error('timeout'));

    await expect(isPlusUser(fake.client, USER, { fetchImpl })).resolves.toBe(false);
  });

  it('a RevenueCat customer without the plus entitlement is free', async () => {
    process.env.REVENUECAT_SECRET_KEY = 'sk_test';
    const fake = createFakeSupabase();
    const fetchImpl = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ subscriber: { entitlements: {} } }) });

    await expect(isPlusUser(fake.client, USER, { fetchImpl })).resolves.toBe(false);
  });
});
