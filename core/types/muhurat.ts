import type { MuhuratWindow } from '../vedic/types';

/** What a Muhurat search answered with, as saved (the response body without computedLocally). */
export interface SavedMuhuratResult {
  rankedWindows: MuhuratWindow[];
  recommendation: string | null;
  confidence?: string | null;
  suggestion: string | null;
  reasoning: string | null;
  warnings?: string | null;
  festivalNote?: string | null;
  location?: { label: string | null; timeZone: string; source: string } | null;
}

/** One saved Muhurat search, as GET /api/muhurat/history returns it (newest first). */
export interface SavedMuhurat {
  id: string;
  eventDescription: string;
  /** YYYY-MM-DD */
  startDate: string;
  /** YYYY-MM-DD */
  endDate: string;
  /** ISO timestamp of when it was saved. */
  createdAt: string;
  result: SavedMuhuratResult;
}
