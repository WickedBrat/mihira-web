import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeOutUp,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Text } from '@/components/ui/Text';
import { SourceCard } from '@/features/ask/SourceCard';
import type { ScriptureGuideResponse, ScriptureSource } from '@core/types/ask';

const SECTION_LAYOUT_TRANSITION = LinearTransition
  .duration(220)
  .easing(Easing.out(Easing.cubic));

interface ScriptureAnswerCardProps {
  response: ScriptureGuideResponse;
  savedSourceIds: Set<string>;
  onToggleSavedPassage: (source: ScriptureSource) => void;
  onUseFollowUpPrompt: (prompt: string) => void;
}

type Section = 'sources' | 'why';

/**
 * Progressive disclosure: the answer itself and the first practice step are always visible;
 * sources and the interpretation sit behind one-line rows, closed by default in every mode.
 */
export function ScriptureAnswerCard({
  response,
  savedSourceIds,
  onToggleSavedPassage,
  onUseFollowUpPrompt,
}: ScriptureAnswerCardProps) {
  const [openSection, setOpenSection] = useState<Section | null>(null);
  const [showAllSteps, setShowAllSteps] = useState(false);
  const toggleSection = (section: Section) => setOpenSection((current) => (current === section ? null : section));

  const { sources, action_steps: steps, follow_up_prompts: followUps } = response;
  const visibleSteps = showAllSteps ? steps : steps.slice(0, 1);
  const hiddenStepCount = steps.length - visibleSteps.length;

  return (
    <Animated.View
      layout={SECTION_LAYOUT_TRANSITION}
      className="gap-5 self-stretch rounded-[30px] border border-white/[0.10] bg-white/[0.08] p-5 dark:border-white/[0.08] dark:bg-white/[0.04]"
    >
      <View className="gap-3">
        <Text className="font-label text-xs uppercase tracking-[1.4px] text-secondary-dim">
          {formatTopicLabel(response.topic)}
        </Text>
        {response.answer.title ? (
          <Text className="font-headline text-xl leading-8 text-on-surface">{response.answer.title}</Text>
        ) : null}
        <Text className="font-body text-lg leading-8 text-on-surface">{response.answer.summary}</Text>
        <Text className="font-body text-base leading-7 text-on-surface-variant">
          {response.answer.practical_guidance}
        </Text>
      </View>

      {steps.length > 0 ? (
        <Animated.View layout={SECTION_LAYOUT_TRANSITION} className="gap-2">
          <Text className="font-label text-xs uppercase tracking-[1.4px] text-secondary-dim">
            Practice for today
          </Text>
          {visibleSteps.map((step, index) => (
            <View key={step} className="flex-row items-start gap-3">
              <Text className="mt-1 font-label text-xs text-secondary-dim">{index + 1}</Text>
              <Text className="flex-1 font-body text-base leading-7 text-on-surface">{step}</Text>
            </View>
          ))}
          {steps.length > 1 ? (
            <Pressable onPress={() => setShowAllSteps((value) => !value)} className="self-start py-1">
              <Text className="font-label text-xs uppercase tracking-[1px] text-secondary-dim">
                {showAllSteps ? 'Show less' : `+${hiddenStepCount} more`}
              </Text>
            </Pressable>
          ) : null}
        </Animated.View>
      ) : null}

      <View>
        {sources.length > 0 ? (
          <>
            <SectionRow
              label="Sources"
              count={sources.length}
              isOpen={openSection === 'sources'}
              onPress={() => toggleSection('sources')}
            />
            {openSection === 'sources' ? (
              <Animated.View
                layout={SECTION_LAYOUT_TRANSITION}
                entering={FadeInDown.duration(220)}
                exiting={FadeOutUp.duration(180)}
                className="px-1 pb-2"
              >
                {sources.map((source) => (
                  <SourceCard
                    key={source.id}
                    source={source}
                    isSaved={savedSourceIds.has(source.id)}
                    onToggleSaved={onToggleSavedPassage}
                  />
                ))}
              </Animated.View>
            ) : null}
          </>
        ) : null}

        {response.interpretation.synthesis ? (
          <>
            <SectionRow
              label="Why this applies"
              isOpen={openSection === 'why'}
              onPress={() => toggleSection('why')}
            />
            {openSection === 'why' ? (
              <Animated.View
                layout={SECTION_LAYOUT_TRANSITION}
                entering={FadeInDown.duration(220)}
                exiting={FadeOutUp.duration(180)}
                className="gap-3 px-1 pb-2"
              >
                <Text className="font-body text-base leading-7 text-on-surface">
                  {response.interpretation.synthesis}
                </Text>
                {response.interpretation.alternate_view ? (
                  <Text className="font-body text-sm leading-6 text-on-surface-variant">
                    {response.interpretation.alternate_view}
                  </Text>
                ) : null}
              </Animated.View>
            ) : null}
          </>
        ) : null}
      </View>

      {response.safety.has_boundary && response.safety.note ? (
        <View className="rounded-[18px] border border-[rgba(160,120,200,0.12)] bg-[rgba(212,190,228,0.12)] p-4 dark:border-[rgba(212,190,228,0.08)] dark:bg-[rgba(212,190,228,0.08)]">
          <Text className="font-label text-xs uppercase tracking-[1px] text-secondary-dim">
            Boundary Note
          </Text>
          <Text className="mt-2 font-body text-base leading-7 text-on-surface">{response.safety.note}</Text>
        </View>
      ) : null}

      {followUps.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="-mx-5"
          contentContainerClassName="gap-2 px-5"
        >
          {followUps.map((prompt) => (
            <Pressable
              key={prompt}
              onPress={() => onUseFollowUpPrompt(prompt)}
              className="max-w-[260px] rounded-full border border-black/[0.06] bg-black/[0.04] px-3.5 py-2 dark:border-white/[0.06] dark:bg-white/[0.04]"
            >
              <Text className="font-body text-sm leading-5 text-on-surface" numberOfLines={2}>
                {prompt}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
    </Animated.View>
  );
}

function formatTopicLabel(topic: ScriptureGuideResponse['topic']) {
  return topic
    .split('_')
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join(' ');
}

function SectionRow({
  label,
  count,
  isOpen,
  onPress,
}: {
  label: string;
  count?: number;
  isOpen: boolean;
  onPress: () => void;
}) {
  const rotation = useSharedValue(isOpen ? 1 : 0);

  React.useEffect(() => {
    rotation.value = withTiming(isOpen ? 1 : 0, { duration: 220 });
  }, [isOpen, rotation]);

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value * 180}deg` }],
  }));

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded: isOpen }}
      className="flex-row items-center justify-between px-1 py-2.5"
    >
      <Text className="font-label text-xs uppercase tracking-[1.2px] text-secondary-dim">
        {count != null ? `${label} · ${count}` : label}
      </Text>
      <Animated.View style={chevronStyle}>
        <ChevronDown size={18} color="rgba(125, 110, 95, 0.9)" />
      </Animated.View>
    </Pressable>
  );
}
