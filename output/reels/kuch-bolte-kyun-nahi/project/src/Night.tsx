import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { Canvas, blink, breathe, kf, out } from './lib';
import { Bust, Head, WARM, type Light } from './Man';
import { Seated } from './Figure';

const PHONE: Light = { ...WARM, skin: '#8f6050', skinDark: '#4c3040', skinLight: '#e0b48c', hair: '#0c0a16', hairLight: '#2d2b47', cloth: '#33405f', clothDark: '#1b2340', clothLight: '#5d6f94', shade: '#0c0d26', shadeOpacity: 0.8, from: 'below' };
export const GOLD: Light = { ...WARM, skin: '#b97747', skinDark: '#6e3b2c', skinLight: '#ffcf87', hair: '#120b12', hairLight: '#6b4128', cloth: '#3f4a63', clothDark: '#1f2740', clothLight: '#a98a63', shade: '#160b20', shadeOpacity: 0.78, from: 'below' };

const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

const City: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {Array.from({ length: 46 }, (_, i) => <circle key={i} cx={rnd(i) * 1080} cy={rnd(i + 90) * 820} r={1.5 + rnd(i + 40) * 2.2} fill="#fff" opacity={0.25 + 0.4 * rnd(i + 7) + 0.15 * Math.sin(t * 2 + i)} />)}
    {[0, 1].map((layer) => Array.from({ length: 11 }, (_, i) => {
      const k = i + layer * 30; const w = 90 + rnd(k) * 90; const h = (layer ? 170 : 300) + rnd(k + 5) * 260; const x = -60 + i * 108; const y = 1420 - h;
      return (
        <g key={k}><rect x={x} y={y} width={w} height={h + 40} fill={layer ? '#17173a' : '#262553'} />
          {Array.from({ length: 14 }, (_, j) => rnd(k * 20 + j) > 0.55 && <rect key={j} x={x + 14 + (j % 3) * 30} y={y + 24 + Math.floor(j / 3) * 44} width={14} height={20} fill={rnd(k + j) > 0.5 ? '#ffce80' : '#f59f5c'} opacity={layer ? 0.75 : 0.4} />)}
        </g>
      );
    }))}
  </g>
);

const Contact: React.FC<{ y: number; name: string; sub: string; hue: string; on: number }> = ({ y, name, sub, hue, on }) => (
  <g transform={`translate(0 ${y})`}>
    <rect x={24} width={552} height={132} rx={26} fill="#ffffff" opacity={0.03 + on * 0.13} />
    <circle cx={96} cy={66} r={40} fill={hue} /><text x={96} y={82} textAnchor="middle" fontFamily="Google Sans" fontSize={42} fill="#1a1222">{name[0]}</text>
    <text x={162} y={62} fontFamily="Google Sans" fontSize={42} fill="#fbf3e6">{name}</text><text x={162} y={102} fontFamily="Google Sans" fontSize={27} fill="#a79fb5">{sub}</text>
  </g>
);

const Thumb: React.FC = () => (
  <g strokeLinecap="round" fill="none"><path d="M 420 620 C 300 480 190 330 60 130" stroke="#3a2438" strokeWidth={150} /><path d="M 420 620 C 300 480 190 330 60 130" stroke="#8a5a4b" strokeWidth={132} /><path d="M 92 150 C 70 112 48 80 26 62" stroke="#e2b08a" strokeWidth={62} opacity={0.35} /></g>
);

