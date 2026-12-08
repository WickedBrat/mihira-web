// Guidance › Past chats: storage (New chat, continue, delete) over an in-memory AsyncStorage.
const mockStore = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (k: string) => mockStore.get(k) ?? null),
  setItem: jest.fn(async (k: string, v: string) => { mockStore.set(k, v); }),
  removeItem: jest.fn(async (k: string) => { mockStore.delete(k); }),
  multiRemove: jest.fn(async (keys: string[]) => { keys.forEach((k) => mockStore.delete(k)); }),
}));
jest.mock('@/lib/historyLedger', () => ({
  noteHistoryCleared: jest.fn(async () => undefined),
  noteHistoryListChanged: jest.fn(),
  noteHistoryValueChanged: jest.fn(async () => undefined),
}));

import type { AskChatItem, ScriptureGuideResponse } from '@core/types/ask';
import { noteHistoryCleared } from '@/lib/historyLedger';
import {
  continuePastChat,
  deletePastChat,
  loadAskMessages,
  loadPastChats,
  savePastChats,
  startNewAskChat,
} from '@/lib/askStorage';
import { buildPastChat, PAST_CHAT_LIMIT } from '@/features/ask/pastChats';

const response = (summary: string): ScriptureGuideResponse => ({
  mode: 'quick',
  topic: 'family',
  answer: { title: 't', summary, practical_guidance: 'g' },
  sources: [],
  interpretation: { synthesis: 's' },
  action_steps: [],
  follow_up_prompts: [],
  safety: { has_boundary: false },
});

function turn(n: number, question: string, at: Date): AskChatItem[] {
  return [
    { id: `ask-user-${n}`, kind: 'user_message', role: 'user', text: question, timestamp: at },
    { id: `ask-ai-${n}`, kind: 'assistant_response', role: 'ai', prompt: question, timestamp: new Date(at.getTime() + 5000), response: response(`s${n}`) },
  ];
}

describe('past chat storage', () => {
  beforeEach(() => {
    mockStore.clear();
    jest.clearAllMocks();
  });

  it('New chat keeps the conversation as a past chat and empties the current chat', async () => {
    const current = turn(1, 'How do I respond to my parents?', new Date('2026-12-03T09:00:00Z'));
    mockStore.set('ask_v2_messages', JSON.stringify(current));
    const now = new Date('2026-12-06T10:00:00Z');

    const chats = await startNewAskChat(current, now);

    expect(chats).toHaveLength(1);
    expect(chats[0]).toEqual(expect.objectContaining({
      title: 'How do I respond to my parents?',
      topic: 'family',
      questionCount: 1,
      startedAt: '2026-12-03T09:00:00.000Z',
      lastActiveAt: '2026-12-03T09:00:05.000Z',
      archivedAt: now.toISOString(),
    }));
    expect(await loadAskMessages()).toEqual([]);
    expect(noteHistoryCleared).toHaveBeenCalledWith(['ask_messages', 'ask_history'], now);
    const stored = await loadPastChats();
    expect(stored[0].messages[0].timestamp).toBeInstanceOf(Date);
  });

  it('New chat on an empty chat keeps nothing', async () => {
    const chats = await startNewAskChat([], new Date());
    expect(chats).toEqual([]);
    expect(mockStore.has('ask_v2_chats')).toBe(false);
  });

  it('continuing swaps the chosen chat in, newer than the clear, with its first times kept', async () => {
    const old = buildPastChat(turn(1, 'Old?', new Date('2026-11-24T08:00:00Z')), new Date('2026-11-25T00:00:00Z'))!;
    await savePastChats([old]);
    const current = turn(2, 'Current?', new Date('2026-12-06T09:00:00Z'));
    const now = new Date('2026-12-06T10:00:00Z');

    const result = await continuePastChat(old.id, current, now);

    expect(result).not.toBeNull();
    expect(result!.messages.map((m) => m.id)).toEqual(['ask-user-1', 'ask-ai-1']);
    for (const m of result!.messages) expect(m.timestamp.getTime()).toBeGreaterThan(now.getTime());
    expect(result!.messages[0].originalTimestamp).toBe('2026-11-24T08:00:00.000Z');
    expect(result!.pastChats.map((c) => c.title)).toEqual(['Current?']);
    expect((await loadAskMessages()).map((m) => m.id)).toEqual(['ask-user-1', 'ask-ai-1']);
    const history = JSON.parse(mockStore.get('ask_v2_history')!);
    expect(history).toEqual([expect.objectContaining({ question: 'Old?', summary: 's1' })]);
  });

  it('continuing a chat that is gone does nothing', async () => {
    expect(await continuePastChat('missing', [], new Date())).toBeNull();
  });

  it('deletes one past chat', async () => {
    const a = buildPastChat(turn(1, 'A?', new Date('2026-12-01T08:00:00Z')), new Date('2026-12-01T09:00:00Z'))!;
    const b = buildPastChat(turn(2, 'B?', new Date('2026-12-02T08:00:00Z')), new Date('2026-12-02T09:00:00Z'))!;
    await savePastChats([a, b]);
    expect((await deletePastChat(a.id)).map((c) => c.title)).toEqual(['B?']);
    expect((await loadPastChats()).map((c) => c.title)).toEqual(['B?']);
  });

  it('keeps the newest 30', async () => {
    const chats = Array.from({ length: PAST_CHAT_LIMIT + 3 }, (_, i) =>
      buildPastChat(turn(i, `Q${i}?`, new Date(Date.UTC(2026, 9, 1 + i))), new Date(Date.UTC(2026, 9, 1 + i, 1)))!
    );
    await savePastChats(chats);
    const kept = await loadPastChats();
    expect(kept).toHaveLength(PAST_CHAT_LIMIT);
    expect(kept[0].title).toBe(`Q${PAST_CHAT_LIMIT + 2}?`);
    expect(kept.some((c) => c.title === 'Q0?')).toBe(false);
  });
});
