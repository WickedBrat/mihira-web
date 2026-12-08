import { renderHook, act, waitFor } from '@testing-library/react-native';
import type { ScriptureGuideResponse } from '@core/types/ask';

jest.mock('@/lib/auth', () => ({
  useUser: jest.fn(),
}));

jest.mock('@/lib/apiFetch', () => ({
  apiFetch: jest.fn(),
}));

jest.mock('@/lib/analytics', () => ({
  analytics: {
    askSubmitted: jest.fn(),
    askPassageSaved: jest.fn(),
    askFollowUpPromptTapped: jest.fn(),
    askFailed: jest.fn(),
    askNewChat: jest.fn(),
    askPastChatContinued: jest.fn(),
  },
}));

jest.mock('@/lib/supabase', () => ({
  getSupabaseClient: jest.fn(),
}));

jest.mock('@/lib/askStorage', () => ({
  DEFAULT_ASK_CONTEXT: {
    userName: 'Seeker',
    interactionCount: 0,
    lastMode: 'quick',
    lastTopic: null,
    lastQuestion: null,
  },
  clearAskConversation: jest.fn(),
  loadAskContext: jest.fn(),
  loadAskHistory: jest.fn(),
  loadAskMessages: jest.fn(),
  loadSavedPassages: jest.fn(),
  saveAskContext: jest.fn(),
  saveAskHistory: jest.fn(),
  saveAskMessages: jest.fn(),
  saveSavedPassages: jest.fn(),
  loadPastChats: jest.fn().mockResolvedValue([]),
  startNewAskChat: jest.fn(),
  continuePastChat: jest.fn(),
  deletePastChat: jest.fn(),
}));

import { useUser } from '@/lib/auth';
import { apiFetch } from '@/lib/apiFetch';
import { getSupabaseClient } from '@/lib/supabase';
import {
  loadAskContext,
  loadAskHistory,
  loadAskMessages,
  loadSavedPassages,
  saveAskHistory,
  saveAskMessages,
  loadPastChats,
  startNewAskChat,
  continuePastChat,
  DEFAULT_ASK_CONTEXT,
} from '@/lib/askStorage';
import { resetAppStartForTests, useAskState } from '@/features/ask/useAskState';

const mockResponse: ScriptureGuideResponse = {
  mode: 'quick',
  topic: 'career_dharma',
  answer: { title: 'Test', summary: 'summary', practical_guidance: 'guidance' },
  sources: [],
  interpretation: { synthesis: 'synthesis' },
  action_steps: [],
  follow_up_prompts: [],
  safety: { has_boundary: false },
};

describe('useAskState bearer token attachment', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useUser as jest.Mock).mockReturnValue({ user: { id: 'user_123', firstName: null } });
    (loadAskContext as jest.Mock).mockResolvedValue({ ...DEFAULT_ASK_CONTEXT });
    (loadAskMessages as jest.Mock).mockResolvedValue([]);
    (loadSavedPassages as jest.Mock).mockResolvedValue([]);
    (loadPastChats as jest.Mock).mockResolvedValue([]);
    (loadAskHistory as jest.Mock).mockResolvedValue([]);
    (saveAskMessages as jest.Mock).mockResolvedValue(undefined);
    (saveAskHistory as jest.Mock).mockResolvedValue(undefined);
    (apiFetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => mockResponse,
    });
  });

  it('attaches the Supabase access token as a Bearer header when a session exists', async () => {
    (getSupabaseClient as jest.Mock).mockReturnValue({
      auth: {
        getSession: jest.fn().mockResolvedValue({ data: { session: { access_token: 'token-abc' } } }),
      },
    });

    const { result } = renderHook(() => useAskState());
    await waitFor(() => expect(result.current.isContextLoaded).toBe(true));

    await act(async () => {
      await result.current.sendMessage('What is dharma?');
    });

    expect(apiFetch).toHaveBeenCalledWith(
      '/api/ask',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer token-abc' }),
      }),
    );
  });

  it('omits the Authorization header when there is no session', async () => {
    (getSupabaseClient as jest.Mock).mockReturnValue({
      auth: {
        getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
      },
    });

    const { result } = renderHook(() => useAskState());
    await waitFor(() => expect(result.current.isContextLoaded).toBe(true));

    await act(async () => {
      await result.current.sendMessage('What is dharma?');
    });

    const [, options] = (apiFetch as jest.Mock).mock.calls[0];
    expect(options.headers).not.toHaveProperty('Authorization');
  });

  it('still sends the request without an Authorization header when getSession rejects', async () => {
    (getSupabaseClient as jest.Mock).mockReturnValue({
      auth: {
        getSession: jest.fn().mockRejectedValue(new Error('network down')),
      },
    });

    const { result } = renderHook(() => useAskState());
    await waitFor(() => expect(result.current.isContextLoaded).toBe(true));

    await act(async () => {
      await result.current.sendMessage('What is dharma?');
    });

    expect(apiFetch).toHaveBeenCalledWith(
      '/api/ask',
      expect.objectContaining({
        headers: expect.not.objectContaining({ Authorization: expect.anything() }),
      }),
    );
    const [, options] = (apiFetch as jest.Mock).mock.calls[0];
    expect(options.headers).not.toHaveProperty('Authorization');

    // Confirms the getSession() rejection was swallowed rather than sending
    // sendMessage down the catch-block error path.
    expect(result.current.messages.at(-1)).toEqual(
      expect.objectContaining({
        kind: 'assistant_response',
        response: mockResponse,
      }),
    );
  });
});

