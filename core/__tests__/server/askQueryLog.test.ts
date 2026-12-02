import { logAskQuery } from '@core/server/askQueryLog';
import type { AskQueryLogEntry } from '@core/types/ask';

// Phase 2: logAskQuery keeps its signature but writes one row per question to user_queries
// (instead of rewriting the user's whole jsonb array in user_ask_queries).
function buildSupabaseMock() {
  const mockInsert = jest.fn();
  const mockFrom = jest.fn(() => ({ insert: mockInsert }));
  const supabase = { from: mockFrom } as never;
  return { supabase, mockFrom, mockInsert };
}

describe('logAskQuery', () => {
  const entry: AskQueryLogEntry = {
    question: 'What is dharma?',
    topic: 'career_dharma',
    mode: 'quick',
    timestamp: '2026-07-13T10:00:00.000Z',
  };

  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('inserts the question as its own user_queries row (route ask, answered, its time)', async () => {
    const mock = buildSupabaseMock();
    mock.mockInsert.mockResolvedValueOnce({ error: null });

    await logAskQuery(mock.supabase, 'user_123', entry);

    expect(mock.mockFrom).toHaveBeenCalledWith('user_queries');
    expect(mock.mockFrom).not.toHaveBeenCalledWith('user_ask_queries');
    expect(mock.mockInsert).toHaveBeenCalledWith({
      user_id: 'user_123',
      route: 'ask',
      query_text: 'What is dharma?',
      answered: true,
      created_at: '2026-07-13T10:00:00.000Z',
    });
  });

  it('two questions at once are two inserts, so neither can be lost', async () => {
    const mock = buildSupabaseMock();
    mock.mockInsert.mockResolvedValue({ error: null });

    await Promise.all([
      logAskQuery(mock.supabase, 'user_123', entry),
      logAskQuery(mock.supabase, 'user_123', { ...entry, question: 'Explain BG 2.47' }),
    ]);

    expect(mock.mockInsert).toHaveBeenCalledTimes(2);
  });

  it('logs and does not throw when the insert fails', async () => {
    const mock = buildSupabaseMock();
    mock.mockInsert.mockResolvedValueOnce({ error: { message: 'insert failed' } });

    await expect(logAskQuery(mock.supabase, 'user_123', entry)).resolves.toBeUndefined();
    expect(errorSpy).toHaveBeenCalled();
  });

  it('does not throw when the client throws', async () => {
    const supabase = { from: () => { throw new Error('boom'); } } as never;
    await expect(logAskQuery(supabase, 'user_123', entry)).resolves.toBeUndefined();
  });
});
