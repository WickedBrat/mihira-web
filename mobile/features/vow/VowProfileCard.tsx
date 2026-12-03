import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme-context';
import { VOWS } from '@/lib/onboardingNewStore';
import type { VowId, VowStatus } from '@/lib/vow';

/** Profile: the vow, its count, and changing it (restarts the count; a kept vow stays kept). */
export function VowProfileCard({ status, onChangeVow }: { status: VowStatus; onChangeVow: (vow: VowId) => void }) {
  const { colors } = useTheme();

  return (
    <View className="gap-2.5">
      <Text className="mb-0.5 px-1 font-label text-[12px] uppercase tracking-[1.5px] text-on-surface-variant">Your vow</Text>
      <View className="gap-3 rounded-[18px] border border-black/[0.06] bg-[rgba(232,225,212,0.62)] p-3.5 dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.62)]">
        <Text testID="vow-profile-count" className="font-body-medium text-base text-on-surface">
          {status.kept ? 'Kept' : `${status.count} of ${status.length} days`}
          {status.everKept && !status.kept ? ' · a vow already kept' : ''}
        </Text>
        <View className="flex-row gap-2">
          {VOWS.map((vow) => {
            const selected = vow.id === status.vow;
            return (
              <Pressable
                key={vow.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${vow.name}, ${vow.min} days`}
                onPress={() => {
                  if (!selected) onChangeVow(vow.id);
                }}
                className="flex-1 items-center gap-0.5 rounded-2xl px-2 py-2.5"
                style={{
                  backgroundColor: selected ? `${colors.primary}22` : `${colors.outlineVariant}22`,
                  borderWidth: 1,
                  borderColor: selected ? colors.primary : 'transparent',
                }}
              >
                <vow.icon size={20} color={selected ? colors.primary : colors.onSurfaceVariant} strokeWidth={1.75} />
                <Text className={`font-label text-[13px] ${selected ? 'text-primary' : 'text-on-surface'}`}>{vow.short}</Text>
                <Text className="font-body text-[12px] text-on-surface-variant">{vow.min} days</Text>
              </Pressable>
            );
          })}
        </View>
        <Text className="font-body text-[13px] leading-[19px] text-on-surface-variant">
          Changing your vow starts its count again tomorrow.
        </Text>
      </View>
    </View>
  );
}
