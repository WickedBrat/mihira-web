# Saved Muhurat Results Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Save every answered, signed-in Muhurat result to Supabase and list past results on the Muhurat tab.

**Architecture:** The muhurat route writes the result body to a new server-only table after it answers. A new authenticated GET route returns the newest 20. On the app, a hook loads them, with an AsyncStorage copy per user, and a list under `MuhuratCard` lets the user reopen one.

**Tech Stack:** Supabase Postgres (migration SQL), Expo Router API routes, `core/server` handlers, React Native + NativeWind, Jest (core: `node` env; mobile: `jest-expo`).

**Spec:** `docs/superpowers/specs/2026-12-06-muhurat-saved-results-design.md`

## Global Constraints

- Table `public.user_muhurat_results`: RLS on, no policies, `revoke all ... from anon, authenticated` (server only, like `user_queries`).
- Only signed-in, `response.ok` searches are saved. Tokenless requests behave exactly as today.
- Saving never throws, gives up after 3 s (`withTimeout`) and never delays the response (fire-and-forget `void`).
- The history GET returns the newest **20**, newest first. No token gives 401 `{ error }`. A DB failure gives 503 `{ error }`.
- `result` jsonb is the response body minus `computedLocally`.
- List title copy: **"Past searches"**. Label on a reopened result: **"Saved <date>"**.
- Run core tests from `core/` (`npx jest <path>`), mobile tests from `mobile/` (`npx jest <path>`). Typecheck with `npx tsc --noEmit` in `mobile/`.

## Review Focus

1. **A database error or slow insert:** the muhurat response is still returned unchanged and on time (Task 1 test).
2. **A failed muhurat answer (5xx) or a 400:** nothing is saved (Task 1 test).
3. **A user signs out, or another account signs in on the same phone:** the previous account's list is never shown, because the cache is keyed by user id and the list is hidden when signed out (Task 3 test).
4. **The history fetch fails or the phone is offline:** the cached list stays visible with no error toast (Task 3 test).
5. **A search just finished:** it appears at the top of the list without leaving the tab, because the hook refreshes after each successful search (Task 3 test via `refresh()`; wired in Task 4).

---

### Task 1: Table + save the result in the muhurat route

**Files:**
- Create: `supabase/migrations/20261206100000_create_user_muhurat_results.sql`
- Create: `core/server/muhuratResults.ts`
- Modify: `core/server/routes/muhurat.ts` (`handleMuhuratWisdomRequest`, ~line 186-210)
- Modify: `core/testing/fakeSupabase.ts` (add table `user_muhurat_results`; add chainable `select().eq().order().limit()` returning rows)
- Test: `core/__tests__/server/muhuratResults.test.ts`

**Interfaces:**
- Produces: `saveMuhuratResult(supabase: SupabaseClient, userId: string, entry: { eventDescription: string; startDate: string; endDate: string; result: Record<string, unknown> }): Promise<void>`. It inserts `{ user_id, event_description (trimmed, sliced to 4000), start_date: startDate.slice(0,10), end_date: endDate.slice(0,10), result }`. It skips an empty description and logs `[muhuratResults]` on error.
- Produces: table columns `id uuid pk default gen_random_uuid()`, `user_id uuid not null references auth.users(id) on delete cascade`, `event_description text not null`, `start_date date not null`, `end_date date not null`, `result jsonb not null`, `created_at timestamptz not null default now()`. Index `user_muhurat_results_user_created_idx (user_id, created_at desc)`. Add a table comment.

