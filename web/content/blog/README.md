# Mihira blog posts

One post per file: `web/content/blog/<slug>.json`. The site reads this folder at build time, so a post is live once its file is on `master` and Vercel has deployed. Nothing else needs editing: the blog index, the post page and the sitemap all pick it up.

A scheduled Claude task adds one post here every day. These are the rules it follows. Edit this file to change what gets published.

## Before committing

```bash
cd web
npm ci                      # first time only
npm run validate:blog       # schema, slugs, internal links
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

## Categories, in rotation

Pick the category that has gone longest without a post (look at `category` and `publishedAt` across this folder). A dated `timing` post jumps the queue when a widely searched sacred day (see "Search demand" below) is 7 to 21 days away and has no post yet.

The blog is not a festival calendar. Most posts should be the other four categories: decisions and family life through scripture, plain explainers, how-to guides and stories. `timing` is at most one post in any four consecutive posts, even when several widely searched days fall close together; in that case cover the nearest one and leave the rest.

| Category | What it is |
|---|---|
| `timing` | An upcoming sacred day with dates and windows for US cities. |
| `scripture` | An essay bringing a specific passage to a real decision: duty, work, family, grief. |
| `jyotish` | A short explainer answering one search question: tithi, nakshatra, Rahu Kaal, panchang parts, dasha. |
| `guide` | How to do one concrete thing with Daily Alignment, Muhurat Finder, Ask Mihira or Gurukul. |
| `story` | One story from the epics or Puranas, retold, with what it is usually taken to teach. |

## Search demand comes first

Only write a post that people in the US are already searching for. A topic with little or no search interest is skipped, however well it fits the rotation.

- **Timing posts are for widely searched days only**: Makar Sankranti / Pongal / Lohri, Vasant Panchami, Maha Shivaratri, Holi, Ugadi / Gudi Padwa, Chaitra Navratri, Ram Navami, Hanuman Jayanti, Akshaya Tritiya, Guru Purnima, Raksha Bandhan, Janmashtami, Ganesh Chaturthi, Pitru Paksha, Sharad Navratri / Durga Puja, Dussehra, Karva Chauth, Dhanteras, Diwali, Bhai Dooj, Chhath, and eclipses visible from the US.
- **Do not write timing posts for routine Ekadashis, Purnimas, Amavasyas or Sankrantis**, or for low-interest observances such as Mokshada Ekadashi or Gita Jayanti. The few with real search interest are the exceptions: Vaikuntha Ekadashi, Nirjala Ekadashi, Devshayani Ekadashi, Sharad Purnima, Kartik Purnima, Mahalaya Amavasya.
- **If no widely searched day is in the window, do not write a timing post.** Take the next category in the rotation instead.
- **Every other category**: the post must answer a question people type into search ("what is rahu kaal", "griha pravesh muhurat 2027", "can I do puja at home without a pandit"). Before writing, run a few web searches for the exact question. Go ahead only if several established sites have pages aimed at that same question; that is the sign of demand. If the search turns up nothing aimed at it, pick another topic.
- Put the phrase people search in `title`, `seoTitle` and the first paragraph, in plain words, with the year and "USA" where they apply.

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
