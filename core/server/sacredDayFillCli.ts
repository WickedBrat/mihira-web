// npm run sacred-days:fill [-- --dry-run]
//
// Writes the text for every observance the festival engine can produce (2025–2030: the festivals
// and every named Ekadashi) that sacred_day_content doesn't have yet, so no user waits for Claude
// on a sacred day's first appearance. Safe to run again: existing (and hand-edited) text is kept.
//
// Needs EXPO_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY and ANTHROPIC_API_KEY in the environment.
import { createClient } from '@supabase/supabase-js';
import { allSacredDayContentKeys } from '../vedic/sacredDays';
import { supabaseSacredDayContentStore, writeSacredDayContent } from './sacredDayContent';
import { DEFAULT_SACRED_DAY_PLACE } from './routes/sacredDays';

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const keys = allSacredDayContentKeys(DEFAULT_SACRED_DAY_PLACE);
  console.log(`${keys.size} observances from the engine.`);

  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) throw new Error('Set EXPO_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY');
  const store = supabaseSacredDayContentStore(createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } }));

  const have = await store.get([...keys.keys()]);
  const missing = [...keys.values()].filter((day) => !have.has(day.contentKey));
  console.log(`${have.size} already written, ${missing.length} to write.`);
  if (dryRun) {
    for (const day of missing) console.log(`  ${day.contentKey}  (${day.title})`);
    return;
  }

  let failed = 0;
  for (const day of missing) {
    try {
      const content = await writeSacredDayContent(day);
      await store.put(day.contentKey, day.title, content);
      console.log(`  wrote ${day.contentKey}`);
    } catch (error) {
      failed += 1;
      console.error(`  failed ${day.contentKey}:`, error instanceof Error ? error.message : error);
    }
  }
  if (failed) {
    console.error(`${failed} failed; run again to retry them.`);
    process.exitCode = 1;
  }
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
