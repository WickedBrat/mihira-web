export const SERVER_SIDE_CALL_TIMEOUT_MS = 3000;

export class TimeoutError extends Error {
  constructor(label: string, ms: number) {
    super(`${label} timed out after ${ms} ms`);
    this.name = 'TimeoutError';
  }
}

/** Resolves or rejects with `work`, or rejects with TimeoutError after `ms`. */
export function withTimeout<T>(work: PromiseLike<T>, label: string, ms: number = SERVER_SIDE_CALL_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError(label, ms)), ms);
  });
  return Promise.race([Promise.resolve(work), timeout]).finally(() => clearTimeout(timer));
}
