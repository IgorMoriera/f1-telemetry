import { describe, expect, it } from 'vitest';
import { eloRatings, mean, median, seasonEnd, std, wilson, zscores } from './stats';

describe('basic statistics', () => {
  it('mean and median', () => {
    expect(mean([1, 2, 3, 4])).toBe(2.5);
    expect(mean([])).toBeNaN();
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNaN();
  });

  it('population standard deviation', () => {
    expect(std([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2, 10);
    expect(std([42])).toBe(0);
  });

  it('z-scores have mean 0 and unit deviation; a constant set gives zeros', () => {
    const z = zscores([10, 20, 30, 40]);
    expect(mean(z)).toBeCloseTo(0, 10);
    expect(std(z)).toBeCloseTo(1, 10);
    expect(zscores([7, 7, 7])).toEqual([0, 0, 0]);
  });
});

describe('Wilson interval', () => {
  it('contains the observed proportion and stays inside [0, 1]', () => {
    const w = wilson(7, 10);
    expect(w.p).toBeCloseTo(0.7);
    expect(w.lo).toBeLessThan(0.7);
    expect(w.hi).toBeGreaterThan(0.7);
    expect(w.lo).toBeGreaterThanOrEqual(0);
    expect(w.hi).toBeLessThanOrEqual(1);
  });

  it('is informative at the extremes, where the normal approximation collapses', () => {
    const none = wilson(0, 20);
    expect(none.lo).toBe(0);
    expect(none.hi).toBeGreaterThan(0.05);
    const all = wilson(20, 20);
    expect(all.hi).toBe(1);
    expect(all.lo).toBeLessThan(0.95);
  });

  it('narrows as the sample grows', () => {
    const small = wilson(5, 10);
    const large = wilson(500, 1000);
    expect(large.hi - large.lo).toBeLessThan(small.hi - small.lo);
  });

  it('has no answer without data', () => {
    expect(wilson(0, 0).p).toBeNaN();
  });
});

describe('pairwise Elo', () => {
  const race = (round: number, ids: string[]) => ({ year: 2026, round, order: ids.map((id, i) => ({ id, tier: i + 1 })) });

  it('rewards the driver who keeps winning and is zero-sum', () => {
    const history = eloRatings([race(1, ['A', 'B', 'C']), race(2, ['A', 'B', 'C']), race(3, ['A', 'B', 'C'])]);
    const last = (id: string) => history.get(id)!.at(-1)!.rating;
    expect(last('A')).toBeGreaterThan(last('B'));
    expect(last('B')).toBeGreaterThan(last('C'));
    expect(last('A') + last('B') + last('C')).toBeCloseTo(4500, 8);
  });

  it('records one point per race and driver, in chronological order', () => {
    const history = eloRatings([race(2, ['B', 'A']), race(1, ['A', 'B'])]); // given out of order on purpose
    expect(history.get('A')!.map((p) => p.round)).toEqual([1, 2]);
  });

  it('leaves equal-rated drivers unchanged when they are tied', () => {
    const tied = { year: 2026, round: 1, order: [{ id: 'A', tier: 1000 }, { id: 'B', tier: 1000 }] };
    const history = eloRatings([tied]);
    expect(history.get('A')![0].rating).toBe(1500);
    expect(history.get('B')![0].rating).toBe(1500);
  });

  it('limits what one race can move a rating, whatever the field size', () => {
    const ids = Array.from({ length: 20 }, (_, i) => `D${i}`);
    const history = eloRatings([race(1, ids)]);
    for (const id of ids) expect(Math.abs(history.get(id)![0].rating - 1500)).toBeLessThanOrEqual(32);
  });

  it('keeps the last rating of every season', () => {
    const points = [
      { year: 2025, round: 1, rating: 1510 },
      { year: 2025, round: 2, rating: 1520 },
      { year: 2026, round: 1, rating: 1490 },
    ];
    expect([...seasonEnd(points).entries()]).toEqual([[2025, 1520], [2026, 1490]]);
  });
});
