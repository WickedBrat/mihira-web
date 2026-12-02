import React from 'react';
import { BookOpen, Crown, HeartHandshake, Mountain, Utensils, Wallet } from 'lucide-react-native';

const STYLES: Record<string, { Icon: typeof BookOpen; accent: string }> = {
  relationships: { Icon: HeartHandshake, accent: '#d9798e' },
  leadership: { Icon: Crown, accent: '#e8a33d' },
  money: { Icon: Wallet, accent: '#8fb59a' },
  food: { Icon: Utensils, accent: '#d58a6a' },
  'the-steady-mind': { Icon: Mountain, accent: '#7aa5c7' },
};

export function courseAccent(courseId: string): string {
  return STYLES[courseId]?.accent ?? '#e8a33d';
}

export function CourseIcon({ courseId, size = 20, color }: { courseId: string; size?: number; color?: string }) {
  const style = STYLES[courseId];
  const Icon = style?.Icon ?? BookOpen;
  return <Icon size={size} color={color ?? style?.accent ?? '#e8a33d'} />;
}
