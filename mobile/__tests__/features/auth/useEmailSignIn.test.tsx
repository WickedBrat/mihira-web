import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ConnectivityProvider } from '@/lib/connectivity';
import { getSupabaseClient } from '@/lib/supabase';
import { analytics } from '@/lib/analytics';

jest.mock('expo-auth-session', () => ({ makeRedirectUri: () => 'mihira://oauth-native-callback' }));
jest.mock('@/lib/analytics', () => ({ analytics: { userSignedIn: jest.fn() } }));
jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));

import { useEmailSignIn } from '@/features/auth/useEmailSignIn';

const online = ({ children }: { children: React.ReactNode }) => (
  <ConnectivityProvider check={jest.fn().mockResolvedValue(true)}>{children}</ConnectivityProvider>
);

describe('useEmailSignIn', () => {
  const signInWithOtp = jest.fn();
  const verifyOtp = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (getSupabaseClient as jest.Mock).mockReturnValue({ auth: { signInWithOtp, verifyOtp } });
  });

  it('rejects an invalid email without calling Supabase', async () => {
    const { result } = renderHook(() => useEmailSignIn(), { wrapper: online });
    await waitFor(() => expect(result.current.isOffline).toBe(false));
    await act(async () => {
      await result.current.sendCode('not-an-email');
    });
    expect(signInWithOtp).not.toHaveBeenCalled();
    expect(result.current.error).toMatch(/valid email/);
    expect(result.current.stage).toBe('email');
  });

  it('sends a code, then verifies it and signs in', async () => {
    signInWithOtp.mockResolvedValue({ error: null });
    verifyOtp.mockResolvedValue({ data: { session: { access_token: 'a' } }, error: null });
    const onSuccess = jest.fn();
    const { result } = renderHook(() => useEmailSignIn(onSuccess), { wrapper: online });
    await waitFor(() => expect(result.current.isOffline).toBe(false));

    await act(async () => {
      await result.current.sendCode('  Seeker@Example.com ');
    });
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: 'seeker@example.com',
      options: { shouldCreateUser: true, emailRedirectTo: 'mihira://oauth-native-callback' },
    });
    expect(result.current.stage).toBe('code');

    await act(async () => {
      await result.current.verifyCode('123 456');
    });
    expect(verifyOtp).toHaveBeenCalledWith({ email: 'seeker@example.com', token: '123456', type: 'email' });
    expect(analytics.userSignedIn).toHaveBeenCalledWith({ method: 'email' });
    expect(onSuccess).toHaveBeenCalled();
  });

  it('shows a friendly message for a wrong code', async () => {
    signInWithOtp.mockResolvedValue({ error: null });
    verifyOtp.mockResolvedValue({ data: { session: null }, error: new Error('Token has expired or is invalid') });
    const onSuccess = jest.fn();
    const { result } = renderHook(() => useEmailSignIn(onSuccess), { wrapper: online });
    await waitFor(() => expect(result.current.isOffline).toBe(false));
    await act(async () => {
      await result.current.sendCode('a@b.co');
    });
    await act(async () => {
      await result.current.verifyCode('000000');
    });
    expect(onSuccess).not.toHaveBeenCalled();
    expect(result.current.error).toMatch(/wrong or has expired/);
  });
});