describe('useAskState failures', () => {
  const online = () => Promise.resolve(true);
  const offline = () => Promise.resolve(false);

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    (useUser as jest.Mock).mockReturnValue({ user: { id: 'user_123', firstName: null } });
    (loadAskContext as jest.Mock).mockResolvedValue({ ...DEFAULT_ASK_CONTEXT });
    (loadAskMessages as jest.Mock).mockResolvedValue([]);
    (loadSavedPassages as jest.Mock).mockResolvedValue([]);
    (loadPastChats as jest.Mock).mockResolvedValue([]);
    (loadAskHistory as jest.Mock).mockResolvedValue([]);
    (saveAskMessages as jest.Mock).mockResolvedValue(undefined);
    (saveAskHistory as jest.Mock).mockResolvedValue(undefined);
    (getSupabaseClient as jest.Mock).mockReturnValue({
      auth: { getSession: jest.fn().mockResolvedValue({ data: { session: null } }) },
    });
  });

  afterEach(() => {
    (console.error as jest.Mock).mockRestore();
  });

  it('puts the question back in the input, shows a retryable error, and saves nothing', async () => {
    (apiFetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ error: 'upstream exploded' }),
    });

    const { result } = renderHook(() => useAskState({ checkOnline: online }));
    await waitFor(() => expect(result.current.isContextLoaded).toBe(true));

    await act(async () => {
      await result.current.sendMessage('What is dharma?');
    });

    expect(result.current.inputText).toBe('What is dharma?');
    expect(result.current.messages).toEqual([]);
    expect(result.current.sendError).toEqual({ kind: 'server', prompt: 'What is dharma?' });
    expect(result.current.isTyping).toBe(false);
    expect(saveAskMessages).not.toHaveBeenCalled();
  });

  it('reports offline when the internet is unreachable', async () => {
    (apiFetch as jest.Mock).mockRejectedValue(new TypeError('Network request failed'));

    const { result } = renderHook(() => useAskState({ checkOnline: offline }));
    await waitFor(() => expect(result.current.isContextLoaded).toBe(true));

    await act(async () => {
      await result.current.sendMessage('What is dharma?');
    });

    expect(result.current.sendError?.kind).toBe('offline');
  });

  it('resending the failed question answers it and clears the error', async () => {
    (apiFetch as jest.Mock)
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => mockResponse });

    const { result } = renderHook(() => useAskState({ checkOnline: online }));
    await waitFor(() => expect(result.current.isContextLoaded).toBe(true));

    await act(async () => {
      await result.current.sendMessage('What is dharma?');
    });
    const failed = result.current.sendError!;
    expect(failed.kind).toBe('unknown');

    await act(async () => {
      await result.current.sendMessage(failed.prompt);
    });

    expect(result.current.sendError).toBeNull();
    expect(result.current.inputText).toBe('');
    expect(result.current.messages.map((m) => m.kind)).toEqual(['user_message', 'assistant_response']);
    const saved = (saveAskMessages as jest.Mock).mock.calls.at(-1)[0];
    expect(saved.some((m: { id: string }) => m.id.startsWith('ask-ai-error-'))).toBe(false);
  });

  it('drops error cards that older builds saved into history', async () => {
    (loadAskMessages as jest.Mock).mockResolvedValue([
      { id: 'ask-user-1', kind: 'user_message', role: 'user', text: 'Hi', timestamp: new Date() },
      { id: 'ask-ai-error-2', kind: 'assistant_response', role: 'ai', prompt: 'Hi', timestamp: new Date(), response: mockResponse },
    ]);

    const { result } = renderHook(() => useAskState());
    await waitFor(() => expect(result.current.isContextLoaded).toBe(true));

    expect(result.current.messages.map((m) => m.id)).toEqual(['ask-user-1']);
    expect(saveAskMessages).toHaveBeenCalledWith([expect.objectContaining({ id: 'ask-user-1' })]);
  });
});

