import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GurukulRecordSnapshot, LessonCompletion } from '@core/gurukul/types';
import { loadGurukulProgress, markLessonComplete } from '@/lib/gurukulProgress';
import { configureGurukulSync, prepareGurukulForSignOut, resetGurukulSyncForTests, syncGurukulProgress } from '@/lib/gurukulSync';

const L1 = { id: 'relationships-1', course_id: 'relationships' };
const L2 = { id: 'relationships-2', course_id: 'relationships' };

/** A fake account behind the server route: stores what it is sent and awards lesson badges. */
function fakeAccount(options: { vowKept?: boolean; defer?: string[] } = {}) {
  const lessons = new Map<string, LessonCompletion>();
  const requests: LessonCompletion[][] = [];
  const transport = jest.fn(async (completions: LessonCompletion[]): Promise<GurukulRecordSnapshot> => {
    requests.push(completions);
    for (const c of completions) if (!options.defer?.includes(c.lessonId) && !lessons.has(c.lessonId)) lessons.set(c.lessonId, c);
    return {
      lessons: [...lessons.values()],
      badges: [...lessons.keys()].map((id) => ({ id: `lesson:${id}`, kind: 'lesson' as const, earnedAt: '2026-12-01T10:00:05.000Z' })),
      vowKept: Boolean(options.vowKept),
      deferred: completions.map((c) => c.lessonId).filter((id) => options.defer?.includes(id)),
    };
  });
  configureGurukulSync({ transport });
  return { lessons, requests, transport };
}

describe('Gurukul sync (offline first, like vowSync)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetGurukulSyncForTests();
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => (console.warn as jest.Mock).mockRestore());

  it('does nothing when signed out', async () => {
    const { transport } = fakeAccount();
    await markLessonComplete(L1, 'I will speak gently.');
    await expect(syncGurukulProgress(null)).resolves.toBe(false);
    expect(transport).not.toHaveBeenCalled();
    expect((await loadGurukulProgress()).unsent).toEqual(['relationships-1']);
  });

  it('sends unsent completions with their reflections once; badges come only from the account', async () => {
    const account = fakeAccount();
    await markLessonComplete(L1, 'I will speak gently.', new Date('2026-12-01T10:00:00Z'));
    expect((await loadGurukulProgress()).badges).toEqual({});

    await syncGurukulProgress('user-a');
    expect(account.requests[0]).toEqual([expect.objectContaining({ lessonId: 'relationships-1', reflection: 'I will speak gently.' })]);
    let p = await loadGurukulProgress();
    expect(p.unsent).toEqual([]);
    expect(Object.keys(p.badges)).toEqual(['lesson:relationships-1']);

    await syncGurukulProgress('user-a');
    expect(account.requests[1]).toEqual([]); // reached the server exactly once
    p = await loadGurukulProgress();
    expect(Object.keys(p.completed)).toEqual(['relationships-1']);
  });

  it('restores the account on a new phone', async () => {
    const account = fakeAccount();
    account.lessons.set('money-1', { lessonId: 'money-1', courseId: 'money', completedAt: '2026-11-20T10:00:00.000Z', reflection: 'Give more freely.', reflectionAt: '2026-11-20T10:00:00.000Z' });
    await syncGurukulProgress('user-a');
    const p = await loadGurukulProgress();
    expect(p.completed['money-1'].reflection).toBe('Give more freely.');
    expect(Object.keys(p.badges)).toEqual(['lesson:money-1']);
  });

  it('a failed round keeps everything unsent and never throws', async () => {
    configureGurukulSync({ transport: jest.fn().mockRejectedValue(new Error('offline')) });
    await markLessonComplete(L1, 'I will speak gently.');
    await expect(syncGurukulProgress('user-a')).resolves.toBe(false);
    expect((await loadGurukulProgress()).unsent).toEqual(['relationships-1']);
  });

  it('a lesson completed while a round is out stays unsent', async () => {
    let release: () => void = () => undefined;
    const account = fakeAccount();
    const inner = account.transport.getMockImplementation()!;
    account.transport.mockImplementation(async (c) => {
      await new Promise<void>((resolve) => { release = resolve; });
      return inner(c);
    });
    await markLessonComplete(L1, 'First lesson thought.');
    const round = syncGurukulProgress('user-a');
    await new Promise((r) => setTimeout(r, 0));
    await markLessonComplete(L2, 'Second lesson thought.');
    release();
    await round;
    expect((await loadGurukulProgress()).unsent).toEqual(['relationships-2']);
  });

  it('deferred lessons (a vow course before the account kept a vow) stay unsent for the next round', async () => {
    fakeAccount({ defer: ['the-steady-mind-1'] });
    await markLessonComplete({ id: 'the-steady-mind-1', course_id: 'the-steady-mind' }, 'Content with what is.');
    await syncGurukulProgress('user-a');
    expect((await loadGurukulProgress()).unsent).toEqual(['the-steady-mind-1']);
  });

  it('signed-out lessons move into the account at sign-in', async () => {
    const account = fakeAccount();
    await markLessonComplete(L1, 'Done before signing in.');
    await syncGurukulProgress('user-b');
    expect(account.lessons.has('relationships-1')).toBe(true);
    expect((await loadGurukulProgress()).unsent).toEqual([]);
  });

  it("sign-out keeps this account's unsent completions for it alone, clears the phone, and sends them at its next sign-in", async () => {
    configureGurukulSync({ transport: jest.fn().mockRejectedValue(new Error('offline')) });
    await markLessonComplete(L1, 'Offline thought for A.');
    await syncGurukulProgress('user-a');

    await prepareGurukulForSignOut('user-a');
    expect(await loadGurukulProgress()).toMatchObject({ completed: {}, unsent: [], badges: {} });

    // Someone else signs in on this phone: A's completion is not sent to their account.
    const other = fakeAccount();
    await syncGurukulProgress('user-b');
    expect(other.requests[0]).toEqual([]);

    // A signs back in: it goes up to A's account.
    const accountA = fakeAccount();
    await syncGurukulProgress('user-a');
    expect(accountA.requests[0]).toEqual([expect.objectContaining({ lessonId: 'relationships-1', reflection: 'Offline thought for A.' })]);
    expect(await AsyncStorage.getItem('gurukul_pending_v1:user-a')).toBeNull();
  });
});
