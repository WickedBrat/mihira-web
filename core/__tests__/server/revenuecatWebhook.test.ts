import { handleRevenueCatWebhook } from '@core/server/routes/revenuecatWebhook';
import { createFakeSupabase } from '../../testing/fakeSupabase';

const USER = '11111111-1111-4111-8111-111111111111';
const AUTH = 'Bearer rc-webhook-secret';
const NOW = Date.UTC(2026, 10, 30, 12);

function event(overrides: Record<string, unknown> = {}) {
  return {
    id: 'evt-1',
    type: 'INITIAL_PURCHASE',
    app_user_id: USER,
    environment: 'PRODUCTION',
    entitlement_ids: ['plus'],
    event_timestamp_ms: NOW,
    expiration_at_ms: NOW + 30 * 86400000,
    ...overrides,
  };
}

function send(fake: ReturnType<typeof createFakeSupabase>, body: unknown, auth: string | null = AUTH) {
  return handleRevenueCatWebhook(
    new Request('http://localhost/api/revenuecat/webhook', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(auth ? { authorization: auth } : {}) },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
    { supabase: fake.client }
  );
}

describe('RevenueCat webhook', () => {
  const original = process.env.REVENUECAT_WEBHOOK_AUTH;
  let fake: ReturnType<typeof createFakeSupabase>;

  beforeEach(() => {
    process.env.REVENUECAT_WEBHOOK_AUTH = AUTH;
    fake = createFakeSupabase({ users: [USER] });
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    (console.error as jest.Mock).mockRestore();
    if (original === undefined) delete process.env.REVENUECAT_WEBHOOK_AUTH;
    else process.env.REVENUECAT_WEBHOOK_AUTH = original;
  });

  const record = () => fake.tables.subscription_records.find((r) => r.user_id === USER);

  it('a wrong or missing Authorization header: 401 and nothing changes', async () => {
    expect((await send(fake, { event: event() }, 'Bearer wrong')).status).toBe(401);
    expect((await send(fake, { event: event() }, null)).status).toBe(401);
    expect(fake.tables.subscription_records).toHaveLength(0);
  });

  it('401 when REVENUECAT_WEBHOOK_AUTH is not configured', async () => {
    delete process.env.REVENUECAT_WEBHOOK_AUTH;
    expect((await send(fake, { event: event() })).status).toBe(401);
  });

  it.each(['INITIAL_PURCHASE', 'RENEWAL', 'UNCANCELLATION', 'PRODUCT_CHANGE'])(
    '%s with plus grants Plus until expiration_at_ms',
    async (type) => {
      const response = await send(fake, { event: event({ type }) });
      expect(response.status).toBe(200);
      expect(record()).toMatchObject({
        is_plus: true,
        expires_at: new Date(NOW + 30 * 86400000).toISOString(),
        source: 'webhook',
      });
    }
  );

  it.each(['CANCELLATION', 'BILLING_ISSUE'])('%s changes nothing (Plus runs to expiry)', async (type) => {
    await send(fake, { event: event() });
    const before = { ...record() };
    const response = await send(fake, { event: event({ id: 'evt-2', type, event_timestamp_ms: NOW + 1000 }) });

    expect(response.status).toBe(200);
    expect(record()).toEqual(before);
  });

  it('EXPIRATION ends Plus', async () => {
    await send(fake, { event: event() });
    await send(fake, { event: event({ id: 'evt-2', type: 'EXPIRATION', event_timestamp_ms: NOW + 1000 }) });
    expect(record()).toMatchObject({ is_plus: false });
  });

  it('each event id is applied once (a retry with the same id changes nothing)', async () => {
    await send(fake, { event: event() });
    await send(fake, { event: event({ id: 'evt-2', type: 'EXPIRATION', event_timestamp_ms: NOW + 1000 }) });
    const retry = await send(fake, { event: event({ event_timestamp_ms: NOW + 5000 }) });

    await expect(retry.json()).resolves.toMatchObject({ result: 'already applied' });
    expect(record()).toMatchObject({ is_plus: false });
    expect(fake.tables.revenuecat_events.map((e) => e.id)).toEqual(['evt-1', 'evt-2']);
  });

  it('an older event_timestamp_ms never overrides a newer one', async () => {
    await send(fake, { event: event({ id: 'evt-new', type: 'EXPIRATION', event_timestamp_ms: NOW + 1000 }) });
    await send(fake, { event: event({ id: 'evt-old', type: 'RENEWAL', event_timestamp_ms: NOW }) });
    expect(record()).toMatchObject({ is_plus: false });
  });

  it.each([
    ['TEST event', { type: 'TEST' }],
    ['SANDBOX environment', { environment: 'SANDBOX' }],
    ['TRANSFER (no app_user_id)', { type: 'TRANSFER', app_user_id: undefined }],
    ['no app_user_id', { app_user_id: undefined }],
    ['anonymous RevenueCat id', { app_user_id: '$RCAnonymousID:abc' }],
    ['unknown type', { type: 'SUBSCRIPTION_PAUSED' }],
    ['another entitlement', { entitlement_ids: ['other'] }],
    ['a user that does not exist', { app_user_id: '99999999-9999-4999-8999-999999999999' }],
  ])('%s: 200 and nothing changes', async (_label, overrides) => {
    const response = await send(fake, { event: event(overrides as Record<string, unknown>) });
    expect(response.status).toBe(200);
    expect(fake.tables.subscription_records).toHaveLength(0);
  });

  it('unknown extra fields are ignored; a body without an event is 200', async () => {
    expect((await send(fake, { event: { ...event(), brand_new_field: { x: 1 } } })).status).toBe(200);
    expect(record()).toMatchObject({ is_plus: true });
    expect((await send(fake, { api_version: '1.0' })).status).toBe(200);
    expect((await send(fake, 'not json')).status).toBe(200);
  });

  it('database unreachable: 503 so RevenueCat retries', async () => {
    const down = createFakeSupabase({ failWith: { message: 'connect ECONNREFUSED' }, users: [USER] });
    expect((await send(down, { event: event() })).status).toBe(503);
  });
});
