import React from 'react';
import { Easing, interpolate } from 'remotion';

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const smooth = Easing.bezier(0.45, 0, 0.25, 1);
export const out = Easing.bezier(0.2, 0.9, 0.3, 1);

/** Eased keyframes: kf(t, [0, 1, 2], [a, b, c]) with t in seconds. */
export const kf = (t: number, times: number[], values: number[], easing = smooth) =>
  interpolate(t, times, values, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing });

/** 1 = open, 0 = closed, for a blink starting at each given second. */
export const blink = (t: number, at: number[]) => {
  let open = 1;
  for (const b of at) {
    const d = t - b;
    if (d > 0 && d < 0.24) open = Math.min(open, Math.abs(d - 0.12) / 0.12);
  }
  return open;
};

export const breathe = (t: number, period = 3.8) => Math.sin((t / period) * Math.PI * 2);

export const Canvas: React.FC<{ children: React.ReactNode; zoom?: number; cx?: number; cy?: number; x?: number; y?: number }> = ({
  children, zoom = 1, cx = 540, cy = 900, x = 0, y = 0,
}) => (
  <svg viewBox="0 0 1080 1920" width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
    <g transform={`translate(${cx + x} ${cy + y}) scale(${zoom}) translate(${-cx} ${-cy})`}>{children}</g>
  </svg>
);
