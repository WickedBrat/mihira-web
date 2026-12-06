# Mihira feature plan

Last updated: 2026-12-06 (F9 scoped). Phases added 2026-11-29. Everything here was worked out against the repo at commit `4d82f003ad758127703fd494b7ae2c2b678ae249` (master). File paths and line counts refer to that commit; check them again before starting, since the code may have moved on.

This file has two parts. "Phased plan" says what to build in which order, split into database, backend and app work. "Feature details" describes each feature (F1 to F10): the current state of the code, what "done" means, decisions, and how to check it. Features 1 to 9 are scoped (Gurukul still needs your verse choices; F9 still needs its event rule sources reviewed); 10 is an earlier idea. The last section lists ideas that were considered and dropped.

## How to build and test

- `core/`: `npm ci`, `npm test`, `npm run typecheck`. Jest with ts-jest, `@core/*` maps to `core/`. Baseline: 20 test files, 95 tests.
- `mobile/`: `npm ci` (needs `mobile/.npmrc` with `legacy-peer-deps=true`, otherwise use `npm ci --legacy-peer-deps`; `expo-router` 58 wants `@testing-library/react-native` 14+ and the lockfile has 13.3.3). No npm scripts: use `npx jest` and `npx tsc --noEmit`. Install `core/` first, because the mobile typecheck reaches into `core/`. Baseline: 23 test files, 91 tests.
- `lucide-react-native` is pinned to 1.7.0 because newer versions load as ESM and break Jest on Node 22.
- Lockfiles were last regenerated with `npm install --before=2026-10-31` (see README).

## Shared groundwork: a real-Postgres test harness

Features 1, 2, 3, 6 and 7 all need database tests (row-level security, concurrent writes, `delete_current_user()`). Build this once and reuse it.

- `npm run test:db` in `core/`, against an empty Postgres in `TEST_DATABASE_URL`. It fails (not skips) when the variable is unset. `npm test` keeps passing without a database.
- Before any test runs, it applies every file in `supabase/migrations/`, in filename order, on top of a stand-in kept outside `supabase/migrations/` (that folder ships to production).
- The stand-in must create everything the migrations assume exists:
  - the auth schema: `auth.users`, `auth.uid()`, `auth.jwt()`, and the `anon`, `authenticated` and `service_role` roles
  - `public.spiritual_quotes` (at least `id`, `quote`, `source`). No migration creates it (it was made by hand in production). `20260428000000_add_daily_arth_reflection.sql` runs an unguarded `comment on column public.spiritual_quotes.daily_reflection`, which fails without it.
  - `public.aksha_calendar` is also not created by any migration. It isn't referenced by a migration today, but any new migration that touches it will need it in the stand-in.
- Traps:
  - `user_ask_queries` and `user_narad_context` key rows on a text `user_id` from `auth.jwt() ->> 'sub'`; `user_details` uses a uuid that references `auth.users` with `on delete cascade`. Database tests must set the JWT `sub` claim, not only `auth.uid()`.
  - `delete_current_user()` is defined in `20260509000000_switch_to_supabase_auth.sql` and redefined in `20260510000000_replace_profiles_usage_with_user_details.sql`. A new definition has to come from a newer migration file. The current one deletes only `user_narad_context`, then `auth.users` (so `user_details` cascades). Every feature that adds a per-user table must extend it.
  - The server writes with `SUPABASE_SECRET_KEY` (service role) via `core/server/auth.ts`, so a table with RLS enabled and no policies is "server only".

## Phased plan

The phases go from small, safe changes to big ones. Each phase is split by where the work happens: **Database** (`supabase/migrations/`), **Backend** (`core/`, served through `web/` and the Expo API routes in `mobile/app/api/`), and **App** (`mobile/`). The numbered features (F1 to F10) are described in full under "Feature details" below; a phase may take only part of a feature.

Rule for every phase: users keep older app builds for a while, so a backend or database change must keep working with the previous app version. Anything that would break an older build waits until a later phase, after the new app version is out.

### Phase 1: small fixes, nothing that can break the app

Additive changes and bug fixes. No new tables except where noted, no change to existing response shapes, and no behaviour an older app build depends on.

- **Dev tooling**
  - The real-Postgres test harness (`npm run test:db` with the auth and `spiritual_quotes` stand-in), see "Shared groundwork". Nothing ships to users.
- **Database**
  - A new migration redefines `delete_current_user()` so it also removes the user's `user_ask_queries` rows (text `user_id` = the user's id). Today saved questions survive account deletion. (F2, deletion part only.)
- **App**
  - Onboarding answers saved on the phone at each step, so a restart keeps them and step 21 shows the real name. (F4)
  - Onboarding completion also saved on the phone, and the phone's value wins, so an offline launch no longer sends a finished user back into onboarding. (F4)
  - Step 21 shows the chosen vow's real length (3, 10 or 20 days) instead of "21 days". (F6)
  - Daily reminder: "fresh" means no reminder, and a launch no longer schedules the 9:00 default for those users. Profile gets an on/off switch and a time picker; every launch reschedules at the saved time. (F5, daily part)
  - Account deletion: after a successful delete, clear all AsyncStorage, call `posthog.reset()`, log out of RevenueCat (ignoring errors or a missing module), then sign out. If the delete fails, clear nothing and show the error. (F2, app part)
  - Send the signed-in token on muhurat (`useMuhurat.ts`) and onboarding's ask (`step-5.tsx`), as `useAskState.ts` already does. The server already accepts and ignores it, so this is safe, and Phase 2 needs it. (F1/F2 prerequisite)
  - The reflection screen (`app/daily-arth/reflect.tsx`) gets a "done" action, stored on the phone for now. (F6 prerequisite)
- **Not in Phase 1:** clearing Ask and Narad history on sign-out. Without a server copy, users would lose their own history; it comes with sync in Phase 3.

### Phase 2: new backend pieces next to the old ones

New tables and routes that run alongside what exists. Old app builds keep working; the new app version starts using them.

- **Database**
  - New server-only table for saved queries, one row per query; a migration copies existing `user_ask_queries` entries into it. `delete_current_user()` extended again to cover it. (F2)
  - New server-only tables for usage counts and the server's plan record (RevenueCat), separate from the `user_details` columns the app still writes. `delete_current_user()` extended. (F1)
