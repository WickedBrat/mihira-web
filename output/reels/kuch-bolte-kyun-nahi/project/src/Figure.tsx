import React from 'react';
import { Head, type Face, type Light } from './Man';

type C = { cloth: string; clothDark: string; pants: string; pantsDark: string; skin: string; skinDark: string };

/** Man sitting, facing us, forearms on his thighs. Origin: base of the neck. About 760 tall. */
export const Seated: React.FC<{ c: C; breath?: number; children?: React.ReactNode }> = ({ c, breath = 0, children }) => {
  const b = breath * 4;
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      {/* shins and feet */}
      {[-1, 1].map((s) => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M 168 440 C 176 540 160 640 150 706" stroke={c.pantsDark} strokeWidth={104} />
          <path d="M 156 440 C 160 540 146 640 138 700" stroke={c.pants} strokeWidth={76} />
          <path d="M 104 752 C 108 716 178 712 196 748 C 206 786 200 800 150 800 C 108 800 98 790 104 752 Z" fill={c.skinDark} />
        </g>
      ))}
      {/* torso */}
      <path d={`M -44 ${-34 - b} C -90 ${4 - b} -180 ${10 - b} -206 ${72 - b} C -224 180 -190 300 -186 400 L 186 400 C 190 300 224 180 206 ${72 - b} C 180 ${10 - b} 90 ${4 - b} 44 ${-34 - b} Z`} fill={c.cloth} />
      <path d={`M 44 ${-34 - b} C 90 ${4 - b} 180 ${10 - b} 206 ${72 - b} C 224 180 190 300 186 400 L 60 400 C 100 280 110 130 44 ${-34 - b} Z`} fill={c.clothDark} opacity={0.6} />
      <path d={`M 0 ${50 - b} L 2 380`} stroke={c.clothDark} strokeWidth={14} />
      <path d={`M -48 ${-40 - b} C -34 ${10 - b} -14 ${30 - b} 0 ${62 - b} C 14 ${30 - b} 34 ${10 - b} 48 ${-40 - b} Z`} fill={c.skinDark} />
      {/* kurta skirt over the thighs */}
      <path d="M -190 360 C -260 390 -262 470 -214 500 C -150 530 -60 512 -20 470 L 20 470 C 60 512 150 530 214 500 C 262 470 260 390 190 360 Z" fill={c.cloth} />
      <path d="M -20 470 C -60 512 -150 530 -214 500 M 20 470 C 60 512 150 530 214 500" stroke={c.clothDark} strokeWidth={12} />
      <path d="M 0 380 L 0 468" stroke={c.clothDark} strokeWidth={16} />
      {/* arms */}
      {[-1, 1].map((s) => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d={`M 186 ${92 - b} C 226 170 232 240 214 316`} stroke={c.cloth} strokeWidth={84} />
          <path d="M 214 316 C 180 370 120 410 82 430" stroke={c.cloth} strokeWidth={72} />
          {s > 0 && <g opacity={0.6} stroke={c.clothDark}><path d={`M 186 ${92 - b} C 226 170 232 240 214 316 C 180 370 120 410 82 430`} strokeWidth={76} /></g>}
          <path d={`M 160 ${150 - b} C 184 200 186 260 172 300`} stroke={c.clothDark} strokeWidth={7} opacity={0.8} />
          <path d="M 84 430 C 60 442 44 452 28 462" stroke={c.skin} strokeWidth={44} />
        </g>
      ))}
      {/* clasped hands */}
      <path d="M -36 456 C -34 436 34 436 38 458 C 42 500 22 520 0 520 C -24 520 -42 498 -36 456 Z" fill={c.skin} />
      <g stroke={c.skinDark} strokeWidth={5}><path d="M -30 470 L 22 458" /><path d="M -28 486 L 26 474" /><path d="M -20 502 L 24 490" /></g>
      {children}
    </g>
  );
};

export const SeatedMan: React.FC<{ face: Face; light: Light; breath?: number; tilt?: number }> = ({ face, light, breath = 0, tilt }) => (
  <g>
    <Seated breath={breath} c={{ cloth: light.cloth, clothDark: light.clothDark, pants: '#cdb9a0', pantsDark: '#94806f', skin: light.skin, skinDark: light.skinDark }} />
    <path d="M -52 -90 L -50 -26 C -30 6 30 6 50 -26 L 52 -90 Z" fill={light.skinDark} />
    <g transform={`translate(0 ${-196 - breath * 4}) scale(0.5)`}><Head face={face} light={light} tilt={tilt} /></g>
  </g>
);

/** Woman's silhouette with a long braid and dupatta, in profile facing right. About 1000 tall, origin at the feet. */
export const WomanShadow: React.FC<{ sway?: number; arm?: number }> = ({ sway = 0, arm = 0 }) => (
  <g>
    <path d="M -10 -992 C 48 -1000 82 -958 78 -912 C 82 -900 92 -886 90 -878 C 88 -870 78 -872 78 -866 C 80 -850 76 -832 56 -830 C 44 -828 36 -826 34 -806 C 60 -786 82 -760 84 -716 C 96 -640 70 -580 74 -520 C 110 -380 126 -180 132 0 L -128 0 C -126 -180 -112 -360 -84 -520 C -92 -600 -104 -700 -76 -760 C -62 -790 -40 -800 -34 -820 C -66 -850 -78 -890 -70 -930 C -62 -970 -40 -990 -10 -992 Z" />
    <path d={`M -52 -930 C -96 -900 -104 -830 -96 -760 C ${-90 + sway * 10} -690 ${-100 + sway * 18} -620 ${-88 + sway * 24} -548 C ${-80 + sway * 24} -540 ${-70 + sway * 20} -556 ${-68 + sway * 18} -570 C -66 -660 -58 -760 -40 -840 Z`} />
    <path d={`M 20 -760 C 60 -700 ${90 + arm * 50} ${-660 - arm * 30} ${120 + arm * 70} ${-610 - arm * 90}`} stroke="currentColor" strokeWidth={40} fill="none" strokeLinecap="round" />
    <path d={`M -70 -770 C -130 -640 ${-170 + sway * 20} -420 ${-150 + sway * 40} -230 C ${-120 + sway * 30} -240 -90 -420 -60 -560 Z`} />
  </g>
);
