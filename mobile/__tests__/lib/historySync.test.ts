import AsyncStorage from '@react-native-async-storage/async-storage';
import type { HistoryCollection, HistorySnapshot, HistorySyncRequest, SyncItem } from '@core/history/sync';
import { HISTORY_CAPS, HISTORY_COLLECTIONS } from '@core/history/sync';
import type { AskChatItem } from '@core/types/ask';
import {
  clearAskConversation,
  loadAskMessages,
  loadSavedPassages,
  saveAskMessages,
  saveSavedPassages,
} from '@/lib/askStorage';
import { readGuide, saveGuide } from '@/lib/guideStore';
import {
  configureHistorySync,
  prepareHistoryForSignOut,
  resetHistorySyncForTests,
  syncHistory,
} from '@/lib/historySync';

jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));

const USER_A = 'user-a-1111';
const USER_B = 'user-b-2222';

// ── An in-memory account store with the same rules as the history_sync() database function ──

type Row = { payload: unknown; createdAt: string; deletedAt?: string };
type Account = {
  items: Record<string, Map<string, Row>>;
  values: Record<string, { value: unknown; changedAt: string }>;
  clears: Record<string, string>;
};

class FakeServer {
  accounts = new Map<string, Account>();
  requests: { user: string; request: HistorySyncRequest }[] = [];
  failures = 0;

  account(user: string): Account {
    if (!this.accounts.has(user)) {
      this.accounts.set(user, { items: Object.fromEntries(HISTORY_COLLECTIONS.map((c) => [c, new Map()])), values: {}, clears: {} });
    }
    return this.accounts.get(user)!;
  }

  transportFor(user: () => string) {
    return async (request: HistorySyncRequest): Promise<HistorySnapshot> => {
      this.requests.push({ user: user(), request: JSON.parse(JSON.stringify(request)) });
      if (this.failures > 0) {
        this.failures -= 1;
        throw new Error('Network request failed');
      }
      return this.apply(user(), request);
    };
  }

  apply(user: string, request: HistorySyncRequest): HistorySnapshot {
    const acc = this.account(user);
    for (const [c, at] of Object.entries(request.clears ?? {})) {
      if (!acc.clears[c] || acc.clears[c] < at!) acc.clears[c] = at!;
      for (const [id, row] of acc.items[c]) if (row.createdAt <= acc.clears[c]) acc.items[c].delete(id);
    }
    for (const [c, list] of Object.entries(request.items ?? {})) {
      for (const item of list as SyncItem[]) {
        if (acc.clears[c] && acc.clears[c] >= item.createdAt) continue;
        const existing = acc.items[c].get(item.id);
        if (!existing) acc.items[c].set(item.id, { payload: item.payload, createdAt: item.createdAt, deletedAt: item.deletedAt });
        else if (item.deletedAt) existing.deletedAt = item.deletedAt;
        else if (existing.deletedAt && item.createdAt > existing.deletedAt) {
          acc.items[c].set(item.id, { payload: item.payload, createdAt: item.createdAt });
        }
      }
    }
    for (const [k, v] of Object.entries(request.values ?? {})) {
      if (!acc.values[k] || acc.values[k].changedAt < v!.changedAt) acc.values[k] = v!;
    }
    for (const c of HISTORY_COLLECTIONS) {
      const cap = HISTORY_CAPS[c];
      const live = [...acc.items[c]].filter(([, r]) => !r.deletedAt).sort((x, y) => (x[1].createdAt < y[1].createdAt ? 1 : -1));
      if (cap !== null) for (const [id] of live.slice(cap)) acc.items[c].delete(id);
    }
    const snapshot: HistorySnapshot = { items: {}, deleted: {}, values: { ...acc.values }, clears: { ...acc.clears } };
    for (const c of HISTORY_COLLECTIONS) {
      const rows = [...acc.items[c]].sort((x, y) => (x[1].createdAt < y[1].createdAt ? -1 : 1));
      const live = rows.filter(([, r]) => !r.deletedAt).map(([id, r]) => ({ id, payload: r.payload, createdAt: r.createdAt }));
      const gone = rows.filter(([, r]) => r.deletedAt).map(([id, r]) => ({ id, deletedAt: r.deletedAt! }));
      if (live.length) snapshot.items[c as HistoryCollection] = live;
      if (gone.length) snapshot.deleted[c as HistoryCollection] = gone;
    }
    return snapshot;
  }

  ids(user: string, c: HistoryCollection): string[] {
    return [...this.account(user).items[c]]
      .filter(([, r]) => !r.deletedAt)
      .sort((x, y) => (x[1].createdAt < y[1].createdAt ? -1 : 1))
      .map(([id]) => id);
  }
}

// ── Helpers ────────────────────────────────────────────────────────────────────────────────

let minute = 0;
function msg(id: string, text = id): AskChatItem {
  minute += 1;
  return { id, kind: 'user_message', role: 'user', text, timestamp: new Date(Date.UTC(2026, 10, 1, 9, minute)) };
}

