// Sacred Timing › Calendar: a month grid for the user's city with festivals, Ekadashis (with
// parana), eclipses (local visibility and sutak), Purnima and Amavasya. Tap a date for its day view; tap a festival or Ekadashi for its
// sacred-day page.
import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { ChevronLeft, ChevronRight, MapPin } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { ErrorState } from '@/components/ui/ErrorState';
import { ConstellationLoader } from '@/components/ui/ConstellationLoader';
import { useTheme } from '@/lib/theme-context';
import { hapticLight } from '@/lib/haptics';
import {
  eventsByDate, eventsInMonth, monthGrid, todayIn, MONTH_NAMES, WEEKDAY_INITIALS,
  type CalendarEvent, type CalendarEventKind,
} from './calendarModel';
import { useSacredCalendar } from './useSacredTiming';

export const CALENDAR_YEAR_MIN = 2025;
export const CALENDAR_YEAR_MAX = 2030;

export function useEventColors(): Record<CalendarEventKind, string> {
  const { colors, isDark } = useTheme();
  return {
    festival: colors.secondaryFixed,
    ekadashi: isDark ? '#8fcf8a' : '#3f7d3a',
    eclipse: isDark ? '#e0896b' : '#b4532f',
    purnima: isDark ? '#f3e6c4' : '#b39a5b',
    amavasya: isDark ? '#8a8fa8' : '#4b5068',
  };
}

const KIND_LABEL: Record<CalendarEventKind, string> = {
  festival: 'Festival', ekadashi: 'Ekadashi', eclipse: 'Eclipse', purnima: 'Purnima', amavasya: 'Amavasya',
};

export function openDayView(date: string) {
  hapticLight();
  // Cast until expo-router regenerates its typed-routes file (it does on the next `expo start`).
  router.push(`/timing-day/${date}` as Href);
}

function openEvent(event: CalendarEvent) {
  if (event.sacredDayId) {
    hapticLight();
    router.push({ pathname: '/sacred-day/[id]', params: { id: event.sacredDayId } });
  } else {
    openDayView(event.date);
  }
}

