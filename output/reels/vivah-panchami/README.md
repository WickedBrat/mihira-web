# Vivah Panchami Reel

18-second English motion-graphics Reel, 1080 × 1920, 30 fps. Uses the approved Rama and Sita artwork, slow camera movement, animated captions, and Mihira's Fraunces/Google Sans fonts.

- `vivah-panchami.mp4`: H.264 video with AAC audio, using an excerpt of the app's existing `mobile/assets/onboarding-astral.mp3`, with fade-in and fade-out.
- `vivah-panchami-silent.mp4`: same video without audio, for adding a track in Instagram.
- `cover.jpg`: matching portrait cover.
- `caption.md`: suggested post caption and hashtags.
- `project/`: editable Remotion source, captions JSON, artwork and font assets.

## Edit and render

From `project/`, run `npm run dev` for Remotion Studio. Render the silent video with `npx remotion render src/index.ts VivahPanchami ../vivah-panchami-silent.mp4 --codec=h264 --crf=18`. Render the cover with `npx remotion still src/index.ts Cover ../cover.jpg`.

The video's captions are in `project/src/captions.json`. All animation is driven by the frame number, so exports are deterministic. The duration is 540 frames at 30 fps.

This is an animated artwork Reel, not character animation. No voiceover is included. No festival date is printed, so the Reel is reusable. It has not been posted to Instagram.

The festival context was checked against the Janakpur municipality heritage inventory during the calendar artwork task; see `output/imagegen/calendar-2026-12-13/README.md` for research references.
