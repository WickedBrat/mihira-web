import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@/lib/auth';
import { useToast, type ToastAction } from '@/components/ui/ToastProvider';
import { contactSupport, SUPPORT_EMAIL } from '@/lib/support';
import { analytics, type CheckoutSource } from '@/lib/analytics';
import { fetchUsage } from '@/lib/usageClient';
import { useIsOffline } from '@/lib/connectivity';
import { createPurchaseEventCallbacks } from '@/lib/purchaseEvents';
import {
  getRevenueCatUiUnavailableMessage,
  getPaywallResult,
  getRevenueCatApiKey,
  getRevenueCatEntitlementId,
  hasActiveEntitlement,
  hasRevenueCatNativeUiModules,
  isRevenueCatResultSuccessful,
  loadRevenueCatModules,
} from '@/lib/revenuecat';

export type Plan = 'free' | 'plus';
type SubscriptionSource = 'revenuecat' | 'supabase' | 'none';
type MirroredSubscriptionRecord = {
  subscription_plan?: string | null;
  subscription_status?: string | null;
} | null;
type RevenueCatPurchases = {
  configure: (options: { apiKey: string; appUserID?: string }) => Promise<void> | void;
  logIn?: (appUserID: string) => Promise<unknown> | unknown;
  logOut?: () => Promise<unknown> | unknown;
  getCustomerInfo: () => Promise<unknown>;
  enableAdServicesAttributionTokenCollection?: () => Promise<void> | void;
};

interface UseSubscriptionReturn {
  isPlus: boolean;
  plan: Plan;
  isLoaded: boolean;
  source: SubscriptionSource;
  /** source says which screen opened checkout, for paywall-to-purchase conversion by entry point. */
  openCheckout: (source?: CheckoutSource) => Promise<void>;
  openCustomerCenter: () => Promise<void>;
  refreshSubscription: () => Promise<void>;
}

const BILLING_UNAVAILABLE_MESSAGE = 'Subscriptions are not configured yet for this build.';
let revenueCatConfigured = false;
let revenueCatConfiguredUserId: string | null = null;
// Several screens use this hook at once; the plan is sent to PostHog once per user and plan.
let lastReportedPlanKey: string | null = null;
let revenueCatConfigurePromise: Promise<void> | null = null;
let revenueCatCustomerInfoPromise: Promise<unknown> | null = null;
let revenueCatIdentityPromise: Promise<void> | null = null;

async function ensureRevenueCatConfigured(
  purchases: RevenueCatPurchases,
  apiKey: string,
  appUserID: string | null
) {
  if (revenueCatConfigurePromise) {
    await revenueCatConfigurePromise;
  }

  if (!revenueCatConfigured) {
    revenueCatConfigurePromise = Promise.resolve(
      purchases.configure({
        apiKey,
        appUserID: appUserID ?? undefined,
      })
    )
      .then(() => {
        revenueCatConfigured = true;
        revenueCatConfiguredUserId = appUserID;
        enableAppleAdsAttribution(purchases);
      })
      .finally(() => {
        revenueCatConfigurePromise = null;
      });

    await revenueCatConfigurePromise;
    return;
  }

  if (revenueCatIdentityPromise) {
    await revenueCatIdentityPromise;
  }

  if (appUserID && revenueCatConfiguredUserId !== appUserID) {
    await revenueCatCustomerInfoPromise;
    revenueCatIdentityPromise = Promise.resolve(purchases.logIn?.(appUserID))
      .then(() => {
        revenueCatConfiguredUserId = appUserID;
      })
      .finally(() => {
        revenueCatIdentityPromise = null;
      });
    await revenueCatIdentityPromise;
    return;
  }

  if (!appUserID && revenueCatConfiguredUserId) {
    await revenueCatCustomerInfoPromise;
    revenueCatIdentityPromise = Promise.resolve(purchases.logOut?.())
      .then(() => {
        revenueCatConfiguredUserId = null;
      })
      .finally(() => {
        revenueCatIdentityPromise = null;
      });
    await revenueCatIdentityPromise;
  }
}

