import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import {
  SACRED_DAY_REMINDERS_KEY,
  planSacredDayReminders,
  setSacredDayRemindersEnabled,
  syncSacredDayRemindersAsync,
  type SacredDayRow,
} from '@/lib/sacredDayReminders';
import { getNotificationResponseRoute } from '@/lib/notifications';

jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));

const mockPending = new Map<string, Notifications.NotificationRequestInput>();
jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 'default' },
  SchedulableTriggerInputTypes: { DATE: 'date', DAILY: 'daily' },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn().mockResolvedValue(null),
  getPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  requestPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  getAllScheduledNotificationsAsync: jest.fn(async () =>
    [...mockPending.keys()].map((identifier) => ({ identifier }))
  ),
  cancelScheduledNotificationAsync: jest.fn(async (id: string) => {
    mockPending.delete(id);
  }),
  scheduleNotificationAsync: jest.fn(async (request: Notifications.NotificationRequestInput) => {
    mockPending.set(request.identifier as string, request);
    return request.identifier;
  }),
}));

// "Today" = 1 December 2026, local time; compare local hour and minute.
const morning = new Date(2026, 11, 1, 9, 0);

function row(id: string, date: string, title = id): SacredDayRow {
  return { id, title, date, short_description: null };
}

function isoDay(offset: number): string {
  const d = new Date(2026, 11, 1 + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

describe('planSacredDayReminders', () => {
  it('a row dated 20 December gets one reminder on 19 December at 19:00 that opens /sacred-day/test-ekadashi', () => {
    const [plan] = planSacredDayReminders([row('test-ekadashi', '2026-12-20', 'Ekadashi')], morning);

    expect(plan.fireAt.getFullYear()).toBe(2026);
    expect(plan.fireAt.getMonth()).toBe(11);
    expect(plan.fireAt.getDate()).toBe(19);
    expect(plan.fireAt.getHours()).toBe(19);
    expect(plan.fireAt.getMinutes()).toBe(0);
    expect(plan.route).toBe('/sacred-day/test-ekadashi');
    expect(plan.identifier).toBe('sacred-day-test-ekadashi');
  });

  it('rows dated 3 February 2027 (beyond 60 days) and 30 November 2026 (past) get none', () => {
    expect(planSacredDayReminders([row('far', '2027-02-03'), row('past', '2026-11-30')], morning)).toEqual([]);
  });

  it('30 rows within 60 days: exactly the 20 nearest', () => {
    const rows = Array.from({ length: 30 }, (_, i) => row(`r${i + 1}`, isoDay(i + 2)));
    const plan = planSacredDayReminders(rows.reverse(), morning);

    expect(plan).toHaveLength(20);
    expect(plan.map((p) => p.rowId)).toEqual(Array.from({ length: 20 }, (_, i) => `r${i + 1}`));
  });

  it('at 8:00 PM on 1 December, rows dated 1 and 2 December get none (their time has passed)', () => {
    const evening = new Date(2026, 11, 1, 20, 0);
    expect(planSacredDayReminders([row('today', '2026-12-01'), row('tomorrow', '2026-12-02')], evening)).toEqual([]);
  });

  it('at 9:00 AM on 1 December, the row dated 2 December fires that evening', () => {
    const [plan] = planSacredDayReminders([row('tomorrow', '2026-12-02')], morning);
    expect(plan.fireAt).toEqual(new Date(2026, 11, 1, 19, 0));
  });
});

describe('syncSacredDayRemindersAsync', () => {
  const fetchRows = async () => [row('test-ekadashi', '2026-12-20', 'Ekadashi'), row('diwali', '2026-12-10', 'Diwali')];

  beforeEach(async () => {
    mockPending.clear();
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  it('launching twice leaves one reminder per row', async () => {
    await syncSacredDayRemindersAsync({ now: morning, fetchRows });
    await syncSacredDayRemindersAsync({ now: morning, fetchRows });

    expect([...mockPending.keys()].sort()).toEqual(['sacred-day-diwali', 'sacred-day-test-ekadashi']);
  });

  it('a tapped reminder routes to /sacred-day/<id>', async () => {
    await syncSacredDayRemindersAsync({ now: morning, fetchRows });
    const request = mockPending.get('sacred-day-test-ekadashi')!;
    const response = { notification: { request: { content: request.content } } } as never;

    expect(getNotificationResponseRoute(response)).toBe('/sacred-day/test-ekadashi');
    expect(request.content.title).toBe('Tomorrow: Ekadashi');
  });

  it('is on by default; off cancels; back on schedules at once', async () => {
    await syncSacredDayRemindersAsync({ now: morning, fetchRows });
    expect(mockPending.size).toBe(2);

    await setSacredDayRemindersEnabled(false);
    expect(mockPending.size).toBe(0);
    await expect(AsyncStorage.getItem(SACRED_DAY_REMINDERS_KEY)).resolves.toBe('{"enabled":false}');

    await syncSacredDayRemindersAsync({ now: morning, fetchRows });
    expect(mockPending.size).toBe(0);

    await AsyncStorage.setItem(SACRED_DAY_REMINDERS_KEY, '{"enabled":true}');
    await syncSacredDayRemindersAsync({ now: morning, fetchRows });
    expect(mockPending.size).toBe(2);
  });

  it('removes a reminder whose row is no longer upcoming, and never touches the daily reminder', async () => {
    mockPending.set('daily-day-preview', { identifier: 'daily-day-preview', content: {}, trigger: null });
    mockPending.set('sacred-day-old', { identifier: 'sacred-day-old', content: {}, trigger: null });

    await syncSacredDayRemindersAsync({ now: morning, fetchRows });

    expect(mockPending.has('sacred-day-old')).toBe(false);
    expect(mockPending.has('daily-day-preview')).toBe(true);
  });

  it('without permission nothing is scheduled and nothing throws', async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: false });

    await expect(syncSacredDayRemindersAsync({ now: morning, fetchRows })).resolves.toEqual({
      status: 'skipped',
      reason: 'permission-denied',
    });
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(mockPending.size).toBe(0);
  });
});

describe('on web', () => {
  it('schedules nothing and does not throw', async () => {
    jest.resetModules();
    jest.doMock('react-native', () => ({ Platform: { OS: 'web' } }));
    const web = require('@/lib/sacredDayReminders') as typeof import('@/lib/sacredDayReminders');
    await expect(web.syncSacredDayRemindersAsync()).resolves.toEqual({ status: 'skipped', reason: 'web' });
    jest.dontMock('react-native');
  });
});
