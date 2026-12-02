import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { getSavedAlignmentPreference } from '@/lib/onboardingNewStore';
import {
  DAILY_REMINDER_SETTING_KEY,
  loadDailyReminderSetting,
  syncDailyReminderAsync,
  updateDailyReminderSetting,
} from '@/lib/dailyReminder';
import { DAILY_DAY_PREVIEW_NOTIFICATION_ID } from '@/lib/notifications';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 'default' },
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn().mockResolvedValue(null),
  getPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  requestPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  cancelScheduledNotificationAsync: jest.fn().mockResolvedValue(undefined),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('daily-day-preview'),
}));

jest.mock('@/lib/onboardingNewStore', () => ({
  getSavedAlignmentPreference: jest.fn().mockResolvedValue(null),
}));

const schedule = Notifications.scheduleNotificationAsync as jest.Mock;
const cancel = Notifications.cancelScheduledNotificationAsync as jest.Mock;
const savedPreference = getSavedAlignmentPreference as jest.Mock;

function scheduledTimes() {
  return schedule.mock.calls.map(([request]) => ({ hour: request.trigger.hour, minute: request.trigger.minute }));
}

describe('daily reminder setting', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    savedPreference.mockResolvedValue(null);
  });

  it('"fresh" in onboarding schedules nothing, and a later launch schedules nothing either', async () => {
    await updateDailyReminderSetting({ enabled: false, minutes: 374 });
    expect(schedule).not.toHaveBeenCalled();
    expect(cancel).toHaveBeenCalledWith(DAILY_DAY_PREVIEW_NOTIFICATION_ID);

    await syncDailyReminderAsync('user-a-1111');
    expect(schedule).not.toHaveBeenCalled();
    expect(savedPreference).not.toHaveBeenCalled();
  });

  it('7:30 set in Profile schedules hour 7 minute 30', async () => {
    await updateDailyReminderSetting({ enabled: true, minutes: 7 * 60 + 30 });

    expect(scheduledTimes()).toEqual([{ hour: 7, minute: 30 }]);
    await expect(loadDailyReminderSetting()).resolves.toEqual({ enabled: true, minutes: 450 });
  });

  it('a launch with 7:30 saved uses 7:30, not the 9:00 default', async () => {
    await AsyncStorage.setItem(DAILY_REMINDER_SETTING_KEY, JSON.stringify({ enabled: true, minutes: 450 }));

    await syncDailyReminderAsync(null);

    expect(scheduledTimes()).toEqual([{ hour: 7, minute: 30 }]);
  });

  it('turning it off cancels, and back on schedules at once at the saved time', async () => {
    await updateDailyReminderSetting({ enabled: true, minutes: 450 });
    await updateDailyReminderSetting({ enabled: false, minutes: 450 });
    expect(cancel).toHaveBeenLastCalledWith(DAILY_DAY_PREVIEW_NOTIFICATION_ID);

    schedule.mockClear();
    await updateDailyReminderSetting({ enabled: true, minutes: 450 });
    expect(scheduledTimes()).toEqual([{ hour: 7, minute: 30 }]);
  });

  it('only people who never picked a time keep the 9:00 default', async () => {
    await syncDailyReminderAsync(null);

    expect(scheduledTimes()).toEqual([{ hour: 9, minute: 0 }]);
    // The default is not saved, so a later server answer can still replace it.
    await expect(loadDailyReminderSetting()).resolves.toBeNull();
  });

  it('a signed-in user with no phone setting who chose "fresh" during onboarding gets no reminder', async () => {
    savedPreference.mockResolvedValue({ alignMode: 'fresh', alignMinutes: 374 });

    await syncDailyReminderAsync('user-a-1111');

    expect(savedPreference).toHaveBeenCalledWith('user-a-1111');
    expect(schedule).not.toHaveBeenCalled();
    await expect(loadDailyReminderSetting()).resolves.toEqual({ enabled: false, minutes: 374 });
  });

  it('a signed-in user with no phone setting who chose a window gets it at that time', async () => {
    savedPreference.mockResolvedValue({ alignMode: 'suggested', alignMinutes: 6 * 60 + 15 });

    await syncDailyReminderAsync('user-a-1111');

    expect(scheduledTimes()).toEqual([{ hour: 6, minute: 15 }]);
  });

  it('launching twice keeps a single reminder (same identifier, cancelled before rescheduling)', async () => {
    await AsyncStorage.setItem(DAILY_REMINDER_SETTING_KEY, JSON.stringify({ enabled: true, minutes: 450 }));

    await syncDailyReminderAsync(null);
    await syncDailyReminderAsync(null);

    expect(schedule).toHaveBeenCalledTimes(2);
    for (const [request] of schedule.mock.calls) {
      expect(request.identifier).toBe(DAILY_DAY_PREVIEW_NOTIFICATION_ID);
    }
    expect(cancel).toHaveBeenCalledTimes(2);
  });

  it('ignores a corrupt saved setting', async () => {
    await AsyncStorage.setItem(DAILY_REMINDER_SETTING_KEY, JSON.stringify({ enabled: 'yes', minutes: 9999 }));

    await expect(loadDailyReminderSetting()).resolves.toBeNull();
  });
});
