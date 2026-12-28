import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, staticFile } from 'remotion';
import { kf, out } from './lib';

/** His phone: Favourites, home screen and the Mihira app, seen under keyed close-ups of his hands. */
const PW = 606; const PH = 1314; // screen design size, shown at 0.927 in the close-up
const FONT = { fontFamily: 'Google Sans', fontWeight: 500 } as const;

const Status: React.FC = () => (
  <>
    <div style={{ position: 'absolute', top: 24, left: 62, fontSize: 25, color: '#fff' }}>5:44</div>
    <div style={{ position: 'absolute', top: 18, left: PW / 2 - 82, width: 164, height: 42, borderRadius: 21, background: '#000' }} />
    <svg style={{ position: 'absolute', top: 28, right: 46 }} width={88} height={24} fill="#fff">
      {[0, 1, 2, 3].map((i) => <rect key={i} x={i * 7} y={14 - i * 4} width={5} height={8 + i * 4} rx={1.5} />)}
      <rect x={42} y={3} width={38} height={18} rx={5.5} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={2} /><rect x={45} y={6} width={25} height={12} rx={3} />
    </svg>
  </>
);

const PEOPLE = [{ name: 'Maa', photo: 'maa' }, { name: 'Aman' }, { name: 'Karan' }, { name: 'Meera', photo: 'meera' }, { name: 'Office' }, { name: 'Dr. Sethi' }] as const;
const ROW = 124; const FIRST = 262; // row height; first row sits under his finger in callMaa, the fourth in callMeera

const Favourites: React.FC<{ on?: string; level?: number }> = ({ on, level = 0 }) => (
  <AbsoluteFill style={{ background: '#000', color: '#fff', ...FONT }}>
    <Status />
    <div style={{ position: 'absolute', top: 92, left: 34, fontSize: 30, color: '#0a84ff' }}>Edit</div>
    <div style={{ position: 'absolute', top: 142, left: 34, fontSize: 60, fontWeight: 700, letterSpacing: -1 }}>Favourites</div>
    {PEOPLE.map((p, i) => (
      <div key={p.name} style={{ position: 'absolute', top: FIRST + i * ROW, left: 0, width: PW, height: ROW, background: p.name === on ? `rgba(255,255,255,${0.2 * level})` : undefined }}>
        {'photo' in p ? <Img src={staticFile(`clips/${p.photo}.jpg`)} style={{ position: 'absolute', left: 34, top: 18, width: 88, height: 88, borderRadius: 44 }} />
          : <div style={{ position: 'absolute', left: 34, top: 18, width: 88, height: 88, borderRadius: 44, background: 'linear-gradient(#a5abb9,#858a94)', display: 'grid', placeItems: 'center', fontSize: 42 }}>{p.name[0]}</div>}
        <div style={{ position: 'absolute', left: 146, top: 22, fontSize: 38 }}>{p.name}</div>
        <div style={{ position: 'absolute', left: 146, top: 70, fontSize: 25, color: '#8e8e93' }}>mobile</div>
        <div style={{ position: 'absolute', right: 34, top: 44, width: 32, height: 32, borderRadius: 18, border: '3px solid #0a84ff', color: '#0a84ff', fontSize: 24, display: 'grid', placeItems: 'center' }}>i</div>
        <div style={{ position: 'absolute', left: 146, right: 0, bottom: 0, height: 1.5, background: '#2c2c2e' }} />
      </div>
    ))}
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 138, background: '#161618', borderTop: '1.5px solid #2c2c2e', display: 'flex', justifyContent: 'space-around', padding: '16px 14px', boxSizing: 'border-box' }}>
      {([['Favourites', 'M20 4l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z'], ['Recents', 'M20 3a17 17 0 1 0 .1 0zM18 10h4v9l7 4-2 3-9-5z'], ['Contacts', 'M20 4a8 8 0 1 1-.1 0zM4 36c0-10 7-14 16-14s16 4 16 14z'], ['Keypad', 'M6 6h7v7H6zM17 6h7v7h-7zM28 6h7v7h-7zM6 17h7v7H6zM17 17h7v7h-7zM28 17h7v7h-7zM17 28h7v7h-7z']] as const).map(([n, d], i) => (
        <div key={n} style={{ textAlign: 'center', fontSize: 19, color: i ? '#8e8e93' : '#0a84ff' }}><svg width={40} height={40} fill="currentColor" fillRule="evenodd"><path d={d} /></svg><div>{n}</div></div>
      ))}
    </div>
  </AbsoluteFill>
);

