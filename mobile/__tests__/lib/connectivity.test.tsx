import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { checkInternetReachable } from '@/lib/connectivity';
import { OfflineGate } from '@/components/ui/OfflineScreen';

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

describe('OfflineGate', () => {
  it('shows nothing while online', async () => {
    const check = jest.fn().mockResolvedValue(true);
    const screen = render(<OfflineGate check={check} />);
    await waitFor(() => expect(check).toHaveBeenCalled());
    expect(screen.queryByText('No internet connection')).toBeNull();
  });

  it('shows "No internet connection" while offline and goes away once "Try again" finds the connection', async () => {
    const check = jest.fn().mockResolvedValue(false);
    const screen = render(<OfflineGate check={check} />);

    expect(await screen.findByText('No internet connection')).toBeTruthy();

    check.mockResolvedValue(true);
    await act(async () => {
      fireEvent.press(screen.getByText('Try again'));
    });

    await waitFor(() => expect(screen.queryByText('No internet connection')).toBeNull());
  });
});
