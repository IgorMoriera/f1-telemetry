// Descriptive statistics for the Statistics pages: quartiles for box plots, histograms, and the normal curve
// drawn over them. Pure functions, unit-tested.
import { mean, std } from './stats';

/** Value at quantile q (0–1) of an ascending array, interpolating between the two neighbours. */
export function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return NaN;
  const pos = (sorted.length - 1) * Math.min(1, Math.max(0, q));
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export interface Box { n: number; lo: number; q1: number; median: number; q3: number; hi: number; outliers: number[] }

/** Box plot numbers. The whiskers reach the furthest value within 1.5 box heights; anything beyond is an outlier. */
export function box(values: number[]): Box | null {
  const s = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!s.length) return null;
  const q1 = quantile(s, 0.25);
  const q3 = quantile(s, 0.75);
  const reach = 1.5 * (q3 - q1);
  const inside = (v: number) => v >= q1 - reach && v <= q3 + reach;
  const kept = s.filter(inside);
  return { n: s.length, lo: kept[0], q1, median: quantile(s, 0.5), q3, hi: kept[kept.length - 1], outliers: s.filter((v) => !inside(v)) };
}

export interface Summary { n: number; mean: number; sd: number; median: number; skew: number }

export function summary(values: number[]): Summary {
  const s = values.filter(Number.isFinite).sort((a, b) => a - b);
  const m = mean(s);
  const sd = std(s);
  const skew = s.length > 2 && sd > 0 ? mean(s.map((v) => ((v - m) / sd) ** 3)) : 0;
  return { n: s.length, mean: m, sd, median: quantile(s, 0.5), skew };
}

/** How far a set of values leans away from a bell curve, in words. */
export function shape(skew: number): 'bell' | 'tail-high' | 'tail-low' {
  if (skew > 0.5) return 'tail-high';
  if (skew < -0.5) return 'tail-low';
  return 'bell';
}

export interface Bin { x0: number; x1: number; mid: number; count: number; share: number }

/** Equal-width bins from `min` to `max`. Values outside the range are counted in the first or last bin. */
export function histogram(values: number[], min: number, max: number, width: number): Bin[] {
  const n = Math.max(1, Math.round((max - min) / width));
  const counts = new Array<number>(n).fill(0);
  let total = 0;
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    counts[Math.min(n - 1, Math.max(0, Math.floor((v - min) / width)))]++;
    total++;
  }
  return counts.map((count, i) => {
    const x0 = min + i * width;
    return { x0, x1: x0 + width, mid: x0 + width / 2, count, share: total ? count / total : 0 };
  });
}

export function normalPdf(x: number, mu: number, sd: number): number {
  if (sd <= 0) return 0;
  return Math.exp(-0.5 * ((x - mu) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));
}

/**
 * The normal curve with the same mean and spread as the data, scaled to "share of values per bin" so it can be
 * drawn straight over a histogram.
 */
export function normalCurve(s: Pick<Summary, 'mean' | 'sd'>, min: number, max: number, width: number, points = 80): [number, number][] {
  return Array.from({ length: points + 1 }, (_, i) => {
    const x = min + ((max - min) * i) / points;
    return [x, normalPdf(x, s.mean, s.sd) * width];
  });
}
