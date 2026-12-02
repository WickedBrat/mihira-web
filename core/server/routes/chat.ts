import { claudeStream } from '../../ai/claude';
import { CHAT_SYSTEM, GUIDE_SYSTEM_PROMPTS } from '../../ai/prompts';
import { getAuthenticatedSupabaseClient } from '../auth';
import { saveUserQuery } from '../queryLog';

interface HistoryMessage {
  role: string;
  content: string;
}

export async function handleChatRequest(request: Request): Promise<Response> {
  const { message, history = [], persona } = await request.json() as {
    message: string;
    history: HistoryMessage[];
    persona?: string;
  };

  const systemPrompt = (persona && GUIDE_SYSTEM_PROMPTS[persona])
    ? GUIDE_SYSTEM_PROMPTS[persona]
    : CHAT_SYSTEM;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-10),
    { role: 'user', content: message },
  ];

  // Signed-in chats are saved after the stream ends (chat has no usage limit).
  const auth = request.headers.get('authorization')
    ? await getAuthenticatedSupabaseClient(request).catch(() => null)
    : null;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let answered = false;
      try {
        await claudeStream(messages, (token) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ token })}\n\n`));
        }, { maxTokens: 1024 });
        answered = true;
      } catch (err) {
        console.error('[chat]', err);
        const msg = 'Something went wrong. Please try again later.';
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: msg })}\n\n`));
      } finally {
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
        if (auth && typeof message === 'string') {
          void saveUserQuery(auth.supabase, auth.userId, { route: 'chat', text: message, answered });
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
    },
  });
}
