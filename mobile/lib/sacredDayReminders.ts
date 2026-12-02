// Sacred-day reminders (F5): for each sacred day (aksha_calendar rows and the festival engine's
// days for the user's city, lib/sacredDaysClient.ts) dated within the next 60 days, a reminder
// at 7:00 PM local time the evening before. At most 20 at once, nearest first (iOS keeps at most 64
// pending notifications). Each row has a fixed identifier, so rescheduling never duplicates; a
// reminder whose time has passed is skipped. On/off in Profile, on by default. Tapping one opens
// /sacred-day/<id> (routed by getNotificationResponseRoute via data.route).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getSupabaseClient } from '@/lib/supabase';
import { getLocalCalendarDateKey } from '@/features/daily/useCalendarEvents';
import { fetchEngineSacredDays } from '@/lib/sacredDaysClient';

export const SACRED_DAY_REMINDERS_KEY = '@mihira/sacred-day-reminders:v1';
export const SACRED_DAY_ID_PREFIX = 'sacred-day-';
export const SACRED_DAY_CHANNEL_ID = 'sacred-days';
export const SACRED_DAY_WINDOW_DAYS = 60;
export const SACRED_DAY_MAX_PENDING = 20;
export const SACRED_DAY_REMINDER_HOUR = 19;

export interface SacredDayRow {
  id: number | string;
  title: string;
  date: string; // YYYY-MM-DD
  short_description?: string | null;
}

export interface PlannedSacredDayReminder {
  identifier: string;
  fireAt: Date;
  title: string;
  body: string;
  route: string;
  rowId: string;
}

function parseLocalDate(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** Which reminders should be pending right now, nearest first. Pure; local time throughout. */
export function planSacredDayReminders(rows: SacredDayRow[], now: Date = new Date()): PlannedSacredDayReminder[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const lastDay = addDays(today, SACRED_DAY_WINDOW_DAYS);

  return rows
    .map((row) => ({ row, day: parseLocalDate(row.date) }))
    .filter((item): item is { row: SacredDayRow; day: Date } => item.day !== null)
    .filter(({ day }) => day.getTime() > today.getTime() && day.getTime() <= lastDay.getTime())
    .map(({ row, day }) => {
      const fireAt = addDays(day, -1);
      fireAt.setHours(SACRED_DAY_REMINDER_HOUR, 0, 0, 0);
      const rowId = String(row.id);
      return {
        identifier: `${SACRED_DAY_ID_PREFIX}${rowId}`,
        fireAt,
        title: `Tomorrow: ${row.title}`,
        body: row.short_description?.trim() || 'Open Mihira to prepare for tomorrow.',
        route: `/sacred-day/${rowId}`,
        rowId,
      };
    })
    .filter((item) => item.fireAt.getTime() > now.getTime())
    .sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime())
    .slice(0, SACRED_DAY_MAX_PENDING);
}

export async function loadSacredDayRemindersEnabled(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(SACRED_DAY_REMINDERS_KEY);
    if (!raw) return true;
    const parsed = JSON.parse(raw) as { enabled?: unknown };
    return parsed.enabled !== false;
  } catch {
    return true;
  }
}

export async function saveSacredDayRemindersEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(SACRED_DAY_REMINDERS_KEY, JSON.stringify({ enabled }));
}

/**
 * Upcoming sacred days after today, up to 60 days out: hand-entered aksha_calendar rows plus the
 * festival engine's days for the user's city (a row wins over an engine day with the same title on
 * the same date). Either source failing leaves the other's days; both failing throws.
 */
export async function fetchUpcomingSacredDays(now: Date = new Date()): Promise<SacredDayRow[]> {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [table, engine] = await Promise.allSettled([
    (async () => {
      const { data, error } = await getSupabaseClient()
        .from('aksha_calendar')
        .select('id, title, date, short_description')
        .gt('date', getLocalCalendarDateKey(today))
        .lte('date', getLocalCalendarDateKey(addDays(today, SACRED_DAY_WINDOW_DAYS)))
        .order('date', { ascending: true })
        .limit(60);
      if (error) throw error;
      return (data ?? []) as SacredDayRow[];
    })(),
    fetchEngineSacredDays(getLocalCalendarDateKey(addDays(today, 1)), SACRED_DAY_WINDOW_DAYS),
  ]);
  if (table.status === 'rejected' && engine.status === 'rejected') throw table.reason;
  const rows = table.status === 'fulfilled' ? table.value : [];
  const norm = (title: string) => title.toLowerCase().replace(/[^a-z]/g, '');
  const engineRows = (engine.status === 'fulfilled' ? engine.value : [])
    .filter((day) => !rows.some((row) => row.date === day.date && norm(row.title) === norm(day.title)))
    .map((day): SacredDayRow => ({ id: day.id, title: day.title, date: day.date, short_description: day.short_description }));
  return [...rows, ...engineRows].sort((a, b) => a.date.localeCompare(b.date));
}

async function cancelSacredDayReminders(keep: Set<string> = new Set()): Promise<void> {
  const pending = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
  await Promise.all(
    pending
      .map((request) => request.identifier)
      .filter((id) => id.startsWith(SACRED_DAY_ID_PREFIX) && !keep.has(id))
      .map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {}))
  );
}

export type SacredDaySyncResult =
  | { status: 'scheduled'; count: number }
  | { status: 'cancelled' }
  | { status: 'skipped'; reason: 'web' | 'permission-denied' };

/**
 * Brings pending sacred-day reminders in line with the calendar and the Profile switch. Runs at
 * every launch and whenever the switch changes. Never asks for notification permission (that
 * happens in onboarding); without it nothing is scheduled.
 */
export async function syncSacredDayRemindersAsync(
  options: { now?: Date; fetchRows?: (now: Date) => Promise<SacredDayRow[]> } = {}
): Promise<SacredDaySyncResult> {
  if (Platform.OS === 'web') return { status: 'skipped', reason: 'web' };

  if (!(await loadSacredDayRemindersEnabled())) {
    await cancelSacredDayReminders();
    return { status: 'cancelled' };
  }

  const permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) return { status: 'skipped', reason: 'permission-denied' };

  const now = options.now ?? new Date();
  const rows = await (options.fetchRows ?? fetchUpcomingSacredDays)(now);
  const plan = planSacredDayReminders(rows, now);

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(SACRED_DAY_CHANNEL_ID, {
      name: 'Sacred days',
      description: 'Reminders the evening before fasts, festivals and pujas.',
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: '#D6A84A',
    });
  }

  await cancelSacredDayReminders(new Set(plan.map((item) => item.identifier)));

  for (const item of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: item.identifier,
      content: {
        title: item.title,
        body: item.body,
        data: { route: item.route, notificationType: 'sacred-day', sacredDayId: item.rowId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: item.fireAt,
        channelId: SACRED_DAY_CHANNEL_ID,
      },
    });
  }

  return { status: 'scheduled', count: plan.length };
}

/** Profile switch: save, then cancel or schedule at once. */
export async function setSacredDayRemindersEnabled(enabled: boolean): Promise<SacredDaySyncResult> {
  await saveSacredDayRemindersEnabled(enabled);
  return syncSacredDayRemindersAsync();
}
