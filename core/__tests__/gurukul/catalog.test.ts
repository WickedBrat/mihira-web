import corpusGita from '@core/scriptures/corpus/gita.json';
import {
  badgesEarned,
  badgeTitle,
  catalogForServer,
  gurukulBundle,
  isReflectionAnswer,
  reflectionWordCount,
  VOW_BADGE_ID,
} from '@core/gurukul/catalog';

const corpusIds = new Set((corpusGita as { id: string }[]).map((p) => p.id));

describe('Gurukul catalog (F7)', () => {
  it('has the four life-topic courses plus the vow course, 5 to 7 lessons each, in order', () => {
    expect(gurukulBundle.courses.map((c) => c.id)).toEqual(['relationships', 'leadership', 'money', 'food', 'the-steady-mind']);
    for (const course of gurukulBundle.courses) {
      expect(course.lesson_ids.length).toBeGreaterThanOrEqual(5);
      expect(course.lesson_ids.length).toBeLessThanOrEqual(7);
      course.lesson_ids.forEach((id, i) => {
        expect(gurukulBundle.lessons[id]).toMatchObject({ course_id: course.id, index: i });
      });
    }
    expect(gurukulBundle.courses.filter((c) => c.unlock === 'vow').map((c) => c.id)).toEqual(['the-steady-mind']);
  });

  it('one lesson = one passage from the shared corpus (with source_edition) + a reflection prompt', () => {
    for (const lesson of Object.values(gurukulBundle.lessons)) {
      const passage = gurukulBundle.passages[lesson.passage_id];
      expect(passage).toBeDefined();
      expect(corpusIds.has(passage.id)).toBe(true);
      expect(passage.source_edition).toBeTruthy();
      expect(passage.translation).toBeTruthy();
      expect(lesson.reflection_prompt.length).toBeGreaterThan(10);
    }
  });

  it('a reflection answer needs at least three words', () => {
    expect(isReflectionAnswer('')).toBe(false);
    expect(isReflectionAnswer('ok')).toBe(false);
    expect(isReflectionAnswer('  be  kind  ')).toBe(false);
    expect(isReflectionAnswer('— — —')).toBe(false);
    expect(isReflectionAnswer('Be kinder today.')).toBe(true);
    expect(isReflectionAnswer('मैं धैर्य रखूँगा')).toBe(true);
    expect(isReflectionAnswer('word '.repeat(1000))).toBe(false); // over 4000 characters
    expect(reflectionWordCount('one two  three')).toBe(3);
  });

  it('awards a badge per lesson, one per finished course, and one for a kept vow', () => {
    const leadership = gurukulBundle.courses.find((c) => c.id === 'leadership')!;
    expect(badgesEarned(['relationships-1'], false)).toEqual(['lesson:relationships-1']);
    expect(badgesEarned(leadership.lesson_ids, false)).toContain('course:leadership');
    expect(badgesEarned(leadership.lesson_ids.slice(1), false)).not.toContain('course:leadership');
    expect(badgesEarned([], true)).toEqual([VOW_BADGE_ID]);
    expect(badgesEarned(['not-a-lesson'], false)).toEqual([]);
  });

  it('names badges for display', () => {
    expect(badgeTitle('course:food')).toBe('Food complete');
    expect(badgeTitle(VOW_BADGE_ID)).toBe('Vow kept');
    expect(badgeTitle('lesson:food-1')).toBe(gurukulBundle.lessons['food-1'].title);
  });

  it('gives the server the catalog it awards course badges from', () => {
    expect(catalogForServer()).toContainEqual({ id: 'the-steady-mind', unlock: 'vow', lessons: gurukulBundle.courses[4].lesson_ids });
  });
});