- [ ] **Step 1: Write failing tests** in `muhuratResults.test.ts`, using the setup from `core/__tests__/server/queryLog.test.ts` (mock `@core/ai/claude` and `@core/server/auth`, `createFakeSupabase`, `waitFor`):
  - `'saves the answered result for a signed-in search'`: POST the `muhuratBody` (eventDescription `'Griha pravesh'`). Expect 200, and `fake.tables.user_muhurat_results` to equal one row matching `{ user_id: USER, event_description: 'Griha pravesh', start_date: muhuratBody.startDate.slice(0,10), end_date: muhuratBody.endDate.slice(0,10) }`, with `row.result.recommendation === 'Yes'`, `Array.isArray(row.result.rankedWindows)` and `'computedLocally' in row.result === false`.
  - `'saves nothing without a token'`: POST with no authorization header. Expect 200 and an empty table.
  - `'saves nothing when the answer fails'`: `claudeChat` rejects. Expect status ≥ 500 and an empty table after `waitFor(..., 100)`.
  - `'saves nothing for a 400'`: missing `endDate`. Expect 400 and an empty table.
  - `'a database error does not change the response'`: `createFakeSupabase({ failWith: { message: 'down' } })`. Expect 200 with `recommendation: 'Yes'` in the body.
- [ ] **Step 2: Run** `cd core && npx jest __tests__/server/muhuratResults.test.ts`. Expected: FAIL (unknown table / no rows).
- [ ] **Step 3: Implement** the migration, `saveMuhuratResult`, and the fake table. In `handleMuhuratWisdomRequest`, when `response.ok`, read `response.clone().json()` inside a `void (async () => { try … catch … })()` and call `saveMuhuratResult` with `computedLocally` removed. Also parse `startDate`/`endDate` in the existing body peek.
- [ ] **Step 4: Run** the new test plus `__tests__/server/queryLog.test.ts __tests__/server/muhuratRoute.test.ts`. Expected: all PASS.
- [ ] **Step 5: Commit** `feat: save muhurat results to user_muhurat_results`

### Task 2: GET /api/muhurat/history

**Files:**
- Create: `core/server/routes/muhuratHistory.ts`
- Create: `mobile/app/api/muhurat/history+api.ts` (same shape as `mobile/app/api/usage+api.ts`, `GET` only)
- Test: `core/__tests__/server/muhuratHistoryRoute.test.ts`

**Interfaces:**
- Consumes: table and fake from Task 1.
- Produces: `handleMuhuratHistoryRequest(request: Request): Promise<Response>`, which responds `200 { items: SavedMuhurat[] }`.
- Produces: exported type in `core/types/muhurat.ts` (create): `interface SavedMuhurat { id: string; eventDescription: string; startDate: string; endDate: string; createdAt: string; result: SavedMuhuratResult }` and `SavedMuhuratResult = { rankedWindows: MuhuratWindow[]; recommendation: string | null; confidence?: string | null; suggestion: string | null; reasoning: string | null; warnings?: string | null; festivalNote?: string | null; location?: { label: string | null; timeZone: string; source: string } | null }`.
- Query: `.from('user_muhurat_results').select('id, event_description, start_date, end_date, result, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(20)`.

- [ ] **Step 1: Write failing tests** (pattern from `usageRoute.test.ts`):
  - `'no token: 401'`.
  - `'returns the newest 20, newest first, mapped to camelCase'`: seed 22 rows for USER with increasing `created_at`, plus 1 row for another user. Expect `items.length === 20`, `items[0].createdAt` to be the latest, no other-user row, and `items[0]` to have keys `id, eventDescription, startDate, endDate, createdAt, result`.
  - `'database error: 503'`: `failWith`.
- [ ] **Step 2: Run** `cd core && npx jest __tests__/server/muhuratHistoryRoute.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** the handler, the type file and the API route file.
- [ ] **Step 4: Run** the same test. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add muhurat history route`

### Task 3: useMuhuratHistory hook with per-user cache

**Files:**
- Create: `mobile/features/muhurat/useMuhuratHistory.ts`
- Test: `mobile/__tests__/features/muhurat/useMuhuratHistory.test.ts`

**Interfaces:**
- Consumes: `SavedMuhurat` from `@core/types/muhurat`; `apiFetch`, `getOptionalAuthHeaders`, `useUser` from `@/lib/auth`.
- Produces: `useMuhuratHistory(): { items: SavedMuhurat[]; refresh: () => Promise<void> }`. Cache key `@mihira/muhurat-history:v1:<userId>`. Signed out (`user` null) gives `items = []` and no fetch.

