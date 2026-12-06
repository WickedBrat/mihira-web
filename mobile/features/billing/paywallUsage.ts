// features/billing/paywallUsage.ts
// What the paywall sheet says about free usage: the count and when it refreshes. The server's
// numbers win (the 429 answer first, then GET /api/usage); LIMITS is only the last fallback.
import { LIMITS, type Feature } from '@/lib/usage';
import type { UsageLimitInfo } from '@/lib/usageClient';

export interface PaywallUsage {
  limit: number;
  used: number;
  resetsAt: string | null;
}

/** The parts of useUsage() the paywall reads. remaining is null when the server has not answered. */
export interface HookUsage {
  count: number;
  limit: number;
  remaining: number | null;
  resetsAt: string | null;
}

export function resolvePaywallUsage(
  feature: Feature,
  limitInfo?: UsageLimitInfo | null,
  hookUsage?: HookUsage | null,
): PaywallUsage {
  const hasServerHook = !!hookUsage && hookUsage.remaining !== null && hookUsage.limit > 0;
  // readUsageLimit() reports limit 0 when the 429 body had no numbers.
  if (limitInfo && limitInfo.limit > 0) {
    return {
      limit: limitInfo.limit,
      used: limitInfo.used,
      resetsAt: limitInfo.resetsAt ?? (hasServerHook ? hookUsage!.resetsAt : null),
    };
  }
  if (hasServerHook) {
    return { limit: hookUsage!.limit, used: hookUsage!.count, resetsAt: hookUsage!.resetsAt };
  }
  return { limit: LIMITS[feature], used: LIMITS[feature], resetsAt: limitInfo?.resetsAt ?? null };
}

/** "18 December" in the user's locale (with the year when it is not this year); null when unknown. */
export function formatResetDate(resetsAt: string | null | undefined, now: Date = new Date(), locale?: string): string | null {
  if (!resetsAt) return null;
  const date = new Date(resetsAt);
  if (Number.isNaN(date.getTime())) return null;
  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' };
  if (date.getFullYear() !== now.getFullYear()) options.year = 'numeric';
  try {
    return date.toLocaleDateString(locale, options);
  } catch {
    return null;
  }
}

export interface PaywallCopy {
  badge: string;
  title: string;
  body: string;
}

export function paywallCopy(
  mode: 'warning' | 'blocked',
  usage: PaywallUsage,
  label: string,
  labelPlural: string,
  now: Date = new Date(),
  locale?: string,
): PaywallCopy {
  const { limit } = usage;
  const resetDate = formatResetDate(usage.resetsAt, now, locale);
  const nouns = limit === 1 ? label : labelPlural;

  if (mode === 'warning') {
    return {
      badge: `1 of ${limit} left`,
      title: `1 free ${label} left`,
      body: resetDate
        ? `Use your last free ${label} now, or upgrade to Plus for unlimited access. Your free ${labelPlural} refresh on ${resetDate}.`
        : `Use your last free ${label} now, or upgrade to Plus for unlimited access across Mihira.`,
    };
  }

  const usedAll = limit === 1 ? `your free ${label}` : `all ${limit} free ${nouns}`;
  return {
    badge: `${limit} of ${limit} used`,
    title: `You’ve used ${usedAll}`,
    body: resetDate
      ? `They refresh on ${resetDate}. Upgrade to Mihira Plus for unlimited ${labelPlural} now.`
      : `They refresh with your next free period. Upgrade to Mihira Plus for unlimited ${labelPlural} now.`,
  };
}
