// Read-only access to the bundled Gurukul content (core/gurukul/gurukul.json): courses, lessons and
// the passages they use. Passages ship with the app, so a lesson's passage and reflection work
// offline; only the explanation comes from the server (cached on the phone once loaded). The full
// corpus is NOT bundled; the reader loads chapters from the API (useGitaChapter).

import { getCourse, getLesson, getPassage, gurukulBundle } from '@core/gurukul/catalog';
import type { GurukulCourse, GurukulLesson } from '@core/gurukul/types';
import type { GurukulProgress } from '@/lib/gurukulProgress';

export const gurukul = gurukulBundle;
export { getCourse, getLesson, getPassage };

export function nextLessonInCourse(lesson: GurukulLesson): GurukulLesson | undefined {
  const course = getCourse(lesson.course_id);
  return course ? getLesson(course.lesson_ids[lesson.index + 1]) : undefined;
}

export function firstUnfinishedLesson(course: GurukulCourse, progress: GurukulProgress): GurukulLesson | undefined {
  return getLesson(course.lesson_ids.find((id) => !progress.completed[id]));
}

export function courseProgress(course: GurukulCourse, progress: GurukulProgress): { done: number; total: number } {
  return { done: course.lesson_ids.filter((id) => progress.completed[id]).length, total: course.lesson_ids.length };
}

/**
 * The lesson for the "Continue" card, among courses the user can open: the lesson in progress; else
 * the next lesson of the most recently completed course; else the recommended course's next lesson;
 * else any course's next lesson.
 */
export function continueLesson(
  progress: GurukulProgress,
  recommended: GurukulCourse | undefined,
  openCourses: GurukulCourse[],
): GurukulLesson | undefined {
  const canOpen = (lesson: GurukulLesson | undefined) => lesson && openCourses.some((c) => c.id === lesson.course_id);
  const current = getLesson(progress.current?.lessonId);
  if (canOpen(current) && current && !progress.completed[current.id]) return current;

  const latest = Object.values(progress.completed)
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .map((c) => getLesson(c.lessonId))
    .find(canOpen);
  const latestCourse = latest && getCourse(latest.course_id);
  const afterLatest = latestCourse && firstUnfinishedLesson(latestCourse, progress);
  if (afterLatest) return afterLatest;

  const fromRecommended = recommended && canOpen(getLesson(recommended.lesson_ids[0])) ? firstUnfinishedLesson(recommended, progress) : undefined;
  if (fromRecommended) return fromRecommended;
  for (const course of openCourses) {
    const next = firstUnfinishedLesson(course, progress);
    if (next) return next;
  }
  return undefined;
}
