import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeOutUp,
  LinearTransition,
} from 'react-native-reanimated';
import { Text } from '@/components/ui/Text';
import type { ScriptureSource } from '@core/types/ask';
import { SavedPassageButton } from '@/features/ask/SavedPassageButton';
import { analytics } from '@/lib/analytics';
import { PassageText, type ReferenceTranslation } from '@/features/ask/PassageText';

const SOURCE_LAYOUT_TRANSITION = LinearTransition
  .duration(220)
  .easing(Easing.out(Easing.cubic));

interface SourceCardProps {
  source: ScriptureSource;
  isSaved: boolean;
  onToggleSaved: (source: ScriptureSource) => void;
  /**
   * answer (Ask, default): why it was chosen, two lines of translation, the full passage on request.
   * lesson (Gurukul): the full passage always shown, with its reference translation; no retrieval
   * confidence, since nothing was retrieved.
   */
  variant?: 'answer' | 'lesson';
  reference?: ReferenceTranslation | null;
}

export function SourceCard({ source, isSaved, onToggleSaved, variant = 'answer', reference }: SourceCardProps) {
  const lesson = variant === 'lesson';
  const [toggled, setToggled] = useState(false);
  const expanded = lesson || toggled;

  return (
    <Animated.View
      layout={SOURCE_LAYOUT_TRANSITION}
      className="py-2"
    >
      <View className="gap-2">
        {/* In lessons the citation already names the scripture ("Mahabharata · Udyoga Parva…"): no label above it. */}
        {variant === 'lesson' && source.citation_label.startsWith(source.scripture) ? null : (
          <Text className="font-label text-xs uppercase tracking-[1.3px] text-secondary-dim">
            {source.scripture}
          </Text>
        )}
        <Text className="font-headline text-2xl leading-9 text-on-surface">{source.citation_label}</Text>
        <Text className="font-body text-lg leading-8 text-on-surface">
          {source.relevance_reason}
        </Text>
        {lesson ? null : (
          <Text className="font-body text-lg leading-8 text-on-surface-variant" numberOfLines={2}>
            {source.translation}
          </Text>
        )}
      </View>

      <View className={`mt-3 flex-row items-center gap-3 ${lesson ? 'justify-end' : 'justify-between'}`}>
        {lesson ? null : (
        <Pressable
          onPress={() => {
            const next = !toggled;
            setToggled(next);
            if (next) {
              analytics.askSourceExpanded({ source_id: source.id, scripture: source.scripture });
            }
          }}
          className="self-start px-0.5 py-1"
        >
          <Text className="font-label text-xs uppercase tracking-[1px] text-secondary-dim">
            {expanded ? 'Hide Full Passage' : 'Read Full Passage'}
          </Text>
        </Pressable>
        )}
        <SavedPassageButton isSaved={isSaved} onPress={() => onToggleSaved(source)} />
      </View>

      {expanded ? (
        <Animated.View
          layout={SOURCE_LAYOUT_TRANSITION}
          entering={FadeInDown.duration(220)}
          exiting={FadeOutUp.duration(180)}
          className="mt-4 gap-4"
        >
          <PassageText
            id={source.id}
            originalText={source.original_text}
            transliteration={source.transliteration}
            translation={source.translation}
            reference={reference}
            size={lesson ? 'lesson' : 'answer'}
          />
          {lesson ? null : (
          <Text className="font-label text-xs uppercase tracking-[1px] text-outline">
            Retrieval Confidence {source.confidence}
          </Text>
          )}
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}
