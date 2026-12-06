import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SACRED_DAYS_CACHE_KEY,
  fetchEngineSacredDayById,
  fetchEngineSacredDays,
  getRememberedSacredDay,
  getRememberedSacredDaysOn,
  isEngineSacredDayId,
  type EngineSacredDay,
} from '@/lib/sacredDaysClient';
import { apiFetch } from '@/lib/apiFetch';
import { mergeCalendarEvents, type CalendarEvent } from '@/features/daily/useCalendarEvents';
import { fetchUpcomingSacredDays } from '@/lib/sacredDayReminders';
import { getSupabaseClient } from '@/lib/supabase';

jest.mock('@/lib/apiFetch', () => ({ apiFetch: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));
jest.mock('expo-notifications', () => ({}));

const mockApiFetch = apiFetch as jest.MockedFunction<typeof apiFetch>;

function day(id: string, date: string, title: string, significance: string | null = 'Why'): EngineSacredDay {
  return { id, title, date, tag: 'Ekadashi', short_description: `${title} short`, significance, mantra: null, rituals: null, image_url: null };
}

function respond(days: EngineSacredDay[], status = 200) {
  mockApiFetch.mockResolvedValueOnce(new Response(JSON.stringify({ days }), { status }));
}

function tableReturning(rows: unknown[] | Error) {
  const chain: Record<string, jest.Mock> = {};
  for (const name of ['select', 'gt', 'lte', 'order', 'eq']) chain[name] = jest.fn(() => chain);
  chain.limit = jest.fn(async () => (rows instanceof Error ? { data: null, error: rows } : { data: rows, error: null }));
  (getSupabaseClient as jest.Mock).mockReturnValue({ from: jest.fn(() => chain) });
}

beforeEach(async () => {
  mockApiFetch.mockReset();
  await AsyncStorage.clear();
});

describe('sacred days client', () => {
  it('tells engine ids from table ids', () => {
    expect(isEngineSacredDayId('diwali-2026-11-08')).toBe(true);
    expect(isEngineSacredDayId('ekadashi-pausha-putrada-2027-01-18')).toBe(true);
    expect(isEngineSacredDayId(12)).toBe(false);
    expect(isEngineSacredDayId('12')).toBe(false);
  });

  it('asks for the range in the phone\'s time zone and remembers the days', async () => {
    respond([day('ekadashi-mokshada-2026-12-20', '2026-12-20', 'Mokshada Ekadashi')]);
    const days = await fetchEngineSacredDays('2026-12-01', 60);
    expect(days.map((d) => d.id)).toEqual(['ekadashi-mokshada-2026-12-20']);
    const url = mockApiFetch.mock.calls[0][0];
    expect(url).toMatch(/^\/api\/wisdom\/sacred-days\?/);
    const params = new URLSearchParams(url.split('?')[1]);
    expect(params.get('from')).toBe('2026-12-01');
    expect(params.get('days')).toBe('60');
    expect(params.get('timeZone')).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
    expect((await getRememberedSacredDay('ekadashi-mokshada-2026-12-20'))?.title).toBe('Mokshada Ekadashi');
  });

  it('throws on a failed response', async () => {
    respond([], 500);
    await expect(fetchEngineSacredDays('2026-12-01', 1)).rejects.toThrow('sacred-days 500');
  });

  it('opens a remembered day without a call, and fetches an unknown one by its date', async () => {
    await AsyncStorage.setItem(SACRED_DAYS_CACHE_KEY, JSON.stringify({ 'diwali-2026-11-08': day('diwali-2026-11-08', '2026-11-08', 'Diwali') }));
    expect((await fetchEngineSacredDayById('diwali-2026-11-08'))?.title).toBe('Diwali');
    expect(mockApiFetch).not.toHaveBeenCalled();

    respond([day('janmashtami-2026-09-03', '2026-09-03', 'Krishna Janmashtami')]);
    expect((await fetchEngineSacredDayById('janmashtami-2026-09-03'))?.title).toBe('Krishna Janmashtami');
    expect(new URLSearchParams(mockApiFetch.mock.calls[0][0].split('?')[1]).get('from')).toBe('2026-09-03');
  });

  it('falls back to a remembered day without text when the call fails (e.g. a reminder tapped offline)', async () => {
    await AsyncStorage.setItem(SACRED_DAYS_CACHE_KEY, JSON.stringify({ 'diwali-2026-11-08': day('diwali-2026-11-08', '2026-11-08', 'Diwali', null) }));
    mockApiFetch.mockRejectedValueOnce(new Error('offline'));
    expect((await fetchEngineSacredDayById('diwali-2026-11-08'))?.title).toBe('Diwali');
  });
});

describe('merging hand-entered rows with engine days', () => {
  const row = (id: number, date: string, title: string): CalendarEvent => ({
    id, title, date, tag: 'Festival', short_description: 'Typed in', significance: null, mantra: null, rituals: null, image_url: null,
  });

  it('keeps a typed-in row over the engine\'s day of the same name and date', () => {
    const merged = mergeCalendarEvents(
      [row(7, '2026-11-08', 'Diwali (Lakshmi Puja)')],
      [day('diwali-2026-11-08', '2026-11-08', 'Diwali (Lakshmi Puja)'), day('ekadashi-rama-2026-11-05', '2026-11-05', 'Rama Ekadashi')],
    );
    expect(merged.map((e) => e.id)).toEqual(['ekadashi-rama-2026-11-05', 7]);
  });

  it('reminders take both sources, and either alone when the other fails', async () => {
    const now = new Date(2026, 11, 1, 9, 0);
    tableReturning([{ id: 3, title: 'Gita Jayanti', date: '2026-12-20', short_description: null }]);
    respond([day('ekadashi-mokshada-2026-12-20', '2026-12-20', 'Mokshada Ekadashi')]);
    const both = await fetchUpcomingSacredDays(now);
    expect(both.map((r) => r.id)).toEqual([3, 'ekadashi-mokshada-2026-12-20']);
    expect(both[1].short_description).toBe('Mokshada Ekadashi short');
    // Engine range starts tomorrow and covers 60 days.
    const params = new URLSearchParams(mockApiFetch.mock.calls[0][0].split('?')[1]);
    expect([params.get('from'), params.get('days')]).toEqual(['2026-12-02', '60']);

    tableReturning(new Error('db down'));
    respond([day('ekadashi-mokshada-2026-12-20', '2026-12-20', 'Mokshada Ekadashi')]);
    expect((await fetchUpcomingSacredDays(now)).map((r) => r.id)).toEqual(['ekadashi-mokshada-2026-12-20']);

    tableReturning([{ id: 3, title: 'Gita Jayanti', date: '2026-12-20', short_description: null }]);
    mockApiFetch.mockRejectedValueOnce(new Error('offline'));
    expect((await fetchUpcomingSacredDays(now)).map((r) => r.id)).toEqual([3]);

    tableReturning(new Error('db down'));
    mockApiFetch.mockRejectedValueOnce(new Error('offline'));
    await expect(fetchUpcomingSacredDays(now)).rejects.toThrow('db down');
  });
});

describe('getRememberedSacredDaysOn', () => {
  it('returns the saved days on one date, for showing the Daily card offline', async () => {
    respond([day('ekadashi-2026-12-04', '2026-12-04', 'Utpanna Ekadashi'), day('pradosh-2026-12-06', '2026-12-06', 'Pradosh')]);
    await fetchEngineSacredDays('2026-12-04', 3);

    const onDate = await getRememberedSacredDaysOn('2026-12-04');
    expect(onDate.map((d) => d.id)).toEqual(['ekadashi-2026-12-04']);
    await expect(getRememberedSacredDaysOn('2026-12-05')).resolves.toEqual([]);
  });
});
