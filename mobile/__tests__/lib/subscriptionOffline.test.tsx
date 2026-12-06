import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ConnectivityProvider } from '@/lib/connectivity';

const mockShowToast = jest.fn();
const mockPresentPaywall = jest.fn();
const mockGetCustomerInfo = jest.fn();

jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/components/ui/ToastProvider', () => ({ useToast: () => ({ showToast: mockShowToast }) }));
jest.mock('@/lib/analytics', () => ({
  analytics: new Proxy({}, { get: (target: Record<string, jest.Mock>, key: string) => (target[key] ??= jest.fn()) }),
}));
jest.mock('@/lib/usageClient', () => ({ fetchUsage: jest.fn(() => Promise.resolve(null)) }));
jest.mock('@/lib/revenuecat', () => ({
  getRevenueCatUiUnavailableMessage: jest.fn(() => 'unavailable'),
  getPaywallResult: jest.fn(),
  getRevenueCatApiKey: jest.fn(() => 'rc-key'),
  getRevenueCatEntitlementId: jest.fn(() => 'plus'),
  hasActiveEntitlement: jest.fn(() => false),
  hasRevenueCatNativeUiModules: jest.fn(() => true),
  isRevenueCatResultSuccessful: jest.fn(() => false),
  loadRevenueCatModules: jest.fn(() => ({
    purchases: { configure: jest.fn(), getCustomerInfo: mockGetCustomerInfo, setLogLevel: jest.fn() },
    ui: { presentPaywallIfNeeded: mockPresentPaywall },
  })),
}));

import { useAuth } from '@/lib/auth';
import { OFFLINE_CHECKOUT_TOAST, saveLastKnownPlan, useSubscription } from '@/lib/subscription';

function wrapperWith(online: boolean) {
  const check = jest.fn().mockResolvedValue(online);
  return ({ children }: { children: React.ReactNode }) => <ConnectivityProvider check={check}>{children}</ConnectivityProvider>;
}

describe('useSubscription offline', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await AsyncStorage.clear();
    (useAuth as jest.Mock).mockReturnValue({ isLoaded: true, isSignedIn: true, userId: 'user-1' });
    mockGetCustomerInfo.mockRejectedValue(new Error('Network request failed'));
  });

  afterEach(() => {
    (console.error as jest.Mock).mockRestore();
  });

  it('keeps a Plus user on Plus when neither RevenueCat nor the server can be reached', async () => {
    await saveLastKnownPlan('user-1', 'plus');

    const { result } = renderHook(() => useSubscription(), { wrapper: wrapperWith(false) });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    expect(result.current.isPlus).toBe(true);
  });

  it('falls back to Free with no plan saved for this user', async () => {
    await saveLastKnownPlan('someone-else', 'plus');

    const { result } = renderHook(() => useSubscription(), { wrapper: wrapperWith(false) });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    expect(result.current.isPlus).toBe(false);
  });

  it('does not open checkout offline, and says no charge was made', async () => {
    const { result } = renderHook(() => useSubscription(), { wrapper: wrapperWith(false) });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    // Let the provider's first check land.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    await act(async () => {
      await result.current.openCheckout('ask');
    });

    expect(mockPresentPaywall).not.toHaveBeenCalled();
    expect(mockShowToast).toHaveBeenCalledWith(OFFLINE_CHECKOUT_TOAST);
  });
});
