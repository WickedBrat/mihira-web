// Guidance › Seek Guidance, before the first question: real problems people bring, drifting slowly in
// two rows with faded edges. Tapping one puts it in the question box (it is not sent).
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '@/components/ui/Text';
import { hapticLight } from '@/lib/haptics';
import { useTheme } from '@/lib/theme-context';

export interface CarouselPrompt {
  label: string;
  prompt: string;
}

export const PROMPT_ROWS: CarouselPrompt[][] = [
  [
    { label: 'Work', prompt: 'My manager takes credit for my work. Do I speak up or let it go?' },
    { label: 'Family', prompt: 'My parents want me to marry someone I don’t feel ready for.' },
    { label: 'Grief', prompt: 'My father died last year and I can’t stop thinking about what I never said.' },
    { label: 'Purpose', prompt: 'I’m 32 and still don’t know what I want to do with my life.' },
    { label: 'Relationships', prompt: 'My partner and I keep having the same fight every week.' },
    { label: 'Money', prompt: 'I lie awake at night worrying about money.' },
  ],
  [
    { label: 'Comparison', prompt: 'Everyone my age seems to be doing better than me.' },
    { label: 'Friendship', prompt: 'A close friend broke my trust. How do I forgive without being a fool?' },
    { label: 'Anger', prompt: 'I snap at the people I love most, then feel terrible about it.' },
    { label: 'Career', prompt: 'Should I leave a stable job to start something of my own?' },
    { label: 'Discipline', prompt: 'I keep making promises to myself and breaking them.' },
    { label: 'Loneliness', prompt: 'I moved to a new city and feel completely alone.' },
  ],
];

const CARD_WIDTH = 248;
const CARD_GAP = 12;
/** Points per second: slow enough to read and to tap. */
const SPEED = 18;
const FADE_WIDTH = 44;

interface PromptCarouselProps {
  onSelectPrompt: (prompt: string) => void;
  /** How far the screen pads its content, so the rows can run edge to edge. */
  bleed: number;
}

export function PromptCarousel({ onSelectPrompt, bleed }: PromptCarouselProps) {
  const reduceMotion = useReducedMotion();
  const { colors } = useTheme();

  const select = (prompt: string) => {
    hapticLight();
    onSelectPrompt(prompt);
  };

  return (
    <View testID="prompt-carousel" className="gap-3" style={{ marginHorizontal: -bleed }}>
      <Text className="font-label text-xs uppercase tracking-[2px] text-on-surface-variant" style={{ paddingHorizontal: bleed }}>
        What people bring to Mihira
      </Text>
      <View className="gap-3">
        {PROMPT_ROWS.map((row, index) =>
          reduceMotion ? (
            <ScrollView key={index} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: bleed, gap: CARD_GAP }}>
              {row.map((item) => <PromptCard key={item.prompt} item={item} onPress={select} />)}
            </ScrollView>
          ) : (
            <DriftingRow key={index} row={row} reverse={index % 2 === 1} onPress={select} />
          )
        )}
        <LinearGradient
          pointerEvents="none"
          colors={[colors.surface, 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: FADE_WIDTH }}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', colors.surface]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: FADE_WIDTH }}
        />
      </View>
    </View>
  );
}

/** One row, drawn twice side by side and moved by exactly one copy's width, so it loops without a seam. */
function DriftingRow({ row, reverse, onPress }: { row: CarouselPrompt[]; reverse: boolean; onPress: (prompt: string) => void }) {
  const [copyWidth, setCopyWidth] = useState(0);
  const offset = useSharedValue(0);

  useEffect(() => {
    if (!copyWidth) return;
    offset.value = reverse ? -copyWidth : 0;
    offset.value = withRepeat(
      withTiming(reverse ? 0 : -copyWidth, { duration: (copyWidth / SPEED) * 1000, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(offset);
  }, [copyWidth, offset, reverse]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));

  return (
    <View className="overflow-hidden">
      <Animated.View className="flex-row" style={style}>
        {[0, 1].map((copy) => (
          <View
            key={copy}
            className="flex-row"
            style={{ gap: CARD_GAP, paddingRight: CARD_GAP }}
            onLayout={copy === 0 ? (event) => setCopyWidth(event.nativeEvent.layout.width) : undefined}
            accessibilityElementsHidden={copy === 1}
            importantForAccessibility={copy === 1 ? 'no-hide-descendants' : 'auto'}
          >
            {row.map((item) => <PromptCard key={item.prompt} item={item} onPress={onPress} />)}
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

function PromptCard({ item, onPress }: { item: CarouselPrompt; onPress: (prompt: string) => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.label}: ${item.prompt}`}
      accessibilityHint="Puts this question in the box below"
      onPress={() => onPress(item.prompt)}
      className="min-h-[112px] justify-between gap-2 rounded-[20px] border border-black/[0.06] bg-[rgba(232,225,212,0.5)] px-4 py-3.5 active:opacity-70 dark:border-white/[0.06] dark:bg-[rgba(37,38,38,0.5)]"
      style={{ width: CARD_WIDTH }}
    >
      <Text className="font-label text-[11px] uppercase tracking-[1.2px] text-secondary-dim">{item.label}</Text>
      <Text numberOfLines={3} className="font-body text-[15px] leading-[21px] text-on-surface">{item.prompt}</Text>
    </Pressable>
  );
}
