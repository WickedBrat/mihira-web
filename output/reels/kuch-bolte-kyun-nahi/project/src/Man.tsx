import React, { useId } from 'react';

export type Face = {
  turn?: number; // -1 looks to our left, 1 to our right
  nod?: number; // 1 = head bowed
  gazeX?: number;
  gazeY?: number;
  lids?: number; // 0 closed, 1 relaxed open, 1.3 wide
  worry?: number; // inner brows up
  mouth?: number; // 0 closed, 1 open
  press?: number; // lips pressed
};

export type Light = {
  skin: string; skinDark: string; skinLight: string;
  hair: string; hairLight: string;
  cloth: string; clothDark: string; clothLight: string;
  shade: string; shadeOpacity: number;
  /** side the key light comes from */
  from: 'left' | 'right' | 'below' | 'top';
  rim?: string;
};

export const WARM: Light = {
  skin: '#c07f52', skinDark: '#8a4f33', skinLight: '#e2a874', hair: '#1d1216', hairLight: '#4a2c26',
  cloth: '#3f6478', clothDark: '#27424f', clothLight: '#6d93a0', shade: '#3a1626', shadeOpacity: 0.55, from: 'top',
};

const Eye: React.FC<{ side: -1 | 1; f: Required<Face>; l: Light; id: string }> = ({ side, f, l, id }) => {
  const o = Math.max(0, f.lids);
  const up = -30 * o + 8 * (1 - o);
  const low = 20 - 2 * o + 6 * (1 - o);
  // drawn for the right eye, mirrored for the left; inner corner at -44
  const shape = `M -44 8 C -26 ${up} 18 ${up - 3} 46 2 C 26 ${low + 2} -18 ${low + 4} -44 8 Z`;
  const clip = `${id}-eye${side}`;
  const gx = (f.gazeX * 21) * side;
  return (
    <g transform={`translate(${side * 90 + f.turn * 6} 0) scale(${side} 1)`}>
      <path d="M -54 2 C -30 -46 30 -48 60 2 C 40 40 -30 44 -54 2 Z" fill={l.skinDark} opacity={0.42} />
      <path d="M -40 34 C -16 47 20 46 44 30" stroke={l.skinDark} strokeWidth={5} fill="none" opacity={0.65} strokeLinecap="round" />
      <clipPath id={clip}><path d={shape} /></clipPath>
      <path d={shape} fill="#ecdccb" />
      <g clipPath={`url(#${clip})`}>
        <circle cx={gx + 1} cy={-1 + f.gazeY * 13} r={21} fill="#2c1511" />
        <circle cx={gx + 1} cy={-1 + f.gazeY * 13} r={10} fill="#0d0607" />
        <circle cx={gx + 8 * side} cy={-8 + f.gazeY * 13} r={5} fill="#fff4df" />
        <path d={`M -50 ${up + 4} C -20 ${up - 2} 20 ${up - 4} 52 0 L 52 -40 L -50 -40 Z`} fill="#3b1c18" opacity={0.45} transform="translate(0 8)" />
      </g>
      <path d={`M -46 9 C -26 ${up} 18 ${up - 3} 50 1`} stroke="#1a0c0d" strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d={`M -36 ${-12 - 10 * o} C -14 ${-31 - 8 * o} 24 ${-32 - 8 * o} 48 ${-10 - 8 * o}`} stroke={l.skinDark} strokeWidth={4} fill="none" opacity={0.8} strokeLinecap="round" />
    </g>
  );
};

const Brow: React.FC<{ side: -1 | 1; f: Required<Face>; l: Light }> = ({ side, f, l }) => {
  const w = f.worry;
  const inner = -60 - 20 * w;
  const outer = -62 + 12 * w;
  return (
    <g transform={`translate(${side * 90 + f.turn * 6} 0) scale(${side} 1)`}>
      <path
        d={`M -56 ${inner + 12} C -52 ${inner - 8} -34 ${inner - 14} -8 ${-80 - 4 * w} C 20 ${-88} 48 ${outer - 12} 68 ${outer + 8} C 44 ${outer} 18 ${-68} -8 ${-62 - 2 * w} C -28 ${inner + 6} -46 ${inner + 14} -56 ${inner + 12} Z`}
        fill={l.hair}
      />
    </g>
  );
};

