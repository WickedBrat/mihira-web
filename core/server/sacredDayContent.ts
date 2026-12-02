// core/server/sacredDayContent.ts
// The text shown for a sacred day (short description, significance, mantra, rituals). Claude writes
// it once per observance (content key, e.g. "festival:diwali"), and it's cached in Supabase's
// sacred_day_content, the way Daily Arth caches daily_reflection. Every year and every city reuse it.
import type { SupabaseClient } from '@supabase/supabase-js';
import { claudeChat } from '../ai/claude';
import { parseModelJson } from '../ai/parseModelJson';
import { arr, obj, str } from '../ai/prompts';
import type { SacredDayOccurrence } from '../vedic/sacredDays';

export const SACRED_DAY_CONTENT_TABLE = 'sacred_day_content';

export interface SacredDayContent {
  short_description: string;
  significance: string;
  mantra: string;
  rituals: string[];
}

export const SACRED_DAY_CONTENT_SCHEMA = obj({
  short_description: str('One sentence, under 140 characters, saying what the day is. Shown as the reminder text.'),
  significance: str('3–4 sentences: what is observed and why, and the story or teaching behind it.'),
  mantra: str('One widely used mantra for this observance in simple roman transliteration, then " — " and a short English meaning.'),
  rituals: arr({ type: 'string' }, '3–5 short practices people commonly keep on this day, each under 90 characters.'),
});

export const SACRED_DAY_CONTENT_SYSTEM = `You write entries for the sacred-day calendar of a Hindu spiritual app.

- Follow mainstream Smarta practice as observed in India. Where customs vary by region, say so briefly rather than picking one.
- Plain text only: no markdown, emoji or headings.
- Never promise outcomes (wealth, health, moksha) from observing the day; describe what people believe and do.
- Rituals are options, not obligations. For fasts, note that people with health conditions, pregnant women and elders often keep a lighter fast or none.
- Use only a mantra you are certain is traditionally used for this observance. For an Ekadashi, "Om Namo Bhagavate Vasudevaya" is appropriate.
- If you are unsure of a detail, leave it out rather than guess.`;

export function buildSacredDayContentPrompt(day: Pick<SacredDayOccurrence, 'title' | 'kind' | 'monthLabel'>): string {
  return `OBSERVANCE
${day.title}

KIND
${day.kind === 'ekadashi' ? 'Ekadashi (the eleventh lunar day, a Vishnu fast)' : 'Festival'}

LUNAR MONTH
${day.monthLabel ?? 'Solar (follows the Sun entering a sign)'}`;
}

export function isSacredDayContent(value: unknown): value is SacredDayContent {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return typeof v.short_description === 'string' && v.short_description.trim() !== ''
    && typeof v.significance === 'string' && v.significance.trim() !== ''
    && typeof v.mantra === 'string'
    && Array.isArray(v.rituals) && v.rituals.every((r) => typeof r === 'string');
}

export function normalizeSacredDayContent(value: SacredDayContent): SacredDayContent {
  return {
    short_description: value.short_description.trim(),
    significance: value.significance.trim(),
    mantra: value.mantra.trim(),
    rituals: value.rituals.map((r) => r.trim()).filter(Boolean).slice(0, 5),
  };
}

/** Asks Claude for one observance's text. Throws when the reply isn't usable. */
export async function writeSacredDayContent(day: Pick<SacredDayOccurrence, 'title' | 'kind' | 'monthLabel'>): Promise<SacredDayContent> {
  const raw = await claudeChat([
    { role: 'system', content: SACRED_DAY_CONTENT_SYSTEM },
    { role: 'user', content: buildSacredDayContentPrompt(day) },
  ], { schema: SACRED_DAY_CONTENT_SCHEMA, effort: 'medium' });
  const parsed = parseModelJson<Record<string, unknown>>(raw, ['short_description', 'significance', 'mantra', 'rituals']);
  if (!isSacredDayContent(parsed)) throw new Error('Invalid sacred-day content');
  return normalizeSacredDayContent(parsed);
}

export interface SacredDayContentStore {
  get(keys: string[]): Promise<Map<string, SacredDayContent>>;
  /** Saves unless the key already has text (a first writer wins; hand edits are never overwritten). */
  put(key: string, title: string, content: SacredDayContent): Promise<void>;
}

interface ContentRow {
  content_key: string;
  short_description: string | null;
  significance: string | null;
  mantra: string | null;
  rituals: string[] | null;
}

export function supabaseSacredDayContentStore(client: SupabaseClient): SacredDayContentStore {
  return {
    async get(keys) {
      const out = new Map<string, SacredDayContent>();
      if (!keys.length) return out;
      const { data, error } = await client
        .from(SACRED_DAY_CONTENT_TABLE)
        .select('content_key, short_description, significance, mantra, rituals')
        .in('content_key', keys);
      if (error) throw error;
      for (const row of (data ?? []) as ContentRow[]) {
        const content = {
          short_description: row.short_description ?? '',
          significance: row.significance ?? '',
          mantra: row.mantra ?? '',
          rituals: row.rituals ?? [],
        };
        if (isSacredDayContent(content)) out.set(row.content_key, content);
      }
      return out;
    },
    async put(key, title, content) {
      const { error } = await client
        .from(SACRED_DAY_CONTENT_TABLE)
        .upsert({ content_key: key, title, ...content }, { onConflict: 'content_key', ignoreDuplicates: true });
      if (error) throw error;
    },
  };
}

export interface ContentOptions {
  /** Writes missing text with Claude; defaults to writeSacredDayContent. */
  write?: typeof writeSacredDayContent;
  /** Give up waiting for new text after this long; those days go out without it. */
  deadlineMs?: number;
  /** At most this many Claude calls at once. */
  concurrency?: number;
}

/**
 * Cached text for each occurrence's content key, writing (and caching) any that are missing.
 * Never throws: a store or Claude failure only leaves those keys without text.
 */
export async function contentForSacredDays(
  days: SacredDayOccurrence[],
  store: SacredDayContentStore | null,
  options: ContentOptions = {},
): Promise<Map<string, SacredDayContent>> {
  const write = options.write ?? writeSacredDayContent;
  const deadlineMs = options.deadlineMs ?? 20000;
  const concurrency = options.concurrency ?? 4;

  const firstByKey = new Map<string, SacredDayOccurrence>();
  for (const day of days) if (!firstByKey.has(day.contentKey)) firstByKey.set(day.contentKey, day);
  const keys = [...firstByKey.keys()];

  let found = new Map<string, SacredDayContent>();
  if (store) {
    try {
      found = await store.get(keys);
    } catch (error) {
      console.warn('[sacred-days] content read failed', error);
      return found; // without the cache, writing would only repeat work every request
    }
  } else {
    return found;
  }

  const missing = keys.filter((key) => !found.has(key));
  if (!missing.length) return found;

  const queue = [...missing];
  const worker = async () => {
    for (let key = queue.shift(); key !== undefined; key = queue.shift()) {
      const day = firstByKey.get(key)!;
      try {
        const content = await write(day);
        found.set(key, content);
        await store.put(key, day.title, content);
      } catch (error) {
        console.warn('[sacred-days] content write failed', key, error);
      }
    }
  };
  const work = Promise.all(Array.from({ length: Math.min(concurrency, missing.length) }, worker));
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<void>((resolve) => { timer = setTimeout(resolve, deadlineMs); });
  await Promise.race([work, deadline]).finally(() => clearTimeout(timer));
  // Writes still running finish in the background and land in the cache for the next request.
  return new Map(found);
}
