// GET /api/gurukul/gita/:chapter — one chapter of the Gita reader.
// The corpus is static, so responses carry long cache headers. The corpus is imported here,
// server-side only; the mobile bundle never includes it.

import gitaCorpus from '../../scriptures/corpus/gita.json';
import type { ScripturePassage } from '../../scriptures/schema';
import type { ReaderChapter, ReaderVerse } from '../../gurukul/types';

const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
};

const corpus = gitaCorpus as ScripturePassage[];
let chapters: Map<number, ReaderChapter> | null = null;

function toReaderVerse(p: ScripturePassage): ReaderVerse {
  return {
    id: p.id,
    ref: `${p.chapter}.${p.verse}`,
    verse: p.verse ?? '',
    speaker: p.speaker ?? '',
    devanagari: p.original_text ?? '',
    iast: p.transliteration ?? '',
    translation: p.translation,
    essence: p.commentary_summary ?? '',
    section_title: p.section_title ?? '',
    themes: p.themes ?? [],
    source_translation: p.source_translation
      ? { text: p.source_translation.text, translator: p.source_translation.translator, year: p.source_translation.year }
      : null,
  };
}

function chapterIndex(): Map<number, ReaderChapter> {
  if (chapters) return chapters;
  chapters = new Map();
  for (const p of corpus) {
    const n = Number(p.chapter);
    let ch = chapters.get(n);
    if (!ch) {
      ch = { chapter: n, title: p.chapter_title ?? `Chapter ${n}`, verse_count: 0, verses: [] };
      chapters.set(n, ch);
    }
    ch.verses.push(toReaderVerse(p));
    ch.verse_count += 1;
  }
  return chapters;
}

/** Parses "2" → 2. Anything that is not a whole number from 1 to 18 → null. */
export function parseChapter(raw: string | null | undefined): number | null {
  if (!raw || !/^\d{1,2}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 1 && n <= 18 ? n : null;
}

export function getReaderChapter(chapter: number): ReaderChapter | null {
  return chapterIndex().get(chapter) ?? null;
}

export function handleGitaChapterRequest(rawChapter: string | null | undefined): Response {
  const chapter = parseChapter(rawChapter);
  if (chapter === null) {
    return Response.json({ error: 'chapter must be a whole number from 1 to 18' }, { status: 400 });
  }
  const data = getReaderChapter(chapter);
  if (!data) return Response.json({ error: 'chapter not found' }, { status: 404 });
  return Response.json(data, { headers: CACHE_HEADERS });
}
