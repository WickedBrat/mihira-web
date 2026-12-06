import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ConnectivityProvider } from '@/lib/connectivity';
import { getSupabaseClient } from '@/lib/supabase';

jest.mock('expo-auth-session', () => ({ makeRedirectUri: () => 'mihira://oauth-native-callback' }));
jest.mock('expo-web-browser', () => ({ maybeCompleteAuthSession: jest.fn(), openAuthSessionAsync: jest.fn() }));
jest.mock('@/components/ui/ToastProvider', () => ({ useToast: () => ({ showToast: jest.fn() }) }));
jest.mock('@/lib/analytics', () => ({ analytics: { userSignedIn: jest.fn() } }));
jest.mock('@/lib/auth', () => ({ createSupabaseSessionFromUrl: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));

import { useSignIn } from '@/features/auth/useSignIn';

describe('useSignIn offline', () => {
  it('reports offline and does not start sign-in', async () => {
    const check = jest.fn().mockResolvedValue(false);
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <ConnectivityProvider check={check}>{children}</ConnectivityProvider>
    );

    const { result } = renderHook(() => useSignIn(), { wrapper });
    await waitFor(() => expect(result.current.isOffline).toBe(true));

    let started: boolean | undefined;
    await act(async () => {
      started = await result.current.signInWithGoogle();
    });

    expect(started).toBe(false);
    expect(getSupabaseClient).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(false);
  });
});
