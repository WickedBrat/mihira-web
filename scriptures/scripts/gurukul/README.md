# Gurukul content

Gurukul is a set of courses on life topics (FEATURE_PLAN F7). One course per topic, 5 to 7 lessons each, taken in order. One lesson = one passage from the shared corpus + its explanation + a reflection prompt.

| Piece | Where it lives | Who writes it |
|---|---|---|
| Courses, lesson titles, passage per lesson, reflection prompts | `courses.json` (this folder) | You curate it. `status: "proposed"` means Claude picked the verses and they still need your approval. |
| Passages | `core/scriptures/corpus/*.json` (the shared corpus Ask also uses) | Public-domain or Mihira translations, each with `source_edition`. |
| Explanations | `gurukul_explanations` table | Claude, once per passage, the first time anyone opens the lesson (`core/server/routes/gurukulExplanation.ts`). Not built here. |
| App bundle | `core/gurukul/gurukul.json` | `build_gurukul.py` |

The vow course (`unlock: "vow"`, currently The Steady Mind) opens when the user has kept a vow (F6).

## Written lessons (six cards)

A lesson with a `content` block in `courses.json` uses the six-card lesson: the passage, what it means, across the texts, in your life, reflect, carry it. Nothing is generated at runtime; the server explanation is not used. Every course is written this way; a lesson without `content` falls back to the three-card lesson (passage, server explanation, reflect). At least half the lessons in each course lead with a passage from a scripture other than the Gita, and each course draws on at least three scriptures (`catalog.test.ts` checks both).

```json
"content": {
  "status": "draft",
  "meaning": { "summary": "...", "explanation": "para 1\n\npara 2" },
  "echoes": [{ "passage_id": "mbh-12-69-king-makes-the-age", "note": "What this passage adds." }],
  "practice": { "action": "...", "where": ["At work: ...", "At home: ..."], "misreading": "...", "carry": "One line." }
}
```

- The lesson's own passage can come from any corpus file, not only the Gita. Echoes (1-2) must come from a different scripture than the lesson's passage.
- Quotes from other scriptures are public-domain text shown word for word (`review_status: "source"`), in `core/scriptures/corpus/mahabharata.json` (Ganguli, 1883-96) and `upanishads-muller.json` (Max Müller, 1879-84). Each has a `source_check`: the raw file under `scriptures/raw/` and the exact excerpts. The build fails if an excerpt is not in the raw text or, for Ganguli, not in the cited section. Never write a quote from memory: find it in the raw text first.
- These corpus files are not loaded by Ask (`core/ai/scriptureCorpus.ts` imports corpus files by name), so adding passages for Gurukul does not change Ask's answers.
- `status: "draft"` until the product owner has reviewed the quotes, the meaning and the practice.

## Build

```bash
python3 scriptures/scripts/gurukul/build_gurukul.py
```

It writes `core/gurukul/gurukul.json` with the courses, lessons, only the passages the lessons use, and the 18 Gita chapter summaries for the reader. It fails on an unknown passage id, a passage without `source_edition`, a course with fewer than 5 or more than 7 lessons, or a lesson without a title or reflection prompt, and prints the bundle size.

After changing `courses.json`, rebuild and run the core tests: `core/__tests__/gurukul/catalog.test.ts` checks the bundle, and `core/__tests__/ai/askPinnedQuestions.test.ts` checks Ask still answers its pinned questions the same way.

## Adding passages to the corpus

New passages (for example for a new topic) go into the corpus file of their scripture with `source_edition`, `translation_by` and `review_status`. Hand-curated passages (anything not `review_status: "unreviewed"`) rank ahead of bulk draft verses in Ask, so adding passages for Gurukul doesn't change what Ask answers; the pinned-question test catches it if it does.

## Explanations

The server generates an explanation the first time a passage is requested and stores it in `gurukul_explanations`; every later request, from any user, reads the stored one. To regenerate one (for example after editing a passage's translation), delete its row:

```sql
delete from public.gurukul_explanations where passage_id = 'gita-17-15';
```
