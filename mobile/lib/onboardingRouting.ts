import type { OnboardingFlowState } from '@/lib/onboardingStatus';
import { isInOnboardingFlow, resolveOnboardingResumeStep } from '@/lib/onboardingFlow';

export type OnboardingNavigation =
  | { type: 'replace'; href: string }
  | { type: 'record-step'; step: string }
  | { type: 'none' };

/**
 * What the root layout does with the onboarding state for the current path:
 * - completed and on an onboarding path: go to the tabs
 * - not completed and on an onboarding path: remember this step
 * - not completed on a cut onboarding-new screen: go to the next screen in the flow
 * - not completed elsewhere: resume the saved step (cut screens map to the next one), or start over
 */
export function getOnboardingNavigation(state: OnboardingFlowState, pathname: string): OnboardingNavigation {
  const isOnboardingRoute = pathname.startsWith('/onboarding');

  if (state.completed) {
    return isOnboardingRoute ? { type: 'replace', href: '/(tabs)' } : { type: 'none' };
  }

  // The legacy flow (/onboarding/...) has been removed: anyone landing on one of its paths starts
  // the current flow.
  if (pathname === '/onboarding' || pathname.startsWith('/onboarding/')) {
    return { type: 'replace', href: state.completed ? '/(tabs)' : '/onboarding-new' };
  }

  if (isOnboardingRoute) {
    // A cut onboarding-new screen (still routable) sends the user on to the next screen in the flow.
    if (pathname.startsWith('/onboarding-new') && !isInOnboardingFlow(pathname)) {
      return { type: 'replace', href: resolveOnboardingResumeStep(pathname) };
    }
    return { type: 'record-step', step: pathname };
  }

  return { type: 'replace', href: resolveOnboardingResumeStep(state.step) };
}
