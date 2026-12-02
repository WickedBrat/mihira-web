// Who can open which lesson (FEATURE_PLAN F7 decisions 7 and 8). No Plus gating:
//   - Signed out, the first lesson of every open course is free. Continuing needs sign-in.
//   - Lessons in a course are taken in order: a lesson opens once the one before it is complete.
//   - The vow course opens once the user has kept a vow (F6).
// A completed lesson can always be read again.

import type { GurukulCourse, GurukulLesson } from '@core/gurukul/types';

export type LockReason = 'vow' | 'signin' | 'order';

export interface AccessContext {
  signedIn: boolean;
  vowKept: boolean;
  completed: Record<string, unknown>;
}

export function lessonLock(course: GurukulCourse | undefined, lesson: GurukulLesson | undefined, ctx: AccessContext): LockReason | null {
  if (!course || !lesson) return 'order';
  if (course.unlock === 'vow' && !ctx.vowKept) return 'vow';
  if (ctx.completed[lesson.id]) return null;
  if (lesson.index > 0 && !ctx.signedIn) return 'signin';
  const previous = course.lesson_ids[lesson.index - 1];
  if (previous && !ctx.completed[previous]) return 'order';
  return null;
}

export function isCourseOpen(course: GurukulCourse, vowKept: boolean): boolean {
  return course.unlock !== 'vow' || vowKept;
}
