import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import { Stack, SplashScreen, router, usePathname, useGlobalSearchParams, type Href } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { SystemBars } from 'react-native-edge-to-edge';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  GoogleSans_400Regular,
  GoogleSans_500Medium,
  GoogleSans_600SemiBold,
  GoogleSans_700Bold,
} from '@expo-google-fonts/google-sans';
import {
  Fraunces_400Regular,
  Fraunces_500Medium,
  Fraunces_600SemiBold,
  Fraunces_300Light,
  Fraunces_400Regular_Italic,
  Fraunces_500Medium_Italic,
  Fraunces_300Light_Italic,
} from '@expo-google-fonts/fraunces';
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
} from '@expo-google-fonts/manrope';
import { Charmonman_400Regular } from '@expo-google-fonts/charmonman';
import { PostHogProvider } from 'posthog-react-native';
import { vars } from 'nativewind';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { Preloader } from '@/components/ui/Preloader';
import { posthog } from '@/lib/posthog';
import { analytics } from '@/lib/analytics';
import { AuthProvider, useAuth, useUser } from '@/lib/auth';
import { ThemeProvider, useTheme } from '@/lib/theme-context';
import { getThemeColorVariables } from '@/lib/theme';
import { getOnboardingState, setOnboardingStep } from '@/lib/onboardingStatus';
import { hydrateOnboardingNewData } from '@/lib/onboardingNewStore';
import { getOnboardingNavigation } from '@/lib/onboardingRouting';
import { getNotificationResponseRoute } from '@/lib/notifications';
import { ONBOARDING_FLOW, isInOnboardingFlow } from '@/lib/onboardingFlow';
import { syncDailyReminderAsync } from '@/lib/dailyReminder';
import { syncGurukulProgress } from '@/lib/gurukulSync';
import { onGurukulRecorded } from '@/lib/gurukulProgress';
import { syncSacredDayRemindersAsync } from '@/lib/sacredDayReminders';
import { syncHistory } from '@/lib/historySync';
import { syncVow } from '@/lib/vowSync';
import { onVowRecorded } from '@/lib/vow';
import { OnboardingAudioControl } from '@/features/onboarding/OnboardingAudioControl';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { ConnectivityProvider } from '@/lib/connectivity';
import { AppUpdateProvider, UpdateRequiredOverlay } from '@/components/ui/AppUpdate';
import '../global.css';

SplashScreen.preventAutoHideAsync();

function AnalyticsIdentity() {
  const { isSignedIn, userId } = useAuth();
  const { user } = useUser();

  useEffect(() => {
    if (isSignedIn && userId) {
      analytics.userIdentified(userId, {
        email: user?.primaryEmailAddress?.emailAddress,
        name: user?.fullName,
      });
    }
  }, [isSignedIn, userId, user]);

  return null;
}

// Route params are sent with each screen event, but some routes carry whole texts
// (daily-arth/reflect passes the quote and its reflection), so only short ids go through.
const SCREEN_PARAM_ALLOWLIST = new Set(['id', 'chapter', 'quoteId', 'source']);

function getScreenParams(params: Record<string, string | string[] | undefined>) {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (!SCREEN_PARAM_ALLOWLIST.has(key) || typeof value !== 'string' || value.length > 80) continue;
    result[key] = value;
  }
  return result;
}

function ScreenTracker() {
  const pathname = usePathname();
  const params = useGlobalSearchParams();
  const previousPathname = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (previousPathname.current !== pathname) {
      posthog.screen(pathname, {
        previous_screen: previousPathname.current ?? null,
        ...getScreenParams(params),
      });
      if (isInOnboardingFlow(pathname)) {
        analytics.onboardingStepViewed({
          step_path: pathname,
          step_index: ONBOARDING_FLOW.indexOf(pathname) + 1,
          total_steps: ONBOARDING_FLOW.length,
        });
      }
      previousPathname.current = pathname;
    }
  }, [pathname, params]);

  return null;
}

