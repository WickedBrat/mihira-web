import data from './timing.json';

/** Shot and line timings in seconds. Line `at` is relative to its shot. */
export type Line = { id: string; who: 'maa' | 'meera' | 'rohan' | 'text'; at: number; dur: number; hi: string; en: string };
export type Shot = { id: string; dur: number; lines: Line[] };

export const SHOTS = data as Shot[];
export const startOf = (id: string) => {
  let s = 0;
  for (const shot of SHOTS) { if (shot.id === id) return s; s += shot.dur; }
  throw new Error(id);
};
export const TOTAL = SHOTS.reduce((a, s) => a + s.dur, 0);
