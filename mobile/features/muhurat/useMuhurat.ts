// features/muhurat/useMuhurat.ts
import { useState, useEffect } from 'react';
import type { MuhuratWindow } from '@core/vedic/types';
import { apiFetch } from '@/lib/apiFetch';
import { getOptionalAuthHeaders } from '@/lib/authHeaders';
import { readUsageLimit, UsageLimitError, type UsageLimitInfo } from '@/lib/usageClient';

export interface MuhuratRequest {
  eventDescription: string;
  startDate: string;
  endDate: string;
}

interface MuhuratState {
  rankedWindows: MuhuratWindow[];
  recommendation: string | null;
  confidence: string | null;
  suggestion: string | null;
  reasoning: string | null;
  warnings: string | null;
  festivalNote: string | null;
  location: { label: string | null; timeZone: string; source: string } | null;
  isLoading: boolean;
  error: string | null;
  /** Set when the server refused the search with 429 (free limit reached). */
  limitReached: UsageLimitInfo | null;
}

export function useMuhurat(request: MuhuratRequest | null): MuhuratState {
  const [state, setState] = useState<MuhuratState>({
    rankedWindows: [], recommendation: null, confidence: null,
    suggestion: null, reasoning: null, warnings: null, festivalNote: null,
    location: null, isLoading: false, error: null, limitReached: null,
  });

  useEffect(() => {
    if (!request) return;

    setState(s => ({ ...s, isLoading: true, error: null, limitReached: null }));

    // The signed-in token is sent when there is one (the server accepts requests without it).
    getOptionalAuthHeaders()
      .then((authHeaders) =>
        apiFetch('/api/wisdom/muhurat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders },
          body: JSON.stringify({
            eventDescription: request.eventDescription,
            startDate: request.startDate,
            endDate: request.endDate,
            // Lets the server compute for the user's own zone; coordinates come
            // from IP geolocation server-side when the app doesn't send them.
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          }),
        })
      )
      .then(async (response) => {
        const limit = await readUsageLimit(response, 'muhurat');
        if (limit) throw new UsageLimitError(limit);

        const contentType = response.headers.get('content-type') ?? '';

        if (!contentType.includes('application/json')) {
          const raw = await response.text();
          throw new Error(
            `Muhurat API returned ${contentType || 'non-JSON content'} (${response.status}). ` +
            `Check Expo API routes config; response started with: ${raw.slice(0, 80)}`
          );
        }

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error ?? `Muhurat API failed with status ${response.status}`);
        }

        return data;
      })
      .then(data => {
        if (data.error) {
          setState(s => ({ ...s, isLoading: false, error: data.error }));
        } else {
          setState({
            rankedWindows: data.rankedWindows ?? [],
            recommendation: data.recommendation,
            confidence: data.confidence ?? null,
            suggestion: data.suggestion,
            reasoning: data.reasoning,
            warnings: data.warnings ?? null,
            festivalNote: data.festivalNote ?? null,
            location: data.location ?? null,
            isLoading: false,
            error: null,
            limitReached: null,
          });
        }
      })
      .catch((err: Error) => {
        if (err instanceof UsageLimitError) {
          setState(s => ({ ...s, isLoading: false, error: null, limitReached: err.info }));
          return;
        }
        setState(s => ({ ...s, isLoading: false, error: err.message }));
      });
  }, [request]);

  return state;
}
