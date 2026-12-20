// Shown when a lesson isn't open yet (replaces the Plus paywall; F7 decisions 7 and 8):
//   signin: continuing past a course's first lesson, and keeping badges, needs sign-in
//   vow:    the extra course opens when a streak reaches 7 days (still called "vow" in the data)
//   order:  lessons in a course are taken in order

import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Lock, X } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { OAuthButton } from '@/features/auth/OAuthButton';
import { SHOW_APPLE_SIGN_IN, SIGN_IN_OFFLINE_MESSAGE, useSignIn } from '@/features/auth/useSignIn';
import { EmailSignIn } from '@/features/auth/EmailSignIn';
import { OfflineNotice } from '@/components/ui/OfflineNotice';
import { useTheme } from '@/lib/theme-context';
import type { LockReason } from '@/features/gurukul/access';

interface Props {
  reason: LockReason | null;
  lessonTitle?: string;
  onClose: () => void;
}

const COPY: Record<LockReason, { title: (lesson?: string) => string; body: string }> = {
  signin: {
    title: () => 'Sign in to continue',
    body: 'The first lesson of every course is free. Sign in to keep going and to keep the badges you earn. Anything you did before signing in moves into your account.',
  },
  vow: {
    title: () => 'Opens with a 7-day streak',
    body: 'The Steady Mind opens when any of your streaks (Daily alignment, Guidance or Gurukul) reaches 7 days. One missed day a week is forgiven. The course and a special badge are yours for good.',
  },
  order: {
    title: (lesson) => (lesson ? `“${lesson}” comes later` : 'Take the lessons in order'),
    body: 'Lessons in a course build on each other. Finish the one before it first.',
  },
};

export function GurukulAccessSheet({ reason, lessonTitle, onClose }: Props) {
  const { colors } = useTheme();
  const { signInWithGoogle, signInWithApple, isLoading, loadingProvider, isOffline } = useSignIn(onClose);
  const [isEmailBusy, setIsEmailBusy] = useState(false);
  const oauthDisabled = isLoading || isOffline || isEmailBusy;
  const copy = reason ? COPY[reason] : null;

  return (
    <BottomSheet visible={reason !== null} onClose={onClose} sheetStyle={{ borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingBottom: 30 }}>
      <View className="mb-5 flex-row items-center justify-between">
        <View className="h-11 w-11 items-center justify-center rounded-full border border-[rgba(255,149,0,0.13)] bg-[rgba(255,149,0,0.09)]">
          <Lock size={20} color={colors.secondaryFixed} />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          className="h-9 w-9 items-center justify-center rounded-full border border-outline-variant/20 bg-surface-container-low"
          onPress={onClose}
        >
          <X size={18} color={colors.onSurfaceVariant} />
        </Pressable>
      </View>
      {copy ? (
        <>
          <Text className="mb-2.5 font-headline text-2xl tracking-[-0.3px] text-on-surface">{copy.title(lessonTitle)}</Text>
          <Text className="mb-6 font-body text-sm leading-[23px] text-on-surface-variant">{copy.body}</Text>
        </>
      ) : null}
      {reason === 'signin' ? (
        <View className="gap-3" testID="gurukul-signin">
          {isOffline ? <OfflineNotice message={SIGN_IN_OFFLINE_MESSAGE} /> : null}
          {SHOW_APPLE_SIGN_IN ? (
            <OAuthButton provider="apple" onPress={() => void signInWithApple()} isDisabled={oauthDisabled} isLoading={loadingProvider === 'apple'} />
          ) : null}
          <OAuthButton provider="google" onPress={() => void signInWithGoogle()} isDisabled={oauthDisabled} isLoading={loadingProvider === 'google'} />
          <EmailSignIn onSuccess={onClose} isDisabled={isLoading} onBusyChange={setIsEmailBusy} />
        </View>
      ) : (
        <Pressable className="items-center py-2.5" onPress={onClose}>
          <Text className="font-body text-sm text-on-surface-variant">Got it</Text>
        </Pressable>
      )}
    </BottomSheet>
  );
}