export const Terrace: React.FC<{ t: number }> = ({ t }) => {
  const b = breathe(t, 4.4);
  const cut = 1.6; // wide shot, then the phone in his hand
  if (t < cut) {
    return (
      <AbsoluteFill style={{ background: 'linear-gradient(180deg,#0c0d28,#25224f 48%,#6a3f5c 74%)' }}>
        <Canvas zoom={kf(t, [0, cut], [1, 1.07], (x) => x)} cx={620} cy={1150}>
          <circle cx={215} cy={420} r={62} fill="#ffeccb" /><circle cx={240} cy={404} r={56} fill="#15163a" />
          <City t={t} />
          {/* tank and clothesline */}
          <g transform="translate(60 1010)"><path d="M 30 400 L 60 250 M 250 400 L 220 250" stroke="#0d0d25" strokeWidth={18} /><rect y={40} width={280} height={220} rx={26} fill="#0f0f2b" /><rect x={70} width={140} height={50} rx={16} fill="#0f0f2b" /><path d="M 0 100 H 280 M 0 150 H 280 M 0 200 H 280" stroke="#23234d" strokeWidth={7} /></g>
          <path d="M 300 1110 Q 760 1180 1140 1090" stroke="#0d0d25" strokeWidth={5} fill="none" />
          <path d={`M 800 1140 L 960 1128 L ${966 + b * 5} 1330 Q ${890 + b * 8} 1352 ${806 + b * 6} 1336 Z`} fill="#3e2c55" /><path d={`M 1000 1122 L 1100 1106 L ${1108 + b * 6} 1270 L ${1008 + b * 5} 1284 Z`} fill="#533154" />
          <rect x={-60} y={1400} width={1220} height={600} fill="#121231" /><rect x={-60} y={1390} width={1220} height={34} fill="#2c2a5a" />
          <g transform="translate(600 1130)">
            <path d={`M -44 100 C -96 130 -170 130 -196 220 C -216 380 -200 640 -196 900 L 196 900 C 200 640 216 380 196 220 C 170 130 96 130 44 100 Z`} fill={PHONE.clothDark} />
            <path d="M -40 100 C -90 140 -140 160 -160 240 C -150 380 -60 420 0 420 C 60 420 150 380 160 240 C 140 160 90 140 40 100 Z" fill="#5a5f86" opacity={0.5} />
            <path d="M -48 60 L -48 116 C -20 146 20 146 48 116 L 48 60 Z" fill={PHONE.skinDark} />
            <g strokeLinecap="round" fill="none"><path d="M -178 250 C -200 340 -170 420 -60 380" stroke={PHONE.cloth} strokeWidth={76} /><path d="M 178 250 C 200 340 170 420 62 384" stroke={PHONE.clothDark} strokeWidth={76} /><path d="M -64 380 L -20 352" stroke={PHONE.skin} strokeWidth={42} /><path d="M 64 384 L 24 356" stroke={PHONE.skin} strokeWidth={42} /></g>
            <rect x={-40} y={270} width={80} height={132} rx={12} fill="#0a0a18" stroke="#ffe6bd" strokeWidth={4} />
            <g transform="translate(0 -44) scale(0.5)"><Head light={PHONE} tilt={-2} face={{ nod: 1, gazeY: 1, lids: 0.7 * blink(t, [1.1]), worry: 0.9, press: 0.6 }} /></g>
            <circle cx={0} cy={250} r={300} fill="url(#tglow)" />
          </g>
          <defs><radialGradient id="tglow"><stop offset="0" stopColor="#ffe2b0" stopOpacity={0.42} /><stop offset="1" stopColor="#ffe2b0" stopOpacity={0} /></radialGradient></defs>
        </Canvas>
      </AbsoluteFill>
    );
  }
  const u = t - cut;
  const maa = kf(u, [0.15, 0.35, 1.0, 1.15], [0, 1, 1, 0]);
  const wife = kf(u, [1.05, 1.25, 1.95, 2.1], [0, 1, 1, 0]);
  const off = kf(u, [2.35, 2.5], [0, 1]);
  const thumbY = kf(u, [0, 0.3, 0.95, 1.2, 2.0, 2.4], [560, 350, 350, 500, 500, 640]);
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 60%,#2c2752,#0d0c24 75%)' }}>
      <Canvas zoom={kf(u, [0, 3.5], [1, 1.05], (x) => x)}>
        {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={rnd(i + 3) * 1080} cy={650 + rnd(i + 60) * 700} r={30 + rnd(i) * 46} fill={i % 2 ? '#f59f5c' : '#ffce80'} opacity={0.09} />)}
        <g transform={`translate(230 ${640 + b * 4}) rotate(-3 300 500)`}>
          <path d="M -60 1400 C -130 1000 -120 760 -40 600 L 640 760 L 700 1500 Z" fill="#4a3040" />
          <g strokeLinecap="round">{[0, 1, 2, 3].map((i) => <path key={i} d={`M -30 ${560 + i * 120} L 26 ${540 + i * 120}`} stroke="#7a4f48" strokeWidth={84} />)}</g>
          <rect width={600} height={1180} rx={76} fill="#07070f" stroke="#4d4a78" strokeWidth={6} /><rect x={20} y={20} width={560} height={1140} rx={60} fill="#1a1628" />
          <text x={60} y={140} fontFamily="Google Sans" fontSize={52} fill="#fbf3e6">Contacts</text>
          <Contact y={210} name="Maa" sub="Mobile" hue="#ffcf7d" on={maa} /><Contact y={360} name="Meera" sub="Mobile" hue="#ffc0ae" on={wife} />
          {[0, 1, 2, 3].map((i) => <g key={i} opacity={0.28} transform={`translate(0 ${510 + i * 150})`}><circle cx={96} cy={66} r={40} fill="#6f688c" /><rect x={162} y={42} width={[210, 170, 240, 150][i]} height={22} rx={11} fill="#8a84a6" /><rect x={162} y={82} width={130} height={14} rx={7} fill="#5c5678" /></g>)}
          <rect x={20} y={20} width={560} height={1140} rx={60} fill="#08070f" opacity={off} /><path d="M 60 1100 L 420 40 L 520 40 L 160 1140 Z" fill="#a6a2d8" opacity={off * 0.07} />
        </g>
        <g transform={`translate(640 ${660 + thumbY})`}><Thumb /></g>
      </Canvas>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg,rgba(10,9,28,.7),rgba(10,9,28,0) 36%)' }} />
    </AbsoluteFill>
  );
};

