// The server's view of free-tier usage (GET /api/usage) and its 429 answers. Since Phase 2 the
// server counts asks and muhurats for signed-in free users; the app only displays it.

import { apiFetch } from '@/lib/apiFetch';
import { getOptionalAuthHeaders } from '@/lib/authHeaders';

export type UsageFeature = 'ask' | 'muhurat';

export interface FeatureUsage {
  used: number;
  limit: number;
  /** null for Plus (unlimited). */
  remaining: number | null;
}

export interface UsageSummary {
  plus: boolean;
  ask: FeatureUsage;
  muhurat: FeatureUsage;
  periodStart: string | null;
  resetsAt: string | null;
}

export interface UsageLimitInfo {
  feature: UsageFeature;
  limit: number;
  used: number;
  resetsAt: string | null;
  message: string;
}

/** Thrown by a request that the server refused with 429 (free limit reached). */
export class UsageLimitError extends Error {
  readonly info: UsageLimitInfo;

  constructor(info: UsageLimitInfo) {
    super(info.message);
    this.name = 'UsageLimitError';
    this.info = info;
  }
}

/** Reads a 429 response body into UsageLimitInfo; null for any other response. */
export async function readUsageLimit(response: Response, fallbackFeature: UsageFeature): Promise<UsageLimitInfo | null> {
  if (response.status !== 429) return null;
  const body = (await response.json().catch(() => ({}))) as Partial<UsageLimitInfo> & { error?: string };
  return {
    feature: body.feature === 'ask' || body.feature === 'muhurat' ? body.feature : fallbackFeature,
    limit: typeof body.limit === 'number' ? body.limit : 0,
    used: typeof body.used === 'number' ? body.used : 0,
    resetsAt: typeof body.resetsAt === 'string' ? body.resetsAt : null,
    message: body.error ?? "You've reached your free limit for this period.",
  };
}

/** The signed-in user's usage, or null when signed out or the server can't say. */
export async function fetchUsage(): Promise<UsageSummary | null> {
  const authHeaders = await getOptionalAuthHeaders();
  if (!authHeaders.Authorization) return null;
  try {
    const response = await apiFetch('/api/usage', { method: 'GET', headers: authHeaders, timeoutMs: 8000 });
    if (!response.ok) return null;
    return (await response.json()) as UsageSummary;
  } catch {
    return null;
  }
}
