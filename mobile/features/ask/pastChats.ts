// Guidance › Past chats: pure helpers. A past chat is an earlier conversation set aside with
// "New chat"; continuing one makes it the current chat again.
import type { AskChatItem, AskHistoryTurn, AskPastChat, AskTopic } from '@core/types/ask';

/** The account keeps the newest 30 past chats, each with its last 40 messages. */
export const PAST_CHAT_LIMIT = 30;
export const PAST_CHAT_MESSAGE_LIMIT = 40;
/** The most earlier answers sent with a question, as before. */
export const ASK_HISTORY_LIMIT = 8;

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_MS = 24 * 60 * 60 * 1000;

/** When a message was really sent: its first time if it came back from a past chat. */
export function shownTime(item: AskChatItem): Date {
  if (item.originalTimestamp) {
    const original = new Date(item.originalTimestamp);
    if (!Number.isNaN(original.getTime())) return original;
  }
  return item.timestamp;
}

function newChatId(now: Date): string {
  return `chat-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** The current conversation as a past chat, or null when it has no question in it. */
export function buildPastChat(messages: AskChatItem[], now: Date = new Date()): AskPastChat | null {
  const questions = messages.filter((m) => m.kind === 'user_message');
  if (!questions.length) return null;
  const firstAnswer = messages.find((m) => m.kind === 'assistant_response');
  const first = messages[0];
  const last = messages[messages.length - 1];
  return {
    id: newChatId(now),
    title: questions[0].kind === 'user_message' ? questions[0].text : '',
    topic: firstAnswer?.kind === 'assistant_response' ? ((firstAnswer.response.topic as AskTopic) ?? null) : null,
    startedAt: shownTime(first).toISOString(),
    lastActiveAt: shownTime(last).toISOString(),
    archivedAt: now.toISOString(),
    questionCount: questions.length,
    messages: messages.slice(-PAST_CHAT_MESSAGE_LIMIT),
  };
}

/**
 * A past chat's messages as the current chat again. Each keeps its id and its first time (shown under
 * it), and gets a new timestamp after `after`: the account drops current-chat messages from before
 * the last "New chat", so restored ones must be newer than it.
 */
export function restoreMessages(chat: AskPastChat, after: Date): AskChatItem[] {
  return chat.messages.map((item, index) => ({
    ...item,
    originalTimestamp: shownTime(item).toISOString(),
    timestamp: new Date(after.getTime() + 1 + index),
  }));
}

/** The earlier answers sent with the next question: the chat's last 8. */
export function historyFromMessages(messages: AskChatItem[]): AskHistoryTurn[] {
  const turns: AskHistoryTurn[] = [];
  for (const item of messages) {
    if (item.kind !== 'assistant_response') continue;
    turns.push({
      question: item.prompt,
      summary: item.response.answer?.summary ?? '',
      mode: 'quick',
      topic: (item.response.topic as AskTopic) ?? 'general',
      sourceIds: (item.response.sources ?? []).map((source) => source.id),
    });
  }
  return turns.slice(-ASK_HISTORY_LIMIT);
}

export interface CurrentChatSummary {
  title: string;
  topic: AskTopic | null;
  lastActiveAt: string;
  questionCount: number;
}

/** The current chat as a row in Past chats, or null when it has no question yet. */
export function summarizeChat(messages: AskChatItem[]): CurrentChatSummary | null {
  const chat = buildPastChat(messages, new Date(0));
  return chat ? { title: chat.title, topic: chat.topic, lastActiveAt: chat.lastActiveAt, questionCount: chat.questionCount } : null;
}

/** Newest first, at most 30 (kept by when they were set aside). */
export function keepPastChats(chats: AskPastChat[]): AskPastChat[] {
  const byId = new Map<string, AskPastChat>();
  for (const chat of chats) if (chat?.id && !byId.has(chat.id)) byId.set(chat.id, chat);
  const kept = [...byId.values()]
    .sort((a, b) => b.archivedAt.localeCompare(a.archivedAt))
    .slice(0, PAST_CHAT_LIMIT);
  return kept.sort((a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt) || b.archivedAt.localeCompare(a.archivedAt));
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** "Today", "Yesterday", "Wed, 3 Dec" within the week, else "24 Nov" (with the year if not this one). */
export function chatDateLabel(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const days = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  const dayMonth = `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]}`;
  if (days < 7) return `${WEEKDAYS[date.getDay()]}, ${dayMonth}`;
  return date.getFullYear() === now.getFullYear() ? dayMonth : `${dayMonth} ${date.getFullYear()}`;
}

export function questionCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'question' : 'questions'}`;
}

/** "Purpose" from "career_dharma"-style topics; null for general or unknown. */
export function topicLabel(topic: AskTopic | null | undefined): string | null {
  switch (topic) {
    case 'career_dharma': return 'Career';
    case 'relationships': return 'Relationships';
    case 'family': return 'Family';
    case 'grief': return 'Grief';
    case 'anger': return 'Anger';
    case 'fear': return 'Fear';
    case 'discipline': return 'Discipline';
    case 'self_worth': return 'Self-worth';
    case 'purpose': return 'Purpose';
    case 'wealth': return 'Wealth';
    case 'devotion': return 'Devotion';
    default: return null;
  }
}

export interface PastChatGroup {
  title: 'This week' | 'Earlier';
  chats: AskPastChat[];
}

/** Chats active in the last 7 days, then the rest. Empty groups are left out. */
export function groupPastChats(chats: AskPastChat[], now: Date = new Date()): PastChatGroup[] {
  const weekStart = startOfDay(now) - 6 * DAY_MS;
  const recent: AskPastChat[] = [];
  const earlier: AskPastChat[] = [];
  for (const chat of chats) (new Date(chat.lastActiveAt).getTime() >= weekStart ? recent : earlier).push(chat);
  const groups: PastChatGroup[] = [];
  if (recent.length) groups.push({ title: 'This week', chats: recent });
  if (earlier.length) groups.push({ title: 'Earlier', chats: earlier });
  return groups;
}
