// S22: Save Your Rhythm
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { SIGN_IN_OFFLINE_MESSAGE, useSignIn } from '@/features/auth/useSignIn';
import { OfflineNotice } from '@/components/ui/OfflineNotice';
import { useAuth } from '@/lib/auth';
import { useProfile } from '@/features/profile/useProfile';
import { formatBirthDateTime, mergeDateAndTime } from '@/features/profile/utils';
import { OnboardingNewScreen } from '@/features/onboarding-new/Screen';
import { ScreenLabel } from '@/features/onboarding-new/PrimaryButton';
import { obnButtonShadow, obnPressedStyle } from '@/features/onboarding-new/styles';
import { getFirstSelectedAche, getOnboardingNewData, saveOnboardingNewCompletion } from '@/lib/onboardingNewStore';
import { setOnboardingCompleted } from '@/lib/onboardingStatus';
import { analytics } from '@/lib/analytics';

export default function OnboardingNewS22() {
  const stored = getOnboardingNewData();
  const ache = getFirstSelectedAche(stored);
  const name = stored.name || 'friend';
  const { isLoaded, isSignedIn, userId } = useAuth();
  const { saveField } = useProfile();
  const [pendingCompletion, setPendingCompletion] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  const persistAndEnter = useCallback(async () => {
    if (isCompleting) return;
    setIsCompleting(true);

    const latest = getOnboardingNewData();
    const birthDateTime = !latest.unknownBirthTime
      ? formatBirthDateTime(mergeDateAndTime(latest.birthDate, latest.birthTime))
      : '';

    if (isSignedIn) {
      await Promise.all([
        latest.name ? saveField('name', latest.name).catch(() => {}) : Promise.resolve(),
        latest.gender ? saveField('gender', latest.gender).catch(() => {}) : Promise.resolve(),
        birthDateTime ? saveField('birth_dt', birthDateTime).catch(() => {}) : Promise.resolve(),
        latest.birthPlace ? saveField('birth_place', latest.birthPlace).catch(() => {}) : Promise.resolve(),
      ]);

      if (userId) {
        await saveOnboardingNewCompletion(userId, latest).catch((err) => {
          console.error('[onboarding-new] save completion failed', err);
        });
      }
    }

    // Completion is also kept on the phone, and the phone's value wins at launch, so an offline
    // launch (or a failed server save above) never sends a finished user back into onboarding.
    // Recorded for this account, so a different account signing in on this phone is not treated as done.
    await setOnboardingCompleted(true, { userId: isSignedIn ? userId : null }).catch((err) => {
      console.error('[onboarding-new] save local completion failed', err);
    });

    analytics.onboardingCompleted({
      has_birth_place: Boolean(latest.birthPlace),
      has_birth_time: !latest.unknownBirthTime,
      has_gender: Boolean(latest.gender),
      ache_id: latest.aches[0] ?? null,
      vow: latest.vow,
      is_signed_in: Boolean(isSignedIn),
    });

    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace('/(tabs)');
  }, [isCompleting, isSignedIn, saveField, userId]);

  const { signInWithGoogle, signInWithApple, isLoading, loadingProvider, isOffline } = useSignIn(() => {
    setPendingCompletion(true);
  });

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !pendingCompletion) return;
    setPendingCompletion(false);
    void persistAndEnter();
  }, [isLoaded, isSignedIn, pendingCompletion, persistAndEnter]);

  const isBusy = isLoading || pendingCompletion || isCompleting || isOffline;

  const saveCallback = `You came in carrying ${ache.noun}, ${name}. Save your details so Mihira can read your days from here.`;

  return (
    <OnboardingNewScreen>
      <View className="flex-1 items-center justify-center gap-8 px-8">
        <ScreenLabel>Save your rhythm</ScreenLabel>

        <Animated.View entering={FadeInDown.duration(500)}>
          <Text className="text-center font-serif-medium text-[33px] leading-[43px] text-obn-text">
            {saveCallback}
          </Text>
        </Animated.View>

        <View className="w-full max-w-[340px] gap-3">
          {isOffline ? (
            <OfflineNotice
              tone="onboarding"
              className="mb-1"
              message={`${SIGN_IN_OFFLINE_MESSAGE} Your answers are saved on this phone.`}
            />
          ) : null}
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              void signInWithApple();
            }}
            disabled={isBusy}
            className={`flex-row items-center justify-center gap-2.5 rounded-full bg-obn-text-soft px-6 py-4 ${isBusy ? 'opacity-60' : ''}`}
            style={({ pressed }) => [obnButtonShadow, pressed && obnPressedStyle]}
          >
            <Text className="font-manrope-bold text-[17px] text-obn-ink">
              {loadingProvider === 'apple' ? 'Connecting…' : isCompleting ? 'Saving…' : 'Continue with Apple'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              void signInWithGoogle();
            }}
            disabled={isBusy}
            className={`flex-row items-center justify-center gap-2.5 rounded-full border border-obn-card-border bg-obn-card px-6 py-4 ${isBusy ? 'opacity-60' : ''}`}
          >
            <Text className="font-manrope-bold text-[17px] text-obn-text-soft">
              {loadingProvider === 'google' ? 'Connecting…' : isCompleting ? 'Saving…' : 'Continue with Google'}
            </Text>
          </Pressable>
        </View>
      </View>

      <View className="items-center px-9 pb-13">
        <Text className="text-center font-serif-regular-italic text-[20px] leading-[29px] text-obn-muted">
          "A steady practice changes the way the path appears."
        </Text>
      </View>
    </OnboardingNewScreen>
  );
}
