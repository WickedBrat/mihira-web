// Daily alignment reminder setting, stored on the phone.
//
// - Onboarding step 20 saves it: "suggested" turns the reminder on at the chosen time, "fresh" turns
//   it off.
// - Profile can switch it on or off and change the time.
// - Every launch reschedules it from the saved setting (syncDailyReminderAsync).
// Users with no saved setting (onboarded before this existed) get one derived from the server's
// onboarding answers when signed in; only people who never picked a time keep the 9:00 default.

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  cancelDailyDayPreviewNotificationAsync,
  scheduleDailyDayPreviewNotificationAsync,
} from '@/lib/notifications';
import { getSavedAlignmentPreference } from '@/lib/onboardingNewStore';

export const DAILY_REMINDER_SETTING_KEY = '@mihira/daily-reminder:v1';
export const DEFAULT_DAILY_REMINDER_MINUTES = 9 * 60;

export type DailyReminderSetting = {
  enabled: boolean;
  /** Minutes after local midnight, 0–1439. */
  minutes: number;
};

function isValidMinutes(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < 24 * 60;
}

export async function loadDailyReminderSetting(): Promise<DailyReminderSetting | null> {
  try {
    const raw = await AsyncStorage.getItem(DAILY_REMINDER_SETTING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DailyReminderSetting> | null;
    if (!parsed || typeof parsed.enabled !== 'boolean' || !isValidMinutes(parsed.minutes)) return null;
    return { enabled: parsed.enabled, minutes: parsed.minutes };
  } catch {
    return null;
  }
}

export async function saveDailyReminderSetting(setting: DailyReminderSetting): Promise<void> {
  await AsyncStorage.setItem(DAILY_REMINDER_SETTING_KEY, JSON.stringify(setting));
}

/** Schedules the reminder at the setting's time, or cancels it when the setting is off. */
export async function applyDailyReminderSettingAsync(setting: DailyReminderSetting): Promise<void> {
  if (!setting.enabled) {
    await cancelDailyDayPreviewNotificationAsync();
    return;
  }
  await scheduleDailyDayPreviewNotificationAsync(Math.floor(setting.minutes / 60), setting.minutes % 60);
}

/** Forgets the saved setting and cancels the reminder (sign-out: the next account sets its own). */
export async function clearDailyReminderSetting(): Promise<void> {
  await AsyncStorage.removeItem(DAILY_REMINDER_SETTING_KEY);
  await cancelDailyDayPreviewNotificationAsync();
}

/** Saves the setting and applies it at once (Profile switch / time picker, onboarding step 20). */
export async function updateDailyReminderSetting(setting: DailyReminderSetting): Promise<void> {
  await saveDailyReminderSetting(setting);
  await applyDailyReminderSettingAsync(setting);
}

/**
 * The setting to use at launch: the phone's saved setting; else, for a signed-in user, the
 * alignment choice from their onboarding answers on the server (which is then saved to the phone);
 * else the 9:00 default (not saved, so a later server read can still replace it).
 */
export async function resolveDailyReminderSetting(userId: string | null): Promise<DailyReminderSetting> {
  const saved = await loadDailyReminderSetting();
  if (saved) return saved;

  const preference = userId ? await getSavedAlignmentPreference(userId).catch(() => null) : null;
  if (preference && isValidMinutes(preference.alignMinutes)) {
    const fromServer = { enabled: preference.alignMode === 'suggested', minutes: preference.alignMinutes };
    await saveDailyReminderSetting(fromServer).catch(() => {});
    return fromServer;
  }

  return { enabled: true, minutes: DEFAULT_DAILY_REMINDER_MINUTES };
}

/** Launch-time reschedule. */
export async function syncDailyReminderAsync(userId: string | null): Promise<DailyReminderSetting> {
  const setting = await resolveDailyReminderSetting(userId);
  await applyDailyReminderSettingAsync(setting);
  return setting;
}
