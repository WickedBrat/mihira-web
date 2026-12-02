// Phone state that belongs to the signed-in person and must not carry over to whoever uses the
// app next. After sign-out the app starts onboarding again from the first step.

import { clearOnboardingCompleted } from '@/lib/onboardingStatus';
import { resetOnboardingNewData } from '@/lib/onboardingNewStore';
import { clearDailyReminderSetting } from '@/lib/dailyReminder';
import { clearCachedProfile } from '@/lib/profileStorage';
import { prepareHistoryForSignOut } from '@/lib/historySync';
import { prepareVowForSignOut } from '@/lib/vowSync';
import { prepareGurukulForSignOut } from '@/lib/gurukulSync';

export async function clearDeviceStateAfterSignOut(userId?: string | null): Promise<void> {
  const results = await Promise.allSettled([
    // Ask, Narad and guide: this account's unsent changes are kept for it alone, the rest cleared.
    prepareHistoryForSignOut(userId ?? null),
    prepareVowForSignOut(userId ?? null),
    // Phone only: the account's completion on the server is kept for when they sign back in.
    clearOnboardingCompleted(),
    resetOnboardingNewData(),
    clearDailyReminderSetting(),
    clearCachedProfile(),
    // Gurukul: this account's unsent completions (with their reflections) are kept for it alone.
    prepareGurukulForSignOut(userId ?? null),
  ]);
  for (const result of results) {
    if (result.status === 'rejected') console.error('[sign-out] cleanup step failed', result.reason);
  }
}
