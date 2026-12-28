import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Canvas, blink, breathe, kf } from './lib';
import { Bust, Head, WARM, type Face, type Light } from './Man';

const MORNING: Light = { ...WARM, skin: '#cf9163', skinDark: '#9a6040', skinLight: '#f6cb98', cloth: '#6f97a0', clothDark: '#4a7079', clothLight: '#a5c5c6', shade: '#6b4a5c', shadeOpacity: 0.3, from: 'left', rim: '#ffe7bd' };

const HandWithRoti: React.FC<{ l: Light }> = ({ l }) => (
  <g strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d="M 330 560 C 280 420 190 280 100 170" stroke={l.clothDark} strokeWidth={170} />
    <path d="M 306 560 C 256 420 170 290 84 180" stroke={l.cloth} strokeWidth={128} />
    <path d="M 142 246 C 104 194 70 140 40 104" stroke={l.skinDark} strokeWidth={96} />
    <path d="M 130 240 C 96 190 62 140 32 100" stroke={l.skin} strokeWidth={82} />
    {/* roti */}
    <path d="M -128 -44 C -100 -92 -30 -104 26 -70 C 44 -30 30 20 -10 34 C -60 40 -110 10 -128 -44 Z" fill="#e2b678" />
    <path d="M -128 -44 C -80 -52 -20 -40 26 -70 C 44 -30 30 20 -10 34 C -60 40 -110 10 -128 -44 Z" fill="#c9935a" />
    <g fill="#8d5730" opacity={0.7}><ellipse cx={-70} cy={-20} rx={12} ry={7} /><ellipse cx={-34} cy={6} rx={9} ry={6} /><ellipse cx={-50} cy={-66} rx={13} ry={7} /></g>
    {/* fingers */}
    <g stroke={l.skinDark} strokeWidth={46}><path d="M 60 40 C 34 0 0 -26 -34 -22" /><path d="M 74 74 C 40 40 10 16 -24 16" /><path d="M 70 112 C 40 84 16 58 -12 50" /></g>
    <g stroke={l.skin} strokeWidth={37}><path d="M 60 40 C 34 0 0 -26 -34 -22" /><path d="M 74 74 C 40 40 10 16 -24 16" /><path d="M 70 112 C 40 84 16 58 -12 50" /></g>
    <path d="M 40 26 C 22 6 8 -4 -4 -8" stroke="#f0c25c" strokeWidth={9} transform="translate(8 26) rotate(58 20 10)" opacity={0} />
    <path d="M 14 96 C -20 90 -50 60 -58 34" stroke={l.skinDark} strokeWidth={46} /><path d="M 14 96 C -20 90 -50 60 -58 34" stroke={l.skin} strokeWidth={37} />
    <path d="M 8 0 L 28 -22" stroke="#f3c75f" strokeWidth={10} transform="translate(10 44) rotate(12)" />
  </g>
);

const Thali: React.FC<{ x: number; y: number; s?: number; roti?: boolean; day?: boolean }> = ({ x, y, s = 1, roti, day }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={8} cy={24} rx={250} ry={74} fill="#1c0c10" opacity={0.4} />
    <ellipse rx={246} ry={72} fill={day ? '#c6ccce' : '#b3a79d'} /><ellipse rx={246} ry={72} cy={-7} fill={day ? '#eef1ef' : '#dccfbd'} /><ellipse rx={212} ry={57} cy={-5} fill={day ? '#c0c8ca' : '#a2968d'} />
    <ellipse cx={-96} cy={-24} rx={62} ry={23} fill="#e9ddca" /><ellipse cx={-96} cy={-26} rx={50} ry={16} fill="#d8912f" />
    <ellipse cx={24} cy={-38} rx={56} ry={19} fill="#e9ddca" /><ellipse cx={24} cy={-40} rx={45} ry={13} fill="#5f7a35" />
    <path d="M -40 14 C -20 -14 60 -16 86 8 C 90 26 40 38 10 36 C -20 36 -44 28 -40 14 Z" fill="#fbf4e4" />
    {roti && <g><path d="M 70 -6 C 100 -34 176 -28 188 0 C 186 26 100 34 78 18 Z" fill="#d6a263" /><ellipse cx={130} cy={0} rx={12} ry={5} fill="#8d5730" opacity={0.6} /></g>}
  </g>
);

