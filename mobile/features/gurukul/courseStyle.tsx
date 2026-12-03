import React from 'react';
import { Image } from 'react-native';
import { BookOpen } from 'lucide-react-native';

// Illustrated icons live in the WickedBrat/images repo (not bundled) to keep the app small.
const ICON_BASE_URL = 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/gurukul/icons';

export const GITA_ICON_URI = `${ICON_BASE_URL}/book.png`;

const STYLES: Record<string, { icon: string; accent: string }> = {
  relationships: { icon: 'relationships', accent: '#d9798e' },
  leadership: { icon: 'leadership', accent: '#e8a33d' },
  money: { icon: 'money', accent: '#8fb59a' },
  food: { icon: 'food', accent: '#d58a6a' },
  'the-steady-mind': { icon: 'steady-mind', accent: '#7aa5c7' },
};

export function courseAccent(courseId: string): string {
  return STYLES[courseId]?.accent ?? '#e8a33d';
}

/** Illustrated course icon, drawn at `size` points square. Unknown courses fall back to a book glyph. */
export function CourseIcon({ courseId, size = 40 }: { courseId: string; size?: number }) {
  const style = STYLES[courseId];
  if (!style) return <BookOpen size={size / 2} color="#e8a33d" />;
  return (
    <Image
      source={{ uri: `${ICON_BASE_URL}/${style.icon}.png` }}
      style={{ width: size, height: size }}
      resizeMode="contain"
    />
  );
}