/** The real Guidance screen (screens/2026-12-09/guidance.png) with his question typed into its field. */
export const Mihira: React.FC<{ t: number; q?: string; flash?: boolean; screen?: string }> = ({ t, q = 'I’m stuck between my parents and my wife. What do I do?', flash = true, screen = 'guidance.png' }) => {
  const n = Math.round(kf(t, [0.95, 3.3], [0, q.length], (x) => x));
  const press = kf(t, [3.65, 3.77, 3.92], [0, 1, 0]);
  const zoom = kf(t, [0.2, 1.3], [0.76, 1.12]);
  const glow = flash ? kf(t, [3.95, 4.7], [0, 1]) : 0;
  const sw = 1000; const sh = (sw * 2556) / 1179; const u = sw / 923; // u: screenshot display px
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 45%,#3a2430,#0c0a18 70%)' }}>
      <div style={{ position: 'absolute', left: 540 - sw / 2, top: kf(t, [0.2, 1.3], [-124, -880]), width: sw, height: sh, transform: `scale(${zoom})`, transformOrigin: '50% 50%', borderRadius: 96, overflow: 'hidden', boxShadow: '0 0 0 12px #07070c, 0 0 0 15px #57506a, 0 0 160px rgba(255,174,70,.25)' }}>
        <Img src={staticFile(screen)} style={{ width: sw, height: sh }} />
        <div style={{ position: 'absolute', left: 60 * u, top: 1650 * u, width: 700 * u, height: 104 * u, background: '#1a1a1a', opacity: t > 0.9 ? 1 : 0 }} />
        <div style={{ position: 'absolute', left: 68 * u, top: 1646 * u, width: 690 * u, fontFamily: 'Google Sans', fontWeight: 500, fontSize: 36 * u, lineHeight: `${54 * u}px`, color: '#fff6e8', opacity: t > 0.9 ? 1 : 0 }}>
          {q.slice(0, n)}<span style={{ display: 'inline-block', width: 4, height: 38 * u, verticalAlign: 'middle', background: '#fdae40', opacity: Math.floor(t * 2.4) % 2 || (n > 0 && n < q.length) ? 1 : 0 }} />
        </div>
        <div style={{ position: 'absolute', left: 829 * u - 70, top: 1696 * u - 70, width: 140, height: 140, borderRadius: 70, background: '#fff3d6', opacity: press * 0.6, transform: `scale(${0.7 + press * 0.5})` }} />
      </div>
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 78% 62%,#ffd58a,#f3a13c 45%,#a4501f)', opacity: glow }} />
    </AbsoluteFill>
  );
};

