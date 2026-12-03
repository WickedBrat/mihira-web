import { router } from 'expo-router';
import { analytics } from '@/lib/analytics';

/** Opens Ask Mihira with the question pre-filled (not sent). */
export function openAskWithPrompt(prompt: string, source: { source: 'lesson' | 'reader'; lesson_id?: string; verse_id?: string }) {
  analytics.gurukulAskHandoff(source);
  router.push({ pathname: '/ask', params: { prompt } });
}
