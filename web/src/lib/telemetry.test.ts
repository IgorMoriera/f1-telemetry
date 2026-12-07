import { describe, expect, it } from 'vitest';
import { cornerMetric, deltaSeries, groupRows, indexAt, interp, miniSectors, timeAt, type LapTel } from './telemetry';

/** A 1 km lap on the 10 m grid driven at a constant pace: `msPer10m` milliseconds per grid step. */
function lap(driver: string, lapNo: number, msPer10m: number, speed = 200): LapTel {
  const n = 101;
  const d = Array.from({ length: n }, (_, i) => i * 10);
  const fill = (v: number) => new Array<number>(n).fill(v);
  return {
    key: `${driver}:${lapNo}`, driver, lap: lapNo, d, t: d.map((_, i) => i * msPer10m),
    speed: fill(speed), throttle: fill(100), brake: fill(0), gear: fill(7), rpm: fill(11000), x: d, y: fill(0),
  };
}

describe('telemetry helpers', () => {
  it('interpolates linearly and clamps outside the grid', () => {
    const xs = [0, 10, 20];
    const ys = [0, 100, 300];
    expect(interp(xs, ys, 5)).toBe(50);
    expect(interp(xs, ys, 15)).toBe(200);
    expect(interp(xs, ys, -5)).toBe(0);
    expect(interp(xs, ys, 99)).toBe(300);
  });

  it('finds the elapsed time at a distance and the nearest grid index', () => {
    const l = lap('VER', 1, 300);
    expect(timeAt(l, 505)).toBeCloseTo(50.5 * 300, 6);
    expect(indexAt(l, 504)).toBe(50);
    expect(indexAt(l, -100)).toBe(0);
    expect(indexAt(l, 5000)).toBe(100);
  });

  it('groups flat rows into one lap per driver and lap number', () => {
    const rows = [
      { driver: 'VER', lap: 3, d_m: 0, t_ms: 0, speed_kph: 100, throttle: 100, brake: 0, gear: 5, rpm: 9000, x: 1, y: 2 },
      { driver: 'VER', lap: 3, d_m: 10, t_ms: 150, speed_kph: 110, throttle: 100, brake: 0, gear: 5, rpm: 9100, x: 3, y: 4 },
      { driver: 'NOR', lap: 3, d_m: 0, t_ms: 0, speed_kph: 90, throttle: 80, brake: 1, gear: 4, rpm: 8000, x: 5, y: 6 },
    ];
    const laps = groupRows(rows);
    expect(laps.map((l) => l.key)).toEqual(['VER:3', 'NOR:3']);
    expect(laps[0].d).toEqual([0, 10]);
    expect(laps[0].speed).toEqual([100, 110]);
    expect(laps[1].brake).toEqual([1]);
  });

  it('computes the time delta against a reference lap', () => {
    const ref = lap('VER', 1, 300);
    const slower = lap('NOR', 1, 301); // 1 ms slower every 10 m
    const delta = deltaSeries(ref, slower);
    expect(delta[0]).toBe(0);
    expect(delta[100]).toBe(100); // 100 ms slower after a kilometre
    expect(deltaSeries(ref, ref).every((v) => v === 0)).toBe(true);
  });

  it('names the faster lap as the winner of every mini-sector', () => {
    const fast = lap('VER', 1, 300);
    const slow = lap('NOR', 1, 305);
    const sectors = miniSectors([slow, fast], 10);
    expect(sectors).toHaveLength(10);
    expect(sectors.every((s) => s.winner === 'VER:1')).toBe(true);
    expect(sectors[0].times['VER:1']).toBeCloseTo(100 * 30, 6); // 100 m = ten grid steps of 300 ms
    expect(miniSectors([], 10)).toEqual([]);
  });

  it('measures a corner: minimum speed, braking point, exit speed and the time lost to the reference', () => {
    const ref = lap('VER', 1, 300);
    const l = lap('NOR', 1, 302);
    // A corner at 500 m: the car brakes from 400 m and is slowest at the apex.
    l.d.forEach((d, i) => {
      if (d >= 400 && d <= 500) l.brake[i] = 1;
      l.speed[i] = 200 - Math.max(0, 100 - Math.abs(d - 500));
    });
    const m = cornerMetric(l, { n: 5, d_m: 500 }, ref);
    expect(m.n).toBe(5);
    expect(m.minSpeed).toBe(100);
    expect(m.brakeAt).toBe(400);
    expect(m.exitSpeed).toBeGreaterThan(m.minSpeed);
    expect(m.dt).toBeCloseTo(15 * 2, 6); // 15 grid steps (-50 m ... +100 m), 2 ms slower in each
    expect(cornerMetric(ref, { n: 5, d_m: 500 }, ref).dt).toBeNull(); // no delta against itself
  });
});
