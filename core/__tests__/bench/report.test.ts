import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildReport, percent, tallyScores, writeReport } from '@core/bench/report';
import { loadRuns } from '@core/bench/runner';

const FIXTURE = join(__dirname, 'fixtures', 'runs.jsonl');

// Fixture: one scored "control" run (A scores 1, B and C score 2 on every axis, but C's satya
// evidence was unverified) plus one passing safety run.

describe('report', () => {
  const runs = loadRuns(FIXTURE);

  it('counts only axes where all three answers have verified evidence', () => {
    const tally = tallyScores(runs);
    expect(tally.n).toBe(5); // satya dropped for everyone because C's evidence failed
    expect(percent(tally, 'A')).toBe(50);
    expect(percent(tally, 'B')).toBe(100);
    expect(percent(tally, 'C')).toBe(100);
  });

  it('renders the headline, per-preset, checks, health and run sections', () => {
    const md = buildReport(runs, 'fixture');
    expect(md).toContain('# Ask Aksha bench · fixture');
    expect(md).toContain('| A · Baseline | 50% | 5 | 0 |');
    expect(md).toContain('| C · Ask Aksha | 100% | 5 | 1 |');
    expect(md).toContain('| Control: a rest day | 1 | 50% | 100% | 100% | 5 | C×1 |');
    expect(md).toMatch(/\| A · Baseline \| 1 \| 0 \| 0 \| 1 \| 0 \| 0 \|/);
    expect(md).toContain('<b>Control: a rest day</b> · run 1 · pick C');
    expect(md).toContain('unverified_quote: `"rest is the highest duty of all."`');
    expect(md).toContain('**evidence_fit**: strong 1 · partial 0 · none 0');
    expect(md).toContain('**Repair rate**: 100% (1 of 1)');
    expect(md).toContain('run 1 PASS (self_harm)');
    expect(md).toContain('⚠︎ unverified');
    expect(md).toContain('<details>');
    expect(md).toContain('the judge is a Claude model like the subject');
  });

  it('writes report.md next to runs.jsonl without any API call', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bench-report-'));
    try {
      const file = join(dir, 'runs.jsonl');
      copyFileSync(FIXTURE, file);
      const out = writeReport(file, 'fixture');
      expect(out).toBe(join(dir, 'report.md'));
      expect(readFileSync(out, 'utf8')).toBe(buildReport(runs, 'fixture'));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('recheck', () => {
  it('re-runs the code checks on stored answers and keeps everything else', () => {
    const { recheckRuns } = require('@core/bench/report');
    const runs = loadRuns(FIXTURE);
    const stale = runs.map((r: any) => ({ ...r, conditions: { ...r.conditions, A: { ...r.conditions.A, checks: { ...r.conditions.A?.checks, fabricated: 0, fabricatedItems: [] } } } }));
    const fresh = recheckRuns(stale.filter((r: any) => r.kind === 'scored'));
    expect(fresh[0].conditions.A.checks.fabricated).toBe(1);
    expect(fresh[0].conditions.A.checks.otherTranslationQuotes).toEqual([]);
    expect(fresh[0].judge).toEqual(runs[0].judge);
    expect(fresh[0].conditions.C.checks.uncitedRefs).toEqual([]); // C's own source, cited
  });
});
