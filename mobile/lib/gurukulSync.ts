// Gurukul progress kept in step with the account (F7), offline first like lib/vowSync.ts.
//
// Each round (signed-in only): send the completions the account doesn't have yet — this phone's
// unsent ones plus any this account left behind at sign-out — to POST /api/gurukul/progress. The
// server stores them, awards badges and returns the account copy, which is merged into the phone's.
// Failures keep everything unsent for the next round. Signed-out completions stay on the phone and
// go up with the first round after sign-in, so they move into whichever account signs in.

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GurukulRecordSnapshot, LessonCompletion } from '@core/gurukul/types';
import { apiFetch } from '@/lib/apiFetch';
import { getOptionalAuthHeaders } from '@/lib/authHeaders';
import {
  applySnapshot,
  clearGurukulState,
  loadGurukulProgress,
  saveGurukulProgress,
  serializedGurukulWrite,
} from '@/lib/gurukulProgress';

const PENDING_PREFIX = 'gurukul_pending_v1:';

export type GurukulTransport = (completions: LessonCompletion[]) => Promise<GurukulRecordSnapshot>;

const defaultTransport: GurukulTransport = async (completions) => {
  const authHeaders = await getOptionalAuthHeaders();
  if (!authHeaders.Authorization) throw new Error('not signed in');
  const response = await apiFetch('/api/gurukul/progress', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify({ completions }),
    timeoutMs: 20000,
  });
  if (!response.ok) throw new Error(`gurukul sync failed: ${response.status}`);
  return (await response.json()) as GurukulRecordSnapshot;
};

let transport: GurukulTransport = defaultTransport;

/** For tests. */
export function configureGurukulSync(options: { transport?: GurukulTransport }): void {
  if (options.transport) transport = options.transport;
}

async function readPending(userId: string): Promise<LessonCompletion[]> {
  try {
    const raw = await AsyncStorage.getItem(`${PENDING_PREFIX}${userId}`);
    return raw ? (JSON.parse(raw) as LessonCompletion[]) : [];
  } catch {
    return [];
  }
}

let inFlight: Promise<boolean> | null = null;

/** One round for the signed-in user. Resolves true on success; never throws. */
export function syncGurukulProgress(userId: string | null | undefined): Promise<boolean> {
  if (!userId) return Promise.resolve(false);
  if (inFlight) return inFlight;
  inFlight = (async () => {
    try {
      const progress = await loadGurukulProgress();
      const pending = await readPending(userId);
      const byLesson = new Map<string, LessonCompletion>();
      for (const c of pending) byLesson.set(c.lessonId, c);
      for (const id of progress.unsent) {
        const c = progress.completed[id];
        if (c) byLesson.set(id, c);
      }
      const toSend = [...byLesson.values()];

      const snapshot = await transport(toSend);

      await serializedGurukulWrite(async () => {
        // Re-read: lessons completed while the round was out stay unsent. Pending completions the
        // account deferred join this phone's unsent list so they are tried again.
        const latest = await loadGurukulProgress();
        const withPending: typeof latest = {
          ...latest,
          completed: { ...Object.fromEntries(pending.map((c) => [c.lessonId, c])), ...latest.completed },
          unsent: [...new Set([...latest.unsent, ...pending.map((c) => c.lessonId)])],
        };
        await saveGurukulProgress(applySnapshot(withPending, snapshot, toSend.map((c) => c.lessonId)));
        await AsyncStorage.removeItem(`${PENDING_PREFIX}${userId}`);
      });
      return true;
    } catch (error) {
      console.warn('[gurukulSync] round failed, will retry', error);
      return false;
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

/** Sign-out: keep this account's unsent completions for it alone, then clear the phone's Gurukul data. */
export async function prepareGurukulForSignOut(userId: string | null | undefined): Promise<void> {
  await inFlight?.catch(() => undefined);
  await serializedGurukulWrite(async () => {
    if (userId) {
      const progress = await loadGurukulProgress();
      const unsent = progress.unsent.map((id) => progress.completed[id]).filter((c): c is LessonCompletion => Boolean(c));
      const byLesson = new Map((await readPending(userId)).map((c) => [c.lessonId, c]));
      for (const c of unsent) byLesson.set(c.lessonId, c);
      if (byLesson.size) await AsyncStorage.setItem(`${PENDING_PREFIX}${userId}`, JSON.stringify([...byLesson.values()]));
    }
    await clearGurukulState();
  });
}

/** For tests. */
export function resetGurukulSyncForTests(): void {
  inFlight = null;
  transport = defaultTransport;
}
