// One card at a time: the passage, its explanation, the reflection, then the completion card.
// Next/Back or a horizontal swipe move between cards. "Finish lesson" stays disabled until the
// reflection has a few words (F7 decision 3: opening a lesson and leaving counts for nothing).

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
import { ExplanationStep, PassageStep, ReflectStep } from '@/features/gurukul/lesson/LessonSteps';

export const LESSON_STEPS = ['passage', 'explanation', 'reflect', 'complete'] as const;
export type LessonStepType = (typeof LESSON_STEPS)[number];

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
  onClose: () => void;
}

export function LessonStepper({ lesson, passage, initialStep = 0, signedIn, completion, onStepChange, onFinish, onClose }: Props) {
  const last = LESSON_STEPS.length - 1;
  const [index, setIndex] = useState(() => Math.min(Math.max(initialStep, 0), last - 1));
  const [reflection, setReflection] = useState('');
  const finished = useRef(false);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { panel, colors, badge, body } = useGurukulPalette();
  const { state: explanation, retry } = useExplanation(passage.id);

  const step = LESSON_STEPS[index];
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

  const go = useCallback((delta: number) => {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex > last || step === 'complete') return;
    if (delta > 0 && !canGoNext) return;
    void hapticLight();
    if (LESSON_STEPS[nextIndex] === 'complete' && !finished.current) {
      finished.current = true;
      onFinish(reflection.trim());
    }
    setIndex(nextIndex);
  }, [canGoNext, index, last, onFinish, reflection, step]);

  const goRef = useRef(go);
  goRef.current = go;
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
    onPanResponderRelease: (_e, g) => {
      if (g.dx < -60) goRef.current(1);
      else if (g.dx > 60) goRef.current(-1);
    },
  }), []);

  const label = step === 'reflect' ? (answered ? 'Finish lesson' : 'Write a few words to finish') : 'Next';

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
            <Text testID="step-counter" className="w-12 text-right font-label text-[11px] text-on-surface-variant">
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
                {step === 'passage' ? <PassageStep lesson={lesson} passage={passage} /> : null}
                {step === 'explanation' ? <ExplanationStep state={explanation} onRetry={retry} /> : null}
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
                  <SacredButton label={label} onPress={() => go(1)} fullWidth />
                </View>
              </View>
              {passage.review_status === 'unreviewed' ? (
                <Text testID="review-note" className="text-center font-body text-[11px]" style={{ color: body, opacity: 0.7 }}>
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
