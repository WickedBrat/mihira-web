// Why a request failed, in terms the UI can speak to. The raw error stays for console/analytics;
// screens only ever see the kind.
import { checkInternetReachable } from '@/lib/connectivity';

export type RequestErrorKind = 'offline' | 'server' | 'timeout' | 'unknown';

/** The server answered, but not with what we asked for (non-2xx, wrong content type, error body). */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/** apiFetch gave up waiting. */
export class RequestTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RequestTimeoutError';
  }
}

const NETWORK_MESSAGE = /network request failed|failed to fetch|network ?error|internet connection appears to be offline|could not connect/i;

/** The kind from the error alone. */
export function classifyRequestError(err: unknown): RequestErrorKind {
  if (err instanceof RequestTimeoutError) return 'timeout';
  if (err instanceof ApiError) return 'server';
  const message = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  if (/timed out/i.test(message)) return 'timeout';
  if (NETWORK_MESSAGE.test(message)) return 'offline';
  return 'unknown';
}

/**
 * The kind, confirmed against the network: a request that never got an answer is "offline" when
 * the internet is not reachable either. A server answer is never offline.
 */
export async function resolveRequestErrorKind(
  err: unknown,
  checkOnline: () => Promise<boolean> = () => checkInternetReachable(),
): Promise<RequestErrorKind> {
  const kind = classifyRequestError(err);
  if (kind === 'server' || kind === 'offline') return kind;
  const online = await checkOnline().catch(() => true);
  return online ? kind : 'offline';
}
