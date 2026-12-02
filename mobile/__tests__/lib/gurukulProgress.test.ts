import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LessonCompletion } from '@core/gurukul/types';
import {
  applySnapshot,
  clearGurukulState,
  computeStreak,
  emptyProgress,
  loadGurukulProgress,
  loadReflectionDraft,
  localDayKey,
  markLessonComplete,
  mergeCompletions,
  saveReflectionDraft,
  setCurrentStep,
  streakOf,
} from '@/lib/gurukulProgress';

const c = (lessonId: string, completedAt: string, reflection = 'a b c', reflectionAt = completedAt): LessonCompletion => ({
  lessonId, courseId: 'relationships', completedAt, reflection, reflectionAt,
});

describe('gurukulProgress', () => {
  beforeEach(() => AsyncStorage.clear());

  it('local day keys follow the time zone', () => {
    expect(localDayKey(new Date('2026-12-01T19:00:00Z'), 'Asia/Kolkata')).toBe('2026-12-02');
    expect(localDayKey(new Date('2026-12-01T19:00:00Z'), 'America/New_York')).toBe('2026-12-01');
  });

  it('streak counts consecutive days ending today or yesterday', () => {
    const now = new Date('2026-12-03T10:00:00Z');
    expect(computeStreak(['2026-12-01', '2026-12-02', '2026-12-03'], now, 'UTC')).toBe(3);
    expect(computeStreak(['2026-12-01', '2026-12-02'], now, 'UTC')).toBe(2);
    expect(computeStreak(['2026-12-01'], now, 'UTC')).toBe(0);
  });

  it('completing needs the lesson and its reflection; completing again keeps the first time and updates the answer', async () => {
    const lesson = { id: 'relationships-1', course_id: 'relationships' };
    await saveReflectionDraft(lesson.id, 'draft');
    await markLessonComplete(lesson, '  First answer here.  ', new Date('2026-12-01T10:00:00Z'));
    let p = await loadGurukulProgress();
    expect(p.completed[lesson.id]).toEqual(c(lesson.id, '2026-12-01T10:00:00.000Z', 'First answer here.'));
    expect(p.unsent).toEqual([lesson.id]);
    await expect(loadReflectionDraft(lesson.id)).resolves.toBe(''); // the draft became the answer

    await markLessonComplete(lesson, 'A second, truer answer.', new Date('2026-12-02T10:00:00Z'));
    p = await loadGurukulProgress();
    expect(p.completed[lesson.id]).toMatchObject({ completedAt: '2026-12-01T10:00:00.000Z', reflection: 'A second, truer answer.', reflectionAt: '2026-12-02T10:00:00.000Z' });
    expect(p.unsent).toEqual([lesson.id]);
    expect(streakOf(p, new Date('2026-12-01T12:00:00Z'), 'UTC')).toBe(1);
  });

  it('merges by lesson: the first completion time stays, the newer reflection wins', () => {
    const merged = mergeCompletions(
      { a: c('a', '2026-12-02T10:00:00.000Z', 'phone answer', '2026-12-02T10:00:00.000Z') },
      [c('a', '2026-12-01T10:00:00.000Z', 'older account answer', '2026-12-01T10:00:00.000Z'), c('b', '2026-11-30T10:00:00.000Z')],
    );
    expect(merged.a).toMatchObject({ completedAt: '2026-12-01T10:00:00.000Z', reflection: 'phone answer' });
    expect(merged.b).toBeDefined();
  });

  it('applies the account copy: badges from the server, unsent cleared only for what the account now has', () => {
    const progress = { ...emptyProgress(), completed: { a: c('a', '2026-12-01T10:00:00.000Z'), b: c('b', '2026-12-01T11:00:00.000Z') }, unsent: ['a', 'b', 'c'] };
    const next = applySnapshot(progress, {
      lessons: [c('a', '2026-12-01T10:00:00.000Z')],
      badges: [{ id: 'lesson:a', kind: 'lesson', earnedAt: '2026-12-01T10:00:01.000Z' }],
      vowKept: true,
      deferred: ['b'],
    }, ['a', 'b']);
    expect(next.unsent).toEqual(['b', 'c']);
    expect(Object.keys(next.badges)).toEqual(['lesson:a']);
    expect(next.vowKept).toBe(true);
  });

  it('sign-out clears progress, drafts and cached chapters, plus the older build\'s keys', async () => {
    await setCurrentStep('relationships-1', 1);
    await saveReflectionDraft('relationships-1', 'draft');
    await AsyncStorage.multiSet([['gurukul_gita_chapter_v1:2', '{}'], ['gurukul_progress_v1', '{}'], ['gurukul_explanation_v1:gita-17-15', '{}']]);
    await clearGurukulState();
    await expect(AsyncStorage.getItem('gurukul_progress_v2')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('gurukul_reflection_drafts_v1')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('gurukul_gita_chapter_v1:2')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('gurukul_progress_v1')).resolves.toBeNull();
    // Explanations are shared content, not the person's: they stay cached.
    await expect(AsyncStorage.getItem('gurukul_explanation_v1:gita-17-15')).resolves.toBe('{}');
  });
});
