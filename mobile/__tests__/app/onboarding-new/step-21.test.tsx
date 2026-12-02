import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { render } from '@testing-library/react-native';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn() } }));
jest.mock('expo-haptics', () => ({ impactAsync: jest.fn(), ImpactFeedbackStyle: { Light: 'light' } }));
jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));
jest.mock('@/features/onboarding-new/Screen', () => ({
  OnboardingNewScreen: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/features/onboarding-new/PrimaryButton', () => {
  const { Text } = require('react-native');
  return {
    PrimaryButton: ({ label }: { label: string }) => <Text>{label}</Text>,
    ScreenLabel: ({ children }: { children: React.ReactNode }) => <Text>{children}</Text>,
  };
});

import Step21 from '@/app/onboarding-new/step-21';
import { hydrateOnboardingNewData, setOnboardingNewData } from '@/lib/onboardingNewStore';

type Store = typeof import('@/lib/onboardingNewStore');

// A separate copy of the store stands in for the previous app session: it saves answers on the
// phone, and the screen's own (never used) store then has to load them back.
function previousSessionStore(): Store {
  let store: Store | undefined;
  jest.isolateModules(() => {
    store = require('@/lib/onboardingNewStore');
  });
  return store!;
}

describe('onboarding step 21', () => {
  beforeAll(async () => {
    await AsyncStorage.clear();
  });

  it('shows the real name after a restart, and the Growth vow as 10 days', async () => {
    await previousSessionStore().setOnboardingNewData({ name: 'Asha', vow: 'growth' });

    await hydrateOnboardingNewData();
    const screen = render(<Step21 />);

    expect(screen.getByText('Asha')).toBeTruthy();
    expect(screen.queryByText('friend')).toBeNull();
    expect(screen.getByText('The Growth · 10 days')).toBeTruthy();
    expect(screen.queryByText(/21 days/)).toBeNull();
  });

  it('shows the Seed vow as 3 days and Mastery as 20 days', async () => {
    await setOnboardingNewData({ vow: 'seed' });
    const seed = render(<Step21 />);
    expect(seed.getByText('The Seed · 3 days')).toBeTruthy();
    seed.unmount();

    await setOnboardingNewData({ vow: 'mastery' });
    const mastery = render(<Step21 />);
    expect(mastery.getByText('The Mastery · 20 days')).toBeTruthy();
  });
});
