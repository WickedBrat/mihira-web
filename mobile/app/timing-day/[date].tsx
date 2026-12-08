// app/timing-day/[date].tsx
// Sacred Timing day view: one vertical timeline of Rahu Kaal, Yamaganda, Gulika, Durmuhurta,
// Abhijit, Brahma muhurta, Bhadra, tithi/nakshatra/yoga changes, Chaughadiya and Hora for the
// user's city. On today it scrolls to the period running now. Tap a period for its reason and
// source. Above the timeline, "For you": how the day sits with the person's birth Moon and any plan they saved for it.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { personalSpans } from '@core/vedic/personalDay';
import { ChevronLeft, MapPin, Sunrise, Sunset } from 'lucide-react-native';
import type { DayPeriod, PeriodQuality } from '@core/vedic/timing';
import { Text } from '@/components/ui/Text';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ErrorState } from '@/components/ui/ErrorState';
import { ConstellationLoader } from '@/components/ui/ConstellationLoader';
import { useTheme } from '@/lib/theme-context';
import { hapticLight } from '@/lib/haptics';
import { layout } from '@/lib/theme';
import { useDayTimings } from '@/features/muhurat/calendar/useSacredTiming';
import { ForYouCard } from '@/features/muhurat/personal/ForYouCard';
import { useBirthMoon } from '@/features/muhurat/personal/useBirthMoon';
import { plansByDate } from '@/features/muhurat/personal/personalModel';
import { useMuhuratHistory } from '@/features/muhurat/useMuhuratHistory';
import {
  clockOf, currentIndex, filterOf, instantOf, isRunning, shortDate, todayIn, MONTH_NAMES,
  type TimelineFilter,
} from '@/features/muhurat/calendar/calendarModel';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const FILTERS: { key: TimelineFilter; label: string }[] = [
  { key: 'key', label: 'Key times' },
  { key: 'chaughadiya', label: 'Chaughadiya' },
  { key: 'hora', label: 'Hora' },
];
const KIND_LABEL: Record<DayPeriod['kind'], string> = {
  'brahma-muhurta': 'Muhurta', 'rahu-kaal': 'Kaal', yamaganda: 'Kaal', gulika: 'Kaal', durmuhurta: 'Muhurta',
  abhijit: 'Muhurta', chaughadiya: 'Chaughadiya', hora: 'Hora', bhadra: 'Karana',
  'tithi-change': 'Tithi', 'nakshatra-change': 'Nakshatra', 'yoga-change': 'Yoga',
  eclipse: 'Grahan', sutak: 'Sutak',
};

function useQualityColors(): Record<PeriodQuality, string> {
  const { isDark, colors } = useTheme();
  return {
    good: isDark ? '#8fcf8a' : '#3f7d3a',
    avoid: colors.error,
    neutral: colors.onSurfaceVariant,
  };
}

const QUALITY_LABEL: Record<PeriodQuality, string> = { good: 'Good', avoid: 'Avoid', neutral: 'Neutral' };

function isValidDate(date: string | undefined): date is string {
  return !!date && /^\d{4}-\d{2}-\d{2}$/.test(date);
}

