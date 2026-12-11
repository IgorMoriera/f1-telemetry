// The maths behind comparing cars of different years.
import { quantile } from './distributions';
import { interp, timeAt, type LapTel } from './telemetry';

/** The fastest qualifying lap of one Grand Prix. */
export interface TrackBest { year: number; layout: string; ms: number; wet: boolean }

export interface YearChange {
  year: number;
  /** Median change of the fastest lap against the year before, in percent (positive = slower). */
  median: number;
  tracks: number;
  slower: number;
}

/**
 * How lap times moved from each year to the next, using only layouts raced dry in both. Changes above `limit`
 * percent are almost always rain that was not recorded, so they are dropped.
 */
export function yearOnYear(laps: TrackBest[], limit = 8): YearChange[] {
  const best = new Map<string, number>();
  for (const l of laps) {
    if (l.wet) continue;
    const key = `${l.layout}|${l.year}`;
    best.set(key, Math.min(best.get(key) ?? Infinity, l.ms));
  }
  const changes = new Map<number, number[]>();
  for (const [key, ms] of best) {
    const [layout, y] = key.split('|');
    const year = Number(y);
    const before = best.get(`${layout}|${year - 1}`);
    if (before == null) continue;
    const change = (100 * (ms - before)) / before;
    if (Math.abs(change) <= limit) changes.set(year, [...(changes.get(year) ?? []), change]);
  }
  return [...changes]
    .map(([year, v]) => ({ year, median: quantile([...v].sort((a, b) => a - b), 0.5), tracks: v.length, slower: v.filter((x) => x > 0).length }))
    .sort((a, b) => a.year - b.year);
}

export interface LapComparison {
  /** Time of `b` minus time of `a` in ms, split into where both were flat out and everywhere else. */
  flat: number;
  rest: number;
  /** [share of the lap in %, speed of a, speed of b] */
  speeds: [number, number, number][];
  topA: number;
  topB: number;
}

/** Compare two laps of the same circuit point by point, matched by share of the lap (lengths differ a little). */
export function compareByShare(a: LapTel, b: LapTel, parts = 500): LapComparison {
  const lengthA = a.d[a.d.length - 1];
  const lengthB = b.d[b.d.length - 1];
  let flat = 0;
  let rest = 0;
  const speeds: [number, number, number][] = [];
  for (let i = 0; i < parts; i++) {
    const from = i / parts;
    const to = (i + 1) / parts;
    const mid = (from + to) / 2;
    const diff = timeAt(b, to * lengthB) - timeAt(b, from * lengthB) - (timeAt(a, to * lengthA) - timeAt(a, from * lengthA));
    if (interp(a.d, a.throttle, mid * lengthA) >= 98 && interp(b.d, b.throttle, mid * lengthB) >= 98) flat += diff;
    else rest += diff;
    speeds.push([100 * mid, interp(a.d, a.speed, mid * lengthA), interp(b.d, b.speed, mid * lengthB)]);
  }
  return { flat, rest, speeds, topA: Math.max(...a.speed), topB: Math.max(...b.speed) };
}
