// components/ui/OfflineNotice.tsx
// One quiet inline line for an action that needs the network ("Sign-in needs a connection…").
// The banner says the phone is offline; this says what that means right here.
import React from 'react';
import { View, type ViewStyle } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme-context';
import { OBN_GOLD } from '@/features/onboarding-new/styles';

interface Props {
  message: string;
  /** 'onboarding' uses the onboarding palette (obn-*). */
  tone?: 'app' | 'onboarding';
  className?: string;
  testID?: string;
  style?: ViewStyle;
}

export function OfflineNotice({ message, tone = 'app', className = '', testID = 'offline-notice', style }: Props) {
  const { colors } = useTheme();
  const isOnboarding = tone === 'onboarding';
  return (
    <View testID={testID} accessibilityLiveRegion="polite" className={`flex-row items-start gap-2 ${className}`} style={style}>
      <View className="mt-[3px]">
        <WifiOff size={14} color={isOnboarding ? OBN_GOLD : colors.secondaryFixed} />
      </View>
      <Text
        className={`flex-1 font-body text-[13px] leading-5 ${isOnboarding ? 'text-obn-muted' : 'text-on-surface-variant'}`}
      >
        {message}
      </Text>
    </View>
  );
}