function GuardedNavigation() {
  const pathname = usePathname();
  const { isLoaded, isSignedIn, userId } = useAuth();
  const [onboardingState, setOnboardingState] = useState<{
    completed: boolean;
    step: string | null;
    pathname: string;
  } | null>(null);

  useEffect(() => {
    if (!isLoaded) return;

    let isActive = true;
    setOnboardingState(null);

    async function checkOnboarding() {
      // Saved onboarding answers must be in memory before we route to a saved onboarding step.
      const [nextState] = await Promise.all([
        getOnboardingState({
          userId: isSignedIn ? userId : null,
        }),
        hydrateOnboardingNewData(),
      ]);
      if (!isActive) return;

      setOnboardingState({ ...nextState, pathname });
    }

    void checkOnboarding();

    return () => {
      isActive = false;
    };
  }, [isLoaded, isSignedIn, pathname, userId]);

  useEffect(() => {
    if (!isLoaded || !onboardingState || onboardingState.pathname !== pathname) return;

    const navigation = getOnboardingNavigation(onboardingState, pathname);

    if (navigation.type === 'replace') {
      router.replace(navigation.href as Href);
      return;
    }

    if (navigation.type === 'record-step') {
      void setOnboardingStep(navigation.step, { userId: isSignedIn ? userId : null });
    }
  }, [isLoaded, isSignedIn, onboardingState, pathname, userId]);

  return null;
}

function NotificationBootstrapper() {
  const pathname = usePathname();
  const { isLoaded, isSignedIn, userId } = useAuth();
  const scheduledForRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isLoaded) return;

    let isActive = true;
    const scheduleKey = isSignedIn && userId ? `user:${userId}` : 'local';

    async function bootstrapNotifications() {
      if (scheduledForRef.current === scheduleKey) return;

      const onboardingState = await getOnboardingState({
        userId: isSignedIn ? userId : null,
      });
      if (!isActive || !onboardingState.completed) return;

      // Reschedules at the saved time, or cancels when the user chose "fresh" / switched it off.
      await syncDailyReminderAsync(isSignedIn && userId ? userId : null);
      // Sacred-day reminders for the next 60 days (7:00 PM the evening before), if switched on.
      await syncSacredDayRemindersAsync().catch((error) => {
        console.error('[notifications] sacred-day reminders error', error);
      });
      if (isActive) scheduledForRef.current = scheduleKey;
    }

    void bootstrapNotifications().catch((error) => {
      console.error('[notifications] bootstrap error', error);
    });

    return () => {
      isActive = false;
    };
  }, [isLoaded, isSignedIn, pathname, userId]);

  return null;
}

/**
 * Sends Gurukul completions to the account and merges the account copy (badges are awarded on the
 * server): at sign-in/launch (so signed-out lessons move into the account), on return to the app,
 * and shortly after a lesson is completed. Runs after the vow sync, so a kept vow reaches the server
 * before it awards the vow badge. Never blocks anything.
 */
function GurukulProgressSync() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const activeUserId = isLoaded && isSignedIn && userId ? userId : null;
  useEffect(() => {
    if (!activeUserId) return;
    const run = () => void syncVow(activeUserId).finally(() => void syncGurukulProgress(activeUserId));
    run();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    let timer: ReturnType<typeof setTimeout> | null = null;
    const stop = onGurukulRecorded(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(run, 1500);
    });
    return () => {
      subscription.remove();
      stop();
      if (timer) clearTimeout(timer);
    };
  }, [activeUserId]);
  return null;
}

/** Syncs Ask/Narad/guide history and vow progress with the account: at sign-in/launch, on return to the app, and after a vow part is recorded. */
function HistorySyncBootstrapper() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const activeUserId = isLoaded && isSignedIn && userId ? userId : null;

  useEffect(() => {
    if (!activeUserId) return;
    void syncHistory(activeUserId);
    void syncVow(activeUserId);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      void syncHistory(activeUserId);
      void syncVow(activeUserId);
    });
    // A vow part recorded or the vow changed here: send it shortly.
    let vowTimer: ReturnType<typeof setTimeout> | null = null;
    const stopVow = onVowRecorded(() => {
      if (vowTimer) clearTimeout(vowTimer);
      vowTimer = setTimeout(() => void syncVow(activeUserId), 2000);
    });
    return () => {
      subscription.remove();
      stopVow();
      if (vowTimer) clearTimeout(vowTimer);
    };
  }, [activeUserId]);

  return null;
}

