// The three cards of a lesson (F7: one passage + its explanation + a reflection prompt). The
// passage uses Ask's SourceCard, so verses look the same in Ask and in lessons.

import React from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import type { GurukulLesson, GurukulPassage } from '@core/gurukul/types';
import { MIN_REFLECTION_WORDS, reflectionWordCount } from '@core/gurukul/catalog';
import { Text } from '@/components/ui/Text';
import { SourceCard } from '@/features/ask/SourceCard';
import { useSavedPassage } from '@/features/gurukul/useSavedPassage';
import { useGurukulPalette } from '@/features/gurukul/GurukulScreenShell';
import type { ExplanationState } from '@/features/gurukul/useExplanation';

export function CardLabel({ children }: { children: React.ReactNode }) {
  const { badge } = useGurukulPalette();
  return (
    <Text className="mb-3 font-label text-[11px] uppercase tracking-[2px]" style={{ color: badge }}>
      {children}
    </Text>
  );
}

export function PassageStep({ lesson, passage }: { lesson: GurukulLesson; passage: GurukulPassage }) {
  const saved = useSavedPassage(passage);
  return (
    <View testID="step-passage">
      <CardLabel>Lesson {lesson.index + 1} · The passage</CardLabel>
      <Text className="mb-4 font-headline-extra text-[30px] leading-[38px] tracking-[-0.5px] text-on-surface">{lesson.title}</Text>
      <SourceCard
        source={passage}
        variant="lesson"
        reference={passage.source_translation}
        isSaved={saved.isSaved}
        onToggleSaved={saved.toggle}
      />
    </View>
  );
}

export function ExplanationStep({ state, onRetry }: { state: ExplanationState; onRetry: () => void }) {
  const { badge, body } = useGurukulPalette();
  return (
    <View testID="step-explanation">
      <CardLabel>What it means</CardLabel>
      {state.status === 'loading' ? (
        <View className="items-center py-12" testID="explanation-loading">
          <ActivityIndicator color={badge} />
        </View>
      ) : null}
      {state.status === 'ready' ? (
        <View className="gap-4">
          <Text className="font-serif-medium-italic text-[22px] leading-8" style={{ color: body }}>{state.explanation.summary}</Text>
          {state.explanation.explanation.split(/\n\s*\n/).map((paragraph, i) => (
            <Text key={i} className="font-body text-lg leading-8 text-on-surface">{paragraph.trim()}</Text>
          ))}
        </View>
      ) : null}
      {state.status === 'unavailable' ? (
        <View className="gap-3 py-6" testID="explanation-unavailable">
          <Text className="font-body text-base leading-7 text-on-surface-variant">
            The explanation loads when you’re online. You can still sit with the passage and write your reflection.
          </Text>
          <Pressable accessibilityRole="button" onPress={onRetry} className="self-start rounded-full border border-outline-variant/30 px-4 py-2 active:opacity-70">
            <Text className="font-label text-sm text-on-surface-variant">Try again</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

interface ReflectProps {
  prompt: string;
  value: string;
  onChange: (value: string) => void;
  signedIn: boolean;
}

export function ReflectStep({ prompt, value, onChange, signedIn }: ReflectProps) {
  const { colors, goldBorder } = useGurukulPalette();
  const words = reflectionWordCount(value);
  return (
    <View testID="step-reflect">
      <CardLabel>Reflect</CardLabel>
      <Text className="mb-5 font-headline text-[26px] leading-9 text-on-surface">{prompt}</Text>
      <TextInput
        testID="reflection-input"
        value={value}
        onChangeText={onChange}
        multiline
        maxLength={4000}
        placeholder="Write a few honest words…"
        placeholderTextColor={colors.onSurfaceVariant}
        className="min-h-[160px] rounded-2xl border p-4 font-body text-base leading-6 text-on-surface"
        style={{ borderColor: goldBorder, textAlignVertical: 'top', color: colors.onSurface }}
      />
      <Text testID="reflection-note" className="mt-2 font-body text-[11px] text-on-surface-variant">
        {words < MIN_REFLECTION_WORDS ? `A few words (${MIN_REFLECTION_WORDS} or more) complete the lesson. ` : ''}
        {signedIn ? 'Saved privately to your account.' : 'Saved on this phone; sign in to keep it in your account.'}
      </Text>
    </View>
  );
}
