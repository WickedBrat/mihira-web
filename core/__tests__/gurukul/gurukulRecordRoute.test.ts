jest.mock('@core/server/auth', () => ({ getAuthenticatedSupabaseClient: jest.fn() }));

import { getAuthenticatedSupabaseClient } from '@core/server/auth';
import { handleGurukulRecordRequest, validateGurukulRecordRequest } from '@core/server/routes/gurukulRecord';
import { catalogForServer } from '@core/gurukul/catalog';

const USER_A = 'aaaaaaaa-1111-4111-8111-111111111111';
const done = {
  lessonId: 'relationships-1',
  courseId: 'relationships',
  completedAt: '2026-12-01T10:00:00.000Z',
  reflection: 'I will speak more gently.',
  reflectionAt: '2026-12-01T10:00:00.000Z',
};

function post(body: unknown, signedIn = true) {
  return new Request('http://localhost/api/gurukul/progress', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(signedIn ? { authorization: 'Bearer t' } : {}) },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('Gurukul progress route', () => {
  let rpc: jest.Mock;

  beforeEach(() => {
    rpc = jest.fn().mockResolvedValue({
      data: { lessons: [done], badges: [{ id: 'lesson:relationships-1', kind: 'lesson', earnedAt: '2026-12-01T10:00:01Z' }], vowKept: false, deferred: [] },
      error: null,
    });
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue({ userId: USER_A, supabase: { rpc } });
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => (console.error as jest.Mock).mockRestore());

  it('401 without a bearer token', async () => {
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue(null);
    expect((await handleGurukulRecordRequest(post({ completions: [done] }, false))).status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("records for the token's user with the server's catalog; the course comes from the catalog, not the phone", async () => {
    const response = await handleGurukulRecordRequest(post({ userId: 'someone-else', completions: [{ ...done, courseId: 'money' }] }));
    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith('gurukul_record', {
      p_user_id: USER_A,
      p_completions: [done],
      p_courses: catalogForServer(),
    });
    await expect(response.json()).resolves.toMatchObject({ badges: [{ id: 'lesson:relationships-1' }], vowKept: false, deferred: [] });
  });

  it('an empty body just reads the account copy', async () => {
    await handleGurukulRecordRequest(post(''));
    expect(rpc).toHaveBeenCalledWith('gurukul_record', expect.objectContaining({ p_completions: [] }));
  });

  it.each([
    ['unknown lesson', { completions: [{ ...done, lessonId: 'nope' }] }],
    ['no reflection', { completions: [{ ...done, reflection: '' }] }],
    ['too short a reflection', { completions: [{ ...done, reflection: 'ok fine' }] }],
    ['bad completedAt', { completions: [{ ...done, completedAt: 'today' }] }],
    ['completions not a list', { completions: {} }],
    ['array body', []],
  ])('400 for %s', async (_label, body) => {
    expect((await handleGurukulRecordRequest(post(body))).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('400 for invalid JSON, 503 when the database fails', async () => {
    expect((await handleGurukulRecordRequest(post('{nope'))).status).toBe(400);
    rpc.mockResolvedValueOnce({ data: null, error: new Error('down') });
    expect((await handleGurukulRecordRequest(post({ completions: [done] }))).status).toBe(503);
  });

  it('trims the reflection it stores', () => {
    const result = validateGurukulRecordRequest({ completions: [{ ...done, reflection: '  I will listen first.  ' }] });
    expect(result).toEqual({ ok: true, completions: [{ ...done, reflection: 'I will listen first.' }] });
  });
});
