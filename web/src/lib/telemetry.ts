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

/**
 * In the files the first sample of a lap sits at 0 m, although it was taken up to a few tenths of a second after
 * the line, so two laps can start some 20 m apart. This moves a lap back onto the line: 0 m is 0 ms, and the end of
 * the lap stays where it was.
 */
export function fromTheLine(l: LapTel): LapTel {
  const end = l.d[l.d.length - 1];
  const offset = ((l.speed[0] / 3.6) * l.t[0]) / 1000;
  if (!(offset > 0) || offset >= end / 10) return l;
  // For every grid point, the distance in the stored lap where the car really was there.
  const stored = l.d.map((x) => ((x - offset) * end) / (end - offset));
  const moved = resample(l, stored);
  return { ...moved, t: moved.t.map((t, i) => (l.d[i] < offset ? (l.t[0] * l.d[i]) / offset : t)) };
}

/**
 * Now and then the data of a lap is cut a second early or late: it has the right length but does not begin at the
 * line. All laps of a session cross the line at the same spot on the map, so a lap that begins somewhere else is moved
 * back, with its clock. The corners have to agree (they show up early when a lap starts late), so a lap that only has a
 * bad position signal is left alone. Needs three or more laps of the same session; `x` and `y` are in decimetres.
 */
export function backToTheLine(laps: LapTel[], tolerance = 30): LapTel[] {
  if (laps.length < 3) return laps;
  const ref = laps[0];
  const k = Math.min(5, ref.d.length - 1);
  const length = Math.hypot(ref.x[k] - ref.x[0], ref.y[k] - ref.y[0]);
  if (!length) return laps;
  const ux = (ref.x[k] - ref.x[0]) / length;
  const uy = (ref.y[k] - ref.y[0]) / length;
  // Where each lap says the line is, measured along the start straight.
  const lines = laps.map((l) => (l.x[0] * ux + l.y[0] * uy) / 10 - ((l.speed[0] / 3.6) * l.t[0]) / 1000);
  const line = middle(lines);
  const { found, typical } = landmarks(laps);
  const corners = found.map((f) => {
    const apart = f.flatMap((at, c) => (at == null ? [] : [at - typical[c]]));
    return apart.length ? middle(apart) : 0;
  });
  return laps.map((l, i) => {
    const shift = lines[i] - line;
    if (!(Math.abs(shift) >= tolerance && Math.abs(shift) <= 200 && -corners[i] / shift >= 0.5 && l.speed[0] > 0)) return l;
    const late = (shift / (l.speed[0] / 3.6)) * 1000;
    const end = l.d[l.d.length - 1];
    const total = l.t[l.t.length - 1];
    const moved = resample(l, l.d.map((x) => x - shift));
    // The data covers the lap from `first` to `last`; outside that the clock runs straight to 0 and to the lap time.
    const first = Math.max(0, shift);
    const last = Math.min(end, end + shift);
    const at = (x: number) => interp(l.d, l.t, x - shift) + late;
    const t = l.d.map((x) => {
      if (x < first) return (at(first) * x) / first;
      if (x > last) return at(last) + ((total - at(last)) * (x - last)) / (end - last);
      // A lap that starts late runs past the line, so the small difference left at the end is spread over the lap.
      return shift > 0 ? at(x) + ((total - at(end)) * (x - first)) / (end - first) : at(x);
    });
    return { ...moved, t };
  });
}

/** The lap on its own grid, where grid point `i` takes what the lap had at distance `source[i]`. */
function resample(l: LapTel, source: number[]): LapTel {
  const smooth = (ys: number[]) => source.map((x) => interp(l.d, ys, x));
  const nearest = (ys: number[]) => source.map((x) => ys[indexAt(l, x)]);
  return {
    ...l,
    t: smooth(l.t),
    speed: smooth(l.speed),
    throttle: smooth(l.throttle),
    brake: nearest(l.brake),
    gear: nearest(l.gear),
    rpm: smooth(l.rpm),
    x: smooth(l.x),
    y: smooth(l.y),
  };
}

/** Distances where the car is clearly slowed for a corner: a low point `drop` km/h under the approach, `gap` m apart. */
export function slowPoints(l: LapTel, drop = 50, gap = 200): number[] {
  const step = l.d[1] - l.d[0];
  const near = Math.round(60 / step);
  const far = Math.round(250 / step);
  const found: { d: number; v: number }[] = [];
  for (let i = near; i < l.d.length - near; i++) {
    const v = l.speed[i];
    if (v > Math.min(...l.speed.slice(i - near, i + near + 1))) continue;
    if (Math.max(...l.speed.slice(Math.max(0, i - far), i + 1)) - v >= drop) found.push({ d: l.d[i], v });
  }
  const kept: number[] = [];
  for (const p of found.sort((a, b) => a.v - b.v)) if (kept.every((k) => Math.abs(k - p.d) >= gap)) kept.push(p.d);
  return kept.sort((a, b) => a - b);
}

