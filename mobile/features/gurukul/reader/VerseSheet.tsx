// Bottom sheet for a tapped reader verse: its themes and "Ask Mihira about this verse".

import React from 'react';
import { View } from 'react-native';
import { MessageCircle } from 'lucide-react-native';
import type { ReaderVerse } from '@core/gurukul/types';
import { Text } from '@/components/ui/Text';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { SacredButton } from '@/components/ui/SacredButton';
import { useGurukulPalette } from '@/features/gurukul/GurukulScreenShell';

interface Props {
  verse: ReaderVerse | null;
  onClose: () => void;
  onAsk: (verse: ReaderVerse) => void;
}

export function askPromptForVerse(verse: ReaderVerse): string {
  return `What does Bhagavad Gita ${verse.ref} mean for my life today? "${verse.translation}"`;
}

export function VerseSheet({ verse, onClose, onAsk }: Props) {
  const { badge, colors, goldTint } = useGurukulPalette();
  return (
    <BottomSheet visible={verse !== null} onClose={onClose} sheetStyle={{ borderTopLeftRadius: 34, borderTopRightRadius: 34 }}>
      {verse ? (
        <View testID="verse-sheet">
          <Text className="mb-1 font-label text-[12px] uppercase tracking-[2px]" style={{ color: badge }}>Gita {verse.ref}</Text>
          {verse.section_title ? (
            <Text className="mb-3 font-headline text-2xl text-on-surface">{verse.section_title}</Text>
          ) : null}
          <Text className="mb-5 font-body text-sm leading-6 text-on-surface-variant">{verse.essence}</Text>
          {verse.themes.length ? (
            <>
              <Text className="mb-2 font-label text-[11px] uppercase tracking-[1.6px] text-on-surface-variant">Themes</Text>
              <View className="mb-6 flex-row flex-wrap gap-2">
                {verse.themes.map((t) => (
                  <View key={t} className="rounded-full px-3 py-1.5" style={{ backgroundColor: goldTint }}>
                    <Text className="font-body text-xs capitalize text-on-surface">{t}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}
          <SacredButton
            label="Ask Mihira about this verse"
            icon={<MessageCircle size={16} color={colors.onPrimary} />}
            onPress={() => onAsk(verse)}
            fullWidth
          />
        </View>
      ) : null}
    </BottomSheet>
  );
}
