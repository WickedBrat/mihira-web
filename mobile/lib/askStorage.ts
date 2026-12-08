import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AskChatItem,
  AskContextV2,
  AskHistoryTurn,
  AskPastChat,
  AskResponseMode,
  AskSavedPassage,
} from '@core/types/ask';
import {
  noteHistoryCleared,
  noteHistoryListChanged,
  noteHistoryValueChanged,
} from '@/lib/historyLedger';
import { buildPastChat, historyFromMessages, keepPastChats, restoreMessages } from '@/features/ask/pastChats';

const ASK_CONTEXT_KEY = 'ask_v2_context';
const ASK_MESSAGES_KEY = 'ask_v2_messages';
const ASK_MODE_KEY = 'ask_v2_mode';
const ASK_SAVED_PASSAGES_KEY = 'ask_v2_saved_passages';
const ASK_HISTORY_KEY = 'ask_v2_history';
const ASK_CHATS_KEY = 'ask_v2_chats';

export const DEFAULT_ASK_CONTEXT: AskContextV2 = {
  userName: 'Seeker',
  interactionCount: 0,
  lastMode: 'quick',
  lastTopic: null,
  lastQuestion: null,
};

function reviveAskItem(raw: Omit<AskChatItem, 'timestamp'> & { timestamp: string }): AskChatItem {
  return {
    ...raw,
    timestamp: new Date(raw.timestamp),
  } as AskChatItem;
}

export async function loadAskContext(): Promise<AskContextV2> {
  try {
    const raw = await AsyncStorage.getItem(ASK_CONTEXT_KEY);
    if (!raw) return { ...DEFAULT_ASK_CONTEXT };
    return { ...DEFAULT_ASK_CONTEXT, ...(JSON.parse(raw) as Partial<AskContextV2>) };
  } catch {
    return { ...DEFAULT_ASK_CONTEXT };
  }
}

export async function saveAskContext(context: AskContextV2): Promise<void> {
  try {
    await AsyncStorage.setItem(ASK_CONTEXT_KEY, JSON.stringify(context));
    void noteHistoryValueChanged('ask_context');
  } catch (err) {
    console.error('[askStorage] saveAskContext error', err);
  }
}

export async function loadAskMessages(): Promise<AskChatItem[]> {
  try {
    const raw = await AsyncStorage.getItem(ASK_MESSAGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<Omit<AskChatItem, 'timestamp'> & { timestamp: string }>;
    return parsed.map(reviveAskItem);
  } catch {
    return [];
  }
}

export async function saveAskMessages(messages: AskChatItem[]): Promise<void> {
  try {
    await AsyncStorage.setItem(ASK_MESSAGES_KEY, JSON.stringify(messages.slice(-80)));
    noteHistoryListChanged();
  } catch (err) {
    console.error('[askStorage] saveAskMessages error', err);
  }
}

export async function loadAskMode(): Promise<AskResponseMode> {
  try {
    const raw = await AsyncStorage.getItem(ASK_MODE_KEY);
    return raw === 'deep' || raw === 'compare' ? raw : 'quick';
  } catch {
    return 'quick';
  }
}

export async function saveAskMode(mode: AskResponseMode): Promise<void> {
  try {
    await AsyncStorage.setItem(ASK_MODE_KEY, mode);
    void noteHistoryValueChanged('ask_mode');
  } catch (err) {
    console.error('[askStorage] saveAskMode error', err);
  }
}

export async function loadSavedPassages(): Promise<AskSavedPassage[]> {
  try {
    const raw = await AsyncStorage.getItem(ASK_SAVED_PASSAGES_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as AskSavedPassage[];
  } catch {
    return [];
  }
}

export async function saveSavedPassages(passages: AskSavedPassage[]): Promise<void> {
  try {
    await AsyncStorage.setItem(ASK_SAVED_PASSAGES_KEY, JSON.stringify(passages));
    noteHistoryListChanged();
  } catch (err) {
    console.error('[askStorage] saveSavedPassages error', err);
  }
}

export async function loadAskHistory(): Promise<AskHistoryTurn[]> {
  try {
    const raw = await AsyncStorage.getItem(ASK_HISTORY_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as AskHistoryTurn[];
  } catch {
    return [];
  }
}

export async function saveAskHistory(history: AskHistoryTurn[]): Promise<void> {
  try {
    await AsyncStorage.setItem(ASK_HISTORY_KEY, JSON.stringify(history.slice(-8)));
    noteHistoryListChanged();
  } catch (err) {
    console.error('[askStorage] saveAskHistory error', err);
  }
}

export async function clearAskMessages(): Promise<void> {
  try {
    await AsyncStorage.removeItem(ASK_MESSAGES_KEY);
    await noteHistoryCleared(['ask_messages']);
  } catch (err) {
    console.error('[askStorage] clearAskMessages error', err);
  }
}

export async function clearAskHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(ASK_HISTORY_KEY);
    await noteHistoryCleared(['ask_history']);
  } catch (err) {
    console.error('[askStorage] clearAskHistory error', err);
  }
}

export async function clearAskConversation(options: { clearHistory?: boolean } = {}): Promise<void> {
  try {
    await clearAskMessages();
    if (options.clearHistory ?? true) {
      await clearAskHistory();
    }
  } catch (err) {
    console.error('[askStorage] clearAskConversation error', err);
  }
}

export async function clearAskState(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([
      ASK_CONTEXT_KEY,
      ASK_MESSAGES_KEY,
      ASK_MODE_KEY,
      ASK_SAVED_PASSAGES_KEY,
      ASK_HISTORY_KEY,
      ASK_CHATS_KEY,
    ]);
    // Cleared here means cleared on the account too (Profile's "clear ask").
    await noteHistoryCleared(['ask_messages', 'ask_history', 'saved_passages', 'ask_chats']);
    await noteHistoryValueChanged('ask_context');
    await noteHistoryValueChanged('ask_mode');
  } catch (err) {
    console.error('[askStorage] clearAskState error', err);
  }
}

