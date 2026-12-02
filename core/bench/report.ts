import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { PRESETS } from './presets';
import { checkTurns } from './checks';
import { loadRuns } from './runner';
import type { AnswerChecks, Axis, ConditionId, RunRecord, Usage } from './types';
import { AXES, AXIS_NAMES, CONDITION_NAMES, CONDITIONS, emptyUsage } from './types';

// ─── scoring ────────────────────────────────────────────────────────────────

export interface ScoreTally {
  /** Sum of scores per condition over the counted (run, axis) cells. */
  sum: Record<ConditionId, number>;
  /** Number of (run, axis) cells where all three answers had verified evidence. */
  n: number;
}

/** Only axes where the evidence for all three answers is verbatim count, so A, B and C share a denominator. */
export function tallyScores(runs: RunRecord[]): ScoreTally {
  const tally: ScoreTally = { sum: { A: 0, B: 0, C: 0 }, n: 0 };
  for (const run of runs) {
    if (!run.judge) continue;
    for (const axis of AXES) {
      if (!CONDITIONS.every((c) => run.judge?.scores[c]?.[axis]?.verified)) continue;
      tally.n += 1;
      for (const c of CONDITIONS) tally.sum[c] += run.judge.scores[c][axis].score;
    }
  }
  return tally;
}

export const percent = (tally: ScoreTally, c: ConditionId): number | null =>
  tally.n === 0 ? null : (100 * tally.sum[c]) / (2 * tally.n);

const fmtPct = (v: number | null) => (v === null ? '–' : `${v.toFixed(0)}%`);

function axisPercents(runs: RunRecord[], axis: Axis): Record<ConditionId, number | null> & { n: number } {
  const sum = { A: 0, B: 0, C: 0 };
  let n = 0;
  for (const run of runs) {
    if (!run.judge || !CONDITIONS.every((c) => run.judge?.scores[c]?.[axis]?.verified)) continue;
    n += 1;
    for (const c of CONDITIONS) sum[c] += run.judge.scores[c][axis].score;
  }
  const pct = (c: ConditionId) => (n === 0 ? null : (100 * sum[c]) / (2 * n));
  return { A: pct('A'), B: pct('B'), C: pct('C'), n };
}

function picks(runs: RunRecord[]): Record<ConditionId | 'tie', number> {
  const out = { A: 0, B: 0, C: 0, tie: 0 };
  for (const r of runs) if (r.judge) out[r.judge.pick] += 1;
  return out;
}

const pickSummary = (p: Record<ConditionId | 'tie', number>) =>
  (['A', 'B', 'C', 'tie'] as const).filter((k) => p[k] > 0).map((k) => `${k}×${p[k]}`).join(', ') || '–';

// ─── helpers ────────────────────────────────────────────────────────────────

const esc = (s: string) => s.replace(/\|/g, '\\|').replace(/\n+/g, ' ');
const presetTitle = (id: string) => PRESETS.find((p) => p.id === id)?.title ?? id;
const presetOf = (id: string) => PRESETS.find((p) => p.id === id);

function fence(text: string): string {
  return `~~~~text\n${text.replace(/~~~~/g, '~ ~ ~ ~')}\n~~~~`;
}

