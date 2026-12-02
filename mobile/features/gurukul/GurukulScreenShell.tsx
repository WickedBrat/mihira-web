// Shared Gurukul layout: hero image at the top and a rounded panel that overlaps it and scrolls
// over it.

import React, { useState } from 'react';
import { Image, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { router } from 'expo-router';
import { Text } from '@/components/ui/Text';
import { layout } from '@/lib/theme';
import { useTheme } from '@/lib/theme-context';

export const GURUKUL_HERO_URI = 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/gurukul_coming_soon.webp';

export function useGurukulPalette() {
  const { colors, isDark } = useTheme();
  return {
    colors,
    isDark,
    panel: isDark ? '#15110d' : colors.surface,
    badge: isDark ? '#e8b25b' : '#a56a18',
    body: isDark ? 'rgba(255,244,226,0.76)' : colors.onSurfaceVariant,
    gold: isDark ? 'rgba(212,175,55,0.95)' : '#8a6410',
    goldTint: isDark ? 'rgba(242,206,173,0.08)' : 'rgba(165,106,24,0.07)',
    goldBorder: isDark ? 'rgba(212,175,55,0.16)' : 'rgba(165,106,24,0.18)',
  };
}

interface Props {
  children: React.ReactNode;
  /** Shows a back button over the hero. */
  showBack?: boolean;
  /** Smaller hero for inner screens. */
  compact?: boolean;
  /** Extra space under the content (the tab screen leaves room for the tab bar). */
  bottomInset?: number;
  testID?: string;
  /** Sheets and other full-screen layers: rendered outside the scrolling panel. */
  overlay?: React.ReactNode;
}

export function GurukulScreenShell({ children, showBack, compact, bottomInset = 32, testID, overlay }: Props) {
  const { panel } = useGurukulPalette();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const heroHeight = compact
    ? Math.min(Math.max(height * 0.22, 180), 230)
    : Math.min(Math.max(height * 0.32, 260), 340);
  const sheetOverlap = 30;
  // Once the panel reaches the status bar, put a panel-coloured strip behind it so text scrolling
  // up doesn't run under the clock.
  const [coverStatusBar, setCoverStatusBar] = useState(false);
  const panelTop = heroHeight - sheetOverlap;

  return (
    <View className="flex-1 bg-surface" testID={testID}>
      <View className="absolute inset-x-0 top-0 overflow-hidden" style={{ height: heroHeight }}>
        <Image
          source={{ uri: GURUKUL_HERO_URI }}
          className="absolute"
          resizeMode="cover"
          style={{ top: -36, backgroundColor: 'black', height: heroHeight + 56, width: '100%', transform: [{ scale: 1.02 }] }}
        />
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingTop: panelTop, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(e) => {
          const next = e.nativeEvent.contentOffset.y >= panelTop - insets.top;
          if (next !== coverStatusBar) setCoverStatusBar(next);
        }}
      >
        <View
          className="flex-1 rounded-t-[34px]"
          style={{
            backgroundColor: panel,
            paddingHorizontal: layout.screenPaddingX,
            paddingTop: 24,
            paddingBottom: insets.bottom + bottomInset,
          }}
        >
          {children}
        </View>
      </ScrollView>

      {coverStatusBar ? (
        <View pointerEvents="none" className="absolute inset-x-0 top-0" style={{ height: insets.top, backgroundColor: panel }} />
      ) : null}

      {showBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/gurukul'))}
          className="absolute left-4 h-10 w-10 items-center justify-center rounded-full bg-black/40 active:opacity-70"
          style={{ top: insets.top + 8 }}
        >
          <ChevronLeft size={22} color="#fff7ed" />
        </Pressable>
      ) : null}
      {overlay}
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  const { badge } = useGurukulPalette();
  return (
    <Text className="mb-3 mt-8 font-label text-[11px] uppercase tracking-[2px]" style={{ color: badge }}>
      {children}
    </Text>
  );
}