const Glass: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M -44 -120 L 44 -120 L 34 24 C 20 32 -20 32 -34 24 Z" fill="#a89c94" /><path d="M -44 -120 L -14 -120 L -12 28 C -20 28 -30 26 -34 24 Z" fill="#ded3c4" />
    <ellipse cy={-120} rx={44} ry={12} fill="#7c716c" /><path d="M 24 -110 L 18 16" stroke="#efe6d8" strokeWidth={5} opacity={0.7} />
  </g>
);

const Dinner: React.FC<{ t: number; face: Face; light: Light; day?: boolean; handY: number; handX?: number; handRot?: number; zoom: number; lean?: number; rotiDown?: boolean }> = ({ t, face, light, day, handY, handX = 0, handRot = 0, zoom, lean = 0, rotiDown }) => {
  const b = breathe(t);
  return (
    <AbsoluteFill style={{ background: day ? 'linear-gradient(180deg,#f0c78e,#e3ab78 60%,#b97a59)' : 'linear-gradient(180deg,#3b1722,#6b2f26 48%,#7a3a28)' }}>
      <Canvas zoom={zoom} cy={1000}>
        <defs>
          <radialGradient id="dlamp"><stop offset="0" stopColor="#ffca72" stopOpacity={0.85} /><stop offset="0.35" stopColor="#f0913e" stopOpacity={0.4} /><stop offset="1" stopColor="#c45a2a" stopOpacity={0} /></radialGradient>
          <linearGradient id="dbeam" x1="0" y1="0" x2="1" y2="0.7"><stop offset="0" stopColor="#fff1cd" stopOpacity={0.85} /><stop offset="1" stopColor="#ffdfa0" stopOpacity={0} /></linearGradient>
          <linearGradient id="dtable" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={day ? '#b0704a' : '#7e4028'} /><stop offset="1" stopColor={day ? '#7c4a37' : '#35161a'} /></linearGradient>
          <filter id="dsoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={9} /></filter>
        </defs>
        {/* wall: tiles line, frames, calendar, window */}
        <g opacity={day ? 0.6 : 0.8}>
          <rect x={-60} y={1160} width={1200} height={8} fill={day ? '#a8694c' : '#2f1119'} />
          <g transform="translate(120 700)"><rect width={180} height={230} rx={6} fill={day ? '#8a4a35' : '#2a0f18'} /><rect x={14} y={14} width={152} height={202} fill={day ? '#f3dcb5' : '#8a4b34'} /><path d="M 90 60 C 124 60 128 104 90 112 C 52 104 56 60 90 60 Z M 40 190 C 46 130 134 130 140 190 Z" fill={day ? '#c58b5d' : '#5c2a25'} /></g>
          {day ? (
            <g transform="translate(770 620)"><rect width={260} height={360} fill="#fff3d3" /><path d="M 130 0 V 360 M 0 180 H 260" stroke="#a8694c" strokeWidth={14} /><rect width={260} height={360} fill="none" stroke="#a8694c" strokeWidth={20} /></g>
          ) : (
            <g transform="translate(800 700)"><rect width={180} height={250} fill="#d9a066" /><rect width={180} height={66} fill="#a43f2c" />{[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4].map((c) => <rect key={`${r}${c}`} x={16 + c * 31} y={86 + r * 38} width={20} height={20} fill="#7a3a28" opacity={0.65} />))}</g>
          )}
        </g>
        {day ? <path d="M 1100 560 L 1100 1180 L -100 1900 L -100 1100 Z" fill="url(#dbeam)" opacity={0.45} transform="scale(-1 1) translate(-1080 0)" /> : <circle cx={540} cy={640} r={760} fill="url(#dlamp)" />}
        <g transform={`translate(${540 + lean} ${1000 - b * 2}) scale(0.84)`}>
          <Bust light={light} lift={b * 3} />
          <Head face={face} light={light} />
        </g>
        <path d="M -80 1560 L 1160 1560 L 1160 2100 L -80 2100 Z" fill="url(#dtable)" /><rect x={-80} y={1552} width={1240} height={14} fill={day ? '#e2a676' : '#c97a43'} opacity={0.75} />
        <Thali x={520} y={1690} s={1.15} roti={rotiDown} day={day} /><Glass x={836} y={1650} />
        <g transform={`translate(${640 + handX} ${handY + b * 3}) rotate(${handRot})`}><HandWithRoti l={light} /></g>
        {/* the two women, out of focus in the foreground */}
        <g filter="url(#dsoft)">
          <g transform={`translate(${34 + breathe(t + 1) * 4} 0)`}>
            <path d="M -160 1960 L -160 1010 C -80 960 -20 960 20 1000 C 60 1050 60 1110 40 1150 C 130 1190 200 1290 216 1440 C 236 1620 240 1800 250 1960 Z" fill={day ? '#7c3a34' : '#1d0a12'} />
            <circle cx={-30} cy={1010} r={104} fill={day ? '#4a2a2c' : '#14070d'} /><circle cx={-120} cy={1090} r={62} fill={day ? '#5a3433' : '#1a0910'} />
            <path d="M 40 1156 C 130 1200 200 1290 216 1440 C 230 1580 236 1760 246 1960" stroke={day ? '#e9b45c' : '#d8872f'} strokeWidth={16} fill="none" opacity={0.85} />
          </g>
          <g transform={`translate(${-46 + breathe(t + 2.2) * 4} 0)`}>
            <path d="M 1260 1960 L 1260 1040 C 1150 1000 1090 1010 1060 1060 C 1040 1110 1044 1160 1060 1190 C 960 1230 900 1320 890 1460 C 876 1640 872 1800 866 1960 Z" fill={day ? '#b0584e' : '#2a0d18'} />
            <path d="M 1200 940 C 1110 930 1040 980 1036 1070 C 1034 1130 1050 1180 1080 1200 C 1066 1300 1070 1420 1100 1500 L 1200 1500 Z" fill={day ? '#3c2226' : '#150710'} />
            <path d="M 1058 1196 C 960 1236 902 1322 892 1460 C 880 1620 876 1780 870 1960" stroke={day ? '#ffd9b0' : '#d9634a'} strokeWidth={13} fill="none" opacity={0.8} />
          </g>
        </g>
      </Canvas>
      <AbsoluteFill style={{ background: day ? 'linear-gradient(180deg,rgba(90,44,40,.62) 6%,rgba(90,44,40,0) 36%)' : 'linear-gradient(180deg,rgba(24,7,16,.8) 6%,rgba(24,7,16,0) 38%, rgba(20,6,12,0) 74%, rgba(20,6,12,.6))' }} />
    </AbsoluteFill>
  );
};

