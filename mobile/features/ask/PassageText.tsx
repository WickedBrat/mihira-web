// A passage's text: the Sanskrit (Devanagari + transliteration) in a gold panel, the translation, and
// optionally a public-domain reference translation behind a toggle. Shared by Ask's SourceCard,
// Gurukul lessons and the Gita reader, so a verse looks the same everywhere.

import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { containsDevanagari, getSanskritDisplayText } from '@/lib/sanskrit';

export interface ReferenceTranslation {
  text: string;
  translator: string;
  year: number;
}

interface Props {
  id: string;
  originalText?: string;
  transliteration?: string;
  translation: string;
  reference?: ReferenceTranslation | null;
  /** answer: Ask's expanded source; lesson: a lesson's passage; reader: denser rows. */
  size?: 'answer' | 'lesson' | 'reader';
}

/**
 * Corpus passages carry real Devanagari plus IAST. getSanskritDisplayText prefers the
 * transliteration and converts plain ASCII to Devanagari, which garbles IAST diacritics, so real
 * Devanagari is used as it is and the helper is only a fallback for older ASCII-only passages.
 */
export function sanskritForDisplay(originalText?: string, transliteration?: string): { devanagari: string; transliteration: string } {
  if (originalText && containsDevanagari(originalText)) return { devanagari: originalText, transliteration: transliteration ?? '' };
  return getSanskritDisplayText(originalText, transliteration);
}

const SANSKRIT_SIZE = {
  answer: 'text-3xl leading-normal',
  lesson: 'text-2xl leading-[44px]',
  reader: 'text-xl leading-[37px]',
} as const;

export function PassageText({ id, originalText, transliteration, translation, reference, size = 'answer' }: Props) {
  const [showReference, setShowReference] = useState(false);
  const sanskrit = sanskritForDisplay(originalText, transliteration);
  const dense = size === 'reader';

  return (
    <View className="gap-4">
      {sanskrit.devanagari ? (
        <View className={`rounded-[22px] border border-[rgba(212,175,55,0.16)] bg-[rgba(242,206,173,0.08)] ${dense ? 'px-4 py-4' : 'px-5 py-5'}`}>
          <Text className={`text-center text-[rgba(212,175,55,0.95)] ${SANSKRIT_SIZE[size]}`} style={{ letterSpacing: 0 }}>
            {sanskrit.devanagari}
          </Text>
          {sanskrit.transliteration ? (
            <Text className={`mt-3 text-center font-body italic text-on-surface-variant ${size === 'answer' ? 'text-lg leading-8' : dense ? 'text-xs leading-5' : 'text-sm leading-6'}`}>
              {sanskrit.transliteration}
            </Text>
          ) : null}
        </View>
      ) : null}
      <Text className={`font-body text-on-surface ${dense ? 'text-base leading-7' : 'text-lg leading-8'}`}>{translation}</Text>
      {reference?.text ? (
        <View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showReference }}
            testID={`toggle-reference-${id}`}
            onPress={() => setShowReference((s) => !s)}
            className="self-start rounded-full border border-outline-variant/30 px-3 py-1.5 active:opacity-70"
          >
            <Text className="font-label text-[12px] tracking-[0.6px] text-on-surface-variant">
              {showReference ? `Hide ${reference.year} translation` : `${reference.year} translation`}
            </Text>
          </Pressable>
          {showReference ? (
            <View className="mt-3 gap-1.5 border-l-2 border-[rgba(212,175,55,0.3)] pl-3">
              <Text className="font-body text-sm leading-6 text-on-surface-variant">{reference.text.replace(/^[-–—\s]+/, '')}</Text>
              <Text className="font-body text-[12px] text-on-surface-variant opacity-70">
                {reference.translator}, {reference.year} · public domain
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
