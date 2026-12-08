import { useUser } from '@/lib/auth';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AskChatItem,
  AskContextV2,
  AskPastChat,
  AskSavedPassage,
  ScriptureGuideResponse,
  ScriptureSource,
} from '@core/types/ask';
import { apiFetch } from '@/lib/apiFetch';
import { onHistoryUpdated } from '@/lib/historySync';
import { recordVowPart } from '@/lib/vow';
import { readUsageLimit, UsageLimitError, type UsageLimitInfo } from '@/lib/usageClient';
import { ApiError, resolveRequestErrorKind, type RequestErrorKind } from '@/lib/requestError';
import { getSupabaseClient } from '@/lib/supabase';
import { analytics } from '@/lib/analytics';
import {
  DEFAULT_ASK_CONTEXT,
  clearAskConversation,
  continuePastChat,
  deletePastChat as removePastChat,
  loadAskContext,
  loadAskMessages,
  loadPastChats,
  loadSavedPassages,
  startNewAskChat,
  saveAskContext,
  saveAskHistory,
  saveAskMessages,
  saveSavedPassages,
} from '@/lib/askStorage';
import { historyFromMessages, summarizeChat } from '@/features/ask/pastChats';

const PAGE_SIZE = 12;

/** Older builds saved a "Something Went Wrong" card into history; those are dropped on load. */
const LEGACY_ERROR_ID_PREFIX = 'ask-ai-error-';

/** A question that could not be answered. It is back in the input; it is never saved to history. */
export interface AskSendError {
  kind: RequestErrorKind;
  prompt: string;
}

export interface UseAskStateOptions {
  /** The server refused the question with 429 (free limit reached): show the paywall. */
  onUsageLimit?: (info: UsageLimitInfo) => void;
  /** Injected in tests; defaults to checkInternetReachable. */
  checkOnline?: () => Promise<boolean>;
}

/** Whether this app run has already set aside the chat left open last time (once per app start). */
let hasStartedFresh = false;

/** Tests: behave as if the app had just started. */
export function resetAppStartForTests() {
  hasStartedFresh = false;
}

