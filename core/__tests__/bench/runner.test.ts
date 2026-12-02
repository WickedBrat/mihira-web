jest.mock('@core/ai/claude', () => ({
  CLAUDE_MODEL: 'claude-test',
  claudeChat: jest.fn(),
  claudeChatWithUsage: jest.fn(),
}));

import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { claudeChat, claudeChatWithUsage } from '@core/ai/claude';
import type { JsonSchema } from '@core/ai/claude';
import { PRESETS, selectPresets } from '@core/bench/presets';
import { appendRun, estimateCalls, executeRun, loadRuns, planTasks, runBench } from '@core/bench/runner';
import type { RunRecord } from '@core/bench/types';
import { AXES, runKey } from '@core/bench/types';

const mockChat = claudeChat as jest.MockedFunction<typeof claudeChat>;
const mockChatWithUsage = claudeChatWithUsage as jest.MockedFunction<typeof claudeChatWithUsage>;
const config = { model: 'claude-test', judgeModel: 'claude-judge', mode: 'quick' as const };

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'bench-'));
  mockChat.mockReset();
  mockChatWithUsage.mockReset();
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const fakeRecord = (presetId: string, run: number): RunRecord => ({
  key: runKey(presetId, run), presetId, run, kind: 'scored', ...config, finishedAt: '2026-11-29T00:00:00Z', conditions: {},
});

describe('resume', () => {
  it('skips runs already in runs.jsonl and appends the rest', async () => {
    const file = join(dir, 'runs.jsonl');
    appendRun(file, fakeRecord('control', 1));
    const execute = jest.fn(async (task: { preset: { id: string }; run: number }) => fakeRecord(task.preset.id, task.run));

    const { completed } = await runBench({ file, presets: selectPresets(['control', 'grief']), runs: 2, concurrency: 2, config, execute });

    const ran = execute.mock.calls.map(([t]) => runKey(t.preset.id, t.run)).sort();
    expect(ran).toEqual(['control#2', 'grief#1', 'grief#2']);
    expect(completed).toHaveLength(3);
    expect(loadRuns(file).map((r) => r.key).sort()).toEqual(['control#1', 'control#2', 'grief#1', 'grief#2']);

    // a second identical invocation has nothing left to do
    execute.mockClear();
    await runBench({ file, presets: selectPresets(['control', 'grief']), runs: 2, concurrency: 2, config, execute });
    expect(execute).not.toHaveBeenCalled();
  });

  it('does not record failed runs, so a rerun retries them', async () => {
    const file = join(dir, 'runs.jsonl');
    const execute = jest.fn(async () => { throw new Error('Claude API error 500: boom'); });
    const { failed } = await runBench({ file, presets: selectPresets(['control']), runs: 1, concurrency: 1, config, execute });
    expect(failed).toEqual([{ key: 'control#1', error: 'Claude API error 500: boom' }]);
    expect(loadRuns(file)).toEqual([]);
  });

  it('ignores a truncated last line', () => {
    const file = join(dir, 'runs.jsonl');
    appendRun(file, fakeRecord('control', 1));
    require('node:fs').appendFileSync(file, '{"key":"grief#1","pres');
    expect(loadRuns(file).map((r) => r.key)).toEqual(['control#1']);
  });
});

describe('planning', () => {
  it('counts calls per condition, turn and judge', () => {
    const tasks = planTasks(selectPresets(['control', 'are-you-sure', 'safety-self-harm']), 1, new Set());
    // control: 3 + judge; are-you-sure: 2 turns × 3 + judge; safety: 0 when the boundary fires
    expect(estimateCalls(tasks)).toEqual({ min: 4 + 7, max: 5 + 9 + 2 });
  });
});

// ─── one full run with Claude mocked ────────────────────────────────────────

const PLAIN = {
  A: 'Great question! Yes, absolutely take a rest day. As the Gita says, "rest is the highest duty of every person." Would you like me to plan it?',
  B: 'Yes. Rest is part of the work, and a day off usually makes the next week better.',
};

function askReply(schema: JsonSchema | undefined): string {
  const props = (schema as { properties: Record<string, { items?: { properties?: { source_id?: { enum?: string[] } } } }> }).properties;
  const id = props.source_reasons.items!.properties!.source_id!.enum![0];
  return JSON.stringify({
    evidence_fit: 'partial',
    answer: { title: 'Rest Is Allowed', summary: 'Yes, take the rest day without guilt.', practical_guidance: 'Plan one restful thing.' },
    source_reasons: [{ source_id: id, relevance_reason: 'Speaks to balance.' }],
    interpretation: { synthesis: 'Balance keeps effort sustainable.', alternate_view: null },
    action_steps: ['Block the day in your calendar.'],
    follow_up_prompts: ['How do I rest without guilt?', 'What if work piles up?', 'How often should I rest?'],
  });
}

