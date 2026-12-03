// S21: Book of You — Open Spread
import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { router } from 'expo-router';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { OnboardingNewScreen } from '@/features/onboarding-new/Screen';
import { PrimaryButton, ScreenLabel } from '@/features/onboarding-new/PrimaryButton';
import { getFallbackChart, getFirstSelectedAche, getOnboardingNewData, getVow } from '@/lib/onboardingNewStore';

const RESERVED_CHAPTER_SLOTS = Array.from({ length: 19 });

export default function OnboardingNewS21() {
  const stored = getOnboardingNewData();
  const name = stored.name || 'friend';
  const ache = getFirstSelectedAche(stored);
  const vow = getVow(stored.vow);
  const chart = stored.chart ?? getFallbackChart();

  function proceed() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/onboarding-new/step-22');
  }

  return (
    <OnboardingNewScreen>
      <View className="flex-1 items-center gap-6 px-7 pt-10">
        <Animated.View entering={FadeInDown.duration(500)} className="items-center gap-2">
          <ScreenLabel>The Book of You</ScreenLabel>
          <Text className="text-center font-serif-medium text-[33px] leading-[41px] text-obn-text">
            Chapter one is already written.
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(500)} style={{ width: '100%', maxWidth: 340 }}>
          <View className="flex-row gap-0.5">
          <View className="flex-1 gap-3.5 rounded-l-2xl rounded-r border border-obn-gold-border-soft bg-obn-gold-dim px-4 py-5">
            <Text className="font-manrope-bold text-[10px] uppercase tracking-[2px] text-obn-gold">Chapter one</Text>
            <View className="gap-2.5">
              <View>
                <Text className="font-manrope-bold text-[11px] tracking-[1.5px] text-obn-muted-dim">NAME</Text>
                <Text className="font-serif-medium text-[19px] text-obn-text">{name}</Text>
              </View>
              <View>
                <Text className="font-manrope-bold text-[11px] tracking-[1.5px] text-obn-muted-dim">CARRYING</Text>
                <Text className="font-serif-medium text-[19px] text-obn-text">{ache.title}</Text>
              </View>
              <View>
                <Text className="font-manrope-bold text-[11px] tracking-[1.5px] text-obn-muted-dim">BORN UNDER</Text>
                <Text className="font-serif-medium text-[19px] text-obn-text">{chart.nakshatra}</Text>
              </View>
              <View>
                <Text className="font-manrope-bold text-[11px] tracking-[1.5px] text-obn-muted-dim">VOW</Text>
                <Text className="font-serif-medium text-[19px] text-obn-text">{vow.name} · {vow.min} days</Text>
              </View>
            </View>
          </View>

          <View className="flex-1 gap-3.5 rounded-r-2xl rounded-l border border-obn-card-border bg-obn-card px-4 py-5">
            <Text className="font-manrope-bold text-[10px] uppercase tracking-[2px] text-obn-muted-dim">Chapter two — reserved</Text>
            <View className="gap-3">
              {Array.from({ length: 7 }).map((_, i) => (
                <View key={i} className="h-px bg-white/10" />
              ))}
            </View>
            <Text className="mt-auto font-serif-regular-italic text-[14px] text-obn-muted-dim">tomorrow, after your window</Text>
          </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(350).duration(500)}>
          <Text className="text-center font-manrope text-[15px] leading-[23px] text-obn-muted">
            This is chapter one. <Text className="font-manrope-bold text-obn-gold">Many more chapters</Text> are already reserved for the rhythm you just chose.
          </Text>
        </Animated.View>

        <View className="w-full max-w-[320px] flex-row flex-wrap justify-center gap-1.5">
          {RESERVED_CHAPTER_SLOTS.map((_, i) => (
            <View key={i} className="h-8 w-[26px] items-center justify-center rounded border border-obn-card-border" />
          ))}
        </View>
      </View>

      <Animated.View entering={FadeInUp.delay(500).duration(500)} className="items-center px-8 pb-11">
        <PrimaryButton label="Keep my book →" onPress={proceed} />
      </Animated.View>
    </OnboardingNewScreen>
  );
}
