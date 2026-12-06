import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiFetch } from '@/lib/apiFetch';
import {
  fetchDayTimings, fetchSacredCalendar, getRememberedCalendar, getRememberedDayTimings,
} from '@/features/muhurat/calendar/timingClient';
import { CALENDAR_2026, DAY_2026_12_06 } from '@/features/muhurat/calendar/__fixtures__/sacredTiming';

jest.mock('@/lib/apiFetch', () => ({ apiFetch: jest.fn() }));
const mockApiFetch = apiFetch as jest.MockedFunction<typeof apiFetch>;

beforeEach(async () => {
  mockApiFetch.mockReset();
  await AsyncStorage.clear();
});

describe('timingClient', () => {
  it('asks the calendar route for a year with the phone\'s time zone and keeps the answer', async () => {
    mockApiFetch.mockResolvedValueOnce(new Response(JSON.stringify(CALENDAR_2026)));
    const cal = await fetchSacredCalendar(2026);
    expect(cal.festivals[0].sacredDayId).toBe('diwali-2026-11-08');
    const url = mockApiFetch.mock.calls[0][0];
    expect(url).toMatch(/^\/api\/wisdom\/calendar\?year=2026&timeZone=/);
    expect(await getRememberedCalendar(2026)).toEqual(CALENDAR_2026);
  });

  it('asks the timing route for a date and keeps the answer', async () => {
    mockApiFetch.mockResolvedValueOnce(new Response(JSON.stringify(DAY_2026_12_06)));
    const day = await fetchDayTimings('2026-12-06');
    expect(day.periods).toHaveLength(DAY_2026_12_06.periods.length);
    expect(mockApiFetch.mock.calls[0][0]).toMatch(/^\/api\/wisdom\/timing\?date=2026-12-06&timeZone=/);
    expect(await getRememberedDayTimings('2026-12-06')).toEqual(DAY_2026_12_06);
  });

  it('throws on an error status or an unexpected body, keeping nothing', async () => {
    mockApiFetch.mockResolvedValueOnce(new Response('{}', { status: 500 }));
    await expect(fetchSacredCalendar(2026)).rejects.toThrow('calendar 500');
    mockApiFetch.mockResolvedValueOnce(new Response(JSON.stringify({ date: 'x' })));
    await expect(fetchDayTimings('2026-12-06')).rejects.toThrow('unexpected');
    expect(await getRememberedCalendar(2026)).toBeNull();
    expect(await getRememberedDayTimings('2026-12-06')).toBeNull();
  });
});
