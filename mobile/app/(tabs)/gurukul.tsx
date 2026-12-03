import React, { useCallback, useMemo, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ChevronRight, Flame } from 'lucide-react-native';
import type { AskTopic } from '@core/types/ask';
import { recommendCourses } from '@core/gurukul/recommend';
import { Text } from '@/components/ui/Text';
import { analytics } from '@/lib/analytics';
import { loadAskContext, loadAskHistory } from '@/lib/askStorage';
import { useVow } from '@/features/vow/useVow';
import { BadgeShelf } from '@/features/gurukul/Badges';
import { CategoryCard } from '@/features/gurukul/CategoryCard';
import { FeaturedCard } from '@/features/gurukul/FeaturedCard';
import { ForYouCard } from '@/features/gurukul/ForYouCard';
import { GurukulAccessSheet } from '@/features/gurukul/GurukulAccessSheet';
import { GurukulScreenShell, SectionLabel, useGurukulPalette } from '@/features/gurukul/GurukulScreenShell';
import { VowStrip } from '@/features/gurukul/VowStrip';
import { continueLesson, courseProgress, getCourse, gurukul } from '@/features/gurukul/content';
import { isCourseOpen } from '@/features/gurukul/access';
import { CourseIcon, GITA_ICON_URI, courseAccent } from '@/features/gurukul/courseStyle';
import { badgeViews, useGurukulProgress } from '@/features/gurukul/useGurukulProgress';
import { useLessonAccess } from '@/features/gurukul/useLessonAccess';

async function loadRecentAskTopics(): Promise<AskTopic[]> {
  const [history, context] = await Promise.all([loadAskHistory(), loadAskContext()]);
  const topics = history.map((h) => h.topic).reverse(); // stored oldest first
  if (context.lastTopic && topics[0] !== context.lastTopic) topics.unshift(context.lastTopic);
  return topics;
}

export default function GurukulScreen() {
  const { badge, body, colors } = useGurukulPalette();
  const { progress, completedCount, streak, isLoaded } = useGurukulProgress();
  const { status: vowStatus } = useVow();
  const { vowKept, signedIn, openLesson, accessSheet } = useLessonAccess();
  const [recentTopics, setRecentTopics] = useState<AskTopic[]>([]);
  const badges = badgeViews(progress, vowKept);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void loadRecentAskTopics().then((t) => { if (active) setRecentTopics(t); });
      return () => { active = false; };
    }, [])
  );

  useFocusEffect(
    useCallback(() => {
      if (isLoaded) analytics.gurukulViewed({ completed_count: completedCount, streak, badge_count: badges.length });
      // Once per focus, after progress has loaded.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoaded])
  );

  const openCourses = useMemo(() => gurukul.courses.filter((c) => isCourseOpen(c, vowKept)), [vowKept]);
  const forYou = useMemo(() => recommendCourses(recentTopics, openCourses, 2), [recentTopics, openCourses]);
  const next = continueLesson(progress, forYou[0], openCourses);
  const isNewUser = completedCount === 0 && !progress.current;

  const openCourse = (courseId: string, source: 'continue' | 'for_you' | 'courses') => {
    analytics.gurukulCourseOpened({ course_id: courseId, source });
    router.push({ pathname: '/gurukul/course/[id]', params: { id: courseId } });
  };

  return (
    <GurukulScreenShell bottomInset={110} testID="gurukul-home" overlay={<GurukulAccessSheet {...accessSheet} />}>
      <Text className="mb-2 font-label text-[12px] uppercase tracking-[2px]" style={{ color: badge }}>
        Gurukul
      </Text>
      <Text className="font-headline-extra text-[42px] leading-[48px] tracking-[-0.8px] text-on-surface">
        Wisdom for your life
      </Text>
      <View className="mt-3 flex-row items-center gap-2" testID="gurukul-stats">
        <Flame size={14} color={badge} />
        <Text className="font-body text-sm" style={{ color: body }}>
          {completedCount} {completedCount === 1 ? 'lesson' : 'lessons'} · {streak}-day streak · {badges.length} {badges.length === 1 ? 'badge' : 'badges'}
        </Text>
      </View>

      {vowStatus ? <VowStrip status={vowStatus} /> : null}

      {next ? (
        <View className="mt-6">
          <FeaturedCard
            eyebrow={isNewUser ? 'Start here' : 'Continue'}
            title={next.title}
            description={gurukul.passages[next.passage_id]?.relevance_reason ?? ''}
            duration={`Lesson ${next.index + 1} · ${getCourse(next.course_id)?.title ?? ''}`}
            ctaLabel={progress.current?.lessonId === next.id ? 'Continue lesson' : 'Begin lesson'}
            onBegin={() => openLesson(next.id)}
          />
        </View>
      ) : null}

      {forYou.length && !isNewUser ? (
        <>
          <SectionLabel>For you</SectionLabel>
          <View className="gap-3">
            {forYou.map((c) => (
              <ForYouCard key={c.id} course={c} done={courseProgress(c, progress).done} onPress={() => openCourse(c.id, 'for_you')} />
            ))}
          </View>
        </>
      ) : null}

      <SectionLabel>Courses</SectionLabel>
      <View className="gap-3">
        {chunk(gurukul.courses, 2).map((row) => (
          <View key={row.map((c) => c.id).join()} className="flex-row gap-3">
            {row.map((c) => {
              const { done, total } = courseProgress(c, progress);
              const open = isCourseOpen(c, vowKept);
              return (
                <CategoryCard
                  key={c.id}
                  testID={`course-card-${c.id}`}
                  icon={<CourseIcon courseId={c.id} size={84} />}
                  title={c.title}
                  sessionCount={open ? `${done}/${total} lessons` : 'Opens with a kept vow'}
                  progress={total ? done / total : 0}
                  accentColor={courseAccent(c.id)}
                  locked={!open}
                  onPress={() => openCourse(c.id, 'courses')}
                />
              );
            })}
            {row.length === 1 ? <View className="flex-1" /> : null}
          </View>
        ))}
      </View>

      <SectionLabel>Your badges</SectionLabel>
      <BadgeShelf badges={badges} signedIn={signedIn} />

      <SectionLabel>Read the Gita</SectionLabel>
      <Pressable
        testID="open-reader"
        accessibilityRole="button"
        onPress={() => router.push('/gurukul/gita')}
        className="flex-row items-center gap-4 rounded-3xl border border-black/[0.05] bg-[rgba(232,225,212,0.6)] p-5 active:opacity-80 dark:border-white/[0.04] dark:bg-[rgba(37,38,38,0.6)]"
      >
        <View className="h-12 w-12 items-center justify-center rounded-2xl" style={{ backgroundColor: `${badge}1F` }}>
          <Image source={{ uri: GITA_ICON_URI }} style={{ width: 44, height: 44 }} resizeMode="contain" />
        </View>
        <View className="flex-1">
          <Text className="font-headline text-xl text-on-surface">The Bhagavad Gita</Text>
          <Text className="mt-0.5 font-body text-xs text-on-surface-variant">
            {gurukul.chapters.length} chapters · {gurukul.chapters.reduce((n, c) => n + c.verse_count, 0)} verses · always free
          </Text>
        </View>
        <ChevronRight size={16} color={colors.onSurfaceVariant} />
      </Pressable>
    </GurukulScreenShell>
  );
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
