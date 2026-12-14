// "Update available": compares the installed version with the public.app_versions row for this
// platform (see supabase/migrations/20261209000000_create_app_versions.sql).
//   installed < min_version     -> 'required' (full-screen, can't be dismissed)
//   installed < latest_version  -> 'optional' (banner on the Daily tab, dismissible per version)
// Any failure (offline, no row, odd version text) means 'none': the app never blocks on this check.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking, Platform } from 'react-native';
import * as Application from 'expo-application';
import { getSupabaseClient } from '@/lib/supabase';
import { withTimeout } from '@/lib/withTimeout';

export const IOS_STORE_URL = 'https://apps.apple.com/app/id6785519525';
export const ANDROID_PACKAGE = 'com.mihiralabs.app';
export const ANDROID_STORE_URL = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`;
export const DISMISSED_UPDATE_KEY = '@mihira/update-dismissed-version:v1';
const CHECK_TIMEOUT_MS = 10000;

export type UpdateKind = 'none' | 'optional' | 'required';

export interface AppVersionRow {
  latest_version: string;
  min_version: string;
  store_url: string | null;
  message: string | null;
}

export interface UpdateInfo {
  kind: UpdateKind;
  installedVersion: string | null;
  latestVersion: string | null;
  storeUrl: string;
  message: string | null;
}

/** "1.2.10" -> [1, 2, 10]; null when it isn't plain dotted numbers. */
function parseVersion(version: string): number[] | null {
  const trimmed = version.trim();
  if (!/^\d+(\.\d+)*$/.test(trimmed)) return null;
  return trimmed.split('.').map(Number);
}

/** Negative when a < b, 0 when equal, positive when a > b; null when either can't be read. */
export function compareVersions(a: string, b: string): number | null {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (!pa || !pb) return null;
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function getUpdateKind(installed: string | null, row: AppVersionRow | null): UpdateKind {
  if (!installed || !row) return 'none';
  const belowMin = compareVersions(installed, row.min_version);
  if (belowMin !== null && belowMin < 0) return 'required';
  const belowLatest = compareVersions(installed, row.latest_version);
  if (belowLatest !== null && belowLatest < 0) return 'optional';
  return 'none';
}

export function defaultStoreUrl(platform: string = Platform.OS): string {
  return platform === 'android' ? ANDROID_STORE_URL : IOS_STORE_URL;
}

export function getInstalledVersion(): string | null {
  return Application.nativeApplicationVersion ?? null;
}

export async function fetchAppVersionRow(platform: string = Platform.OS): Promise<AppVersionRow | null> {
  if (platform !== 'ios' && platform !== 'android') return null;
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await withTimeout(
    client
      .from('app_versions')
      .select('latest_version, min_version, store_url, message')
      .eq('platform', platform)
      .maybeSingle(),
    CHECK_TIMEOUT_MS,
    'App version check timed out'
  );
  if (error || !data) return null;
  return data as AppVersionRow;
}

export async function checkForUpdate(): Promise<UpdateInfo> {
  const installedVersion = getInstalledVersion();
  let row: AppVersionRow | null = null;
  try {
    row = await fetchAppVersionRow();
  } catch {
    row = null;
  }
  return {
    kind: getUpdateKind(installedVersion, row),
    installedVersion,
    latestVersion: row?.latest_version ?? null,
    storeUrl: row?.store_url?.trim() || defaultStoreUrl(),
    message: row?.message?.trim() || null,
  };
}

export async function getDismissedUpdateVersion(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(DISMISSED_UPDATE_KEY);
  } catch {
    return null;
  }
}

export async function dismissUpdate(version: string): Promise<void> {
  try {
    await AsyncStorage.setItem(DISMISSED_UPDATE_KEY, version);
  } catch {
    // worst case the banner shows again next launch
  }
}

/** Opens the store page; on Android tries the Play Store app first. */
export async function openStore(storeUrl: string): Promise<void> {
  if (Platform.OS === 'android' && storeUrl === ANDROID_STORE_URL) {
    try {
      await Linking.openURL(`market://details?id=${ANDROID_PACKAGE}`);
      return;
    } catch {
      // no Play Store app: fall through to the web page
    }
  }
  await Linking.openURL(storeUrl);
}
