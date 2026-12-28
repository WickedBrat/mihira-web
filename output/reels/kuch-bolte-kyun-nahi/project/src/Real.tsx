import React from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import data from './timing-real.json';
import { Dialogue } from './Captions';
import { kf } from './lib';
import { EndCard, Mihira } from './Night';
import type { Line } from './timing';

/** Live-action version: Gemini clips (public/clips) around the contacts and Mihira screens. 24 fps, like the clips. */
export const REAL_FPS = 24;
type Shot = { id: string; dur: number; lines: Line[] };
const SHOTS = data as Shot[];
export const REAL_TOTAL = SHOTS.reduce((a, s) => a + s.dur, 0);
const WIDE = 1.6; // terrace: wide, then the phone in his hand
const PUNCH = 3.7; // morning: cut closer for his last line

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

const Verse: React.FC<{ t: number }> = ({ t }) => (
  <div style={{ position: 'absolute', top: 190, left: 90, right: 90, textAlign: 'center', opacity: kf(t, [0.25, 0.8], [0, 1]) }}>
    <div style={{ fontFamily: 'Fraunces', fontWeight: 500, fontSize: 58, lineHeight: 1.2, letterSpacing: -1, color: '#fff1d6', textWrap: 'balance' }}>“With a mind in confusion about duty, I supplicate Thee.”</div>
    <div style={{ fontFamily: 'Google Sans', fontWeight: 500, fontSize: 32, marginTop: 20, color: '#ffc56a' }}>Arjuna to Krishna, Bhagavad Gita 2.7</div>
  </div>
);

/** Contacts screen behind the keyed close-up. Highlights follow his thumb: Maa, Meera, then he gives up. */
const Row: React.FC<{ name?: string; hue?: string; on?: number; w?: number }> = ({ name, hue = '#6f688c', on = 0, w = 200 }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 26, height: 112, margin: '0 36px', padding: '0 20px', borderRadius: 24, background: `rgba(255,255,255,${on * 0.17})` }}>
    <div style={{ width: 74, height: 74, borderRadius: 37, background: hue, opacity: name ? 1 : 0.4, display: 'grid', placeItems: 'center', fontSize: 38, color: '#1a1222' }}>{name?.[0]}</div>
    {name ? <div><div style={{ fontSize: 40, color: '#fbf3e6', lineHeight: 1.15 }}>{name}</div><div style={{ fontSize: 24, color: '#a79fb5' }}>Mobile</div></div>
      : <div style={{ opacity: 0.4 }}><div style={{ width: w, height: 20, borderRadius: 10, background: '#8a84a6' }} /><div style={{ width: w * 0.6, height: 13, borderRadius: 7, background: '#5c5678', marginTop: 14 }} /></div>}
  </div>
);
const PhoneShot: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ transform: `scale(${kf(t, [0, 4.5], [1, 1.03], (x) => x)})`, transformOrigin: '50% 60%', background: '#05070c' }}>
    <div style={{ position: 'absolute', left: 236, top: 556, width: 606, height: 1246, borderRadius: 60, overflow: 'hidden', background: '#161324', fontFamily: 'Google Sans', fontWeight: 500 }}>
      <div style={{ fontSize: 46, color: '#fbf3e6', padding: '58px 58px 18px' }}>Contacts</div>
      <Row name="Maa" hue="#ffcf7d" on={kf(t, [0, 0.15, 1.15, 1.35], [0.6, 1, 1, 0])} />
      <Row w={210} /><Row w={170} /><Row w={240} /><Row w={180} /><Row w={150} />
      <Row name="Meera" hue="#ffc0ae" on={kf(t, [1.65, 1.85, 3.85, 4.05], [0, 1, 1, 0])} />
      <Row w={220} /><Row w={190} />
      <AbsoluteFill style={{ background: '#040509', opacity: kf(t, [4.2, 4.32], [0, 1]) }} />
    </div>
    <OffthreadVideo muted transparent src={staticFile('clips/phone.webm')} style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920 }} />
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,rgba(6,7,14,.6) 6%,rgba(6,7,14,0) 32%)' }} />
  </AbsoluteFill>
);

const VIEWS: Record<string, (t: number) => React.ReactNode> = {
  dinner: () => <Clip name="dinner" />,
  bedroom: () => <Clip name="bedroom" dur={7.2} zoom={[1, 1.05]} />,
  kitchen: () => <Clip name="kitchen" dur={5.6} zoom={[1, 1.04]} />,
  terrace: (t) => (t < WIDE ? <Clip name="terrace" shade={0} /> : <Sequence from={Math.round(WIDE * REAL_FPS)} layout="none"><PhoneShot t={t - WIDE} /></Sequence>),
  mihira: (t) => <Mihira t={t} />,
  arjuna: (t) => <><Clip name="arjuna" shade={0.7} /><AbsoluteFill style={{ background: '#f6ab47', opacity: kf(t, [0, 0.6], [1, 0]) }} /></>,
  reading: (t) => <><Clip name="reading" dur={3.8} zoom={[1, 1.04]} shade={0.5} /><Verse t={t} /></>,
  morning: (t) => (t < PUNCH ? <Clip name="morningA" /> : <Clip name="morningB" from={PUNCH} zoom={[1.3, 1.32]} origin="50% 60%" dur={2} />),
  end: (t) => <EndCard t={t} />,
};
const CAPTION: Record<string, { stack?: boolean; align?: 'center' | 'left' }> = {
  dinner: { stack: true }, bedroom: { align: 'left' }, terrace: { align: 'center' }, arjuna: { align: 'center' }, morning: { align: 'center' },
};

const Inner: React.FC<{ shot: Shot }> = ({ shot }) => {
  const t = useCurrentFrame() / REAL_FPS;
  return <AbsoluteFill>{VIEWS[shot.id](t)}<Dialogue t={t} lines={shot.lines} {...CAPTION[shot.id]} /></AbsoluteFill>;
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
