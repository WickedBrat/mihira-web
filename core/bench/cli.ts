// npm run bench -- [--runs N] [--presets id1,id2] [--model M] [--judge-model M]
//                  [--mode quick|deep|compare] [--concurrency N] [--label L] [--fresh] [--yes]

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CLAUDE_MODEL } from '../ai/claude';
import type { AskResponseMode } from '../types/ask';
import { selectPresets } from './presets';
import { writeReport } from './report';
import {
  COST_GUARD_CALLS, archiveRuns, estimateCalls, loadRuns, planTasks, runBench, runsFile,
} from './runner';
import { installFetchObserver } from './usage';

export const DEFAULT_JUDGE_MODEL = 'claude-sonnet-5-5';

export interface CliArgs {
  runs: number;
  presets?: string[];
  model: string;
  judgeModel: string;
  mode: AskResponseMode;
  concurrency: number;
  label?: string;
  fresh: boolean;
  yes: boolean;
  envFile?: string;
}

export function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = {
    runs: 1, model: CLAUDE_MODEL, judgeModel: DEFAULT_JUDGE_MODEL, mode: 'quick', concurrency: 3, fresh: false, yes: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    const value = () => {
      const v = argv[i + 1];
      if (v === undefined || v.startsWith('--')) throw new Error(`${flag} needs a value`);
      i += 1;
      return v;
    };
    const int = (name: string) => {
      const n = Number(value());
      if (!Number.isInteger(n) || n < 1) throw new Error(`${name} must be a positive integer`);
      return n;
    };
    switch (flag) {
      case '--runs': args.runs = int('--runs'); break;
      case '--presets': args.presets = value().split(',').map((s) => s.trim()).filter(Boolean); break;
      case '--model': args.model = value(); break;
      case '--judge-model': args.judgeModel = value(); break;
      case '--mode': {
        const m = value();
        if (m !== 'quick' && m !== 'deep' && m !== 'compare') throw new Error('--mode must be quick, deep or compare');
        args.mode = m;
        break;
      }
      case '--concurrency': args.concurrency = int('--concurrency'); break;
      case '--label': args.label = value(); break;
      case '--env-file': args.envFile = value(); break;
      case '--fresh': args.fresh = true; break;
      case '--yes': case '-y': args.yes = true; break;
      default: throw new Error(`Unknown flag ${flag}`);
    }
  }
  return args;
}

/** Same command, same label, so a rerun resumes. Preset selection and --runs don't change it. */
export function defaultLabel(args: Pick<CliArgs, 'model' | 'judgeModel' | 'mode'>): string {
  const slug = (s: string) => s.replace(/^claude-/, '').replace(/[^a-zA-Z0-9.-]+/g, '-');
  return `${slug(args.model)}__judge-${slug(args.judgeModel)}${args.mode === 'quick' ? '' : `__${args.mode}`}`;
}

/** Reads ANTHROPIC_API_KEY (and nothing else) from the first env file that has it, if it isn't set. */
function loadApiKey(explicit?: string): string | null {
  if (process.env.ANTHROPIC_API_KEY) return 'environment';
  const candidates = explicit ? [explicit] : [join(__dirname, '..', '.env'), join(__dirname, '..', '..', 'mobile', '.env.local'), join(__dirname, '..', '..', 'web', '.env.local')];
  for (const file of candidates) {
    if (!existsSync(file)) continue;
    const match = readFileSync(file, 'utf8').match(/^\s*ANTHROPIC_API_KEY\s*=\s*["']?([^"'\s#]+)/m);
    if (match) {
      process.env.ANTHROPIC_API_KEY = match[1];
      return file;
    }
  }
  return null;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const presets = selectPresets(args.presets);
  const label = args.label ?? defaultLabel(args);
  const file = runsFile(label);

  if (args.fresh) {
    const archived = archiveRuns(file);
    if (archived) console.log(`--fresh: previous runs moved to ${archived}`);
  }

  const done = new Set(loadRuns(file).map((r) => r.key));
  const tasks = planTasks(presets, args.runs, done);
  const skipped = presets.length * args.runs - tasks.length;
  const calls = estimateCalls(tasks);

  console.log(`Ask Aksha bench · label ${label}`);
  console.log(`Subject ${args.model} · judge ${args.judgeModel} · mode ${args.mode} · concurrency ${args.concurrency}`);
  console.log(`Presets: ${presets.map((p) => p.id).join(', ')} · runs ${args.runs}`);
  console.log(`${tasks.length} run(s) to do${skipped ? `, ${skipped} already finished (skipped)` : ''}.`);
  console.log(`Planned API calls: ${calls.min}${calls.max > calls.min ? ` (up to ${calls.max} if Ask Aksha's grounding repair fires)` : ''}.`);

  if (tasks.length === 0) {
    console.log(`Nothing to run. Report: ${writeReport(file, label)}`);
    return;
  }
  if (calls.max > COST_GUARD_CALLS && !args.yes) {
    console.error(`\nThat is more than ${COST_GUARD_CALLS} calls. Re-run with --yes to proceed.`);
    process.exitCode = 1;
    return;
  }

  const keySource = loadApiKey(args.envFile);
  if (!keySource) {
    console.error('ANTHROPIC_API_KEY is not set (checked the environment, core/.env, mobile/.env.local, web/.env.local).');
    process.exitCode = 1;
    return;
  }
  console.log(`API key from ${keySource}.\n`);

  installFetchObserver();
  const started = Date.now();
  const { completed, failed } = await runBench({
    file,
    presets,
    runs: args.runs,
    concurrency: args.concurrency,
    config: { model: args.model, judgeModel: args.judgeModel, mode: args.mode },
    log: (line) => console.log(line),
  });

  console.log(`\n${completed.length} run(s) finished in ${((Date.now() - started) / 1000).toFixed(0)} s${failed.length ? `, ${failed.length} failed (rerun the same command to retry them)` : ''}.`);
  console.log(`Runs:   ${file}`);
  console.log(`Report: ${writeReport(file, label)}`);
  if (failed.length) process.exitCode = 1;
}

if (require.main === module) {
  main().catch((err) => {
    console.error(String(err instanceof Error ? err.message : err).replace(/sk-ant-[A-Za-z0-9_-]+/g, 'sk-ant-[redacted]'));
    process.exitCode = 1;
  });
}