/**
 * Where `l` has the corner that `ref` has at `d`: the shift, up to `reach` metres, at which the two speed traces fit
 * best from 150 m before to 150 m after. The whole shape is used because the slowest point alone is too vague: in a
 * slow corner the speed stays flat for tens of metres. Null when the best fit is at the edge of the search.
 */
function sameCorner(ref: LapTel, l: LapTel, d: number, reach: number): number | null {
  const at: number[] = [];
  for (let x = d - 150; x <= d + 150; x += 10) at.push(x);
  const centred = (v: number[]) => {
    const average = v.reduce((s, x) => s + x, 0) / v.length;
    return v.map((x) => x - average);
  };
  const wanted = centred(at.map((x) => interp(ref.d, ref.speed, x)));
  let best = 0;
  let misfit = Infinity;
  for (let shift = -reach; shift <= reach; shift += 5) {
    const got = centred(at.map((x) => interp(l.d, l.speed, x + shift)));
    const error = got.reduce((s, v, i) => s + (v - wanted[i]) ** 2, 0);
    if (error < misfit || (error === misfit && Math.abs(shift) < Math.abs(best))) {
      misfit = error;
      best = shift;
    }
  }
  return Math.abs(best) >= reach ? null : d + best;
}

const middle = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2;
};

/** The corners of the first lap: where each lap has them, and where they typically are. */
function landmarks(laps: LapTel[], reach = 140): { found: (number | null)[][]; typical: number[] } {
  const marks = slowPoints(laps[0]);
  const found = laps.map((l) => marks.map((m) => sameCorner(laps[0], l, m, reach)));
  const typical = marks.map((m, k) => {
    const all = found.flatMap((f) => f[k] ?? []);
    return all.length ? middle(all) : m;
  });
  return { found, typical };
}

/**
 * The distance in the files is added up from speed, so a dropped sample can leave one lap up to 100 m out in places,
 * which would show as a car gaining seconds in a single corner. Every car slows down at the same places, so those
 * places are used as landmarks: each lap is stretched between them until its slow points sit where the others have
 * theirs. The first lap given decides which corners count. Start, end and lap time stay as they were.
 */
export function alignToCorners(laps: LapTel[], reach = 140): LapTel[] {
  if (laps.length < 2) return laps;
  const { found, typical } = landmarks(laps, reach);
  return laps.map((l, i) => {
    const end = l.d[l.d.length - 1];
    // Pairs of (where a landmark should be, where this lap has it), kept only while both keep moving forward.
    const want = [0];
    const has = [0];
    found[i].forEach((at, k) => {
      const to = typical[k];
      if (at != null && to > want[want.length - 1] + 60 && at > has[has.length - 1] + 60 && to < end - 60 && at < end - 60) {
        want.push(to);
        has.push(at);
      }
    });
    want.push(end);
    has.push(end);
    let k = 1;
    return resample(l, l.d.map((x) => {
      while (k < want.length - 1 && x > want[k]) k++;
      return has[k - 1] + ((x - want[k - 1]) / (want[k] - want[k - 1])) * (has[k] - has[k - 1]);
    }));
  });
}

const lapMs = (l: LapTel) => l.t[l.t.length - 1];

/**
 * Makes laps of one session comparable: a lap cut late is moved back, every lap starts at 0 on the line and the corners
 * are lined up. `yardstick` holds other quick laps of the same session, so that even a single lap can be checked.
 */
export function lineUp(laps: LapTel[], yardstick: LapTel[] = []): LapTel[] {
  const all = [...new Map([...yardstick, ...laps].map((l) => [l.key, l])).values()]
    .filter((l) => l.d.length > 1)
    .sort((a, b) => lapMs(a) - lapMs(b));
  if (!all.length) return laps;
  const fixed = backToTheLine(all).map(fromTheLine);
  // A slow lap (safety car, pit lane) has no clear corners to line up, so it keeps its own distances.
  const quick = fixed.filter((l) => lapMs(l) <= lapMs(fixed[0]) * 1.15);
  const done = new Map([...fixed, ...alignToCorners(quick)].map((l) => [l.key, l]));
  return laps.map((l) => done.get(l.key) ?? l);
}

