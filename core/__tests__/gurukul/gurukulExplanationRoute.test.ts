import { buildExplanationPrompt, handleGurukulExplanationRequest } from '@core/server/routes/gurukulExplanation';
import { gurukulBundle } from '@core/gurukul/catalog';

const EXPLANATION = { summary: 'Speak what is true and kind.', explanation: 'First paragraph.\n\nSecond paragraph.' };

function fakeClient(stored: unknown) {
  let row: unknown = stored === undefined ? null : { explanation: stored };
  const upsert = jest.fn(async (value: { explanation: unknown }) => {
    if (!row) row = { explanation: value.explanation };
    return { error: null };
  });
  const client = {
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: row, error: null }) }) }),
      upsert,
    }),
  };
  return { client: () => client as never, upsert };
}

describe('Gurukul explanation route (generated once, cached on the server)', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
  afterEach(() => (console.error as jest.Mock).mockRestore());

  it('404 for anything that is not a lesson passage', async () => {
    const generate = jest.fn();
    expect((await handleGurukulExplanationRequest('gita-1-1', { generate, client: fakeClient(undefined).client })).status).toBe(404);
    expect((await handleGurukulExplanationRequest(undefined, { generate })).status).toBe(404);
    expect(generate).not.toHaveBeenCalled();
  });

  it('returns the cached explanation without calling Claude', async () => {
    const generate = jest.fn();
    const response = await handleGurukulExplanationRequest('gita-17-15', { generate, client: fakeClient(EXPLANATION).client });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ explanation: EXPLANATION, source: 'database' });
    expect(generate).not.toHaveBeenCalled();
  });

  it('generates once, stores it, and serves the stored copy afterwards', async () => {
    const generate = jest.fn().mockResolvedValue(JSON.stringify(EXPLANATION));
    const fake = fakeClient(undefined);
    const first = await handleGurukulExplanationRequest('gita-17-15', { generate, client: fake.client });
    await expect(first.json()).resolves.toEqual({ explanation: EXPLANATION, source: 'llm_and_database' });
    expect(fake.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ passage_id: 'gita-17-15', explanation: EXPLANATION }),
      { onConflict: 'passage_id', ignoreDuplicates: true }
    );
    const second = await handleGurukulExplanationRequest('gita-17-15', { generate, client: fake.client });
    await expect(second.json()).resolves.toMatchObject({ source: 'database' });
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it('502 on unusable model output, and nothing is stored', async () => {
    const fake = fakeClient(undefined);
    const response = await handleGurukulExplanationRequest('gita-17-15', { generate: jest.fn().mockResolvedValue('not json'), client: fake.client });
    expect(response.status).toBe(502);
    expect(fake.upsert).not.toHaveBeenCalled();
  });

  it('prompts with only this passage, its lesson and course', () => {
    const prompt = buildExplanationPrompt(gurukulBundle.passages['gita-17-15'], 'Words that do no harm', 'Relationships');
    expect(prompt).toContain('Bhagavad Gita 17.15');
    expect(prompt).toContain('Words that do no harm');
    expect(prompt).toContain('Relationships');
  });
});
