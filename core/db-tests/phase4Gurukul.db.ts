import type { Client } from 'pg';
import { asRole, asUser, connect, count, createAuthUser } from './helpers';
import { catalogForServer } from '../gurukul/catalog';

const USER_A = 'abababab-abab-4bab-8bab-abababababab';
const USER_B = 'cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd';
const COURSES = JSON.stringify(catalogForServer());
const LEADERSHIP = catalogForServer().find((c) => c.id === 'leadership')!.lessons;

const completion = (lessonId: string, courseId: string, overrides: Record<string, string> = {}) => ({
  lessonId,
  courseId,
  completedAt: '2026-12-01T10:00:00Z',
  reflection: 'I will speak more gently.',
  reflectionAt: '2026-12-01T10:00:00Z',
  ...overrides,
});

type Snapshot = { lessons: { lessonId: string; reflection: string; completedAt: string }[]; badges: { id: string; kind: string }[]; vowKept: boolean; deferred: string[] };

async function record(client: Client, userId: string, completions: unknown[]): Promise<Snapshot> {
  const { rows } = await asRole(client, 'service_role', null, (c) =>
    c.query<{ s: Snapshot }>(`select public.gurukul_record($1::uuid, $2::jsonb, $3::jsonb) as s`, [userId, JSON.stringify(completions), COURSES])
  );
  return rows[0].s;
}

const badgeIds = (s: Snapshot) => s.badges.map((b) => b.id).sort();

