/**
 * Global text-size multiplier for StyleSheet / inline-style font sizes.
 * Keep in sync with FONT_SCALE in tailwind.config.js (which scales the
 * `text-*` and `leading-*` utility classes).
 */
export const FONT_SCALE = 1.1;

/** Scale a design-spec font size or line height by FONT_SCALE, rounded to whole px. */
export function scaleFont(size: number): number {
  return Math.round(size * FONT_SCALE);
}
