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
  DEFAULT_ASK_CONTEXT,
} from '@/lib/askStorage';
import { useAskState } from '@/features/ask/useAskState';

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