/**
 * iOS 14.3+: send the AdServices attribution token to RevenueCat so subscriptions can be
 * tied to Apple Ads campaigns. Needs "Apple Ads" (Apple Search Ads) enabled in the
 * RevenueCat dashboard. Must run after configure; never blocks or breaks billing.
 */
function enableAppleAdsAttribution(purchases: RevenueCatPurchases) {
  if (Platform.OS !== 'ios' || typeof purchases.enableAdServicesAttributionTokenCollection !== 'function') return;
  try {
    void Promise.resolve(purchases.enableAdServicesAttributionTokenCollection()).catch((error) => {
      console.warn('[useSubscription] Apple Ads attribution unavailable', error);
    });
  } catch (error) {
    console.warn('[useSubscription] Apple Ads attribution unavailable', error);
  }
}

async function getSharedCustomerInfo(purchases: RevenueCatPurchases) {
  if (!revenueCatCustomerInfoPromise) {
    revenueCatCustomerInfoPromise = Promise.resolve(purchases.getCustomerInfo()).finally(() => {
      revenueCatCustomerInfoPromise = null;
    });
  }

  return revenueCatCustomerInfoPromise;
}

export function getSubscriptionUserDetailsPatch(
  userId: string,
  plan: Plan,
  source: Exclude<SubscriptionSource, 'none'> = 'revenuecat',
  now = new Date().toISOString()
) {
  return {
    user_id: userId,
    subscription_plan: plan,
    subscription_status: plan === 'plus' ? 'active' : 'inactive',
    subscription_source: source,
    subscription_updated_at: now,
    updated_at: now,
  };
}

const LAST_KNOWN_PLAN_PREFIX = '@mihira/last-known-plan:v1:';

/** The plan last confirmed for this user, kept so a Plus user stays Plus while offline. */
export async function getLastKnownPlan(userId: string): Promise<Plan | null> {
  try {
    const value = await AsyncStorage.getItem(`${LAST_KNOWN_PLAN_PREFIX}${userId}`);
    return value === 'plus' || value === 'free' ? value : null;
  } catch {
    return null;
  }
}

export async function saveLastKnownPlan(userId: string, plan: Plan): Promise<void> {
  try {
    await AsyncStorage.setItem(`${LAST_KNOWN_PLAN_PREFIX}${userId}`, plan);
  } catch {
    // Only a fallback for offline; nothing to do.
  }
}

type CheckoutToast = {
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
  actions?: ToastAction[];
};

/**
 * What to tell the user after the RevenueCat paywall closes, for each PAYWALL_RESULT
 * (react-native-purchases-ui: NOT_PRESENTED, ERROR, CANCELLED, PURCHASED, RESTORED). Every way out
 * says whether they were charged and what to do next.
 */
export function getCheckoutResultToast(
  result: string | undefined,
  handlers: { retry: () => void; contactSupport: () => void },
): CheckoutToast {
  const retry = { label: 'Try again', onPress: handlers.retry };
  const support = { label: 'Contact support', onPress: handlers.contactSupport };
  switch (result) {
    case 'PURCHASED':
      return { type: 'success', title: 'Welcome to Plus', message: 'Your subscription is now active.' };
    case 'RESTORED':
      return { type: 'success', title: 'Welcome back to Plus', message: 'Your purchase was restored. Everything is unlocked.' };
    case 'NOT_PRESENTED':
      // presentPaywallIfNeeded skips the paywall when the entitlement is already active.
      return { type: 'success', title: 'You already have Plus', message: 'Everything is unlocked. Nothing new was charged.' };
    case 'CANCELLED':
      return { type: 'info', title: 'No worries', message: 'You weren’t charged. Upgrade any time from Profile.' };
    case 'ERROR':
      return {
        type: 'error',
        title: 'Your purchase didn’t go through',
        message: 'The payment wasn’t completed, so you haven’t been charged. You can try again.',
        actions: [retry, support],
      };
    default:
      // No result we recognise: don't claim either way.
      return {
        type: 'info',
        title: 'We couldn’t confirm your purchase',
        message: 'If you were charged, Plus will unlock shortly. If it doesn’t, contact us and we’ll sort it out.',
        actions: [support],
      };
  }
}