async function addMessages(...items: AskChatItem[]) {
  await saveAskMessages([...(await loadAskMessages()), ...items]);
}

const localIds = async () => (await loadAskMessages()).map((m) => m.id);

/** Switches to another phone: empty storage, fresh engine. Returns phone A's storage to restore. */
async function newPhone() {
  const keys = await AsyncStorage.getAllKeys();
  const saved = await AsyncStorage.multiGet(keys);
  await AsyncStorage.clear();
  resetHistorySyncForTests();
  return saved;
}

describe('Ask / Narad / guide history sync', () => {
  let server: FakeServer;
  let signedIn = USER_A;

  beforeEach(async () => {
    await AsyncStorage.clear();
    resetHistorySyncForTests();
    server = new FakeServer();
    signedIn = USER_A;
    minute = 0;
    configureHistorySync({ transport: server.transportFor(() => signedIn) });
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    resetHistorySyncForTests();
    (console.warn as jest.Mock).mockRestore();
  });

  it('phone A: a1, a2, a3 and a saved passage; after sign-in on empty phone B everything appears in order', async () => {
    await addMessages(msg('a1', 'What is dharma?'), msg('a2', 'How do I handle anger?'), msg('a3', 'Explain BG 2.47'));
    await saveSavedPassages([{ source: { id: 'bhagavad-gita-2-47', citation_label: 'Bhagavad Gita 2.47' } as never, savedAt: '2026-12-01T09:10:00.000Z' }]);
    await expect(syncHistory(USER_A)).resolves.toBe(true);

    await newPhone();
    configureHistorySync({ transport: server.transportFor(() => signedIn) });
    await expect(syncHistory(USER_A)).resolves.toBe(true);

    await expect(localIds()).resolves.toEqual(['a1', 'a2', 'a3']);
    await expect(loadSavedPassages()).resolves.toEqual([
      expect.objectContaining({ source: expect.objectContaining({ citation_label: 'Bhagavad Gita 2.47' }) }),
    ]);
  });

  it('phone {a1, a2} + server {a2, a3} merge to a1, a2, a3 with a2 once', async () => {
    const [a1, a2, a3] = [msg('a1'), msg('a2'), msg('a3')];
    server.apply(USER_A, {
      items: { ask_messages: [a2, a3].map((m) => ({ id: m.id, payload: { ...m, timestamp: m.timestamp.toISOString() }, createdAt: m.timestamp.toISOString() })) },
    });
    await addMessages(a1, a2);

    await syncHistory(USER_A);

    await expect(localIds()).resolves.toEqual(['a1', 'a2', 'a3']);
    expect(server.ids(USER_A, 'ask_messages')).toEqual(['a1', 'a2', 'a3']);
  });

  it('guide set at 10:00 on the phone and 10:05 on the server: 10:05 wins', async () => {
    server.apply(USER_A, { values: { guide: { value: 'Shiva', changedAt: '2026-12-01T10:05:00.000Z' } } });
    configureHistorySync({ now: () => new Date('2026-12-01T10:00:00.000Z') });
    jest.useFakeTimers({ now: new Date('2026-12-01T10:00:00.000Z'), doNotFake: ['setTimeout', 'clearTimeout', 'setImmediate', 'nextTick', 'queueMicrotask'] });
    await saveGuide('Krishna');
    jest.useRealTimers();

    await syncHistory(USER_A);

    await expect(readGuide()).resolves.toBe('Shiva');
  });

  it('85 messages merge to a6–a85', async () => {
    const all = Array.from({ length: 85 }, (_, i) => msg(`a${i + 1}`));
    server.apply(USER_A, {
      items: { ask_messages: all.slice(0, 45).map((m) => ({ id: m.id, payload: { ...m, timestamp: m.timestamp.toISOString() }, createdAt: m.timestamp.toISOString() })) },
    });
    await saveAskMessages(all.slice(45)); // a46–a85 on the phone

    await syncHistory(USER_A);

    const ids = await localIds();
    expect(ids).toHaveLength(80);
    expect(ids[0]).toBe('a6');
    expect(ids[79]).toBe('a85');
  });

  it('fetch rejects: o1 is shown at once; when fetch works, o1 reaches the server exactly once', async () => {
    server.failures = 1;
    await addMessages(msg('o1'));
    await expect(localIds()).resolves.toEqual(['o1']);
    await expect(syncHistory(USER_A)).resolves.toBe(false);
    expect(server.ids(USER_A, 'ask_messages')).toEqual([]);

    await expect(syncHistory(USER_A)).resolves.toBe(true);
    await syncHistory(USER_A);

    expect(server.ids(USER_A, 'ask_messages')).toEqual(['o1']);
    const carried = server.requests.filter((r) => (r.request.items?.ask_messages ?? []).some((i) => i.id === 'o1'));
    expect(carried).toHaveLength(2); // the failed attempt and the one that worked; never again after
  });

  it('two failed uploads, then success: o1 on the server and the phone', async () => {
    server.failures = 2;
    await addMessages(msg('o1'));
    await syncHistory(USER_A);
    await syncHistory(USER_A);
    await expect(syncHistory(USER_A)).resolves.toBe(true);

    expect(server.ids(USER_A, 'ask_messages')).toEqual(['o1']);
    await expect(localIds()).resolves.toEqual(['o1']);
  });

  it('o1 added offline, the app restarted, network back: o1 is sent', async () => {
    server.failures = 1;
    await addMessages(msg('o1'));
    await syncHistory(USER_A);

    // Restart: a fresh copy of the engine, only the phone's storage survives.
    let engine: typeof import('@/lib/historySync') | undefined;
    jest.isolateModules(() => {
      engine = require('@/lib/historySync');
    });
    engine!.configureHistorySync({ transport: server.transportFor(() => signedIn) });
    await expect(engine!.syncHistory(USER_A)).resolves.toBe(true);
    engine!.resetHistorySyncForTests();

    expect(server.ids(USER_A, 'ask_messages')).toEqual(['o1']);
  });

  it('signed-out s1 + account a1: after sign-in both are on the phone and the server', async () => {
    server.apply(USER_A, {
      items: { ask_messages: [{ id: 'a1', payload: { id: 'a1', kind: 'user_message', role: 'user', text: 'a1', timestamp: '2026-10-30T09:00:00.000Z' }, createdAt: '2026-10-30T09:00:00.000Z' }] },
    });
    await addMessages(msg('s1')); // signed out

    await syncHistory(USER_A); // sign-in

    await expect(localIds()).resolves.toEqual(['a1', 's1']);
    expect(server.ids(USER_A, 'ask_messages')).toEqual(['a1', 's1']);
  });

  it("after sign-out and sign-in as user-b-2222: everything is empty, and no request carries A's o1 under B", async () => {
    await saveGuide('Krishna');
    await syncHistory(USER_A);
    server.failures = 1;
    await addMessages(msg('o1')); // unsent change of A
    await syncHistory(USER_A);

    await prepareHistoryForSignOut(USER_A);
    await expect(localIds()).resolves.toEqual([]);
    await expect(readGuide()).resolves.toBeNull();
    await expect(loadSavedPassages()).resolves.toEqual([]);

    signedIn = USER_B;
    await syncHistory(USER_B);
    await expect(localIds()).resolves.toEqual([]);
    await expect(readGuide()).resolves.toBeNull();
    const underB = server.requests.filter((r) => r.user === USER_B);
    expect(underB.length).toBeGreaterThan(0);
    expect(JSON.stringify(underB)).not.toContain('o1');
    expect(server.ids(USER_B, 'ask_messages')).toEqual([]);

    // A's unsent o1 goes out when A signs in again.
    await prepareHistoryForSignOut(USER_B);
    signedIn = USER_A;
    await syncHistory(USER_A);
    expect(server.ids(USER_A, 'ask_messages')).toEqual(['o1']);
    await expect(localIds()).resolves.toEqual(['o1']);
    await expect(readGuide()).resolves.toBe('Krishna');
  });

  it("clear ask: the server copy is gone and doesn't return from a second phone", async () => {
    await addMessages(msg('a1'), msg('a2'));
    await syncHistory(USER_A);
    const phoneA = await newPhone();

    // Phone B pulls a1, a2 and keeps them.
    configureHistorySync({ transport: server.transportFor(() => signedIn) });
    await syncHistory(USER_A);
    const phoneB = await AsyncStorage.multiGet(await AsyncStorage.getAllKeys());

    // Phone A clears.
    await AsyncStorage.clear();
    await AsyncStorage.multiSet(phoneA as [string, string][]);
    resetHistorySyncForTests();
    configureHistorySync({ transport: server.transportFor(() => signedIn) });
    await clearAskConversation({ clearHistory: true });
    await syncHistory(USER_A);
    expect(server.ids(USER_A, 'ask_messages')).toEqual([]);

    // Phone B syncs again with its older copy: nothing comes back, and B drops them too.
    await AsyncStorage.clear();
    await AsyncStorage.multiSet(phoneB as [string, string][]);
    resetHistorySyncForTests();
    configureHistorySync({ transport: server.transportFor(() => signedIn) });
    await syncHistory(USER_A);
    expect(server.ids(USER_A, 'ask_messages')).toEqual([]);
    await expect(localIds()).resolves.toEqual([]);
  });

  it('a passage unsaved on one phone is removed on the account and stays removed', async () => {
    const passage = { source: { id: 'bg-2-47' } as never, savedAt: '2026-12-01T09:00:00.000Z' };
    await saveSavedPassages([passage]);
    await syncHistory(USER_A);
    await saveSavedPassages([]);
    await syncHistory(USER_A);

    expect(server.ids(USER_A, 'saved_passages')).toEqual([]);
    await expect(loadSavedPassages()).resolves.toEqual([]);
  });

  it('signed out: nothing is sent', async () => {
    await addMessages(msg('s1'));
    await expect(syncHistory(null)).resolves.toBe(false);
    expect(server.requests).toHaveLength(0);
  });
});
