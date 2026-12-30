import React, { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { Text } from '@/components/ui/Text';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { AppBlurView } from '@/components/ui/AppBlurView';
import { DailyIcon } from '@/components/ui/DailyIcon';
import { GuidanceIcon } from '@/components/ui/GuidanceIcon';
import { MuhuratIcon } from '@/components/ui/MuhuratIcon';
import { GurukulIcon } from '@/components/ui/GurukulIcon';
import { ProfileIcon } from '@/components/ui/ProfileIcon';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { hapticLight } from '@/lib/haptics';
import { useIsSheetOpen } from '@/lib/openSheets';
import { useTabBarInset } from '@/lib/tabBarInset';
import { useTheme } from '@/lib/theme-context';

type TabName = 'index' | 'ask' | 'gurukul' | 'muhurat' | 'profile';
type IconRenderer = (options: { color: string; isFocused: boolean }) => React.ReactNode;
type TabConfig = {
  iconOffsetY?: number;
  label: string;
  renderIcon: IconRenderer;
};

const SELECTOR_HORIZONTAL_INSET = 2;
const SELECTOR_VERTICAL_INSET = 3;
const TAB_HORIZONTAL_PADDING = 4;
const TAB_CONTENT_TOP_PADDING = 5;
const TAB_CONTENT_BOTTOM_PADDING = 6;
const ICON_RAIL_HEIGHT = 24;
const LABEL_RAIL_HEIGHT = 13;
const ICON_LABEL_GAP = 3;
const SPRING = {
  damping: 22,
  stiffness: 240,
  mass: 0.85,
};

const barShadow = {
  shadowColor: '#000',
  shadowOpacity: 0.22,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 10 },
  elevation: 12,
};

const selectorShadow = {
  shadowColor: '#000',
  shadowOpacity: 0.08,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
};

const TAB_CONFIG: Record<TabName, TabConfig> = {
  index: {
    iconOffsetY: 0,
    label: 'Daily',
    renderIcon: ({ color }) => (
      <DailyIcon size={20} color={color} />
    ),
  },
  ask: {
    iconOffsetY: -0.5,
    label: 'Guidance',
    renderIcon: ({ color }) => (
      <GuidanceIcon size={26} color={color} />
    ),
  },
  gurukul: {
    iconOffsetY: 0,
    label: 'Gurukul',
    renderIcon: ({ color }) => (
      <GurukulIcon size={34} color={color} />
    ),
  },
  muhurat: {
    iconOffsetY: -0.5,
    label: 'Sacred Timing',
    renderIcon: ({ color }) => <MuhuratIcon size={32} color={color} />,
  },
  profile: {
    iconOffsetY: 0,
    label: 'You',
    renderIcon: ({ color }) => (
      <ProfileIcon size={20} color={color} />
    ),
  },
};

