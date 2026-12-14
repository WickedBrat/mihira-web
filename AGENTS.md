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

## Imported Claude Cowork project instructions

This folder contains all the files related to the project Mihira. 
- mobile folder contains the expo app
- web folder contains  the website/landing page to sell the app
- Rest there are files like documentations for the project, screenshots etc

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
