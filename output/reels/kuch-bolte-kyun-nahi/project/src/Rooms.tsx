import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Canvas, blink, breathe, kf } from './lib';
import { Head, WARM, type Light } from './Man';
import { SeatedMan, WomanShadow } from './Figure';

const LAMP: Light = { ...WARM, skin: '#b0714a', skinDark: '#6f3d30', skinLight: '#eab077', cloth: '#4a5f7c', clothDark: '#283750', clothLight: '#7d93ad', shade: '#1b1430', shadeOpacity: 0.72, from: 'right', rim: '#ffc27a' };

export const Bedroom: React.FC<{ t: number }> = ({ t }) => {
  const b = breathe(t, 4.2);
  const walk = kf(t, [0, 2.4, 3.2, 5, 7.4], [250, 330, 330, 262, 250]);
  const tries = kf(t, [4.9, 5.3, 6.0, 6.5], [0, 0.5, 0.5, 0]);
  return (
    <AbsoluteFill style={{ background: '#1c1a35' }}>
      <Canvas zoom={kf(t, [0, 7.4], [1, 1.14], (x) => x)} cy={1080} cx={560}>
        <defs>
          <radialGradient id="blamp"><stop offset="0" stopColor="#ffcf85" /><stop offset="0.25" stopColor="#e8934f" stopOpacity={0.85} /><stop offset="0.6" stopColor="#8a4a4a" stopOpacity={0.45} /><stop offset="1" stopColor="#3a2748" stopOpacity={0} /></radialGradient>
          <linearGradient id="bwall" x1="1" y1="0.5" x2="0" y2="0.4"><stop offset="0" stopColor="#7a4850" /><stop offset="0.5" stopColor="#54375a" /><stop offset="1" stopColor="#2a2347" /></linearGradient>
          <linearGradient id="bsheet" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e6b88f" /><stop offset="0.5" stopColor="#8f7290" /><stop offset="1" stopColor="#4a4169" /></linearGradient>
          <filter id="bsoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={7} /></filter>
        </defs>
        <rect x={-100} y={-100} width={1300} height={1700} fill="url(#bwall)" />
        <circle cx={940} cy={960} r={860} fill="url(#blamp)" opacity={0.95} />
        {/* wedding photo, slightly crooked */}
        <g transform="translate(800 660) rotate(3)"><rect width={190} height={150} fill="#3b2233" /><rect x={12} y={12} width={166} height={126} fill="#d59a6a" /><circle cx={72} cy={62} r={19} fill="#5a2f33" /><circle cx={116} cy={66} r={18} fill="#8d3a35" /><path d="M 38 138 C 40 92 100 88 104 138 Z" fill="#5a2f33" /><path d="M 86 138 C 90 94 146 94 150 138 Z" fill="#a8432f" /></g>
        {/* her shadow */}
        <g filter="url(#bsoft)" opacity={0.62} fill="#1c1433" color="#1c1433" transform={`translate(${walk} 1560) `}>
          <WomanShadow sway={breathe(t, 2.6)} arm={kf(t, [0.6, 1.2, 2.2, 2.9, 3.3, 4.4, 5], [0, 0.7, 0, 0.9, 0.9, 0.2, 0])} />
        </g>
        {/* bed */}
        <path d="M -100 1290 C 100 1270 300 1300 400 1280 L 1200 1280 L 1200 1700 L -100 1700 Z" fill="url(#bsheet)" />
        <path d="M 40 1300 C 160 1250 330 1260 380 1310 C 380 1360 80 1370 40 1300 Z" fill="#7b6791" /><path d="M 60 1300 C 160 1262 300 1266 350 1300" stroke="#a58fae" strokeWidth={8} fill="none" />
        <path d="M -100 1660 C 200 1640 500 1690 1200 1650 L 1200 1800 L -100 1800 Z" fill="#2c2347" />
        <g stroke="#5a4a74" strokeWidth={7} fill="none" opacity={0.7}><path d="M 180 1420 C 220 1500 200 1600 190 1660" /><path d="M 830 1400 C 850 1500 840 1580 860 1660" /><path d="M 60 1450 C 90 1540 70 1600 80 1660" /></g>
        <rect x={-100} y={1780} width={1300} height={300} fill="#191430" />
        {/* lamp */}
        <g transform="translate(948 1000)"><rect x={-90} y={330} width={260} height={500} fill="#3a2032" /><rect x={-104} y={316} width={290} height={24} fill="#7a4638" /><path d="M -12 160 L 12 160 L 18 316 L -18 316 Z" fill="#a8683d" /><path d="M -62 0 L 62 0 L 104 166 L -104 166 Z" fill="#ffdf9f" /><path d="M -62 0 L 0 0 L -10 166 L -104 166 Z" fill="#fff0c4" opacity={0.7} /></g>
        <ellipse cx={560} cy={1846} rx={300} ry={34} fill="#0c0a1c" opacity={0.6} />
        <g transform="translate(560 1090) scale(0.98)">
          <SeatedMan breath={b} light={LAMP} tilt={kf(t, [0, 2, 5, 6.8], [-2, -2, 2, -4])}
            face={{ nod: kf(t, [0, 1, 4.8, 5.3, 6.1, 6.9], [0.5, 0.75, 0.75, 0.1, 0.1, 1]), turn: kf(t, [4.8, 5.3, 6.1, 6.8], [0, -0.4, -0.4, 0.15]), gazeX: kf(t, [4.8, 5.1, 6.1, 6.5], [0, -0.8, -0.8, 0]), gazeY: kf(t, [4.8, 5.1, 6.1, 6.5], [1, 0, 0, 1]), lids: kf(t, [4.8, 5.1, 6.1, 6.7], [0.62, 1.1, 1.0, 0.5]) * blink(t, [1.2, 3.1, 4.9, 6.2]), worry: 0.95, mouth: tries }} />
        </g>
      </Canvas>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg,rgba(16,12,34,.72) 6%,rgba(16,12,34,0) 38%,rgba(16,12,34,0) 80%,rgba(16,12,34,.6))' }} />
    </AbsoluteFill>
  );
};

