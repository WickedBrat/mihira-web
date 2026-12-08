import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  chooseVow,
  computeVowStatus,
  loadVowProgress,
  loadVowState,
  recordVowPart,
  saveVowState,
  type VowPart,
  type VowState,
} from '@/lib/vow';
import { configureVowSync, prepareVowForSignOut, resetVowSyncForTests, syncVow } from '@/lib/vowSync';

jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));

const originalTz = process.env.TZ;
beforeAll(() => {
  process.env.TZ = 'Asia/Kolkata';
});
afterAll(() => {
  process.env.TZ = originalTz;
});

const ist = (iso: string) => new Date(`${iso}+05:30`);

function state(vow: VowState['vow'], startedOn = '2026-12-01', extra: Partial<VowState> = {}): VowState {
  return { vow, startedOn, everKept: false, keptAt: null, changedAt: '2026-12-01T00:00:00.000Z', ...extra };
}

function days(map: Record<string, VowPart[]>) {
  return { days: map };
}

const GROWTH_DAY: VowPart[] = ['alignment', 'reflection', 'timing'];

describe('practice days', () => {
  it('Growth on 1 December: alignment + reflection done + timing check is a practice day; alignment alone is not', () => {
    const at = ist('2026-12-01T21:00:00');
    expect(computeVowStatus(state('growth'), days({ '2026-12-01': GROWTH_DAY }), at).count).toBe(1);
    expect(computeVowStatus(state('growth'), days({ '2026-12-01': ['alignment'] }), at).count).toBe(0);
  });

  it('an opened-but-not-done reflection does not count (only "done" records the part)', () => {
    const at = ist('2026-12-01T21:00:00');
    expect(computeVowStatus(state('growth'), days({ '2026-12-01': ['alignment', 'timing'] }), at).isPracticeDayToday).toBe(false);
  });

  it('Mastery needs alignment + reflection + Saarthi + study (a Gurukul lesson); a timing check does not substitute', () => {
    const at = ist('2026-12-01T21:00:00');
    expect(computeVowStatus(state('mastery'), days({ '2026-12-01': ['alignment', 'reflection', 'timing', 'study'] }), at).count).toBe(0);
    expect(computeVowStatus(state('mastery'), days({ '2026-12-01': ['alignment', 'reflection', 'saarthi'] }), at).count).toBe(0);
    expect(computeVowStatus(state('mastery'), days({ '2026-12-01': ['alignment', 'reflection', 'saarthi', 'study'] }), at).count).toBe(1);
    expect(computeVowStatus(state('mastery'), days({ '2026-12-01': ['alignment', 'reflection', 'saarthi'] }), at).todayRemaining).toEqual(['study']);
  });

  it('Seed with alignment loaded three times on one day: count 1', async () => {
    await AsyncStorage.clear();
    const at = ist('2026-12-01T09:00:00');
    await saveVowState(state('seed'));
    for (let i = 0; i < 3; i += 1) await recordVowPart('alignment', at);

    const progress = await loadVowProgress();
    expect(progress.days['2026-12-01']).toEqual(['alignment']);
    expect(computeVowStatus(await loadVowState(at), progress, at).count).toBe(1);
  });

  it('an alignment at 2026-12-01T19:00:00Z counts for 2 December (Kolkata)', async () => {
    await AsyncStorage.clear();
    await recordVowPart('alignment', new Date('2026-12-01T19:00:00Z'));
    expect(Object.keys((await loadVowProgress()).days)).toEqual(['2026-12-02']);
  });
});

