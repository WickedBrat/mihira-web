# Gurukul content

Gurukul is a set of courses on life topics (FEATURE_PLAN F7). One course per topic, 5 to 7 lessons each, taken in order. One lesson = one passage from the shared corpus + its explanation + a reflection prompt.

| Piece | Where it lives | Who writes it |
|---|---|---|
| Courses, lesson titles, passage per lesson, reflection prompts | `courses.json` (this folder) | You curate it. `status: "proposed"` means Claude picked the verses and they still need your approval. |
| Passages | `core/scriptures/corpus/*.json` (the shared corpus Ask also uses) | Public-domain or Mihira translations, each with `source_edition`. |
| Explanations | `gurukul_explanations` table | Claude, once per passage, the first time anyone opens the lesson (`core/server/routes/gurukulExplanation.ts`). Not built here. |
| App bundle | `core/gurukul/gurukul.json` | `build_gurukul.py` |

The vow course (`unlock: "vow"`, currently The Steady Mind) opens when the user has kept a vow (F6).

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
