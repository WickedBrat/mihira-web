import type { SupabaseClient } from '@supabase/supabase-js';
import type { AuthenticatedSupabase } from './auth';
import { isPlusUser } from './plan';
import { withTimeout } from './timeout';

export type MeteredFeature = 'ask' | 'muhurat';

/** Free tier per 30-day period. Plus is unlimited. */
export const FREE_LIMITS: Record<MeteredFeature, number> = { ask: 5, muhurat: 3 };
export const USAGE_PERIOD_DAYS = 30;

const FEATURE_NOUN: Record<MeteredFeature, string> = { ask: 'questions', muhurat: 'muhurat searches' };

export type UsageReservation =
  | { status: 'reserved'; feature: MeteredFeature; used: number; limit: number; resetsAt: string }
  | { status: 'limited'; feature: MeteredFeature; used: number; limit: number; resetsAt: string }
  | { status: 'plus' }
  | { status: 'uncounted' }; // database unavailable or too slow: go ahead without counting

interface ConsumeRow {
  allowed: boolean;
  used: number;
  period_start: string;
  period_end: string;
}

/**
 * Takes one use for a signed-in free user, atomically in the database (consume_usage). Plus users
 * and any database trouble (error, no answer within 3 s, or a client without rpc) go ahead.
 */
export async function reserveUsage(
  auth: AuthenticatedSupabase,
  feature: MeteredFeature,
  options: { now?: Date; fetchImpl?: typeof fetch } = {}
): Promise<UsageReservation> {
  const now = options.now ?? new Date();
  try {
    if (await isPlusUser(auth.supabase, auth.userId, { now, fetchImpl: options.fetchImpl })) {
      return { status: 'plus' };
    }

    const limit = FREE_LIMITS[feature];
    const { data, error } = await withTimeout(
      auth.supabase.rpc('consume_usage', {
        p_user_id: auth.userId,
        p_feature: feature,
        p_limit: limit,
        p_now: now.toISOString(),
      }),
      'consume_usage'
    );
    if (error) throw error;
    const row = (Array.isArray(data) ? data[0] : data) as ConsumeRow | undefined;
    if (!row) return { status: 'uncounted' };

    const resetsAt = new Date(row.period_end).toISOString();
    return row.allowed
      ? { status: 'reserved', feature, used: row.used, limit, resetsAt }
      : { status: 'limited', feature, used: row.used, limit, resetsAt };
  } catch (err) {
    console.error('[usage] counting unavailable, going ahead uncounted', err);
    return { status: 'uncounted' };
  }
}

/** Gives the use back when the answer failed. Best effort, 3 s limit. */
export async function releaseUsage(auth: AuthenticatedSupabase, reservation: UsageReservation): Promise<void> {
  if (reservation.status !== 'reserved') return;
  try {
    const { error } = await withTimeout(
      auth.supabase.rpc('release_usage', { p_user_id: auth.userId, p_feature: reservation.feature }),
      'release_usage'
    );
    if (error) console.error('[usage] release error', error.message);
  } catch (err) {
    console.error('[usage] release error', err);
  }
}

export function limitReachedResponse(reservation: Extract<UsageReservation, { status: 'limited' }>): Response {
  return Response.json(
    {
      error: `You've used your ${reservation.limit} free ${FEATURE_NOUN[reservation.feature]} for this period. Upgrade to Plus for unlimited access.`,
      code: 'usage_limit_reached',
      feature: reservation.feature,
      limit: reservation.limit,
      used: reservation.used,
      resetsAt: reservation.resetsAt,
    },
    { status: 429 }
  );
}

export interface UsageSummary {
  plus: boolean;
  ask: { used: number; limit: number; remaining: number | null };
  muhurat: { used: number; limit: number; remaining: number | null };
  periodStart: string | null;
  resetsAt: string | null;
}

/** What the usage route reports, matching what the next 429 would say. Throws when the database fails. */
export async function getUsageSummary(
  supabase: SupabaseClient,
  userId: string,
  options: { now?: Date; fetchImpl?: typeof fetch } = {}
): Promise<UsageSummary> {
  const now = options.now ?? new Date();
  const plus = await isPlusUser(supabase, userId, { now, fetchImpl: options.fetchImpl });

  const { data, error } = await withTimeout(
    supabase.from('usage_counters').select('period_start, ask_count, muhurat_count').eq('user_id', userId).maybeSingle(),
    'usage_counters read'
  );
  if (error) throw error;

  const row = data as { period_start: string; ask_count: number; muhurat_count: number } | null;
  const periodStart = row ? new Date(row.period_start) : null;
  const periodEnd = periodStart ? new Date(periodStart.getTime() + USAGE_PERIOD_DAYS * 86400000) : null;
  const active = periodEnd !== null && now.getTime() < periodEnd.getTime();

  const entry = (feature: MeteredFeature, used: number) => ({
    used,
    limit: FREE_LIMITS[feature],
    remaining: plus ? null : Math.max(FREE_LIMITS[feature] - used, 0),
  });

  return {
    plus,
    ask: entry('ask', active && row ? row.ask_count : 0),
    muhurat: entry('muhurat', active && row ? row.muhurat_count : 0),
    periodStart: active && periodStart ? periodStart.toISOString() : null,
    resetsAt: active && periodEnd ? periodEnd.toISOString() : null,
  };
}
