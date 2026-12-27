/** Advance width of a glyph, in em, at font-stretch 50%, 100% and 150%. */
export type Advance = readonly [number, number, number];

export const MIN = 50;
export const MAX = 150;

export function advanceAt(a: Advance, stretch: number): number {
  const t = Math.min(Math.max((stretch - MIN) / 50, 0), 2);
  return t < 1 ? a[0] + (a[1] - a[0]) * t : a[1] + (a[2] - a[1]) * (t - 1);
}

export function stretchFor(a: Advance, advance: number): number {
  if (advance <= a[0]) return MIN;
  if (advance >= a[2]) return MAX;
  return advance < a[1]
    ? MIN + (50 * (advance - a[0])) / (a[1] - a[0])
    : 100 + (50 * (advance - a[1])) / (a[2] - a[1]);
}

/** Bisect an increasing function for fn(x) = target. */
export function bisect(fn: (x: number) => number, target: number, lo: number, hi: number) {
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (fn(mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Split a fixed line width (in em) between letters in proportion to `wants`,
 * keeping each inside what its glyph can do. Whatever one letter gains, the
 * others give up. Returns the font-stretch for each letter.
 */
export function solveLine(advances: Advance[], wants: number[], width: number): number[] {
  const share = (k: number) =>
    advances.map((a, i) => Math.min(Math.max(wants[i] * k, a[0]), a[2]));
  const sum = (k: number) => share(k).reduce((s, w) => s + w, 0);
  const k = bisect(sum, width, 0, 20);
  return share(k).map((w, i) => stretchFor(advances[i], w));
}
