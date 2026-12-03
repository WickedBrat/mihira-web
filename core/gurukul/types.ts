// Gurukul content shapes (FEATURE_PLAN F7). The bundle (core/gurukul/gurukul.json) is written by
// scriptures/scripts/gurukul/build_gurukul.py from courses.json + the shared corpus, and imported by
// the mobile client. It carries only the passages lessons use; the full corpus is never bundled.

import type { ReviewStatus } from '../scriptures/schema';
import type { ScriptureSource } from '../types/ask';

/**
 * A lesson's passage, in the same shape Ask shows sources in (so the app renders both with the
 * same verse components), plus what the lesson screen needs on top.
 */
export interface GurukulPassage extends ScriptureSource {
  speaker: string;
  source_edition: string;
  review_status: ReviewStatus | null;
  /** Public-domain reference translation, shown behind a toggle. */
  source_translation: { text: string; translator: string; year: number } | null;
}

export type CourseUnlock = 'open' | 'vow';

export interface GurukulLesson {
  id: string;
  course_id: string;
  /** 0-based position in the course; lessons are taken in order. */
  index: number;
  title: string;
  passage_id: string;
  reflection_prompt: string;
  /**
   * Written lesson content (six-card lesson). Lessons without it use the older three-card lesson,
   * whose explanation comes from the server.
   */
  content?: LessonContent;
}

/** The same teaching in another scripture, shown on the "Across the texts" card. */
export interface LessonEcho {
  passage_id: string;
  /** One line: what this passage adds to the lesson's teaching. */
  note: string;
}

export interface LessonPractice {
  /** Today's small, specific action. */
  action: string;
  /** One or two places it shows up (work, home). */
  where: string[];
  /** A common way the teaching is misread. */
  misreading: string;
  /** The action in one short line, for the "Carry it" card and the next check-in. */
  carry: string;
}

export interface LessonContent {
  /** 'draft' until the product owner has reviewed the text, quotes and practice. */
  status: 'draft' | 'approved';
  meaning: PassageExplanation;
  echoes: LessonEcho[];
  practice: LessonPractice;
}

export interface GurukulCourse {
  id: string;
  title: string;
  subtitle: string;
  /** 'vow': opens once the user has kept a vow (F6). */
  unlock: CourseUnlock;
  /** 'proposed' until the product owner approves the verse list. */
  status: 'proposed' | 'approved';
  lesson_ids: string[];
}

export interface GitaChapterSummary {
  chapter: number;
  title: string;
  verse_count: number;
}

export interface GurukulBundle {
  version: number;
  courses: GurukulCourse[];
  lessons: Record<string, GurukulLesson>;
  passages: Record<string, GurukulPassage>;
  chapters: GitaChapterSummary[];
}

/** Claude's explanation of one passage, generated once and cached on the server. */
export interface PassageExplanation {
  /** One sentence: what the passage says. */
  summary: string;
  /** Two or three short paragraphs: what it means for a person's life today. */
  explanation: string;
}

/** One verse in a reader chapter, as returned by GET /api/gurukul/gita/:chapter. */
export interface ReaderVerse {
  id: string;
  /** "2.47" */
  ref: string;
  verse: string;
  speaker: string;
  devanagari: string;
  iast: string;
  translation: string;
  essence: string;
  section_title: string;
  themes: string[];
  source_translation: { text: string; translator: string; year: number } | null;
}

export interface ReaderChapter {
  chapter: number;
  title: string;
  verse_count: number;
  verses: ReaderVerse[];
}

/** Hand-written input: scriptures/scripts/gurukul/courses.json. */
export interface CourseSpec {
  id: string;
  title: string;
  subtitle: string;
  unlock: CourseUnlock;
  status: 'proposed' | 'approved';
  lessons: { id: string; title: string; passage_id: string; reflection_prompt: string; content?: LessonContent }[];
}

// ── Records and badges ───────────────────────────────────────────────────────────────────────

/** A completed lesson: the user read it and answered its reflection prompt. */
export interface LessonCompletion {
  lessonId: string;
  courseId: string;
  completedAt: string;
  reflection: string;
  reflectionAt: string;
}

export type BadgeKind = 'lesson' | 'course' | 'vow';

export interface EarnedBadge {
  /** lesson:<lesson id> | course:<course id> | vow:kept */
  id: string;
  kind: BadgeKind;
  earnedAt: string;
}

/** POST /api/gurukul/progress body. */
export interface GurukulRecordRequest {
  completions?: LessonCompletion[];
}

/** POST /api/gurukul/progress response: the account copy. */
export interface GurukulRecordSnapshot {
  lessons: LessonCompletion[];
  badges: EarnedBadge[];
  vowKept: boolean;
  /** Lessons not stored yet (a vow course before the account has kept a vow); send again later. */
  deferred: string[];
}
