import React from 'react';
import { Text } from 'react-native';
import { render, waitFor } from '@testing-library/react-native';
import { AuthError, AuthRetryableFetchError } from '@supabase/supabase-js';
import { AuthProvider, useAuth } from '@/lib/auth';
import { getSupabaseClient, readStoredSession } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn(), readStoredSession: jest.fn() }));
jest.mock('@/lib/signOutCleanup', () => ({ clearDeviceStateAfterSignOut: jest.fn() }));
jest.mock('@/lib/accountDeletion', () => ({ deleteAccountAndLocalData: jest.fn() }));
jest.mock('expo-linking', () => ({
  addEventListener: jest.fn(() => ({ remove: jest.fn() })),
  getInitialURL: jest.fn(() => Promise.resolve(null)),
}));

const storedSession = {
  access_token: 'expired-access',
  refresh_token: 'refresh',
  expires_at: 1,
  user: { id: 'user-1', email: 'a@example.com', user_metadata: {} },
};

let authListener: ((event: string, session: unknown) => void) | null = null;

function mockClient(getSessionResult: { data: { session: unknown }; error: unknown }) {
  (getSupabaseClient as jest.Mock).mockReturnValue({
    auth: {
      getSession: jest.fn().mockResolvedValue(getSessionResult),
      getUser: jest.fn().mockResolvedValue({ data: { user: null }, error: new AuthRetryableFetchError('offline', 0) }),
      onAuthStateChange: jest.fn((listener) => {
        authListener = listener;
        return { data: { subscription: { unsubscribe: jest.fn() } } };
      }),
    },
  });
}

function Probe() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  return <Text>{isLoaded ? (isSignedIn ? `signed in ${userId}` : 'signed out') : 'loading'}</Text>;
}

describe('AuthProvider offline', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    authListener = null;
  });

  it('keeps the saved session when an expired token cannot be refreshed for lack of network', async () => {
    mockClient({ data: { session: null }, error: new AuthRetryableFetchError('Failed to fetch', 0) });
    (readStoredSession as jest.Mock).mockResolvedValue(storedSession);

    const screen = render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    expect(await screen.findByText('signed in user-1')).toBeTruthy();
  });

  it('an empty INITIAL_SESSION from the same failed refresh does not sign the user out', async () => {
    mockClient({ data: { session: null }, error: new AuthRetryableFetchError('Failed to fetch', 0) });
    (readStoredSession as jest.Mock).mockResolvedValue(storedSession);

    const screen = render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await screen.findByText('signed in user-1');

    authListener?.('INITIAL_SESSION', null);
    await waitFor(() => expect(screen.getByText('signed in user-1')).toBeTruthy());
  });

  it('a rejected refresh (not a network error) still signs out', async () => {
    mockClient({ data: { session: null }, error: new AuthError('Invalid Refresh Token', 400, 'refresh_token_not_found') });

    const screen = render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    expect(await screen.findByText('signed out')).toBeTruthy();
    expect(readStoredSession).not.toHaveBeenCalled();
  });
});
