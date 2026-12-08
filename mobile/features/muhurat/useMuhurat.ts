// features/muhurat/useMuhurat.ts
import { useCallback, useState, useEffect } from 'react';
import type { MuhuratWindow } from '@core/vedic/types';
import { apiFetch } from '@/lib/apiFetch';
import { getOptionalAuthHeaders } from '@/lib/authHeaders';
import { readUsageLimit, UsageLimitError, type UsageLimitInfo } from '@/lib/usageClient';
import { ApiError, resolveRequestErrorKind, type RequestErrorKind } from '@/lib/requestError';
import { noteAutoLocation, placeLabel, type TimingPlace } from '@/features/muhurat/place/timingPlace';

export interface MuhuratRequest {
  eventDescription: string;
  startDate: string;
  endDate: string;
  /** The city chosen in Sacred Timing; null or missing: where the person is. */
  place?: TimingPlace | null;
}

interface MuhuratData {
  rankedWindows: MuhuratWindow[];
  recommendation: string | null;
  confidence: string | null;
  suggestion: string | null;
  reasoning: string | null;
  warnings: string | null;
  festivalNote: string | null;
  location: { label: string | null; timeZone: string; source: string } | null;
  isLoading: boolean;
  /** Why the search failed; null when it didn't. */
  errorKind: RequestErrorKind | null;
  /** Set when the server refused the search with 429 (free limit reached). */
  limitReached: UsageLimitInfo | null;
}

export interface MuhuratState extends MuhuratData {
  /** Sends the same request again. */
  retry: () => void;
}

export interface UseMuhuratOptions {
  /** Injected in tests; defaults to checkInternetReachable. */
  checkOnline?: () => Promise<boolean>;
}

export function useMuhurat(request: MuhuratRequest | null, options: UseMuhuratOptions = {}): MuhuratState {
  const { checkOnline } = options;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<MuhuratData>({
    rankedWindows: [], recommendation: null, confidence: null,
    suggestion: null, reasoning: null, warnings: null, festivalNote: null,
    location: null, isLoading: false, errorKind: null, limitReached: null,
  });

  useEffect(() => {
    if (!request) return;
    let active = true;

    setState(s => ({ ...s, isLoading: true, errorKind: null, limitReached: null }));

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
            ...(request.place
              ? {
                  // The chosen city, in its own time zone.
                  lat: request.place.latitude,
                  lng: request.place.longitude,
                  timeZone: request.place.timeZone,
                  locationLabel: placeLabel(request.place),
                }
              : {
                  // The user's own zone; coordinates come from IP geolocation server-side.
                  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                }),
          }),
        })
      )
      .then(async (response) => {
        const limit = await readUsageLimit(response, 'muhurat');
        if (limit) throw new UsageLimitError(limit);

        const contentType = response.headers.get('content-type') ?? '';

        if (!contentType.includes('application/json')) {
          const raw = await response.text();
          throw new ApiError(
            `Muhurat API returned ${contentType || 'non-JSON content'} (${response.status}). ` +
            `Check Expo API routes config; response started with: ${raw.slice(0, 80)}`,
            response.status,
          );
        }

        const data = await response.json();
        if (!response.ok) {
          throw new ApiError(data.error ?? `Muhurat API failed with status ${response.status}`, response.status);
        }

        if (data.error) throw new ApiError(data.error, response.status);
        return data;
      })
      .then(data => {
        if (!active) return;
        noteAutoLocation(data.location);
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
          errorKind: null,
          limitReached: null,
        });
      })
      .catch(async (err: unknown) => {
        if (err instanceof UsageLimitError) {
          if (active) setState(s => ({ ...s, isLoading: false, errorKind: null, limitReached: err.info }));
          return;
        }
        console.error('[useMuhurat] request failed:', err);
        const errorKind = await resolveRequestErrorKind(err, checkOnline);
        if (active) setState(s => ({ ...s, isLoading: false, errorKind }));
      });

    return () => { active = false; };
  }, [request, attempt, checkOnline]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  return { ...state, retry };
}