/** Head only. Origin sits between the eyes; the chin is about 300 below. */
export const Head: React.FC<{ face?: Face; light?: Light; tilt?: number }> = ({ face = {}, light: l = WARM, tilt = 0 }) => {
  const id = useId().replace(/:/g, '');
  const f: Required<Face> = { turn: 0, nod: 0, gazeX: 0, gazeY: 0, lids: 1, worry: 0.4, mouth: 0, press: 0, ...face };
  const fx = f.turn * 44;
  const fy = f.nod * 34;
  const outline =
    'M -196 -120 C -212 -10 -200 90 -176 166 C -150 240 -84 306 -34 318 C -12 323 12 323 34 318 C 84 306 150 240 176 166 C 200 90 212 -10 196 -120 C 184 -270 110 -330 0 -330 C -110 -330 -184 -270 -196 -120 Z';
  const g = l.from === 'left' ? [0, 0, 1, 0.15] : l.from === 'right' ? [1, 0, 0, 0.15] : l.from === 'below' ? [0.5, 1, 0.5, 0] : [0.35, 0, 0.6, 1];
  const mouthOpen = f.mouth * 30;
  return (
    <g transform={`rotate(${tilt} 0 260)`}>
      <defs>
        <linearGradient id={`${id}sh`} x1={g[0]} y1={g[1]} x2={g[2]} y2={g[3]}>
          <stop offset="0.3" stopColor={l.shade} stopOpacity={0} />
          <stop offset="1" stopColor={l.shade} stopOpacity={l.shadeOpacity} />
        </linearGradient>
        <radialGradient id={`${id}hl`}>
          <stop offset="0" stopColor={l.skinLight} stopOpacity={0.75} />
          <stop offset="1" stopColor={l.skinLight} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}st`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={l.hair} stopOpacity={0} />
          <stop offset="0.35" stopColor={l.hair} stopOpacity={0.45} />
          <stop offset="1" stopColor={l.hair} stopOpacity={0.62} />
        </linearGradient>
        <clipPath id={`${id}f`}><path d={outline} /></clipPath>
      </defs>
      {/* ears */}
      {([-1, 1] as const).map((s) => (
        <g key={s} transform={`translate(${s * 200 - fx * 0.35} ${28 - fy * 0.7}) scale(${s} 1)`}>
          <path d="M -14 -52 C 24 -76 46 -40 38 4 C 32 42 14 74 -12 66 Z" fill={l.skin} />
          <path d="M 2 -36 C 24 -42 28 -14 18 10 C 14 26 8 34 0 36" stroke={l.skinDark} strokeWidth={7} fill="none" strokeLinecap="round" />
        </g>
      ))}
      <path d={outline} fill={l.skin} />
      <g clipPath={`url(#${id}f)`}>
        <g transform={`translate(${fx} ${fy})`}>
          <ellipse cx={-70} cy={-170} rx={170} ry={110} fill={`url(#${id}hl)`} />
          <ellipse cx={-110} cy={88} rx={78} ry={62} fill={`url(#${id}hl)`} />
          <ellipse cx={112} cy={88} rx={70} ry={58} fill={`url(#${id}hl)`} opacity={0.7} />
          {/* beard */}
          <path
            d="M -230 20 C -196 70 -178 112 -140 130 C -104 146 -84 136 -58 150 C -34 140 -14 146 0 152 C 14 146 34 140 58 150 C 84 136 104 146 140 130 C 178 112 196 70 230 20 L 240 380 L -240 380 Z"
            fill={`url(#${id}st)`}
          />
        </g>
      </g>
      {/* features */}
      <g transform={`translate(${fx} ${fy})`}>
        <Eye side={-1} f={f} l={l} id={id} />
        <Eye side={1} f={f} l={l} id={id} />
        <Brow side={-1} f={f} l={l} />
        <Brow side={1} f={f} l={l} />
        {f.worry > 0.3 && (
          <g stroke={l.skinDark} strokeWidth={4} fill="none" strokeLinecap="round" opacity={(f.worry - 0.3) * 0.9}>
            <path d="M -10 -70 C -14 -56 -14 -46 -9 -36" /><path d="M 13 -72 C 17 -58 17 -48 12 -40" />
            <path d="M -76 -142 C -30 -154 34 -154 80 -142" /><path d="M -56 -172 C -20 -181 26 -181 60 -172" />
          </g>
        )}
        {/* nose */}
        <path d={`M ${14 + f.turn * 10} -30 C ${20 + f.turn * 14} 30 ${32 + f.turn * 18} 66 ${40 + f.turn * 14} 96 C 42 116 22 122 0 122 C 14 100 6 40 ${14 + f.turn * 10} -30 Z`} fill={l.skinDark} opacity={0.5} />
        <path d="M -38 100 C -44 116 -30 124 -18 118 C -8 128 10 128 20 118 C 32 124 44 116 39 99" stroke={l.skinDark} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx={-4 + f.turn * 12} cy={84} rx={15} ry={20} fill={l.skinLight} opacity={0.6} />
        {/* moustache + mouth */}
        <path d="M -78 184 C -64 156 -28 146 0 156 C 28 146 64 156 78 184 C 52 172 28 170 0 174 C -28 170 -52 172 -78 184 Z" fill={l.hair} opacity={0.82} />
        <path d={`M -56 188 C -30 ${182 + f.press * 4} 30 ${182 + f.press * 4} 56 188 C 36 ${210 + mouthOpen - f.press * 8} -36 ${210 + mouthOpen - f.press * 8} -56 188 Z`} fill="#9a4e42" />
        <path d={`M -60 187 C -30 ${183} 30 ${183} 60 187 C 32 ${189 + mouthOpen} -32 ${189 + mouthOpen} -60 187 Z`} fill="#2a0d10" stroke="#3a1414" strokeWidth={5} strokeLinejoin="round" />
        <path d={`M -28 ${224 + mouthOpen} C -10 ${231 + mouthOpen} 10 ${231 + mouthOpen} 28 ${224 + mouthOpen}`} stroke={l.hair} strokeWidth={8} opacity={0.45} fill="none" strokeLinecap="round" />
      </g>
      <path d={outline} fill={`url(#${id}sh)`} />
      {l.rim && <path d={l.from === 'left' ? 'M -196 -90 C -210 0 -199 90 -175 166 C -150 238 -88 300 -40 314' : 'M 196 -90 C 210 0 199 90 175 166 C 150 238 88 300 40 314'} stroke={l.rim} strokeWidth={8} fill="none" opacity={0.8} strokeLinecap="round" />}
      {/* hair */}
      <path
        d="M -206 14 C -222 -40 -238 -130 -220 -220 C -206 -330 -120 -418 8 -420 C 60 -432 128 -410 166 -366 C 222 -318 236 -210 222 -120 C 218 -60 212 -20 206 14 C 196 -10 194 -50 190 -96 C 186 -140 176 -172 156 -204 C 96 -196 20 -216 -46 -252 C -84 -222 -140 -200 -166 -172 C -184 -140 -188 -90 -190 -50 C -192 -20 -196 0 -206 14 Z"
        fill={l.hair}
      />
      <g stroke={l.hairLight} fill="none" strokeLinecap="round" opacity={0.75}>
        <path d="M -40 -262 C -10 -330 60 -374 130 -352" strokeWidth={9} />
        <path d="M -14 -252 C 30 -306 100 -330 168 -296" strokeWidth={7} />
        <path d="M -66 -262 C -70 -320 -30 -378 30 -396" strokeWidth={6} />
        <path d="M -96 -246 C -140 -260 -180 -230 -198 -180" strokeWidth={6} />
      </g>
    </g>
  );
};

