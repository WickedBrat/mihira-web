jest.mock('@core/server/auth', () => ({ getAuthenticatedSupabaseClient: jest.fn() }));

import { getAuthenticatedSupabaseClient } from '@core/server/auth';
import { handleMuhuratHistoryRequest } from '@core/server/routes/muhuratHistory';
import { createFakeSupabase } from '../../testing/fakeSupabase';

const USER = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';
const get = () =>
  handleMuhuratHistoryRequest(new Request('http://localhost/api/muhurat/history', { headers: { authorization: 'Bearer t' } }));

function row(userId: string, i: number) {
  return {
    id: `id-${userId.slice(0, 1)}-${i}`,
    user_id: userId,
    event_description: `Event ${i}`,
    start_date: '2027-01-01',
    end_date: '2027-01-07',
    result: { recommendation: 'Yes', rankedWindows: [] },
    created_at: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(),
  };
}

describe('GET muhurat history', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => (console.error as jest.Mock).mockRestore());

  it('no token: 401', async () => {
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue(null);
    const response = await handleMuhuratHistoryRequest(new Request('http://localhost/api/muhurat/history'));
    expect(response.status).toBe(401);
  });

  it('returns the newest 20, newest first, mapped to camelCase', async () => {
    const fake = createFakeSupabase();
    for (let i = 0; i < 22; i++) fake.tables.user_muhurat_results.push(row(USER, i));
    fake.tables.user_muhurat_results.push(row(OTHER, 59));
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue({ userId: USER, supabase: fake.client });

    const response = await get();
    const { items } = await response.json();

    expect(response.status).toBe(200);
    expect(items).toHaveLength(20);
    expect(items[0]).toEqual({
      id: `id-1-21`,
      eventDescription: 'Event 21',
      startDate: '2027-01-01',
      endDate: '2027-01-07',
      createdAt: row(USER, 21).created_at,
      result: { recommendation: 'Yes', rankedWindows: [] },
    });
    expect(items[19].eventDescription).toBe('Event 2');
    expect(items.some((i: { eventDescription: string }) => i.eventDescription === 'Event 59')).toBe(false);
  });

  it('database error: 503', async () => {
    const fake = createFakeSupabase({ failWith: { message: 'down' } });
    (getAuthenticatedSupabaseClient as jest.Mock).mockResolvedValue({ userId: USER, supabase: fake.client });

    const response = await get();

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toHaveProperty('error');
  });
});
