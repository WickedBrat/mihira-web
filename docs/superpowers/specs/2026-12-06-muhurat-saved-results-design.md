# Saved Muhurat results — design

Date: 2026-12-06 · Size: small change

## Intent
Each Muhurat finder result is saved to Supabase and shown on the Muhurat tab, so users can come back to what Aksha told them instead of losing it when they leave the screen or search again.

## Goals
- Every answered, signed-in Muhurat search stores its full result: event, date range, ranked windows, recommendation, confidence, suggestion, reasoning, warnings, festival note, location.
- The Muhurat tab lists past searches below the search card. Tapping one shows the saved result in the existing `MuhuratCard`.
- The list follows the account to any phone and still shows while offline (from a local copy).

## Non-goals (v1)
- Saving guest searches (tokenless requests are not saved).
- Deleting individual saved results. Account deletion removes them through the `auth.users` cascade.
- Re-running a saved search, editing it, or caching results to skip the AI call.

## Approaches
- **A. The server saves each result in the muhurat route; the app reads it through a GET route. Chosen.** It's the smallest change, and only the server writes, so what's stored is exactly what was returned.
- B. Add a `muhurat_history` collection to the Ask/Narad history sync. Not chosen: it saves guest searches but means redefining `history_sync` and risking Ask history.

## Design
**Table** `public.user_muhurat_results` (new migration):
`id uuid pk default gen_random_uuid()`, `user_id uuid not null references auth.users on delete cascade`, `event_description text not null`, `start_date date not null`, `end_date date not null`, `result jsonb not null` (the response body without `computedLocally`), `created_at timestamptz not null default now()`. Index on `(user_id, created_at desc)`. RLS on with no policies, and `anon`/`authenticated` revoked: server only, like `user_queries`.

**Write**: in `handleMuhuratWisdomRequest` (`core/server/routes/muhurat.ts`), when `response.ok`, read `response.clone().json()` and call a new `saveMuhuratResult()` in `core/server/muhuratResults.ts`. Like `saveUserQuery`, it never throws, times out after 3 s and doesn't hold up the response. Only signed-in, answered searches are saved.

**Read**: `GET /api/muhurat/history` (`mobile/app/api/muhurat/history+api.ts` → `core/server/routes/muhuratHistory.ts`). It needs auth (401 without it) and returns the newest 20 as `{ items: [{ id, eventDescription, startDate, endDate, createdAt, result }] }`.

**App**:
- `features/muhurat/useMuhuratHistory.ts` loads the list (signed in only). It keeps the last copy in AsyncStorage for offline use, and refreshes on tab focus and after each successful search.
- `features/muhurat/components/MuhuratHistoryList.tsx` sits under `MuhuratCard`, titled "Past searches". Each row shows the event (one line), the date range and the saved date. It's hidden when the list is empty or the user is signed out.
- Tapping a row shows that saved result in `MuhuratCard` with a "Saved <date>" label, and scrolls up to it. Starting a new search replaces it as usual.

## Left to the builder
Row styling within the existing card and theme look; the exact AsyncStorage key; test coverage that follows the existing `__tests__/features/muhurat` patterns.