/** Neck, shoulders and kurta for close shots. Shares the head's origin. */
export const Bust: React.FC<{ light?: Light; lift?: number }> = ({ light: l = WARM, lift = 0 }) => {
  const id = useId().replace(/:/g, '');
  const g = l.from === 'left' ? [0, 0, 1, 0.3] : l.from === 'right' ? [1, 0, 0, 0.3] : [0.4, 0, 0.6, 1];
  const body = `M -560 1300 C -560 ${800 - lift} -520 ${600 - lift} -390 ${540 - lift} C -290 ${496 - lift} -170 ${470 - lift} -112 ${404 - lift} L 112 ${404 - lift} C 170 ${470 - lift} 290 ${496 - lift} 390 ${540 - lift} C 520 ${600 - lift} 560 ${800 - lift} 560 1300 Z`;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}b`} x1={g[0]} y1={g[1]} x2={g[2]} y2={g[3]}>
          <stop offset="0.2" stopColor={l.shade} stopOpacity={0} />
          <stop offset="1" stopColor={l.shade} stopOpacity={Math.min(1, l.shadeOpacity * 1.25)} />
        </linearGradient>
      </defs>
      <path d={`M -112 180 L -118 ${470 - lift} L 0 ${600 - lift} L 118 ${470 - lift} L 112 180 Z`} fill={l.skin} />
      <path d={`M -112 230 C -70 330 70 350 114 236 L 116 ${380 - lift} C 60 ${440 - lift} -50 ${420 - lift} -114 ${330 - lift} Z`} fill={l.skinDark} opacity={0.75} />
      <path d={body} fill={l.cloth} />
      {/* neck opening */}
      <path d={`M -112 ${404 - lift} C -70 ${470 - lift} -30 ${510 - lift} 0 ${610 - lift} C 30 ${510 - lift} 70 ${470 - lift} 112 ${404 - lift} Z`} fill={l.skin} />
      <path d={`M -112 ${404 - lift} C -70 ${470 - lift} -30 ${510 - lift} 0 ${610 - lift} C 30 ${510 - lift} 70 ${470 - lift} 112 ${404 - lift} Z`} fill={l.skinDark} opacity={0.5} />
      <path d={`M -122 ${392 - lift} C -84 ${476 - lift} -36 ${510 - lift} -4 ${612 - lift}`} stroke={l.clothLight} strokeWidth={26} fill="none" strokeLinecap="round" />
      <path d={`M 122 ${392 - lift} C 84 ${476 - lift} 36 ${510 - lift} 6 ${612 - lift}`} stroke={l.clothDark} strokeWidth={26} fill="none" strokeLinecap="round" />
      <path d={`M 0 ${606 - lift} L 4 1000`} stroke={l.clothDark} strokeWidth={34} />
      <path d={`M -16 ${612 - lift} L -13 1000`} stroke={l.clothLight} strokeWidth={4} opacity={0.6} />
      {[680, 780, 880].map((y) => <circle key={y} cx={2} cy={y - lift} r={9} fill="#e8d3ad" />)}
      <g stroke={l.clothDark} strokeWidth={10} fill="none" strokeLinecap="round" opacity={0.7}>
        <path d={`M -330 ${590 - lift} C -290 ${700 - lift} -300 840 -330 960`} /><path d={`M 330 ${590 - lift} C 290 ${700 - lift} 300 840 330 960`} />
        <path d={`M -220 ${540 - lift} C -170 ${600 - lift} -110 ${660 - lift} -50 ${690 - lift}`} /><path d={`M 220 ${540 - lift} C 170 ${600 - lift} 120 ${650 - lift} 60 ${680 - lift}`} />
      </g>
      <path d={body} fill={`url(#${id}b)`} />
    </g>
  );
};