const COLS = [0.137, 0.385, 0.633, 0.872]; const ICON = 106;
const APPS: [string, string, string][] = [ // name, tile, glyph on a 100 grid
  ['Photos', '#f4f4f6', ''], ['Camera', 'linear-gradient(#d9d9de,#a9a9b1)', 'M18 36h16l6-9h20l6 9h16v40H18zM50 44a12 12 0 1 0 .1 0z'], ['Maps', 'linear-gradient(135deg,#7fd48b,#4aa3f0)', 'M50 18a21 21 0 0 1 21 21c0 16-21 42-21 42S29 55 29 39a21 21 0 0 1 21-21zM50 31a8 8 0 1 0 .1 0z'], ['Weather', 'linear-gradient(#2f7de0,#7cc0f5)', 'M34 68a14 14 0 0 1 2-28 19 19 0 0 1 36 4 12 12 0 0 1-2 24z'],
  ['Notes', 'linear-gradient(#ffd54a 26%,#fbfbf7 26%)', ''], ['Clock', '#101012', 'M50 16a34 34 0 1 0 .1 0zM47 28h6v20l14 9-3 5-17-11z'], ['Music', 'linear-gradient(#fb6076,#f6304d)', 'M40 26l34-7v42a10 9 0 1 1-6-9V34l-22 5v31a10 9 0 1 1-6-9z'], ['Wallet', '#1c1c1f', 'M20 30h60v10H20zM20 44h60v28H20z'],
  ['Calendar', '#fbfbfd', ''], ['Files', '#f4f4f6', ''], ['Settings', 'linear-gradient(#a3a3aa,#6b6b72)', 'M50 20a30 30 0 1 0 .1 0zM50 36a14 14 0 1 1-.1 0z'], ['Mihira', '#1b1e23', ''],
];
const Tile: React.FC<{ x: number; y: number; name?: string; bg: string; d?: string; dim?: number }> = ({ x, y, name, bg, d, dim = 0 }) => (
  <div style={{ position: 'absolute', left: x * PW - ICON / 2, top: y - ICON / 2, width: ICON }}>
    <div style={{ width: ICON, height: ICON, borderRadius: 25, background: bg, overflow: 'hidden', filter: `brightness(${1 - dim * 0.35})`, transform: `scale(${1 - dim * 0.05})` }}>
      {name === 'Mihira' && <Img src={staticFile('clips/mihira-icon.png')} style={{ width: '116%', margin: '-8%' }} />}
      {name === 'Photos' && <svg viewBox="0 0 100 100">{['#f5b431', '#e9812e', '#e0525c', '#a55bb5', '#5b7fd1', '#4fb6c9', '#6cc06a', '#c3cf3b'].map((c, i) => <ellipse key={c} cx={50} cy={31} rx={11} ry={18} fill={c} opacity={0.85} transform={`rotate(${i * 45} 50 50)`} />)}</svg>}
      {name === 'Calendar' && <div style={{ textAlign: 'center', color: '#1c1c1e', fontSize: 58, lineHeight: 1 }}><div style={{ fontSize: 19, color: '#ff3b30', paddingTop: 14 }}>MON</div>28</div>}
      {name === 'Files' && <svg viewBox="0 0 100 100"><path d="M16 28h25l7 8h36v38H16z" fill="#3d94f2" /></svg>}
      {name === 'Notes' && <svg viewBox="0 0 100 100"><path d="M16 46h68M16 62h68M16 78h68" stroke="#c9c9c4" strokeWidth={2.5} /></svg>}
      {d && <svg viewBox="0 0 100 100" fill="#fff" fillRule="evenodd"><path d={d} /></svg>}
    </div>
    {name && <div style={{ textAlign: 'center', fontSize: 21, marginTop: 7, color: '#fff', whiteSpace: 'nowrap', marginLeft: -20, marginRight: -20 }}>{name}</div>}
  </div>
);
const MIHIRA = { x: COLS[3] * PW, y: 772 };
const Home: React.FC<{ press: number }> = ({ press }) => (
  <AbsoluteFill style={{ background: 'radial-gradient(circle at 30% 12%,#5a4a86,#243463 45%,#0d1530)', ...FONT }}>
    <Status />
    <div style={{ position: 'absolute', left: 30, top: 104, width: 262, height: 252, borderRadius: 42, background: 'linear-gradient(#2a5fae,#6ba3dd)', color: '#fff', padding: 28, boxSizing: 'border-box' }}><div style={{ fontSize: 27 }}>Mumbai</div><div style={{ fontSize: 72, fontWeight: 400, lineHeight: 1.1 }}>27°</div><div style={{ fontSize: 23, marginTop: 40 }}>Clear</div></div>
    <div style={{ position: 'absolute', left: 316, top: 104, width: 262, height: 252, borderRadius: 42, background: '#1c1c1e', color: '#fff', padding: 28, boxSizing: 'border-box' }}><div style={{ fontSize: 23, color: '#ff453a' }}>MONDAY</div><div style={{ fontSize: 72, fontWeight: 400, lineHeight: 1.1 }}>28</div><div style={{ fontSize: 23, marginTop: 44, color: '#8e8e93' }}>No events today</div></div>
    {APPS.map(([name, bg, d], i) => <Tile key={name} name={name} bg={bg} d={d} x={COLS[i % 4]} y={MIHIRA.y + (Math.floor(i / 4) - 2) * 168} dim={name === 'Mihira' ? press : 0} />)}
    <div style={{ position: 'absolute', left: 18, right: 18, bottom: 20, height: 146, borderRadius: 48, background: 'rgba(255,255,255,.2)' }} />
    {([['linear-gradient(#63e07a,#2dbf4e)', 'M30 22l12-3 8 18-9 7c4 8 9 13 17 17l7-9 18 8-3 12c-26 12-62-24-50-50z'], ['linear-gradient(#63e07a,#2dbf4e)', 'M50 22c19 0 33 11 33 26S69 74 50 74c-4 0-8 0-11-1l-15 7 4-14c-7-5-11-11-11-18 0-15 14-26 33-26z'], ['linear-gradient(#4ea5f8,#1c6fe8)', 'M50 18a32 32 0 1 0 .1 0zM68 32L56 56 32 68l12-24z'], ['linear-gradient(#5cb8fa,#2a7df0)', 'M16 30h68L50 56zM16 36l34 27 34-27v36H16z']] as const).map(([bg, d], i) => <Tile key={i} bg={bg} d={d} x={COLS[i]} y={PH - 93} />)}
  </AbsoluteFill>
);

