import React from 'react';
import {
  View,
  Pressable,
} from 'react-native';
import { Text } from '@/components/ui/Text';
import { Check, Lock, Play } from 'lucide-react-native';
import { hapticLight } from '@/lib/haptics';
import { useTheme } from '@/lib/theme-context';

export type LessonStatus = 'done' | 'next' | 'locked' | 'todo';

export interface Lesson {
  id: string;
  title: string;
  duration: string;
  category: string;
}

interface LessonRowProps {
  lesson: Lesson;
  index?: number;
  status?: LessonStatus;
  onPress?: () => void;
}

const STATUS_LABEL: Record<LessonStatus, string> = {
  done: 'Completed',
  next: 'Up next',
  locked: 'Plus',
  todo: '',
};

export function LessonRow({ lesson, index, status = 'todo', onPress }: LessonRowProps) {
  const { colors } = useTheme();
  const isNext = status === 'next';

  return (
    <Pressable
      testID={`lesson-row-${lesson.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${lesson.title}${STATUS_LABEL[status] ? `, ${STATUS_LABEL[status]}` : ''}`}
      onPress={() => { void hapticLight(); onPress?.(); }}
      // A plain style: NativeWind's Pressable drops function-valued styles.
      className="rounded-2xl active:opacity-70"
      style={isNext ? { backgroundColor: `${colors.primary}12` } : undefined}
    >
      <View className="flex-row items-center gap-4 p-4">
        <View
          className="h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl bg-surface-container-high"
          style={status === 'done' ? { backgroundColor: `${colors.primary}22` } : undefined}
        >
          {status === 'done' ? (
            <Check size={20} color={colors.primary} />
          ) : (
            <Text className="font-label text-lg text-on-surface-variant">{index != null ? index + 1 : ''}</Text>
          )}
        </View>
        <View className="flex-1">
          <Text className="mb-[3px] font-body-medium text-base text-on-surface">{lesson.title}</Text>
          <Text className="font-body text-xs text-on-surface-variant">
            {lesson.duration} · {STATUS_LABEL[status] || lesson.category}
          </Text>
        </View>
        <View className="h-9 w-9 items-center justify-center rounded-full border border-outline-variant/20">
          {status === 'locked' ? (
            <Lock size={14} color={colors.onSurfaceVariant} />
          ) : (
            <Play size={14} color={isNext ? colors.primary : colors.onSurfaceVariant} fill={isNext ? colors.primary : colors.onSurfaceVariant} />
          )}
        </View>
      </View>
    </Pressable>
  );
}
