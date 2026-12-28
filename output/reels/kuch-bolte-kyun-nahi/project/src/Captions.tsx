import React from 'react';
import { kf, out } from './lib';
import type { Line } from './timing';

const COLOR = { maa: '#ffcf7d', meera: '#ffc0ae', rohan: '#fff3df', text: '#fff3df' } as const;

/** Dialogue sits in the top third, on the side the voice comes from. */
export const Dialogue: React.FC<{ t: number; lines: Line[]; stack?: boolean; top?: number; align?: 'side' | 'center' | 'left'; size?: number }> = ({ t, lines, stack, top = 250, align = 'side', size = 72 }) => (
  <>
    {lines.map((l, i) => {
      if (t < l.at - 0.05 || t > l.at + l.dur) return null;
      const d = t - l.at;
      const o = Math.min(kf(d, [0, 0.18], [0, 1]), kf(d, [l.dur - 0.16, l.dur], [1, 0]));
      const right = align === 'side' && l.who === 'meera';
      const dx = align === 'center' ? 0 : (right ? 1 : -1) * kf(d, [0, 0.4], [46, 0], out);
      return (
        <div key={l.id} style={{
          position: 'absolute', top: top + (stack ? i * size * 2.45 : 0), left: 80, right: 80, opacity: o,
          textAlign: align === 'center' ? 'center' : right ? 'right' : 'left', transform: `translateX(${dx}px)`,
          textShadow: '0 2px 22px rgba(10,4,8,.75), 0 1px 3px rgba(10,4,8,.6)',
        }}>
          <div style={{ fontFamily: 'Fraunces', fontWeight: 500, fontSize: size, lineHeight: 1.1, letterSpacing: size * -0.021, color: COLOR[l.who], textWrap: 'balance' }}>{l.hi}</div>
          {l.en && <div style={{ fontFamily: 'Google Sans', fontWeight: 500, fontSize: Math.max(30, size / 2), lineHeight: 1.3, marginTop: size * 0.19, color: '#fbeedd', opacity: 0.92 }}>{l.en}</div>}
        </div>
      );
    })}
  </>
);
