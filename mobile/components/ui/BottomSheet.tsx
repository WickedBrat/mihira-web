import React, { useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { AppBlurView } from '@/components/ui/AppBlurView';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useIsFocused } from 'expo-router';
import { useRegisterOpenSheet } from '@/lib/openSheets';
import { useTheme } from '@/lib/theme-context';

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  zIndex?: number;
  panEnabled?: boolean;
  /** Where a drag closes the sheet. Use 'handle' when the content scrolls, so the drag doesn't take the swipe. */
  dragFrom?: 'sheet' | 'handle';
  showHandle?: boolean;
  safeAreaEdges?: Edge[];
  sheetStyle?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

export function BottomSheet({
  visible,
  onClose,
  children,
  zIndex = 50,
  panEnabled = true,
  dragFrom = 'sheet',
  showHandle = true,
  safeAreaEdges = ['bottom'],
  sheetStyle,
  contentStyle,
}: BottomSheetProps) {
  const { height: windowHeight } = useWindowDimensions();
  const [isMounted, setIsMounted] = useState(visible);
  const translateY = useSharedValue(windowHeight);
  const measuredHeight = useSharedValue(windowHeight);
  const dragStartY = useSharedValue(0);
  const { colors, isDark } = useTheme();
  const isFocused = useIsFocused();
  useRegisterOpenSheet(isMounted && isFocused);

  useEffect(() => {
    if (visible) {
      setIsMounted(true);
      translateY.value = measuredHeight.value + 32;
      translateY.value = withSpring(0, { damping: 50, stiffness: 300 });
      return;
    }
    if (!isMounted) return;
    translateY.value = withTiming(measuredHeight.value + 32, { duration: 220 }, (finished) => {
      if (finished) runOnJS(setIsMounted)(false);
    });
  }, [isMounted, measuredHeight, translateY, visible]);

  const onSheetLayout = (event: LayoutChangeEvent) => {
    const nextHeight = event.nativeEvent.layout.height;
    measuredHeight.value = nextHeight;
    if (!visible) translateY.value = nextHeight + 32;
  };

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(panEnabled)
        .onBegin(() => { dragStartY.value = translateY.value; })
        .onUpdate((event) => {
          translateY.value = Math.max(0, dragStartY.value + event.translationY);
        })
        .onEnd((event) => {
          const shouldClose =
            translateY.value > measuredHeight.value * 0.32 || event.velocityY > 950;
          if (shouldClose) {
            runOnJS(onClose)();
            return;
          }
          translateY.value = withSpring(0, { damping: 22, stiffness: 220 });
        }),
    [dragStartY, measuredHeight, onClose, panEnabled, translateY]
  );

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateY.value,
      [0, measuredHeight.value + 32],
      [1, 0],
      Extrapolation.CLAMP
    ),
  }));

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!isMounted) return null;

  const handle = (
    <View className="-mt-3 mb-1 self-stretch items-center pb-3 pt-3">
      <View
        className="h-[3px] w-11 rounded-full"
        style={{ backgroundColor: `${colors.onSurfaceVariant}55` }}
      />
    </View>
  );

  const sheet = (
    <Animated.View
      onLayout={onSheetLayout}
      className="absolute bottom-0 left-0 right-0 overflow-hidden rounded-t-[28px] border border-black/[0.08] dark:border-white/[0.06]"
      style={[{ zIndex, maxHeight: windowHeight * 0.82 }, sheetAnimatedStyle, sheetStyle]}
    >
      <AppBlurView intensity={60} tint={isDark ? 'dark' : 'light'} className="absolute inset-0" />
      <View
        className="absolute inset-0"
        // Android has no blur here (see TabBar), so it needs a more solid background.
        style={{
          backgroundColor: isDark
            ? `rgba(19,19,19,${Platform.OS === 'android' ? 0.97 : 0.72})`
            : `rgba(250,247,242,${Platform.OS === 'android' ? 0.98 : 0.88})`,
        }}
      />
      <SafeAreaView className="flex-1 px-5 pb-6 pt-3" style={contentStyle} edges={safeAreaEdges}>
        {showHandle &&
          (panEnabled && dragFrom === 'handle' ? (
            <GestureDetector gesture={panGesture}>{handle}</GestureDetector>
          ) : (
            handle
          ))}
        {children}
      </SafeAreaView>
    </Animated.View>
  );

  return (
    <View pointerEvents="box-none" className="absolute inset-0">
      <Animated.View
        className="absolute inset-0 bg-black/45 dark:bg-black/[0.68]"
        style={[{ zIndex: zIndex - 1 }, backdropStyle]}
      >
        <Pressable className="absolute inset-0" onPress={onClose} />
      </Animated.View>
      {panEnabled && dragFrom === 'sheet' ? <GestureDetector gesture={panGesture}>{sheet}</GestureDetector> : sheet}
    </View>
  );
}
