// features/muhurat/useMuhuratHistory.ts
// The signed-in user's saved Muhurat results (GET /api/muhurat/history), newest first. The last list
// is kept per user in AsyncStorage so it still shows offline; another account's list is never shown.
import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SavedMuhurat } from '@core/types/muhurat';
import { apiFetch } from '@/lib/apiFetch';
import { getOptionalAuthHeaders } from '@/lib/authHeaders';
import { useUser } from '@/lib/auth';

const cacheKey = (userId: string) => `@mihira/muhurat-history:v1:${userId}`;

export interface MuhuratHistoryState {
  items: SavedMuhurat[];
  /** Fetches the list again; failures keep the current list. */
  refresh: () => Promise<void>;
  /** Shows a just-finished search first right away; the next refresh brings the server's copy. */
  prepend: (item: SavedMuhurat) => void;
}

export function useMuhuratHistory(): MuhuratHistoryState {
  const { user } = useUser();
  const userId = user?.id ?? null;
  // The list is stored with its owner, so a render right after an account switch never shows it.
  const [list, setList] = useState<{ owner: string | null; items: SavedMuhurat[] }>({ owner: null, items: [] });
  // The user the current list belongs to; answers for anyone else are dropped.
  const currentUser = useRef<string | null>(userId);
  currentUser.current = userId;

  const refresh = useCallback(async () => {
    const forUser = userId;
    if (!forUser) return;
    try {
      const response = await apiFetch('/api/muhurat/history', { headers: await getOptionalAuthHeaders() });
      if (!response.ok) return;
      const data = (await response.json()) as { items?: SavedMuhurat[] };
      if (!Array.isArray(data.items) || currentUser.current !== forUser) return;
      setList({ owner: forUser, items: data.items });
      await AsyncStorage.setItem(cacheKey(forUser), JSON.stringify(data.items)).catch(() => {});
    } catch (err) {
      console.error('[useMuhuratHistory] refresh failed:', err);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    AsyncStorage.getItem(cacheKey(userId))
      .then((raw) => {
        if (!active || !raw) return;
        const cached = JSON.parse(raw) as unknown;
        if (!Array.isArray(cached)) return;
        // A fresher answer that already arrived wins over the cache.
        setList((current) => (current.owner === userId ? current : { owner: userId, items: cached as SavedMuhurat[] }));
      })
      .catch(() => {})
      .finally(() => {
        if (active) void refresh();
      });

    return () => {
      active = false;
    };
  }, [userId, refresh]);

  const prepend = useCallback(
    (item: SavedMuhurat) => {
      if (!userId) return;
      setList((current) => ({
        owner: userId,
        items: [item, ...(current.owner === userId ? current.items : []).filter((i) => i.id !== item.id)],
      }));
    },
    [userId]
  );

  return { items: userId && list.owner === userId ? list.items : [], refresh, prepend };
}