const Army: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {[0, 1, 2].map((row) => (
      <g key={row} transform={`translate(${-row * 34} ${row * 92})`} fill={['#a5522f', '#6f2f28', '#35141d'][row]} stroke={['#a5522f', '#6f2f28', '#35141d'][row]}>
        {Array.from({ length: 8 }, (_, i) => {
          const x = -40 + i * 62 + (row % 2) * 26; const y = 1190 + Math.sin(i * 2 + row) * 9 + breathe(t + i * 0.4 + row) * 2; const s = 0.8 + row * 0.24;
          if (x > 395 - row * 6) return null;
          return (
            <g key={i} transform={`translate(${x} ${y}) scale(${s})`} strokeWidth={0}>
              <circle r={25} /><path d="M -28 -6 C -24 -40 -8 -44 0 -64 C 8 -44 24 -40 28 -6 Z" /><path d="M -48 300 L -46 54 C -36 26 36 26 46 54 L 48 300 Z" />
              <path d="M 40 300 L 46 -190" strokeWidth={6} /><path d="M 46 -244 L 58 -186 L 34 -186 Z" />
              {i % 4 === 1 && <path d={`M -36 300 L -36 -250`} strokeWidth={7} />}
              {i % 4 === 1 && <path d={`M -36 -250 C 0 ${-262 + breathe(t + i, 1.6) * 8} 30 ${-236 - breathe(t + i, 1.6) * 8} 76 -222 L -36 -184 Z`} />}
            </g>
          );
        })}
      </g>
    ))}
  </g>
);

