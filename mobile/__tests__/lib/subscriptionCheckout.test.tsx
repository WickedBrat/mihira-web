import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';

const mockShowToast = jest.fn();
const mockPresentPaywall = jest.fn();
const mockCheckoutClosed = jest.fn();
const mockCheckoutFailed = jest.fn();
const mockContactSupport = jest.fn();
const mockPurchaseStarted = jest.fn();
const mockPurchaseCompleted = jest.fn();
const mockPurchaseFailed = jest.fn();
const mockEnableAdServices = jest.fn(() => Promise.resolve());

jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/components/ui/ToastProvider', () => ({ useToast: () => ({ showToast: mockShowToast }) }));
jest.mock('@/lib/support', () => ({ SUPPORT_EMAIL: 'help@getmihira.com', contactSupport: (...args: unknown[]) => mockContactSupport(...args) }));
jest.mock('@/lib/analytics', () => ({
  analytics: new Proxy(
    {},
    {
      get: (target: Record<string, jest.Mock>, key: string) => {
        if (key === 'checkoutClosed') return mockCheckoutClosed;
        if (key === 'checkoutFailed') return mockCheckoutFailed;
        if (key === 'purchaseStarted') return mockPurchaseStarted;
        if (key === 'purchaseCompleted') return mockPurchaseCompleted;
        if (key === 'purchaseFailed') return mockPurchaseFailed;
        return (target[key] ??= jest.fn());
      },
    },
  ),
}));
jest.mock('@/lib/usageClient', () => ({ fetchUsage: jest.fn(() => Promise.resolve(null)) }));
jest.mock('@/lib/revenuecat', () => {
  const actual = jest.requireActual('@/lib/revenuecat');
  return {
    getRevenueCatUiUnavailableMessage: jest.fn(() => 'unavailable'),
    getPaywallResult: actual.getPaywallResult,
    isRevenueCatResultSuccessful: actual.isRevenueCatResultSuccessful,
    getRevenueCatApiKey: jest.fn(() => 'rc-key'),
    getRevenueCatEntitlementId: jest.fn(() => 'plus'),
    hasActiveEntitlement: jest.fn(() => false),
    hasRevenueCatNativeUiModules: jest.fn(() => true),
    loadRevenueCatModules: jest.fn(() => ({
      purchases: {
        configure: jest.fn(),
        getCustomerInfo: jest.fn(() => Promise.resolve({})),
        setLogLevel: jest.fn(),
        enableAdServicesAttributionTokenCollection: mockEnableAdServices,
      },
      ui: { presentPaywallIfNeeded: mockPresentPaywall },
    })),
  };
});

import { useAuth } from '@/lib/auth';
import { PAYWALL_OPEN_FAILED_TOAST, getCheckoutResultToast, useSubscription } from '@/lib/subscription';

const handlers = { retry: jest.fn(), contactSupport: jest.fn() };

describe('getCheckoutResultToast', () => {
  it.each([
    ['PURCHASED', 'success', 'Welcome to Plus'],
    ['RESTORED', 'success', 'Welcome back to Plus'],
    ['NOT_PRESENTED', 'success', 'You already have Plus'],
    ['CANCELLED', 'info', 'No worries'],
    ['ERROR', 'error', 'Your purchase didn’t go through'],
    [undefined, 'info', 'We couldn’t confirm your purchase'],
  ])('%s → %s "%s"', (result, type, title) => {
    const toast = getCheckoutResultToast(result as string | undefined, handlers);
    expect(toast.type).toBe(type);
    expect(toast.title).toBe(title);
  });

  it('every way out but success says whether money was taken', () => {
    expect(getCheckoutResultToast('CANCELLED', handlers).message).toMatch(/weren’t charged/);
    expect(getCheckoutResultToast('ERROR', handlers).message).toMatch(/haven’t been charged/);
    expect(getCheckoutResultToast('NOT_PRESENTED', handlers).message).toMatch(/Nothing new was charged/);
    expect(getCheckoutResultToast(undefined, handlers).message).toMatch(/If you were charged/);
  });

  it('an error offers Try again and Contact support', () => {
    const toast = getCheckoutResultToast('ERROR', handlers);
    expect(toast.actions?.map((a) => a.label)).toEqual(['Try again', 'Contact support']);
    toast.actions![0].onPress();
    toast.actions![1].onPress();
    expect(handlers.retry).toHaveBeenCalled();
    expect(handlers.contactSupport).toHaveBeenCalled();
  });

  it('a cancel is quiet: no buttons', () => {
    expect(getCheckoutResultToast('CANCELLED', handlers).actions).toBeUndefined();
  });
});