export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const [tabLayouts, setTabLayouts] = useState<Record<string, { x: number; width: number }>>({});
  const selectorX = useSharedValue(0);
  const selectorW = useSharedValue(0);
  const { colors, isDark } = useTheme();
  const tabBarInset = useTabBarInset();
  const isSheetOpen = useIsSheetOpen();

  const tabs = state.routes.filter(
    (route): route is typeof route & { name: TabName } => route.name in TAB_CONFIG,
  );
  const activeRouteKey = state.routes[state.index]?.key;
  const activeIndex = Math.max(
    tabs.findIndex((route) => route.key === activeRouteKey),
    0
  );
  // Tabs are sized to their content (long labels like "Sacred Timing" get more
  // room, so every label renders at full size with equal gaps between tabs).
  // The pill follows the measured position and width of the active tab.
  const activeKey = tabs[activeIndex]?.key;
  const activeLayout = activeKey ? tabLayouts[activeKey] : undefined;
  const hasSelector = Boolean(activeLayout);

  useEffect(() => {
    if (!activeLayout) return;
    const x = activeLayout.x + SELECTOR_HORIZONTAL_INSET;
    const w = Math.max(0, activeLayout.width - SELECTOR_HORIZONTAL_INSET * 2);
    if (selectorW.value === 0) {
      // First placement: jump into position instead of sliding in from 0.
      selectorX.value = x;
      selectorW.value = w;
    } else {
      selectorX.value = withSpring(x, SPRING);
      selectorW.value = withSpring(w, SPRING);
    }
  }, [activeLayout, selectorW, selectorX]);

  const selectorStyle = useAnimatedStyle(() => ({
    width: selectorW.value,
    transform: [{ translateX: selectorX.value }],
  }));

  const barStyle = useAnimatedStyle(() => ({
    opacity: withTiming(isSheetOpen ? 0 : 1, { duration: 160 }),
  }));

  const handleTabLayout = (key: string) => (event: LayoutChangeEvent) => {
    const { x, width } = event.nativeEvent.layout;
    setTabLayouts((prev) =>
      prev[key]?.x === x && prev[key]?.width === width ? prev : { ...prev, [key]: { x, width } },
    );
  };

  const inactiveColor = isDark ? 'rgba(255,247,237,0.62)' : 'rgba(26,20,16,0.58)';

  return (
    <Animated.View
      testID="tab-bar"
      pointerEvents={isSheetOpen ? 'none' : 'box-none'}
      accessibilityElementsHidden={isSheetOpen}
      importantForAccessibility={isSheetOpen ? 'no-hide-descendants' : 'auto'}
      className="absolute left-0 right-0 z-[100] items-center"
      style={[{ bottom: 10 + tabBarInset }, barStyle]}
    >
      <View
        className="w-[94%] max-w-[600px] min-h-[72px] overflow-hidden rounded-full border border-black/[0.10] bg-[rgba(250,247,242,0.14)] p-1 dark:border-white/[0.10] dark:bg-[rgba(18,18,22,0.16)]"
        style={barShadow}
      >
        {Platform.OS === 'android' ? (
          // expo-blur doesn't blur on Android without a blurTarget, so page text showed through.
          <View
            testID="tab-bar-solid-background"
            className="absolute inset-0"
            style={{ backgroundColor: isDark ? 'rgba(24,24,28,0.97)' : 'rgba(250,247,242,0.97)' }}
          />
        ) : (
          <AppBlurView intensity={58} tint={isDark ? 'dark' : 'light'} className="absolute inset-0" />
        )}
        <View className="absolute inset-0 bg-black/[0.015] dark:bg-white/[0.015]" />

        <View className="mx-1 flex-1 flex-row">
          {hasSelector ? (
            <Animated.View
              pointerEvents="none"
              className="absolute overflow-hidden rounded-[26px] border border-black/[0.08] bg-black/[0.04] dark:border-white/[0.08] dark:bg-white/[0.035]"
              style={[
                selectorShadow,
                {
                  left: 0,
                  top: SELECTOR_VERTICAL_INSET,
                  bottom: SELECTOR_VERTICAL_INSET,
                },
                selectorStyle,
              ]}
            >
              <View className="absolute inset-0 bg-black/[0.02] dark:bg-white/[0.02]" />
            </Animated.View>
          ) : null}
          {tabs.map((route) => {
            const isFocused = route.key === activeRouteKey;
            const tabConfig = TAB_CONFIG[route.name];
            const iconColor = isFocused
              ? colors.secondaryFixed
              : inactiveColor;

            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: isFocused }}
                key={route.key}
                onLayout={handleTabLayout(route.key)}
                onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
                onPress={() => {
                  hapticLight();
                  const event = emitter.emit({
                    canPreventDefault: true,
                    target: route.key,
                    type: 'tabPress',
                  });

                  if (!isFocused && !event.defaultPrevented) {
                    navigateToTab(route.key);
                  }
                }}
                className="z-[1] min-h-[58px] shrink grow basis-auto items-center justify-center"
                style={({ pressed }) => pressed && { opacity: 0.84 }}
              >
                <View
                  className="flex-1 items-center justify-center"
                  style={{
                    paddingBottom: TAB_CONTENT_BOTTOM_PADDING,
                    paddingHorizontal: TAB_HORIZONTAL_PADDING,
                    paddingTop: TAB_CONTENT_TOP_PADDING,
                  }}
                >
                  <View
                    className="self-stretch items-center justify-center"
                    style={{ height: ICON_RAIL_HEIGHT }}
                  >
                    <View style={{ transform: [{ translateY: tabConfig.iconOffsetY ?? 0 }] }}>
                      {tabConfig.renderIcon({ color: iconColor, isFocused })}
                    </View>
                  </View>
                  <View
                    className="self-stretch items-center justify-center"
                    style={{ height: LABEL_RAIL_HEIGHT, marginTop: ICON_LABEL_GAP }}
                  >
                    <Text
                      className="text-center font-label text-[11px] leading-[13px] tracking-[0.1px]"
                      style={{ color: iconColor }}
                      numberOfLines={1}
                    >
                      {tabConfig.label}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Animated.View>
  );
}