- [ ] **Step 1: Write failing tests** (mock `@/lib/apiFetch`, `@/lib/authHeaders`, `@/lib/auth`. AsyncStorage uses the jest mock from `jest.setup.js`):
  - `'loads items for a signed-in user and caches them under their id'`: the API returns 2 items. Expect `items` length 2, and AsyncStorage key `...:v1:user-a` to hold them.
  - `'shows the cached list when the fetch fails'`: pre-seed the cache for `user-a` and make `apiFetch` reject. Expect `items` to equal the cached list and nothing thrown.
  - `'signed out: empty list and no request'`: `useUser` returns `{ user: null, isLoaded: true }`. Expect `items` to equal `[]` and `apiFetch` not called.
  - `'switching accounts never shows the other account’s list'`: the cache holds user-a's list, the hook renders as user-b and the fetch is pending. Expect `items` to equal `[]`.
  - `'refresh() refetches'`: after `act(() => result.current.refresh())`, `apiFetch` has been called twice and the new item is first.
- [ ] **Step 2: Run** `cd mobile && npx jest __tests__/features/muhurat/useMuhuratHistory.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** On user change, reset to `[]`, read that user's cache, then fetch `GET /api/muhurat/history`. Non-ok or a thrown error keeps the cache silently. Refresh on tab focus is wired by the screen (Task 4).
- [ ] **Step 4: Run** the test. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add useMuhuratHistory hook`

### Task 4: Past searches list on the Muhurat tab

**Files:**
- Create: `mobile/features/muhurat/components/MuhuratHistoryList.tsx`
- Modify: `mobile/features/muhurat/MuhuratCard.tsx` (optional prop `savedAt?: string | null`. When set, show a `"Saved <Mon D, YYYY>"` label above the result)
- Modify: `mobile/app/(tabs)/muhurat.tsx`
- Test: `mobile/__tests__/features/muhurat/MuhuratHistoryList.test.tsx`

**Interfaces:**
- Consumes: `useMuhuratHistory` (Task 3), `SavedMuhurat` (Task 2).
- Produces: `MuhuratHistoryList({ items: SavedMuhurat[]; onSelect: (item: SavedMuhurat) => void })`. It renders `null` when `items` is empty. Each row shows the event (`numberOfLines={1}`), `"<start> – <end>"` and the saved date.

- [ ] **Step 1: Write failing tests:**
  - `'renders nothing for an empty list'`.
  - `'shows "Past searches" and one row per item; pressing a row calls onSelect with it'`.
- [ ] **Step 2: Run** `cd mobile && npx jest __tests__/features/muhurat/MuhuratHistoryList.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** the list, styled like the intention card (rounded-[24px] translucent surface, `font-label` uppercase title in `text-secondary-fixed`). In `muhurat.tsx`:
  - Add `const [viewing, setViewing] = useState<SavedMuhurat | null>(null)`.
  - When `viewing` is set, `MuhuratCard` gets its `result` fields, `hasRequested`, `isLoading={false}`, `errorKind={null}` and `savedAt={viewing.createdAt}`. Otherwise it gets the live values as today.
  - `runQuery` clears `viewing`.
  - The existing post-answer effect calls `history.refresh()` on success.
  - `useFocusEffect` also calls `history.refresh()`.
  - `onSelect` sets `viewing` and scrolls the `ScrollView` (add a ref) to the card's y, from `onLayout`.
- [ ] **Step 4: Run** the new test plus `npx jest __tests__/features/muhurat` and `npx tsc --noEmit`. Expected: PASS, no type errors.
- [ ] **Step 5: Commit** `feat: show past muhurat searches on the tab`

### Task 5: Apply the migration

- [ ] **Step 1:** Ask the user before applying `20261206100000_create_user_muhurat_results.sql` to the live Supabase project. Then apply it, via the Supabase MCP `apply_migration` or their usual `supabase db push`.
- [ ] **Step 2:** Verify with `list_tables` that `user_muhurat_results` exists with RLS enabled.
