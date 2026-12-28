import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/fonts';
import { FPS } from './lib';
import mouth from './mouth.json';
import { SHOTS, startOf } from './timing';
import { Dialogue } from './Captions';
import { DinnerMorning, DinnerNight } from './Dinner';
import { Bedroom, Kitchen } from './Rooms';
import { Arjuna, EndCard, Mihira, Reading, Terrace } from './Night';

loadFont({ family: 'Fraunces', url: staticFile('Fraunces.ttf'), weight: '500' });
loadFont({ family: 'Google Sans', url: staticFile('GoogleSans.ttf'), weight: '500' });
loadFont({ family: 'Charmonman', url: staticFile('Charmonman.ttf'), weight: '700' });

const Shot: React.FC<{ id: string; view: (t: number) => React.ReactNode; stack?: boolean; align?: 'side' | 'center' | 'left'; top?: number }> = ({ id, view, ...cap }) => {
  const shot = SHOTS.find((s) => s.id === id)!;
  const from = Math.round(startOf(id) * FPS);
  return <Sequence from={from} durationInFrames={Math.round((startOf(id) + shot.dur) * FPS) - from} name={id}><Inner view={view} lines={shot.lines} {...cap} /></Sequence>;
};
const Inner: React.FC<any> = ({ view, lines, ...cap }) => { const t = useCurrentFrame() / FPS; return <AbsoluteFill>{view(t)}<Dialogue t={t} lines={lines} {...cap} /></AbsoluteFill>; };

/** Mouth opening from the loudness of his recorded line, lightly smoothed. */
const talkAt = (t: number) => {
  const m = mouth as Record<string, number>; const f = Math.round(t * FPS);
  return ((m[f - 1] ?? 0) + 2 * (m[f] ?? 0) + (m[f + 1] ?? 0)) / 4;
};

export const Reel: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: '#0e0e0e' }}>
      <Shot id="dinner" stack view={(t) => <DinnerNight t={t} />} />
      <Shot id="bedroom" align="left" view={(t) => <Bedroom t={t} />} />
      <Shot id="kitchen" view={(t) => <Kitchen t={t} />} />
      <Shot id="terrace" align="center" view={(t) => <Terrace t={t} />} />
      <Shot id="mihira" view={(t) => <Mihira t={t} />} />
      <Shot id="arjuna" align="center" view={(t) => <Arjuna t={t} />} />
      <Shot id="reading" view={(t) => <Reading t={t} />} />
      <Shot id="morning" align="center" view={(t) => <DinnerMorning t={t} talk={talkAt(t)} />} />
      <Shot id="end" view={(t) => <EndCard t={t} />} />
      <Img src={staticFile('grain.png')} style={{ position: 'absolute', left: -((f * 37) % 90) - 20, top: -((f * 53) % 110) - 20, width: 1240, height: 2100, mixBlendMode: 'overlay', opacity: 0.16 }} />
      <Audio src={staticFile('mix.wav')} />
    </AbsoluteFill>
  );
};

/** Cover image for the grid. The title stays inside the centre 3:4 crop. */
export const Cover: React.FC = () => (
  <AbsoluteFill>
    <DinnerNight t={2.6} />
    <div style={{ position: 'absolute', top: 270, left: 70, right: 70, textAlign: 'center', fontFamily: 'Fraunces', fontWeight: 500, fontSize: 122, lineHeight: 1.02, letterSpacing: -4, color: '#fff3df', textShadow: '0 4px 40px rgba(20,4,10,.8)' }}>Tum kuch bolte kyun nahi?</div>
  </AbsoluteFill>
);
