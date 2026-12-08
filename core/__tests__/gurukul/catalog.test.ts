import corpusGita from '@core/scriptures/corpus/gita.json';
import corpusMahabharata from '@core/scriptures/corpus/mahabharata.json';
import corpusUpanishadsMuller from '@core/scriptures/corpus/upanishads-muller.json';
import {
  badgesEarned,
  badgeTitle,
  catalogForServer,
  gurukulBundle,
  isReflectionAnswer,
  reflectionWordCount,
  VOW_BADGE_ID,
} from '@core/gurukul/catalog';

const corpusIds = new Set(
  ([...corpusGita, ...corpusMahabharata, ...corpusUpanishadsMuller] as { id: string }[]).map((p) => p.id),
);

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

  it.each(gurukulBundle.courses.map((c) => [c.id, c] as const))('%s: every lesson is written, from more than the Gita', (_id, course) => {
    for (const id of course.lesson_ids) {
      const lesson = gurukulBundle.lessons[id];
      const content = lesson.content!;
      expect(content).toBeDefined();
      expect(content.meaning.summary).toBeTruthy();
      expect(content.practice.action).toBeTruthy();
      expect(content.practice.carry).toBeTruthy();
      expect(content.practice.where.length).toBeGreaterThan(0);
      expect(content.echoes.length).toBeGreaterThanOrEqual(1);
      const anchor = gurukulBundle.passages[lesson.passage_id];
      for (const echo of content.echoes) {
        const passage = gurukulBundle.passages[echo.passage_id];
        expect(corpusIds.has(echo.passage_id)).toBe(true);
        // An echo comes from a different scripture than the lesson's own passage.
        expect(passage.scripture).not.toBe(anchor.scripture);
        expect(echo.note.length).toBeGreaterThan(20);
      }
    }
    // Each course draws on at least three scriptures, and at least half its lessons lead with one other than the Gita.
    const scriptures = new Set(course.lesson_ids.flatMap((id) => {
      const lesson = gurukulBundle.lessons[id];
      return [lesson.passage_id, ...lesson.content!.echoes.map((e) => e.passage_id)].map((pid) => gurukulBundle.passages[pid].scripture);
    }));
    expect(scriptures.size).toBeGreaterThanOrEqual(3);
    const ledByOthers = course.lesson_ids.filter((id) => gurukulBundle.passages[gurukulBundle.lessons[id].passage_id].scripture !== 'Bhagavad Gita');
    expect(ledByOthers.length).toBeGreaterThanOrEqual(Math.ceil(course.lesson_ids.length / 2));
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
    expect(badgeTitle(VOW_BADGE_ID)).toBe('7-day streak');
    expect(badgeTitle('lesson:food-1')).toBe(gurukulBundle.lessons['food-1'].title);
  });

  it('gives the server the catalog it awards course badges from', () => {
    expect(catalogForServer()).toContainEqual({ id: 'the-steady-mind', unlock: 'vow', lessons: gurukulBundle.courses[4].lesson_ids });
  });
});