export const PAYWALL_OPEN_FAILED_TOAST = {
  type: 'error' as const,
  title: 'Couldn’t open the upgrade screen',
  message: 'Nothing was charged. Check your connection and try again.',
};

export const OFFLINE_CHECKOUT_TOAST = {
  type: 'info' as const,
  title: 'You’re offline',
  message: 'Connect to the internet to upgrade. You haven’t been charged.',
};

export function isMirroredPlus(record: MirroredSubscriptionRecord): boolean {
  return record?.subscription_plan === 'plus' && record?.subscription_status === 'active';
}

export function useSubscription(): UseSubscriptionReturn {
  const { isLoaded: isAuthLoaded, isSignedIn, userId } = useAuth();
  const { showToast } = useToast();
  const isOffline = useIsOffline();

  const [isLoaded, setIsLoaded] = useState(false);
  const [isPlus, setIsPlus] = useState(false);
  const [source, setSource] = useState<SubscriptionSource>('none');

  const isInitializingRef = useRef(false);
  const isOpeningPaywallRef = useRef(false);
  // "Try again" in a checkout toast reopens checkout with the latest openCheckout.
  const openCheckoutRef = useRef<(source?: CheckoutSource) => Promise<void>>(async () => {});

  const apiKey = useMemo(() => getRevenueCatApiKey(), []);
  const entitlementId = useMemo(() => getRevenueCatEntitlementId(), []);
  const modules = useMemo(() => loadRevenueCatModules(), []);
  const hasResolvedPlanState = !isSignedIn || isLoaded || source === 'revenuecat';


  // Phase 2: the server keeps its own plan record (RevenueCat webhook) and no longer trusts the
  // subscription_* columns in user_details, so the app stops writing them. When RevenueCat isn't
  // available on this device (web, Expo Go), the plan comes from the server's usage route.
  const loadMirroredPlan = useCallback(async () => {
    if (!isSignedIn || !userId) {
      setIsPlus(false);
      setSource('none');
      return false;
    }

    const summary = await fetchUsage();
    if (!summary) return false;

    setIsPlus(summary.plus);
    setSource('supabase');
    void saveLastKnownPlan(userId, summary.plus ? 'plus' : 'free');
    return true;
  }, [isSignedIn, userId]);

  // Neither RevenueCat nor the server could say (usually offline): use the plan last confirmed on
  // this phone for this user, else Free.
  const applyLastKnownPlan = useCallback(async () => {
    const lastKnown = isSignedIn && userId ? await getLastKnownPlan(userId) : null;
    setIsPlus(lastKnown === 'plus');
    setSource('none');
  }, [isSignedIn, userId]);

  const applyRevenueCatCustomerInfo = useCallback(async (customerInfo: unknown) => {
    const nextIsPlus = hasActiveEntitlement(customerInfo, entitlementId);
    setIsPlus(nextIsPlus);
    setSource('revenuecat');
    if (isSignedIn && userId) void saveLastKnownPlan(userId, nextIsPlus ? 'plus' : 'free');
  }, [entitlementId, isSignedIn, userId]);

  const syncCustomerInfo = useCallback(async () => {
    if (!modules.purchases || !apiKey || Platform.OS === 'web') {
      const loadedFromMirror = await loadMirroredPlan();
      if (!loadedFromMirror) await applyLastKnownPlan();
      return;
    }

    const customerInfo = await getSharedCustomerInfo(modules.purchases);
    await applyRevenueCatCustomerInfo(customerInfo);
  }, [apiKey, applyLastKnownPlan, applyRevenueCatCustomerInfo, loadMirroredPlan, modules.purchases]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!isAuthLoaded) return;
      if (isInitializingRef.current) return;

      isInitializingRef.current = true;

      try {
        if (Platform.OS === 'web') {
          await syncCustomerInfo();
          if (!cancelled) setIsLoaded(true);
          return;
        }

        if (!apiKey || !modules.purchases) {
          await syncCustomerInfo();
          if (!cancelled) setIsLoaded(true);
          return;
        }

        const purchases = modules.purchases;

        if (__DEV__) {
          const debugLevel = purchases?.LOG_LEVEL?.DEBUG;
          if (debugLevel) {
            purchases.setLogLevel(debugLevel);
          }
        }

        await ensureRevenueCatConfigured(purchases, apiKey, isSignedIn && userId ? userId : null);

        await syncCustomerInfo();

        if (!cancelled) {
          setIsLoaded(true);
        }
      } catch (error) {
        console.error('[useSubscription] init error', error);
        if (!cancelled) {
          const loadedFromMirror = await loadMirroredPlan();
          if (!loadedFromMirror) await applyLastKnownPlan();
          setIsLoaded(true);
        }
      } finally {
        isInitializingRef.current = false;
      }
    }

    init();

    return () => {
      cancelled = true;
    };
  }, [apiKey, applyLastKnownPlan, isAuthLoaded, isSignedIn, loadMirroredPlan, modules.purchases, syncCustomerInfo, userId]);

  const refreshSubscription = useCallback(async () => {
    try {
      await syncCustomerInfo();
    } catch (error) {
      console.error('[useSubscription] refresh error', error);
    }
  }, [syncCustomerInfo]);

  useEffect(() => {
    if (Platform.OS === 'web' || !apiKey || !modules.purchases) return;

    let disposed = false;
    const purchases = modules.purchases;

    const handleCustomerInfoUpdate = (customerInfo: unknown) => {
      if (disposed) return;
      void applyRevenueCatCustomerInfo(customerInfo);
    };

    if (typeof purchases.addCustomerInfoUpdateListener === 'function') {
      purchases.addCustomerInfoUpdateListener(handleCustomerInfoUpdate);
    }

    const appStateSubscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void refreshSubscription();
      }
    });

    return () => {
      disposed = true;
      appStateSubscription.remove();

      if (typeof purchases.removeCustomerInfoUpdateListener === 'function') {
        purchases.removeCustomerInfoUpdateListener(handleCustomerInfoUpdate);
      }
    };
  }, [apiKey, applyRevenueCatCustomerInfo, modules.purchases, refreshSubscription]);

  const openSupportForPurchase = useCallback(async () => {
    const opened = await contactSupport('Mihira Plus purchase problem');
    if (!opened) {
      showToast({
        type: 'info',
        title: 'Email us any time',
        message: `Write to ${SUPPORT_EMAIL} and we’ll help with your purchase.`,
        duration: 7000,
      });
    }
  }, [showToast]);

  const openCheckout = useCallback(async (source: CheckoutSource = 'unknown') => {
    if (isOffline) {
      showToast(OFFLINE_CHECKOUT_TOAST);
      return;
    }

    if (!isSignedIn) {
      showToast({
        type: 'info',
        title: 'Sign in required',
        message: 'Please sign in before upgrading to Mihira Plus.',
      });
      return;
    }

    if (Platform.OS === 'web') {
      showToast({
        type: 'info',
        title: 'Mobile billing only',
        message: 'Subscriptions are currently handled inside the iPhone and Android apps.',
      });
      return;
    }

    if (!hasRevenueCatNativeUiModules()) {
      showToast({
        type: 'info',
        title: 'Unsupported build',
        message: getRevenueCatUiUnavailableMessage(),
      });
      return;
    }

    if (!apiKey || !modules.purchases || !modules.ui) {
      showToast({
        type: 'error',
        title: 'Billing unavailable',
        message: BILLING_UNAVAILABLE_MESSAGE,
      });
      return;
    }

    if (isOpeningPaywallRef.current) return;
    isOpeningPaywallRef.current = true;

    try {
      analytics.checkoutOpened({ source });
      const response = await modules.ui.presentPaywallIfNeeded({
        requiredEntitlementIdentifier: entitlementId,
        callbacks: createPurchaseEventCallbacks(source, entitlementId),
      });

      const result = getPaywallResult(response);
      analytics.checkoutClosed({ source, result: result ?? 'UNKNOWN' });
      await refreshSubscription();

      if (isRevenueCatResultSuccessful(result)) {
        setIsPlus(true);
        setSource('revenuecat');
        analytics.subscriptionUpgraded({ plan: 'plus', source, restored: result === 'RESTORED' });
      } else if (result === 'NOT_PRESENTED') {
        // The entitlement is already active.
        setIsPlus(true);
        setSource('revenuecat');
      }

      showToast(
        getCheckoutResultToast(result, {
          retry: () => void openCheckoutRef.current(source),
          contactSupport: () => void openSupportForPurchase(),
        }),
      );
    } catch (error) {
      console.error('[useSubscription] paywall error', error);
      analytics.checkoutFailed({ source });
      showToast({
        ...PAYWALL_OPEN_FAILED_TOAST,
        actions: [{ label: 'Try again', onPress: () => void openCheckoutRef.current(source) }],
      });
    } finally {
      isOpeningPaywallRef.current = false;
    }
  }, [apiKey, entitlementId, isOffline, isSignedIn, modules.purchases, modules.ui, openSupportForPurchase, refreshSubscription, showToast]);
  openCheckoutRef.current = openCheckout;

  const openCustomerCenter = useCallback(async () => {
    if (isOffline) {
      showToast({
        type: 'info',
        title: 'You’re offline',
        message: 'Connect to the internet to manage your subscription.',
      });
      return;
    }

    if (Platform.OS === 'web') {
      showToast({
        type: 'info',
        title: 'Mobile billing only',
        message: 'Subscription management is currently handled inside the mobile apps.',
      });
      return;
    }

    if (!hasRevenueCatNativeUiModules()) {
      showToast({
        type: 'info',
        title: 'Unsupported build',
        message: getRevenueCatUiUnavailableMessage(),
      });
      return;
    }

    if (!apiKey || !modules.ui?.presentCustomerCenter) {
      showToast({
        type: 'error',
        title: 'Subscription management unavailable',
        message: BILLING_UNAVAILABLE_MESSAGE,
      });
      return;
    }

    try {
      analytics.subscriptionManageOpened();
      await modules.ui.presentCustomerCenter();
      await refreshSubscription();
    } catch (error) {
      console.error('[useSubscription] customer center error', error);
      showToast({
        type: 'error',
        title: 'Unable to open subscription settings',
        message: 'Please try again.',
      });
    }
  }, [apiKey, isOffline, modules.ui, refreshSubscription, showToast]);

  const isPlanResolved = isAuthLoaded && isLoaded && hasResolvedPlanState;
  useEffect(() => {
    if (!isPlanResolved || !isSignedIn || !userId) return;
    const plan = isPlus ? 'plus' : 'free';
    const key = `${userId}:${plan}`;
    if (lastReportedPlanKey === key) return;
    lastReportedPlanKey = key;
    analytics.setPlan(plan);
  }, [isPlanResolved, isSignedIn, isPlus, userId]);

  return {
    isPlus,
    plan: isPlus ? 'plus' : 'free',
    isLoaded: isAuthLoaded && isLoaded && hasResolvedPlanState,
    source,
    openCheckout,
    openCustomerCenter,
    refreshSubscription,
  };
}
