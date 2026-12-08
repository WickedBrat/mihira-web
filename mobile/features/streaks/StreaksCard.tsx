// Profile: the three streaks, each with its best run and this week's free miss.
import React from 'react';
import { View } from 'react-native';
import { Flame, Sparkles } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme-context';
import { STREAK_IDS, STREAK_LABEL, UNLOCK_STREAK, type Streak, type StreakId } from '@/lib/streaks';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDate = (key: string) => `${Number(key.slice(8))} ${SHORT_MONTHS[Number(key.slice(5, 7)) - 1]}`;

export function freeMissLine(streak: Streak): string | null {
  if (streak.count === 0) return null;
  return streak.freeMissUsedOn ? `Free miss used ${shortDate(streak.freeMissUsedOn)}` : '1 free miss this week';
}

export function StreaksCard({ streaks, unlocked }: { streaks: Record<StreakId, Streak>; unlocked: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      testID="streaks-card"
      className="gap-4 rounded-[22px] border border-black/[0.06] bg-[rgba(232,225,212,0.62)] p-5 dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.62)]"
    >
      <Text className="font-label text-[12px] uppercase tracking-[2px] text-secondary-fixed">Streaks</Text>
      {STREAK_IDS.map((id) => {
        const s = streaks[id];
        const miss = freeMissLine(s);
        return (
          <View key={id} testID={`streaks-row-${id}`} className="flex-row items-center gap-3">
            <Flame size={18} color={colors.secondaryFixed} fill={s.doneToday ? colors.secondaryFixed : 'transparent'} strokeWidth={1.8} />
            <View className="flex-1">
              <Text className="font-body-medium text-[15px] text-on-surface">{STREAK_LABEL[id]}</Text>
              <Text className="font-body text-xs text-on-surface-variant">
                Best {s.best} {s.best === 1 ? 'day' : 'days'}{miss ? ` · ${miss}` : ''}
              </Text>
            </View>
            <Text className="font-headline text-[22px] text-on-surface">{s.count}</Text>
          </View>
        );
      })}
      <View className="flex-row items-center gap-2 border-t border-black/[0.06] pt-3 dark:border-white/[0.06]">
        <Sparkles size={14} color={colors.secondaryFixed} />
        <Text className="flex-1 font-body text-xs leading-[18px] text-on-surface-variant">
          {unlocked
            ? 'Your streak opened The Steady Mind and a special badge in Gurukul.'
            : `Reach ${UNLOCK_STREAK} days in any streak to open The Steady Mind and a special badge in Gurukul. One missed day a week is forgiven.`}
        </Text>
      </View>
    </View>
  );
}
