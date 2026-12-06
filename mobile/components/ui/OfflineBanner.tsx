// components/ui/OfflineBanner.tsx
// A slim "You're offline" pill at the top of every screen while the phone is offline. Screens keep
// showing what is saved on the phone; tapping the pill checks the connection again.
import React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePathname } from 'expo-router';
import { WifiOff } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { useConnectivityStatus } from '@/lib/connectivity';
import { useTheme } from '@/lib/theme-context';
import { OBN_GOLD } from '@/features/onboarding-new/styles';

export const OFFLINE_BANNER_TEXT = 'You’re offline: showing saved content';

export function OfflineBanner() {
  const { status, isChecking, recheck } = useConnectivityStatus();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { colors } = useTheme();
  if (status !== 'offline') return null;

  // Onboarding keeps its own warm palette (obn-*).
  const isOnboarding = pathname?.startsWith('/onboarding') ?? false;
  const iconColor = isOnboarding ? OBN_GOLD : colors.secondaryFixed;

  return (
    <View
      pointerEvents="box-none"
      className="absolute left-0 right-0 items-center"
      style={{ top: insets.top + 6, zIndex: 1000, elevation: 1000 }}
    >
      <Pressable
        testID="offline-banner"
        accessibilityRole="button"
        accessibilityLabel={`${OFFLINE_BANNER_TEXT}. Tap to check the connection again.`}
        accessibilityLiveRegion="polite"
        onPress={() => void recheck()}
        disabled={isChecking}
        className={
          isOnboarding
            ? 'flex-row items-center gap-2 rounded-full border border-obn-gold-border bg-obn-bg px-4 py-2 active:opacity-80'
            : 'flex-row items-center gap-2 rounded-full border border-outline-variant/30 bg-surface-container-high px-4 py-2 active:opacity-80'
        }
      >
        {isChecking ? <ActivityIndicator size="small" color={iconColor} /> : <WifiOff size={14} color={iconColor} />}
        <Text
          className={`font-body-medium text-[13px] ${isOnboarding ? 'text-obn-text-soft' : 'text-on-surface'}`}
        >
          {OFFLINE_BANNER_TEXT}
        </Text>
      </Pressable>
    </View>
  );
}
