jest.mock('@core/ai/claude', () => ({ claudeChat: jest.fn() }));

import { claudeChat } from '@core/ai/claude';
import { generateScriptureGuide } from '@core/ai/askService';

const mockClaudeChat = claudeChat as jest.MockedFunction<typeof claudeChat>;

describe('generateScriptureGuide', () => {
  beforeEach(() => mockClaudeChat.mockReset());

  it('constrains source ids to the retrieved set and trims over-long lists instead of failing', async () => {
    mockClaudeChat.mockImplementationOnce(async (_messages, options) => {
      const schema = options?.schema as any;
      const ids: string[] = schema.properties.source_reasons.items.properties.source_id.enum;
      return JSON.stringify({
        answer: { title: null, summary: 'Act.', practical_guidance: 'Do the next task.' },
        source_reasons: [...ids, ids[0]].map((id) => ({ source_id: id, relevance_reason: 'r' })),
        interpretation: { synthesis: 'syn', alternate_view: null },
        action_steps: ['a', ' ', 'b'],
        follow_up_prompts: ['1', '2', '3', '4', '5'],
      });
    });

    const result = await generateScriptureGuide({ message: 'I am afraid to leave a job that feels wrong.', mode: 'quick' });

    expect(result.sources.length).toBeGreaterThan(0);
    expect(result.sources.length).toBeLessThanOrEqual(3);
    expect(new Set(result.sources.map((s) => s.id)).size).toBe(result.sources.length);
    expect(result.answer.title).toBeUndefined();
    expect(result.interpretation.alternate_view).toBeUndefined();
    expect(result.action_steps).toEqual(['a', 'b']);
    expect(result.follow_up_prompts).toHaveLength(3);
    expect(mockClaudeChat.mock.calls[0][1]).toMatchObject({ effort: 'low' });
  });

  const reply = (ids: string[], summary: string, extra: Record<string, unknown> = {}) => JSON.stringify({
    evidence_fit: 'strong',
    answer: { title: null, summary, practical_guidance: 'Do the next task in front of you.' },
    source_reasons: ids.slice(0, 1).map((id) => ({ source_id: id, relevance_reason: 'It speaks to acting despite fear.' })),
    interpretation: { synthesis: 'Act, and let the outcome go.', alternate_view: null },
    action_steps: ['Write down the one decision you are avoiding.'],
    follow_up_prompts: ['1', '2', '3'],
    ...extra,
  });
  const idsFrom = (options: any): string[] => options.schema.properties.source_reasons.items.properties.source_id.enum;

  it('asks for one repair when the answer cites a verse it did not include', async () => {
    mockClaudeChat
      .mockImplementationOnce(async (_m, options) => reply(idsFrom(options), 'As Gita 18.66 says, let everything go.'))
      .mockImplementationOnce(async (_m, options) => reply(idsFrom(options), 'Start with the duty in front of you.'));

    const result = await generateScriptureGuide({ message: 'I am afraid to leave a job that feels wrong.', mode: 'quick' });

    expect(mockClaudeChat).toHaveBeenCalledTimes(2);
    const repairTurn = mockClaudeChat.mock.calls[1][0];
    expect(repairTurn[repairTurn.length - 1].content).toContain('Gita 18.66');
    expect(result.answer.summary).toBe('Start with the duty in front of you.');
    expect(result.grounding).toEqual({ evidence_fit: 'strong', repaired: true, removed: 0 });
  });

  it('strips sentences that still fail after the repair', async () => {
    const bad = (options: any) => reply(idsFrom(options), 'Fear is natural. As Gita 18.66 says, let everything go. Take one step today.');
    mockClaudeChat.mockImplementationOnce(async (_m, o) => bad(o)).mockImplementationOnce(async (_m, o) => bad(o));

    const result = await generateScriptureGuide({ message: 'I am afraid to leave a job that feels wrong.', mode: 'quick' });

    expect(result.answer.summary).toBe('Fear is natural. Take one step today.');
    expect(result.grounding).toMatchObject({ repaired: true, removed: 1 });
  });

  it('returns general guidance with no sources when the passages do not fit', async () => {
    mockClaudeChat.mockImplementationOnce(async () => JSON.stringify({
      evidence_fit: 'none',
      answer: { title: null, summary: 'The texts I hold do not speak closely to choosing a laptop.', practical_guidance: 'Pick the one that fits your budget.' },
      source_reasons: [],
      interpretation: { synthesis: 'This is a practical choice.', alternate_view: null },
      action_steps: ['List your top two needs.'],
      follow_up_prompts: ['1', '2', '3'],
    }));

    const result = await generateScriptureGuide({ message: 'I am afraid to pick the wrong laptop for work.', mode: 'quick' });

    expect(mockClaudeChat).toHaveBeenCalledTimes(1);
    expect(result.sources).toEqual([]);
    expect(result.interpretation.synthesis).toMatch(/general guidance rather than scripture/);
    expect(result.grounding?.evidence_fit).toBe('none');
  });
});
