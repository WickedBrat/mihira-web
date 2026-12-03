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
   * answer (Ask, default): citation and a one-line reason; tap for the full passage and save.
   * lesson (Gurukul): the full passage always shown, with its reference translation; no retrieval
   * confidence, since nothing was retrieved.
   */
  variant?: 'answer' | 'lesson';
  reference?: ReferenceTranslation | null;
}

export function SourceCard(props: SourceCardProps) {
  return props.variant === 'lesson' ? <LessonSourceCard {...props} /> : <CompactSourceCard {...props} />;
}

/**
 * Ask answers: one line of citation and one line of why, collapsed. Tapping opens the full
 * passage, the reason in full, and the save button.
 */
function CompactSourceCard({ source, isSaved, onToggleSaved }: SourceCardProps) {
  const [expanded, setExpanded] = useState(false);
  const heading = source.citation_label.startsWith(source.scripture)
    ? source.citation_label
    : `${source.scripture} · ${source.citation_label}`;

  return (
    <Animated.View layout={SOURCE_LAYOUT_TRANSITION} className="py-2">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => {
          const next = !expanded;
          setExpanded(next);
          if (next) {
            analytics.askSourceExpanded({ source_id: source.id, scripture: source.scripture });
          }
        }}
        className="gap-1"
      >
        <Text className="font-headline text-base leading-6 text-on-surface">{heading}</Text>
        <Text
          className="font-body text-sm leading-5 text-on-surface-variant"
          numberOfLines={expanded ? undefined : 1}
        >
          {source.relevance_reason}
        </Text>
      </Pressable>

      {expanded ? (
        <Animated.View
          layout={SOURCE_LAYOUT_TRANSITION}
          entering={FadeInDown.duration(220)}
          exiting={FadeOutUp.duration(180)}
          className="mt-3 gap-3"
        >
          <PassageText
            id={source.id}
            originalText={source.original_text}
            transliteration={source.transliteration}
            translation={source.translation}
            size="answer"
          />
          <View className="flex-row items-center justify-between gap-3">
            <Text className="font-label text-xs uppercase tracking-[1px] text-outline">
              Retrieval Confidence {source.confidence}
            </Text>
            <SavedPassageButton isSaved={isSaved} onPress={() => onToggleSaved(source)} />
          </View>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

function LessonSourceCard({ source, isSaved, onToggleSaved, reference }: SourceCardProps) {
  return (
    <View className="py-2">
      <View className="gap-2">
        {/* The citation usually already names the scripture ("Mahabharata · Udyoga Parva…"): no label above it then. */}
        {source.citation_label.startsWith(source.scripture) ? null : (
          <Text className="font-label text-xs uppercase tracking-[1.3px] text-secondary-dim">
            {source.scripture}
          </Text>
        )}
        <Text className="font-headline text-2xl leading-9 text-on-surface">{source.citation_label}</Text>
        <Text className="font-body text-lg leading-8 text-on-surface">
          {source.relevance_reason}
        </Text>
      </View>

      <View className="mt-3 flex-row items-center justify-end gap-3">
        <SavedPassageButton isSaved={isSaved} onPress={() => onToggleSaved(source)} />
      </View>

      <View className="mt-4 gap-4">
        <PassageText
          id={source.id}
          originalText={source.original_text}
          transliteration={source.transliteration}
          translation={source.translation}
          reference={reference}
          size="lesson"
        />
      </View>
    </View>
  );
}
