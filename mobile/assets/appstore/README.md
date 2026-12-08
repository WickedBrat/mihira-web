# App Store listing

Laid out the way [fastlane deliver](https://docs.fastlane.tools/actions/deliver/) reads it. Upload with
`fastlane ios listing` (version 1.1.3) from `mobile/` (see `credentials/README.md` for the key).

```
assets/appstore/
  metadata/<lang>/            en-US and hi (Hindi)
    name.txt                  max 30 characters
    subtitle.txt              max 30
    promotional_text.txt      max 170, can change without a new version
    description.txt           max 4000
    keywords.txt              max 100, comma separated, no spaces
    support_url.txt, marketing_url.txt, privacy_url.txt
  screenshots/<lang>/         1320x2868 (6.9" iPhone); Apple scales them down for smaller iPhones
```

Screenshots are built with the Play ones by `scripts/playstore-listing/build.mjs`.
Screenshots and description change only on a new app version; they go live when that version is approved.
The Hindi text is a first draft and should be read by a native speaker.
