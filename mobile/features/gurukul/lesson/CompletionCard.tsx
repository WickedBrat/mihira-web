import React from 'react';
import { Pressable, View } from 'react-native';
import { Flame, Lock, MessageCircle } from 'lucide-react-native';
import { badgeTitle } from '@core/gurukul/catalog';
import { Text } from '@/components/ui/Text';
import { SacredButton } from '@/components/ui/SacredButton';
import { useGurukulPalette } from '@/features/gurukul/GurukulScreenShell';
import { BadgeMedal } from '@/features/gurukul/Badges';
import type { BadgeView } from '@/features/gurukul/useGurukulProgress';

interface Props {
  lessonTitle: string;
  streak: number;
  completedCount: number;
  /** Badges this lesson earned (the lesson's, and the course's if it was the last one). */
  earned: BadgeView[];
  signedIn: boolean;
  nextLessonTitle?: string;
  nextLocked?: boolean;
  onAsk: () => void;
  onNext?: () => void;
  onDone: () => void;
}

export function CompletionCard({ lessonTitle, streak, completedCount, earned, signedIn, nextLessonTitle, nextLocked, onAsk, onNext, onDone }: Props) {
  const { badge, colors, goldTint } = useGurukulPalette();
  return (
    <View testID="step-complete" className="items-center pt-6">
      <Text className="mb-2 font-label text-[12px] uppercase tracking-[2px]" style={{ color: badge }}>Lesson complete</Text>
      <Text className="text-center font-headline-extra text-[37px] leading-[46px] tracking-[-0.6px] text-on-surface">{lessonTitle}</Text>

      {earned.length ? (
        <View className="mt-6 items-center gap-3" testID="earned-badges">
          <View className="flex-row gap-4">
            {earned.map((b) => <BadgeMedal key={b.id} badge={b} size="large" />)}
          </View>
          <Text className="text-center font-body text-sm text-on-surface-variant">
            {earned.map((b) => badgeTitle(b.id)).join(' · ')}
          </Text>
          {!signedIn ? (
            <Text testID="keep-badges-note" className="text-center font-body text-xs text-on-surface-variant">
              Sign in to keep {earned.length === 1 ? 'this badge' : 'these badges'} and continue the course.
            </Text>
          ) : null}
        </View>
      ) : null}

      <View className="mt-6 flex-row gap-3">
        <View className="items-center rounded-2xl px-5 py-3" style={{ backgroundColor: goldTint }}>
          <View className="flex-row items-center gap-1.5">
            <Flame size={16} color={badge} />
            <Text className="font-label text-2xl text-on-surface">{streak}</Text>
          </View>
          <Text className="font-body text-[12px] text-on-surface-variant">day streak</Text>
        </View>
        <View className="items-center rounded-2xl px-5 py-3" style={{ backgroundColor: goldTint }}>
          <Text className="font-label text-2xl text-on-surface">{completedCount}</Text>
          <Text className="font-body text-[12px] text-on-surface-variant">lessons done</Text>
        </View>
      </View>

      <View className="mt-8 w-full gap-3">
        <SacredButton label="Ask Mihira about this" icon={<MessageCircle size={16} color={colors.onPrimary} />} onPress={onAsk} fullWidth />
        {onNext && nextLessonTitle ? (
          <Pressable
            testID="next-lesson"
            accessibilityRole="button"
            onPress={onNext}
            className="flex-row items-center justify-center gap-2 rounded-full border border-outline-variant/30 px-5 py-4 active:opacity-70"
          >
            {nextLocked ? <Lock size={14} color={colors.onSurfaceVariant} /> : null}
            <Text className="font-label text-sm text-on-surface">Next lesson: {nextLessonTitle}</Text>
          </Pressable>
        ) : null}
        <Pressable accessibilityRole="button" onPress={onDone} className="items-center py-3 active:opacity-70">
          <Text className="font-body text-sm text-on-surface-variant">Back to Gurukul</Text>
        </Pressable>
      </View>
    </View>
  );
}
