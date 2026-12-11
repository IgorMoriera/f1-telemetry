import { describe, expect, it } from 'vitest';
import { alignToCorners, backToTheLine, cornerMetric, deltaSeries, fromTheLine, groupRows, indexAt, interp, lineUp, miniSectors, slowPoints, timeAt, type LapTel } from './telemetry';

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

describe('fromTheLine', () => {
  it('starts the lap on the line and keeps the lap time', () => {
    // 360 km/h is 100 m/s: a first sample taken 200 ms into the lap was really 20 m past the line.
    const stored = lap('NOR', 1, 98, 360);
    stored.t = stored.t.map((t) => t + 200);
    const fixed = fromTheLine(stored);
    expect(fixed.t[0]).toBe(0);
    expect(fixed.t[50]).toBeCloseTo(5000);
    expect(fixed.t[100]).toBeCloseTo(10000);
  });

  it('leaves a lap that already starts on the line alone', () => {
    const l = lap('NOR', 1, 100);
    expect(fromTheLine(l)).toBe(l);
  });
});

describe('alignToCorners', () => {
  /** A 1 km lap with one slow corner, recorded as being at `apex` metres. */
  const cornerAt = (apex: number): LapTel => {
    const l = lap('NOR', 1, 100);
    return { ...l, speed: l.d.map((x) => 100 + Math.min(200, Math.abs(x - apex) * 2)) };
  };

  it('finds the corner from the speed', () => {
    expect(slowPoints(cornerAt(400))).toEqual([400]);
  });

  it('puts the corner of every lap in the same place and keeps start and end', () => {
    const [a, b] = alignToCorners([cornerAt(400), cornerAt(480)]);
    expect(slowPoints(a)).toEqual([440]);
    expect(slowPoints(b)).toEqual([440]);
    expect(b.t[0]).toBe(0);
    expect(b.t[100]).toBe(10000);
    // The time recorded at the corner moves with it.
    expect(b.t[44]).toBeCloseTo(4800);
  });
});

describe('backToTheLine', () => {
  /** 1 km at 100 m/s with one slow corner at 500 m; the data begins `late` metres after the line. */
  const cut = (late: number, mapLate = late): LapTel => {
    const l = lap('NOR', 1, 100);
    return {
      ...l,
      speed: l.d.map((x) => 360 - Math.max(0, 100 - Math.abs(x + late - 500))),
      x: l.d.map((x) => (x + mapLate) * 10),
    };
  };

  it('moves a lap that begins late back to the line', () => {
    const [a, b, c] = backToTheLine([cut(0), cut(0), cut(60)]);
    expect(slowPoints(c, 40)).toEqual(slowPoints(a, 40));
    expect(b.t[50]).toBe(a.t[50]);
    // Half a kilometre takes five seconds again, and the lap time is unchanged.
    expect(c.t[50]).toBeCloseTo(a.t[50], -1);
    expect(c.t[100]).toBeCloseTo(a.t[100]);
  });

  it('leaves a lap alone when only its position signal is off', () => {
    const odd = cut(0, 60);
    expect(backToTheLine([cut(0), cut(0), odd])[2]).toBe(odd);
  });
});

describe('lineUp', () => {
  const quick = (driver: string, apex: number, pace = 100): LapTel => {
    const l = lap(driver, 1, pace);
    return { ...l, speed: l.d.map((x) => 100 + Math.min(200, Math.abs(x - apex) * 2)), x: l.d.map((x) => x * 10) };
  };

  it('returns the laps asked for, in the same order, with their corners lined up', () => {
    const [b, a] = lineUp([quick('BBB', 480), quick('AAA', 400)]);
    expect([b.driver, a.driver]).toEqual(['BBB', 'AAA']);
    expect(slowPoints(a)).toEqual(slowPoints(b));
  });

  it('checks a single lap against the yardstick without returning it', () => {
    const out = lineUp([quick('NOR', 480)], [quick('AAA', 400), quick('BBB', 400)]);
    expect(out.map((l) => l.driver)).toEqual(['NOR']);
    expect(slowPoints(out[0])).toEqual([400]);
  });

  it('leaves the distances of a much slower lap alone', () => {
    const slow = quick('SC', 480, 200);
    expect(slowPoints(lineUp([slow], [quick('AAA', 400), quick('BBB', 400)])[0])).toEqual([480]);
  });
});

