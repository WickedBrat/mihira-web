import type { AskChatItem, AskPastChat } from '@core/types/ask';
import {
  buildPastChat,
  chatDateLabel,
  groupPastChats,
  historyFromMessages,
  PAST_CHAT_MESSAGE_LIMIT,
  questionCountLabel,
  shownTime,
  summarizeChat,
  topicLabel,
} from '@/features/ask/pastChats';

const user = (n: number, at: Date): AskChatItem => ({ id: `u${n}`, kind: 'user_message', role: 'user', text: `Q${n}?`, timestamp: at });
const ai = (n: number, at: Date): AskChatItem => ({
  id: `a${n}`, kind: 'assistant_response', role: 'ai', prompt: `Q${n}?`, timestamp: at,
  response: {
    mode: 'quick', topic: 'grief', answer: { title: 't', summary: `S${n}`, practical_guidance: 'g' },
    sources: [{ id: `src${n}` } as never], interpretation: { synthesis: 's' }, action_steps: [], follow_up_prompts: [], safety: { has_boundary: false },
  },
});

describe('pastChats helpers', () => {
  it('builds nothing from a chat without a question', () => {
    expect(buildPastChat([])).toBeNull();
    expect(summarizeChat([])).toBeNull();
  });

  it('keeps the last 40 messages but counts every question', () => {
    const messages: AskChatItem[] = [];
    for (let i = 0; i < 30; i++) messages.push(user(i, new Date(2026, 0, 1, 0, i)), ai(i, new Date(2026, 0, 1, 0, i, 30)));
    const chat = buildPastChat(messages, new Date(2026, 0, 2))!;
    expect(chat.messages).toHaveLength(PAST_CHAT_MESSAGE_LIMIT);
    expect(chat.questionCount).toBe(30);
    expect(chat.title).toBe('Q0?');
    expect(chat.topic).toBe('grief');
  });

  it('uses the first time of a restored message', () => {
    const item = { ...user(1, new Date('2026-12-06T10:00:00Z')), originalTimestamp: '2026-11-01T08:00:00.000Z' };
    expect(shownTime(item).toISOString()).toBe('2026-11-01T08:00:00.000Z');
    expect(shownTime(user(2, new Date('2026-12-06T10:00:00Z'))).toISOString()).toBe('2026-12-06T10:00:00.000Z');
  });

  it('turns answers into the last 8 history turns', () => {
    const messages: AskChatItem[] = [];
    for (let i = 0; i < 10; i++) messages.push(user(i, new Date()), ai(i, new Date()));
    const history = historyFromMessages(messages);
    expect(history).toHaveLength(8);
    expect(history[0]).toEqual({ question: 'Q2?', summary: 'S2', mode: 'quick', topic: 'grief', sourceIds: ['src2'] });
  });

  it('labels dates, counts and topics', () => {
    const now = new Date(2026, 11, 6, 12);
    expect(chatDateLabel(new Date(2026, 11, 6, 8).toISOString(), now)).toBe('Today');
    expect(chatDateLabel(new Date(2026, 11, 5, 8).toISOString(), now)).toBe('Yesterday');
    expect(chatDateLabel(new Date(2026, 11, 3, 8).toISOString(), now)).toBe('Thu, 3 Dec');
    expect(chatDateLabel(new Date(2026, 10, 24, 8).toISOString(), now)).toBe('24 Nov');
    expect(chatDateLabel(new Date(2025, 10, 24, 8).toISOString(), now)).toBe('24 Nov 2025');
    expect(questionCountLabel(1)).toBe('1 question');
    expect(questionCountLabel(3)).toBe('3 questions');
    expect(topicLabel('career_dharma')).toBe('Career');
    expect(topicLabel('general')).toBeNull();
  });

  it('groups into This week and Earlier', () => {
    const now = new Date(2026, 11, 6, 12);
    const chat = (id: string, d: Date) => ({ id, lastActiveAt: d.toISOString() }) as AskPastChat;
    const groups = groupPastChats([chat('a', new Date(2026, 11, 1, 9)), chat('b', new Date(2026, 10, 29, 9))], now);
    expect(groups.map((g) => [g.title, g.chats.map((c) => c.id)])).toEqual([['This week', ['a']], ['Earlier', ['b']]]);
  });
});
