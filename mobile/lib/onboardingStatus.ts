import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSupabaseClient } from '@/lib/supabase';
import { USER_DETAILS_TABLE, USER_DETAILS_USER_ID_COLUMN } from '@/lib/userDetails';
import type { OnboardingData } from '@/lib/onboardingShared';

const ONBOARDING_COMPLETED_KEY = '@mihira/onboarding-completed:v3';
const LEGACY_ONBOARDING_COMPLETED_KEY = '@mihira/onboarding-completed';
const ONBOARDING_COMPLETED_V1_KEY = '@mihira/onboarding-completed:v1';
const ONBOARDING_COMPLETED_V2_KEY = '@mihira/onboarding-completed:v2';
const ONBOARDING_STEP_KEY = '@mihira/onboarding-step:v1';
// The account the phone's completion belongs to. Missing on completions saved before it existed.
const ONBOARDING_COMPLETED_USER_KEY = '@mihira/onboarding-completed-user:v1';

type OnboardingStatusOptions = {
  userId?: string | null;
};

type OnboardingCompletionOptions = OnboardingStatusOptions & {
  onboardingData?: OnboardingData;
  onboardingStep?: string | null;
};

export type OnboardingFlowState = {
  completed: boolean;
  step: string | null;
};

function serializeOnboardingData(data: OnboardingData) {
  return {
    ...data,
    birthDate: data.birthDate.toISOString(),
    birthTime: data.birthTime.toISOString(),
  };
}

async function getLocalOnboardingState(): Promise<OnboardingFlowState & { ownerUserId: string | null }> {
  const [completedValue, step, ownerUserId] = await Promise.all([
    AsyncStorage.getItem(ONBOARDING_COMPLETED_KEY),
    AsyncStorage.getItem(ONBOARDING_STEP_KEY),
    AsyncStorage.getItem(ONBOARDING_COMPLETED_USER_KEY),
  ]);

  return {
    completed: completedValue === 'true',
    step,
    ownerUserId,
  };
}

async function clearLocalCompletion(): Promise<void> {
  await AsyncStorage.multiRemove([
    ONBOARDING_COMPLETED_KEY,
    ONBOARDING_STEP_KEY,
    ONBOARDING_COMPLETED_USER_KEY,
    LEGACY_ONBOARDING_COMPLETED_KEY,
    ONBOARDING_COMPLETED_V1_KEY,
    ONBOARDING_COMPLETED_V2_KEY,
  ]);
}

async function upsertRemoteOnboardingState(
  userId: string,
  patch: {
    onboarding_completed?: boolean;
    onboarding_step?: string | null;
    onboarding_data?: ReturnType<typeof serializeOnboardingData>;
  }
) {
  const client = getSupabaseClient();
  const { error } = await client
    .from(USER_DETAILS_TABLE)
    .upsert(
      {
        user_id: userId,
        ...patch,
        updated_at: new Date().toISOString(),
      },
      { onConflict: USER_DETAILS_USER_ID_COLUMN }
    );

  if (error) throw error;
}

async function saveLocalCompletion(step: string | null, userId?: string | null): Promise<void> {
  await Promise.all([
    AsyncStorage.setItem(ONBOARDING_COMPLETED_KEY, 'true'),
    AsyncStorage.setItem(ONBOARDING_STEP_KEY, step ?? 'completed'),
    userId
      ? AsyncStorage.setItem(ONBOARDING_COMPLETED_USER_KEY, userId)
      : AsyncStorage.removeItem(ONBOARDING_COMPLETED_USER_KEY),
  ]);
}

/**
 * Completion stored on the phone wins for the account it belongs to: the server is not asked, so an
 * offline launch never sends a finished user back into onboarding. Signed out, the phone's value is
 * used as is.
 *
 * The server is read (signed-in users) when the phone has no completion, or its completion belongs to
 * another account or to no recorded account (saved before the owner was stored). A server "completed"
 * is saved to the phone for this account. A server "not completed" (or no row) clears a completion
 * the phone kept for someone else, so a different or recreated account (for example after the account
 * was deleted on the server) goes through onboarding and gives its birth details. If the server cannot
 * be read, the phone's value is used.
 */
export async function getOnboardingState(options: OnboardingStatusOptions = {}): Promise<OnboardingFlowState> {
  const { ownerUserId, ...localState } = await getLocalOnboardingState();
  if (localState.completed && (!options.userId || ownerUserId === options.userId)) return localState;

  if (options.userId) {
    try {
      const client = getSupabaseClient();
      const { data, error } = await client
        .from(USER_DETAILS_TABLE)
        .select('onboarding_completed, onboarding_step')
        .eq(USER_DETAILS_USER_ID_COLUMN, options.userId)
        .maybeSingle();

      if (error) throw error;
      const remoteState = {
        completed: Boolean(data?.onboarding_completed),
        step: typeof data?.onboarding_step === 'string' ? data.onboarding_step : null,
      };
      if (remoteState.completed) {
        await saveLocalCompletion(remoteState.step, options.userId).catch((saveError) => {
          console.error('[onboardingStatus] local completion save error', saveError);
        });
        return remoteState;
      }
      if (localState.completed) {
        // The phone's completion belongs to another (or a deleted) account: this one starts onboarding.
        await clearLocalCompletion().catch((clearError) => {
          console.error('[onboardingStatus] local completion clear error', clearError);
        });
        return remoteState;
      }
      if (data) return remoteState;
    } catch (error) {
      console.error('[onboardingStatus] remote read error', error);
    }
  }

  return localState;
}

export async function getOnboardingCompleted(options: OnboardingStatusOptions = {}): Promise<boolean> {
  return (await getOnboardingState(options)).completed;
}

export async function setOnboardingStep(
  step: string,
  options: OnboardingStatusOptions = {}
): Promise<void> {
  await AsyncStorage.setItem(ONBOARDING_STEP_KEY, step);

  if (!options.userId) return;

  try {
    await upsertRemoteOnboardingState(options.userId, {
      onboarding_completed: false,
      onboarding_step: step,
    });
  } catch (error) {
    console.error('[onboardingStatus] remote step save error', error);
  }
}

export async function setOnboardingCompleted(
  completed: boolean,
  options: OnboardingCompletionOptions = {}
): Promise<void> {
  if (completed) {
    await Promise.all([
      saveLocalCompletion(options.onboardingStep ?? 'completed', options.userId),
      AsyncStorage.removeItem(LEGACY_ONBOARDING_COMPLETED_KEY),
      AsyncStorage.removeItem(ONBOARDING_COMPLETED_V1_KEY),
      AsyncStorage.removeItem(ONBOARDING_COMPLETED_V2_KEY),
    ]);

    if (options.userId) {
      try {
        await upsertRemoteOnboardingState(options.userId, {
          onboarding_completed: true,
          onboarding_step: options.onboardingStep ?? 'completed',
          ...(options.onboardingData
            ? { onboarding_data: serializeOnboardingData(options.onboardingData) }
            : {}),
        });
      } catch (error) {
        console.error('[onboardingStatus] remote completion save error', error);
      }
    }

    return;
  }

  await clearLocalCompletion();

  if (options.userId) {
    try {
      await upsertRemoteOnboardingState(options.userId, {
        onboarding_completed: false,
        onboarding_step: '/onboarding-new',
      });
    } catch (error) {
      console.error('[onboardingStatus] remote completion clear error', error);
    }
  }
}

export async function clearOnboardingCompleted(options: OnboardingStatusOptions = {}): Promise<void> {
  await setOnboardingCompleted(false, options);
}
