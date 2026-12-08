// "For you": how a day sits with the person's birth Moon (Tara Bala and Chandra Bala), when the
// Moon changes during the day, and the Muhurat plans they saved for that date.
import React from 'react';
import { Pressable, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Bookmark, ChevronRight } from 'lucide-react-native';
import { localIso } from '@core/vedic/localTime';
import type { BirthMoon, DayFeel, PersonalSpan } from '@core/vedic/personalDay';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme-context';
import { hapticLight } from '@/lib/haptics';
import { clockOf } from '../calendar/calendarModel';
import { windowTime } from '../MuhuratCard';
import { FEEL_SHORT, personalCopy, planTitle, type DatedPlan } from './personalModel';

export function useFeelColors(): Record<DayFeel, string> {
  const { colors } = useTheme();
  return { strong: colors.secondaryFixed, steady: colors.onSurfaceVariant, careful: colors.onSurfaceVariant };
}

interface Props {
  /** "Today", "Tue 8 Dec"… shown beside the label. */
  dayLabel?: string | null;
  spans: PersonalSpan[] | null;
  birth: BirthMoon | null;
  /** The place's time zone, for the time the Moon changes. */
  timeZone: string;
  /** True once the profile has loaded without a birth date. */
  missingBirth: boolean;
  plans: DatedPlan[];
  onOpenPlan: (plan: DatedPlan) => void;
  /** Opens the day view (the calendar's card); omitted in the day view itself. */
  onPress?: () => void;
  testID?: string;
}

export function ForYouCard({ dayLabel, spans, birth, timeZone, missingBirth, plans, onOpenPlan, onPress, testID = 'for-you-card' }: Props) {
  const { colors } = useTheme();
  const feelColors = useFeelColors();
  const first = spans?.[0] ?? null;
  const copy = first && birth ? personalCopy(first.reading, birth) : null;
  const later = spans && birth ? spans.slice(1) : [];

  if (!copy && !missingBirth && plans.length === 0) return null;

  const body = (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="font-label text-xs uppercase tracking-[2px] text-secondary-fixed">
          For you{dayLabel ? ` · ${dayLabel}` : ''}
        </Text>
        {onPress ? <ChevronRight size={16} color={colors.onSurfaceVariant} /> : null}
      </View>

      {copy && first ? (
        <View className="gap-1.5" testID={`${testID}-reading`}>
          <Text className="font-headline text-xl" style={{ color: first.reading.feel === 'strong' ? feelColors.strong : colors.onSurface }}>
            {copy.title}
          </Text>
          <Text className="font-body text-sm leading-[21px] text-on-surface-variant">{copy.tara}</Text>
          <Text className="font-body text-sm leading-[21px] text-on-surface-variant">{copy.chandra}</Text>
          {later.map((span) => {
            const next = personalCopy(span.reading, birth!);
            return (
              <View key={span.start} className="mt-1 gap-1 border-t border-black/[0.06] pt-2.5 dark:border-white/[0.06]">
                <Text className="font-body-medium text-[13px] text-on-surface">
                  From {clockOf(localIso(span.start, timeZone))}: {FEEL_SHORT[span.reading.feel]}
                </Text>
                <Text className="font-body text-[13px] leading-[20px] text-on-surface-variant">{next.tara}</Text>
                {span.reading.sign !== first.reading.sign ? (
                  <Text className="font-body text-[13px] leading-[20px] text-on-surface-variant">{next.chandra}</Text>
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}

      {!copy && missingBirth ? (
        <Pressable
          testID={`${testID}-add-birth`}
          accessibilityRole="button"
          onPress={() => {
            hapticLight();
            router.push('/(tabs)/profile?edit=birth_dt' as Href);
          }}
          className="active:opacity-70"
        >
          <Text className="font-body text-sm leading-[21px] text-on-surface-variant">
            Add your birth date in Profile to see how each day sits with your Moon.
          </Text>
        </Pressable>
      ) : null}

      {plans.map((plan) => (
        <Pressable
          key={plan.item.id}
          testID={`${testID}-plan-${plan.item.id}`}
          accessibilityRole="button"
          onPress={() => {
            hapticLight();
            onOpenPlan(plan);
          }}
          className="flex-row items-center gap-2.5 rounded-2xl px-3 py-2.5 active:opacity-70"
          style={{ backgroundColor: `${colors.primary}1a` }}
        >
          <Bookmark size={14} color={colors.primary} />
          <View className="flex-1">
            <Text className="font-body-medium text-[14px] text-on-surface" numberOfLines={1}>{planTitle(plan.item)}</Text>
            <Text className="font-body text-xs text-on-surface-variant">Your plan · best window {windowTime(plan.start, plan.timeZone)}</Text>
          </View>
          <ChevronRight size={14} color={colors.onSurfaceVariant} />
        </Pressable>
      ))}
    </View>
  );

  const card = 'rounded-[24px] border border-black/[0.05] bg-[rgba(232,225,212,0.62)] p-5 dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.62)]';
  if (!onPress) return <View testID={testID} className={card}>{body}</View>;
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} className={`${card} active:opacity-80`}>
      {body}
    </Pressable>
  );
}