export default function TimingDayScreen() {
  const { date: rawDate } = useLocalSearchParams<{ date: string }>();
  const date = isValidDate(rawDate) ? rawDate : null;
  const { colors } = useTheme();
  const qualityColors = useQualityColors();
  const { data, isLoading, errorKind, retry } = useDayTimings(date);
  const { birth, missing: missingBirth } = useBirthMoon();
  const { items: savedSearches } = useMuhuratHistory();
  const spans = useMemo(() => (data && birth ? personalSpans(data.date, data.timeZone, birth) : null), [birth, data]);
  const dayPlans = useMemo(() => (data ? plansByDate(savedSearches).get(data.date) ?? [] : []), [data, savedSearches]);
  const [filters, setFilters] = useState<Set<TimelineFilter>>(() => new Set<TimelineFilter>(['key', 'chaughadiya']));
  const [selected, setSelected] = useState<DayPeriod | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const scrollRef = useRef<ScrollViewInstance>(null);
  const rowY = useRef<Record<number, number>>({});
  const timelineY = useRef(0);
  const scrolledFor = useRef<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const isToday = !!data && data.date === todayIn(data.timeZone);
  const shown = useMemo(() => (data?.periods ?? []).filter((p) => filters.has(filterOf(p))), [data, filters]);
  const target = isToday ? currentIndex(shown, now) : -1;

  // Scroll to the running period once the rows have been laid out.
  const onRowLayout = (i: number, y: number) => {
    rowY.current[i] = y;
    if (i !== target || !data || scrolledFor.current === data.date) return;
    scrolledFor.current = data.date;
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: Math.max(timelineY.current + y - 140, 0), animated: true }));
  };

  const toggle = (f: TimelineFilter) => {
    hapticLight();
    setFilters((prev) => {
      const next = new Set(prev);
      if (next.has(f) && next.size > 1) next.delete(f); else next.add(f);
      return next;
    });
  };

  const title = date
    ? `${WEEKDAYS[new Date(`${date}T12:00:00Z`).getUTCDay()]}, ${Number(date.slice(8))} ${MONTH_NAMES[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`
    : 'Day';

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <View className="flex-row items-center gap-2 px-4 pb-2 pt-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} hitSlop={10} className="h-10 w-10 items-center justify-center rounded-full active:opacity-60">
          <ChevronLeft size={24} color={colors.onSurface} />
        </Pressable>
        <View className="flex-1">
          <Text className="font-label text-[11px] uppercase tracking-[2px] text-secondary-fixed">Day timings{isToday ? ' · Today' : ''}</Text>
          <Text className="font-headline text-xl text-on-surface">{title}</Text>
        </View>
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={{ paddingHorizontal: layout.screenPaddingX, paddingBottom: 80, gap: 18 }} showsVerticalScrollIndicator={false}>
        {data ? (
          <View className="gap-3 rounded-[24px] border border-black/[0.05] bg-[rgba(232,225,212,0.62)] p-5 dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.62)]">
            <View className="flex-row items-center gap-1.5">
              <MapPin size={12} color={colors.onSurfaceVariant} />
              <Text className="font-body text-xs text-on-surface-variant">{data.location.label ?? data.timeZone}</Text>
            </View>
            <View className="flex-row gap-6">
              <View className="flex-row items-center gap-2">
                <Sunrise size={18} color={colors.secondaryFixed} />
                <Text className="font-body-medium text-[15px] text-on-surface">{clockOf(data.sunrise)}</Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Sunset size={18} color={colors.secondaryFixed} />
                <Text className="font-body-medium text-[15px] text-on-surface">{clockOf(data.sunset)}</Text>
              </View>
            </View>
          </View>
        ) : null}

        {data ? (
          <ForYouCard
            spans={spans}
            birth={birth}
            timeZone={data.timeZone}
            missingBirth={missingBirth}
            plans={dayPlans}
            onOpenPlan={(plan) => router.navigate(`/(tabs)/muhurat?saved=${encodeURIComponent(plan.item.id)}` as Href)}
            testID="day-for-you"
          />
        ) : null}

        <View className="flex-row flex-wrap gap-2">
          {FILTERS.map((f) => {
            const on = filters.has(f.key);
            return (
              <Pressable
                key={f.key}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => toggle(f.key)}
                className="rounded-full border px-4 py-2 active:opacity-70"
                style={{ borderColor: on ? colors.secondaryFixed : `${colors.outlineVariant}55`, backgroundColor: on ? `${colors.secondaryFixed}22` : 'transparent' }}
              >
                <Text className="font-label text-[13px]" style={{ color: on ? colors.secondaryFixed : colors.onSurfaceVariant }}>{f.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {isLoading && !data ? (
          <View className="items-center py-10"><ConstellationLoader size={140} message="Working out the day’s timings…" /></View>
        ) : null}
        {!date ? <Text className="font-body text-sm text-on-surface-variant">That date isn’t valid.</Text> : null}
        {errorKind && !data ? <ErrorState kind={errorKind} onRetry={retry} /> : null}
        {errorKind && data ? <ErrorState kind={errorKind} variant="inline" message="Showing timings saved on your phone." onRetry={retry} /> : null}

        <View onLayout={(e) => { timelineY.current = e.nativeEvent.layout.y; }}>
          {shown.map((p, i) => {
            const running = isToday && isRunning(p, now);
            const instant = p.start === p.end;
            const color = qualityColors[p.quality];
            const nextDay = data && p.start.slice(0, 10) !== data.date;
            return (
              <Pressable
                key={`${p.kind}-${p.start}-${i}`}
                testID={`period-${p.kind}-${i}`}
                accessibilityRole="button"
                accessibilityLabel={`${p.name}, ${clockOf(p.start)}${instant ? '' : ` to ${clockOf(p.end)}`}, ${QUALITY_LABEL[p.quality]}`}
                onLayout={(e) => onRowLayout(i, e.nativeEvent.layout.y)}
                onPress={() => { hapticLight(); setSelected(p); }}
                className="flex-row active:opacity-70"
              >
                <View className="w-[74px] pr-2 pt-3">
                  <Text className="text-right font-body-medium text-[13px] text-on-surface">{clockOf(p.start)}</Text>
                  {nextDay ? <Text className="text-right font-body text-[10px] text-on-surface-variant">{shortDate(p.start)}</Text> : null}
                </View>
                <View className="w-5 items-center">
                  <View className="w-px flex-1" style={{ backgroundColor: i === 0 ? 'transparent' : `${colors.outlineVariant}55` }} />
                  <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color, transform: [{ scale: running ? 1.4 : 1 }] }} />
                  <View className="w-px flex-[6]" style={{ backgroundColor: i === shown.length - 1 ? 'transparent' : `${colors.outlineVariant}55` }} />
                </View>
                {instant ? (
                  <View className="flex-1 py-2.5 pl-2">
                    <Text className="font-body text-[13px] text-on-surface-variant">{p.name}</Text>
                  </View>
                ) : (
                  <View
                    className="my-1.5 ml-2 flex-1 gap-0.5 rounded-2xl border px-3.5 py-2.5"
                    style={{
                      borderColor: running ? colors.secondaryFixed : `${colors.outlineVariant}33`,
                      backgroundColor: `${color}${p.quality === 'neutral' ? '0d' : '1a'}`,
                    }}
                  >
                    <View className="flex-row items-center gap-2">
                      <Text className="flex-1 font-body-medium text-[15px] text-on-surface">{p.name}{p.weak ? ' (weak today)' : ''}</Text>
                      {running ? <Text className="font-label text-[10px] uppercase tracking-[1px] text-secondary-fixed">Now</Text> : null}
                      <Text className="font-label text-[10px] uppercase tracking-[1px]" style={{ color }}>{QUALITY_LABEL[p.quality]}</Text>
                    </View>
                    <Text className="font-body text-xs text-on-surface-variant">
                      {clockOf(p.start)} – {clockOf(p.end)} · {KIND_LABEL[p.kind]}{p.night ? ' · night' : ''}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <BottomSheet visible={selected !== null} onClose={() => setSelected(null)}>
        {selected ? (
          <View className="gap-3 px-6 pb-6 pt-2" testID="period-sheet">
            <View className="flex-row items-center gap-2">
              <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: qualityColors[selected.quality] }} />
              <Text className="font-label text-xs uppercase tracking-[2px]" style={{ color: qualityColors[selected.quality] }}>
                {QUALITY_LABEL[selected.quality]}{selected.weak ? ' · weak today' : ''}
              </Text>
            </View>
            <Text className="font-headline text-2xl text-on-surface">{selected.name}</Text>
            <Text className="font-body-medium text-[15px] text-on-surface">
              {selected.start === selected.end
                ? `${clockOf(selected.start)}, ${shortDate(selected.start)}`
                : `${clockOf(selected.start)} – ${clockOf(selected.end)}${selected.end.slice(0, 10) !== selected.start.slice(0, 10) ? ` (${shortDate(selected.end)})` : ''}`}
            </Text>
            <Text className="font-body text-[15px] leading-6 text-on-surface">{selected.reason}</Text>
            <View className="gap-1 rounded-2xl bg-[rgba(232,225,212,0.5)] p-4 dark:bg-[rgba(37,38,38,0.6)]">
              <Text className="font-label text-[11px] uppercase tracking-[1.5px] text-on-surface-variant">How it’s worked out</Text>
              <Text className="font-body text-[13px] leading-5 text-on-surface-variant">{selected.source}</Text>
            </View>
            {selected.start !== selected.end ? (
              <Text className="font-body text-[11px] text-on-surface-variant">
                Duration {Math.round((instantOf(selected.end) - instantOf(selected.start)) / 60000)} min
              </Text>
            ) : null}
          </View>
        ) : null}
      </BottomSheet>
    </SafeAreaView>
  );
}