export const DinnerNight: React.FC<{ t: number }> = ({ t }) => {
  const gx = kf(t, [0.35, 0.55, 1.55, 1.75, 2.75, 3.0], [0, -1, -1, 1, 1, 0], (x) => x);
  const turn = kf(t, [0.45, 0.8, 1.6, 2.05, 2.9, 3.4], [0, -0.5, -0.5, 0.5, 0.5, 0]);
  const gy = kf(t, [2.8, 3.1], [0.05, 1]);
  return (
    <Dinner t={t} light={WARM} zoom={kf(t, [0, 4.6], [1, 1.09], (x) => x)}
      handY={kf(t, [0, 0.3, 3.0, 4.2], [1400, 1372, 1372, 1402])}
      face={{ gazeX: gx, turn, gazeY: gy, nod: kf(t, [2.9, 3.6], [0, 0.55]), worry: kf(t, [0.2, 0.7, 3, 3.6], [0.1, 0.75, 0.75, 1]), lids: kf(t, [0.2, 0.45, 2.8, 3.3], [0.95, 1.25, 1.15, 0.72]) * blink(t, [1.5, 2.9]), mouth: kf(t, [0, 0.4, 1.2], [0.7, 0.55, 0]), press: kf(t, [2.8, 3.4], [0, 1]) }} />
  );
};

export const DinnerMorning: React.FC<{ t: number; talk?: number }> = ({ t, talk = 0 }) => {
  const up = kf(t, [0.7, 1.7], [0, 1]);
  const gx = kf(t, [1.95, 2.1, 2.65, 2.85, 3.35, 3.55], [0, -0.8, -0.8, 0.8, 0.8, 0], (x) => x);
  return (
    <Dinner t={t} day light={MORNING} zoom={kf(t, [0, 5.4], [1.02, 1.13], (x) => x)}
      handY={kf(t, [0.1, 1.1], [1430, 1620])} handX={kf(t, [0.1, 1.1], [0, 60])} handRot={kf(t, [0.1, 1.1, 1.5, 2.2], [0, -16, -16, 10])}
      face={{ nod: kf(t, [0.7, 1.7], [0.7, -0.12]), gazeY: 1 - up, gazeX: gx, turn: gx * 0.45, worry: kf(t, [0.7, 2, 3.4], [0.9, 0.55, 0.25]), lids: kf(t, [0.6, 1.5], [0.65, 1.05]) * blink(t, [1.25, 3.3]), mouth: talk, press: kf(t, [0.8, 1.6, 1.9], [0.6, 0.8, 0]) }} />
  );
};
