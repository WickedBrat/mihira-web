import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { act, fireEvent, render, renderHook, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '@/lib/theme-context';
import { DailyReminderCard } from '@/features/profile/components/DailyReminderCard';
import { useDailyReminder } from '@/features/profile/useDailyReminder';
import { DAILY_REMINDER_SETTING_KEY } from '@/lib/dailyReminder';

jest.mock('nativewind', () => ({
  ...jest.requireActual('nativewind'),
  useColorScheme: () => ({ setColorScheme: jest.fn() }),
}));
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));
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

const schedule = Notifications.scheduleNotificationAsync as jest.Mock;
const cancel = Notifications.cancelScheduledNotificationAsync as jest.Mock;

describe('Profile daily reminder', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  it('the card shows the time and passes switch changes on', () => {
    const onChangeEnabled = jest.fn();
    const screen = render(
      <ThemeProvider>
        <DailyReminderCard
          setting={{ enabled: true, minutes: 450 }}
          onChangeEnabled={onChangeEnabled}
          onChangeMinutes={jest.fn()}
          onOpenIosTimeSheet={jest.fn()}
        />
      </ThemeProvider>
    );

    expect(screen.getByText('7:30 AM')).toBeTruthy();
    fireEvent(screen.getByTestId('daily-reminder-switch'), 'valueChange', false);
    expect(onChangeEnabled).toHaveBeenCalledWith(false);
  });

  it('the card hides the time while the reminder is off', () => {
    const screen = render(
      <ThemeProvider>
        <DailyReminderCard
          setting={{ enabled: false, minutes: 450 }}
          onChangeEnabled={jest.fn()}
          onChangeMinutes={jest.fn()}
          onOpenIosTimeSheet={jest.fn()}
        />
      </ThemeProvider>
    );

    expect(screen.getByText('Off')).toBeTruthy();
    expect(screen.queryByTestId('daily-reminder-time')).toBeNull();
  });

  it('a "fresh" user sees it off; switching on schedules at once, choosing 7:30 reschedules, off cancels', async () => {
    await AsyncStorage.setItem(DAILY_REMINDER_SETTING_KEY, JSON.stringify({ enabled: false, minutes: 374 }));
    const { result } = renderHook(() => useDailyReminder(null));
    await waitFor(() => expect(result.current.setting).toEqual({ enabled: false, minutes: 374 }));
    expect(schedule).not.toHaveBeenCalled();

    await act(() => result.current.setEnabled(true));
    expect(schedule.mock.calls.at(-1)?.[0].trigger).toMatchObject({ hour: 6, minute: 14 });

    await act(() => result.current.setMinutes(7 * 60 + 30));
    expect(schedule.mock.calls.at(-1)?.[0].trigger).toMatchObject({ hour: 7, minute: 30 });
    expect(JSON.parse((await AsyncStorage.getItem(DAILY_REMINDER_SETTING_KEY)) ?? '{}')).toEqual({
      enabled: true,
      minutes: 450,
    });

    schedule.mockClear();
    await act(() => result.current.setEnabled(false));
    expect(cancel).toHaveBeenCalled();
    expect(schedule).not.toHaveBeenCalled();
  });
});
