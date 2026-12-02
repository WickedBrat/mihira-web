// npm run bench:report -- <label> [--recheck]
// Regenerates core/bench/out/<label>/report.md from runs.jsonl. No API calls.
// --recheck re-runs the code checks on the stored answers first and saves them to runs.jsonl.

import { existsSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { OUT_ROOT, loadRuns, runsFile } from './runner';
import { recheckRuns, writeReport } from './report';

const args = process.argv.slice(2);
const recheck = args.includes('--recheck');
const label = args.find((a) => !a.startsWith('--'));
if (!label) {
  const labels = existsSync(OUT_ROOT) ? readdirSync(OUT_ROOT).filter((d) => existsSync(runsFile(d))) : [];
  console.error(`Usage: npm run bench:report -- <label> [--recheck]${labels.length ? `\nLabels: ${labels.join(', ')}` : ''}`);
  process.exitCode = 1;
} else if (!existsSync(runsFile(label))) {
  console.error(`No runs at ${runsFile(label)}`);
  process.exitCode = 1;
} else {
  const file = runsFile(label);
  if (recheck) {
    const runs = recheckRuns(loadRuns(file));
    writeFileSync(`${file}.tmp`, runs.map((r) => JSON.stringify(r)).join('\n') + '\n');
    renameSync(`${file}.tmp`, file);
    console.log(`Rechecked ${runs.length} run(s).`);
  }
  console.log(writeReport(file, label));
}
