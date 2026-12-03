import PostHog from 'posthog-react-native';
import Constants from 'expo-constants';

const apiKey = Constants.expoConfig?.extra?.posthogProjectToken as string | undefined;
const host = Constants.expoConfig?.extra?.posthogHost as string | undefined;
const isPostHogConfigured = Boolean(apiKey && apiKey !== 'phc_your_project_token_here');

// Dev builds (Expo Go, `expo start`, debug native builds) never send analytics, so testing
// doesn't pollute production data. Set EXPO_PUBLIC_POSTHOG_ENABLE_IN_DEV=1 to check events locally.
const isDevBuild = __DEV__;
const allowInDev = process.env.EXPO_PUBLIC_POSTHOG_ENABLE_IN_DEV === '1';
const isPostHogActive = isPostHogConfigured && (!isDevBuild || allowInDev);

if (__DEV__) {
  console.log('PostHog config:', {
    apiKey: apiKey ? 'SET' : 'NOT SET',
    host: host ? 'SET' : 'NOT SET',
    isConfigured: isPostHogConfigured,
    isActive: isPostHogActive,
  });
}

if (!isPostHogConfigured && !isDevBuild) {
  console.warn(
    'PostHog project token not configured. Analytics will be disabled. ' +
      'Set POSTHOG_PROJECT_TOKEN in your .env file to enable analytics.'
  );
}

export const posthog = new PostHog(apiKey || 'placeholder_key', {
  host,
  disabled: !isPostHogActive,
  captureAppLifecycleEvents: true,
  // JS crashes and unhandled promise rejections go to PostHog Error Tracking.
  // Exception autocapture must also be switched on in the project's Error Tracking settings.
  errorTracking: {
    autocapture: {
      uncaughtExceptions: true,
      unhandledRejections: true,
    },
  },
  flushAt: 20,
  flushInterval: 10000,
  maxBatchSize: 100,
  maxQueueSize: 1000,
  preloadFeatureFlags: true,
  sendFeatureFlagEvent: true,
  featureFlagsRequestTimeoutMs: 10000,
  requestTimeout: 10000,
  fetchRetryCount: 3,
  fetchRetryDelay: 3000,
});

export const isPostHogEnabled = isPostHogActive;
