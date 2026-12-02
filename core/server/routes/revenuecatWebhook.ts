import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { timingSafeEqual } from 'node:crypto';
import { getPlusEntitlementId } from '../plan';
import { withTimeout } from '../timeout';

/**
 * RevenueCat webhook (POST). Keeps subscription_records, the server's own record of Plus.
 *
 * - The Authorization header must equal REVENUECAT_WEBHOOK_AUTH (the value set in RevenueCat), else
 *   401 and nothing changes. The optional HMAC signature header is not required.
 * - app_user_id is the Supabase user id; the entitlement is `plus` (REVENUECAT_ENTITLEMENT_ID).
 * - INITIAL_PURCHASE, RENEWAL, UNCANCELLATION, PRODUCT_CHANGE with plus: Plus until expiration_at_ms.
 *   EXPIRATION: Plus ends. CANCELLATION and BILLING_ISSUE change nothing (Plus runs to expiry).
 * - Each event id is applied once (RevenueCat retries with the same id); an older
 *   event_timestamp_ms never overrides a newer one.
 * - TEST, SANDBOX-environment events, TRANSFER, events with no app_user_id or an app_user_id that is
 *   not a user, and unknown types or fields: 200, nothing changes.
 * - Database unreachable: 503 so RevenueCat retries.
 */

const GRANTS_PLUS = new Set(['INITIAL_PURCHASE', 'RENEWAL', 'UNCANCELLATION', 'PRODUCT_CHANGE']);
const NO_CHANGE = new Set(['CANCELLATION', 'BILLING_ISSUE']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface RevenueCatEvent {
  id?: unknown;
  type?: unknown;
  app_user_id?: unknown;
  environment?: unknown;
  entitlement_id?: unknown;
  entitlement_ids?: unknown;
  expiration_at_ms?: unknown;
  event_timestamp_ms?: unknown;
}

type Decision = { kind: 'ignore'; reason: string } | { kind: 'record-only' } | { kind: 'apply'; isPlus: boolean; expiresAt: string | null };

function ok(reason: string): Response {
  return Response.json({ ok: true, result: reason });
}

function authorized(header: string | null): boolean {
  const expected = process.env.REVENUECAT_WEBHOOK_AUTH;
  if (!expected || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function mentionsPlus(event: RevenueCatEvent): boolean {
  const plus = getPlusEntitlementId();
  if (Array.isArray(event.entitlement_ids)) return event.entitlement_ids.includes(plus);
  if (typeof event.entitlement_id === 'string') return event.entitlement_id === plus;
  return false;
}

export function decideRevenueCatEvent(event: RevenueCatEvent): Decision {
  if (typeof event.type !== 'string') return { kind: 'ignore', reason: 'no type' };
  if (event.type === 'TEST') return { kind: 'ignore', reason: 'test event' };
  if (event.type === 'TRANSFER') return { kind: 'ignore', reason: 'transfer' };
  if (event.environment === 'SANDBOX') return { kind: 'ignore', reason: 'sandbox' };
  if (typeof event.app_user_id !== 'string' || !UUID.test(event.app_user_id)) {
    return { kind: 'ignore', reason: 'no supabase app_user_id' };
  }
  if (NO_CHANGE.has(event.type)) return { kind: 'record-only' };

  if (GRANTS_PLUS.has(event.type)) {
    if (!mentionsPlus(event)) return { kind: 'ignore', reason: 'not the plus entitlement' };
    const expiresMs = typeof event.expiration_at_ms === 'number' ? event.expiration_at_ms : null;
    return { kind: 'apply', isPlus: true, expiresAt: expiresMs === null ? null : new Date(expiresMs).toISOString() };
  }

  if (event.type === 'EXPIRATION') {
    if (Array.isArray(event.entitlement_ids) || typeof event.entitlement_id === 'string') {
      if (!mentionsPlus(event)) return { kind: 'ignore', reason: 'not the plus entitlement' };
    }
    return { kind: 'apply', isPlus: false, expiresAt: null };
  }

  return { kind: 'ignore', reason: 'unknown type' };
}

function createServiceClient(): SupabaseClient {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Missing Supabase URL or secret key');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}

export async function handleRevenueCatWebhook(
  request: Request,
  options: { supabase?: SupabaseClient } = {}
): Promise<Response> {
  if (!authorized(request.headers.get('authorization'))) {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }

  let event: RevenueCatEvent;
  try {
    const body = (await request.json()) as { event?: RevenueCatEvent };
    if (!body || typeof body.event !== 'object' || body.event === null) return ok('no event');
    event = body.event;
  } catch {
    return ok('unreadable body');
  }

  const decision = decideRevenueCatEvent(event);
  if (decision.kind === 'ignore') return ok(decision.reason);
  if (typeof event.id !== 'string' || !event.id) return ok('no event id');

  const userId = event.app_user_id as string;
  const eventTs = typeof event.event_timestamp_ms === 'number' ? event.event_timestamp_ms : null;

  try {
    const supabase = options.supabase ?? createServiceClient();

    const seen = await withTimeout(
      supabase.from('revenuecat_events').select('id').eq('id', event.id).maybeSingle(),
      'revenuecat_events read'
    );
    if (seen.error) throw seen.error;
    if (seen.data) return ok('already applied');

    let result = 'recorded';
    if (decision.kind === 'apply') {
      const applied = await withTimeout(
        supabase.rpc('apply_subscription_event', {
          p_user_id: userId,
          p_is_plus: decision.isPlus,
          p_expires_at: decision.expiresAt,
          p_event_timestamp_ms: eventTs ?? 0,
        }),
        'apply_subscription_event'
      );
      if (applied.error) throw applied.error;
      result = String(applied.data);
      if (result === 'unknown_user') return ok('unknown user');
    }

    const inserted = await withTimeout(
      supabase.from('revenuecat_events').upsert(
        { id: event.id, app_user_id: userId, event_type: event.type as string, event_timestamp_ms: eventTs },
        { onConflict: 'id', ignoreDuplicates: true }
      ),
      'revenuecat_events write'
    );
    if (inserted.error) throw inserted.error;

    return ok(result);
  } catch (err) {
    console.error('[revenuecat webhook] database error', err);
    return Response.json({ error: 'database unavailable' }, { status: 503 });
  }
}
