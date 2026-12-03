import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/components/ui/Text';
import { GurukulScreenShell, useGurukulPalette } from '@/features/gurukul/GurukulScreenShell';
import { gurukul } from '@/features/gurukul/content';
import { ChapterRow } from '@/features/gurukul/reader/ChapterRow';

export default function GitaChaptersScreen() {
  const { badge, body } = useGurukulPalette();
  return (
    <GurukulScreenShell showBack compact testID="gita-chapters">
      <Text className="mb-1 font-label text-[12px] uppercase tracking-[2px]" style={{ color: badge }}>Read the Gita</Text>
      <Text className="font-headline-extra text-[37px] leading-[44px] tracking-[-0.6px] text-on-surface">The Bhagavad Gita</Text>
      <Text className="mb-5 mt-2 font-body text-sm leading-6" style={{ color: body }}>
        Every verse in Sanskrit, with Mihira’s modern translation and the 1909 Swarupananda translation alongside.
      </Text>
      <View className="gap-0.5">
        {gurukul.chapters.map((c) => (
          <ChapterRow
            key={c.chapter}
            chapter={c}
            onPress={() => router.push({ pathname: '/gurukul/gita/[chapter]', params: { chapter: String(c.chapter) } })}
          />
        ))}
      </View>
    </GurukulScreenShell>
  );
}
