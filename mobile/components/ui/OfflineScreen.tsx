import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { useConnectivity } from '@/lib/connectivity';
import { scaleFont } from '@/lib/typography';

/**
 * Covers the whole app while the phone is offline. Rendered last in the root layout so it sits
 * above every screen, onboarding included. Nothing shows while the first check is running.
 */
export function OfflineGate({ check }: { check?: () => Promise<boolean> }) {
  const { status, isChecking, recheck } = useConnectivity(check);
  if (status !== 'offline') return null;

  return (
    <View testID="offline-screen" style={styles.overlay} accessibilityViewIsModal>
      <WifiOff size={40} color="#E8A33D" />
      <Text style={styles.title}>No internet connection</Text>
      <Text style={styles.body}>Mihira needs the internet. Check your connection and try again.</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => void recheck()}
        disabled={isChecking}
        // A plain style array: NativeWind's Pressable drops function-valued styles.
        style={[styles.button, isChecking && styles.buttonBusy]}
      >
        {isChecking ? (
          <ActivityIndicator color="#14110D" />
        ) : (
          <Text style={styles.buttonLabel}>Try again</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 1000,
    elevation: 1000,
    backgroundColor: '#0F0C08',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 14,
  },
  title: { color: '#F2EAD9', fontSize: scaleFont(24), fontFamily: 'Fraunces_500Medium', textAlign: 'center' },
  body: { color: 'rgba(242,234,217,0.7)', fontSize: scaleFont(15), lineHeight: scaleFont(22), fontFamily: 'Manrope_400Regular', textAlign: 'center' },
  button: {
    marginTop: 12,
    minWidth: 160,
    alignItems: 'center',
    borderRadius: 999,
    backgroundColor: '#E8A33D',
    paddingHorizontal: 28,
    paddingVertical: 14,
  },
  buttonBusy: { opacity: 0.7 },
  buttonLabel: { color: '#14110D', fontSize: scaleFont(15), fontFamily: 'Manrope_700Bold' },
});
