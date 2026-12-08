# Google Play listing

Everything for the Play Console "Main store listing", one folder per language. The layout is the one
[fastlane supply](https://docs.fastlane.tools/actions/supply/) reads, so it can also be uploaded with
`fastlane supply --metadata_path assets/playstore --skip_upload_apk --skip_upload_aab`.

```
assets/playstore/
  en-US/                      English (default listing)
    title.txt                 App name, max 30 characters
    short_description.txt     Max 80 characters
    full_description.txt      Max 4000 characters
    images/
      icon.png                512x512, 32-bit PNG
      featureGraphic.png      1024x500, PNG without alpha (required)
      phoneScreenshots/       1080x1920 (9:16), shown in file-name order
  hi-IN/                      Hindi translation, same files
```

| Play Console field | File | Limit | Now |
|---|---|---|---|
| App name | `title.txt` | 30 | en 28, hi 23 |
| Short description | `short_description.txt` | 80 | en 78, hi 72 |
| Full description | `full_description.txt` | 4000 | en ~1.9k, hi ~1.8k |
| App icon | `images/icon.png` | 512x512 | made from `assets/icon.png` |
| Feature graphic | `images/featureGraphic.png` | 1024x500 | done |
| Phone screenshots | `images/phoneScreenshots/` | 2 to 8 | 6 |

## Rebuilding the images

The images come from `scripts/playstore-listing/`:

- `build.mjs` makes every image for every language.
- `copy.<locale>.json` holds the headlines and text on the images. Add a `copy.xx-YY.json` to add a language.
- `fonts/` holds Jost (headlines) and Google Sans (text). Hindi uses macOS's Kohinoor Devanagari.

```bash
node scripts/playstore-listing/build.mjs ~/path/to/raw-screenshots
```

The raw screenshots are 1179x2556 iPhone captures named as in `SHOTS` at the top of `build.mjs`
(IMG_1997 Daily, IMG_1998 Guidance, IMG_1999 Gurukul, IMG_2001 calendar, IMG_2002 plan).

## Not done here

- **Tablet screenshots**: only needed if the Android app is offered on tablets.
- **Promo video**: a YouTube link in Play Console, optional.
- **Hindi text** is a first draft: have a native speaker read it before publishing.
