# Reel: Tum kuch bolte kyun nahi?

45-second animated Reel, 1080 × 1920, 30 fps, with Hindi voices, Hinglish and English subtitles, and sound.
A newly married man is stuck between his mother and his wife, asks Mihira, and finally speaks.

- `cover.jpg`: cover image. `caption.md`: post caption.
- `project/`: Remotion source. All artwork is drawn in code (`src/Man.tsx`, `Figure.tsx`, `Dinner.tsx`, `Rooms.tsx`, `Night.tsx`).
- The finished MP4 is not in git because of its size.

## Edit and render

Shot lengths, subtitles and line timings are all in `project/src/timing.json`.

1. `npm ci`
2. `python3 sound.py` rebuilds `public/mix.wav` and `src/mouth.json`. Needs numpy and scipy.
3. `npx remotion render src/index.ts KuchBolteKyunNahi ../reel.mp4 --video-bitrate=11M`, and `npx remotion still src/index.ts Cover ../cover.jpg`

To use real actors, replace the files in `project/voices/` (one per line id in `timing.json`) and repeat steps 2 and 3.
`voices.py` regenerates the current voices with Kokoro-82M (Apache 2.0).

## Notes

- The Guidance screen is the real screenshot `screens/2026-12-09/guidance.png` with the question typed into its field. No app answer is shown.
- The Gita 2.7 line is Swami Swarupananda's 1909 translation, from `core/scriptures/corpus/gita.json`.
- The voices are AI-generated, so turn on Instagram's AI label when posting.