describe('counting, missing and keeping', () => {
  it('kept once a streak reaches 7 days (1–7 December), and still kept on 20 December with no practice', () => {
    const week = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`2026-12-0${i + 1}`, ['alignment'] as VowPart[]]));
    const progress = days(week);
    expect(computeVowStatus(state('seed'), progress, ist('2026-12-06T20:00:00'))).toMatchObject({ kept: false, everKept: false });
    const on7 = computeVowStatus(state('seed'), progress, ist('2026-12-07T20:00:00'));
    expect(on7).toMatchObject({ kept: true, keptOn: '2026-12-07', everKept: true });
    expect(on7.streaks.alignment.count).toBe(7);
    const later = computeVowStatus(state('seed'), progress, ist('2026-12-20T12:00:00'));
    expect(later).toMatchObject({ kept: true, everKept: true });
    expect(later.streaks.alignment.count).toBe(0);
  });

  it('Seed with practice on 1 and 2 December only: count 2 at 2026-12-03T23:59+05:30 and 0 at 2026-12-04T00:00+05:30', () => {
    const progress = days({ '2026-12-01': ['alignment'], '2026-12-02': ['alignment'] });
    expect(computeVowStatus(state('seed'), progress, ist('2026-12-03T23:59:00')).count).toBe(2);
    expect(computeVowStatus(state('seed'), progress, ist('2026-12-04T00:00:00')).count).toBe(0);
  });

  it('Daily tab on 5 December with only alignment done: "4 of 10", remaining reflection and timing check', () => {
    const progress = days({
      '2026-12-01': GROWTH_DAY,
      '2026-12-02': GROWTH_DAY,
      '2026-12-03': GROWTH_DAY,
      '2026-12-04': GROWTH_DAY,
      '2026-12-05': ['alignment'],
    });
    const status = computeVowStatus(state('growth'), progress, ist('2026-12-05T12:00:00'));
    expect(status).toMatchObject({ count: 4, length: 10, todayRemaining: ['reflection', 'timing'] });
  });

  it('changing Growth (count 2) to Seed with nothing kept: count 0 and not kept', async () => {
    await AsyncStorage.clear();
    await saveVowState(state('growth'));
    for (const day of ['2026-12-01', '2026-12-02']) {
      for (const part of GROWTH_DAY) await recordVowPart(part, ist(`${day}T10:00:00`));
    }
    const on2 = ist('2026-12-02T20:00:00');
    expect(computeVowStatus(await loadVowState(on2), await loadVowProgress(), on2).count).toBe(2);

    await chooseVow('seed', on2);
    expect(computeVowStatus(await loadVowState(on2), await loadVowProgress(), on2)).toMatchObject({
      vow: 'seed',
      count: 0,
      kept: false,
      everKept: false,
    });
  });

  it('recording a 7th day in a row marks the account "ever kept", and it stays', async () => {
    await AsyncStorage.clear();
    await saveVowState(state('seed'));
    for (let d = 1; d <= 6; d++) await recordVowPart('saarthi', ist(`2026-12-0${d}T10:00:00`));
    expect((await loadVowState(ist('2026-12-06T20:00:00'))).everKept).toBe(false);
    await recordVowPart('saarthi', ist('2026-12-07T10:00:00'));
    const on7 = ist('2026-12-07T20:00:00');
    expect((await loadVowState(on7)).everKept).toBe(true);
    const later = ist('2026-12-30T12:00:00');
    expect(computeVowStatus(await loadVowState(later), await loadVowProgress(), later)).toMatchObject({ everKept: true });
  });

  it('defaults to Growth when no vow was chosen', async () => {
    await AsyncStorage.clear();
    await expect(loadVowState(ist('2026-12-01T09:00:00'))).resolves.toMatchObject({ vow: 'growth', startedOn: '2026-12-01' });
  });
});

// ── Account sync ───────────────────────────────────────────────────────────────────────────

class FakeAccount {
  rows: { day: string; part: string }[] = [];
  vow: { vow: string; started_on: string; ever_kept: boolean; kept_at: string | null; changed_at: string } | null = null;
  recordCalls: { day: string; part: string }[][] = [];
  failures = 0;

  client() {
    const account = this;
    const fail = () => {
      if (account.failures > 0) {
        account.failures -= 1;
        return { data: null, error: { message: 'Network request failed' } };
      }
      return null;
    };
    return {
      rpc: async (fn: string, args: Record<string, unknown>) => {
        const failed = fail();
        if (failed) return failed;
        if (fn === 'record_vow_parts') {
          const parts = args.p_parts as { day: string; part: string }[];
          account.recordCalls.push(parts);
          for (const p of parts) if (!account.rows.some((r) => r.day === p.day && r.part === p.part)) account.rows.push(p);
          return { data: parts.length, error: null };
        }
        if (fn === 'set_vow') {
          if (!account.vow || account.vow.changed_at < (args.p_changed_at as string)) {
            account.vow = {
              vow: args.p_vow as string,
              started_on: args.p_started_on as string,
              ever_kept: account.vow?.ever_kept ?? false,
              kept_at: account.vow?.kept_at ?? null,
              changed_at: args.p_changed_at as string,
            };
          }
          return { data: null, error: null };
        }
        if (fn === 'mark_vow_kept') {
          if (account.vow) account.vow = { ...account.vow, ever_kept: true, kept_at: account.vow.kept_at ?? (args.p_kept_at as string) };
          return { data: null, error: null };
        }
        throw new Error(fn);
      },
      from: (table: string) => ({
        select: () => {
          if (table === 'user_vow_progress') return Promise.resolve({ data: [...account.rows], error: null });
          return { maybeSingle: () => Promise.resolve({ data: account.vow, error: null }) };
        },
      }),
    } as never;
  }
}

