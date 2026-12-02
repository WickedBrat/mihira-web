import { useCallback, useEffect, useState } from 'react';
import {
  loadSacredDayRemindersEnabled,
  setSacredDayRemindersEnabled,
} from '@/lib/sacredDayReminders';
import {
  resolveDailyReminderSetting,
  updateDailyReminderSetting,
  type DailyReminderSetting,
} from '@/lib/dailyReminder';

/** Profile's view of the daily reminder: the current setting plus setters that save and reschedule. */
export function useDailyReminder(userId: string | null) {
  const [setting, setSetting] = useState<DailyReminderSetting | null>(null);
  const [sacredDaysEnabled, setSacredDaysEnabledState] = useState(true);

  useEffect(() => {
    let isActive = true;
    void resolveDailyReminderSetting(userId).then((next) => {
      if (isActive) setSetting(next);
    });
    void loadSacredDayRemindersEnabled().then((enabled) => {
      if (isActive) setSacredDaysEnabledState(enabled);
    });
    return () => {
      isActive = false;
    };
  }, [userId]);

  const update = useCallback(async (next: DailyReminderSetting) => {
    setSetting(next);
    try {
      await updateDailyReminderSetting(next);
    } catch (error) {
      console.error('[profile] daily reminder update failed', error);
    }
  }, []);

  const setEnabled = useCallback(
    (enabled: boolean) => (setting ? update({ ...setting, enabled }) : Promise.resolve()),
    [setting, update]
  );

  const setMinutes = useCallback(
    (minutes: number) => (setting ? update({ enabled: true, minutes }) : Promise.resolve()),
    [setting, update]
  );

  const setSacredDaysEnabled = useCallback(async (enabled: boolean) => {
    setSacredDaysEnabledState(enabled);
    try {
      await setSacredDayRemindersEnabled(enabled);
    } catch (error) {
      console.error('[profile] sacred-day reminders update failed', error);
    }
  }, []);

  return { setting, setEnabled, setMinutes, sacredDaysEnabled, setSacredDaysEnabled };
}
