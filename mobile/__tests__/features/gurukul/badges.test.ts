import { emptyProgress } from '@/lib/gurukulProgress';
import { badgeViews } from '@/features/gurukul/useGurukulProgress';
import { getCourse } from '@/features/gurukul/content';

const completion = (lessonId: string, courseId: string) => ({
  lessonId, courseId, completedAt: '2026-12-01T10:00:00.000Z', reflection: 'a b c', reflectionAt: '2026-12-01T10:00:00.000Z',
});

describe('badge views (Gurukul and Profile)', () => {
  it('shows account badges as kept and locally earned ones as not kept yet', () => {
    const p = {
      ...emptyProgress(),
      completed: { 'food-1': completion('food-1', 'food'), 'food-2': completion('food-2', 'food') },
      badges: { 'lesson:food-1': { id: 'lesson:food-1', kind: 'lesson' as const, earnedAt: '2026-12-01T10:00:05.000Z' } },
    };
    expect(badgeViews(p, false)).toEqual([
      { id: 'lesson:food-1', kind: 'lesson', kept: true },
      { id: 'lesson:food-2', kind: 'lesson', kept: false },
    ]);
  });

  it('a finished course earns the bigger badge, and a kept vow the special one, listed first', () => {
    const food = getCourse('food')!;
    const p = { ...emptyProgress(), completed: Object.fromEntries(food.lesson_ids.map((id) => [id, completion(id, 'food')])) };
    const views = badgeViews(p, true);
    expect(views.slice(0, 2)).toEqual([
      { id: 'course:food', kind: 'course', kept: false },
      { id: 'vow:kept', kind: 'vow', kept: false },
    ]);
    expect(views).toHaveLength(food.lesson_ids.length + 2);
  });

  it('badges stay once awarded, even if the phone lost the completion', () => {
    const p = { ...emptyProgress(), badges: { 'course:money': { id: 'course:money', kind: 'course' as const, earnedAt: '2026-12-01T10:00:00.000Z' } } };
    expect(badgeViews(p, false)).toEqual([{ id: 'course:money', kind: 'course', kept: true }]);
  });
});
