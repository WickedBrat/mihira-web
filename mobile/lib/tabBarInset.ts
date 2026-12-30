import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Extra space under the floating tab bar. Android draws the app edge to edge, so the system
 * navigation bar (three buttons or the gesture handle) sits on top of the bottom of the screen.
 * On iOS the bar deliberately sits close to the home indicator.
 */
export function useTabBarInset(): number {
  const { bottom } = useSafeAreaInsets();
  return Platform.OS === 'android' ? bottom : 0;
}
