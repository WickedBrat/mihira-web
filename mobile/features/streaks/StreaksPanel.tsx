// Daily: the three streaks on one line, and seven small lamps toward The Steady Mind (one lit for
// each day of the longest current streak) until any streak reaches seven and the course opens for good.
import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Flame, Lock, Sparkles } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme-context';
import { hapticLight } from '@/lib/haptics';
import { STREAK_IDS, UNLOCK_STREAK, type Streak, type StreakId } from '@/lib/streaks';

export const STEADY_MIND_COURSE_ID = 'the-steady-mind';

const SHORT_LABEL: Record<StreakId, string> = { alignment: 'Alignment', guidance: 'Guidance', gurukul: 'Gurukul' };

/** Days of the longest current streak toward the unlock (0–7). */
export function unlockProgress(streaks: Record<StreakId, Streak>): number {
  return Math.min(UNLOCK_STREAK, Math.max(...STREAK_IDS.map((id) => streaks[id].count)));
}

function openSteadyMind() {
  hapticLight();
  router.push({ pathname: '/gurukul/course/[id]', params: { id: STEADY_MIND_COURSE_ID } });
}

export function StreaksPanel({ streaks, unlocked }: { streaks: Record<StreakId, Streak>; unlocked: boolean }) {
  const { colors } = useTheme();
  const gold = colors.secondaryFixed;
  const lit = unlockProgress(streaks);
  const remaining = UNLOCK_STREAK - lit;

  return (
    <Pressable
      testID="streaks-panel"
      accessibilityRole="button"
      onPress={openSteadyMind}
      className="gap-3 rounded-[20px] border border-black/[0.06] bg-[rgba(232,225,212,0.5)] px-4 py-3.5 active:opacity-80 dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.5)]"
    >
      {/* The three streaks on one line. */}
      <View className="flex-row items-center justify-between">
        {STREAK_IDS.map((id) => {
          const s = streaks[id];
          return (
            <View
              key={id}
              testID={`streaks-panel-${id}`}
              accessibilityLabel={`${SHORT_LABEL[id]}: ${s.count}-day streak${s.doneToday ? ', done today' : ''}`}
              className="flex-row items-center gap-1.5"
            >
              <Flame size={14} color={gold} fill={s.doneToday ? gold : 'transparent'} strokeWidth={1.8} />
              <Text className="font-body-medium text-[15px] text-on-surface">{s.count}</Text>
              <Text className="font-body text-[12px] text-on-surface-variant">{SHORT_LABEL[id]}</Text>
            </View>
          );
        })}
      </View>

      {unlocked ? (
        <View testID="streaks-panel-open" className="flex-row items-center gap-1.5">
          <Sparkles size={12} color={gold} />
          <Text className="flex-1 font-body text-[12px] text-on-surface-variant">The Steady Mind is open in Gurukul</Text>
          <ChevronRight size={14} color={colors.onSurfaceVariant} />
        </View>
      ) : (
        <View testID="streaks-panel-path" className="flex-row items-center gap-3">
          {/* Seven small lamps: lit for each day of the longest current streak. */}
          <View className="flex-row items-center gap-[5px]" accessibilityLabel={`${lit} of ${UNLOCK_STREAK} days`}>
            {Array.from({ length: UNLOCK_STREAK }, (_, i) => {
              const on = i < lit;
              return (
                <View
                  key={i}
                  testID={on ? `streak-lamp-lit-${i}` : `streak-lamp-${i}`}
                  className="h-[7px] w-[7px] rounded-full"
                  style={{ backgroundColor: on ? gold : `${gold}33` }}
                />
              );
            })}
          </View>
          <View className="flex-1 flex-row items-center justify-end gap-1">
            <Lock size={11} color={colors.onSurfaceVariant} />
            <Text className="font-body text-[12px] text-on-surface-variant" numberOfLines={1}>
              {remaining === 1 ? '1 day' : `${remaining} days`} to The Steady Mind
            </Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}
