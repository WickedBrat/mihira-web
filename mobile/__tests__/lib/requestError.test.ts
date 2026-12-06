import {
  ApiError,
  RequestTimeoutError,
  classifyRequestError,
  resolveRequestErrorKind,
} from '@/lib/requestError';

jest.mock('@/lib/connectivity', () => ({ checkInternetReachable: jest.fn(() => Promise.resolve(true)) }));

const online = () => Promise.resolve(true);
const offline = () => Promise.resolve(false);

describe('classifyRequestError', () => {
  it('reads the kind from the error', () => {
    expect(classifyRequestError(new ApiError('Daily API failed with status 500', 500))).toBe('server');
    expect(classifyRequestError(new RequestTimeoutError('Request timed out after 20s: x'))).toBe('timeout');
    expect(classifyRequestError(new TypeError('Network request failed'))).toBe('offline');
    expect(classifyRequestError(new Error('boom'))).toBe('unknown');
    expect(classifyRequestError(undefined)).toBe('unknown');
  });
});

describe('resolveRequestErrorKind', () => {
  it('a server answer is never offline', async () => {
    await expect(resolveRequestErrorKind(new ApiError('500', 500), offline)).resolves.toBe('server');
  });

  it('an unknown or timed-out request is offline when the internet is unreachable', async () => {
    await expect(resolveRequestErrorKind(new Error('boom'), offline)).resolves.toBe('offline');
    await expect(resolveRequestErrorKind(new RequestTimeoutError('timed out'), offline)).resolves.toBe('offline');
  });

  it('keeps the kind when the internet is reachable', async () => {
    await expect(resolveRequestErrorKind(new RequestTimeoutError('timed out'), online)).resolves.toBe('timeout');
    await expect(resolveRequestErrorKind(new Error('boom'), online)).resolves.toBe('unknown');
  });

  it('a failing reachability check does not claim offline', async () => {
    await expect(resolveRequestErrorKind(new Error('boom'), () => Promise.reject(new Error('x')))).resolves.toBe('unknown');
  });
});
