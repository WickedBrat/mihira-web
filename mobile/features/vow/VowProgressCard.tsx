import React from 'react';
import { View } from 'react-native';
import { Check } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme-context';
import { getVow } from '@/lib/onboardingNewStore';
import { VOW_PART_LABEL, VOW_PARTS, type VowStatus } from '@/lib/vow';

/** Daily tab: the vow's count against its length, and what is left today. */
export function VowProgressCard({ status }: { status: VowStatus }) {
  const { colors } = useTheme();
  const vow = getVow(status.vow);
  const fraction = Math.min(status.count / status.length, 1);

  return (
    <View
      testID="vow-progress-card"
      className="gap-3 rounded-[22px] border border-black/[0.06] bg-[rgba(232,225,212,0.62)] p-4 dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.62)]"
    >
      <View className="flex-row items-baseline justify-between">
        <Text className="font-label text-[11px] uppercase tracking-[2px] text-secondary-fixed">
          {vow.emoji} {vow.name} vow
        </Text>
        <Text className="font-body-medium text-[15px] text-on-surface">
          {status.kept ? 'Kept' : `${status.count} of ${status.length}`}
        </Text>
      </View>

      <View className="h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: `${colors.outlineVariant}55` }}>
        <View className="h-full rounded-full" style={{ width: `${fraction * 100}%`, backgroundColor: colors.primary }} />
      </View>

      {status.kept ? (
        <Text className="font-body text-[14px] leading-5 text-on-surface-variant">
          You kept your vow. It stays kept.
        </Text>
      ) : status.todayRemaining.length === 0 ? (
        <Text className="font-body text-[14px] leading-5 text-on-surface-variant">Today's practice is complete.</Text>
      ) : (
        <View className="gap-2">
          <Text className="font-body text-[13px] text-on-surface-variant">Today</Text>
          <View className="flex-row flex-wrap gap-2">
            {VOW_PARTS[status.vow].map((part) => {
              const done = status.todayDone.includes(part);
              return (
                <View
                  key={part}
                  className="flex-row items-center gap-1.5 rounded-full px-3 py-1.5"
                  style={{ backgroundColor: done ? `${colors.primary}22` : `${colors.outlineVariant}33` }}
                >
                  {done ? <Check size={13} color={colors.primary} /> : null}
                  <Text className={`font-label text-[12px] ${done ? 'text-primary' : 'text-on-surface-variant'}`}>
                    {VOW_PART_LABEL[part]}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}
