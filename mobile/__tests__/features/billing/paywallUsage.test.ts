import { formatResetDate, paywallCopy, resolvePaywallUsage } from '@/features/billing/paywallUsage';
import { LIMITS } from '@/lib/usage';

jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/usageClient', () => ({ fetchUsage: jest.fn() }));

const now = new Date('2026-12-04T10:00:00Z');

describe('resolvePaywallUsage', () => {
  it('prefers the 429 info', () => {
    const usage = resolvePaywallUsage(
      'ask',
      { feature: 'ask', limit: 3, used: 3, resetsAt: '2026-12-18T00:00:00Z', message: 'limit' },
      { count: 1, limit: 5, remaining: 4, resetsAt: '2026-12-20T00:00:00Z' },
    );
    expect(usage).toEqual({ limit: 3, used: 3, resetsAt: '2026-12-18T00:00:00Z' });
  });

  it('takes the reset date from useUsage when the 429 has none', () => {
    const usage = resolvePaywallUsage(
      'ask',
      { feature: 'ask', limit: 3, used: 3, resetsAt: null, message: 'limit' },
      { count: 3, limit: 3, remaining: 0, resetsAt: '2026-12-20T00:00:00Z' },
    );
    expect(usage.resetsAt).toBe('2026-12-20T00:00:00Z');
  });

  it('falls back to useUsage when the 429 body had no numbers', () => {
    const usage = resolvePaywallUsage(
      'muhurat',
      { feature: 'muhurat', limit: 0, used: 0, resetsAt: null, message: 'limit' },
      { count: 4, limit: 4, remaining: 0, resetsAt: '2026-12-18T00:00:00Z' },
    );
    expect(usage).toEqual({ limit: 4, used: 4, resetsAt: '2026-12-18T00:00:00Z' });
  });

  it('ignores useUsage before the server has answered', () => {
    const usage = resolvePaywallUsage('muhurat', null, { count: 0, limit: 3, remaining: null, resetsAt: null });
    expect(usage).toEqual({ limit: LIMITS.muhurat, used: LIMITS.muhurat, resetsAt: null });
  });

  it('falls back to LIMITS with no usage data at all', () => {
    expect(resolvePaywallUsage('ask')).toEqual({ limit: LIMITS.ask, used: LIMITS.ask, resetsAt: null });
  });
});

describe('formatResetDate', () => {
  it('formats a date in the given locale without the year when it is this year', () => {
    expect(formatResetDate('2026-12-18T12:00:00Z', now, 'en-GB')).toBe('18 December');
  });

  it('adds the year when the reset falls in another year', () => {
    expect(formatResetDate('2027-01-03T12:00:00Z', now, 'en-GB')).toBe('3 January 2027');
  });

  it('returns null for a missing or invalid date', () => {
    expect(formatResetDate(null, now)).toBeNull();
    expect(formatResetDate('not a date', now)).toBeNull();
  });
});

describe('paywallCopy', () => {
  it('blocked: shows the count and the reset date', () => {
    const copy = paywallCopy(
      'blocked',
      { limit: 3, used: 3, resetsAt: '2026-12-18T12:00:00Z' },
      'Guidance session',
      'Guidance sessions',
      now,
      'en-GB',
    );
    expect(copy.badge).toBe('3 of 3 used');
    expect(copy.title).toBe('You’ve used all 3 free Guidance sessions');
    expect(copy.body).toContain('They refresh on 18 December.');
  });

  it('blocked: reads well without a reset date', () => {
    const copy = paywallCopy('blocked', { limit: 3, used: 3, resetsAt: null }, 'Guidance session', 'Guidance sessions', now);
    expect(copy.body).toContain('They refresh with your next free period.');
    expect(copy.body).not.toContain('null');
  });

  it('blocked: uses the singular label for a limit of 1', () => {
    const copy = paywallCopy('blocked', { limit: 1, used: 1, resetsAt: null }, 'Guidance session', 'Guidance sessions', now);
    expect(copy.title).toBe('You’ve used your free Guidance session');
  });

  it('warning: shows how many are left', () => {
    const copy = paywallCopy(
      'warning',
      { limit: 3, used: 2, resetsAt: '2026-12-18T12:00:00Z' },
      'Sacred Timing reading',
      'Sacred Timing readings',
      now,
      'en-GB',
    );
    expect(copy.badge).toBe('1 of 3 left');
    expect(copy.title).toBe('1 free Sacred Timing reading left');
    expect(copy.body).toContain('refresh on 18 December');
  });
});