describe('useAskState past chats', () => {
  const answered = (id: number, question: string, summary: string) => [
    { id: `ask-user-${id}`, kind: 'user_message' as const, role: 'user' as const, text: question, timestamp: new Date(2026, 11, 3, 9, id) },
    {
      id: `ask-ai-${id}`, kind: 'assistant_response' as const, role: 'ai' as const, prompt: question,
      timestamp: new Date(2026, 11, 3, 9, id, 30), response: { ...mockResponse, answer: { ...mockResponse.answer, summary } },
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    (useUser as jest.Mock).mockReturnValue({ user: { id: 'user_123', firstName: null } });
    (loadAskContext as jest.Mock).mockResolvedValue({ ...DEFAULT_ASK_CONTEXT });
    (loadSavedPassages as jest.Mock).mockResolvedValue([]);
    (loadPastChats as jest.Mock).mockResolvedValue([]);
    (saveAskMessages as jest.Mock).mockResolvedValue(undefined);
    (saveAskHistory as jest.Mock).mockResolvedValue(undefined);
    (getSupabaseClient as jest.Mock).mockReturnValue({ auth: { getSession: jest.fn().mockResolvedValue({ data: { session: null } }) } });
    (apiFetch as jest.Mock).mockResolvedValue({ ok: true, json: async () => mockResponse });
  });

  it('sends the current chat’s own earlier answers as context', async () => {
    (loadAskMessages as jest.Mock).mockResolvedValue([...answered(1, 'First?', 'one'), ...answered(2, 'Second?', 'two')]);
    const { result } = renderHook(() => useAskState());
    await waitFor(() => expect(result.current.isContextLoaded).toBe(true));
    expect(result.current.currentChat).toEqual(expect.objectContaining({ title: 'First?', questionCount: 2 }));

    await act(async () => {
      await result.current.sendMessage('Third?');
    });

    const body = JSON.parse((apiFetch as jest.Mock).mock.calls[0][1].body);
    expect(body.history.map((turn: { question: string; summary: string }) => [turn.question, turn.summary])).toEqual([
      ['First?', 'one'],
      ['Second?', 'two'],
    ]);
    expect(loadAskHistory).not.toHaveBeenCalled();
  });

  it('New chat sets the current chat aside and starts empty', async () => {
    const current = answered(1, 'First?', 'one');
    (loadAskMessages as jest.Mock).mockResolvedValue(current);
    const archived = { id: 'chat-1', title: 'First?', topic: 'career_dharma', startedAt: '', lastActiveAt: '', archivedAt: '', questionCount: 1, messages: current };
    (startNewAskChat as jest.Mock).mockResolvedValue([archived]);
    const { result } = renderHook(() => useAskState());
    await waitFor(() => expect(result.current.isContextLoaded).toBe(true));

    await act(async () => {
      await result.current.startNewChat();
    });

    expect(startNewAskChat).toHaveBeenCalledWith(current);
    expect(result.current.messages).toEqual([]);
    expect(result.current.currentChat).toBeNull();
    expect(result.current.pastChats).toEqual([archived]);
  });

  it('continuing a past chat makes it the current chat', async () => {
    (loadAskMessages as jest.Mock).mockResolvedValue([]);
    const restored = answered(5, 'Old question?', 'old');
    (continuePastChat as jest.Mock).mockResolvedValue({ messages: restored, pastChats: [] });
    const { result } = renderHook(() => useAskState());
    await waitFor(() => expect(result.current.isContextLoaded).toBe(true));

    let ok = false;
    await act(async () => {
      ok = await result.current.continueChat('chat-9');
    });

    expect(ok).toBe(true);
    expect(continuePastChat).toHaveBeenCalledWith('chat-9', []);
    expect(result.current.messages.map((m) => m.id)).toEqual(['ask-user-5', 'ask-ai-5']);
    expect(result.current.currentChat).toEqual(expect.objectContaining({ title: 'Old question?' }));
  });

  it('on app start, sets the chat left open aside once, then keeps the current chat', async () => {
    resetAppStartForTests();
    const leftOpen = answered(1, 'Left open?', 'one');
    (loadAskMessages as jest.Mock).mockResolvedValue(leftOpen);
    const archived = { id: 'chat-1', title: 'Left open?', topic: 'career_dharma', startedAt: '', lastActiveAt: '', archivedAt: '', questionCount: 1, messages: leftOpen };
    (startNewAskChat as jest.Mock).mockResolvedValue([archived]);

    const first = renderHook(() => useAskState());
    await waitFor(() => expect(first.result.current.isContextLoaded).toBe(true));
    expect(startNewAskChat).toHaveBeenCalledWith(leftOpen);
    expect(first.result.current.messages).toEqual([]);
    expect(first.result.current.pastChats).toEqual([archived]);
    first.unmount();

    // The same app run (the tab mounting again): the current chat stays.
    const again = renderHook(() => useAskState());
    await waitFor(() => expect(again.result.current.isContextLoaded).toBe(true));
    expect(startNewAskChat).toHaveBeenCalledTimes(1);
    expect(again.result.current.messages.map((m) => m.id)).toEqual(['ask-user-1', 'ask-ai-1']);
  });
});
