// app/sacred-day/[id].tsx
import React, { useEffect } from 'react';
import {
  View,
  Image,
  ScrollView,
  Pressable,
  Dimensions,
} from 'react-native';
import { Text } from '@/components/ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { AppBlurView } from '@/components/ui/AppBlurView';
import { useLocalSearchParams, router } from 'expo-router';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { ChevronLeft, Sparkles } from 'lucide-react-native';
import { ConstellationLoader } from '@/components/ui/ConstellationLoader';
import { hapticLight } from '@/lib/haptics';
import { analytics } from '@/lib/analytics';
import { layout } from '@/lib/theme';
import { useCalendarEventById } from '@/features/daily/useCalendarEvents';
import { getCalendarImageUri } from '@/features/daily/calendarImageUrl';
import { ErrorState } from '@/components/ui/ErrorState';
import { useIsOffline } from '@/lib/connectivity';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const IMAGE_CLEAR_HEIGHT = SCREEN_HEIGHT * 0.48;

const ACCENT_COLOR = '#e8a020';

export default function SacredDayDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Hand-entered rows have numeric ids; festival-engine days have ids like "diwali-2026-11-08".
  const eventId = !id ? null : /^\d+$/.test(id) ? parseInt(id, 10) : id;
  const { event: day, isLoading, error, retry } = useCalendarEventById(eventId);
  const isOffline = useIsOffline();
  const loadedDayId = day && !error ? String(day.id) : null;
  useEffect(() => {
    if (loadedDayId) analytics.sacredDayViewed({ sacred_day_id: loadedDayId });
  }, [loadedDayId]);

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-[#0a0a0a]">
        <View className="flex-1 items-center justify-center gap-4">
          <ConstellationLoader
            size={180}
            message="Gathering the sacred details…"
            messageStyle={{ color: 'rgba(255,255,255,0.7)' }}
          />
        </View>
      </SafeAreaView>
    );
  }

  if ((!day || error) && isOffline) {
    // Days opened before are saved on the phone; this one isn't.
    return (
      <SafeAreaView className="flex-1 bg-[#0a0a0a]">
        <View className="flex-1 items-center justify-center px-8">
          <ErrorState
            kind="offline"
            message="This sacred day isn’t saved on your phone yet. Connect once to open it."
            onRetry={retry}
            secondaryAction={{ label: 'Go back', onPress: () => router.back() }}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (!day || error) {
    return (
      <SafeAreaView className="flex-1 bg-[#0a0a0a]">
        <View className="flex-1 items-center justify-center gap-4">
          <Text className="font-body text-base text-on-surface-variant">Sacred day not found.</Text>
          <Pressable onPress={() => router.back()} className="flex-row items-center gap-1.5 rounded-full bg-surface-container-low px-4 py-2.5">
            <ChevronLeft size={20} color="#fff" />
            <Text className="font-label text-sm text-on-surface">Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const rituals = day.rituals ?? [];
  const tag = day.tag ?? 'Sacred Day';
  const imageUri = getCalendarImageUri(day.image_url);

  return (
    <View className="flex-1 bg-[#0a0a0a]">
      {/* Full-screen fixed background image */}
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          className="absolute inset-0 h-full w-full"
          resizeMode="cover"
        />
      ) : (
        <View className="absolute inset-0 h-full w-full" style={{ backgroundColor: `${ACCENT_COLOR}22` }} />
      )}

      {/* Subtle dark overlay */}
      <LinearGradient
        colors={['rgba(0,0,0,0.08)', 'rgba(0,0,0,0.18)', 'rgba(0,0,0,0.55)']}
        locations={[0, 0.45, 1]}
        className="absolute inset-0"
        pointerEvents="none"
      />

      {/* Back button */}
      <SafeAreaView
        edges={['top']}
        className="absolute left-0 right-0 top-0 z-10 pt-2"
        style={{ paddingHorizontal: layout.screenPaddingX }}
        pointerEvents="box-none"
      >
        <Pressable
          className="h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[rgba(14,14,14,0.50)]"
          onPress={() => { hapticLight(); router.back(); }}
        >
          <ChevronLeft size={18} color="#fff" />
        </Pressable>
      </SafeAreaView>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ height: IMAGE_CLEAR_HEIGHT }} />

        <AppBlurView
          intensity={55}
          tint="dark"
          className="overflow-hidden rounded-t-[28px] pb-[120px]"
          style={{ minHeight: SCREEN_HEIGHT * 0.6 }}
        >
          <View className="mx-8 mb-1.5 mt-2.5 h-px border-t" style={{ borderColor: `${ACCENT_COLOR}30` }} />

          <View className="gap-0 pt-5" style={{ paddingHorizontal: layout.screenPaddingX }}>
            {/* Tag */}
            <Animated.View
              entering={FadeInDown.delay(100).duration(500)}
              className="mb-3.5 flex-row items-center self-start rounded-full border px-3 py-[5px]"
              style={{ backgroundColor: `${ACCENT_COLOR}22`, borderColor: `${ACCENT_COLOR}44` }}
            >
              <Sparkles size={11} color={ACCENT_COLOR} />
              <Text className="font-label text-xs uppercase tracking-[1.4px]" style={{ color: ACCENT_COLOR }}>
                {tag.charAt(0).toUpperCase() + tag.slice(1)}
              </Text>
            </Animated.View>

            <Animated.Text entering={FadeInDown.delay(160).duration(500)} className="mb-2 font-headline-extra text-[37px] leading-10 tracking-[-0.8px] text-white">
              {day.title}
            </Animated.Text>
            {day.short_description ? (
              <Animated.Text entering={FadeInDown.delay(200).duration(500)} className="mb-7 font-body text-base leading-6 text-white/65">
                {day.short_description}
              </Animated.Text>
            ) : null}

            {/* Mantra block */}
            {day.mantra ? (
              <Animated.View
                entering={FadeInDown.delay(260).duration(500)}
                className="mb-8 items-center gap-2.5 overflow-hidden rounded-2xl border p-5"
                style={{ borderColor: `${ACCENT_COLOR}30` }}
              >
                <LinearGradient
                  colors={[`${ACCENT_COLOR}18`, `${ACCENT_COLOR}08`]}
                  className="absolute inset-0"
                />
                <Text className="text-center font-headline text-2xl tracking-[1px] text-white">{day.mantra}</Text>
              </Animated.View>
            ) : null}

            {/* Significance */}
            {day.significance ? (
              <Animated.View entering={FadeInDown.delay(320).duration(500)} className="mb-7 gap-3">
                <Text className="font-label text-[12px] uppercase tracking-[2.5px] text-secondary-fixed">Significance</Text>
                <Text className="font-body text-lg leading-6 text-white/80">{day.significance}</Text>
              </Animated.View>
            ) : null}

            {/* Rituals */}
            {rituals.length > 0 ? (
              <Animated.View entering={FadeInDown.delay(380).duration(500)} className="mb-7 gap-3">
                <Text className="font-label text-[12px] uppercase tracking-[2.5px] text-secondary-fixed">How to Observe</Text>
                <View className="gap-3">
                  {rituals.map((step, i) => (
                    <View key={i} className="flex-row items-start gap-3">
                      <View className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: ACCENT_COLOR }} />
                      <Text className="flex-1 font-body text-base leading-[24px] text-white/80">{step}</Text>
                    </View>
                  ))}
                </View>
              </Animated.View>
            ) : null}
          </View>
        </AppBlurView>
      </ScrollView>
    </View>
  );
}
