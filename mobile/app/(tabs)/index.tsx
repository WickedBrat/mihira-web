import React, { useEffect, useRef } from 'react';
import {
  View,
  ScrollView,
} from 'react-native';
import { Text } from '@/components/ui/Text';
import { GlowCard } from '@/components/ui/GlowCard';
import { PageHero } from '@/components/ui/PageHero';
import { PageFooter } from '@/components/ui/PageFooter';
import { DailyArthCard } from '@/features/daily/DailyArthCard';
import { SacredDayCard } from '@/features/daily/SacredDayCard';
import { DailyAlignmentCard } from '@/features/horoscope/DailyAlignmentCard';
import { useDailyAlignment } from '@/features/horoscope/useDailyAlignment';
import { useCalendarEvents } from '@/features/daily/useCalendarEvents';
import { layout } from '@/lib/theme';
import { useUser } from '@/lib/auth';
import { recordVowPart } from '@/lib/vow';
import { analytics } from '@/lib/analytics';
import { useVow } from '@/features/vow/useVow';
import { VowProgressCard } from '@/features/vow/VowProgressCard';

export default function HomeScreen() {
  const { chart, focusAreas, gender, isLoading, errorKind, isShowingEarlier, missingBirthField, retry } = useDailyAlignment();
  const { events: todayEvents } = useCalendarEvents();
  const { user } = useUser();
  const { status: vowStatus } = useVow();

  // The Daily tab's alignment loaded: part of every vow.
  const alignmentLoaded = !isLoading && !errorKind && focusAreas.length > 0;
  useEffect(() => {
    if (alignmentLoaded) void recordVowPart('alignment').catch(() => {});
  }, [alignmentLoaded]);

  // One view or failure per mount of the tab, not one per re-render.
  const reportedAlignment = useRef(false);
  useEffect(() => {
    if (reportedAlignment.current || isLoading) return;
    if (alignmentLoaded) {
      reportedAlignment.current = true;
      analytics.dailyAlignmentViewed({
        focus_area_count: focusAreas.length,
        sacred_day_count: todayEvents.length,
        has_vow: Boolean(vowStatus),
      });
    } else if (errorKind) {
      reportedAlignment.current = true;
      analytics.dailyAlignmentFailed({ error_kind: errorKind, showing_earlier: isShowingEarlier });
    }
  }, [alignmentLoaded, errorKind, focusAreas.length, isLoading, isShowingEarlier, todayEvents.length, vowStatus]);

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingTop: 64, paddingBottom: 176, alignItems: 'center' }}
        showsVerticalScrollIndicator={false}
      >
        <PageHero
          meta="Daily Alignment"
          title="Your Daily Alignment"
          subtitle="A grounded reading for the day ahead."
          style={{ paddingBottom: 40, paddingHorizontal: layout.screenPaddingX }}
        />

        {/* Glow Hero Quote Card */}
        <GlowCard style={{ alignSelf: 'stretch', maxWidth: 480, marginHorizontal: layout.screenPaddingX }}>
          <DailyArthCard />
        </GlowCard>

        {vowStatus ? (
          <View className="mt-10 max-w-[480px] self-stretch" style={{ paddingHorizontal: layout.screenPaddingX }}>
            <VowProgressCard status={vowStatus} />
          </View>
        ) : null}

        {/* What's Special Today */}
        {todayEvents.length > 0 && (
          <View className="mt-[52px] self-stretch gap-5">
            <View className="gap-1.5" style={{ paddingHorizontal: layout.screenPaddingX }}>
              <Text className="font-label text-xs uppercase tracking-[3px] text-secondary-fixed">✦  Sacred Today</Text>
            </View>
            <View className="gap-2.5" style={{ paddingHorizontal: layout.screenPaddingX }}>
              {todayEvents.map((day) => (
                <SacredDayCard key={day.id} event={day} />
              ))}
            </View>
          </View>
        )}

        {/* Celestial Alignment */}
        <View className="mb-10 mt-16 max-w-[480px] self-stretch" style={{ paddingHorizontal: layout.screenPaddingX }}>
          <View className="mb-7 gap-2.5">
            <Text className="font-label text-[12px] uppercase leading-4 tracking-[2.6px] text-secondary-fixed">Based on your horoscope</Text>
            <Text className="font-headline-extra text-[37px] leading-[44px] tracking-[-0.4px] text-on-surface">
              Where to place your energy
            </Text>
          </View>

          <DailyAlignmentCard
            chart={chart}
            focusAreas={focusAreas}
            gender={gender ?? user?.gender}
            isLoading={isLoading}
            errorKind={errorKind}
            isShowingEarlier={isShowingEarlier}
            missingBirthField={missingBirthField}
            onRetry={retry}
          />
        </View>

        <PageFooter />
      </ScrollView>
    </View>
  );
}
