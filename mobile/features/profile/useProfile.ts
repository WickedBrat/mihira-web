import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/ui/ToastProvider';
import { getSupabaseClient } from '@/lib/supabase';
import { USER_DETAILS_TABLE, USER_DETAILS_USER_ID_COLUMN } from '@/lib/userDetails';
import { withTimeout } from '@/lib/withTimeout';
import { getCachedProfile, saveCachedProfile } from '@/lib/profileStorage';
import { resolveRequestErrorKind } from '@/lib/requestError';
import { savedOnboardingBirthDt } from '@/lib/onboardingNewStore';

const SUPABASE_TIMEOUT_MS = 15000;

export interface ProfileData {
  name: string;
  birth_dt: string;
  birth_place: string;
  gender: string;
  language: 'English' | 'Hindi';
  region: string;
  focus_area: string;
}

const INITIAL_PROFILE: ProfileData = {
  name: '',
  birth_dt: '',
  birth_place: '',
  gender: '',
  language: 'English',
  region: 'India',
  focus_area: '',
};

function getErrorDetail(error: unknown) {
  if (error instanceof Error) return error.message;

  if (typeof error === 'object' && error) {
    const candidate = error as {
      code?: string;
      message?: string;
      shortMessage?: string;
      longMessage?: string;
      errors?: Array<{
        code?: string;
        message?: string;
        shortMessage?: string;
        longMessage?: string;
      }>;
    };

    const firstError = candidate.errors?.[0];

    return (
      firstError?.longMessage ??
      firstError?.shortMessage ??
      firstError?.message ??
      candidate.longMessage ??
      candidate.shortMessage ??
      candidate.message ??
      candidate.code ??
      ''
    );
  }

  return typeof error === 'string' ? error : '';
}

function getSyncUnavailableMessage(error: unknown) {
  const message = getErrorDetail(error);
  const lowerMessage = message.toLowerCase();

  if (message.includes('EXPO_PUBLIC_SUPABASE_URL')) {
    return 'Supabase env vars are missing at runtime. Restart Expo after updating your .env file.';
  }

  if (message.includes('session token') || message.includes('empty session token')) {
    return 'Supabase did not return a session token. Sign out, sign back in, then try again.';
  }

  if (lowerMessage.includes('network')) {
    return 'Supabase auth failed over the network. Check your internet connection and Supabase configuration.';
  }

  if (message) {
    return message;
  }

  return 'Changes will stay on this device until Supabase auth is connected.';
}

/** Merges a saved edit into the copy kept on this phone. */
async function updateCachedProfile(userId: string, fields: Partial<ProfileData>) {
  const cached = await getCachedProfile(userId);
  await saveCachedProfile({
    userId,
    profile: { ...INITIAL_PROFILE, ...cached?.profile, ...fields },
    savedAt: new Date().toISOString(),
  });
}

// Each screen has its own useProfile state. A saved edit is passed to the others (for example the
// home screen's daily alignment) so they show the new details without a reload.
type ProfileSavedListener = (source: symbol, userId: string, fields: Partial<ProfileData>) => void;
const profileSavedListeners = new Set<ProfileSavedListener>();

/** Accounts whose missing birth_dt was already looked for in the saved onboarding answers. */
const birthBackfillTried = new Set<string>();

