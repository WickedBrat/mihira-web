import React from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { OnboardingDevBackButton } from '@/features/onboarding/OnboardingDevBackButton';
import { GlowBackdrop } from './GlowBackdrop';

interface ScreenProps {
  children: React.ReactNode;
  glow?: 'top' | 'center' | 'bottom';
  glowIntensity?: number;
}

/**
 * keyboardVerticalOffset for a KeyboardAvoidingView inside this screen: it measures itself from the
 * safe area's top edge, so on Android it comes up short by the status bar's height.
 */
export function useKeyboardOffset(): number {
  const { top } = useSafeAreaInsets();
  return Platform.OS === 'android' ? top : 0;
}

/** Shared screen shell for onboarding-new: dark bg, warm glow, dev back button — no progress bar (the HTML mock has none). */
export function OnboardingNewScreen({ children, glow = 'top', glowIntensity = 0.3 }: ScreenProps) {
  return (
    <SafeAreaView className="flex-1 bg-obn-bg">
      <OnboardingDevBackButton />
      <GlowBackdrop variant={glow} intensity={glowIntensity} />
      <View className="flex-1">{children}</View>
    </SafeAreaView>
  );
}
