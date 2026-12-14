## Project: Aksha

Premium React Native spiritual app (Expo SDK 54, expo-router). Features: Daily Alignment, Muhurat Finder, Ask Aksha (streaming AI chat), Gurukul. See `docs/claude.md` for full architecture reference.

## Commands

```bash
npx expo start          # Start dev server (Expo Go / dev build)
npx expo run:ios        # Native iOS build
npx expo run:android    # Native Android build
```

## Tech Stack

| Domain | Tech |
|--------|------|
| Framework | Expo SDK 54, expo-router (file-based) |
| Language | TypeScript + TSX |
| Styling | React Native StyleSheet + `lib/theme.ts` |
| Auth | Supabase Auth (`@supabase/supabase-js`) |
| DB | Supabase (`getSupabaseClient()`) |
| Storage | AsyncStorage (chat, profile, daily cache) |
| AI | Claude Messages API over `fetch` (`core/ai/claude.ts`, no SDK; JSON schema outputs, SSE streaming) |
| Animations | `moti` + `react-native-reanimated` |
| Payments | Stripe (`@stripe/stripe-react-native`) |

## Required Env Vars

```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
ANTHROPIC_API_KEY=   # server-side only (app/api/ routes and web /v1/api/*)
```

## Architecture

```
app/(tabs)/         # Main screens: index, ask-krishna, muhurat, gurukul, profile
app/onboarding/     # 12 sequential locked onboarding screens
app/api/            # Expo Server API routes (SSE chat, daily alignment, muhurat)
features/           # ask, auth, billing, chat, daily, gurukul, horoscope, muhurat, onboarding, profile
components/ui/      # Design system: GlowCard, GlassCard, TabBar, BottomSheet, SacredButton
lib/                # theme.ts, typography.ts, supabase.ts, usage.ts
../core/            # ai/, vedic/, server/, scriptures/, types/ (shared with web, imported as @core/*)
```

## Key Gotchas

- **FONT_SCALE = 1.1**: Text size is scaled globally. Tailwind `text-*`/`leading-*` classes are scaled in `mobile/tailwind.config.js`; StyleSheet font sizes go through `scaleFont()` in `mobile/lib/typography.ts`. Arbitrary `text-[Npx]` classes are written at the already-scaled size. Keep both FONT_SCALE constants in sync.
- **Supabase auth**: `lib/auth.tsx` owns session state; use `getSupabaseClient()` for database calls so the persisted Supabase session is attached automatically
- **Onboarding palette**: Onboarding uses separate warm `OB` palette (saffron/gold), not the main dark theme
- **Date pickers**: Platform-split — Android uses `DateTimePickerAndroid.open`, iOS uses custom bottom-sheet
- **AI streaming**: `/api/chat` returns SSE; client parses chunks in `useChatState.ts`
- **`lib/usage.ts`**: Tracks per-feature usage for paywall enforcement (Muhurat, Ask)

<!-- code-review-graph MCP tools -->
## MCP Tools: code-review-graph

**IMPORTANT: This project has a knowledge graph. ALWAYS use the
code-review-graph MCP tools BEFORE using Grep/Glob/Read to explore
the codebase.** The graph is faster, cheaper (fewer tokens), and gives
you structural context (callers, dependents, test coverage) that file
scanning cannot.

### When to use graph tools FIRST

- **Exploring code**: `semantic_search_nodes` or `query_graph` instead of Grep
- **Understanding impact**: `get_impact_radius` instead of manually tracing imports
- **Code review**: `detect_changes` + `get_review_context` instead of reading entire files
- **Finding relationships**: `query_graph` with callers_of/callees_of/imports_of/tests_for
- **Architecture questions**: `get_architecture_overview` + `list_communities`

Fall back to Grep/Glob/Read **only** when the graph doesn't cover what you need.

### Key Tools

| Tool | Use when |
|------|----------|
| `detect_changes` | Reviewing code changes — gives risk-scored analysis |
| `get_review_context` | Need source snippets for review — token-efficient |
| `get_impact_radius` | Understanding blast radius of a change |
| `get_affected_flows` | Finding which execution paths are impacted |
| `query_graph` | Tracing callers, callees, imports, tests, dependencies |
| `semantic_search_nodes` | Finding functions/classes by name or keyword |
| `get_architecture_overview` | Understanding high-level codebase structure |
| `refactor_tool` | Planning renames, finding dead code |

### Workflow

1. The graph auto-updates on file changes (via hooks).
2. Use `detect_changes` for code review.
3. Use `get_affected_flows` to understand impact.
4. Use `query_graph` pattern="tests_for" to check coverage.

<!-- BEGIN:nous-notes -->
## Product context (Nous)

Product thinking for this code lives in Nous and is linked here as `notes/` (→ `/Users/Apple/Desktop/Nous/projects/mihira/`, git-ignored). Read it before product, copy, design or scope work, and whenever a request says "as per the marketing / research / PRD / plan / decisions".

| Need | Read |
|---|---|
| Current state, positioning, pricing, roadmap | `notes/overview.md` |
| What's in flight, backlog, ideas | `notes/current-sprint.md` |
| Past calls and why | `notes/decisions.md` |
| Risks, tech debt | `notes/risks.md` |
| Marketing, copy, launch plans, outreach | `notes/outreach/` |
| Customers, competitors, feedback, experiments | `notes/research/` |
| Architecture, PRD, tech docs | `notes/build/` |

- Open these by path (`notes/...`); some search tools don't follow the link. If `notes/` is missing, use `/Users/Apple/Desktop/Nous/projects/mihira/` directly.
- Write back to Nous, not this repo: decisions → `notes/decisions.md`; shipped or new work → `notes/current-sprint.md`; anything Siddhant must do → an unchecked `**Siddhant:**` item in `notes/current-sprint.md`. Follow `notes/CLAUDE.md` and update each file's `timestamp`.
- Never put code in `notes/`, and never keep product thinking (plans, copy decks, research) in this repo.
<!-- END:nous-notes -->
