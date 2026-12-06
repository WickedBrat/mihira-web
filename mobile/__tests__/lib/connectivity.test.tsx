import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import { ConnectivityProvider, checkInternetReachable, useIsOffline } from '@/lib/connectivity';
import { OFFLINE_BANNER_TEXT, OfflineBanner } from '@/components/ui/OfflineBanner';
import { ThemeProvider } from '@/lib/theme-context';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-router', () => ({ usePathname: () => '/' }));
jest.mock('nativewind', () => ({
  ...jest.requireActual('nativewind'),
  useColorScheme: () => ({ setColorScheme: jest.fn() }),
}));

const originalUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;

describe('checkInternetReachable', () => {
  beforeAll(() => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://project.supabase.co/';
  });
  afterAll(() => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = originalUrl;
  });

  it('any HTTP answer, even 401, means online', async () => {
    const fetchImpl = jest.fn().mockResolvedValue({ status: 401 });
    await expect(checkInternetReachable(fetchImpl)).resolves.toBe(true);
    expect(fetchImpl).toHaveBeenCalledWith('https://project.supabase.co/auth/v1/health', expect.any(Object));
  });

  it('a network error means offline', async () => {
    const fetchImpl = jest.fn().mockRejectedValue(new TypeError('Network request failed'));
    await expect(checkInternetReachable(fetchImpl)).resolves.toBe(false);
  });

  it('no answer within the timeout means offline', async () => {
    const fetchImpl = jest.fn(
      (_url: string, init?: RequestInit) =>
        new Promise((_, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))))
    ) as unknown as typeof fetch;
    await expect(checkInternetReachable(fetchImpl, 20)).resolves.toBe(false);
  });
});

describe('OfflineBanner', () => {
  function renderBanner(check: jest.Mock) {
    return render(
      <ThemeProvider>
        <ConnectivityProvider check={check}>
          <OfflineBanner />
        </ConnectivityProvider>
      </ThemeProvider>,
    );
  }

  it('shows nothing while online', async () => {
    const check = jest.fn().mockResolvedValue(true);
    const screen = renderBanner(check);
    await waitFor(() => expect(check).toHaveBeenCalled());
    expect(screen.queryByText(OFFLINE_BANNER_TEXT)).toBeNull();
  });

  it('shows a slim banner (not a blocking screen) while offline, and goes away once a tap finds the connection', async () => {
    const check = jest.fn().mockResolvedValue(false);
    const screen = renderBanner(check);

    expect(await screen.findByText(OFFLINE_BANNER_TEXT)).toBeTruthy();

    check.mockResolvedValue(true);
    await act(async () => {
      fireEvent.press(screen.getByTestId('offline-banner'));
    });

    await waitFor(() => expect(screen.queryByText(OFFLINE_BANNER_TEXT)).toBeNull());
  });
});

describe('useIsOffline', () => {
  function Probe() {
    return <Text>{useIsOffline() ? 'offline' : 'online'}</Text>;
  }

  it('is false outside the provider, so nothing is blocked on a check that never ran', () => {
    const screen = render(<Probe />);
    expect(screen.getByText('online')).toBeTruthy();
  });

  it('is true once the provider finds the internet unreachable', async () => {
    const screen = render(
      <ConnectivityProvider check={jest.fn().mockResolvedValue(false)}>
        <Probe />
      </ConnectivityProvider>,
    );
    expect(await screen.findByText('offline')).toBeTruthy();
  });
});
