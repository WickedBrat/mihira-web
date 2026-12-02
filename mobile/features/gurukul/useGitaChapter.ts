// Loads one reader chapter from GET /api/gurukul/gita/:chapter, caching it in AsyncStorage. The
// data is static, so a cached chapter is shown straight away and never refetched.

import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ReaderChapter } from '@core/gurukul/types';
import { apiFetch } from '@/lib/apiFetch';
import { GURUKUL_CHAPTER_CACHE_PREFIX } from '@/lib/gurukulProgress';
import { analytics } from '@/lib/analytics';

export type ChapterState =
  | { status: 'loading' }
  | { status: 'ready'; chapter: ReaderChapter }
  | { status: 'error'; offline: boolean };

function isReaderChapter(value: unknown, n: number): value is ReaderChapter {
  const v = value as ReaderChapter | null;
  return Boolean(v) && v!.chapter === n && Array.isArray(v!.verses) && v!.verses.length > 0;
}

export async function loadGitaChapter(n: number): Promise<{ chapter: ReaderChapter; fromCache: boolean }> {
  const key = `${GURUKUL_CHAPTER_CACHE_PREFIX}${n}`;
  try {
    const cached = await AsyncStorage.getItem(key);
    const parsed = cached ? JSON.parse(cached) : null;
    if (isReaderChapter(parsed, n)) return { chapter: parsed, fromCache: true };
  } catch {
    // fall through to the network
  }
  const res = await apiFetch(`/api/gurukul/gita/${n}`, { timeoutMs: 15000 });
  if (!res.ok) throw new Error(`chapter ${n}: HTTP ${res.status}`);
  const body = await res.json();
  if (!isReaderChapter(body, n)) throw new Error(`chapter ${n}: unexpected response`);
  AsyncStorage.setItem(key, JSON.stringify(body)).catch(() => undefined);
  return { chapter: body, fromCache: false };
}

export function useGitaChapter(n: number, checkOnline?: () => Promise<boolean>) {
  const [state, setState] = useState<ChapterState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });
    loadGitaChapter(n)
      .then(({ chapter, fromCache }) => {
        if (!active) return;
        setState({ status: 'ready', chapter });
        analytics.gurukulReaderChapterOpened({ chapter: n, from_cache: fromCache });
      })
      .catch(async (err) => {
        console.warn('[useGitaChapter]', err);
        const online = checkOnline ? await checkOnline().catch(() => false) : true;
        if (active) setState({ status: 'error', offline: !online });
      });
    return () => { active = false; };
  }, [n, attempt, checkOnline]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  return { state, retry };
}
