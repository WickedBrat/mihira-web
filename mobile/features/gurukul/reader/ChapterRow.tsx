import React from 'react';
import { Pressable, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import type { GitaChapterSummary } from '@core/gurukul/types';
import { Text } from '@/components/ui/Text';
import { hapticLight } from '@/lib/haptics';
import { useGurukulPalette } from '@/features/gurukul/GurukulScreenShell';

/** "Sankhya Yoga · The Yoga of Knowledge" → ["Sankhya Yoga", "The Yoga of Knowledge"] */
export function splitChapterTitle(title: string): [string, string] {
  const [a, b] = title.split(' · ');
  return [a, b ?? ''];
}

export function ChapterRow({ chapter, onPress }: { chapter: GitaChapterSummary; onPress: () => void }) {
  const { colors, badge } = useGurukulPalette();
  const [sanskrit, english] = splitChapterTitle(chapter.title);
  return (
    <Pressable
      testID={`chapter-row-${chapter.chapter}`}
      accessibilityRole="button"
      accessibilityLabel={`Chapter ${chapter.chapter}, ${chapter.title}, ${chapter.verse_count} verses`}
      onPress={() => { void hapticLight(); onPress(); }}
      className="flex-row items-center gap-4 rounded-2xl px-2 py-3.5 active:opacity-70"
    >
      <Text className="w-8 text-center font-label text-xl" style={{ color: badge }}>{chapter.chapter}</Text>
      <View className="flex-1">
        <Text className="font-body-medium text-base text-on-surface">{english || sanskrit}</Text>
        <Text className="mt-0.5 font-body text-xs text-on-surface-variant">
          {english ? `${sanskrit} · ` : ''}{chapter.verse_count} verses
        </Text>
      </View>
      <ChevronRight size={16} color={colors.onSurfaceVariant} />
    </Pressable>
  );
}
