import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Text } from '@/components/ui/Text';
import { SacredButton } from '@/components/ui/SacredButton';
import { GurukulAccessSheet } from '@/features/gurukul/GurukulAccessSheet';
import { GurukulScreenShell, SectionLabel, useGurukulPalette } from '@/features/gurukul/GurukulScreenShell';
import { LessonRow, type LessonStatus } from '@/features/gurukul/LessonRow';
import { courseProgress, firstUnfinishedLesson, getCourse, getLesson } from '@/features/gurukul/content';
import { isCourseOpen } from '@/features/gurukul/access';
import { CourseIcon, courseAccent } from '@/features/gurukul/courseStyle';
import { useGurukulProgress } from '@/features/gurukul/useGurukulProgress';
import { useLessonAccess } from '@/features/gurukul/useLessonAccess';

export default function GurukulCourseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const course = getCourse(id);
  const { progress } = useGurukulProgress();
  const { vowKept, signedIn, lockOf, openLesson, accessSheet } = useLessonAccess();
  const { badge } = useGurukulPalette();

  if (!course) {
    return (
      <GurukulScreenShell showBack compact>
        <Text className="font-headline text-2xl text-on-surface">This course isn’t available.</Text>
      </GurukulScreenShell>
    );
  }

  const open = isCourseOpen(course, vowKept);
  const next = firstUnfinishedLesson(course, progress);
  const { done, total } = courseProgress(course, progress);
  const ctaLabel = !open ? 'Opens with a 7-day streak' : done === 0 ? 'Start course' : next ? 'Continue' : 'Read the first lesson again';
  const ctaLessonId = next?.id ?? course.lesson_ids[0];

  const statusOf = (lessonId: string): LessonStatus => {
    if (progress.completed[lessonId]) return 'done';
    if (lockOf(lessonId)) return 'locked';
    return lessonId === next?.id ? 'next' : 'todo';
  };

  return (
    <GurukulScreenShell showBack compact testID="gurukul-course" overlay={<GurukulAccessSheet {...accessSheet} />}>
      <View className="mb-3 h-12 w-12 items-center justify-center rounded-2xl" style={{ backgroundColor: `${courseAccent(course.id)}1F` }}>
        <CourseIcon courseId={course.id} size={44} />
      </View>
      <Text className="mb-1 font-label text-[12px] uppercase tracking-[2px]" style={{ color: badge }}>
        Course · {done}/{total} done{course.unlock === 'vow' ? ' · Vow' : ''}
      </Text>
      <Text className="font-headline-extra text-[37px] leading-[44px] tracking-[-0.6px] text-on-surface">{course.title}</Text>
      <Text className="mt-1 font-body text-sm text-on-surface-variant">{course.subtitle}</Text>

      <View className="mt-6">
        <SacredButton label={ctaLabel} onPress={() => openLesson(ctaLessonId)} fullWidth />
      </View>

      <SectionLabel>Lessons</SectionLabel>
      <View className="gap-1">
        {course.lesson_ids.map((lessonId, i) => {
          const lesson = getLesson(lessonId);
          if (!lesson) return null;
          return (
            <LessonRow
              key={lessonId}
              index={i}
              status={statusOf(lessonId)}
              lesson={{ id: lessonId, title: lesson.title, duration: 'Passage · reflection', category: course.title }}
              onPress={() => openLesson(lessonId)}
            />
          );
        })}
      </View>
      <Text testID="course-access-note" className="mt-4 font-body text-xs text-on-surface-variant">
        {course.unlock === 'vow'
          ? 'Opened by your 7-day streak. Finish every lesson for the course badge.'
          : signedIn
            ? 'Lessons are taken in order. Finish every lesson for the course badge.'
            : 'The first lesson is free. Sign in to continue and keep your badges.'}
      </Text>
    </GurukulScreenShell>
  );
}
