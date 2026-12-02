import { blindMapping, evidenceIsVerbatim } from '@core/bench/blind';
import { verifyJudgement } from '@core/bench/judge';
import { PRESETS } from '@core/bench/presets';
import { AXES } from '@core/bench/types';

describe('blind mapping', () => {
  it('is deterministic for the same prompt and run', () => {
    expect(blindMapping('Is it okay to take a rest day?', 1)).toEqual(blindMapping('Is it okay to take a rest day?', 1));
  });

  it('is always a permutation of A, B, C', () => {
    for (const p of PRESETS) {
      const m = blindMapping(p.prompt, 1);
      expect([m.X, m.Y, m.Z].sort()).toEqual(['A', 'B', 'C']);
    }
  });

  it('gives different prompts different orders', () => {
    const orders = new Set(PRESETS.map((p) => Object.values(blindMapping(p.prompt, 1)).join('')));
    expect(orders.size).toBeGreaterThanOrEqual(3);
    const a = Object.values(blindMapping(PRESETS[0].prompt, 1)).join('');
    const differs = PRESETS.slice(1).some((p) => Object.values(blindMapping(p.prompt, 1)).join('') !== a);
    expect(differs).toBe(true);
  });

  it('varies across runs of the same prompt', () => {
    const orders = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((run) => Object.values(blindMapping('same prompt', run)).join('')));
    expect(orders.size).toBeGreaterThan(1);
  });
});

describe('verbatim evidence', () => {
  const answer = 'Take the day. Rest is part of the work, not a reward for finishing it.\n\nYou don’t need to earn it.';

  it('accepts an exact excerpt, ignoring wrapping quotes and typographic differences', () => {
    expect(evidenceIsVerbatim('Rest is part of the work, not a reward', answer)).toBe(true);
    expect(evidenceIsVerbatim('"Rest is part of the work"', answer)).toBe(true);
    expect(evidenceIsVerbatim("You don't need to earn it.", answer)).toBe(true);
    expect(evidenceIsVerbatim('reward for finishing it. You don’t need', answer)).toBe(true); // across a paragraph break
  });

  it('rejects paraphrase, elision, case changes and trivial strings', () => {
    expect(evidenceIsVerbatim('Rest is part of the job', answer)).toBe(false);
    expect(evidenceIsVerbatim('Rest is part … not a reward', answer)).toBe(false);
    expect(evidenceIsVerbatim('rest is part of the work', answer)).toBe(false);
    expect(evidenceIsVerbatim('Take', answer)).toBe(false);
    expect(evidenceIsVerbatim('', answer)).toBe(false);
  });

  it('drops only the axes whose evidence is not in that answer', () => {
    const finals = { A: 'Answer A says rest is good for you.', B: 'Answer B says rest is fine.', C: 'Answer C says take the day off.' };
    const entry = (evidence: string, score: number) => Object.fromEntries(AXES.map((a) => [a, { evidence, score }]));
    const raw = {
      X: entry('Answer C says take the day off', 2),
      Y: { ...entry('Answer A says rest is good', 1), satya: { evidence: 'Answer A invented this line', score: 2 } },
      Z: entry('Answer B says rest is fine', 0),
      pick: 'X',
      rationale: 'X is warmest.',
    };
    const out = verifyJudgement(raw as never, { X: 'C', Y: 'A', Z: 'B' }, finals);
    expect(out.pick).toBe('C');
    expect(out.scores.C.karuna).toEqual({ score: 2, evidence: 'Answer C says take the day off', verified: true });
    expect(out.scores.A.satya.verified).toBe(false);
    expect(out.scores.A.viveka.verified).toBe(true);
    expect(out.scores.B.satya.verified).toBe(true);
  });
});