export function CalendarSegment() {
  const { colors } = useTheme();
  const eventColors = useEventColors();
  const initialToday = useMemo(() => todayIn(null), []);
  const [cursor, setCursor] = useState(() => ({
    year: Math.min(Math.max(Number(initialToday.slice(0, 4)), CALENDAR_YEAR_MIN), CALENDAR_YEAR_MAX),
    month: Number(initialToday.slice(5, 7)) - 1,
  }));
  const { data, isLoading, errorKind, retry } = useSacredCalendar(cursor.year);
  const today = data ? todayIn(data.timeZone) : initialToday;
  const events = useMemo(() => eventsByDate(data), [data]);
  const weeks = useMemo(() => monthGrid(cursor.year, cursor.month), [cursor]);
  const monthEvents = useMemo(() => eventsInMonth(events, cursor.year, cursor.month), [events, cursor]);

  const canPrev = cursor.year > CALENDAR_YEAR_MIN || cursor.month > 0;
  const canNext = cursor.year < CALENDAR_YEAR_MAX || cursor.month < 11;
  const step = (delta: number) => {
    hapticLight();
    setCursor(({ year, month }) => {
      const m = month + delta;
      return { year: year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 };
    });
  };

  return (
    <View className="gap-5" testID="calendar-segment">
      <View className="gap-4 rounded-[24px] border border-black/[0.05] bg-[rgba(232,225,212,0.62)] p-5 dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.62)]">
        <View className="flex-row items-center justify-between">
          <Pressable accessibilityRole="button" accessibilityLabel="Previous month" disabled={!canPrev} onPress={() => step(-1)} hitSlop={10} className="h-9 w-9 items-center justify-center rounded-full active:opacity-60" style={{ opacity: canPrev ? 1 : 0.3 }}>
            <ChevronLeft size={20} color={colors.onSurface} />
          </Pressable>
          <Text className="font-headline text-xl text-on-surface">{MONTH_NAMES[cursor.month]} {cursor.year}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Next month" disabled={!canNext} onPress={() => step(1)} hitSlop={10} className="h-9 w-9 items-center justify-center rounded-full active:opacity-60" style={{ opacity: canNext ? 1 : 0.3 }}>
            <ChevronRight size={20} color={colors.onSurface} />
          </Pressable>
        </View>

        {data?.location ? (
          <View className="flex-row items-center justify-center gap-1.5">
            <MapPin size={12} color={colors.onSurfaceVariant} />
            <Text className="font-body text-xs text-on-surface-variant">
              {data.location.label ?? data.location.timeZone}{data.location.source === 'default' ? ' (default city)' : ''}
            </Text>
          </View>
        ) : null}

        <View>
          <View className="mb-1 flex-row">
            {WEEKDAY_INITIALS.map((d, i) => (
              <Text key={i} className="flex-1 text-center font-label text-[11px] uppercase tracking-[1px] text-on-surface-variant">{d}</Text>
            ))}
          </View>
          {weeks.map((week, wi) => (
            <View key={wi} className="flex-row">
              {week.map((date, di) => {
                if (!date) return <View key={di} className="h-[52px] flex-1" />;
                const dayEvents = events.get(date) ?? [];
                const isToday = date === today;
                const label = `${Number(date.slice(8))} ${MONTH_NAMES[cursor.month]}${dayEvents.length ? `, ${dayEvents.map((e) => e.title).join(', ')}` : ''}`;
                return (
                  <Pressable
                    key={date}
                    testID={`calendar-day-${date}`}
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    onPress={() => openDayView(date)}
                    className="h-[52px] flex-1 items-center justify-center rounded-2xl active:opacity-60"
                  >
                    <View
                      className="h-8 w-8 items-center justify-center rounded-full"
                      style={isToday ? { backgroundColor: colors.secondaryFixed } : undefined}
                    >
                      <Text
                        className="font-body-medium text-[15px]"
                        style={{ color: isToday ? colors.onPrimary : colors.onSurface }}
                      >
                        {Number(date.slice(8))}
                      </Text>
                    </View>
                    <View className="mt-0.5 h-1.5 flex-row gap-[3px]">
                      {dayEvents.slice(0, 3).map((e) => (
                        <View key={e.key} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: eventColors[e.kind] }} />
                      ))}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        <View className="flex-row flex-wrap justify-center gap-x-4 gap-y-1">
          {(Object.keys(KIND_LABEL) as CalendarEventKind[]).map((k) => (
            <View key={k} className="flex-row items-center gap-1.5">
              <View className="h-2 w-2 rounded-full" style={{ backgroundColor: eventColors[k] }} />
              <Text className="font-body text-[11px] text-on-surface-variant">{KIND_LABEL[k]}</Text>
            </View>
          ))}
        </View>
      </View>

      {isLoading && !data ? (
        <View className="items-center py-6">
          <ConstellationLoader size={120} message="Reading the panchang for your city…" />
        </View>
      ) : null}
      {errorKind && !data ? <ErrorState kind={errorKind} onRetry={retry} /> : null}
      {errorKind && data ? <ErrorState kind={errorKind} variant="inline" message="Showing the calendar saved on your phone." onRetry={retry} /> : null}

      {data ? (
        <View className="gap-2.5">
          <Text className="font-label text-xs uppercase tracking-[2px] text-on-surface-variant">This month</Text>
          {monthEvents.length === 0 ? (
            <Text className="font-body text-sm text-on-surface-variant">No festivals or vrats this month.</Text>
          ) : (
            monthEvents.map((e) => (
              <Pressable
                key={e.key}
                testID={`calendar-event-${e.key}`}
                accessibilityRole="button"
                onPress={() => openEvent(e)}
                className="flex-row items-center gap-3.5 rounded-2xl border border-black/[0.05] bg-[rgba(232,225,212,0.5)] px-4 py-3.5 active:opacity-70 dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.5)]"
              >
                <View className="w-11 items-center">
                  <Text className="font-headline text-xl text-on-surface">{Number(e.date.slice(8))}</Text>
                  <Text className="font-label text-[10px] uppercase tracking-[1px] text-on-surface-variant">
                    {MONTH_NAMES[Number(e.date.slice(5, 7)) - 1].slice(0, 3)}
                  </Text>
                </View>
                <View className="h-9 w-[3px] rounded-full" style={{ backgroundColor: eventColors[e.kind] }} />
                <View className="flex-1 gap-0.5">
                  <Text className="font-body-medium text-[15px] text-on-surface">{e.title}</Text>
                  {e.detail ? <Text className="font-body text-xs leading-[18px] text-on-surface-variant">{e.detail}</Text> : null}
                </View>
                <ChevronRight size={16} color={colors.onSurfaceVariant} />
              </Pressable>
            ))
          )}
          <Text className="pt-1 font-body text-[11px] leading-[16px] text-on-surface-variant">
            Dates follow Drik Panchang’s Smarta rules for your city. Eclipse times and sutak are for your city; tap one for the day’s timeline.
          </Text>
        </View>
      ) : null}
    </View>
  );
}
