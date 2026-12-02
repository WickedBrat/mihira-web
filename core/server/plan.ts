import type { SupabaseClient } from '@supabase/supabase-js';
import { withTimeout } from './timeout';

/**
 * Is the user on Plus? The server's own record wins (subscription_records, written by the RevenueCat
 * webhook); what the app wrote into user_details is never read. For a user with no usable record the
 * server asks RevenueCat directly (REVENUECAT_SECRET_KEY) and keeps the answer until a webhook
 * replaces it or its expiry passes. Every lookup gives up after 3 s; no answer and no record = free.
 */

const REVENUECAT_API = 'https://api.revenuecat.com/v1/subscribers';

interface SubscriptionRecord {
  is_plus: boolean;
  expires_at: string | null;
  source: 'webhook' | 'revenuecat_api';
}

export function getPlusEntitlementId(): string {
  return process.env.REVENUECAT_ENTITLEMENT_ID?.trim() || 'plus';
}

function recordIsCurrent(record: SubscriptionRecord, now: Date): boolean | null {
  if (!record.is_plus) return false;
  if (!record.expires_at) return true;
  return new Date(record.expires_at).getTime() > now.getTime() ? true : null; // expired: look again
}

async function readRecord(supabase: SupabaseClient, userId: string): Promise<SubscriptionRecord | null> {
  const { data, error } = await withTimeout(
    supabase.from('subscription_records').select('is_plus, expires_at, source').eq('user_id', userId).maybeSingle(),
    'subscription_records read'
  );
  if (error) throw error;
  return (data as SubscriptionRecord | null) ?? null;
}

/** Plus per RevenueCat right now, with the entitlement's expiry; null when RevenueCat can't say. */
export async function fetchRevenueCatPlus(
  userId: string,
  fetchImpl: typeof fetch = fetch,
  now: Date = new Date()
): Promise<{ isPlus: boolean; expiresAt: string | null } | null> {
  const key = process.env.REVENUECAT_SECRET_KEY?.trim();
  if (!key) return null;

  try {
    const response = await withTimeout(
      fetchImpl(`${REVENUECAT_API}/${encodeURIComponent(userId)}`, {
        headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
      }),
      'RevenueCat subscriber lookup'
    );
    if (!response.ok) return null;
    const body = (await response.json()) as {
      subscriber?: { entitlements?: Record<string, { expires_date?: string | null }> };
    };
    const entitlement = body.subscriber?.entitlements?.[getPlusEntitlementId()];
    if (!entitlement) return { isPlus: false, expiresAt: null };
    const expiresAt = entitlement.expires_date ?? null;
    const isPlus = expiresAt === null || new Date(expiresAt).getTime() > now.getTime();
    return { isPlus, expiresAt };
  } catch {
    return null;
  }
}

export async function isPlusUser(
  supabase: SupabaseClient,
  userId: string,
  options: { fetchImpl?: typeof fetch; now?: Date } = {}
): Promise<boolean> {
  const now = options.now ?? new Date();

  let record: SubscriptionRecord | null = null;
  try {
    record = await readRecord(supabase, userId);
  } catch {
    record = null; // database unavailable: fall through to RevenueCat
  }

  if (record) {
    const current = recordIsCurrent(record, now);
    if (current !== null) return current;
  }

  const fromRevenueCat = await fetchRevenueCatPlus(userId, options.fetchImpl, now);
  if (!fromRevenueCat) return record ? recordIsCurrent(record, now) === true : false;

  try {
    await withTimeout(
      supabase.from('subscription_records').upsert(
        {
          user_id: userId,
          is_plus: fromRevenueCat.isPlus,
          expires_at: fromRevenueCat.expiresAt,
          source: 'revenuecat_api',
          updated_at: now.toISOString(),
        },
        { onConflict: 'user_id', ignoreDuplicates: record?.source === 'webhook' }
      ),
      'subscription_records write'
    );
  } catch {
    // Keeping the answer is best effort.
  }

  return fromRevenueCat.isPlus;
}
