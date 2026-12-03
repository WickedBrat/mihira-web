# Slide generator

`render.py` (themes, fonts, footer, Playwright renderer) and `posts.py` (slide content per post) produced the Dec 4–12 posts.
Themes: `t-night`/`bg-night`, `t-parchment`/`bg-parchment`, `t-saffron`/`bg-saffron`, `t-paper`/`bg-paper`, `bg-dawn`, and the default dark glow for product posts.

To re-run: install `@fontsource/cormorant-garamond`, `@fontsource/charmonman`, `@fontsource/noto-serif-devanagari` into `fonts/`, copy `web/app/logo.svg` to `logo.svg`, point `SCREENS` at `screens/`, then `python3 render.py <post-key>`. Output goes to `out/<post-key>/`.