export function useProfile() {
  const instanceId = useRef(Symbol('useProfile')).current;
  const { isLoaded: isAuthLoaded, isSignedIn, userId } = useAuth();
  const { showToast } = useToast();
  const [profile, setProfile] = useState<ProfileData>(INITIAL_PROFILE);
  const [isSaving, setIsSaving] = useState(false);
  // True once this phone's saved copy or the server's profile has been read (or there's no account).
  const [isLoaded, setIsLoaded] = useState(false);
  const isLoadedFromDB = useRef(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipNextSave = useRef(false);
  const hasWarnedSyncUnavailable = useRef(false);
  const lastSuccessToastAt = useRef(0);

  useEffect(() => {
    hasWarnedSyncUnavailable.current = false;
  }, [isSignedIn, userId]);

  const getClient = useCallback(async () => {
    if (!isSignedIn || !userId) return null;

    try {
      return getSupabaseClient();
    } catch (error) {
      if (!hasWarnedSyncUnavailable.current) {
        console.warn(
          '[useProfile] Supabase sync unavailable.',
          error
        );
        showToast({
          type: 'error',
          title: 'Profile sync unavailable',
          message: getSyncUnavailableMessage(error),
          duration: 3600,
        });
        hasWarnedSyncUnavailable.current = true;
      }

      return null;
    }
  }, [isSignedIn, showToast, userId]);

  const notifySaveSuccess = useCallback(() => {
    const now = Date.now();
    if (now - lastSuccessToastAt.current < 3200) return;

    lastSuccessToastAt.current = now;
    showToast({
      type: 'success',
      title: 'Profile updated',
      message: 'Your latest details have been saved.',
    });
  }, [showToast]);

  const persistFields = useCallback(
    async (fields: Partial<ProfileData>) => {
      if (!isSignedIn || !userId) return;

      try {
        const client = await getClient();
        if (!client) return;

        setIsSaving(true);
        const { error: saveError } = await withTimeout(
          client.from(USER_DETAILS_TABLE).upsert(
            {
              user_id: userId,
              ...fields,
              updated_at: new Date().toISOString(),
            },
            { onConflict: USER_DETAILS_USER_ID_COLUMN }
          ),
          SUPABASE_TIMEOUT_MS,
          'Profile save timed out. Check Supabase connectivity.'
        );
        if (saveError) {
          console.error('[useProfile] save error', saveError);
          showToast({
            type: 'error',
            title: 'Could not update profile',
            message: saveError.message,
          });
          return;
        }

        notifySaveSuccess();
        profileSavedListeners.forEach((listener) => listener(instanceId, userId, fields));
        void updateCachedProfile(userId, fields);
      } catch (err) {
        console.error('[useProfile] save error', err);
        showToast({
          type: 'error',
          title: 'Could not update profile',
          message: 'Please try again in a moment.',
        });
      } finally {
        setIsSaving(false);
      }
    },
    [getClient, instanceId, isSignedIn, notifySaveSuccess, showToast, userId]
  );

  useEffect(() => {
    const listener: ProfileSavedListener = (source, savedUserId, fields) => {
      if (source === instanceId || savedUserId !== userId) return;
      // Already on the server: this copy must not save it again.
      skipNextSave.current = true;
      setProfile((current) => ({ ...current, ...fields }));
    };
    profileSavedListeners.add(listener);
    return () => {
      profileSavedListeners.delete(listener);
    };
  }, [instanceId, userId]);

  // Fetch on sign-in
  useEffect(() => {
    if (!isAuthLoaded) {
      return;
    }

    if (!isSignedIn || !userId) {
      setProfile(INITIAL_PROFILE);
      isLoadedFromDB.current = false;
      setIsLoaded(true);
      return;
    }
    setIsLoaded(false);

    let isActive = true;

    const loadProfile = async () => {
      // The copy saved on this phone first, so the app has the birth details even offline.
      const cached = await getCachedProfile(userId);
      if (cached && isActive) {
        skipNextSave.current = true;
        setProfile({ ...INITIAL_PROFILE, ...cached.profile });
        setIsLoaded(true);
      }

      try {
        const client = await getClient();
        if (!client) {
          isLoadedFromDB.current = true;
          return;
        }

        const { error: upsertError } = await withTimeout(
          client
            .from(USER_DETAILS_TABLE)
            .upsert({ user_id: userId }, { onConflict: USER_DETAILS_USER_ID_COLUMN, ignoreDuplicates: true }),
          SUPABASE_TIMEOUT_MS,
          'Profile setup timed out. Check Supabase connectivity.'
        );

        if (upsertError) throw new Error(upsertError.message);

        const { data } = await withTimeout(
          client
            .from(USER_DETAILS_TABLE)
            .select('*')
            .eq(USER_DETAILS_USER_ID_COLUMN, userId)
            .single(),
          SUPABASE_TIMEOUT_MS,
          'Profile load timed out. Check Supabase connectivity.'
        );
        const nextProfile = data as Partial<ProfileData> | null;

        if (nextProfile && isActive) {
          const loaded: ProfileData = {
            name: nextProfile.name ?? '',
            birth_dt: nextProfile.birth_dt ?? '',
            birth_place: nextProfile.birth_place ?? '',
            gender: nextProfile.gender ?? '',
            language: nextProfile.language ?? 'English',
            region: nextProfile.region ?? 'India',
            focus_area: nextProfile.focus_area ?? '',
          };
          // Accounts that skipped their birth time before it was saved as midday have no birth_dt;
          // fill it from the answers saved on this phone, once per account per app session.
          if (!loaded.birth_dt && !birthBackfillTried.has(userId)) {
            birthBackfillTried.add(userId);
            const backfilled = await savedOnboardingBirthDt();
            if (backfilled && isActive) {
              const { error: backfillError } = await client
                .from(USER_DETAILS_TABLE)
                .update({ birth_dt: backfilled, updated_at: new Date().toISOString() })
                .eq(USER_DETAILS_USER_ID_COLUMN, userId);
              if (!backfillError) {
                loaded.birth_dt = backfilled;
                profileSavedListeners.forEach((listener) => listener(instanceId, userId, { birth_dt: backfilled }));
              }
            }
          }
          if (!isActive) return;
          skipNextSave.current = true;
          setProfile(loaded);
          void saveCachedProfile({ userId, profile: loaded, savedAt: new Date().toISOString() });
        }
      } catch (err) {
        console.error('[useProfile] fetch error', err);
        // Offline: the banner already says so, and the saved copy is on screen.
        const kind = await resolveRequestErrorKind(err);
        if (kind !== 'offline' && isActive) {
          showToast({
            type: 'error',
            title: 'Could not load profile',
            message: 'Showing your current local details instead.',
          });
        }
      } finally {
        isLoadedFromDB.current = true;
        if (isActive) setIsLoaded(true);
      }
    };

    void loadProfile();
    return () => {
      isActive = false;
    };
  }, [getClient, isAuthLoaded, isSignedIn, showToast, userId]);

  const updateField = useCallback(
    <K extends keyof ProfileData>(key: K, value: ProfileData[K]) => {
      setProfile((current) => ({ ...current, [key]: value }));
    },
    []
  );

  const saveField = useCallback(
    async <K extends keyof ProfileData>(key: K, value: ProfileData[K]) => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }

      skipNextSave.current = true;
      setProfile((current) => ({ ...current, [key]: value }));
      await persistFields({ [key]: value } as Pick<ProfileData, K>);
    },
    [persistFields]
  );

  // Debounced auto-save
  useEffect(() => {
    if (!isSignedIn || !userId || !isLoadedFromDB.current) return;

    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      await persistFields(profile);
    }, 800);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [profile, isSignedIn, userId, persistFields]);

  return { profile, updateField, saveField, isSaving, isLoaded };
}