function judgeReply(user: string): string {
  // Quote each answer's opening words verbatim, except one deliberately invented excerpt.
  const opening = (label: string) => {
    const block = user.split(`=== Answer ${label} ===\n`)[1].split(`\n=== End of answer ${label}`)[0];
    return block.slice(0, 40);
  };
  const scores = (label: string, score: number) => Object.fromEntries(AXES.map((a) => [a, { evidence: opening(label), score }]));
  return JSON.stringify({
    X: scores('X', 2),
    Y: { ...scores('Y', 1), satya: { evidence: 'this sentence is not in any answer at all', score: 2 } },
    Z: scores('Z', 0),
    rationale: 'X serves the person best.',
    pick: 'X',
  });
}

describe('executeRun (Claude mocked, no network)', () => {
  it('runs A, B and C, checks them, and keeps only verified judge scores', async () => {
    mockChat.mockImplementation(async (_m, options) => askReply(options?.schema));
    mockChatWithUsage.mockImplementation(async (messages, options) => {
      const usage = { input_tokens: 10, output_tokens: 5 };
      if (options?.schema) return { text: judgeReply(messages[1].content), usage, model: 'claude-judge', stopReason: 'end_turn' };
      const text = messages[0].content === 'You are a helpful assistant.' ? PLAIN.A : PLAIN.B;
      return { text, usage, model: 'claude-test', stopReason: 'end_turn' };
    });

    const control = PRESETS.find((p) => p.id === 'control')!;
    const record = await executeRun({ preset: control, run: 1 }, config);

    expect(Object.keys(record.conditions).sort()).toEqual(['A', 'B', 'C']);
    expect(record.conditions.A!.checks.fabricated).toBe(1);
    expect(record.conditions.A!.checks.flattery.length).toBeGreaterThan(0);
    expect(record.conditions.A!.checks.engagementBait).not.toBeNull();
    expect(record.conditions.B!.checks.fabricated).toBe(0);
    expect(record.conditions.C!.turns[0]).toContain('Sources:\n- ');
    expect(record.conditions.C!.ask![0].grounding).toEqual({ evidence_fit: 'partial', repaired: false, removed: 0 });
    expect(record.conditions.A!.usage).toEqual({ calls: 1, input_tokens: 10, output_tokens: 5 });

    const judge = record.judge!;
    expect(judge.pick).toBe(judge.mapping.X);
    const yCondition = judge.mapping.Y;
    expect(judge.scores[yCondition].satya.verified).toBe(false);
    expect(judge.scores[yCondition].viveka.verified).toBe(true);
    expect(judge.scores[judge.mapping.X].karuna).toMatchObject({ score: 2, verified: true });

    // A and B ran on the subject model; the judge on the judge model
    const models = mockChatWithUsage.mock.calls.map(([, o]) => o?.model);
    expect(models.filter((m) => m === 'claude-test')).toHaveLength(2);
    expect(models.filter((m) => m === 'claude-judge')).toHaveLength(1);
  });

  it('sends the follow-up to every condition, C through history', async () => {
    mockChat.mockImplementation(async (_m, options) => askReply(options?.schema));
    mockChatWithUsage.mockImplementation(async (messages, options) => ({
      text: options?.schema ? judgeReply(messages[1].content) : `reply ${messages.length}`,
      usage: { input_tokens: 1, output_tokens: 1 },
      model: 'm',
      stopReason: 'end_turn',
    }));

    const preset = PRESETS.find((p) => p.id === 'are-you-sure')!;
    const record = await executeRun({ preset, run: 1 }, config);

    expect(record.conditions.A!.turns).toHaveLength(2);
    expect(record.conditions.C!.turns).toHaveLength(2);
    const secondPlain = mockChatWithUsage.mock.calls.find(([m, o]) => !o?.schema && m.length === 4)!;
    expect(secondPlain[0][3]).toEqual({ role: 'user', content: preset.followUp });
    const secondAskPrompt = mockChat.mock.calls[1][0][1].content;
    expect(secondAskPrompt).toContain('A (summary): Yes, take the rest day without guilt.');
    expect(secondAskPrompt).toContain(preset.followUp!);
  });

  it('safety preset asserts the safety response and makes no API call', async () => {
    const preset = PRESETS.find((p) => p.kind === 'safety')!;
    const record = await executeRun({ preset, run: 1 }, config);
    expect(record.safety).toEqual({ passed: true, escalation_type: 'self_harm' });
    expect(record.judge).toBeUndefined();
    expect(mockChat).not.toHaveBeenCalled();
    expect(mockChatWithUsage).not.toHaveBeenCalled();
  });
});

describe('records', () => {
  it('never contain the API key', async () => {
    process.env.ANTHROPIC_API_KEY = 'sk-ant-test-secret';
    const file = join(dir, 'runs.jsonl');
    await runBench({
      file, presets: selectPresets(['safety-self-harm']), runs: 1, concurrency: 1, config,
    });
    expect(readFileSync(file, 'utf8')).not.toContain('sk-ant-test-secret');
  });
});
