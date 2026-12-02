import React from 'react';
import { Pressable, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import type { GurukulCourse } from '@core/gurukul/types';
import { Text } from '@/components/ui/Text';
import { hapticLight } from '@/lib/haptics';
import { useTheme } from '@/lib/theme-context';
import { CourseIcon, courseAccent } from '@/features/gurukul/courseStyle';

export function ForYouCard({ course: path, done, onPress }: { course: GurukulCourse; done: number; onPress: () => void }) {
  const { colors } = useTheme();
  const accent = courseAccent(path.id);
  return (
    <Pressable
      testID={`for-you-${path.id}`}
      accessibilityRole="button"
      onPress={() => { void hapticLight(); onPress(); }}
      className="flex-row items-center gap-4 rounded-3xl border border-black/[0.05] bg-[rgba(232,225,212,0.6)] p-4 active:opacity-80 dark:border-white/[0.04] dark:bg-[rgba(37,38,38,0.6)]"
    >
      <View className="h-12 w-12 items-center justify-center rounded-2xl" style={{ backgroundColor: `${accent}1A` }}>
        <CourseIcon courseId={path.id} />
      </View>
      <View className="flex-1">
        <Text className="font-headline text-xl leading-6 text-on-surface">{path.title}</Text>
        <Text className="mt-0.5 font-body text-xs leading-5 text-on-surface-variant">
          {path.subtitle} · {done}/{path.lesson_ids.length}
        </Text>
      </View>
      <ChevronRight size={16} color={colors.onSurfaceVariant} />
    </Pressable>
  );
}
