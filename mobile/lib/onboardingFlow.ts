// The onboarding-new screens in the order users see them. Only the essentials: what brings you
// here, name, gender, birth date, time and place, the reminder time, then sign-in.
//
// The other onboarding-new screens (5, 6, 8, 12–19, 21) are kept in the repo but no longer linked.

export const ONBOARDING_FLOW = [
  '/onboarding-new',
  '/onboarding-new/step-2',
  '/onboarding-new/step-3',
  '/onboarding-new/step-4',
  '/onboarding-new/step-7',
  '/onboarding-new/step-9',
  '/onboarding-new/step-10',
  '/onboarding-new/step-11',
  '/onboarding-new/step-20',
  '/onboarding-new/step-22',
] as const;

export type OnboardingFlowStep = (typeof ONBOARDING_FLOW)[number];

const FIRST_STEP: OnboardingFlowStep = ONBOARDING_FLOW[0];

function stepNumber(path: string): number | null {
  if (path === FIRST_STEP) return 1;
  const match = /^\/onboarding-new\/step-(\d+)$/.exec(path);
  return match ? Number(match[1]) : null;
}

export function isInOnboardingFlow(path: string): path is OnboardingFlowStep {
  return (ONBOARDING_FLOW as readonly string[]).includes(path);
}

/** The screen after `path` in the flow. */
export function getNextOnboardingStep(path: OnboardingFlowStep): OnboardingFlowStep {
  const index = ONBOARDING_FLOW.indexOf(path);
  return ONBOARDING_FLOW[Math.min(index + 1, ONBOARDING_FLOW.length - 1)];
}

/**
 * Where to resume someone whose saved step is `path`. A step in the flow is kept; a screen that was
 * cut maps to the next screen still in the flow (someone saved at step 13 resumes at step 20);
 * anything else starts from the beginning.
 */
export function resolveOnboardingResumeStep(path: string | null | undefined): OnboardingFlowStep {
  if (!path) return FIRST_STEP;
  if (isInOnboardingFlow(path)) return path;

  const number = stepNumber(path);
  if (number === null) return FIRST_STEP;
  return ONBOARDING_FLOW.find((step) => (stepNumber(step) ?? 0) > number) ?? FIRST_STEP;
}
