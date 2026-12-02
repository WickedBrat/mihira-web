// Vow progress and choice, kept in step with the account (F6). Signed-in only; signed-out progress
// stays on the phone and goes up at sign-in.
//
// Each round: send unsent parts through record_vow_parts (the user can't write the rows directly),
// send the vow choice through set_vow if this phone's is newer, mark_vow_kept if kept here; then
// read the account's rows and merge — union of parts per date, newest vow choice wins, "ever
// kept" is permanent. Failures keep everything unsent for the next round.

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseClient } from '@/lib/supabase';
import {
  computeVowStatus,
  emitVowChanged,
  isVowId,
  loadVowProgress,
  loadVowState,
  saveVowProgress,
  saveVowState,
  serializedVowWrite,
  unionDays,
  VOW_PROGRESS_KEY,
  VOW_STATE_KEY,
  type VowPart,
} from '@/lib/vow';

const PENDING_PREFIX = '@mihira/vow-pending:v1:';

interface RemoteVow {
  vow: string;
  started_on: string;
  ever_kept: boolean;
  kept_at: string | null;
  changed_at: string;
}

function toPartList(days: Record<string, VowPart[]>): { day: string; part: VowPart }[] {
  return Object.entries(days).flatMap(([day, parts]) => parts.map((part) => ({ day, part })));
}

let clientFactory: () => SupabaseClient = () => getSupabaseClient();
let clock: () => Date = () => new Date();

/** For tests. */
export function configureVowSync(options: { client?: () => SupabaseClient; now?: () => Date }): void {
  if (options.client) clientFactory = options.client;
  if (options.now) clock = options.now;
}

async function readPending(userId: string): Promise<Record<string, VowPart[]>> {
  try {
    const raw = await AsyncStorage.getItem(`${PENDING_PREFIX}${userId}`);
    return raw ? (JSON.parse(raw) as Record<string, VowPart[]>) : {};
  } catch {
    return {};
  }
}

let inFlight: Promise<boolean> | null = null;

/** One round for the signed-in user. Resolves true on success; never throws. */
export function syncVow(userId: string | null): Promise<boolean> {
  if (!userId) return Promise.resolve(false);
  if (inFlight) return inFlight;
  inFlight = (async () => {
    try {
      const client = clientFactory();
      const now = clock();
      const progress = await loadVowProgress();
      const pending = await readPending(userId);
      const toSend = unionDays(pending, progress.unsent);

      const parts = toPartList(toSend);
      if (parts.length) {
        const { error } = await client.rpc('record_vow_parts', { p_parts: parts });
        if (error) throw error;
      }
      await AsyncStorage.removeItem(`${PENDING_PREFIX}${userId}`);

      const [{ data: remoteRows, error: rowsError }, { data: remoteVow, error: vowError }] = await Promise.all([
        client.from('user_vow_progress').select('day, part'),
        client.from('user_vow').select('vow, started_on, ever_kept, kept_at, changed_at').maybeSingle(),
      ]);
      if (rowsError) throw rowsError;
      if (vowError) throw vowError;

      const local = await loadVowState(now);
      const remote = remoteVow as RemoteVow | null;
      const remoteNewer = remote && isVowId(remote.vow) && new Date(remote.changed_at).getTime() > new Date(local.changedAt).getTime();

      if (!remoteNewer && (!remote || new Date(local.changedAt).getTime() > new Date(remote.changed_at).getTime())) {
        const { error } = await client.rpc('set_vow', {
          p_vow: local.vow,
          p_started_on: local.startedOn,
          p_changed_at: local.changedAt,
        });
        if (error) throw error;
      }

      await serializedVowWrite(async () => {
        // Re-read: parts recorded while the round was out stay unsent.
        const latest = await loadVowProgress();
        const remoteDays: Record<string, VowPart[]> = {};
        for (const row of (remoteRows ?? []) as { day: string; part: VowPart }[]) {
          remoteDays[row.day] = [...(remoteDays[row.day] ?? []), row.part];
        }
        const unsent: Record<string, VowPart[]> = {};
        for (const [day, dayParts] of Object.entries(latest.unsent)) {
          const left = dayParts.filter((part) => !(toSend[day] ?? []).includes(part));
          if (left.length) unsent[day] = left;
        }
        const merged = { days: unionDays(latest.days, remoteDays), unsent };
        await saveVowProgress(merged);

        const current = await loadVowState(now);
        const chosen = remoteNewer && remote
          ? { ...current, vow: remote.vow as typeof current.vow, startedOn: remote.started_on, changedAt: remote.changed_at }
          : current;
        const everKept = chosen.everKept || Boolean(remote?.ever_kept) || computeVowStatus(chosen, merged, now).kept;
        const keptAt = chosen.keptAt ?? remote?.kept_at ?? (everKept ? now.toISOString() : null);
        await saveVowState({ ...chosen, everKept, keptAt });

        if (everKept && !remote?.ever_kept) {
          const { error } = await client.rpc('mark_vow_kept', { p_kept_at: keptAt });
          if (error) console.warn('[vowSync] mark kept failed', error);
        }
      });

      emitVowChanged();
      return true;
    } catch (error) {
      console.warn('[vowSync] round failed, will retry', error);
      return false;
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

/** Sign-out: keep this account's unsent parts for it alone, then clear the phone's vow data. */
export async function prepareVowForSignOut(userId: string | null): Promise<void> {
  await inFlight?.catch(() => undefined);
  await serializedVowWrite(async () => {
    if (userId) {
      const progress = await loadVowProgress();
      const pending = unionDays(await readPending(userId), progress.unsent);
      if (Object.keys(pending).length) {
        await AsyncStorage.setItem(`${PENDING_PREFIX}${userId}`, JSON.stringify(pending));
      }
    }
    await AsyncStorage.multiRemove([VOW_PROGRESS_KEY, VOW_STATE_KEY]);
  });
  emitVowChanged();
}

/** For tests. */
export function resetVowSyncForTests(): void {
  inFlight = null;
  clientFactory = () => getSupabaseClient();
  clock = () => new Date();
}