- **Backend**
  - Save every signed-in ask, muhurat and chat request to the new table (after the answer, never blocking, 3 s limit). Ask stops writing to `user_ask_queries`. (F2)
  - Server-side counting for signed-in free users: 5 asks and 3 muhurats per 30 days, 429 over the limit, only answered requests counted, atomic. Tokenless requests stay unlimited, so older builds keep working. (F1)
  - RevenueCat webhook route and the direct RevenueCat check for users with no record. (F1)
  - `GET` usage route (asks and muhurats left, limits, reset time, Plus or not). (F1)
  - Festival and panchang engine and its route, additive in `core/` only. (F8)
- **App**
  - Show remaining uses and the paywall from the usage route and the 429 response; stop counting locally in `lib/usage.ts`; stop writing plan and count columns from `lib/subscription.ts`. (F1, app side)
  - Sacred-day reminders from `aksha_calendar`: 7:00 PM the evening before, next 60 days, at most 20, fixed identifiers, tap opens `/sacred-day/<id>`, on/off in Profile. Needs a query for upcoming dates. (F5)
  - Remove the old onboarding flow (`app/onboarding/`, `lib/onboardingStore.ts`), moving `NAKSHATRA_INSIGHTS` and the `OnboardingData` type first; Profile's reset clears completion on phone and server. (F4)

### Phase 3: bigger features with sync

New user data that has to follow the account and work offline. Both features share the same sync approach, so build it once.

- **Database**
  - Server-only tables for Ask messages, Ask history, saved passages, Ask context and mode, Narad messages, history and context, and the guide. (F3)
  - Tables for vow progress (completed parts per date) with a server function to record parts; users can read only their own rows and can't write them directly. (F6)
  - `delete_current_user()` extended to both.
- **Backend**
  - History sync endpoints in `core/server/routes/` (authenticated with `getAuthenticatedSupabaseClient`). (F3)
  - Optional: the daily, muhurat and ask routes record vow parts themselves, so "kept" is harder to fake. Needs the token on daily too. (F6)
- **App**
  - Offline-first sync for `askStorage.ts`, `naradStorage.ts`, `guideStore.tsx`: restore on a new phone, merge by id with caps, newest-wins for single values, an outbox that survives restarts and retries, signed-out data moved in at sign-in, clears that reach the server. (F3)
  - Sign-out clears the user's Ask, Narad and guide data from the phone, holding their unsent changes for that account only. (F3)
  - Vow tracking: practice-day rules per vow, missed-day reset, kept is permanent, progress on the Daily tab and Profile, changing the vow in Profile, synced as above. (F6)

### Phase 4: Gurukul, and the change that breaks old builds

- **Content**
  - Curate the verses for the first topics (Relationships, Leadership, Money, Food, …) and add them to the corpus with `source_edition`. Decide the extra course the vow unlocks. (F7)
- **Database**
  - Tables for Gurukul progress, reflections and badges (phone + Supabase, no direct writes), and the cached per-passage explanations; `delete_current_user()` extended. (F7)
  - **Lock the plan and count columns** in `user_details` so only the server can write them. This breaks any app build that still writes them, so do it only once the Phase 2 app version is required (force-update or enough adoption). (F1, last step)
- **Backend**
  - Course and lesson data from the larger corpus; explanations generated once by Claude and cached; completion and badge awarding through the server. Check that Ask still answers as before from the bigger corpus (pin a few questions, for example "What is dharma?"). (F7)
- **App**
  - The Gurukul tab: courses per topic with the existing `CategoryCard`, `FeaturedCard` and `LessonRow`; the lesson screen reusing the verse components from `features/ask/`; reflection answers; badges in Gurukul and Profile; first lesson free when signed out. (F7)
  - Keeping the vow unlocks a special badge and the extra course; onboarding step 19's wording changes. Mastery's "study" can count a completed lesson. (F6 + F7)

### Later (ideas, not scoped)

- Fill `aksha_calendar` from the festival engine, so sacred days and reminders are computed rather than typed in. (F8 + F5)
- Sacred Timing as a personal planner (free Calendar, Plus For you, Plan with save to calendar), muhurat by real panchang rules and the user's chart. Scoped in F9; its four steps can each ship on their own. (F9)
- Birth chart time zone and stored coordinates. (F10)

---

# Feature details

## 1. Server-side free and Plus limits, RevenueCat webhook, locked columns, usage route

**Why.** Every ask and muhurat answer is a paid Claude call, and today anyone can call the endpoints without limit. Signed-in users can also give themselves Plus with one Supabase update.

**Today.**
- Limits live only in the app: `mobile/lib/usage.ts` (`LIMITS = { muhurat: 3, ask: 5 }` per 30 days), which reads and writes counts in `user_details` itself.
- Nothing on the server checks who is calling or how often; `/v1/api/ask` and `/v1/api/wisdom/muhurat` answer anyone.
- The `"Users manage own details"` policy on `user_details` (`for all`, `user_id = auth.uid()`) lets a user reset `ask_count`/`muhurat_count` or set `subscription_plan = 'plus'`.
- `mobile/lib/subscription.ts` copies RevenueCat's state into those same columns (`getSubscriptionUserDetailsPatch`), so a real subscriber and a self-promoted user look the same.
- Only `features/ask/useAskState.ts` sends a bearer token; muhurat (`features/muhurat/useMuhurat.ts`) and onboarding's ask (`app/onboarding-new/step-5.tsx`) send none.

**Staged across phases.** This feature is built in two steps so older app builds don't break:
- **Phase 2:** the server keeps usage counts and its plan record (from RevenueCat) in **new server-only tables**, not in the `user_details` columns. It counts, returns 429s, handles the webhook and serves the usage route from those tables. The app's existing writes to `ask_count`, `muhurat_count`, `period_start`, `period_end` and the `subscription_*` columns keep working but are ignored by the server; the new app version stops making them.
- **Phase 4:** only once the Phase 2 app version is required (force-update or enough adoption), lock those `user_details` columns so a user's own update to them fails. Optionally drop or stop reading them later.

