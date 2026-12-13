# Slide generator

`render.py` (themes, fonts, footer, Playwright renderer) and `posts.py` (slide content per post) produced the Dec 4–12 posts.
Themes: `t-night`/`bg-night`, `t-parchment`/`bg-parchment`, `t-saffron`/`bg-saffron`, `t-paper`/`bg-paper`, `bg-dawn`, and the default dark glow for product posts.

To re-run: install `@fontsource/cormorant-garamond`, `@fontsource/charmonman`, `@fontsource/noto-serif-devanagari` into `fonts/`, copy `web/app/logo.svg` to `logo.svg`, point `SCREENS` at `screens/`, then `python3 render.py <post-key>`. Output goes to `out/<post-key>/`.

## Current calendar revision

The approved Daily Alignment prototype is now applied to all 52 selected unpublished posts (227 slides). Existing slide counts and posting dates are preserved. Headings use Jost; body text uses Google Sans. Official logo and Charmonman wordmark are retained. Updated app screenshots display in full at their natural aspect ratio inside iPhone frames (`iphone_frame.py`).

All 52 posts now use topic-specific photography and warm, colourful app-style clay artwork, with full-image, lower-image, split, light, reference and product compositions. Backgrounds vary across and within carousels; Jost, the logo and the wordmark provide continuity. Informational posts use concise explanations and reference lists; promotional posts use app screenshots and a product invitation.

`calendar_photography.py` assigns the artwork, photos and compositions; `_generator/backgrounds/sources.json` records the Unsplash source pages and license. Full app captures from 9 December 2026 are stored in `screens/2026-12-09/`; `SCREEN_MAP` replaces every older screenshot reference.

`calendar_copy.py` holds the revised on-slide copy. `calendar_build.py` builds HTML and the review gallery. It retains the approved `posts_refined.py` prototype and reads original slide counts and screenshot assignments from the historical post modules. Those historical modules are not the current production design.

Build: `python3 calendar_build.py`. Render the generated HTML at 1080 × 1350 using the in-app browser, saving JPGs alongside the HTML. After checking every slide and writing `checks.json`, `python3 calendar_build.py --install` copies verified assets to the queue. The original queue is backed up before installation. Five caption references are adjusted to match the revised slides; other captions retain their supporting detail.

Review: `output/instagram-reflect-refinement/calendar/index.html`. The same folder contains `manifest.json`, `checks.json`, `validation.json`, and `before-calendar-refresh.tar.gz`. The old `instagram-editorial-preview` batch was rejected; do not install it.

The pre-photography assets are preserved in `before-photography-refresh.tar.gz`. Final combined artwork and iPhone-frame checks are in `checks-final-art.json`. The 227 exports are 1080 × 1350, captured at 100% browser zoom.

Three new backgrounds (journal, diya, moon) were generated with the built-in image-generation tool, using the app’s Gita artwork as a style reference. Four existing app illustrations are reused. `backgrounds/clay-sources.json` records provenance and `backgrounds/clay-prompts.md` preserves the exact generation prompts. The previous unframed screenshot slides are backed up in `before-iphone-frames.tar.gz`.
