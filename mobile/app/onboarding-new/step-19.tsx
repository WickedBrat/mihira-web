// S19: The Closed Door — Gurukul
import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { router } from 'expo-router';
import { BookOpenIcon } from 'lucide-react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { OnboardingNewScreen } from '@/features/onboarding-new/Screen';
import { PrimaryButton, ScreenLabel } from '@/features/onboarding-new/PrimaryButton';
import { getOnboardingNewData, getVow } from '@/lib/onboardingNewStore';

export default function OnboardingNewS19() {
  const vow = getVow(getOnboardingNewData().vow);

  function proceed() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/onboarding-new/step-20');
  }

  return (
    <OnboardingNewScreen glow="bottom" glowIntensity={0.3}>
      <View className="flex-1 items-center justify-center gap-8 px-8">
        <Animated.View entering={FadeInDown.duration(500)} className="max-w-[300px] items-center gap-2">
          <ScreenLabel>What your vow opens</ScreenLabel>
          <Text className="text-center font-serif-medium text-[33px] leading-[41px] text-obn-text">
            Gurukul is open to you now. Keeping your vow opens more.
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(500)} className="w-full max-w-[320px] items-center gap-3.5 rounded-[26px] border border-obn-card-border bg-obn-card px-7 py-8">
          <BookOpenIcon size={26} color="#E8A33D" />
          <Text className="font-serif-semibold text-[31px] text-obn-text">Gurukul</Text>
          <Text className="text-center font-manrope text-[15px] leading-[23px] text-obn-muted">
            Courses on relationships, leadership, money and food, drawn from scripture, open from today. Keep your {vow.short} season and a special badge and an extra course, The Steady Mind, are yours.
          </Text>
          <View className="rounded-full border border-obn-gold-border px-[18px] py-2">
            <Text className="font-manrope-bold text-[12px] uppercase tracking-[1.5px] text-obn-gold">Extras open with a kept vow</Text>
          </View>
        </Animated.View>

        <Text className="max-w-[300px] text-center font-manrope text-[14px] leading-[22px] text-obn-muted-dim">
          There's no key to buy. Your first lessons are free; the vow you just made is what opens the extras.
        </Text>
      </View>

      <Animated.View entering={FadeInUp.delay(500).duration(500)} className="items-center px-8 pb-11">
        <PrimaryButton label="Continue →" onPress={proceed} />
      </Animated.View>
    </OnboardingNewScreen>
  );
}
