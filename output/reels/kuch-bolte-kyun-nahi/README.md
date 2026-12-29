# Reel: Tum kuch bolte kyun nahi?

Two versions share one script: the live-action one (`Real`, made with Gemini clips, the one to post) and the first, illustrated one (`KuchBolteKyunNahi`).

## Live-action version

- 53.5 seconds, 1080 × 1920, 24 fps. Composition `Real` in `project/src/Real.tsx`, his phone and the app in `src/Phone.tsx`, timings in `src/timing-real.json`, cover `RealCover`.
- The raw Gemini clips and the screen recording (`app.mp4`) are not in git. They are in the project files under `reels/kuch-bolte-kyun-nahi/gemini-clips/`.
- Hindi voices come from the clips themselves. The Favourites and home screens are drawn under green-screen close-ups.
- The answer and the Gita 13.9 source are a real answer from the app. `smooth_app.py` replays the recording along an eased scroll and paints out the red recording dot; the text is untouched. The highlights are added in the edit.
- `public/guidance-real.png` is `guidance.png` with the recording's status bar, so the clock matches.
- Rebuild: `sh prepare_clips.sh <clips dir>`, then `python3 sound_real.py <clips dir>`, then `npx remotion render src/index.ts Real ../reel-real.mp4 --video-bitrate=12M`.
- `kitchen.mp4` before 3.0 s is skipped on purpose: the glass moves by itself.
- The last scene uses `morning2.mp4`: he must look at the woman he is naming and never at the camera, which `morning.mp4` got wrong. In the raw clip "Meera" is spoken late, so `sound_real.py` moves the word onto the moment he looks at her.
- Turn on Instagram's AI label when posting.

## Illustrated version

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

- Illustrated version: the Guidance screen is the real screenshot `screens/2026-12-09/guidance.png` with the question typed into its field. No app answer is shown.
- The Gita 2.7 line is Swami Swarupananda's 1909 translation, from `core/scriptures/corpus/gita.json`.
- The voices are AI-generated, so turn on Instagram's AI label when posting.
