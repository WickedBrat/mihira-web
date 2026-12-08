import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { courseBadgeId, lessonBadgeId } from '@core/gurukul/catalog';
import { Text } from '@/components/ui/Text';
import { useAuth } from '@/lib/auth';
import { analytics } from '@/lib/analytics';
import { hapticSuccess } from '@/lib/haptics';
import { recordVowPart } from '@/lib/vow';
import {
  answerCheckIn, commitPractice, loadGurukulProgress, markLessonComplete, pendingCheckIn, setCurrentStep, streakOf,
  type PracticeCommitment,
} from '@/lib/gurukulProgress';
import { getCourse, getLesson, getPassage, nextLessonInCourse } from '@/features/gurukul/content';
import { openAskWithPrompt } from '@/features/gurukul/askHandoff';
import { GurukulAccessSheet } from '@/features/gurukul/GurukulAccessSheet';
import { CompletionCard } from '@/features/gurukul/lesson/CompletionCard';
import { LessonStepper } from '@/features/gurukul/lesson/LessonStepper';
import { CheckInCard } from '@/features/gurukul/lesson/LessonSteps';
import type { BadgeView } from '@/features/gurukul/useGurukulProgress';
import { useLessonAccess } from '@/features/gurukul/useLessonAccess';

export default function GurukulLessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Keyed so "Next lesson" (same route, new id) starts with fresh state.
  return <LessonScreen key={id} id={id} />;
}

const LOCKED_COPY = {
  signin: 'Sign in to continue this course.',
  vow: 'This course opens when any of your streaks reaches 7 days.',
  order: 'Finish the lesson before this one first.',
} as const;

function LessonScreen({ id }: { id: string | undefined }) {
  const lesson = getLesson(id);
  const passage = getPassage(lesson?.passage_id);
  const { isSignedIn } = useAuth();
  const { ready, lockOf, openLesson, accessSheet } = useLessonAccess();
  const [initialStep, setInitialStep] = useState<number | null>(null);
  const [result, setResult] = useState<{ streak: number; completedCount: number; earned: BadgeView[] }>({ streak: 0, completedCount: 0, earned: [] });
  // Decided once, when progress and the vow have loaded; it never changes under the reader.
  const [lock, setLock] = useState<ReturnType<typeof lockOf> | undefined>(undefined);
  useEffect(() => {
    if (ready && lock === undefined && lesson) setLock(lockOf(lesson.id));
  }, [ready, lock, lesson, lockOf]);

  // The practice chosen in an earlier lesson, asked about once at the top of this one.
  const [checkIn, setCheckIn] = useState<PracticeCommitment | null>(null);
  useEffect(() => {
    if (!lesson) return;
    let active = true;
    void pendingCheckIn(lesson.id).then((practice) => { if (active) setCheckIn(practice); });
    return () => { active = false; };
  }, [lesson]);

  useEffect(() => {
    if (!lesson) return;
    let active = true;
    void loadGurukulProgress().then((p) => {
      if (!active) return;
      const resumed = p.current?.lessonId === lesson.id && !p.completed[lesson.id];
      setInitialStep(resumed ? p.current!.step : 0);
      analytics.gurukulLessonStarted({ lesson_id: lesson.id, course_id: lesson.course_id, resumed });
    });
    return () => { active = false; };
  }, [lesson]);

  const onFinish = useCallback(async (reflection: string) => {
    if (!lesson) return;
    void hapticSuccess();
    const before = await loadGurukulProgress();
    const p = await markLessonComplete(lesson, reflection);
    void recordVowPart('study'); // a completed lesson is Mastery's "study" for today (F6)
    const course = getCourse(lesson.course_id);
    const earned: BadgeView[] = [];
    if (!before.completed[lesson.id]) earned.push({ id: lessonBadgeId(lesson.id), kind: 'lesson', kept: false });
    if (course && !course.lesson_ids.every((l) => before.completed[l]) && course.lesson_ids.every((l) => p.completed[l])) {
      earned.push({ id: courseBadgeId(course.id), kind: 'course', kept: false });
    }
    const stats = { streak: streakOf(p), completedCount: Object.keys(p.completed).length };
    setResult({ ...stats, earned });
    analytics.gurukulLessonCompleted({
      lesson_id: lesson.id,
      course_id: lesson.course_id,
      streak: stats.streak,
      completed_count: stats.completedCount,
      signed_in: Boolean(isSignedIn),
    });
    // The account sync runs shortly after (GurukulProgressSync listens for completions).
  }, [isSignedIn, lesson]);

  if (lesson && passage && lock === undefined) return <View className="flex-1 bg-surface" />;
  if (!lesson || !passage || lock) {
    return (
      <View className="flex-1 items-center justify-center bg-surface px-8">
        <Text className="text-center font-headline text-2xl text-on-surface">
          {lesson && lock ? LOCKED_COPY[lock] : 'This lesson isn’t available.'}
        </Text>
      </View>
    );
  }
  if (initialStep === null) return <View className="flex-1 bg-surface" />;

  const nextLesson = nextLessonInCourse(lesson);
  const nextLocked = nextLesson ? !isSignedIn : false;

  return (
    <>
      <LessonStepper
        lesson={lesson}
        passage={passage}
        initialStep={initialStep}
        signedIn={Boolean(isSignedIn)}
        onStepChange={(index, step) => {
          if (step !== 'complete') void setCurrentStep(lesson.id, index);
        }}
        onFinish={(reflection) => void onFinish(reflection)}
        onPracticeChoice={(committed) => {
          analytics.gurukulPracticeChosen({ lesson_id: lesson.id, committed });
          if (committed && lesson.content) void commitPractice(lesson.id, lesson.content.practice.carry);
        }}
        checkIn={checkIn ? (
          <CheckInCard
            carry={checkIn.carry}
            onAnswer={(outcome) => {
              analytics.gurukulCheckInAnswered({ practice_lesson_id: checkIn.lessonId, opened_lesson_id: lesson.id, outcome });
              void answerCheckIn(outcome);
            }}
          />
        ) : undefined}
        onClose={() => (router.canGoBack() ? router.back() : router.replace('/gurukul'))}
        completion={(
          <CompletionCard
            lessonTitle={lesson.title}
            streak={result.streak}
            completedCount={result.completedCount}
            earned={result.earned}
            signedIn={Boolean(isSignedIn)}
            nextLessonTitle={nextLesson?.title}
            nextLocked={nextLocked}
            onAsk={() => openAskWithPrompt(
              lesson.content
                ? `Help me live ${passage.citation_label} ("${lesson.title}") this week. My practice: ${lesson.content.practice.carry}`
                : `Help me live ${passage.citation_label} ("${lesson.title}") this week. ${lesson.reflection_prompt}`,
              { source: 'lesson', lesson_id: lesson.id },
            )}
            onNext={nextLesson ? () => openLesson(nextLesson.id, { replace: true }) : undefined}
            onDone={() => router.replace('/gurukul')}
          />
        )}
      />
      <GurukulAccessSheet {...accessSheet} />
    </>
  );
}
