// components/ui/AppUpdate.tsx
// "Update available" UI. AppUpdateProvider checks the store version at launch and when the app comes
// back to the foreground (at most every few hours). UpdateRequiredOverlay covers the whole app when
// the installed version is below min_version; UpdateBanner sits on the Daily tab when a newer version
// is out and can be dismissed for that version.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowUpCircle, X } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { SacredButton } from '@/components/ui/SacredButton';
import { useTheme } from '@/lib/theme-context';
import { analytics } from '@/lib/analytics';
import {
  checkForUpdate,
  dismissUpdate,
  getDismissedUpdateVersion,
  openStore,
  type UpdateInfo,
} from '@/lib/appUpdate';

/** Foreground re-checks closer together than this are skipped. */
const RECHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

interface AppUpdateContextValue {
  info: UpdateInfo | null;
  /** True when an optional update exists and the user hasn't dismissed this version. */
  showBanner: boolean;
  dismiss: () => void;
  update: (where: 'banner' | 'required') => void;
}

const AppUpdateContext = createContext<AppUpdateContextValue>({
  info: null,
  showBanner: false,
  dismiss: () => {},
  update: () => {},
});

export function useAppUpdate() {
  return useContext(AppUpdateContext);
}

export function AppUpdateProvider({ children }: { children: React.ReactNode }) {
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
  const lastCheck = useRef(0);
  const reported = useRef<string | null>(null);

  const run = useCallback(async () => {
    if (Platform.OS === 'web') return;
    if (Date.now() - lastCheck.current < RECHECK_INTERVAL_MS) return;
    lastCheck.current = Date.now();
    const [next, dismissed] = await Promise.all([checkForUpdate(), getDismissedUpdateVersion()]);
    setDismissedVersion(dismissed);
    setInfo(next);
    // A failed check (offline) is retried on the next foreground.
    if (next.latestVersion === null) lastCheck.current = 0;
  }, []);

  useEffect(() => {
    void run();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void run();
    });
    return () => subscription.remove();
  }, [run]);

  const showBanner =
    info?.kind === 'optional' && !!info.latestVersion && info.latestVersion !== dismissedVersion;

  useEffect(() => {
    if (!info || info.kind === 'none') return;
    if (info.kind === 'optional' && !showBanner) return;
    const key = `${info.kind}:${info.latestVersion}`;
    if (reported.current === key) return;
    reported.current = key;
    analytics.updatePromptShown({
      kind: info.kind,
      installed_version: info.installedVersion,
      latest_version: info.latestVersion,
    });
  }, [info, showBanner]);

  const dismiss = useCallback(() => {
    if (!info?.latestVersion) return;
    setDismissedVersion(info.latestVersion);
    void dismissUpdate(info.latestVersion);
    analytics.updatePromptDismissed({ latest_version: info.latestVersion });
  }, [info]);

  const update = useCallback(
    (where: 'banner' | 'required') => {
      if (!info) return;
      analytics.updateTapped({ kind: info.kind, where, latest_version: info.latestVersion });
      void openStore(info.storeUrl).catch(() => {});
    },
    [info]
  );

  const value = useMemo(() => ({ info, showBanner, dismiss, update }), [info, showBanner, dismiss, update]);

  return <AppUpdateContext.Provider value={value}>{children}</AppUpdateContext.Provider>;
}

/** Dismissible card for the Daily tab when a newer version is in the store. */
export function UpdateBanner({ style }: { style?: object }) {
  const { info, showBanner, dismiss, update } = useAppUpdate();
  const { colors } = useTheme();
  if (!showBanner || !info) return null;

  return (
    <View
      testID="update-banner"
      className="flex-row items-center gap-3 rounded-2xl border border-outline-variant/30 bg-surface-container-high px-4 py-3"
      style={style}
    >
      <ArrowUpCircle size={22} color={colors.secondaryFixed} />
      <Pressable
        className="flex-1 active:opacity-80"
        accessibilityRole="button"
        accessibilityLabel={`A new version of Mihira is available. Tap to update.`}
        onPress={() => update('banner')}
      >
        <Text className="font-body-medium text-[14px] text-on-surface">New version available</Text>
        <Text className="font-body text-[13px] text-on-surface-variant" numberOfLines={2}>
          {info.message ?? 'Tap to update Mihira for the latest improvements.'}
        </Text>
      </Pressable>
      <Pressable
        testID="update-banner-update"
        onPress={() => update('banner')}
        accessibilityRole="button"
        className="rounded-full bg-secondary-fixed px-3.5 py-1.5 active:opacity-80"
      >
        <Text className="font-body-medium text-[13px] text-black">Update</Text>
      </Pressable>
      <Pressable
        testID="update-banner-dismiss"
        onPress={dismiss}
        accessibilityRole="button"
        accessibilityLabel="Dismiss update notice"
        hitSlop={10}
        className="active:opacity-60"
      >
        <X size={18} color={colors.onSurfaceVariant} />
      </Pressable>
    </View>
  );
}

/** Covers the whole app when the installed version is below min_version. */
export function UpdateRequiredOverlay() {
  const { info, update } = useAppUpdate();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  if (info?.kind !== 'required') return null;

  return (
    <View
      testID="update-required"
      accessibilityViewIsModal
      className="absolute inset-0 items-center justify-center px-8"
      style={{
        backgroundColor: colors.background,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        zIndex: 2000,
        elevation: 2000,
      }}
    >
      <ArrowUpCircle size={48} color={colors.secondaryFixed} />
      <Text className="mt-6 text-center font-headline-extra text-[30px] leading-[38px] text-on-surface">
        Time to update
      </Text>
      <Text className="mt-3 max-w-[340px] text-center font-body text-[15px] leading-[22px] text-on-surface-variant">
        {info.message ?? 'This version of Mihira is no longer supported. Update to keep using the app.'}
      </Text>
      <SacredButton label="Update Mihira" onPress={() => update('required')} className="mt-8" />
    </View>
  );
}
