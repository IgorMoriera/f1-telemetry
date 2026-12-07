// Telemetry data structures and the pure maths used by the charts (delta, mini-sectors, corner metrics).

export interface LapTel {
  key: string; // "NOR:18"
  driver: string;
  lap: number;
  d: number[]; // metres, 10 m grid
  t: number[]; // elapsed ms
  speed: number[];
  throttle: number[];
  brake: number[];
  gear: number[];
  rpm: number[];
  x: number[];
  y: number[];
}

/** Group flat Parquet rows (sorted by driver, lap, d_m) into one LapTel per lap. */
export function groupRows(rows: Record<string, unknown>[]): LapTel[] {
  const laps = new Map<string, LapTel>();
  for (const r of rows) {
    const key = `${r.driver}:${r.lap}`;
    let l = laps.get(key);
    if (!l) {
      l = { key, driver: String(r.driver), lap: Number(r.lap), d: [], t: [], speed: [], throttle: [], brake: [], gear: [], rpm: [], x: [], y: [] };
      laps.set(key, l);
    }
    l.d.push(Number(r.d_m));
    l.t.push(Number(r.t_ms));
    l.speed.push(Number(r.speed_kph));
    l.throttle.push(Number(r.throttle));
    l.brake.push(Number(r.brake));
    l.gear.push(Number(r.gear));
    l.rpm.push(Number(r.rpm));
    l.x.push(Number(r.x));
    l.y.push(Number(r.y));
  }
  return [...laps.values()];
}

/** Time delta (ms) of `lap` against `ref` at every distance of `ref`'s grid. Both laps share the 10 m grid. */
export function deltaSeries(ref: LapTel, lap: LapTel): number[] {
  const n = Math.min(ref.d.length, lap.d.length);
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = lap.t[i] - ref.t[i];
  return out;
}

export interface MiniSector { index: number; from: number; to: number; winner: string | null; times: Record<string, number> }

/** Split the lap into `n` equal-distance mini-sectors and find the fastest lap through each. */
export function miniSectors(laps: LapTel[], n = 25): MiniSector[] {
  if (!laps.length) return [];
  const len = Math.min(...laps.map((l) => l.d[l.d.length - 1]));
  const out: MiniSector[] = [];
  for (let i = 0; i < n; i++) {
    const from = (len * i) / n;
    const to = (len * (i + 1)) / n;
    const times: Record<string, number> = {};
    let best: string | null = null;
    for (const l of laps) {
      const dt = timeAt(l, to) - timeAt(l, from);
      times[l.key] = dt;
      if (best === null || dt < times[best]) best = l.key;
    }
    out.push({ index: i, from, to, winner: best, times });
  }
  return out;
}

/** Linear interpolation of elapsed time at distance `d`. */
export function timeAt(l: LapTel, d: number): number {
  return interp(l.d, l.t, d);
}

export function interp(xs: number[], ys: number[], x: number): number {
  if (x <= xs[0]) return ys[0];
  if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
  // Grid is regular (10 m), so a direct index is exact and O(1).
  const step = xs[1] - xs[0];
  const i = Math.min(xs.length - 2, Math.floor((x - xs[0]) / step));
  const f = (x - xs[i]) / (xs[i + 1] - xs[i]);
  return ys[i] + f * (ys[i + 1] - ys[i]);
}

export interface CornerMetric {
  n: number; d_m: number; minSpeed: number; brakeAt: number | null; exitSpeed: number; dt: number | null;
}

/** Metrics of a lap through one corner (braking point, minimum speed, exit speed, time vs the reference lap). */
export function cornerMetric(l: LapTel, corner: { n: number; d_m: number }, ref?: LapTel): CornerMetric {
  const lo = Math.max(0, corner.d_m - 60);
  const hi = corner.d_m + 60;
  let minSpeed = Infinity;
  for (let i = 0; i < l.d.length; i++) if (l.d[i] >= lo && l.d[i] <= hi) minSpeed = Math.min(minSpeed, l.speed[i]);
  let brakeAt: number | null = null;
  for (let i = 0; i < l.d.length; i++) {
    if (l.d[i] >= corner.d_m - 300 && l.d[i] <= corner.d_m && l.brake[i] === 1) {
      brakeAt = l.d[i];
      break;
    }
  }
  const exitSpeed = interp(l.d, l.speed, corner.d_m + 100);
  let dt: number | null = null;
  if (ref && ref !== l) {
    const a = corner.d_m - 50;
    const b = corner.d_m + 100;
    dt = timeAt(l, b) - timeAt(l, a) - (timeAt(ref, b) - timeAt(ref, a));
  }
  return { n: corner.n, d_m: corner.d_m, minSpeed: Number.isFinite(minSpeed) ? minSpeed : NaN, brakeAt, exitSpeed, dt };
}

/** Nearest grid index for distance d. */
export const indexAt = (l: LapTel, d: number): number => Math.max(0, Math.min(l.d.length - 1, Math.round((d - l.d[0]) / (l.d[1] - l.d[0]))));
