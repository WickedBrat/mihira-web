import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Easing,
  Pressable,
  View,
} from 'react-native';
import { AppBlurView } from '@/components/ui/AppBlurView';
import { Text } from '@/components/ui/Text';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/lib/theme-context';

type ToastType = 'success' | 'error' | 'info';

export interface ToastAction {
  label: string;
  onPress: () => void;
}

interface ToastInput {
  type?: ToastType;
  title: string;
  message?: string;
  duration?: number;
  /** Up to two buttons under the message ("Try again", "Contact support"). Pressing one closes the toast. */
  actions?: ToastAction[];
}

interface ToastPayload extends ToastInput {
  id: number;
  type: ToastType;
  duration: number;
}

interface ToastContextValue {
  showToast: (toast: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastPayload | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-18)).current;
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { colors, isDark } = useTheme();
  const toastAccents: Record<ToastType, string> = {
    success: colors.primaryFixed,
    error: colors.error,
    info: colors.secondaryFixed,
  };

  const hideToast = useCallback(() => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: -18,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setToast(null);
      }
    });
  }, [opacity, translateY]);

  const showToast = useCallback(
    ({ type = 'info', title, message, duration, actions }: ToastInput) => {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }

      setToast({
        id: Date.now(),
        type,
        title,
        message,
        // Give people time to read and reach the buttons.
        duration: duration ?? (actions?.length ? 7000 : 2600),
        actions: actions?.slice(0, 2),
      });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;

    opacity.setValue(0);
    translateY.setValue(-18);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    hideTimeoutRef.current = setTimeout(hideToast, toast.duration);

    return () => {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
    };
  }, [hideToast, opacity, toast, translateY]);

  const contextValue = useMemo(() => ({ showToast }), [showToast]);

  const Icon = toast
    ? toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'error'
        ? AlertCircle
        : Info
    : Info;

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      {toast ? (
        <View pointerEvents="box-none" className="absolute inset-0">
          <Animated.View
            pointerEvents="box-none"
            className="absolute left-4 right-4 z-[300]"
            style={{
              top: insets.top + 12,
              opacity,
              transform: [{ translateY }],
            }}
          >
            <Pressable onPress={hideToast} className="overflow-hidden rounded-[22px]">
              <AppBlurView intensity={42} tint={isDark ? 'dark' : 'light'} className="absolute inset-0" />
              <View
                // A title alone sits centred on the icon; with more under it, it lines up with the icon's top.
                className={`flex-row ${toast.message || toast.actions?.length ? 'items-start' : 'items-center'} gap-3 border rounded-[22px] bg-[rgba(250,247,242,0.95)] px-4 py-3.5 dark:bg-[rgba(25,26,26,0.9)]`}
                style={{ borderColor: `${toastAccents[toast.type]}55` }}
              >
                <View
                  className="h-8 w-8 items-center justify-center rounded-full"
                  style={{ backgroundColor: `${toastAccents[toast.type]}22` }}
                >
                  <Icon size={18} color={toastAccents[toast.type]} />
                </View>

                <View className="flex-1 gap-[3px]">
                  <Text className="font-label text-sm text-on-surface">{toast.title}</Text>
                  {toast.message ? (
                    <Text className="font-body text-xs leading-[20px] text-on-surface-variant">
                      {toast.message}
                    </Text>
                  ) : null}
                  {toast.actions?.length ? (
                    <View className="mt-2 flex-row flex-wrap gap-2">
                      {toast.actions.map((action) => (
                        <Pressable
                          key={action.label}
                          accessibilityRole="button"
                          onPress={() => {
                            hideToast();
                            action.onPress();
                          }}
                          className="rounded-full border px-3.5 py-1.5 active:opacity-70"
                          style={{ borderColor: `${toastAccents[toast.type]}66` }}
                        >
                          <Text className="font-label text-xs text-on-surface">{action.label}</Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>
              </View>
            </Pressable>
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  return context ?? { showToast: () => undefined };
}
