# Mihira blog posts

One post per file: `web/content/blog/<slug>.json`. The site reads this folder at build time, so a post is live once its file is on `master` and Vercel has deployed. Nothing else needs editing: the blog index, the post page and the sitemap all pick it up.

A scheduled Claude task adds one post here every day. These are the rules it follows. Edit this file to change what gets published.

## Before committing

```bash
cd web
npm ci                      # first time only
npm run validate:blog       # schema, slugs, internal links and category artwork
npx tsc --noEmit
```

Both must pass. `next build` cannot run in a sandbox that blocks Google Fonts, so do not rely on it there.

## File format

```jsonc
{
  "slug": "kebab-case-matching-the-file-name",
  "title": "Shown on the page and the blog index",
  "seoTitle": "Browser/search title, 70 characters or fewer",
  "description": "Meta description, 200 characters or fewer",
  "kicker": "Short label above the title, e.g. Ekadashi 2026",
  "category": "timing | scripture | jyotish | guide | story",
  "publishedAt": "YYYY-MM-DD",
  "readTime": "5 min read",
  "excerpt": "One or two sentences for the blog index card",
  "relatedFeatures": [{ "href": "/muhurat-finder", "label": "..." }],
  "content": [
    { "type": "callout", "title": "The short answer", "text": "..." },
    { "type": "p", "text": "..." },
    { "type": "h2", "text": "..." },
    { "type": "list", "items": ["...", "..."] },
    { "type": "quote", "text": "...", "attribution": "Bhagavad Gita 2.47" },
    { "type": "table", "columns": ["City", "Window"], "rows": [["Dallas", "2:06 – 3:25 PM"]], "caption": "..." }
  ]
}
```

- Text is plain text. No markdown, HTML or links inside blocks.
- `relatedFeatures`: 2 or 3 internal links. Always include one product link (`/get`, `/muhurat-finder`, `/daily-alignment`, `/ask-mihira`, `/gurukul`, `/gita`) and, where one fits, one earlier post (`/blog/<slug>`).
- List items and table rows must be unique within their block.

## Cover image

Every post gets a generated cover. The 4:47 PM IST Claude task publishes the JSON as usual. Until the post's own cover arrives, the blog index, article and social previews use `web/public/blog/categories/<category>.webp`. Keep the image out of the JSON and leave the shared artwork in place.

The 5:05 PM IST Codex task checks the latest `master` for **all** posts awaiting covers. From `web/`, run `npm run validate:blog -- --require-covers` to list them. A pending cover is a warning for the publisher and a failure in this stricter check.

For each missing cover, generate an original scene from the article in Mihira's smooth matte clay style. Use warm light, deep indigo shadows and subtle handmade detail. Keep the subject recognizable in a thumbnail. Avoid lettering, watermarks and rough grain. Review the art and save it as `web/public/blog/<slug>.webp` at 1536×1024, under 400 KB. Preserve any existing custom image. Run the strict check again before publishing the new WebPs.

## Categories, in rotation

Pick the category that has gone longest without a post (look at `category` and `publishedAt` across this folder). A dated `timing` post jumps the queue when a festival, Ekadashi, Purnima, Amavasya, Sankranti or eclipse is 7 to 21 days away and has no post yet.

| Category | What it is |
|---|---|
| `timing` | An upcoming sacred day with dates and windows for US cities. |
| `scripture` | An essay bringing a specific passage to a real decision: duty, work, family, grief. |
| `jyotish` | A short explainer answering one search question: tithi, nakshatra, Rahu Kaal, panchang parts, dasha. |
| `guide` | How to do one concrete thing with Daily Alignment, Muhurat Finder, Ask Mihira or Gurukul. |
| `story` | One story from the epics or Puranas, retold, with what it is usually taken to teach. |

## Accuracy rules

1. **Every clock time and date in a `timing` post comes from the engine.** Run `npx -y tsx scripts/blog-timings.ts calendar <today> 45` (or `day <date>`) from `web/` and copy from its output. Never estimate, convert from IST by hand, or copy times from another site. Spot-check one US city against Drik Panchang with a web search; if they disagree by more than three minutes or by a day, do not publish that post. Pick another topic and say so in the commit message.
2. The engine returns the Smarta date. When the Vaishnava/ISKCON date differs, say so and send readers to their temple for that parana window.
3. **Scripture**: cite chapter and verse or book and section. Quote the Gita only from `scriptures/bhagavad-gita/` in this repo (public-domain Ganguli translation) and keep quotes short. Otherwise paraphrase. Never invent a verse or a reference; if unsure of the reference, describe the passage without a number.
4. **Stories**: name the source text (for example "Mahabharata, Vana Parva"). Where versions differ, say "in one telling". Retell in your own words.
5. Only describe app features that exist. Check `docs/product-overview.md` and the page under `web/app/` before writing a `guide`.

## Voice

- Audience: Indian families in the US and elsewhere abroad, without a pandit or grandmother nearby.
- Umbrella line: "Astrology you can act on." Open with the answer, end with something the reader can do.
- Plain, warm, specific. Short sentences. No hype, no exclamation marks, no emoji.
- Do not use: "accurate", "genuine", "authentic", outcome promises (wealth, marriage, health), fear ("inauspicious for your family"), invented testimonials or statistics, medical/financial/legal advice.
- Do not disparage other traditions, sampradayas, apps or sites. Where traditions differ, give both and tell readers to follow their family's.
- 600 to 1,100 words. `readTime` is words divided by 200, rounded up.

## Originality

Other sites (for example vedapath.app/blog) may be read for topic ideas only. Do not copy or closely paraphrase their text, structure, headings or titles. Write from primary sources and this repo. Never repeat a topic already in this folder; a new angle on the same festival in a later year is fine.