export const Arjuna: React.FC<{ t: number }> = ({ t }) => {
  const dark = '#210a16';
  const c = { cloth: dark, clothDark: '#3a1520', pants: dark, pantsDark: '#170610', skin: dark, skinDark: '#3a1520' };
  const spread = kf(t, [2.6, 3.6], [0, 1]);
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,#6d2323,#d56a2c 38%,#ffc766 62%,#c4632e 74%,#4a1b20)' }}>
      <Canvas zoom={kf(t, [0, 5.4], [1.16, 1], out)} cx={540} cy={1080}>
        <defs><radialGradient id="asun"><stop offset="0" stopColor="#fff6cf" /><stop offset="0.36" stopColor="#ffe39a" /><stop offset="0.4" stopColor="#ffcf73" stopOpacity={0.6} /><stop offset="1" stopColor="#ffb14a" stopOpacity={0} /></radialGradient></defs>
        <circle cx={540} cy={960} r={760} fill="url(#asun)" />
        {Array.from({ length: 24 }, (_, i) => <path key={i} d="M 0 -330 L 9 -720 L -9 -720 Z" transform={`translate(540 960) rotate(${i * 15 + t * 1.2})`} fill="#fff0bd" opacity={0.18} />)}
        <path d="M -100 1330 C 200 1290 860 1290 1180 1330 L 1180 2100 L -100 2100 Z" fill="#5c2222" />
        <g transform={`translate(${-spread * 10} 0)`}><Army t={t} /></g>
        <g transform={`translate(${1080 + spread * 10} 0) scale(-1 1)`}><Army t={t + 1.7} /></g>
        {/* chariot */}
        <g fill={dark} stroke={dark} strokeLinecap="round" strokeLinejoin="round">
          <path d="M 330 1560 L 330 960 M 750 1560 L 750 960" strokeWidth={20} /><path d="M 280 970 C 330 830 440 790 540 740 C 640 790 750 830 800 970 C 700 936 380 936 280 970 Z" strokeWidth={4} /><path d="M 540 750 V 596" strokeWidth={11} />
          <path d={`M 544 600 C 600 ${584 + breathe(t, 1.5) * 9} 650 ${626 - breathe(t, 1.5) * 9} 716 ${606 + breathe(t, 1.5) * 6} L 544 676 Z`} strokeWidth={2} />
          <path d="M 296 978 C 380 944 700 944 784 978" stroke="#ffcf73" strokeWidth={6} fill="none" opacity={0.7} />
          <path d="M 250 1560 L 830 1560 L 790 1740 L 290 1740 Z" />
          {[232, 848].map((x) => <g key={x} fill="none"><ellipse cx={x} cy={1650} rx={62} ry={170} strokeWidth={26} /><path d={`M ${x} 1480 V 1820 M ${x - 58} 1650 H ${x + 58} M ${x - 42} 1530 L ${x + 42} 1770 M ${x + 42} 1530 L ${x - 42} 1770`} strokeWidth={9} /></g>)}
          <path d="M 262 1562 H 818" stroke="#e08a3a" strokeWidth={7} />
        </g>
        {/* Arjuna, in the same pose as the man on the bed */}
        <g transform="translate(540 1150) scale(0.66)">
          <Seated c={c} breath={breathe(t, 4)}>
            <g fill={dark} stroke="none">
              <path d="M -46 -110 L -46 0 L 46 0 L 46 -110 Z" />
              <g transform="translate(0 -112) rotate(7)"><path d="M -72 -66 C -76 20 -40 84 0 88 C 40 84 76 20 72 -66 Z" /><path d="M -92 -52 C -80 -84 80 -84 92 -52 L 70 -108 C 56 -150 30 -170 0 -216 C -30 -170 -56 -150 -70 -108 Z" /><path d="M -88 -56 C -40 -76 40 -76 88 -56" stroke="#ffcf73" strokeWidth={7} fill="none" opacity={0.85} /><circle cy={-104} r={9} fill="#ffcf73" opacity={0.85} /></g>
            </g>
            <path d="M -200 86 C -180 30 -110 14 -60 -10" stroke="#ffcf73" strokeWidth={7} opacity={0.75} /><path d="M 200 86 C 180 30 110 14 60 -10" stroke="#ffcf73" strokeWidth={7} opacity={0.75} />
          </Seated>
        </g>
        {/* Gandiva slips from his side */}
        <g transform={`translate(720 1570) rotate(${kf(t, [0.6, 1.7], [-6, 34], (x) => x * x)} 0 120)`} fill="none" strokeLinecap="round"><path d="M 0 150 C 74 96 52 20 26 -20 C 52 -70 78 -150 0 -200" stroke={dark} strokeWidth={17} /><path d="M 0 150 L 0 -200" stroke="#ffdf9d" strokeWidth={3} /><path d="M 0 150 C 74 96 52 20 26 -20 C 52 -70 78 -150 0 -200" stroke="#ffcf73" strokeWidth={3} opacity={0.8} /></g>
        {Array.from({ length: 26 }, (_, i) => { const p = (rnd(i) + t * (0.03 + rnd(i + 9) * 0.05)) % 1; return <circle key={i} cx={(rnd(i + 31) * 1080 + t * 24) % 1080} cy={1900 - p * 1300} r={2 + rnd(i + 5) * 4} fill="#ffe3a4" opacity={0.6 * Math.sin(p * Math.PI)} />; })}
      </Canvas>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg,rgba(60,14,20,.85) 6%,rgba(60,14,20,0) 36%,rgba(30,8,14,0) 78%,rgba(30,8,14,.7))' }} />
      <AbsoluteFill style={{ background: '#f6ab47', opacity: kf(t, [0, 0.6], [1, 0]) }} />
    </AbsoluteFill>
  );
};

