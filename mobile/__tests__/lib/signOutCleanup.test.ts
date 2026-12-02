import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { clearDeviceStateAfterSignOut } from '@/lib/signOutCleanup';
import { getOnboardingState } from '@/lib/onboardingStatus';
import { getOnboardingNavigation } from '@/lib/onboardingRouting';
import { getOnboardingNewData, setOnboardingNewData } from '@/lib/onboardingNewStore';

jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 'default' },
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
  setNotificationHandler: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn().mockResolvedValue(undefined),
}));

describe('sign-out clears the phone and restarts onboarding', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await AsyncStorage.multiSet([
      ['@mihira/onboarding-completed:v3', 'true'],
      ['@mihira/onboarding-step:v1', 'completed'],
      ['@mihira/daily-reminder:v1', '{"enabled":true,"minutes":450}'],
      ['aksha_profile_snapshot', '{}'],
      ['@mihira/ask-messages', '[]'],
      ['gurukul_progress_v1', '{"version":1,"completed":{"a":{"at":"2026-11-30T10:00:00Z","day":"2026-11-30"}},"current":null}'],
      ['gurukul_reflections_v1', '{"a":"private"}'],
      ['gurukul_gita_chapter_v1:2', '{}'],
    ]);
    await setOnboardingNewData({ name: 'Asha' });
  });

  it('clears completion, onboarding answers, the reminder and the cached profile', async () => {
    await clearDeviceStateAfterSignOut();

    await expect(AsyncStorage.getItem('@mihira/onboarding-completed:v3')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('@mihira/onboarding-step:v1')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('@mihira/onboarding-new-data:v1')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('@mihira/daily-reminder:v1')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('aksha_profile_snapshot')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('gurukul_progress_v1')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('gurukul_reflections_v1')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('gurukul_gita_chapter_v1:2')).resolves.toBeNull();
    expect(getOnboardingNewData().name).toBe('');
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('daily-day-preview');
  });

  it('the next launch, signed out, goes to the start of onboarding', async () => {
    await clearDeviceStateAfterSignOut();

    const state = await getOnboardingState();
    expect(state.completed).toBe(false);
    expect(getOnboardingNavigation(state, '/')).toEqual({ type: 'replace', href: '/onboarding-new' });
  });
});
