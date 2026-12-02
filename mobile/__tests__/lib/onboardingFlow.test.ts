import {
  ONBOARDING_FLOW,
  getNextOnboardingStep,
  isInOnboardingFlow,
  resolveOnboardingResumeStep,
} from '@/lib/onboardingFlow';

describe('onboarding flow (essentials only)', () => {
  it('is welcome, aches, contexts, name, gender, birth date/time/place, reminder, sign-in', () => {
    expect(ONBOARDING_FLOW).toEqual([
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
    ]);
  });

  it('skips the cut screens', () => {
    expect(getNextOnboardingStep('/onboarding-new/step-4')).toBe('/onboarding-new/step-7');
    expect(getNextOnboardingStep('/onboarding-new/step-7')).toBe('/onboarding-new/step-9');
    expect(getNextOnboardingStep('/onboarding-new/step-11')).toBe('/onboarding-new/step-20');
    expect(getNextOnboardingStep('/onboarding-new/step-20')).toBe('/onboarding-new/step-22');
    for (const cut of [5, 6, 8, 12, 13, 14, 15, 16, 17, 18, 19, 21]) {
      expect(isInOnboardingFlow(`/onboarding-new/step-${cut}`)).toBe(false);
    }
  });

  it.each([
    ['/onboarding-new/step-9', '/onboarding-new/step-9'],
    ['/onboarding-new/step-5', '/onboarding-new/step-7'],
    ['/onboarding-new/step-8', '/onboarding-new/step-9'],
    ['/onboarding-new/step-12', '/onboarding-new/step-20'],
    ['/onboarding-new/step-19', '/onboarding-new/step-20'],
    ['/onboarding-new/step-21', '/onboarding-new/step-22'],
    ['/onboarding/step-5', '/onboarding-new'],
    ['completed', '/onboarding-new'],
    [null, '/onboarding-new'],
  ])('a saved step of %s resumes at %s', (saved, expected) => {
    expect(resolveOnboardingResumeStep(saved)).toBe(expected);
  });
});
