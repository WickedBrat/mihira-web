import React from 'react';
import {
  Pressable,
  View,
} from 'react-native';
import { Lock } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { hapticLight } from '@/lib/haptics';
import { useTheme } from '@/lib/theme-context';

interface CategoryCardProps {
  icon: React.ReactNode;
  title: string;
  sessionCount: string;
  progress: number;
  accentColor: string;
  locked?: boolean;
  onPress?: () => void;
  testID?: string;
}

export function CategoryCard({ icon, title, sessionCount, progress, accentColor, locked, onPress, testID }: CategoryCardProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${sessionCount}${locked ? ', some lessons need Plus' : ''}`}
      onPress={() => { void hapticLight(); onPress?.(); }}
      className="flex-1 justify-between gap-2 rounded-3xl border border-black/[0.05] bg-[rgba(232,225,212,0.6)] p-5 active:opacity-80 dark:border-white/[0.04] dark:bg-[rgba(37,38,38,0.6)]"
    >
      <View className="mb-1 flex-row items-start justify-between">
        <View className="h-11 w-11 items-center justify-center rounded-xl" style={{ backgroundColor: `${accentColor}1A` }}>
          {icon}
        </View>
        {locked ? <Lock size={14} color={colors.onSurfaceVariant} /> : null}
      </View>
      <Text className="font-headline text-lg leading-6 text-on-surface">{title}</Text>
      <Text className="font-body text-xs text-on-surface-variant">{sessionCount}</Text>
      <View className="mt-2 h-[3px] overflow-hidden rounded-full bg-surface-container-highest">
        <View className="h-full rounded-full" style={{ width: `${Math.round(progress * 100)}%`, backgroundColor: accentColor }} />
      </View>
    </Pressable>
  );
}
