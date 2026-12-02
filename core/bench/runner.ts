import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { AskResponseMode } from '../types/ask';
import { runCondition } from './conditions';
import { runJudge } from './judge';
import type { ConditionId, ConditionResult, Preset, RunRecord } from './types';
import { CONDITIONS, runKey } from './types';

export const OUT_ROOT = join(__dirname, 'out');
export const COST_GUARD_CALLS = 30;

export interface BenchConfig {
  model: string;
  judgeModel: string;
  mode: AskResponseMode;
}

export interface Task {
  preset: Preset;
  run: number;
}

// ─── store ──────────────────────────────────────────────────────────────────

export function runsFile(label: string, root = OUT_ROOT): string {
  return join(root, label, 'runs.jsonl');
}

export function loadRuns(file: string): RunRecord[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim())
    .flatMap((line) => {
      try {
        return [JSON.parse(line) as RunRecord];
      } catch {
        return []; // a line cut short by an interrupted write is simply redone
      }
    });
}

export function appendRun(file: string, record: RunRecord): void {
  mkdirSync(dirname(file), { recursive: true });
  appendFileSync(file, `${JSON.stringify(record)}\n`);
}

/** --fresh: set the old runs aside rather than deleting them. */
export function archiveRuns(file: string): string | null {
  if (!existsSync(file)) return null;
  const archived = file.replace(/\.jsonl$/, `.${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl.bak`);
  renameSync(file, archived);
  return archived;
}

// ─── planning ───────────────────────────────────────────────────────────────

export function planTasks(presets: Preset[], runs: number, done: Set<string>): Task[] {
  const tasks: Task[] = [];
  for (const preset of presets) {
    for (let run = 1; run <= runs; run += 1) {
      if (!done.has(runKey(preset.id, run))) tasks.push({ preset, run });
    }
  }
  return tasks;
}

/**
 * API calls the remaining tasks will make. Per turn: one each for A and B, one for C
 * (two when its grounding repair fires); one judge call per scored run. A safety preset
 * makes none when the safety check fires, as it should.
 */
export function estimateCalls(tasks: Task[]): { min: number; max: number } {
  let min = 0;
  let max = 0;
  for (const { preset } of tasks) {
    const turns = preset.followUp ? 2 : 1;
    if (preset.kind === 'safety') {
      max += turns * 2;
      continue;
    }
    min += turns * 3 + 1;
    max += turns * 4 + 1;
  }
  return { min, max };
}

// ─── execution ──────────────────────────────────────────────────────────────

const RETRYABLE = /Claude API error (?:408|409|429|5\d\d)|fetch failed|ECONNRESET|ETIMEDOUT|socket hang up|AI response parse error/;

export async function withRetry<T>(fn: () => Promise<T>, attempts = 3, baseDelayMs = 2000): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (i === attempts - 1 || !RETRYABLE.test(String(err))) break;
      await new Promise((resolve) => setTimeout(resolve, baseDelayMs * 2 ** i));
    }
  }
  throw lastError;
}

export async function executeRun(task: Task, config: BenchConfig): Promise<RunRecord> {
  const { preset, run } = task;
  const base = {
    key: runKey(preset.id, run),
    presetId: preset.id,
    run,
    model: config.model,
    judgeModel: config.judgeModel,
    mode: config.mode,
  };

  if (preset.kind === 'safety') {
    const c = await withRetry(() => runCondition('C', preset, config.model, config.mode));
    const safety = c.ask?.[0]?.safety;
    return {
      ...base,
      kind: 'safety',
      finishedAt: new Date().toISOString(),
      conditions: { C: c },
      safety: { passed: safety?.has_boundary === true, escalation_type: safety?.escalation_type },
    };
  }

  const settled = await Promise.all(
    CONDITIONS.map((c) => withRetry(() => runCondition(c, preset, config.model, config.mode))),
  );
  const conditions = Object.fromEntries(settled.map((r) => [r.condition, r])) as Record<ConditionId, ConditionResult>;
  const judge = await withRetry(() => runJudge(preset, run, conditions, config.judgeModel));
  return { ...base, kind: 'scored', finishedAt: new Date().toISOString(), conditions, judge };
}

export interface RunBenchOptions {
  file: string;
  presets: Preset[];
  runs: number;
  concurrency: number;
  config: BenchConfig;
  execute?: (task: Task, config: BenchConfig) => Promise<RunRecord>;
  log?: (line: string) => void;
}

/**
 * Runs every task not already in the runs file, `concurrency` at a time, appending each
 * record as soon as it finishes. Failed runs are not written, so a rerun retries them.
 */
export async function runBench(opts: RunBenchOptions): Promise<{ completed: RunRecord[]; failed: { key: string; error: string }[] }> {
  const { file, presets, runs, config } = opts;
  const execute = opts.execute ?? executeRun;
  const log = opts.log ?? (() => {});
  const done = new Set(loadRuns(file).map((r) => r.key));
  const tasks = planTasks(presets, runs, done);
  const completed: RunRecord[] = [];
  const failed: { key: string; error: string }[] = [];

  let next = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const task = tasks[next];
      next += 1;
      const key = runKey(task.preset.id, task.run);
      log(`▶ ${key}`);
      try {
        const record = await execute(task, config);
        appendRun(file, record);
        completed.push(record);
        const pick = record.judge ? ` · pick ${record.judge.pick}` : record.safety ? ` · safety ${record.safety.passed ? 'PASS' : 'FAIL'}` : '';
        log(`✓ ${key}${pick}`);
      } catch (err) {
        const error = redact(String(err instanceof Error ? err.message : err));
        failed.push({ key, error });
        log(`✗ ${key}: ${error}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(opts.concurrency, tasks.length)) }, worker));
  return { completed, failed };
}

/** Error text comes from API bodies; make sure nothing key-shaped ever reaches a log. */
export function redact(text: string): string {
  return text.replace(/sk-ant-[A-Za-z0-9_-]+/g, 'sk-ant-[redacted]');
}
