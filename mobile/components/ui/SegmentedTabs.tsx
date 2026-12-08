// The pill switch at the top of a tab (Sacred Timing: Calendar · For you · Plan; Guidance: Seek
// Guidance · Past chats).
import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme-context';
import { hapticLight } from '@/lib/haptics';

export interface SegmentedTab<K extends string> {
  key: K;
  label: string;
}

interface SegmentedTabsProps<K extends string> {
  tabs: SegmentedTab<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Each tab's testID is `${testIDPrefix}-${key}`. */
  testIDPrefix: string;
}

export function SegmentedTabs<K extends string>({ tabs, value, onChange, testIDPrefix }: SegmentedTabsProps<K>) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="tablist" className="flex-row rounded-full border border-black/[0.05] bg-[rgba(232,225,212,0.62)] p-1 dark:border-white/[0.06] dark:bg-[rgba(37,38,38,0.62)]">
      {tabs.map((tab) => {
        const on = tab.key === value;
        return (
          <Pressable
            key={tab.key}
            testID={`${testIDPrefix}-${tab.key}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => { if (!on) { hapticLight(); onChange(tab.key); } }}
            className="flex-1 items-center rounded-full py-2.5 active:opacity-70"
            style={on ? { backgroundColor: colors.secondaryFixed } : undefined}
          >
            <Text className="font-label text-[13px]" style={{ color: on ? colors.onPrimary : colors.onSurfaceVariant }}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