// ── Guidance › Past chats ──────────────────────────────────────────────────────────────────────

function revivePastChat(raw: AskPastChat): AskPastChat {
  const messages = Array.isArray(raw.messages)
    ? (raw.messages as unknown as Array<Omit<AskChatItem, 'timestamp'> & { timestamp: string }>).map(reviveAskItem)
    : [];
  return { ...raw, messages };
}

/** Past chats, most recently active first. */
export async function loadPastChats(): Promise<AskPastChat[]> {
  try {
    const raw = await AsyncStorage.getItem(ASK_CHATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return keepPastChats(
      parsed.filter((c): c is AskPastChat => !!c && typeof c === 'object' && typeof (c as AskPastChat).id === 'string').map(revivePastChat)
    );
  } catch {
    return [];
  }
}

/** A chat left out here is deleted on the account too (the sync engine sees it missing). */
export async function savePastChats(chats: AskPastChat[]): Promise<void> {
  try {
    const kept = keepPastChats(chats);
    if (kept.length) await AsyncStorage.setItem(ASK_CHATS_KEY, JSON.stringify(kept));
    else await AsyncStorage.removeItem(ASK_CHATS_KEY);
    noteHistoryListChanged();
  } catch (err) {
    console.error('[askStorage] savePastChats error', err);
  }
}

/** Empties the current chat and its context, here and on the account, from `at`. */
async function clearCurrentChat(at: Date): Promise<void> {
  await AsyncStorage.multiRemove([ASK_MESSAGES_KEY, ASK_HISTORY_KEY]);
  await noteHistoryCleared(['ask_messages', 'ask_history'], at);
}

/**
 * "New chat": the current conversation (if it has a question) becomes a past chat, and the current
 * chat starts empty. Returns the past chats after the change.
 */
export async function startNewAskChat(current: AskChatItem[], now: Date = new Date()): Promise<AskPastChat[]> {
  const chats = await loadPastChats();
  const archived = buildPastChat(current, now);
  const next = archived ? [archived, ...chats] : chats;
  try {
    if (archived) await savePastChats(next);
    await clearCurrentChat(now);
  } catch (err) {
    console.error('[askStorage] startNewAskChat error', err);
  }
  return keepPastChats(next);
}

/**
 * "Continue this chat": the current conversation is set aside as a past chat (if it has a question),
 * and the chosen one becomes current again, with its context, so follow-ups make sense.
 */
export async function continuePastChat(
  id: string,
  current: AskChatItem[],
  now: Date = new Date()
): Promise<{ messages: AskChatItem[]; pastChats: AskPastChat[] } | null> {
  const chats = await loadPastChats();
  const chosen = chats.find((chat) => chat.id === id);
  if (!chosen) return null;
  const archived = buildPastChat(current, now);
  const rest = chats.filter((chat) => chat.id !== id);
  const next = archived ? [archived, ...rest] : rest;
  const messages = restoreMessages(chosen, now);
  try {
    await savePastChats(next);
    await clearCurrentChat(now);
    await saveAskMessages(messages);
    await saveAskHistory(historyFromMessages(messages));
  } catch (err) {
    console.error('[askStorage] continuePastChat error', err);
  }
  return { messages, pastChats: keepPastChats(next) };
}

export async function deletePastChat(id: string): Promise<AskPastChat[]> {
  const next = (await loadPastChats()).filter((chat) => chat.id !== id);
  await savePastChats(next);
  return next;
}
