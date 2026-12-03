// The cards of a lesson. Older lessons: passage, explanation (from the server), reflection. Lessons
// with written content: passage, meaning, across the texts, in your life, reflection, carry it.
// The passage uses Ask's SourceCard, so verses look the same in Ask and in lessons.

import React, { useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import type { GurukulLesson, GurukulPassage, LessonPractice, PassageExplanation } from '@core/gurukul/types';
import type { PracticeOutcome } from '@/lib/gurukulProgress';
import { MIN_REFLECTION_WORDS, reflectionWordCount } from '@core/gurukul/catalog';
import { Text } from '@/components/ui/Text';
import { SourceCard } from '@/features/ask/SourceCard';
import { useSavedPassage } from '@/features/gurukul/useSavedPassage';
import { useGurukulPalette } from '@/features/gurukul/GurukulScreenShell';
import type { ExplanationState } from '@/features/gurukul/useExplanation';

export function CardLabel({ children }: { children: React.ReactNode }) {
  const { badge } = useGurukulPalette();
  return (
    <Text className="mb-3 font-label text-[12px] uppercase tracking-[2px]" style={{ color: badge }}>
      {children}
    </Text>
  );
}

/** Who translated a public-domain passage shown as-is. */
function SourceAttribution({ passage }: { passage: GurukulPassage }) {
  if (passage.review_status !== 'source' || !passage.source_edition) return null;
  return (
    <Text testID={`attribution-${passage.id}`} className="font-body text-[12px] leading-5 text-on-surface-variant opacity-70">
      {passage.source_edition}
    </Text>
  );
}

export function PassageStep({ lesson, passage, checkIn }: { lesson: GurukulLesson; passage: GurukulPassage; checkIn?: React.ReactNode }) {
  const saved = useSavedPassage(passage);
  return (
    <View testID="step-passage">
      {checkIn}
      <CardLabel>Lesson {lesson.index + 1} · The passage</CardLabel>
      <Text className="mb-4 font-headline-extra text-[33px] leading-[42px] tracking-[-0.5px] text-on-surface">{lesson.title}</Text>
      <SourceCard
        source={passage}
        variant="lesson"
        reference={passage.source_translation}
        isSaved={saved.isSaved}
        onToggleSaved={saved.toggle}
      />
      <SourceAttribution passage={passage} />
    </View>
  );
}

/** "What it means" for a lesson with written content: no server call, works offline. */
export function MeaningStep({ meaning }: { meaning: PassageExplanation }) {
  const { body } = useGurukulPalette();
  return (
    <View testID="step-meaning">
      <CardLabel>What it means</CardLabel>
      <View className="gap-4">
        <Text className="font-serif-medium-italic text-[24px] leading-8" style={{ color: body }}>{meaning.summary}</Text>
        {meaning.explanation.split(/\n\s*\n/).map((paragraph, i) => (
          <Text key={i} className="font-body text-lg leading-8 text-on-surface">{paragraph.trim()}</Text>
        ))}
      </View>
    </View>
  );
}

export function AcrossStep({ echoes }: { echoes: { passage: GurukulPassage; note: string }[] }) {
  const { goldBorder, goldTint, gold } = useGurukulPalette();
  return (
    <View testID="step-across">
      <CardLabel>Across the texts</CardLabel>
      <Text className="mb-5 font-headline text-[29px] leading-9 text-on-surface">The same teaching, elsewhere</Text>
      <View className="gap-5">
        {echoes.map(({ passage, note }) => (
          <View key={passage.id} testID={`echo-${passage.id}`} className="gap-3 rounded-[22px] border p-5" style={{ borderColor: goldBorder, backgroundColor: goldTint }}>
            <View className="gap-1">
              {/* The citation already names the scripture ("Mahabharata · Shanti Parva…"): no label above it. */}
              {passage.citation_label.startsWith(passage.scripture) ? null : (
                <Text className="font-label text-xs uppercase tracking-[1.3px] text-secondary-dim">{passage.scripture}</Text>
              )}
              <Text className="font-headline text-xl leading-7 text-on-surface">{passage.citation_label}</Text>
              {passage.speaker ? <Text className="font-body text-sm text-on-surface-variant">{passage.speaker}</Text> : null}
            </View>
            <Text className="font-serif-medium-italic text-lg leading-8" style={{ color: gold }}>“{passage.translation}”</Text>
            <Text className="font-body text-base leading-7 text-on-surface">{note}</Text>
            <SourceAttribution passage={passage} />
          </View>
        ))}
      </View>
    </View>
  );
}

export function PracticeStep({ practice }: { practice: LessonPractice }) {
  const { badge, body } = useGurukulPalette();
  return (
    <View testID="step-practice">
      <CardLabel>In your life</CardLabel>
      <Text className="mb-2 font-label text-[12px] uppercase tracking-[1.3px]" style={{ color: badge }}>Today’s practice</Text>
      <Text className="mb-6 font-headline text-[26px] leading-9 text-on-surface">{practice.action}</Text>
      <Text className="mb-2 font-label text-[12px] uppercase tracking-[1.3px]" style={{ color: badge }}>Where it shows up</Text>
      <View className="mb-6 gap-2">
        {practice.where.map((line) => (
          <Text key={line} className="font-body text-base leading-7 text-on-surface">{line}</Text>
        ))}
      </View>
      <View className="gap-2 border-l-2 pl-4" style={{ borderColor: badge }}>
        <Text className="font-label text-[12px] uppercase tracking-[1.3px]" style={{ color: badge }}>A common misreading</Text>
        <Text className="font-body text-base leading-7" style={{ color: body }}>{practice.misreading}</Text>
      </View>
    </View>
  );
}

export function CarryStep({ practice }: { practice: LessonPractice }) {
  const { goldBorder, goldTint } = useGurukulPalette();
  return (
    <View testID="step-carry">
      <CardLabel>Carry it</CardLabel>
      <Text className="mb-5 font-headline text-[29px] leading-9 text-on-surface">Your practice for today</Text>
      <View className="rounded-[22px] border p-5" style={{ borderColor: goldBorder, backgroundColor: goldTint }}>
        <Text className="font-serif-medium-italic text-[22px] leading-8 text-on-surface">{practice.carry}</Text>
      </View>
      <Text className="mt-4 font-body text-sm leading-6 text-on-surface-variant">
        Next time you open a lesson, we’ll ask how it went.
      </Text>
    </View>
  );
}

const CHECK_IN_REPLIES: Record<PracticeOutcome, string> = {
  did: 'Good. Small steps like that are how a teaching becomes yours.',
  partly: 'Partly still counts. Small steps add up.',
  not_yet: 'That’s alright. This lesson is another chance.',
};

const CHECK_IN_OPTIONS: { outcome: PracticeOutcome; label: string }[] = [
  { outcome: 'did', label: 'Did it' },
  { outcome: 'partly', label: 'Partly' },
  { outcome: 'not_yet', label: 'Not yet' },
];

/** Asks about the last practice the reader chose, at the top of the next lesson they open. */
export function CheckInCard({ carry, onAnswer }: { carry: string; onAnswer: (outcome: PracticeOutcome) => void }) {
  const { goldBorder, goldTint, badge } = useGurukulPalette();
  const [answer, setAnswer] = useState<PracticeOutcome | null>(null);
  return (
    <View testID="check-in" className="mb-6 gap-3 rounded-[22px] border p-5" style={{ borderColor: goldBorder, backgroundColor: goldTint }}>
      <Text className="font-label text-[12px] uppercase tracking-[1.3px]" style={{ color: badge }}>Last time</Text>
      <Text className="font-body text-base leading-7 text-on-surface">
        You planned to: <Text className="font-serif-medium-italic">{carry}</Text> How did it go?
      </Text>
      {answer ? (
        <Text testID="check-in-reply" className="font-body text-base leading-7 text-on-surface-variant">{CHECK_IN_REPLIES[answer]}</Text>
      ) : (
        <View className="flex-row flex-wrap gap-2">
          {CHECK_IN_OPTIONS.map(({ outcome, label }) => (
            <Pressable
              key={outcome}
              accessibilityRole="button"
              onPress={() => { setAnswer(outcome); onAnswer(outcome); }}
              className="rounded-full border border-outline-variant/30 px-4 py-2 active:opacity-70"
            >
              <Text className="font-label text-sm text-on-surface">{label}</Text>
            </Pressable>
          ))}
        </View>
      )}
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
          <Text className="font-serif-medium-italic text-[24px] leading-8" style={{ color: body }}>{state.explanation.summary}</Text>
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
      <Text className="mb-5 font-headline text-[29px] leading-9 text-on-surface">{prompt}</Text>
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
      <Text testID="reflection-note" className="mt-2 font-body text-[12px] text-on-surface-variant">
        {words < MIN_REFLECTION_WORDS ? `A few words (${MIN_REFLECTION_WORDS} or more) complete the lesson. ` : ''}
        {signedIn ? 'Saved privately to your account.' : 'Saved on this phone; sign in to keep it in your account.'}
      </Text>
    </View>
  );
}
