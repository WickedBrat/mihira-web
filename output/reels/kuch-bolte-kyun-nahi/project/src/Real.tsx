import React from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import data from './timing-real.json';
import { Dialogue } from './Captions';
import { kf } from './lib';
import { EndCard, Mihira } from './Night';
import { AppScreen, CallShot, OpenShot } from './Phone';
import type { Line } from './timing';

/** Live-action version: Gemini clips (public/clips) around the contacts and Mihira screens. 24 fps, like the clips. */
export const REAL_FPS = 24;
type Shot = { id: string; dur: number; lines: Line[] };
const SHOTS = data as Shot[];
export const REAL_TOTAL = SHOTS.reduce((a, s) => a + s.dur, 0);
const PUNCH = 3; // morning: cut closer for his last line

const Clip: React.FC<{ name: string; from?: number; zoom?: [number, number]; origin?: string; dur?: number; shade?: number }> = ({ name, from = 0, zoom = [1, 1], origin = '50% 45%', dur = 5, shade = 0.62 }) => {
  const t = useCurrentFrame() / REAL_FPS - from;
  return (
    <Sequence from={Math.round(from * REAL_FPS)} layout="none">
      <AbsoluteFill style={{ overflow: 'hidden' }}>
        <OffthreadVideo muted src={staticFile(`clips/${name}.mp4`)} style={{ width: 1080, height: 1920, transform: `scale(${kf(t, [0, dur], zoom, (x) => x)})`, transformOrigin: origin }} />
        <AbsoluteFill style={{ background: `linear-gradient(180deg,rgba(18,11,8,${shade}) 6%,rgba(18,11,8,${shade * 0.72}) 24%,rgba(18,11,8,0) 42%)` }} />
      </AbsoluteFill>
    </Sequence>
  );
};

const When: React.FC<{ t: number; children: string }> = ({ t, children }) => (
  <div style={{ position: 'absolute', top: 178, left: 80, fontFamily: 'Google Sans', fontWeight: 500, fontSize: 28, color: '#fbeedd', opacity: kf(t, [0, 0.2], [0, 0.85]), textShadow: '0 1px 12px rgba(10,4,8,.8)' }}>{children}</div>
);

const VIEWS: Record<string, (t: number) => React.ReactNode> = {
  dinner: (t) => <><Clip name="dinner" /><When t={t}>3 months after the wedding</When></>,
  bedroom: () => <Clip name="bedroom" dur={7.2} zoom={[1, 1.05]} />,
  kitchen: () => <Clip name="kitchen" dur={5.6} zoom={[1, 1.04]} />,
  wonder: () => <Clip name="thoughtsA" dur={1.6} zoom={[1.12, 1.15]} origin="50% 62%" />,
  callMaa: (t) => <CallShot t={t} who="Maa" />,
  thinkMaa: () => <Clip name="thoughtsB" dur={2.15} zoom={[1.55, 1.6]} origin="51% 64%" />,
  callMeera: (t) => <CallShot t={t} who="Meera" />,
  thinkMeera: () => <Clip name="thoughtsC" dur={2} zoom={[1.6, 1.65]} origin="51% 64%" />,
  open: (t) => <OpenShot t={t} />,
  ask: (t) => <Mihira t={t * 1.08} q="I’m stuck between my wife and my mother. What do i do?" flash={false} screen="guidance-real.png" />,
  answer: (t) => <AppScreen t={t} name="app_answer" dur={7.4} marks={[
    { from: 1.9, to: 3.9, boxes: [[122, 846, 846, 50], [122, 927, 478, 50]] },
    { from: 5.8, to: 9, boxes: [[916, 1241, 112, 48], [170, 1312, 548, 48]] },
  ]} />,
  reading: () => <Clip name="reading" dur={2} zoom={[1.02, 1.05]} shade={0.25} />,
  source: (t) => <AppScreen t={t} name="app_source" dur={3.2} marks={[{ from: 1.5, to: 9, boxes: [[136, 446, 826, 46]] }]} />,
  morning: (t) => (t < PUNCH ? <Clip name="morningA" dur={3} /> : <Clip name="morningB" from={PUNCH} zoom={[1.3, 1.32]} origin="50% 60%" dur={2} />),
  end: (t) => <EndCard t={t} />,
};
const SUBTITLE = 50; // px, Hindi line; the English line is 30
const CENTER = { align: 'center' } as const;
const CAPTION: Record<string, { stack?: boolean; align?: 'center' | 'left' }> = {
  dinner: { stack: true }, bedroom: { align: 'left' }, wonder: CENTER, callMaa: CENTER, thinkMaa: CENTER, callMeera: CENTER, thinkMeera: CENTER, open: CENTER, morning: CENTER,
};

const Inner: React.FC<{ shot: Shot }> = ({ shot }) => {
  const t = useCurrentFrame() / REAL_FPS;
  return <AbsoluteFill>{VIEWS[shot.id](t)}<Dialogue t={t} lines={shot.lines} size={SUBTITLE} {...CAPTION[shot.id]} /></AbsoluteFill>;
};

export const Real: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  let at = 0;
  return (
    <AbsoluteFill style={{ background: '#0e0e0e' }}>
      {SHOTS.map((shot) => {
        const from = Math.round(at * REAL_FPS); at += shot.dur;
        const end = Math.min(durationInFrames, Math.round(at * REAL_FPS));
        return <Sequence key={shot.id} from={from} durationInFrames={end - from} name={shot.id}><Inner shot={shot} /></Sequence>;
      })}
      <Img src={staticFile('grain.png')} style={{ position: 'absolute', left: -((f * 37) % 90) - 20, top: -((f * 53) % 110) - 20, width: 1240, height: 2100, mixBlendMode: 'overlay', opacity: 0.12 }} />
      <Audio src={staticFile('mix-real.wav')} />
    </AbsoluteFill>
  );
};

export const RealCover: React.FC = () => (
  <AbsoluteFill>
    <Img src={staticFile('cover-real.jpg')} style={{ width: 1080, height: 1920 }} />
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,rgba(18,11,8,.75) 8%,rgba(18,11,8,.4) 30%,rgba(18,11,8,0) 46%)' }} />
    <div style={{ position: 'absolute', top: 290, left: 70, right: 70, textAlign: 'center', fontFamily: 'Fraunces', fontWeight: 500, fontSize: 122, lineHeight: 1.02, letterSpacing: -4, color: '#fff3df', textShadow: '0 4px 40px rgba(20,4,10,.8)' }}>Tum kuch bolte kyun nahi?</div>
  </AbsoluteFill>
);
