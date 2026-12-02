// Maps the reader's recent Ask topics to Gurukul courses ("For you" on the Gurukul home). Course
// topics live in Gurukul only (plan F7 decision 6); this map just bridges Ask's 12 topics to them.

import type { AskTopic } from '../types/ask';

export const FALLBACK_COURSE_ID = 'relationships';

export const COURSE_ASK_TOPICS: Record<string, AskTopic[]> = {
  relationships: ['relationships', 'family', 'anger', 'grief'],
  leadership: ['career_dharma', 'purpose', 'self_worth'],
  money: ['wealth', 'career_dharma'],
  food: ['discipline'],
  'the-steady-mind': ['fear', 'anger', 'discipline', 'devotion'],
};

interface CourseLike { id: string }

/**
 * Recent topics are newest first. Each course scores the topics it covers, newer topics weighing
 * more; "general" is ignored. Ties keep catalog order. Only courses in `courses` (the ones this user
 * can open) are returned; falls back to Relationships when nothing matches.
 */
export function recommendCourses<C extends CourseLike>(recentTopics: AskTopic[], courses: C[], limit = 2): C[] {
  const topics = recentTopics.filter((t) => t !== 'general').slice(0, 10);
  const scored = courses
    .map((course, order) => {
      const covers = COURSE_ASK_TOPICS[course.id] ?? [];
      const score = topics.reduce((sum, t, i) => sum + (covers.includes(t) ? 1 / (1 + i * 0.25) : 0), 0);
      return { course, score, order };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, limit)
    .map((s) => s.course);
  if (scored.length) return scored;
  const fallback = courses.find((c) => c.id === FALLBACK_COURSE_ID) ?? courses[0];
  return fallback ? [fallback] : [];
}