const Hands: React.FC<{ t: number; clip: string; children: React.ReactNode }> = ({ t, clip, children }) => (
  <AbsoluteFill style={{ transform: `scale(${kf(t, [0, 3], [1, 1.03], (x) => x)})`, transformOrigin: '50% 60%', background: '#05070c' }}>
    <div style={{ position: 'absolute', left: 258, top: 570, width: PW, height: PH, borderRadius: 60, transform: 'scale(.927)', transformOrigin: '0 0', overflow: 'hidden', background: '#000' }}>{children}</div>
    <OffthreadVideo muted transparent src={staticFile(`clips/${clip}.webm`)} style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920 }} />
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,rgba(6,7,14,.6) 6%,rgba(6,7,14,0) 32%)' }} />
  </AbsoluteFill>
);

/** His finger hangs over one name, and never presses call. */
export const CallShot: React.FC<{ t: number; who: 'Maa' | 'Meera' }> = ({ t, who }) => (
  <Hands t={t} clip={`call${who}`}><Favourites on={who} level={kf(t, who === 'Maa' ? [0.1, 0.3] : [0.35, 0.55], [0, 1])} /></Hands>
);

const SWIPE = [0.3, 0.85]; const TAP = 2.4;
export const OpenShot: React.FC<{ t: number }> = ({ t }) => {
  const up = kf(t, SWIPE, [0, 1], out); const gone = kf(t, [0.8, 1.02], [0, 1]);
  const press = kf(t, [TAP - 0.12, TAP, TAP + 0.12], [0, 1, 0]); const open = kf(t, [TAP + 0.08, TAP + 0.42], [0, 1], out);
  const mix = (a: number, b: number) => a + (b - a) * open;
  return (
    <Hands t={t} clip="openMihira">
      <Home press={press} />
      {gone < 1 && <AbsoluteFill style={{ borderRadius: 60, overflow: 'hidden', opacity: 1 - gone, transform: `translateY(${-up * 150}px) scale(${1 - up * 0.42 - gone * 0.3})` }}><Favourites /></AbsoluteFill>}
      {open > 0 && (
        <div style={{ position: 'absolute', left: mix(MIHIRA.x - ICON / 2, 0), top: mix(MIHIRA.y - ICON / 2, 0), width: mix(ICON, PW), height: mix(ICON, PH), borderRadius: mix(25, 60), overflow: 'hidden', background: '#0e0e0e' }}>
          <Img src={staticFile('guidance-real.png')} style={{ width: '100%', opacity: kf(open, [0.1, 0.6], [0, 1]) }} />
        </div>
      )}
    </Hands>
  );
};

/** Smoothed recording of the real answer (smooth_app.py). Marks are [x, y, width, height] in recording pixels. */
export const AppScreen: React.FC<{ t: number; name: string; dur: number; marks: { from: number; to: number; boxes: number[][] }[] }> = ({ t, name, dur, marks }) => {
  const k = 1000 / 1180;
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 45%,#3a2430,#0c0a18 70%)' }}>
      <div style={{ position: 'absolute', left: 40, top: 110, width: 1000, height: 2556 * k, transform: `scale(${kf(t, [0, dur], [1, 1.05], (x) => x)})`, transformOrigin: '50% 34%', borderRadius: 96, overflow: 'hidden', boxShadow: '0 0 0 12px #07070c, 0 0 0 15px #57506a, 0 0 160px rgba(255,174,70,.25)' }}>
        <OffthreadVideo muted src={staticFile(`clips/${name}.mp4`)} style={{ width: 1000, height: 2556 * k }} />
        {marks.map((m) => m.boxes.map(([x, y, w, h], i) => (
          <div key={`${m.from}${i}`} style={{ position: 'absolute', left: x * k, top: y * k, height: h * k, width: w * k * kf(t, [m.from + i * 0.4, m.from + i * 0.4 + 0.45], [0, 1]), borderRadius: 10, background: '#fdae40', opacity: 0.34 * kf(t, [m.to - 0.15, m.to + 0.05], [1, 0]), mixBlendMode: 'screen' }} />
        )))}
      </div>
    </AbsoluteFill>
  );
};