/** His face as he reads. The verse is from the Gita, not shown as the app's answer. */
export const Reading: React.FC<{ t: number }> = ({ t }) => {
  const read = t < 2 ? Math.sin(t * 4.6) * 0.35 : kf(t, [2, 2.4], [0.1, 0], out);
  const sigh = kf(t, [2.0, 2.8, 4.0], [0, 1, 0.2]);
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 78%,#7b4522,#2a1a38 48%,#0f0d26 80%)' }}>
      <Canvas zoom={kf(t, [0, 4.2], [1.02, 1.12], (x) => x)} cy={1100}>
        <City t={t} />
        <rect width={1200} height={2100} x={-60} y={-60} fill="#130f2a" opacity={0.62} />
        <g transform={`translate(540 ${1130 - sigh * 12}) scale(0.95)`}><Bust light={GOLD} lift={sigh * 16} /><Head light={GOLD} tilt={kf(t, [2, 3], [-2, 1])}
          face={{ nod: kf(t, [2, 3], [0.7, 0.25]), gazeX: read, gazeY: kf(t, [2.2, 3], [0.95, 0.2]), lids: kf(t, [0, 2, 2.6, 3.2], [0.75, 0.75, 0.5, 0.98]) * blink(t, [1.1, 2.4]), worry: kf(t, [0.4, 2.8], [0.95, 0.2]), mouth: kf(t, [2.1, 2.5, 3.2], [0, 0.35, 0]) }} /></g>
        <defs><radialGradient id="rglow"><stop offset="0" stopColor="#ffc56a" stopOpacity={0.55} /><stop offset="1" stopColor="#ffc56a" stopOpacity={0} /></radialGradient></defs>
        <ellipse cx={540} cy={1860} rx={760} ry={560} fill="url(#rglow)" opacity={0.85 + breathe(t, 2.4) * 0.08} />
      </Canvas>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg,rgba(12,9,28,.8) 8%,rgba(12,9,28,0) 40%)' }} />
      <div style={{ position: 'absolute', top: 262, left: 90, right: 90, textAlign: 'center', opacity: kf(t, [0.25, 0.8], [0, 1]) }}>
        <div style={{ fontFamily: 'Fraunces', fontWeight: 500, fontSize: 60, lineHeight: 1.2, letterSpacing: -1, color: '#fff1d6', textWrap: 'balance' }}>“With a mind in confusion about duty, I supplicate Thee.”</div>
        <div style={{ fontFamily: 'Google Sans', fontWeight: 500, fontSize: 32, marginTop: 22, color: '#ffc56a' }}>Arjuna to Krishna, Bhagavad Gita 2.7</div>
      </div>
    </AbsoluteFill>
  );
};

export const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const a = kf(t, [0.25, 0.9], [0, 1]);
  const b = kf(t, [0.7, 1.3], [0, 1]);
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 38%,#33201a,#0e0e0e 58%)', alignItems: 'center' }}>
      <Img src={staticFile('logo.svg')} style={{ position: 'absolute', top: 470, width: 330, opacity: a, transform: `scale(${0.92 + a * 0.08}) rotate(${(1 - a) * -14}deg)` }} />
      <div style={{ position: 'absolute', top: 800, fontFamily: 'Charmonman', fontWeight: 700, fontSize: 118, color: '#f7d48a', opacity: a }}>Mihira</div>
      <div style={{ position: 'absolute', top: 1060, fontFamily: 'Fraunces', fontWeight: 500, fontSize: 80, letterSpacing: -1.5, color: '#fff6e8', opacity: b }}>Bring a life question.</div>
      <div style={{ position: 'absolute', top: 1184, fontFamily: 'Google Sans', fontWeight: 500, fontSize: 38, color: '#d9cbb8', opacity: b }}>Guidance, grounded in scripture</div>
      <div style={{ position: 'absolute', top: 1290, fontFamily: 'Google Sans', fontWeight: 500, fontSize: 38, color: '#fdae40', opacity: b }}>Link in bio</div>
    </AbsoluteFill>
  );
};
