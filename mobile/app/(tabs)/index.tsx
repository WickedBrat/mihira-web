import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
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
import { useTheme } from '@/lib/theme-context';
import { useTabBarInset } from '@/lib/tabBarInset';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { refreshDaily } from '@/lib/dailyRefresh';
import { useToast } from '@/components/ui/ToastProvider';
import { useIsOffline } from '@/lib/connectivity';
import { recordVowPart } from '@/lib/vow';
import { analytics } from '@/lib/analytics';
import { useVow } from '@/features/vow/useVow';
import { StreaksPanel } from '@/features/streaks/StreaksPanel';
import { UpdateBanner } from '@/components/ui/AppUpdate';

/** How long the pull-to-refresh spinner shows at least, so a quick check is still seen. */
const MIN_REFRESH_MS = 900;

/** Every section shares one centred column: 480pt of content on tablets, the full width on phones. */
const COLUMN = {
  width: '100%',
  maxWidth: 480 + layout.screenPaddingX * 2,
  paddingHorizontal: layout.screenPaddingX,
} as const;

export default function HomeScreen() {
  const { chart, focusAreas, gender, isLoading, errorKind, isShowingEarlier, missingBirthField, retry } = useDailyAlignment();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarInset = useTabBarInset();
  // Pull down: the alignment, Sacred Today and the quote each load again if theirs has expired
  // (an earlier day's) or failed.
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { showToast } = useToast();
  const isOffline = useIsOffline();
  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    // The spinner stays at least a moment, even when everything was already today's.
    const minimum = new Promise((resolve) => setTimeout(resolve, MIN_REFRESH_MS));
    void Promise.all([refreshDaily(), minimum])
      .then(([outcome]) => {
        if (outcome === 'fresh') showToast({ type: 'success', title: 'You’re up to date for today' });
        else if (outcome === 'updated') showToast({ type: 'success', title: 'Updated for today' });
        else {
          showToast({
            type: 'error',
            title: 'Couldn’t refresh',
            message: isOffline ? 'You’re offline. Showing what’s saved on your phone.' : 'Showing what’s saved. Try again in a moment.',
          });
        }
      })
      .finally(() => setIsRefreshing(false));
  }, [isOffline, showToast]);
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
        alignment_streak: vowStatus?.streaks.alignment.count ?? 0,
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
        contentContainerStyle={{ paddingTop: 64, paddingBottom: 176 + tabBarInset, alignItems: 'center' }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          // The native spinner doesn't show reliably here; the small loader below the status bar shows instead.
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="transparent" colors={[colors.secondaryFixed]} progressBackgroundColor={colors.surface} />
        }
      >
        <PageHero
          meta="Daily Alignment"
          title="Your Daily Alignment"
          subtitle="A grounded reading for the day ahead."
          style={{ paddingBottom: 40, paddingHorizontal: layout.screenPaddingX }}
        />

        <View style={COLUMN}>
          <UpdateBanner style={{ marginBottom: 24 }} />
        </View>

        {/* Glow Hero Quote Card */}
        <View style={COLUMN}>
          <GlowCard>
            <DailyArthCard />
          </GlowCard>
        </View>

        {vowStatus ? (
          <View className="mt-8" style={COLUMN}>
            <StreaksPanel streaks={vowStatus.streaks} unlocked={vowStatus.everKept} />
          </View>
        ) : null}

        {/* What's Special Today */}
        {todayEvents.length > 0 && (
          <View className="mt-[52px] gap-5" style={COLUMN}>
            <View className="gap-1.5">
              <Text className="font-label text-xs uppercase tracking-[3px] text-secondary-fixed">✦  Sacred Today</Text>
            </View>
            <View className="gap-2.5">
              {todayEvents.map((day) => (
                <SacredDayCard key={day.id} event={day} />
              ))}
            </View>
          </View>
        )}

        {/* Celestial Alignment */}
        <View className="mb-10 mt-16" style={COLUMN}>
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

      {isRefreshing ? (
        <Animated.View
          entering={FadeIn.duration(160)}
          exiting={FadeOut.duration(200)}
          pointerEvents="none"
          testID="daily-refresh-loader"
          className="absolute left-0 right-0 items-center"
          style={{ top: insets.top + 10 }}
        >
          <View
            className="h-9 w-9 items-center justify-center rounded-full border"
            style={{ backgroundColor: colors.surface, borderColor: `${colors.secondaryFixed}55` }}
          >
            <ActivityIndicator size="small" color={colors.secondaryFixed} />
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}
