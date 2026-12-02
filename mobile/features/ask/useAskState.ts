import { useUser } from '@/lib/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AskChatItem,
  AskContextV2,
  AskHistoryTurn,
  AskSavedPassage,
  AskTopic,
  ScriptureGuideResponse,
  ScriptureSource,
} from '@core/types/ask';
import { apiFetch } from '@/lib/apiFetch';
import { onHistoryUpdated } from '@/lib/historySync';
import { recordVowPart } from '@/lib/vow';
import { readUsageLimit, UsageLimitError, type UsageLimitInfo } from '@/lib/usageClient';
import { getSupabaseClient } from '@/lib/supabase';
import { analytics } from '@/lib/analytics';
import {
  DEFAULT_ASK_CONTEXT,
  clearAskConversation,
  loadAskContext,
  loadAskHistory,
  loadAskMessages,
  loadSavedPassages,
  saveAskContext,
  saveAskHistory,
  saveAskMessages,
  saveSavedPassages,
} from '@/lib/askStorage';

const PAGE_SIZE = 12;

export interface UseAskStateOptions {
  /** The server refused the question with 429 (free limit reached): show the paywall. */
  onUsageLimit?: (info: UsageLimitInfo) => void;
}

export function useAskState(options: UseAskStateOptions = {}) {
  const onUsageLimitRef = useRef(options.onUsageLimit);
  onUsageLimitRef.current = options.onUsageLimit;
  const { user } = useUser();
  const allMessagesRef = useRef<AskChatItem[]>([]);
  const [messages, setMessages] = useState<AskChatItem[]>([]);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [inputText, setInputText] = useState('');
  const [savedPassages, setSavedPassages] = useState<AskSavedPassage[]>([]);
  const [askContext, setAskContext] = useState<AskContextV2>({ ...DEFAULT_ASK_CONTEXT });
  const [isContextLoaded, setIsContextLoaded] = useState(false);
  const askContextRef = useRef<AskContextV2>({ ...DEFAULT_ASK_CONTEXT });
  const mode = 'quick' as const;

  useEffect(() => {
    const load = async () => {
      const [context, storedMessages, storedPassages] = await Promise.all([
        loadAskContext(),
        loadAskMessages(),
        loadSavedPassages(),
      ]);

      setAskContext(context);
      askContextRef.current = context;
      setSavedPassages(storedPassages);
      allMessagesRef.current = storedMessages;
      const slice = storedMessages.slice(Math.max(0, storedMessages.length - PAGE_SIZE));
      setMessages(slice);
      setHasMoreMessages(storedMessages.length > PAGE_SIZE);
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

    const userMessage: AskChatItem = {
      id: `ask-user-${Date.now()}`,
      kind: 'user_message',
      role: 'user',
      text: trimmed,
      timestamp: new Date(),
    };

    const nextAllMessages = [...allMessagesRef.current, userMessage];
    allMessagesRef.current = nextAllMessages;
    setMessages((prev) => [...prev, userMessage]);
    setIsTyping(true);
    setInputText('');

    try {
      const history = await loadAskHistory();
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
        throw new Error((errData as { error?: string }).error ?? `HTTP ${response.status}`);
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

      const nextHistory: AskHistoryTurn[] = [
        ...history,
        {
          question: trimmed,
          summary: parsed.answer.summary,
          mode,
          topic: parsed.topic as AskTopic,
          sourceIds: parsed.sources.map((source) => source.id),
        },
      ];
      await saveAskHistory(nextHistory);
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
      const errorMessage: AskChatItem = {
        id: `ask-ai-error-${Date.now()}`,
        kind: 'assistant_response',
        role: 'ai',
        prompt: trimmed,
        timestamp: new Date(),
        response: {
          mode,
          topic: 'general',
          answer: {
            title: 'Something Went Wrong',
            summary: 'Mihira could not complete this request.',
            practical_guidance: 'Something went wrong. Please try again later.',
          },
          sources: [],
          interpretation: {
            synthesis: 'No scripture-grounded answer was returned because the request failed before synthesis completed.',
          },
          action_steps: ['Try the request again.', 'Shorten the question if needed.'],
          follow_up_prompts: [],
          safety: { has_boundary: false },
        },
      };
      const fullHistory = [...allMessagesRef.current, errorMessage];
      allMessagesRef.current = fullHistory;
      await saveAskMessages(fullHistory);
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  }, [isTyping, mode]);

  const clearChat = useCallback(async (options?: { clearHistory?: boolean }) => {
    allMessagesRef.current = [];
    setMessages([]);
    setHasMoreMessages(false);
    await clearAskConversation(options);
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
    setFollowUpPrompt,
  };
}
