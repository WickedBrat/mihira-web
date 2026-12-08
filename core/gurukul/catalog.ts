// The course catalog and the rules shared by the server and the app: badge ids, which badges a set
// of completions earns, and what counts as a reflection answer.

import bundleJson from './gurukul.json';
import type { BadgeKind, GurukulBundle, GurukulCourse, GurukulLesson, GurukulPassage } from './types';

export const gurukulBundle = bundleJson as unknown as GurukulBundle;

/** Plan F7 open question, decided 2026-12-01: an answer needs at least this many words. */
export const MIN_REFLECTION_WORDS = 3;
export const MAX_REFLECTION_CHARS = 4000;

export function reflectionWordCount(answer: string): number {
  return answer.trim().split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

export function isReflectionAnswer(answer: unknown): answer is string {
  return typeof answer === 'string'
    && answer.trim().length <= MAX_REFLECTION_CHARS
    && reflectionWordCount(answer) >= MIN_REFLECTION_WORDS;
}

export const getCourse = (id: string | undefined, bundle: GurukulBundle = gurukulBundle): GurukulCourse | undefined =>
  bundle.courses.find((course) => course.id === id);

export const getLesson = (id: string | undefined, bundle: GurukulBundle = gurukulBundle): GurukulLesson | undefined =>
  (id ? bundle.lessons[id] : undefined);

export const getPassage = (id: string | undefined, bundle: GurukulBundle = gurukulBundle): GurukulPassage | undefined =>
  (id ? bundle.passages[id] : undefined);

export const lessonBadgeId = (lessonId: string) => `lesson:${lessonId}`;
export const courseBadgeId = (courseId: string) => `course:${courseId}`;
export const VOW_BADGE_ID = 'vow:kept';

export function badgeKind(badgeId: string): BadgeKind | null {
  const kind = badgeId.split(':')[0];
  return kind === 'lesson' || kind === 'course' || kind === 'vow' ? kind : null;
}

/** The badges a set of completed lessons (and a kept vow) earns. Mirrors gurukul_record(). */
export function badgesEarned(completedLessonIds: Iterable<string>, vowKept: boolean, bundle: GurukulBundle = gurukulBundle): string[] {
  const done = new Set(completedLessonIds);
  const ids = [...done].filter((id) => bundle.lessons[id]).map(lessonBadgeId);
  for (const course of bundle.courses) {
    if (course.lesson_ids.length && course.lesson_ids.every((id) => done.has(id))) ids.push(courseBadgeId(course.id));
  }
  if (vowKept) ids.push(VOW_BADGE_ID);
  return ids;
}

/** A badge's title for display. */
export function badgeTitle(badgeId: string, bundle: GurukulBundle = gurukulBundle): string {
  if (badgeId === VOW_BADGE_ID) return '7-day streak';
  const [kind, id] = [badgeId.slice(0, badgeId.indexOf(':')), badgeId.slice(badgeId.indexOf(':') + 1)];
  if (kind === 'course') return `${getCourse(id, bundle)?.title ?? 'Course'} complete`;
  return getLesson(id, bundle)?.title ?? 'Lesson';
}

/** The catalog as gurukul_record() takes it. */
export function catalogForServer(bundle: GurukulBundle = gurukulBundle): { id: string; unlock: string; lessons: string[] }[] {
  return bundle.courses.map((course) => ({ id: course.id, unlock: course.unlock, lessons: course.lesson_ids }));
}