function NotificationResponseRouter() {
  const lastNotificationResponse = Notifications.useLastNotificationResponse();
  const handledResponseId = useRef<string | null>(null);

  useEffect(() => {
    const route = getNotificationResponseRoute(lastNotificationResponse);
    const responseId = lastNotificationResponse?.notification.request.identifier ?? null;
    if (!route || responseId === handledResponseId.current) return;

    handledResponseId.current = responseId;
    const notificationType = lastNotificationResponse?.notification.request.content.data?.notificationType;
    analytics.notificationOpened({
      notification_type: typeof notificationType === 'string' ? notificationType : null,
      route,
    });
    router.replace(route as Href);
    Notifications.clearLastNotificationResponse();
  }, [lastNotificationResponse]);

  return null;
}

function ThemedStack() {
  const { isDark, colors } = useTheme();

  return (
    <>
      <SystemBars style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ gestureEnabled: false }} />
        <Stack.Screen name="daily-arth/reflect" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="sacred-day/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="timing-day/[date]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="past-chat/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="gurukul/course/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="gurukul/lesson/[id]" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
        <Stack.Screen name="gurukul/gita/index" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="gurukul/gita/[chapter]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="pricing" options={{ headerShown: false }} />
        <Stack.Screen name="payment-success" options={{ headerShown: false }} />
        <Stack.Screen name="user-profile" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

/**
 * Takes over from the native splash with the animated launch screen, and holds it
 * over the app until auth has restored the session (and the first redirect has run).
 */
function LaunchPreloader() {
  const { isLoaded } = useAuth();
  const [visible, setVisible] = useState(true);
  const hideNativeSplash = useCallback(() => {
    void SplashScreen.hideAsync();
  }, []);
  const finish = useCallback(() => setVisible(false), []);

  if (!visible) return null;
  return <Preloader ready={isLoaded} onShown={hideNativeSplash} onFinished={finish} />;
}

function ThemedAppShell({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const themeVars = useMemo(() => vars(getThemeColorVariables(colors)), [colors]);

  return (
    <GestureHandlerRootView
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <View
        style={[
          { flex: 1, backgroundColor: colors.background },
          themeVars,
        ]}
      >
        {children}
      </View>
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    GoogleSans_400Regular,
    GoogleSans_500Medium,
    GoogleSans_600SemiBold,
    GoogleSans_700Bold,
    Fraunces_400Regular,
    Fraunces_500Medium,
    Fraunces_600SemiBold,
    Fraunces_300Light,
    Fraunces_400Regular_Italic,
    Fraunces_500Medium_Italic,
    Fraunces_300Light_Italic,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Charmonman_400Regular,
  });

  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeProvider>
      <AuthProvider>
        <ThemedAppShell>
          <SafeAreaProvider>
            <PostHogProvider
              client={posthog}
              autocapture={{
                captureScreens: false,
                captureTouches: true,
                propsToCapture: ['testID'],
              }}
            >
              <ToastProvider>
                <ConnectivityProvider>
                  <AppUpdateProvider>
                    <AnalyticsIdentity />
                    <ScreenTracker />
                    <GuardedNavigation />
                    <NotificationBootstrapper />
                    <HistorySyncBootstrapper />
                    <GurukulProgressSync />
                    {Platform.OS !== 'web' && <NotificationResponseRouter />}
                    <ThemedStack />
                    <OnboardingAudioControl />
                    <OfflineBanner />
                    <UpdateRequiredOverlay />
                  </AppUpdateProvider>
                </ConnectivityProvider>
              </ToastProvider>
            </PostHogProvider>
            <LaunchPreloader />
          </SafeAreaProvider>
        </ThemedAppShell>
      </AuthProvider>
    </ThemeProvider>
  );
}