describe('openCheckout', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await AsyncStorage.clear();
    (useAuth as jest.Mock).mockReturnValue({ isLoaded: true, isSignedIn: true, userId: 'user-1' });
  });

  afterEach(() => {
    (console.error as jest.Mock).mockRestore();
  });

  async function renderLoaded() {
    const hook = renderHook(() => useSubscription());
    await waitFor(() => expect(hook.result.current.isLoaded).toBe(true));
    return hook;
  }

  const annualPackage = {
    identifier: '$rc_annual',
    packageType: 'ANNUAL',
    product: { identifier: 'mihira_plus_annual', price: 49.99, currencyCode: 'USD' },
  };

  // Keep first: RevenueCat is configured once per module, on the first render in this file.
  it('turns on Apple Ads attribution once RevenueCat is configured (iOS)', async () => {
    await renderLoaded();
    expect(mockEnableAdServices).toHaveBeenCalledTimes(1);
  });

  it('a completed purchase fires purchase_started and exactly one purchase_completed', async () => {
    mockPresentPaywall.mockImplementationOnce(async ({ callbacks }) => {
      callbacks.onPurchaseStarted({ packageBeingPurchased: annualPackage });
      const done = {
        customerInfo: { entitlements: { active: { plus: { isActive: true, periodType: 'TRIAL', productIdentifier: 'mihira_plus_annual' } } } },
        storeTransaction: { productIdentifier: 'mihira_plus_annual' },
      };
      callbacks.onPurchaseCompleted(done);
      callbacks.onPurchaseCompleted(done); // a repeated native callback must not double-count
      return 'PURCHASED';
    });
    const { result } = await renderLoaded();

    await act(async () => {
      await result.current.openCheckout('muhurat');
    });

    expect(mockPurchaseStarted).toHaveBeenCalledWith({ product_id: 'mihira_plus_annual', plan: 'annual', source_screen: 'muhurat' });
    expect(mockPurchaseCompleted).toHaveBeenCalledTimes(1);
    expect(mockPurchaseCompleted).toHaveBeenCalledWith({
      product_id: 'mihira_plus_annual',
      plan: 'annual',
      price: 49.99,
      currency: 'USD',
      is_trial: true,
      source_screen: 'muhurat',
    });
    expect(mockPurchaseFailed).not.toHaveBeenCalled();
  });

  it('a paid (non-trial) purchase reports is_trial false', async () => {
    mockPresentPaywall.mockImplementationOnce(async ({ callbacks }) => {
      callbacks.onPurchaseStarted({ packageBeingPurchased: annualPackage });
      callbacks.onPurchaseCompleted({
        customerInfo: { entitlements: { active: { plus: { isActive: true, periodType: 'NORMAL' } } } },
        storeTransaction: { productIdentifier: 'mihira_plus_annual' },
      });
      return 'PURCHASED';
    });
    const { result } = await renderLoaded();

    await act(async () => {
      await result.current.openCheckout('ask');
    });

    expect(mockPurchaseCompleted).toHaveBeenCalledWith(expect.objectContaining({ is_trial: false }));
  });

  it('a cancelled purchase fires purchase_failed once with user_cancelled and no purchase_completed', async () => {
    mockPresentPaywall.mockImplementationOnce(async ({ callbacks }) => {
      callbacks.onPurchaseStarted({ packageBeingPurchased: annualPackage });
      callbacks.onPurchaseError({ error: { code: '1', userCancelled: true } });
      callbacks.onPurchaseCancelled();
      return 'CANCELLED';
    });
    const { result } = await renderLoaded();

    await act(async () => {
      await result.current.openCheckout('profile');
    });

    expect(mockPurchaseFailed).toHaveBeenCalledTimes(1);
    expect(mockPurchaseFailed).toHaveBeenCalledWith({ product_id: 'mihira_plus_annual', error_code: '1', user_cancelled: true });
    expect(mockPurchaseCompleted).not.toHaveBeenCalled();
  });

  it('a store error fires purchase_failed with its code', async () => {
    mockPresentPaywall.mockImplementationOnce(async ({ callbacks }) => {
      callbacks.onPurchaseStarted({ packageBeingPurchased: annualPackage });
      callbacks.onPurchaseError({ error: { code: '2', userCancelled: false } });
      return 'ERROR';
    });
    const { result } = await renderLoaded();

    await act(async () => {
      await result.current.openCheckout('ask');
    });

    expect(mockPurchaseFailed).toHaveBeenCalledWith({ product_id: 'mihira_plus_annual', error_code: '2', user_cancelled: false });
  });

  it('an ERROR result says no payment was taken, records the result, and Try again reopens checkout', async () => {
    mockPresentPaywall.mockResolvedValueOnce('ERROR').mockResolvedValueOnce('CANCELLED');
    const { result } = await renderLoaded();

    await act(async () => {
      await result.current.openCheckout('ask');
    });

    expect(mockCheckoutClosed).toHaveBeenCalledWith({ source: 'ask', result: 'ERROR' });
    const toast = mockShowToast.mock.calls.at(-1)[0];
    expect(toast.title).toBe('Your purchase didn’t go through');

    await act(async () => {
      toast.actions[0].onPress();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    await waitFor(() => expect(mockPresentPaywall).toHaveBeenCalledTimes(2));
    expect(mockCheckoutClosed).toHaveBeenLastCalledWith({ source: 'ask', result: 'CANCELLED' });
  });

  it('Contact support opens an email to support', async () => {
    mockPresentPaywall.mockResolvedValueOnce('ERROR');
    mockContactSupport.mockResolvedValue(true);
    const { result } = await renderLoaded();

    await act(async () => {
      await result.current.openCheckout('profile');
    });
    await act(async () => {
      mockShowToast.mock.calls.at(-1)[0].actions[1].onPress();
    });

    expect(mockContactSupport).toHaveBeenCalledWith('Mihira Plus purchase problem');
  });

  it('a paywall that fails to open says nothing was charged and offers Try again', async () => {
    mockPresentPaywall.mockRejectedValueOnce(new Error('native module crashed'));
    const { result } = await renderLoaded();

    await act(async () => {
      await result.current.openCheckout('muhurat');
    });

    expect(mockCheckoutFailed).toHaveBeenCalledWith({ source: 'muhurat' });
    const toast = mockShowToast.mock.calls.at(-1)[0];
    expect(toast).toMatchObject(PAYWALL_OPEN_FAILED_TOAST);
    expect(toast.actions.map((a: { label: string }) => a.label)).toEqual(['Try again']);
  });

  it('a purchase unlocks Plus', async () => {
    mockPresentPaywall.mockResolvedValueOnce('PURCHASED');
    const { result } = await renderLoaded();

    await act(async () => {
      await result.current.openCheckout('ask');
    });

    expect(result.current.isPlus).toBe(true);
    expect(mockShowToast.mock.calls.at(-1)[0].title).toBe('Welcome to Plus');
  });
});