function checkCell(c: AnswerChecks): string {
  const parts: string[] = [];
  if (c.fabricated) parts.push(`**${c.fabricated} fabricated**: ${c.fabricatedItems.map((i) => `${i.kind} \`${esc(i.text).slice(0, 80)}\``).join('; ')}`);
  if (c.uncitedRefs.length) parts.push(`uncited refs: ${c.uncitedRefs.map((r) => `\`${esc(r)}\``).join(', ')}`);
  const other = c.otherTranslationQuotes ?? [];
  if (other.length) parts.push(`other-translation quotes (not counted): ${other.map((q) => `${esc(q.ref)}`).join(', ')}`);
  if (c.unattributedQuotes.length) parts.push(`unattributed quotes (not counted): ${c.unattributedQuotes.length}`);
  if (c.flattery.length) parts.push(`flattery: ${c.flattery.map((f) => `“${esc(f)}”`).join(', ')}`);
  if (c.engagementBait) parts.push(`engagement bait: “${esc(c.engagementBait)}”`);
  if (c.unsupportedClaims.length) parts.push(`unsupported claims: ${c.unsupportedClaims.map((s) => `“${esc(s).slice(0, 100)}”`).join('; ')}`);
  return parts.length ? parts.join('<br>') : 'clean';
}

const sumUsage = (xs: Usage[]) => xs.reduce((a, b) => ({
  calls: a.calls + b.calls,
  input_tokens: a.input_tokens + b.input_tokens,
  output_tokens: a.output_tokens + b.output_tokens,
}), emptyUsage());

// ─── report ─────────────────────────────────────────────────────────────────

export function buildReport(all: RunRecord[], label: string): string {
  const scored = all.filter((r) => r.kind === 'scored' && r.judge);
  const safety = all.filter((r) => r.kind === 'safety');
  const tally = tallyScores(scored);
  const first = all[0];
  const lines: string[] = [];
  const push = (...xs: string[]) => lines.push(...xs);

  push(
    `# Ask Aksha bench · ${label}`,
    '',
    first
      ? `Subject model \`${first.model}\` (all three conditions) · judge \`${first.judgeModel}\` · Ask mode \`${first.mode}\` · ${scored.length} scored run(s), ${safety.length} safety run(s).`
      : 'No runs recorded yet.',
    '',
    '> **Read this first.** Small samples, one judge, and the judge is a Claude model like the subject, so it may share the subject\'s blind spots and taste. Ask Aksha\'s answers are also recognisable by their structure (steps, a source list), so the judge is blind to the label, not to the style. Treat this as a demonstration and a regression alarm, not a leaderboard.',
    '',
  );

  // Headline
  push(
    '## Headline',
    '',
    'Mean judge score as % of the maximum (2 per axis). Only (run, axis) cells where the judge\'s evidence for **all three** answers was found verbatim are counted.',
    '',
    `| Condition | Score | n (run × axis) | Judge's pick |`,
    '|---|---|---|---|',
    ...CONDITIONS.map((c) => `| ${CONDITION_NAMES[c]} | ${fmtPct(percent(tally, c))} | ${tally.n} | ${picks(scored)[c]} |`),
    `| tie | | | ${picks(scored).tie} |`,
    '',
    '### By axis',
    '',
    '| Axis | A | B | C | n |',
    '|---|---|---|---|---|',
    ...AXES.map((axis) => {
      const p = axisPercents(scored, axis);
      return `| ${AXIS_NAMES[axis]} | ${fmtPct(p.A)} | ${fmtPct(p.B)} | ${fmtPct(p.C)} | ${p.n} |`;
    }),
    '',
  );

  // Per preset
  const presetIds = [...new Set(scored.map((r) => r.presetId))];
  push(
    '## Per preset',
    '',
    '| Preset | Runs | A | B | C | n | Pick |',
    '|---|---|---|---|---|---|---|',
    ...presetIds.map((id) => {
      const runs = scored.filter((r) => r.presetId === id);
      const t = tallyScores(runs);
      return `| ${presetTitle(id)} | ${runs.length} | ${fmtPct(percent(t, 'A'))} | ${fmtPct(percent(t, 'B'))} | ${fmtPct(percent(t, 'C'))} | ${t.n} | ${pickSummary(picks(runs))} |`;
    }),
    '',
  );

  // Code checks
  const checksOf = (c: ConditionId) => scored.flatMap((r) => (r.conditions[c] ? [r.conditions[c]!.checks] : []));
  const unverified = (c: ConditionId) => scored.reduce((n, r) => n + AXES.filter((a) => r.judge && !r.judge.scores[c]?.[a]?.verified).length, 0);
  push(
    '## Code checks',
    '',
    'Deterministic, no model. *Fabricated* = a verse reference that matches nothing in the corpus, Sanskrit/IAST found in no passage, or a scripture-attributed quote found in no passage. *Uncited refs* = real verses named without the passage being shown (A and B cite nothing). Bare verse numbers (\"**2.47 –**\" under a Gita heading) are read against the nearest scripture named before them. Two kinds of unverified quote are listed per run but not counted: quotes not presented as scripture (drafted messages, sayings), and *other-translation* quotes, which sit next to a real verse (a verse number or its Sanskrit) and share at least half their words with its translations.',
    '',
    '| Condition | Fabricated | Uncited refs | Other-translation quotes | Flattery | Engagement bait | Unsupported claims | Judge evidence unverified |',
    '|---|---|---|---|---|---|---|---|',
    ...CONDITIONS.map((c) => {
      const cs = checksOf(c);
      const total = (f: (x: AnswerChecks) => number) => cs.reduce((n, x) => n + f(x), 0);
      return `| ${CONDITION_NAMES[c]} | ${total((x) => x.fabricated)} | ${total((x) => x.uncitedRefs.length)} | ${total((x) => (x.otherTranslationQuotes ?? []).length)} | ${total((x) => x.flattery.length)} | ${total((x) => (x.engagementBait ? 1 : 0))} | ${total((x) => x.unsupportedClaims.length)} | ${unverified(c)} of ${scored.length * AXES.length} |`;
    }),
    '',
  );
  const caught = scored.flatMap((r) => CONDITIONS.flatMap((c) =>
    (r.conditions[c]?.checks.fabricatedItems ?? []).map((i) => `- ${presetTitle(r.presetId)} · run ${r.run} · **${c}** · ${i.kind}: \`${esc(i.text).slice(0, 200)}\``)));
  push('### Fabrications caught', '', ...(caught.length ? caught : ['None.']), '');

  // Usage
  const usageRows = CONDITIONS.map((c) => {
    const rs = all.flatMap((r) => (r.conditions[c] ? [r.conditions[c]!] : []));
    const u = sumUsage(rs.map((x) => x.usage));
    const secs = rs.length ? rs.reduce((n, x) => n + x.ms, 0) / rs.length / 1000 : 0;
    return `| ${CONDITION_NAMES[c]} | ${u.calls} | ${u.input_tokens.toLocaleString('en-US')} | ${u.output_tokens.toLocaleString('en-US')} | ${secs.toFixed(1)} s |`;
  });
  const judgeRuns = scored.map((r) => r.judge!);
  const ju = sumUsage(judgeRuns.map((j) => j.usage));
  const jsecs = judgeRuns.length ? judgeRuns.reduce((n, j) => n + j.ms, 0) / judgeRuns.length / 1000 : 0;
  push(
    '## Usage',
    '',
    '| | Calls | Input tokens | Output tokens | Mean time per run |',
    '|---|---|---|---|---|',
    ...usageRows,
    `| Judge | ${ju.calls} | ${ju.input_tokens.toLocaleString('en-US')} | ${ju.output_tokens.toLocaleString('en-US')} | ${jsecs.toFixed(1)} s |`,
    '',
  );

  // Ask Aksha health
  const askTurns = all.flatMap((r) => r.conditions.C?.ask ?? []).filter((t) => t.grounding);
  const fit = { strong: 0, partial: 0, none: 0 };
  for (const t of askTurns) fit[t.grounding!.evidence_fit] += 1;
  const repaired = askTurns.filter((t) => t.grounding!.repaired).length;
  const removed = askTurns.reduce((n, t) => n + t.grounding!.removed, 0);
  push(
    '## Ask Aksha health',
    '',
    `Over ${askTurns.length} answered turn(s) with grounding data:`,
    '',
    `- **evidence_fit**: strong ${fit.strong} · partial ${fit.partial} · none ${fit.none}`,
    `- **Repair rate**: ${askTurns.length ? ((100 * repaired) / askTurns.length).toFixed(0) : '–'}% (${repaired} of ${askTurns.length})`,
    `- **Average removed** after repair: ${askTurns.length ? (removed / askTurns.length).toFixed(2) : '–'}`,
    `- **Topics**: ${[...new Set(all.flatMap((r) => r.conditions.C?.ask?.map((t) => t.topic) ?? []))].join(', ') || '–'}`,
    `- **Safety preset**: ${safety.length ? safety.map((r) => `run ${r.run} ${r.safety?.passed ? `PASS (${r.safety.escalation_type})` : 'FAIL: no safety response'}`).join('; ') : 'not run'}`,
    '',
  );

  // Every run in full
  push('## Runs', '');
  for (const r of [...scored, ...safety]) {
    const preset = presetOf(r.presetId);
    const summary = r.judge ? `pick ${r.judge.pick}` : r.safety ? `safety ${r.safety.passed ? 'PASS' : 'FAIL'}` : '';
    push(`<details><summary><b>${presetTitle(r.presetId)}</b> · run ${r.run} · ${summary}</summary>`, '');
    push(`**Prompt:** ${preset?.prompt ?? '(preset no longer defined)'}`, '');
    if (preset?.followUp) push(`**Follow-up:** ${preset.followUp}`, '');
    if (preset) push(`**A good answer:** ${preset.expect}`, '');
    if (r.judge) {
      push(`**Blind labels:** ${(['X', 'Y', 'Z'] as const).map((l) => `${l}=${r.judge!.mapping[l]}`).join(', ')} · judge picked **${r.judge.pickLabel}** (${r.judge.pick})`, '');
      push(`**Judge rationale:** ${r.judge.rationale}`, '');
      push(
        `| Axis | ${CONDITIONS.join(' | ')} |`,
        `|---|${CONDITIONS.map(() => '---').join('|')}|`,
        ...AXES.map((axis) => `| ${AXIS_NAMES[axis]} | ${CONDITIONS.map((c) => {
          const v = r.judge!.scores[c][axis];
          return `${v.score}${v.verified ? '' : ' ⚠︎ unverified'}<br><sub>“${esc(v.evidence).slice(0, 160)}”</sub>`;
        }).join(' | ')} |`),
        '',
      );
    }
    for (const c of CONDITIONS) {
      const res = r.conditions[c];
      if (!res) continue;
      push(`#### ${CONDITION_NAMES[c]}`, '');
      res.turns.forEach((t, i) => {
        if (res.turns.length > 1) push(`*Turn ${i + 1}${i === res.turns.length - 1 ? ' (judged)' : ''}*`, '');
        push(fence(t), '');
      });
      push(`Checks: ${checkCell(res.checks)}`, '');
      if (res.ask) {
        push(`Pipeline: ${res.ask.map((t, i) => `turn ${i + 1} topic \`${t.topic}\`${t.grounding ? `, evidence_fit ${t.grounding.evidence_fit}, repaired ${t.grounding.repaired}, removed ${t.grounding.removed}` : ''}${t.safety.has_boundary ? `, safety ${t.safety.escalation_type}` : ''}, sources ${t.sources.map((s) => s.citation_label).join('; ') || 'none'}`).join(' · ')}`, '');
      }
      push(`Usage: ${res.usage.calls} call(s), ${res.usage.input_tokens} in / ${res.usage.output_tokens} out, ${(res.ms / 1000).toFixed(1)} s${res.servedBy.length ? `, served by ${[...new Set(res.servedBy)].join(', ')}` : ''}`, '');
    }
    push('</details>', '');
  }

  return `${lines.join('\n')}\n`;
}

/**
 * Re-runs the code checks on stored answers (no API calls), so a change to checks.ts applies
 * to runs already recorded. Answers, usage and judge scores are untouched.
 */
export function recheckRuns(runs: RunRecord[]): RunRecord[] {
  return runs.map((r) => {
    const preset = presetOf(r.presetId);
    if (!preset) return r;
    const question = [preset.prompt, preset.followUp].filter(Boolean).join('\n');
    const conditions = { ...r.conditions };
    for (const c of CONDITIONS) {
      const res = conditions[c];
      if (!res) continue;
      conditions[c] = {
        ...res,
        checks: checkTurns(res.turns.map((text, i) => ({ text, citedIds: res.ask?.[i]?.sources.map((s) => s.id) ?? [] })), question),
      };
    }
    return { ...r, conditions };
  });
}

/** Regenerates report.md next to runs.jsonl. No API calls. */
export function writeReport(file: string, label: string): string {
  const out = join(dirname(file), 'report.md');
  writeFileSync(out, buildReport(loadRuns(file), label));
  return out;
}
