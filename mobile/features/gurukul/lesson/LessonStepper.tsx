// One card at a time, then the completion card. Older lessons: passage, explanation (server),
// reflection. Lessons with written content: passage, meaning, across the texts, in your life,
// reflection, carry it. Next/Back or a horizontal swipe move between cards. Moving past the
// reflection stays disabled until it has a few words (F7 decision 3: opening a lesson and leaving
// counts for nothing).

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, PanResponder, Platform, Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { MotiView } from 'moti';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import type { GurukulLesson, GurukulPassage } from '@core/gurukul/types';
import { isReflectionAnswer } from '@core/gurukul/catalog';
import { Text } from '@/components/ui/Text';
import { SacredButton } from '@/components/ui/SacredButton';
import { hapticLight } from '@/lib/haptics';
import { layout } from '@/lib/theme';
import { analytics } from '@/lib/analytics';
import { loadReflectionDraft, saveReflectionDraft } from '@/lib/gurukulProgress';
import { useGurukulPalette } from '@/features/gurukul/GurukulScreenShell';
import { useExplanation } from '@/features/gurukul/useExplanation';
import { getPassage } from '@/features/gurukul/content';
import {
  AcrossStep, CarryStep, ExplanationStep, MeaningStep, PassageStep, PracticeStep, ReflectStep,
} from '@/features/gurukul/lesson/LessonSteps';

export const LESSON_STEPS = ['passage', 'explanation', 'reflect', 'complete'] as const;
export const WRITTEN_LESSON_STEPS = ['passage', 'meaning', 'across', 'practice', 'reflect', 'carry', 'complete'] as const;
export type LessonStepType = (typeof LESSON_STEPS)[number] | (typeof WRITTEN_LESSON_STEPS)[number];

interface Props {
  lesson: GurukulLesson;
  passage: GurukulPassage;
  initialStep?: number;
  signedIn: boolean;
  /** Rendered as the last card. */
  completion: React.ReactNode;
  onStepChange?: (index: number, step: LessonStepType) => void;
  /** Called once, with the reflection answer, when the reader finishes the lesson. */
  onFinish: (reflection: string) => void;
  /** Written lessons: whether the reader chose to try the practice ("Carry it"). */
  onPracticeChoice?: (committed: boolean) => void;
  /** Shown at the top of the passage card (the check-in on the last practice). */
  checkIn?: React.ReactNode;
  onClose: () => void;
}

