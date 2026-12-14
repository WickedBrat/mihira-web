import { analytics, type CheckoutSource } from '@/lib/analytics';
import { hasActiveEntitlement } from '@/lib/revenuecat';

/**
 * Paywall callbacks (react-native-purchases-ui PaywallCallbacks) that report the
 * purchase lifecycle to PostHog: purchase_started, purchase_completed,
 * purchase_failed and purchase_restored.
 *
 * One set is made per paywall presentation; it remembers the package being
 * bought so the completion and failure events can carry its product and price,
 * and fires at most one completion or failure per purchase attempt.
 */

const UNKNOWN_PRODUCT = 'unknown';
// PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR in react-native-purchases.
const PURCHASE_CANCELLED_ERROR_CODE = '1';
const TRIAL_PERIOD_TYPES = new Set(['TRIAL', 'INTRO']);

type PackageLike = {
  identifier?: string;
  packageType?: string;
  product?: { identifier?: string; price?: number; currencyCode?: string };
} | null | undefined;

function productIdOf(pkg: PackageLike): string {
  return pkg?.product?.identifier ?? UNKNOWN_PRODUCT;
}

/** 'annual', 'monthly', … from RevenueCat's package type, else the package identifier. */
function planOf(pkg: PackageLike): string {
  const type = pkg?.packageType;
  if (typeof type === 'string' && type && type !== 'UNKNOWN' && type !== 'CUSTOM') return type.toLowerCase();
  return pkg?.identifier ?? UNKNOWN_PRODUCT;
}

function entitlementFor(customerInfo: any, entitlementId: string): any {
  return (
    customerInfo?.entitlements?.active?.[entitlementId] ??
    customerInfo?.entitlements?.all?.[entitlementId] ??
    null
  );
}

/** True when the purchase started a free trial or an introductory offer. */
export function isTrialPurchase(customerInfo: any, entitlementId: string, productId?: string): boolean {
  const direct = entitlementFor(customerInfo, entitlementId);
  if (direct) return TRIAL_PERIOD_TYPES.has(String(direct.periodType).toUpperCase());

  // Entitlement id not configured as expected: look for the product among the active entitlements.
  const active = customerInfo?.entitlements?.active;
  if (!active || typeof active !== 'object') return false;
  return Object.values(active).some(
    (entitlement: any) =>
      (!productId || entitlement?.productIdentifier === productId) &&
      TRIAL_PERIOD_TYPES.has(String(entitlement?.periodType).toUpperCase()),
  );
}

export function createPurchaseEventCallbacks(source: CheckoutSource, entitlementId: string) {
  let currentPackage: PackageLike = null;
  let attemptSettled = false;

  const fail = (errorCode: string, userCancelled: boolean) => {
    if (attemptSettled) return;
    attemptSettled = true;
    analytics.purchaseFailed({
      product_id: productIdOf(currentPackage),
      error_code: errorCode,
      user_cancelled: userCancelled,
    });
  };

  return {
    onPurchaseStarted: ({ packageBeingPurchased }: { packageBeingPurchased: PackageLike }) => {
      currentPackage = packageBeingPurchased;
      attemptSettled = false;
      analytics.purchaseStarted({
        product_id: productIdOf(packageBeingPurchased),
        plan: planOf(packageBeingPurchased),
        source_screen: source,
      });
    },

    onPurchaseCompleted: ({ customerInfo, storeTransaction }: { customerInfo: any; storeTransaction: any }) => {
      if (attemptSettled) return;
      attemptSettled = true;
      const productId = storeTransaction?.productIdentifier ?? productIdOf(currentPackage);
      analytics.purchaseCompleted({
        product_id: productId,
        plan: planOf(currentPackage),
        price: typeof currentPackage?.product?.price === 'number' ? currentPackage.product.price : null,
        currency: currentPackage?.product?.currencyCode ?? null,
        is_trial: isTrialPurchase(customerInfo, entitlementId, productId),
        source_screen: source,
      });
    },

    onPurchaseError: ({ error }: { error: any }) => {
      fail(String(error?.code ?? UNKNOWN_PRODUCT), error?.userCancelled === true);
    },

    onPurchaseCancelled: () => {
      fail(PURCHASE_CANCELLED_ERROR_CODE, true);
    },

    onRestoreCompleted: ({ customerInfo }: { customerInfo: any }) => {
      analytics.purchaseRestored({ plan: hasActiveEntitlement(customerInfo, entitlementId) ? 'plus' : 'free' });
    },
  };
}