describe('vow sync', () => {
  let account: FakeAccount;

  beforeEach(async () => {
    await AsyncStorage.clear();
    resetVowSyncForTests();
    account = new FakeAccount();
    configureVowSync({ client: () => account.client(), now: () => ist('2026-12-03T09:00:00') });
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    resetVowSyncForTests();
    (console.warn as jest.Mock).mockRestore();
  });

  it('sign-in on an empty phone with server days on 1 and 2 December: count 2', async () => {
    account.vow = { vow: 'seed', started_on: '2026-12-01', ever_kept: false, kept_at: null, changed_at: '2026-12-01T00:00:00.000Z' };
    account.rows = [
      { day: '2026-12-01', part: 'alignment' },
      { day: '2026-12-02', part: 'alignment' },
    ];

    await expect(syncVow('user-a-1111')).resolves.toBe(true);

    const at = ist('2026-12-03T09:00:00');
    expect(computeVowStatus(await loadVowState(at), await loadVowProgress(), at)).toMatchObject({ vow: 'seed', count: 2 });
  });

  it('an offline day reaches the server exactly once', async () => {
    account.failures = 1;
    await recordVowPart('alignment', ist('2026-12-01T09:00:00'));
    await expect(syncVow('user-a-1111')).resolves.toBe(false);
    await expect(syncVow('user-a-1111')).resolves.toBe(true);
    await syncVow('user-a-1111');

    expect(account.rows).toEqual([{ day: '2026-12-01', part: 'alignment' }]);
    expect(account.recordCalls.filter((call) => call.length > 0)).toHaveLength(1);
    expect((await loadVowProgress()).unsent).toEqual({});
  });

  it('phone {alignment, reflection} + server {timing} for 1 December merge to a Growth practice day', async () => {
    await saveVowState(state('growth', '2026-12-01', { changedAt: '2026-12-01T00:00:00.000Z' }));
    await recordVowPart('alignment', ist('2026-12-01T08:00:00'));
    await recordVowPart('reflection', ist('2026-12-01T09:00:00'));
    account.rows = [{ day: '2026-12-01', part: 'timing' }];

    await syncVow('user-a-1111');

    const at = ist('2026-12-01T22:00:00');
    expect(computeVowStatus(await loadVowState(at), await loadVowProgress(), at).isPracticeDayToday).toBe(true);
    expect(account.rows).toHaveLength(3);
  });

  it("a vow chosen on another phone later wins; this phone's newer choice goes up", async () => {
    await saveVowState(state('growth', '2026-12-01', { changedAt: '2026-12-01T10:00:00.000Z' }));
    account.vow = { vow: 'mastery', started_on: '2026-12-02', ever_kept: false, kept_at: null, changed_at: '2026-12-02T10:00:00.000Z' };
    await syncVow('user-a-1111');
    await expect(loadVowState()).resolves.toMatchObject({ vow: 'mastery', startedOn: '2026-12-02' });

    await chooseVow('seed', ist('2026-12-03T09:00:00'));
    await syncVow('user-a-1111');
    expect(account.vow).toMatchObject({ vow: 'seed', started_on: '2026-12-04' });
  });

  it('sign-out keeps unsent parts for that account only and clears the phone', async () => {
    account.failures = 10;
    await recordVowPart('alignment', ist('2026-12-01T09:00:00'));
    await syncVow('user-a-1111');
    await prepareVowForSignOut('user-a-1111');
    expect((await loadVowProgress()).days).toEqual({});

    account.failures = 0;
    const other = new FakeAccount();
    configureVowSync({ client: () => other.client() });
    await syncVow('user-b-2222');
    expect(other.rows).toEqual([]);

    configureVowSync({ client: () => account.client() });
    await syncVow('user-a-1111');
    expect(account.rows).toEqual([{ day: '2026-12-01', part: 'alignment' }]);
  });
});
