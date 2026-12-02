import React, { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import type { ReaderVerse } from '@core/gurukul/types';
import { Text } from '@/components/ui/Text';
import { GurukulScreenShell } from '@/features/gurukul/GurukulScreenShell';
import { ChapterReader } from '@/features/gurukul/reader/ChapterReader';
import { VerseSheet, askPromptForVerse } from '@/features/gurukul/reader/VerseSheet';
import { openAskWithPrompt } from '@/features/gurukul/askHandoff';

export default function GitaChapterScreen() {
  const { chapter } = useLocalSearchParams<{ chapter: string }>();
  const [selected, setSelected] = useState<ReaderVerse | null>(null);
  const n = Number(chapter);
  const valid = Number.isInteger(n) && n >= 1 && n <= 18;

  return (
    <GurukulScreenShell
      showBack
      compact
      testID="gita-chapter"
      overlay={(
        <VerseSheet
          verse={selected}
          onClose={() => setSelected(null)}
          onAsk={(v) => {
            setSelected(null);
            openAskWithPrompt(askPromptForVerse(v), { source: 'reader', verse_id: v.id });
          }}
        />
      )}
    >
      {valid ? (
        <ChapterReader chapter={n} onSelectVerse={setSelected} />
      ) : (
        <Text className="font-headline text-2xl text-on-surface">The Gita has 18 chapters.</Text>
      )}
    </GurukulScreenShell>
  );
}