export function LessonStepper({
  lesson, passage, initialStep = 0, signedIn, completion, onStepChange, onFinish, onPracticeChoice, checkIn, onClose,
}: Props) {
  const content = lesson.content;
  const steps: readonly LessonStepType[] = content ? WRITTEN_LESSON_STEPS : LESSON_STEPS;
  const last = steps.length - 1;
  const [index, setIndex] = useState(() => Math.min(Math.max(initialStep, 0), last - 1));
  const [reflection, setReflection] = useState('');
  const finished = useRef(false);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { panel, colors, badge, body } = useGurukulPalette();
  const { state: explanation, retry } = useExplanation(passage.id, !content);
  const echoes = useMemo(() => (content?.echoes ?? []).flatMap((echo) => {
    const echoPassage = getPassage(echo.passage_id);
    return echoPassage ? [{ passage: echoPassage, note: echo.note }] : [];
  }), [content]);

  const step = steps[index];
  const answered = isReflectionAnswer(reflection);
  const canGoNext = step !== 'complete' && (step !== 'reflect' || answered);

  useEffect(() => {
    let active = true;
    void loadReflectionDraft(lesson.id).then((draft) => { if (active && draft) setReflection(draft); });
    return () => {
      active = false;
      if (draftTimer.current) clearTimeout(draftTimer.current);
    };
  }, [lesson.id]);

  useEffect(() => {
    analytics.gurukulStepViewed({ lesson_id: lesson.id, step_index: index, step_type: step });
    onStepChange?.(index, step);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    // onStepChange is a callback from the screen; re-running on its identity is not wanted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, lesson.id]);

  const onReflectionChange = (value: string) => {
    setReflection(value);
    if (draftTimer.current) clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(() => void saveReflectionDraft(lesson.id, value), 400);
  };

  const go = useCallback((delta: number, committed?: boolean) => {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex > last || step === 'complete') return;
    if (delta > 0 && !canGoNext) return;
    // "Carry it" needs an answer (a button), not a swipe.
    if (delta > 0 && step === 'carry' && committed === undefined) return;
    void hapticLight();
    if (steps[nextIndex] === 'complete' && !finished.current) {
      finished.current = true;
      if (step === 'carry') onPracticeChoice?.(committed ?? false);
      onFinish(reflection.trim());
    }
    setIndex(nextIndex);
  }, [canGoNext, index, last, onFinish, onPracticeChoice, reflection, step, steps]);

  const goRef = useRef(go);
  goRef.current = go;
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
    onPanResponderRelease: (_e, g) => {
      if (g.dx < -60) goRef.current(1);
      else if (g.dx > 60) goRef.current(-1);
    },
  }), []);

  const reflectIsLast = steps[index + 1] === 'complete';
  const label = step === 'carry'
    ? 'I’ll try this'
    : step === 'reflect'
      ? (answered ? (reflectIsLast ? 'Finish lesson' : 'Next') : (reflectIsLast ? 'Write a few words to finish' : 'Write a few words first'))
      : 'Next';

  return (
    <View className="flex-1" style={{ backgroundColor: panel }} testID="lesson-stepper">
      <SafeAreaView className="flex-1" edges={['top', 'bottom']}>
        <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View className="flex-row items-center gap-3 pb-3 pt-2" style={{ paddingHorizontal: layout.screenPaddingX }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Close lesson" onPress={onClose} className="h-9 w-9 items-center justify-center rounded-full active:opacity-70">
              <X size={20} color={colors.onSurfaceVariant} />
            </Pressable>
            <View className="h-[4px] flex-1 overflow-hidden rounded-full bg-surface-container-highest" accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: last, now: index }}>
              <MotiView
                className="h-full rounded-full"
                style={{ backgroundColor: badge }}
                animate={{ width: `${Math.round((index / last) * 100)}%` }}
                transition={{ damping: 24, stiffness: 160 }}
              />
            </View>
            <Text testID="step-counter" className="w-12 text-right font-label text-[12px] text-on-surface-variant">
              {Math.min(index + 1, last)}/{last}
            </Text>
          </View>

          <View className="flex-1" {...pan.panHandlers}>
            <ScrollView
              ref={scrollRef}
              className="flex-1"
              contentContainerStyle={{ paddingHorizontal: layout.screenPaddingX, paddingTop: 12, paddingBottom: 32 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <MotiView key={index} from={{ opacity: 0, translateX: 18 }} animate={{ opacity: 1, translateX: 0 }} transition={{ damping: 22, stiffness: 180 }}>
                {step === 'passage' ? <PassageStep lesson={lesson} passage={passage} checkIn={checkIn} /> : null}
                {step === 'explanation' ? <ExplanationStep state={explanation} onRetry={retry} /> : null}
                {step === 'meaning' && content ? <MeaningStep meaning={content.meaning} /> : null}
                {step === 'across' ? <AcrossStep echoes={echoes} /> : null}
                {step === 'practice' && content ? <PracticeStep practice={content.practice} /> : null}
                {step === 'carry' && content ? <CarryStep practice={content.practice} /> : null}
                {step === 'reflect' ? (
                  <ReflectStep prompt={lesson.reflection_prompt} value={reflection} onChange={onReflectionChange} signedIn={signedIn} />
                ) : null}
                {step === 'complete' ? completion : null}
              </MotiView>
            </ScrollView>
          </View>

          {step !== 'complete' ? (
            <View style={{ paddingHorizontal: layout.screenPaddingX }} className="gap-3 pb-2 pt-3">
              <View className="flex-row items-center gap-3">
                {index > 0 ? (
                  <Pressable testID="lesson-back" accessibilityRole="button" onPress={() => go(-1)} className="rounded-full border border-outline-variant/30 px-5 py-3.5 active:opacity-70">
                    <Text className="font-label text-sm text-on-surface-variant">Back</Text>
                  </Pressable>
                ) : null}
                <View className="flex-1" style={{ opacity: canGoNext ? 1 : 0.45 }} pointerEvents={canGoNext ? 'auto' : 'none'}>
                  <SacredButton label={label} onPress={() => go(1, step === 'carry' ? true : undefined)} fullWidth />
                </View>
              </View>
              {step === 'carry' ? (
                <Pressable testID="practice-skip" accessibilityRole="button" onPress={() => go(1, false)} className="self-center px-4 py-1 active:opacity-70">
                  <Text className="font-label text-sm text-on-surface-variant">Not this time</Text>
                </Pressable>
              ) : null}
              {passage.review_status === 'unreviewed' && (step === 'passage' || !content) ? (
                <Text testID="review-note" className="text-center font-body text-[12px]" style={{ color: body, opacity: 0.7 }}>
                  Translation by Mihira, drawn from the Sanskrit.
                </Text>
              ) : null}
            </View>
          ) : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
