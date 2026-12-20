import React, { useState } from 'react';
import {
  Pressable,
  View,
} from 'react-native';
import { Text } from '@/components/ui/Text';
import { X } from 'lucide-react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { OAuthButton } from '@/features/auth/OAuthButton';
import { useTheme } from '@/lib/theme-context';
import { OfflineNotice } from '@/components/ui/OfflineNotice';
import { SHOW_APPLE_SIGN_IN, SIGN_IN_OFFLINE_MESSAGE } from '@/features/auth/useSignIn';
import { EmailSignIn } from '@/features/auth/EmailSignIn';

interface ProfileAuthSheetProps {
  visible: boolean;
  onClose: () => void;
  onSignInWithGoogle: () => void | Promise<void> | Promise<boolean>;
  onSignInWithApple: () => void | Promise<void> | Promise<boolean>;
  isLoading: boolean;
  /** Sign-in needs the network. */
  isOffline?: boolean;
  loadingProvider: 'google' | 'apple' | null;
  /** Called after an email sign-in succeeds. */
  onEmailSignedIn?: () => void;
}

export function ProfileAuthSheet({
  visible,
  onClose,
  onSignInWithGoogle,
  onSignInWithApple,
  isLoading,
  loadingProvider,
  isOffline = false,
  onEmailSignedIn,
}: ProfileAuthSheetProps) {
  const { colors } = useTheme();
  const [isEmailBusy, setIsEmailBusy] = useState(false);
  const oauthDisabled = isLoading || isOffline || isEmailBusy;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      sheetStyle={{ borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingBottom: 30 }}
    >
      <View className="mb-[22px] flex-row items-start justify-between gap-3">
        <View>
          <Text className="mb-1 font-headline text-2xl tracking-[-0.4px] text-on-surface">Sign in</Text>
          <Text className="max-w-[220px] font-body text-sm leading-[21px] text-on-surface-variant">
            Save your profile, sync your chart, and keep your guidance across devices.
          </Text>
        </View>
        <Pressable
          className="h-9 w-9 items-center justify-center rounded-full border border-outline-variant/20 bg-surface-container-low"
          onPress={onClose}
        >
          <X size={18} color={colors.onSurfaceVariant} />
        </Pressable>
      </View>

      <View className="gap-3">
        {isOffline ? <OfflineNotice message={SIGN_IN_OFFLINE_MESSAGE} /> : null}
        {SHOW_APPLE_SIGN_IN ? (
          <OAuthButton
            provider="apple"
            onPress={() => void onSignInWithApple()}
            isDisabled={oauthDisabled}
            isLoading={loadingProvider === 'apple'}
          />
        ) : null}
        <OAuthButton
          provider="google"
          onPress={() => void onSignInWithGoogle()}
          isDisabled={oauthDisabled}
          isLoading={loadingProvider === 'google'}
        />
        <EmailSignIn onSuccess={onEmailSignedIn} isDisabled={isLoading} onBusyChange={setIsEmailBusy} />
      </View>
    </BottomSheet>
  );
}