**Done means.**
- The server counts signed-in free users: 5 asks and 3 muhurats per 30 days; Plus is unlimited.
- Over the limit: 429 with a message, the limit, and when the period resets.
- Only answered requests count (a failed Claude call doesn't use one up). Two requests at the same moment can't both take the last one (atomic in the database).
- Signed-in callers are recognised through `getAuthenticatedSupabaseClient` in `core/server/auth.ts`. Tokenless requests behave exactly as today and aren't counted (until the app sends a token everywhere).
- A RevenueCat webhook route in `core/server/routes/`:
  - the `Authorization` header must match `REVENUECAT_WEBHOOK_AUTH`, otherwise 401 and nothing changes; the HMAC signature header is optional
  - entitlement `plus`; `app_user_id` is the Supabase user id
  - `INITIAL_PURCHASE`, `RENEWAL`, `UNCANCELLATION`, `PRODUCT_CHANGE` with `plus` grant Plus until `expiration_at_ms`; `CANCELLATION` and `BILLING_ISSUE` change nothing; `EXPIRATION` ends Plus
  - each event `id` is applied once (RevenueCat retries with the same id); an older `event_timestamp_ms` never overrides a newer one
  - `TEST`, `SANDBOX`-environment events, `TRANSFER` (no `app_user_id`) and unknown types or fields get 200 and change nothing
  - database unreachable: 503 so RevenueCat retries
- The plan the server recorded wins; values the app wrote into `user_details` don't count. For a user with no record, the server asks RevenueCat with `REVENUECAT_SECRET_KEY` and keeps the answer until a webhook replaces it or its expiry passes.
- (Phase 4) Only the server can write `subscription_plan`, `subscription_status`, `subscription_source`, `subscription_updated_at`, `ask_count`, `muhurat_count`, `period_start`, `period_end`. A user's own update to any of them fails with an error; profile and onboarding columns stay writable. In Phase 2 the server already ignores these columns and uses its own tables.
- `GET` usage route: asks and muhurats left, limits, reset time, Plus or not, matching the 429. No token: 401.
- Database doesn't answer within 3 s: the request goes ahead uncounted. RevenueCat doesn't answer within 3 s: use the recorded plan; no record means free.
- Unchanged: allowed responses, ask's query logging, `chat`, `narad`, `daily` and `daily-arth-reflection` stay unlimited.

**For the real build (not in the original scope).** Switch the app to the usage route and stop it writing counts and plan columns; send the token on muhurat and onboarding's ask.

**Checks.** Six asks in a row: 5 × 200 then 429 with limit 5. Four muhurats: 429 on the fourth with limit 3. Failed Claude call doesn't count. 30-day reset with a faked clock. Webhook: the cases above, each as a test. Database (test:db): two simultaneous count attempts with one use left give exactly one success; a user can't read or write the new count and plan tables directly; a value the user wrote into `user_details.subscription_plan` doesn't make them Plus (Phase 2). After the Phase 4 lock: a user's update to `subscription_plan` or `ask_count` fails, and an update to `name` or `birth_place` still works. The existing test `core/__tests__/server/ask.test.ts` passes `supabase: {}` (no methods) for the signed-in case, so the new code must treat that as "database unavailable" and go ahead.

---

## 2. Save every user query, and full account deletion

**Why.** Only ask questions are saved, badly; and deleting an account leaves the saved questions and the phone's data behind, while the delete alert promises "all your data will be permanently removed" (also Apple's account-deletion rule).

**Today.**
- `core/server/askQueryLog.ts` reads the user's single `user_ask_queries` row (a `queries` jsonb array), appends, and writes the whole array back: two asks at once can lose one, the row grows forever, failures only `console.error`.
- Muhurat and chat save nothing (chat has no app caller). daily, daily-arth-reflection and narad (no request body) save nothing.
- `delete_current_user()` removes `user_narad_context` and `auth.users` (cascading to `user_details`). `user_ask_queries` has a text `user_id` and no foreign key, so saved questions survive deletion.
- `deleteAccount` in `mobile/lib/auth.tsx` only calls the RPC and signs out. `app/user-profile.tsx` clears no AsyncStorage (ask, Narad, chat, cached profile, daily alignment, guide, onboarding) and doesn't call `posthog.reset()` (sign-out in `app/(tabs)/profile.tsx` does).
- `demand_requests` and `waitlist_signups` are keyed by email, not user id.

