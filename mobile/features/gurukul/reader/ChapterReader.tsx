// The verse list of one chapter, with loading, error and offline states.

import React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import type { ReaderVerse } from '@core/gurukul/types';
import { Text } from '@/components/ui/Text';
import { checkInternetReachable } from '@/lib/connectivity';
import { useGitaChapter } from '@/features/gurukul/useGitaChapter';
import { PassageText } from '@/features/ask/PassageText';
import { useGurukulPalette } from '@/features/gurukul/GurukulScreenShell';
import { splitChapterTitle } from '@/features/gurukul/reader/ChapterRow';

const defaultCheck = () => checkInternetReachable();

interface Props {
  chapter: number;
  /** Tapping a verse; the screen shows the verse sheet outside the scrolling panel. */
  onSelectVerse: (verse: ReaderVerse) => void;
  checkOnline?: () => Promise<boolean>;
}

export function ChapterReader({ chapter, onSelectVerse, checkOnline = defaultCheck }: Props) {
  const { state, retry } = useGitaChapter(chapter, checkOnline);
  const { badge, colors } = useGurukulPalette();

  if (state.status === 'loading') {
    return (
      <View className="items-center py-16" testID="reader-loading">
        <ActivityIndicator color={badge} />
        <Text className="mt-3 font-body text-sm text-on-surface-variant">Opening chapter {chapter}…</Text>
      </View>
    );
  }

  if (state.status === 'error') {
    return (
      <View className="items-center gap-3 py-16" testID={state.offline ? 'reader-offline' : 'reader-error'}>
        {state.offline ? <WifiOff size={28} color={badge} /> : null}
        <Text className="text-center font-headline text-2xl text-on-surface">
          {state.offline ? 'You’re offline' : 'Couldn’t open this chapter'}
        </Text>
        <Text className="max-w-[280px] text-center font-body text-sm leading-6 text-on-surface-variant">
          {state.offline
            ? 'Chapters you have opened before are saved on this phone. Connect once to read this one.'
            : 'Something went wrong loading the verses. Please try again.'}
        </Text>
        <Pressable accessibilityRole="button" onPress={retry} className="mt-2 rounded-full border px-5 py-3 active:opacity-70" style={{ borderColor: `${colors.secondaryFixed}55` }}>
          <Text className="font-label text-sm text-secondary-fixed">Try again</Text>
        </Pressable>
      </View>
    );
  }

  const data = state.chapter;
  const [sanskrit, english] = splitChapterTitle(data.title);
  let lastSection = '';

  return (
    <View testID="reader-chapter">
      <Text className="mb-2 font-label text-[12px] uppercase tracking-[2px]" style={{ color: badge }}>Chapter {data.chapter}</Text>
      <Text className="font-headline-extra text-[37px] leading-[44px] tracking-[-0.6px] text-on-surface">{english || sanskrit}</Text>
      <Text className="mb-6 mt-1 font-body text-sm text-on-surface-variant">{english ? `${sanskrit} · ` : ''}{data.verse_count} verses</Text>

      <View className="gap-2">
        {data.verses.map((v) => {
          const showSection = v.section_title && v.section_title !== lastSection;
          lastSection = v.section_title;
          return (
            <View key={v.id}>
              {showSection ? (
                <Text className="mb-2 mt-6 font-serif-semibold-italic text-xl text-on-surface-variant">{v.section_title}</Text>
              ) : null}
              <Pressable
                testID={`reader-verse-${v.ref}`}
                accessibilityRole="button"
                accessibilityHint="Shows themes and asks Mihira about this verse"
                onPress={() => onSelectVerse(v)}
                className="rounded-3xl border border-black/[0.05] p-4 active:opacity-80 dark:border-white/[0.05]"
              >
                <View className="mb-3 flex-row items-center justify-between">
                  <Text className="font-label text-[12px] uppercase tracking-[1.6px]" style={{ color: badge }}>Gita {v.ref}</Text>
                  {v.speaker ? <Text className="font-body text-xs text-on-surface-variant">{v.speaker}</Text> : null}
                </View>
                <PassageText
                  id={v.id}
                  size="reader"
                  originalText={v.devanagari}
                  transliteration={v.iast}
                  translation={v.translation}
                  reference={v.source_translation}
                />
              </Pressable>
            </View>
          );
        })}
      </View>

      <Text className="mt-8 text-center font-body text-[12px] text-on-surface-variant opacity-70">
        Translation by Mihira, drawn from the Sanskrit. 1909 translation: Swami Swarupananda (public domain).
      </Text>
    </View>
  );
}
