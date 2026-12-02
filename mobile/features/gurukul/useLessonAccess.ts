// Opening a lesson: open lessons navigate; locked ones explain why (sign in, keep your vow, or take
// the lessons in order) in the access sheet.

import { useCallback, useState } from 'react';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { analytics } from '@/lib/analytics';
import { useVow } from '@/features/vow/useVow';
import { getCourse, getLesson } from '@/features/gurukul/content';
import { lessonLock, type LockReason } from '@/features/gurukul/access';
import { useGurukulProgress } from '@/features/gurukul/useGurukulProgress';

export function useLessonAccess() {
  const { isSignedIn } = useAuth();
  const { status } = useVow();
  const { progress, isLoaded } = useGurukulProgress();
  const vowKept = Boolean(status?.everKept) || progress.vowKept;
  const [sheet, setSheet] = useState<{ reason: LockReason; lessonId: string } | null>(null);

  const lockOf = useCallback((lessonId: string): LockReason | null => {
    const lesson = getLesson(lessonId);
    return lessonLock(getCourse(lesson?.course_id), lesson, { signedIn: Boolean(isSignedIn), vowKept, completed: progress.completed });
  }, [isSignedIn, vowKept, progress.completed]);

  const openLesson = useCallback((lessonId: string, options: { replace?: boolean } = {}) => {
    const lesson = getLesson(lessonId);
    if (!lesson) return;
    const reason = lockOf(lessonId);
    if (reason) {
      analytics.gurukulLessonLocked({ lesson_id: lessonId, course_id: lesson.course_id, reason });
      setSheet({ reason, lessonId });
      return;
    }
    const href = { pathname: '/gurukul/lesson/[id]' as const, params: { id: lessonId } };
    if (options.replace) router.replace(href);
    else router.push(href);
  }, [lockOf]);

  const accessSheet = {
    reason: sheet?.reason ?? null,
    lessonTitle: getLesson(sheet?.lessonId)?.title,
    onClose: () => setSheet(null),
  };

  /** Progress and the vow have loaded, so lockOf is final. */
  const ready = isLoaded && status !== null;
  return { ready, vowKept, signedIn: Boolean(isSignedIn), lockOf, openLesson, accessSheet };
}