**Done means.**
- Each signed-in request to ask, muhurat and chat is saved as its own row: user id, route, text sent (question, `eventDescription` or `message`), time, and whether an answer came back (failed answers saved too). Simultaneous requests both saved. Tokenless requests save nothing. Saving happens after the answer (for chat, after the stream ends), never changes the response, and gives up after 3 s.
- A new server-only table. A migration copies existing `user_ask_queries` entries into it (route ask, answered) and removes rows whose user no longer exists. Ask stops writing to `user_ask_queries`.
- The app sends the token on muhurat and onboarding's ask, the way `useAskState.ts` does; both still work signed out.
- `delete_current_user()` redefined so no table holds a row for the user afterwards (including `user_ask_queries` and the new table), other users untouched.
- On a successful delete the app clears all AsyncStorage, calls `posthog.reset()`, logs out of RevenueCat on the device (a log-out that throws, or a missing module in Expo Go/web, doesn't stop the rest), and signs out. If the RPC fails, nothing local is cleared and the error is shown.

**Notes.** `core/__tests__/server/askQueryLog.test.ts` and the "end-to-end auth -> log wiring" test in `ask.test.ts` assume the old table; the other tests in `ask.test.ts` expect the route to call `logAskQuery(supabase, userId, {question, topic, mode, …})`, so keep that function and signature and change where it writes. Clearing all AsyncStorage also wipes the Supabase session (stored there), the theme and onboarding status, which is intended on delete.

**Checks.** Muhurat "Best day for griha pravesh in March?" saves one row with route muhurat; chat saves after the stream; failed Claude call saved as failed; tokenless saves nothing; slow save (faked 3 s) leaves the response unchanged. Database: two saves at once leave two rows; a signed-in user can't read or write the new table; the migration copies a 3-entry row into 3 rows; after `delete_current_user()` as user A, none of `user_details`, `user_narad_context`, `user_ask_queries` or the new table has A's rows, and B's are untouched. App: token sent on muhurat and step 5 when signed in; after a successful delete AsyncStorage is empty, `posthog.reset()` and RevenueCat log-out were called; when the RPC fails the keys remain.

---

## 3. Ask and Narad histories follow the account, offline first

**Why.** Everything users ask lives on one phone: a reinstall or new phone starts empty, and on a shared phone the next account sees the previous user's questions.

**Today.**
- `mobile/lib/askStorage.ts`: ask messages (last 80), ask history (last 8), saved passages, ask context, mode.
- `mobile/lib/naradStorage.ts`: Narad messages (last 60), Narad history (last 5), context. The only upload in the app is `syncNaradContextToSupabase`, a fire-and-forget upsert of three fields into `user_narad_context`.
- `mobile/lib/guideStore.tsx`: the chosen guide.
- No retry, queue or sync code anywhere in `mobile/`. `onAuthStateChange` in `mobile/lib/auth.tsx` only stores the session. Sign-out (`app/(tabs)/profile.tsx`) clears only the cached profile.
- `mobile/lib/chatStorage.ts` is dead code (nothing imports it); leave chat out.
- Hooks using the storage: `features/ask/useAskState.ts` (256 lines), `features/ask/useNaradState.ts` (218 lines).

**Done means.**
- All the items above are stored on the server for signed-in users, with the phone's caps (80, 8, 60, 5; saved passages uncapped). After sign-in on an empty phone everything appears without an extra step.
- Merge when phone and server both changed: list items combine by id, no duplicates, ordered by creation time, trimmed to the cap. Single values (guide, ask context, mode, Narad context): newest change wins.
- Offline changes are kept, even across an app restart, and sent when the connection returns; failed uploads are retried; saving and showing data never waits on the network.
- Data created while signed out moves into the account at sign-in and merges by the same rules.
- Sign-out removes the user's ask, Narad and guide data from the phone. Their unsent changes are never shown to, or sent as, another account; they go out when that account signs in again.
- Profile's guide reset, clear ask and clear Narad also clear the server copy, and cleared items never come back from another phone's older copy.
- New endpoints in `core/server/routes/`, authenticated with `getAuthenticatedSupabaseClient`. New tables are server-only, and `delete_current_user()` removes their rows.
- Out of scope: live sync between two open phones (sync on sign-in, app start, after a change, on reconnect is enough); changing answers; reshaping `user_narad_context` or its existing upload.

**Checks (values used in the plan).** User `user-a-1111` saves a1 "What is dharma?", a2 "How do I handle anger?", a3 "Explain BG 2.47" and passage "Bhagavad Gita 2.47" on phone A; after sign-in on empty phone B, B has a1, a2, a3 in order and the passage. Phone {a1, a2} + server {a2, a3} merge to a1, a2, a3 with a2 once. Guide set at 10:00 on the phone and 10:05 on the server: 10:05 wins. 85 messages merge to a6–a85. Fetch rejects, o1 added and shown at once; fetch resolves, o1 reaches the server exactly once. Two failed uploads then success: o1 on the server and the phone. o1 added offline, storage reloaded, network back: o1 sent. Signed-out s1 + account a1 after sign-in: both on phone and server. After sign-out and sign-in as `user-b-2222`: every load is empty or the default guide, and no request carries o1 under B. Clear ask: server copy gone and doesn't return from a second phone. Routes: 401 without a user; A's rows never returned to B. Database: B reads 0 of A's rows; anon and authenticated inserts fail; `delete_current_user()` removes A's rows only.

---

## 4. Onboarding that remembers (persistence, completion, one flow)

**Why.** Every repeat of a 22-step onboarding, or lost answers halfway, is a person who may not come back; an offline launch can put a finished user back into onboarding.

**Today.**
- `lib/onboardingNewStore.ts` keeps answers in a module variable (`let _data`). Closing the app mid-onboarding resumes at the saved step with defaults (name shown as "friend", reminder 6:14 from `alignMinutes: 374`).
- The new flow never calls `setOnboardingCompleted`, so the phone's completion key (`@mihira/onboarding-completed:v3`) is never set. Completion is saved only to the server, by `saveOnboardingNewCompletion` after the required Google/Apple sign-in at step 22.
- `getOnboardingState` in `lib/onboardingStatus.ts` reads the server first and falls back to the phone when that read fails, so a signed-in user offline is sent back into onboarding.
- The old flow `app/onboarding/` (18 files) is still routable; its `step-17` is the only caller of `setOnboardingCompleted`. `lib/onboardingStore.ts` (old flow) is still imported by `onboardingStatus.ts` (the `OnboardingData` type), `onboardingNewStore.ts` (`NAKSHATRA_INSIGHTS`), `app/(tabs)/profile.tsx` (reset) and five files in `features/onboarding/`.
- Already correct (don't re-do): `clearOnboardingCompleted` already clears the server for signed-in users; `app/_layout.tsx` already sends a saved non-`/onboarding-new` step to `/onboarding-new` at launch.
- Pinned by `mobile/__tests__/lib/onboardingStatus.test.ts`: the legacy, v1 and v2 completion keys don't count as completed; `clearOnboardingCompleted()` deletes the v3 and step keys; `getOnboardingState()` returns a stored `/onboarding/step-5` unchanged (so any old-path redirect belongs in `_layout.tsx`).
- `app/_layout.tsx` treats any path starting with `/onboarding` as onboarding, which covers both flows.

**Done means.**
- Answers are saved on the phone as each step completes and survive a restart; step 21 shows the real name. At sign-in they go to the server with completion, as now.
- Completion is stored on the phone and the server. The phone's value wins when it has one; the server's is used only when the phone has none (new phone) and is then saved to the phone. An offline launch for someone who finished goes to `/(tabs)`.
- The old flow is removed: `app/onboarding/` and `lib/onboardingStore.ts` gone, nothing imports them (move `NAKSHATRA_INSIGHTS` and the type).
- Profile's reset clears completion on the phone and the server, so the next launch starts the new flow at its first step.
- The new flow's screens and order stay as they are.

**Checks.** "Asha" and a 7:30 reminder saved mid-flow survive a store reload (`jest.isolateModules`), and step 21 shows "Asha". Signed-in launch with the server read failing and completion on the phone goes to `/(tabs)`. Nothing on the phone and the server saying complete: goes to `/(tabs)` and saves completion locally. A grep for `lib/onboardingStore` imports prints nothing; `app/onboarding` and `lib/onboardingStore.ts` don't exist.

---

## 5. Reminders that follow the user's settings, plus sacred-day reminders

**Why.** The reminder time can only be chosen once, "fresh" users still get a reminder, and sacred days only show on the day itself, so people miss fasts and pujas.

**Today.**
- `lib/notifications.ts` (90 lines) schedules one daily reminder (id `daily-day-preview`, title "Check what your day looks like today", default 9:00, `data.route` `/(tabs)`). `mobile/__tests__/lib/notifications.test.ts` pins the 9 AM default and text.
- Onboarding step 20 (`app/onboarding-new/step-20.tsx`) saves `alignMinutes`/`alignMode` and schedules the reminder only for "suggested"; for "fresh" it schedules nothing, but `app/_layout.tsx`'s `NotificationBootstrapper` schedules the 9:00 default at the next launch. The saved time is read back (`getSavedAlignmentPreference`, from `user_details.onboarding_data`) only for signed-in users with onboarding completed.
- No Profile setting for the reminder.
- Taps are routed by `useLastNotificationResponse` in `_layout.tsx` via `getNotificationResponseRoute`, which already follows any `data.route`.
- Sacred days come from the Supabase table `aksha_calendar` (`id, title, date, tag, short_description, significance, mantra, rituals, image_url`), queried only for today's date (`features/daily/useCalendarEvents.ts`) and by id for `app/sacred-day/[id].tsx`. `lib/sacredDays.ts` (hand-typed April 2025 dates) is dead code; don't wire it in.

**Done means.**
- "Fresh" means no daily reminder, and no launch schedules one until it's turned on in Profile.
- Profile: on/off switch and a time picker for the daily reminder; every launch reschedules it at the saved time. Only people who never picked a time keep 9:00.
- Profile: on/off switch for sacred-day reminders, on by default.
- Each `aksha_calendar` row dated within the next 60 days gets a reminder at 7:00 PM local time the evening before; at most 20 at once, nearest first (iOS keeps at most 64 pending). A reminder whose time has passed (including any for a row dated today) is skipped. Each row has its own fixed identifier, so rescheduling never duplicates.
- Rescheduled at every launch and whenever a switch or the time changes; turning a switch off cancels that kind. Tapping opens `/sacred-day/<id>`.
- No permission, or on web: nothing scheduled, nothing throws.

**Checks (with "today" = 1 December 2026, compare local hour and minute).** Row `test-ekadashi` dated 20 December 2026 gets one reminder on 19 December at 19:00 with route `/sacred-day/test-ekadashi`. Rows dated 3 February 2027 and 30 November 2026 get none. 30 rows in 60 days: exactly the 20 nearest. At 8:00 PM on 1 December, rows dated 1 and 2 December get none. Launching twice leaves one reminder per row. Off cancels; back on schedules at once. Daily: "fresh" schedules nothing; 7:30 set in Profile schedules hour 7 minute 30; launch with 7:30 saved uses 7:30.

---

## 6. Keep the vow onboarding makes

**Why.** Onboarding asks for a commitment and promises Gurukul opens when it's kept, then the app forgets it.

**Today.**
- Step 18 picks from `VOWS` in `lib/onboardingNewStore.ts`: Seed (3 days, "a single alignment"), Growth (10 days, "alignment, one reflection, one timing check", recommended), Mastery (20 days, "the full practice: alignment, Saarthi, study").
- Step 19: Gurukul is "sealed until your {vow} season is kept … The vow you just made is the only way in." Step 21 shows "· 21 days" for every vow. Step 22: "made a vow to …".
- Nothing after onboarding reads the vow (only `lib/sanskrit.ts` mentions the word). It's saved once for signed-in users in `user_details.onboarding_data` (`vow`, `vowName`, `vowDays`) and never read back. No practice or progress tracking exists.
- `app/daily-arth/reflect.tsx` (the reflection screen) has only a back button.
- The Gurukul tab (`app/(tabs)/gurukul.tsx`) is a "Coming Soon" screen.
- The app writes `user_details` directly under "Users manage own details", so progress stored that way could be edited by users.

**Done means.**
- The vow and onboarding answers survive a restart (Feature 4); step 21 shows the vow's real length.
- A practice day is a local calendar day on which every part of the vow was done:
  - Seed: the Daily tab's alignment loaded
  - Growth: alignment + a reflection marked done (the reflection screen gets a "done" action; opening and backing out counts for nothing) + a timing-check (muhurat) result
  - Mastery: alignment + a reflection marked done + an answered Saarthi (ask) question; study is not required until Gurukul has lessons
- All parts on the same local date; a date counts once. A date is missed only after it ends; a missed date resets the count to zero. The vow is kept when the count reaches its length, and stays kept.
- Gurukul: originally scoped as sealed until the vow is kept. Superseded by Feature 7: Gurukul is open to everyone, and keeping the vow unlocks a special badge and an extra course. Show the vow name and count in Gurukul alongside the courses, and update step 19's wording. (Ignore the Gurukul sealed/open checks below.)
- Daily tab: count against length plus today's remaining parts. Profile: the vow and the count; changing the vow there restarts the count, but Gurukul stays open if a vow was already kept.
- Signed-in progress is stored in Supabase and restored on a new phone; offline practice is kept and sent later; phone and server records merge as the union of completed parts per date, and the count is computed from the merged records. Signed-out progress lives on the phone and is sent at sign-in.
- A user can read only their own progress rows and can't insert, update or delete them directly; the app reports parts through a server function. `delete_current_user()` removes progress.
- Tests run with `TZ=Asia/Kolkata`.

**Checks.** On 2026-12-01 with Growth: alignment + reflection done + timing check gives a practice day; alignment alone doesn't; an opened-but-not-done reflection doesn't. Mastery needs alignment + reflection + Saarthi; a timing check doesn't substitute. Seed with alignment loaded three times on one day: count 1. Seed with practice days on 1, 2, 3 December: kept, Gurukul opens on 3 December, still open on 10 December with no practice. Seed with practice on 1 and 2 December only: count 2 at 2026-12-03T23:59+05:30 and 0 at 2026-12-04T00:00+05:30. An alignment at 2026-12-01T19:00:00Z counts for 2 December. Gurukul at Growth count 4 shows Growth, 4 and 10 and no coming-soon image. Daily tab on 5 December with only alignment done: "4 of 10", remaining reflection and timing check. Changing Growth (count 2) to Seed with nothing kept: count 0 and sealed; after Seed was kept, changing to Growth: count 0 and still open. Sign-in on an empty phone with server days on 1 and 2 December: count 2. Offline day reaches the server exactly once. Phone {alignment, reflection} + server {timing check} for 1 December merge to a Growth practice day. Step 21: "10 days" for Growth, "3 days" for Seed. Database: user 2 reads 0 of user 1's rows; user 1's direct insert or update is refused and the server function succeeds; `delete_current_user()` removes user 1's progress.

**Note.** The server function trusts what the app reports. If you want "kept" to be harder to fake, have the daily, muhurat and ask routes record parts on the server themselves; daily and muhurat would then need to send the token.

---

## 7. Gurukul: scripture-based courses on life topics, with badges

**Why.** You want Gurukul to be a set of courses and lessons drawn from scripture, organised around life (relationships, leadership, money, food, and so on), with a badge for each completed lesson.

**Today.**
- `app/(tabs)/gurukul.tsx` (94 lines) is a "Coming Soon" screen ("A guided library of wisdom, breathwork, and philosophy is on the way") with an "Explore Guidance" button to Ask.
- Unused components already designed: `features/gurukul/CategoryCard.tsx` (title, session count, progress), `FeaturedCard.tsx` (title, description, duration, "Begin Session"), `LessonRow.tsx` (a `Lesson` type: id, title, duration, category), `features/daily/LessonCard.tsx`.
- Scripture data: `core/scriptures/corpus/*.json`, only 21 passages (Gita 5, Upanishads 4, Yoga Sutras 4, Ramayana 4, companion texts 4). Each passage (`core/scriptures/schema.ts`) has book, chapter, verse, `original_text`, `transliteration`, `translation`, `commentary_summary`, `themes`, `life_topics`, `source_edition`, `editorial_confidence`.
- `core/ai/scriptureCorpus.ts` returns that one static array (`getScriptureCorpus`), plus `withCitation`, `toScriptureSource`. Ask searches it every time (`core/ai/scriptureRetrieval.ts`, `scriptureRanking.ts`). Tests that depend on today's corpus: `core/__tests__/ai/scriptureRetrieval.test.ts`, `askValidators.test.ts`, `mobile/__tests__/app/api/ask+api.test.ts`.
- Ask's 12 topics (`AskTopic` in `core/types/ask.ts`): career_dharma, relationships, family, grief, anger, fear, discipline, self_worth, purpose, wealth, devotion, general. No leadership or food topic, and no passage covers leadership or food.
- Verse display and saving already exist in `mobile/features/ask/` (`SourceCard`, `ScriptureAnswerCard`, `SavedPassageButton`); saved passages are stored in `mobile/lib/askStorage.ts`.
- Pattern for "generate once and cache": Daily Arth stores one Claude reflection per quote in `spiritual_quotes.daily_reflection` (`core/server/routes/dailyArthReflection.ts`).
- No badge or achievement code exists.

**Decisions (agreed 2026-11-29).**
1. **Content:** you curate the verses for each topic (public-domain or your own translations; keep `source_edition` on every passage). Claude writes each lesson's explanation once per passage and it's cached on the server, the way Daily Arth caches `daily_reflection`. Leadership and food need new passages added to the corpus.
2. **Structure:** one course per life topic (Relationships, Leadership, Money, Food, and more), about 5–7 short lessons each. One lesson = one passage + its explanation + a reflection prompt. Lessons in a course are taken in order.
3. **Completing a lesson:** the user reads it and writes a short answer to its reflection prompt. Opening a lesson and leaving doesn't count.
4. **Badges:** one per completed lesson, plus a bigger one for finishing a whole course. Shown in Gurukul and Profile. Permanent once earned.
5. **Storage:** saved on the phone first and synced to Supabase for signed-in users, so progress, reflections and badges follow the account and lessons work offline (same approach as Feature 6). Users can read only their own rows and can't grant badges or mark lessons done by writing rows directly; the app goes through the server. `delete_current_user()` removes it all.
6. **Topics:** the course topics live in Gurukul only for now. Ask keeps its 12 topics; adding leadership and food to Ask comes later, once there are passages for them.
7. **Signed-out users:** the first lesson of every course is free. Continuing, and keeping badges, needs sign-in; whatever they did signed out moves into the account at sign-in.
8. **The vow:** Gurukul is open to everyone. Keeping the vow (Feature 6) unlocks an extra: a special badge and an extra course (which one is still to choose). Onboarding step 19's "sealed until your season is kept … the only way in" wording changes to match.

**Still to decide.** The first set of topics and their verses; the extra course the vow unlocks; whether a reflection answer has a minimum length.

**Things to watch.** Growing the shared corpus changes what Ask retrieves; decide what "Ask unchanged" means and pin a few exact questions (for example "What is dharma?") whose topic and top passages must stay the same. Reuse the verse components for both Ask and lessons rather than copying them.

---

## 8. Festival and panchang engine (core)

**Why.** Sacred days are hand-typed and go stale (the app's `lib/sacredDays.ts` is fixed to 2025; the website's calendar has 2026 Diwali and 2027 Makar Sankranti typed in), and a calendar a day off in someone's own city damages trust.

**Today.**
- `core/vedic` has sunrise and sunset with refraction and `getTithiAt` (`muhurat.ts`), Sun and Moon longitudes (`ephemeris.ts`), Lahiri ayanamsha (`ayanamsha.ts`), and the Lakshmi Puja window (`lakshmiPuja.ts`, which needs the Diwali date passed in).
- Nothing can find new or full moons, name a lunar month, spot an adhik month, or say which tithi was in force at local sunrise.
- `moonTropicalLongitude` is a short series rated about 1°, up to about two hours of error in a tithi's start or end.

**Done means.**
- For any year 2025–2030 and any city: local dates of Makar Sankranti, Maha Shivaratri, Holika Dahan and Holi, the first day of Chaitra and Shardiya Navratri, Ram Navami, Hanuman Jayanti, Janmashtami, Ganesh Chaturthi, Diwali (Lakshmi Puja) and every Ekadashi, each by its usual rule (Nishita for Janmashtami and Maha Shivaratri, Madhyahna for Ram Navami and Ganesh Chaturthi, Pradosh for Lakshmi Puja).
- A Moon position accurate enough for tithi times within 3 minutes of published values, used only by the festival code (`getTithiAt` and everything else in `muhurat.ts` keep their current results).
- Each result: local date, the deciding window in local time where the rule has one, tithi start and end.
- Amanta or purnimanta month naming (caller chooses; purnimanta default). Adhik months recognised and labelled; festivals fall in the regular month (2026 has an extra Jyeshtha, 17 May–15 June). A tithi that misses every sunrise still gives exactly one date. Where Drik Panchang lists a second date (ISKCON Janmashtami, Vaishnava Ram Navami, Gauna Ekadashi), the Smarta date is used.
- Local dates from the place's own time zone (one offline coordinates-to-zone package allowed).
- A route in `core/server/routes/` for a year, latitude, longitude and optional convention; 400 with a clear message for missing or invalid input, a year outside 2025–2030, or latitude beyond ±60°.
- `getLakshmiPujaMuhurat` and its 8-city test unchanged.

**Reference data.** Drik Panchang values for New Delhi 2026 and 2027, New York, and Ekadashi counts (24 in 2026, 25 in 2027) were collected in `~/Desktop/handshake/tasks/t1601/drik-reference-values.md`. Copy that file into this repo if another session needs it. Known special cases: skipped tithis on 19 March 2026 (Chaitra Pratipada) and 30 September 2027 (Shardiya).

**"Stays the same" check that actually catches changes.** Compare `getTithiAt` on both copies at every 10 minutes of 2026 (or at listed moments within minutes of tithi changes), not at a few fixed moments: a changed Moon gave identical results at 12 fixed moments but differed at 232 ten-minute moments.

**Later.** Use the engine to fill `aksha_calendar` and drive Feature 5's reminders.

---

## 9. Sacred Timing becomes a personal planner: Calendar, For you, Plan (scoped 2026-12-06, tiers revised the same day)

**Why.** Sacred Timing today is one free-text box and a date range, answered by Claude ranking Chaughadiya windows. It is a one-off tool people open a few times a year, it ignores the birth chart onboarding collects, and it misses the basics a panchang user expects (no Rahu Kaal). Mihira Panchang (mihira.app, a different company, Mihira LLP, App Store id6824645352) already ships a city-accurate day timeline with a reason and source per period, an occasion planner with uncertain edges marked, and tithi-based family dates, but deliberately no birth chart. align27 personalises by chart but shows a colour-coded calendar without the rule behind each window. The gap neither covers: city-accurate, sourced, and personal. The tab becomes a planner: a free city calendar everyone can use, a personal layer for Plus, and the existing event finder as one part, whose results can be saved to the calendar.

**Today.**
- `core/vedic/muhurat.ts` computes only Chaughadiya, Abhijit, sunrise/sunset (low-precision `ephemeris.ts`) and `getTithiAt`. `getMuhuratWindows` takes `_eventType` and ignores it.
- `core/vedic/panchang.ts` (from F8) already has precise sunrise (`preciseSunriseSunset`), `tithiAtSunrise`, `nakshatraAt`, `yogaAt`, `isBhadra`, built on `preciseEphemeris.ts`.
- No Rahu Kaal, Yamaganda, Gulika, Durmuhurta, Brahma muhurta or Hora anywhere in `core/` or `mobile/`.
- Tithi and event-fit rules exist only as prose in `MUHURAT_RANK_SYSTEM` (`core/ai/prompts.ts`); Claude picks and scores windows (`core/server/routes/muhurat.ts`, `computeLocal`).
- `features/muhurat/useMuhurat.ts` sends event description, dates and location only. `moonProfile.ts` can derive the user's Moon nakshatra and rashi from `birth_dt`, but uses the ~1° `moonTropicalLongitude`, so a Moon near a nakshatra edge can come out wrong.
- `app/(tabs)/muhurat.tsx` is a single screen: intention box, date range, "Find Best Windows", results.
- Usage: 3 muhurat searches per 30 days for free users, counted server-side (F1).

**Done means.**

*Engine (`core/vedic/`, new `timing.ts`, all from `panchang.ts` / `preciseEphemeris.ts`):*
- `dayPeriods(date, place)` returns, in order, each with start, end, kind, quality (`good` / `avoid` / `neutral`), a one-line reason and a source string:
  - Rahu Kaal, Yamaganda, Gulika: daytime split into 8 equal parts from local sunrise to sunset, part index by weekday (standard table).
  - Durmuhurta: daytime split into 15 muhurtas, which ones by weekday.
  - Abhijit: the 8th of 15 day muhurtas (not noon ± 24 min); flagged weak on Wednesday rather than dropped.
  - Brahma muhurta: the two muhurtas before sunrise (night split into 15 from previous sunset).
  - Chaughadiya (day and night) and Hora (24 unequal planetary hours from sunrise, Chaldean order from the weekday lord).
  - Bhadra (Vishti karana) spans from `isBhadra`, and the tithi, nakshatra and yoga transitions inside the day.
- `personalBala(at, moonProfile)` returns Tara Bala (count from birth nakshatra to the current one, mod 9; Janma, Vipat, Pratyak, Naidhana = avoid) and Chandra Bala (current Moon rashi counted from birth rashi; 1, 3, 6, 7, 10, 11 = good, 8 = avoid, rest neutral).
- Moon profile for Bala from `preciseMoonLongitude`, not `moonTropicalLongitude`. Add a precise path in `moonProfile.ts`; leave the existing function's results unchanged for the daily route.
- `muhurat.ts` keeps its current results (old builds and existing tests); the planner does not call it.
- Calendar additions to the F8 engine: Purnima and Amavasya dates, and solar and lunar eclipses with local visibility and sutak start (check what `festivals.ts` already returns before adding).

*Event rules (`core/vedic/eventRules.ts`, data not prose):*
- One entry per event: wedding, griha pravesh, vehicle purchase, business or job start, naming (namakarana), annaprashana, travel, and a generic "important conversation or decision". Each lists allowed and blocked tithis, nakshatras, weekdays, whether night windows are allowed, extra blocks (Bhadra, Rahu Kaal always), and a source per rule.
- Free text still works: Claude maps it to the nearest event (or generic) and says which one it used.

*Scoring (`core/vedic/planner.ts`):*
- `findWindows(event, range, place, moonProfile?)`: candidate windows = good Chaughadiya, Abhijit and Hora of the event's lord, minus every `avoid` period, minus anything the event blocks. Score 1–10 from fixed weights (event fit, Tara Bala, Chandra Bala, period quality). Same input, same output.
- Each window carries its passed and failed checks and an `uncertain` flag when an edge falls within 5 minutes of a tithi or nakshatra change, or within 2 minutes of a period boundary.
- Without a birth chart, Bala is skipped and the window says so.

*Database (`supabase/migrations/`):*
- New server-only table for saved muhurats: id, user id, event id or text, start, end, place label, latitude, longitude, time zone, score, checks passed (json), phone calendar event id (nullable, set by the app), created at. Users never read or write it directly; the routes below do. `delete_current_user()` extended to cover it.

*Routes (`core/server/routes/`):*
- New `timing.ts`: `GET` day periods for a date and place, plus the user's Bala overlay when signed in and a chart exists. No Claude call. Not counted against usage.
- `muhurat.ts`: when the body has an `event` id (new app), use `findWindows` and ask Claude only for the explanation (`MUHURAT_EXPLAIN_SYSTEM`, short, cites the checks it was given, never changes scores). Without `event` (old builds), behave exactly as today.
- Calendar: the existing `festivals` and `sacredDays` routes serve the month; responses cached per city (rounded coordinates) and year, since they are the same for every user.
- Saved muhurats: authenticated list, add and delete (`savedMuhurats.ts`), following the F3 sync approach (offline outbox, merge by id). Saving is free and never counts against usage.
- Usage: Plan searches keep the 3-per-30-days free limit (unlimited on Plus); calendar, day timeline and For you never count.

*App (`app/(tabs)/muhurat.tsx` and `features/muhurat/`):*
- Three segments at the top: **Calendar**, **For you**, **Plan**. Calendar opens by default on today's date.
- Calendar (free): month grid for the user's city with festivals, vrats, Ekadashi (with parana window), Purnima, Amavasya and eclipses, plus the user's saved muhurats marked on their dates. Tap a date for its day view: one vertical timeline (Rahu Kaal, Yamaganda, Gulika, Durmuhurta, Abhijit, Brahma muhurta, Chaughadiya, Hora), scrolled to the current period on today; tap a period for a sheet with reason and source. Tapping a festival opens the existing `/sacred-day/<id>` screen.
- For you (Plus): the same timeline with each window coloured good / neutral / avoid for the user, plus a short line ("Tara Bala: Sampat, a supportive day for you"). No chart: a prompt to add birth details. Free users see a blurred preview and the paywall.
- Plan: event chips (from `eventRules`) plus "Something else" (the current free-text box), the date range, results as cards with score, time, passed checks, an "uncertain edge" note where flagged, and Claude's explanation.
- **+ on each result card (free):** saves the window to the Mihira Calendar (saved-muhurats route) and, after the calendar permission, to the phone's calendar with `expo-calendar` (already a dependency): on Android that is Google Calendar; on iPhone, the user's default calendar, which can be a Google account. Title like "Griha pravesh muhurat (Mihira)", the window as start and end, place and reasons in the notes. Store the returned event id; deleting the saved muhurat in Mihira offers to remove the phone event too. Permission refused: save to Mihira only and say so. Web: download an .ics file instead.
- A local reminder before each saved window (default 1 hour before, and the evening before for windows before 9 AM), scheduled with the F5 reminder code and cancelled when the saved muhurat is deleted.
- Location uses the existing `resolveLocation` flow; a change of city updates all three segments.

**Decisions.**
- Personalisation is the differentiator; keep it, and show the rule behind every colour so it never reads as a generic horoscope.
- Scores come from code; Claude explains. Cheaper per search and the same answer twice.
- One engine for everything new: `panchang.ts` / `preciseEphemeris.ts`, so the day view and Plan never disagree.
- Tiers: Free = calendar, day timeline, 3 Plan searches per 30 days, saving to calendars. Plus = For you (free users see a blurred preview) and unlimited Plan searches. The calendar is the same for every user in a city, so it costs almost nothing to serve; saving stays free because a muhurat on someone's calendar brings them back on the day.
- Phone calendar through the device (`expo-calendar`), not Google's API: no Google sign-in or OAuth review, and it reaches Google Calendar anyway on Android and on iPhones with a Google account.
- Not now: offline-only calculation, widgets, Live Activities. Revisit after the three segments ship.

**Order.**
1. Calendar segment from the festival engine (F8) with caching, `dayPeriods` + `timing` route, and the day view. Ships alone; puts the app level with Mihira Panchang on calendar and daily timings.
2. Precise Moon profile, `personalBala`, For you segment.
3. `eventRules`, `findWindows`, explain-only Claude, Plan segment (replaces the current screen's flow; old builds unaffected), plus the saved-muhurats table and route, the + button, the phone calendar event and the reminder.
4. Later: the calendar coloured day by day for the user (Plus); tithi-based family dates with yearly reminders on the same calendar (F5).

**Checks.**
- Rahu Kaal, Yamaganda, Gulika, Abhijit, Brahma muhurta and Chaughadiya for New Delhi, Mumbai, New York and London on 8 dates across 2026 (including both solstices and a DST change) within 2 minutes of Drik Panchang. Store the values next to the F8 reference file.
- Hora sequence matches the Chaldean order for all 7 weekdays.
- Tara Bala and Chandra Bala tables: every one of 27 × 27 and 12 × 12 pairs against a fixed expected table.
- `findWindows` is deterministic (same input twice, identical output) and never returns a window overlapping Rahu Kaal, Yamaganda, Gulika, Bhadra or a blocked tithi or nakshatra.
- A window starting 3 minutes before a nakshatra change is flagged `uncertain`.
- Old-build check: a muhurat request with no `event` gives the same response shape as today, and existing `muhuratRoute.test.ts` passes unchanged.
- `getTithiAt` and `getMuhuratWindows` unchanged, using the 10-minute sweep from F8.
- Timing and calendar routes make no Claude call and do not touch usage; two users in the same city get the same cached calendar.
- Saving: + on a result creates one saved muhurat and one phone calendar event with the right local start and end; saving the same window twice does not duplicate either; deleting removes the saved row, the reminder and (if the user agrees) the phone event; permission refused still saves to Mihira. Saving works for a free user who has used all 3 searches.
- Saved muhurats restore on a new phone after sign-in; another user can't read or write them; `delete_current_user()` removes them.

**Still to decide.**
- Which Abhijit and Durmuhurta convention to show where traditions differ (show one, name it in the source line).
- Final event list and a source for each rule (Muhurta Chintamani, Dharmasindhu); have someone who knows the texts review the tables.
- Whether For you colours the whole day or only the windows the user can act on.
- Whether signed-out users can save (phone only, moved into the account at sign-in) or must sign in first.
- Name clash: Mihira LLP ships "Mihira Panchang" on the App Store and owns mihira.app. Check trademark position before the next store listing change.

**Depends on.** F8 (precise engine, done). F10 (birth place time zone) makes the user's Moon nakshatra trustworthy; until then, show the nakshatra used and let the user correct it in Profile.

---

## 10. Birth chart time zone and stored coordinates (earliest idea, not scoped in detail)

Make the birth chart use the birth place's own time zone and store the resolved coordinates, rather than re-geocoding or assuming a zone. Check `core/vedic/geocode.ts`, `core/vedic/chart.ts` and how `birth_dt`/`birth_place` are saved by `features/profile/useProfile.ts` before scoping.

---

## Considered and dropped

- **Hindi alongside English:** not wanted.
- **Charts for family members:** most of the hard part already exists (the daily cache is keyed per birth details via `getDailyAlignmentProfileKey`, and the daily route takes birth details per request); what's left is storing several people and a switcher.
- **Offline handling for read screens** (daily alignment, calendar, Daily Arth, muhurat): no offline code exists, but it overlaps Feature 3's offline work.
- **App-side limits and paywall rework:** overlaps Feature 1.
- **Server-side cache of daily alignment:** the caching pattern already exists in Daily Arth.
