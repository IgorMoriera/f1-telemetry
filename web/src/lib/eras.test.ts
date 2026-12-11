import { describe, expect, it } from 'vitest';
import { compareByShare, yearOnYear } from './eras';
import type { LapTel } from './telemetry';

const best = (year: number, layout: string, ms: number, wet = false) => ({ year, layout, ms, wet });

describe('yearOnYear', () => {
  it('takes the median change over the layouts raced in both years', () => {
    const out = yearOnYear([
      best(2021, 'a', 100_000), best(2022, 'a', 102_000),
      best(2021, 'b', 80_000), best(2022, 'b', 80_800),
      best(2021, 'c', 90_000), best(2022, 'c', 89_100),
      best(2022, 'new', 70_000),
    ]);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ year: 2022, tracks: 3, slower: 2 });
    expect(out[0].median).toBeCloseTo(1);
  });

  it('ignores wet sessions and changes too large to be the car', () => {
    expect(yearOnYear([best(2021, 'a', 100_000), best(2022, 'a', 104_000, true)])).toEqual([]);
    expect(yearOnYear([best(2001, 'a', 100_000), best(2002, 'a', 120_000)])).toEqual([]);
  });
});

/** A lap of `length` metres at constant speed, flat out for the first half. */
function lap(length: number, ms: number, speed: number): LapTel {
  const d = Array.from({ length: length / 10 + 1 }, (_, i) => i * 10);
  const fill = (v: number) => d.map(() => v);
  return {
    key: 'X:1', driver: 'X', lap: 1, d, t: d.map((x) => (x / length) * ms), speed: fill(speed),
    throttle: d.map((x) => (x <= length / 2 ? 100 : 40)), brake: fill(0), gear: fill(7), rpm: fill(11000), x: d, y: fill(0),
  };
}

describe('compareByShare', () => {
  it('splits the time difference between full throttle and the rest', () => {
    const out = compareByShare(lap(1000, 60_000, 300), lap(1010, 63_000, 290));
    expect(out.flat + out.rest).toBeCloseTo(3000);
    expect(out.flat).toBeCloseTo(1500, -2);
    expect(out.topA).toBe(300);
    expect(out.topB).toBe(290);
    expect(out.speeds).toHaveLength(500);
  });
});