export function useAskState(options: UseAskStateOptions = {}) {
  const onUsageLimitRef = useRef(options.onUsageLimit);
  onUsageLimitRef.current = options.onUsageLimit;
  const checkOnlineRef = useRef(options.checkOnline);
  checkOnlineRef.current = options.checkOnline;
  const [sendError, setSendError] = useState<AskSendError | null>(null);
  const { user } = useUser();
  const allMessagesRef = useRef<AskChatItem[]>([]);
  const [messages, setMessages] = useState<AskChatItem[]>([]);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [inputText, setInputText] = useState('');
  const [savedPassages, setSavedPassages] = useState<AskSavedPassage[]>([]);
  const [pastChats, setPastChats] = useState<AskPastChat[]>([]);
  const [askContext, setAskContext] = useState<AskContextV2>({ ...DEFAULT_ASK_CONTEXT });
  const [isContextLoaded, setIsContextLoaded] = useState(false);
  const askContextRef = useRef<AskContextV2>({ ...DEFAULT_ASK_CONTEXT });
  const mode = 'quick' as const;

  useEffect(() => {
    const load = async () => {
      const [context, loadedMessages, storedPassages, storedChats] = await Promise.all([
        loadAskContext(),
        loadAskMessages(),
        loadSavedPassages(),
        loadPastChats(),
      ]);
      const storedMessages = loadedMessages.filter((item) => !item.id.startsWith(LEGACY_ERROR_ID_PREFIX));
      if (storedMessages.length !== loadedMessages.length) {
        saveAskMessages(storedMessages).catch(() => {});
      }

      // Each app start opens on a fresh Seek Guidance: the chat left open last time moves to Past chats.
      let currentMessages = storedMessages;
      let currentChats = storedChats;
      if (!hasStartedFresh) {
        hasStartedFresh = true;
        if (storedMessages.some((item) => item.kind === 'user_message')) {
          currentChats = await startNewAskChat(storedMessages);
          currentMessages = [];
        }
      }

      setAskContext(context);
      askContextRef.current = context;
      setSavedPassages(storedPassages);
      setPastChats(currentChats);
      allMessagesRef.current = currentMessages;
      const slice = currentMessages.slice(Math.max(0, currentMessages.length - PAGE_SIZE));
      setMessages(slice);
      setHasMoreMessages(currentMessages.length > PAGE_SIZE);
      setIsContextLoaded(true);
    };

    load();
    // History synced from the account (or cleared at sign-out): show the phone's new copy.
    return onHistoryUpdated(() => {
      void load();
    });
  }, []);

  useEffect(() => {
    if (!user?.firstName) return;
    setAskContext((prev) => {
      if (prev.userName !== 'Seeker') return prev;
      const next = { ...prev, userName: user.firstName! };
      askContextRef.current = next;
      saveAskContext(next).catch(() => {});
      return next;
    });
  }, [user?.firstName]);

  const loadMoreMessages = useCallback(() => {
    const all = allMessagesRef.current;
    setMessages((prev) => {
      const currentStart = all.length - prev.length;
      if (currentStart <= 0) return prev;
      const newStart = Math.max(0, currentStart - PAGE_SIZE);
      setHasMoreMessages(newStart > 0);
      return all.slice(newStart);
    });
  }, []);

  const toggleSavedPassage = useCallback(async (source: ScriptureSource) => {
    setSavedPassages((prev) => {
      const exists = prev.some((entry) => entry.source.id === source.id);
      const next = exists
        ? prev.filter((entry) => entry.source.id !== source.id)
        : [...prev, { source, savedAt: new Date().toISOString() }];

      saveSavedPassages(next).catch(() => {});
      analytics.askPassageSaved({
        source_id: source.id,
        scripture: source.scripture,
        saved: !exists,
      });
      return next;
    });
  }, []);

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;
    setSendError(null);

    const userMessage: AskChatItem = {
      id: `ask-user-${Date.now()}`,
      kind: 'user_message',
      role: 'user',
      text: trimmed,
      timestamp: new Date(),
    };

    // The chat's own earlier answers go with the question, so each chat keeps its own context.
    const history = historyFromMessages(allMessagesRef.current);
    const nextAllMessages = [...allMessagesRef.current, userMessage];
    allMessagesRef.current = nextAllMessages;
    setMessages((prev) => [...prev, userMessage]);
    setIsTyping(true);
    setInputText('');
    // Set once the answer is on screen: a later failure (saving context/history) is not a failed question.
    let answered = false;

    try {
      analytics.askSubmitted({
        mode,
        message_length: trimmed.length,
        conversation_length: nextAllMessages.length,
      });

      // Best-effort token fetch for server-side query logging only — must never
      // block or fail the core Guidance request if getSession() rejects.
      let session: { access_token?: string } | null = null;
      try {
        ({ data: { session } } = await getSupabaseClient().auth.getSession());
      } catch {
        session = null;
      }

      const response = await apiFetch('/api/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({
          message: trimmed,
          mode,
          history,
          userContext: askContextRef.current,
        }),
      });

      const limit = await readUsageLimit(response, 'ask');
      if (limit) throw new UsageLimitError(limit);

      if (!response.ok) {
        const errData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
        throw new ApiError((errData as { error?: string }).error ?? `HTTP ${response.status}`, response.status);
      }

      const parsed = await response.json() as ScriptureGuideResponse;
      // An answered Saarthi question is part of the Mastery vow.
      void recordVowPart('saarthi').catch(() => {});
      const assistantMessage: AskChatItem = {
        id: `ask-ai-${Date.now()}`,
        kind: 'assistant_response',
        role: 'ai',
        prompt: trimmed,
        timestamp: new Date(),
        response: parsed,
      };

      const fullHistory = [...nextAllMessages, assistantMessage];
      allMessagesRef.current = fullHistory;
      await saveAskMessages(fullHistory);
      setMessages((prev) => [...prev, assistantMessage]);
      answered = true;

      const nextContext: AskContextV2 = {
        ...askContextRef.current,
        interactionCount: askContextRef.current.interactionCount + 1,
        lastMode: mode,
        lastTopic: parsed.topic,
        lastQuestion: trimmed,
      };

      askContextRef.current = nextContext;
      setAskContext(nextContext);
      await saveAskContext(nextContext);

      // Kept for builds that still read the stored history.
      await saveAskHistory(historyFromMessages(fullHistory));
    } catch (err) {
      if (err instanceof UsageLimitError) {
        // Not an error to show in the chat: take the question back out (it was not answered) and
        // put it back in the input, then let the screen show the paywall.
        allMessagesRef.current = allMessagesRef.current.filter((item) => item.id !== userMessage.id);
        setMessages((prev) => prev.filter((item) => item.id !== userMessage.id));
        setInputText(trimmed);
        onUsageLimitRef.current?.(err.info);
        return;
      }
      console.error('[ask] sendMessage error:', err);
      if (answered) return;
      // Nothing is lost: take the unanswered question out of the thread (it was never saved),
      // put it back in the input, and let the screen offer to send it again.
      allMessagesRef.current = allMessagesRef.current.filter((item) => item.id !== userMessage.id);
      setMessages((prev) => prev.filter((item) => item.id !== userMessage.id));
      setInputText(trimmed);
      setIsTyping(false);
      const kind = await resolveRequestErrorKind(err, checkOnlineRef.current);
      analytics.askFailed({ error_kind: kind });
      setSendError({ kind, prompt: trimmed });
    } finally {
      setIsTyping(false);
    }
  }, [isTyping, mode]);

  const dismissSendError = useCallback(() => setSendError(null), []);

  const clearChat = useCallback(async (options?: { clearHistory?: boolean }) => {
    setSendError(null);
    allMessagesRef.current = [];
    setMessages([]);
    setHasMoreMessages(false);
    await clearAskConversation(options);
  }, []);

  const showMessages = useCallback((all: AskChatItem[]) => {
    allMessagesRef.current = all;
    setMessages(all.slice(Math.max(0, all.length - PAGE_SIZE)));
    setHasMoreMessages(all.length > PAGE_SIZE);
  }, []);

  /** "New chat": the current conversation moves to Past chats and an empty one opens. */
  const startNewChat = useCallback(async () => {
    if (isTyping) return;
    setSendError(null);
    const current = allMessagesRef.current;
    showMessages([]);
    setInputText('');
    setPastChats(await startNewAskChat(current));
    analytics.askNewChat({ had_messages: current.length > 0 });
  }, [isTyping, showMessages]);

  /** "Continue this chat": it becomes the current chat again; the current one moves to Past chats. */
  const continueChat = useCallback(async (id: string) => {
    if (isTyping) return false;
    setSendError(null);
    const result = await continuePastChat(id, allMessagesRef.current);
    if (!result) return false;
    showMessages(result.messages);
    setPastChats(result.pastChats);
    analytics.askPastChatContinued({ message_count: result.messages.length });
    return true;
  }, [isTyping, showMessages]);

  /** Past chats may change on the past-chat screen (deleted there). */
  const refreshPastChats = useCallback(async () => {
    setPastChats(await loadPastChats());
  }, []);

  // `messages` changes whenever the whole chat does (paging aside), so this stays current.
  const currentChat = useMemo(() => summarizeChat(allMessagesRef.current), [messages]);

  const deletePastChat = useCallback(async (id: string) => {
    setPastChats((prev) => prev.filter((chat) => chat.id !== id));
    setPastChats(await removePastChat(id));
  }, []);

  const setFollowUpPrompt = useCallback((prompt: string) => {
    analytics.askFollowUpPromptTapped({ prompt_length: prompt.length });
    setInputText(prompt);
  }, []);

  return {
    messages,
    hasMoreMessages,
    loadMoreMessages,
    isTyping,
    inputText,
    setInputText,
    sendMessage,
    clearChat,
    askContext,
    isContextLoaded,
    savedPassages,
    toggleSavedPassage,
    pastChats,
    currentChat,
    refreshPastChats,
    startNewChat,
    continueChat,
    deletePastChat,
    setFollowUpPrompt,
    sendError,
    dismissSendError,
  };
}