const TUBE: Light = { ...WARM, skin: '#a98367', skinDark: '#6a5150', skinLight: '#dcc6a8', hair: '#15151d', hairLight: '#3f4a55', cloth: '#5a7f86', clothDark: '#345259', clothLight: '#9dbfbf', shade: '#12222c', shadeOpacity: 0.62, from: 'left', rim: '#d8f2e6' };

const Dabba: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => (
  <g transform={`translate(${x} ${y})`}><rect y={-h} width={w} height={h} rx={5} fill="#8fa6a6" /><rect y={-h} width={w * 0.3} height={h} fill="#d7e6df" opacity={0.8} /><rect x={-4} y={-h - 14} width={w + 8} height={20} rx={5} fill="#b9cbc7" /><rect x={w * 0.38} y={-h - 24} width={w * 0.24} height={12} rx={4} fill="#7b9292" /></g>
);

export const Kitchen: React.FC<{ t: number }> = ({ t }) => {
  const b = breathe(t, 4);
  // tube light flickers once as the shot begins
  const flick = t > 0.12 && t < 0.2 ? 0.55 : t > 0.3 && t < 0.35 ? 0.75 : 1;
  const L = TUBE;
  return (
    <AbsoluteFill style={{ background: '#0f1c22' }}>
      <Canvas zoom={kf(t, [0, 6.6], [1.02, 1.14], (x) => x)} cx={620} cy={960}>
        <defs>
          <linearGradient id="kwall" x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" stopColor="#cfe5d6" /><stop offset="0.5" stopColor="#86aaa6" /><stop offset="1" stopColor="#41666c" /></linearGradient>
          <radialGradient id="ktube"><stop offset="0" stopColor="#f4fff2" stopOpacity={0.95} /><stop offset="1" stopColor="#cfeadd" stopOpacity={0} /></radialGradient>
          <filter id="ksoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={10} /></filter>
        </defs>
        <rect x={-100} y={-100} width={1300} height={2200} fill="url(#kwall)" />
        <g stroke="#6c9391" strokeWidth={3} opacity={0.5}>{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M -100 ${980 + i * 74} H 1200`} />)}{Array.from({ length: 13 }, (_, i) => <path key={i} d={`M ${-40 + i * 92} 980 V 1500`} />)}</g>
        <ellipse cx={250} cy={606} rx={560} ry={230} fill="url(#ktube)" opacity={0.8} />
        <rect x={40} y={590} width={430} height={26} rx={13} fill="#ffffff" />
        <rect x={-60} y={890} width={620} height={18} fill="#5a6d68" />
        <Dabba x={20} y={890} w={84} h={120} /><Dabba x={124} y={890} w={70} h={92} /><Dabba x={216} y={890} w={96} h={140} /><Dabba x={334} y={890} w={66} h={84} />
        {/* counter, stove, cooker */}
        <rect x={-100} y={1420} width={760} height={34} fill="#2f3f42" /><rect x={-100} y={1454} width={760} height={600} fill="#4d6a69" />
        <g transform="translate(130 1420)"><rect x={-40} y={-26} width={330} height={26} rx={6} fill="#1d2a2e" /><path d="M 20 -40 C 14 -130 40 -160 120 -160 C 200 -160 226 -130 220 -40 Z" fill="#a9bdb9" /><path d="M 20 -40 C 14 -130 40 -160 80 -160 C 60 -130 54 -80 58 -40 Z" fill="#e0ece5" opacity={0.7} /><rect x={6} y={-172} width={228} height={18} rx={8} fill="#6d8482" /><rect x={108} y={-206} width={24} height={36} rx={5} fill="#24343a" /><rect x={220} y={-150} width={110} height={22} rx={10} fill="#24343a" /></g>
        {[0, 1, 2].map((i) => { const p = ((t * 0.45 + i / 3) % 1); return <ellipse key={i} cx={252 + Math.sin(p * 6 + i) * 16} cy={1200 - p * 200} rx={20 + p * 40} ry={16 + p * 30} fill="#eefaf1" opacity={0.22 * (1 - p)} />; })}
        {/* door frame */}
        <path d="M 868 -100 L 1200 -100 L 1200 2100 L 868 2100 Z" fill="#16272d" /><path d="M 820 -100 L 872 -100 L 872 2100 L 820 2100 Z" fill="#3b5254" /><path d="M 820 -100 L 832 -100 L 832 2100 L 820 2100 Z" fill="#9fbdb4" />
        {/* standing man, leaning on the frame */}
        <g transform="translate(640 940) rotate(4 0 900)">
          <g strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d={`M -56 ${196 - b * 3} C -110 ${240 - b * 3} -210 ${246 - b * 3} -238 ${330 - b * 3} C -262 520 -226 760 -236 1100 L 236 1100 C 226 760 262 520 238 ${330 - b * 3} C 210 ${246 - b * 3} 110 ${240 - b * 3} 56 ${196 - b * 3} Z`} fill={L.cloth} />
            <path d={`M 56 ${196 - b * 3} C 110 ${240 - b * 3} 210 ${246 - b * 3} 238 ${330 - b * 3} C 262 520 226 760 236 1100 L 60 1100 C 90 800 130 420 56 ${196 - b * 3} Z`} fill={L.clothDark} opacity={0.7} />
            <path d={`M 2 ${300 - b * 3} L 4 640`} stroke={L.clothDark} strokeWidth={17} />
            <path d={`M -60 ${150} L -60 ${190 - b * 3} C -40 ${250 - b * 3} -16 ${280 - b * 3} 0 ${316 - b * 3} C 16 ${280 - b * 3} 40 ${250 - b * 3} 60 ${190 - b * 3} L 60 150 Z`} fill={L.skinDark} />
            {[380, 440, 500].map((y) => <circle key={y} cx={2} cy={y} r={5} fill="#e6e2cf" />)}
            <path d="M 206 372 C 250 500 250 620 228 760" stroke={L.cloth} strokeWidth={100} /><path d="M 206 372 C 250 500 250 620 228 760" stroke={L.clothDark} strokeWidth={100} opacity={0.72} /><path d="M 166 440 C 188 540 190 660 176 800" stroke={L.clothDark} strokeWidth={7} />
            <path d="M -214 370 C -262 490 -262 570 -222 650" stroke={L.cloth} strokeWidth={104} />
            <path d="M -222 650 C -170 664 -110 640 -60 604" stroke={L.cloth} strokeWidth={86} />
            <path d="M -178 420 C -204 500 -204 560 -184 608" stroke={L.clothDark} strokeWidth={8} opacity={0.8} />
            <path d="M -70 612 C -44 592 -24 578 -6 562" stroke={L.skin} strokeWidth={58} />
          </g>
          {/* steel glass */}
          <g transform={`translate(22 ${536 + kf(t, [4.3, 5.4], [0, 14])}) rotate(${kf(t, [4.3, 5.4], [-4, 10])})`}>
            <path d="M -44 -86 L 44 -86 L 34 70 C 18 78 -18 78 -34 70 Z" fill="#8ea3a3" /><path d="M -44 -86 L -14 -86 L -12 75 C -22 75 -30 72 -34 70 Z" fill="#eaf6ef" /><ellipse cy={-86} rx={44} ry={11} fill="#566a6c" />
            <g stroke={L.skin} strokeWidth={26} strokeLinecap="round" fill="none"><path d="M -42 -14 L 34 -24" /><path d="M -44 16 L 34 8" /><path d="M -42 44 L 28 38" /></g>
            <path d="M -10 -4 L -8 -32" stroke="#e7c36a" strokeWidth={8} />
          </g>
          <g transform={`translate(0 ${-b * 3}) scale(0.64)`}>
            <Head light={L} tilt={kf(t, [0, 4, 5.6], [3, 3, 6])}
              face={{ turn: kf(t, [0, 0.6, 4.3, 5.2], [-0.4, -0.6, -0.6, -0.1]), gazeX: kf(t, [0, 0.4, 4.3, 4.8], [-0.4, -0.9, -0.9, 0]), gazeY: kf(t, [4.2, 4.9], [0.15, 1]), nod: kf(t, [4.2, 5.4], [0.1, 1]), lids: kf(t, [4.2, 5.2], [1.02, 0.42]) * blink(t, [1.7, 3.9]), worry: kf(t, [0, 3, 4.4], [0.6, 0.75, 1]), press: kf(t, [3.6, 4.6], [0.2, 1]) }} />
          </g>
        </g>
        {/* her saree, close to the lens, busy with the vessels */}
        <g filter="url(#ksoft)" transform={`translate(${breathe(t, 1.9) * 10} ${breathe(t, 1.25) * 5})`}>
          <path d="M -140 2000 L -140 1180 C -60 1120 60 1150 110 1260 C 170 1400 180 1700 196 2000 Z" fill="#5f2b36" /><path d="M 60 1186 C 130 1290 160 1620 190 2000" stroke="#d99a45" strokeWidth={24} fill="none" /><path d="M -140 1300 C -40 1340 40 1500 70 2000" stroke="#7d3b42" strokeWidth={18} fill="none" />
        </g>
      </Canvas>
      <AbsoluteFill style={{ background: '#0a1418', opacity: (1 - flick) }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg,rgba(9,24,30,.86) 8%,rgba(9,24,30,.05) 38%,rgba(9,24,30,0) 78%,rgba(9,24,30,.6))' }} />
    </AbsoluteFill>
  );
};