describe('Phase 4: Gurukul completions, reflections and badges', () => {
  let client: Client;

  beforeAll(async () => {
    client = await connect();
  });
  afterAll(async () => {
    await client.end();
  });
  beforeEach(async () => {
    await client.query('delete from public.user_gurukul_progress where user_id = any($1::text[])', [[USER_A, USER_B]]);
    await client.query('delete from auth.users where id = any($1::uuid[])', [[USER_A, USER_B]]);
    await createAuthUser(client, USER_A, 'Asha');
    await createAuthUser(client, USER_B, 'Bina');
  });

  it("users read only their own completions and badges", async () => {
    await record(client, USER_A, [completion('relationships-1', 'relationships')]);
    const own = await asUser(client, USER_A, (c) => c.query('select lesson_id from public.user_gurukul_lessons'));
    const ownBadges = await asUser(client, USER_A, (c) => c.query('select badge_id from public.user_gurukul_badges'));
    expect(own.rows).toEqual([{ lesson_id: 'relationships-1' }]);
    expect(ownBadges.rows).toEqual([{ badge_id: 'lesson:relationships-1' }]);
    await expect(asUser(client, USER_B, (c) => count(c, 'select 1 from public.user_gurukul_lessons'))).resolves.toBe(0);
    await expect(asUser(client, USER_B, (c) => count(c, 'select 1 from public.user_gurukul_badges'))).resolves.toBe(0);
  });

  it('users cannot write completions or grant badges directly, nor call the server function', async () => {
    await expect(asUser(client, USER_A, (c) => c.query(
      `insert into public.user_gurukul_lessons (user_id, lesson_id, course_id, completed_at, reflection, reflection_at)
       values ($1, 'food-1', 'food', now(), 'a b c', now())`, [USER_A]
    ))).rejects.toThrow(/permission denied/);
    await expect(asUser(client, USER_A, (c) => c.query(
      `insert into public.user_gurukul_badges (user_id, badge_id, kind) values ($1, 'course:food', 'course')`, [USER_A]
    ))).rejects.toThrow(/permission denied/);
    await record(client, USER_A, [completion('food-1', 'food')]);
    await expect(asUser(client, USER_A, (c) => c.query(`update public.user_gurukul_lessons set reflection = 'x y z'`))).rejects.toThrow(/permission denied/);
    await expect(asUser(client, USER_A, (c) => c.query(`delete from public.user_gurukul_badges`))).rejects.toThrow(/permission denied/);
    await expect(asUser(client, USER_A, (c) => c.query(
      `select public.gurukul_record($1::uuid, '[]'::jsonb, '[]'::jsonb)`, [USER_A]
    ))).rejects.toThrow(/permission denied/);
    await expect(asRole(client, 'anon', null, (c) => c.query(
      `select public.gurukul_record($1::uuid, '[]'::jsonb, '[]'::jsonb)`, [USER_A]
    ))).rejects.toThrow(/permission denied/);
  });

  it('the older user_gurukul_progress table is read-only: own rows readable, no writes', async () => {
    await client.query(`insert into public.user_gurukul_progress (user_id, lesson_id) values ($1, 'old-1'), ($2, 'old-1')`, [USER_A, USER_B]);
    await expect(asUser(client, USER_A, (c) => count(c, 'select 1 from public.user_gurukul_progress'))).resolves.toBe(1);
    await expect(asUser(client, USER_A, (c) => c.query(
      `insert into public.user_gurukul_progress (user_id, lesson_id) values ($1, 'old-2')`, [USER_A]
    ))).rejects.toThrow(/permission denied/);
    await expect(asUser(client, USER_A, (c) => c.query(`delete from public.user_gurukul_progress`))).rejects.toThrow(/permission denied/);
  });

  it('a completion is stored once; a newer reflection replaces an older one, an older one never does', async () => {
    await record(client, USER_A, [completion('money-1', 'money')]);
    await record(client, USER_A, [completion('money-1', 'money', { completedAt: '2026-12-05T10:00:00Z', reflection: 'Older thought, sent late.', reflectionAt: '2026-11-30T10:00:00Z' })]);
    let s = await record(client, USER_A, []);
    expect(s.lessons).toEqual([expect.objectContaining({ lessonId: 'money-1', reflection: 'I will speak more gently.' })]);
    expect(new Date(s.lessons[0].completedAt).toISOString()).toBe('2026-12-01T10:00:00.000Z');

    s = await record(client, USER_A, [completion('money-1', 'money', { reflection: 'A newer, truer answer.', reflectionAt: '2026-12-02T10:00:00Z' })]);
    expect(s.lessons[0].reflection).toBe('A newer, truer answer.');
    expect(s.badges).toHaveLength(1);
  });

  it('awards the course badge only when every lesson of the course is complete', async () => {
    let s = await record(client, USER_A, LEADERSHIP.slice(0, -1).map((id) => completion(id, 'leadership')));
    expect(badgeIds(s)).not.toContain('course:leadership');
    s = await record(client, USER_A, [completion(LEADERSHIP[LEADERSHIP.length - 1], 'leadership')]);
    expect(badgeIds(s)).toContain('course:leadership');
    expect(s.badges.filter((b) => b.kind === 'lesson')).toHaveLength(LEADERSHIP.length);
  });

  it('the vow course is deferred until the account kept a vow; then it is stored and the vow badge awarded', async () => {
    let s = await record(client, USER_A, [completion('the-steady-mind-1', 'the-steady-mind')]);
    expect(s).toMatchObject({ lessons: [], badges: [], vowKept: false, deferred: ['the-steady-mind-1'] });

    await asUser(client, USER_A, async (c) => {
      await c.query(`select public.set_vow('seed', '2026-12-01', '2026-12-01T10:00:00Z')`);
      await c.query(`select public.mark_vow_kept('2026-12-03T10:00:00Z')`);
    });
    s = await record(client, USER_A, [completion('the-steady-mind-1', 'the-steady-mind')]);
    expect(s.vowKept).toBe(true);
    expect(s.deferred).toEqual([]);
    expect(badgeIds(s)).toEqual(['lesson:the-steady-mind-1', 'vow:kept']);
  });

  it('refuses an empty or oversized reflection', async () => {
    await expect(record(client, USER_A, [completion('food-2', 'food', { reflection: '' })])).rejects.toThrow(/reflection_length/);
    await expect(record(client, USER_A, [completion('food-2', 'food', { reflection: 'x'.repeat(4001) })])).rejects.toThrow(/reflection_length/);
  });

  it('cached explanations are server only', async () => {
    await client.query(
      `insert into public.gurukul_explanations (passage_id, explanation, model) values ('gita-db-test', '{"summary":"s","explanation":"e"}', 'test')
       on conflict (passage_id) do nothing`
    );
    for (const role of ['anon', 'authenticated'] as const) {
      await expect(asRole(client, role, role === 'anon' ? null : USER_A, (c) => c.query('select * from public.gurukul_explanations'))).rejects.toThrow(/permission denied/);
    }
    await client.query(`delete from public.gurukul_explanations where passage_id = 'gita-db-test'`);
  });

  it("delete_current_user() removes A's Gurukul rows only", async () => {
    await record(client, USER_A, [completion('food-1', 'food')]);
    await record(client, USER_B, [completion('food-1', 'food')]);
    await client.query(`insert into public.user_gurukul_progress (user_id, lesson_id) values ($1, 'old-1'), ($2, 'old-1')`, [USER_A, USER_B]);

    await asUser(client, USER_A, (c) => c.query('select public.delete_current_user()'));

    for (const table of ['user_gurukul_lessons', 'user_gurukul_badges']) {
      await expect(count(client, `select 1 from public.${table} where user_id = $1`, [USER_A])).resolves.toBe(0);
      await expect(count(client, `select 1 from public.${table} where user_id = $1`, [USER_B])).resolves.toBe(1);
    }
    await expect(count(client, 'select 1 from public.user_gurukul_progress where user_id = $1', [USER_A])).resolves.toBe(0);
    await expect(count(client, 'select 1 from public.user_gurukul_progress where user_id = $1', [USER_B])).resolves.toBe(1);
  });
});
