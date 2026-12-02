import { isCourseOpen, lessonLock } from '@/features/gurukul/access';
import { getCourse, getLesson } from '@/features/gurukul/content';

const relationships = getCourse('relationships')!;
const steady = getCourse('the-steady-mind')!;
const lock = (lessonId: string, ctx: Partial<Parameters<typeof lessonLock>[2]> = {}) => {
  const lesson = getLesson(lessonId)!;
  return lessonLock(getCourse(lesson.course_id), lesson, { signedIn: false, vowKept: false, completed: {}, ...ctx });
};

describe('Gurukul access (F7 decisions 7 and 8; no Plus gating)', () => {
  it('signed out: the first lesson of every open course is free; continuing needs sign-in', () => {
    for (const id of ['relationships-1', 'leadership-1', 'money-1', 'food-1']) expect(lock(id)).toBeNull();
    expect(lock('relationships-2', { completed: { 'relationships-1': {} } })).toBe('signin');
  });

  it('signed in: lessons are taken in order', () => {
    expect(lock('relationships-2', { signedIn: true })).toBe('order');
    expect(lock('relationships-2', { signedIn: true, completed: { 'relationships-1': {} } })).toBeNull();
    expect(lock('relationships-3', { signedIn: true, completed: { 'relationships-1': {} } })).toBe('order');
  });

  it('a completed lesson can always be read again, even signed out', () => {
    expect(lock('relationships-2', { completed: { 'relationships-1': {}, 'relationships-2': {} } })).toBeNull();
  });

  it('the vow course opens only with a kept vow, then follows the same rules', () => {
    expect(lock('the-steady-mind-1', { signedIn: true })).toBe('vow');
    expect(lock('the-steady-mind-1', { vowKept: true })).toBeNull();
    expect(lock('the-steady-mind-2', { vowKept: true, completed: { 'the-steady-mind-1': {} } })).toBe('signin');
    expect(isCourseOpen(steady, false)).toBe(false);
    expect(isCourseOpen(steady, true)).toBe(true);
    expect(isCourseOpen(relationships, false)).toBe(true);
  });
});
