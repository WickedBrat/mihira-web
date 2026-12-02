// Onboarding step 5's first Ask request ("Ask it out loud, once.").
import type { ScriptureGuideResponse } from '@core/types/ask';
import { apiFetch } from '@/lib/apiFetch';
import { getOptionalAuthHeaders } from '@/lib/authHeaders';

export interface DisplayGuidance {
  hearing: string;
  anchor: string;
  reference: string;
  action: string;
}

export async function fetchRealGuidance(question: string, userName: string): Promise<DisplayGuidance> {
  // The signed-in token is sent when there is one; signed out, the request goes without it as before.
  const authHeaders = await getOptionalAuthHeaders();
  const response = await apiFetch('/api/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify({
      message: question,
      mode: 'quick',
      userContext: {
        userName: userName || 'Seeker',
        interactionCount: 0,
        lastMode: 'quick',
        lastTopic: null,
        lastQuestion: null,
      },
    }),
  });

  const data = (await response.json()) as ScriptureGuideResponse & { error?: string };
  if (!response.ok || data.error) throw new Error(data.error ?? `Ask API failed with status ${response.status}`);

  const topSource = data.sources[0];
  return {
    hearing: data.answer.summary,
    anchor: topSource?.translation ?? data.interpretation.synthesis,
    reference: topSource?.citation_label ?? '',
    action: data.answer.practical_guidance,
  };
}
