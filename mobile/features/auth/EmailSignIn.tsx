// Email sign-in: enter an email, get a one-time code, enter the code.
// tone 'app' uses the main theme (sheets), 'onboarding' the warm obn-* palette.
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { Mail } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme-context';
import { normalizeCode, useEmailSignIn } from './useEmailSignIn';

interface Props {
  onSuccess?: () => void;
  tone?: 'app' | 'onboarding';
  /** Disables the form while another sign-in is running. */
  isDisabled?: boolean;
  /** Called when a send or verify starts or ends, so callers can disable their other buttons. */
  onBusyChange?: (busy: boolean) => void;
}

export function EmailSignIn({ onSuccess, tone = 'app', isDisabled = false, onBusyChange }: Props) {
  const { colors } = useTheme();
  const isOnboarding = tone === 'onboarding';
  const { stage, email, setEmail, sendCode, verifyCode, changeEmail, isSending, isVerifying, isBusy, error, isOffline } =
    useEmailSignIn(onSuccess);
  const [code, setCode] = useState('');
  // The email field opens on tap, so the sheet starts as a short list of buttons.
  const [isExpanded, setIsExpanded] = useState(false);

  const disabled = isDisabled || isOffline || isBusy;

  const run = async (task: () => Promise<boolean>) => {
    onBusyChange?.(true);
    try {
      return await task();
    } finally {
      onBusyChange?.(false);
    }
  };

  const inputClass = isOnboarding
    ? 'rounded-full border border-obn-card-border bg-obn-card px-6 py-4 font-manrope-bold text-[17px] text-obn-text-soft'
    : 'rounded-2xl border border-black/[0.07] bg-surface-container-low px-4 py-4 font-body text-base text-on-surface dark:border-white/[0.07]';
  const placeholderColor = isOnboarding ? 'rgba(242,234,217,0.35)' : `${colors.onSurfaceVariant}B8`;
  const buttonClass = isOnboarding
    ? 'flex-row items-center justify-center gap-2.5 rounded-full border border-obn-card-border bg-obn-card px-6 py-4'
    : 'flex-row items-center gap-3.5 rounded-2xl border border-black/[0.07] bg-surface-container-low px-4 py-4 dark:border-white/[0.07]';
  const buttonTextClass = isOnboarding
    ? 'font-manrope-bold text-[17px] text-obn-text-soft'
    : 'flex-1 font-body-medium text-base text-on-surface';
  const noteClass = isOnboarding
    ? 'text-center font-body text-[13px] leading-5 text-obn-muted'
    : 'font-body text-[13px] leading-5 text-on-surface-variant';
  const linkClass = isOnboarding ? 'font-body text-[13px] text-obn-text-soft underline' : 'font-body text-[13px] text-on-surface underline';
  const spinnerColor = isOnboarding ? '#F2EAD9' : colors.onSurface;

  const icon = isOnboarding ? null : (
    <View className="h-8 w-8 items-center justify-center rounded-lg bg-black/[0.06] dark:bg-white/[0.06]">
      <Mail size={20} color={colors.onSurface} />
    </View>
  );

  if (stage === 'email' && !isExpanded) {
    return (
      <Pressable
        onPress={() => setIsExpanded(true)}
        disabled={isDisabled || isOffline}
        className={`${buttonClass} ${isDisabled || isOffline ? 'opacity-60' : ''}`}
        style={({ pressed }) => pressed && { opacity: 0.7 }}
        accessibilityRole="button"
        testID="email-signin-start"
      >
        {icon}
        <Text className={buttonTextClass}>Continue with email</Text>
        {!isOnboarding ? <View className="w-5" /> : null}
      </Pressable>
    );
  }

  if (stage === 'email') {
    const submit = () => void run(() => sendCode(email));
    return (
      <View className="gap-3" testID="email-signin">
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          placeholderTextColor={placeholderColor}
          selectionColor={isOnboarding ? undefined : colors.primary}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="send"
          onSubmitEditing={submit}
          editable={!disabled}
          autoFocus
          accessibilityLabel="Email address"
          className={`${inputClass} ${isOnboarding ? 'text-center' : ''}`}
        />
        <Pressable
          onPress={submit}
          disabled={disabled}
          className={`${buttonClass} ${disabled ? 'opacity-60' : ''}`}
          style={({ pressed }) => pressed && { opacity: 0.7 }}
          accessibilityRole="button"
        >
          {icon}
          <Text className={buttonTextClass}>{isSending ? 'Sending code…' : 'Send sign-in code'}</Text>
          {!isOnboarding ? (isSending ? <ActivityIndicator size="small" color={spinnerColor} /> : <View className="w-5" />) : null}
        </Pressable>
        {error ? <Text className={noteClass}>{error}</Text> : null}
      </View>
    );
  }

  const submitCode = () => void run(() => verifyCode(code));
  return (
    <View className="gap-3" testID="email-code">
      <Text className={noteClass}>
        We sent a code to {email}. Enter it here, or tap the link in that email on this phone.
      </Text>
      <TextInput
        value={code}
        onChangeText={(value) => setCode(normalizeCode(value))}
        placeholder="Code"
        placeholderTextColor={placeholderColor}
        selectionColor={isOnboarding ? undefined : colors.primary}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        returnKeyType="done"
        onSubmitEditing={submitCode}
        editable={!disabled}
        autoFocus
        accessibilityLabel="Sign-in code"
        className={`${inputClass} text-center tracking-[4px]`}
      />
      <Pressable
        onPress={submitCode}
        disabled={disabled}
        className={`${buttonClass} ${disabled ? 'opacity-60' : ''}`}
        style={({ pressed }) => pressed && { opacity: 0.7 }}
        accessibilityRole="button"
      >
        {icon}
        <Text className={buttonTextClass}>{isVerifying ? 'Signing in…' : 'Sign in'}</Text>
        {!isOnboarding ? (isVerifying ? <ActivityIndicator size="small" color={spinnerColor} /> : <View className="w-5" />) : null}
      </Pressable>
      {error ? <Text className={noteClass}>{error}</Text> : null}
      <View className={`flex-row gap-5 ${isOnboarding ? 'justify-center' : ''}`}>
        <Pressable onPress={() => void run(() => sendCode(email))} disabled={disabled} accessibilityRole="button">
          <Text className={linkClass}>Send a new code</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setCode('');
            changeEmail();
          }}
          disabled={isBusy}
          accessibilityRole="button"
        >
          <Text className={linkClass}>Use another email</Text>
        </Pressable>
      </View>
    </View>
  );
}
