// The three Sacred Timing segments: Calendar (default), For you, Plan.
import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme-context';
import { hapticLight } from '@/lib/haptics';

export type TimingSegment = 'calendar' | 'forYou' | 'plan';

const SEGMENTS: { key: TimingSegment; label: string }[] = [
  { key: 'calendar', label: 'Calendar' },
  { key: 'forYou', label: 'For you' },
  { key: 'plan', label: 'Plan' },
];

export function TimingSegments({ value, onChange }: { value: TimingSegment; onChange: (s: TimingSegment) => void }) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="tablist" className="flex-row rounded-full border border-black/[0.05] bg-[rgba(232,225,212,0.62)] p-1 dark:border-white/[0.06] dark:bg-[rgba(37,38,38,0.62)]">
      {SEGMENTS.map((s) => {
        const on = s.key === value;
        return (
          <Pressable
            key={s.key}
            testID={`timing-segment-${s.key}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => { if (!on) { hapticLight(); onChange(s.key); } }}
            className="flex-1 items-center rounded-full py-2.5 active:opacity-70"
            style={on ? { backgroundColor: colors.secondaryFixed } : undefined}
          >
            <Text className="font-label text-[13px]" style={{ color: on ? colors.onPrimary : colors.onSurfaceVariant }}>{s.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** For you is step 2 of the Sacred Timing plan; until then a short note. */
export function ForYouPlaceholder() {
  return (
    <View testID="for-you-placeholder" className="gap-3 rounded-[24px] border border-black/[0.05] bg-[rgba(232,225,212,0.62)] p-6 dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.62)]">
      <Text className="font-label text-xs uppercase tracking-[2px] text-secondary-fixed">Coming soon</Text>
      <Text className="font-headline text-xl text-on-surface">Timings read for your chart</Text>
      <Text className="font-body text-sm leading-6 text-on-surface-variant">
        Each window coloured good, neutral or avoid for you, using your birth nakshatra and Moon sign (Tara Bala and Chandra Bala), with the rule behind every colour.
      </Text>
    </View>
  );
}
