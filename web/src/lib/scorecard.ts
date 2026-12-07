// Team scorecard maths: standardise every metric across the teams of a season and combine them with weights.
// Kept free of React and of the data layer so it can be unit-tested and reused (e.g. by a future Python port).
import { mean, std } from './stats';

export interface MetricDef {
  key: string;
  label: string;
  unit: string;
  /** Which direction is good. "low" metrics are flipped so that a higher z-score is always better. */
  better: 'high' | 'low';
  /** Default weight on the 0–5 slider. */
  weight: number;
  digits: number;
  help: string;
}

export const METRICS: MetricDef[] = [
  { key: 'race_pace', label: 'Race pace', unit: '% off the fastest team', better: 'low', weight: 3, digits: 2, help: 'Median lap time in clean air on representative laps, compared with the fastest team of that race, averaged over the races. Only available where lap data exists (2018 onwards).' },
  { key: 'quali_gap', label: 'Qualifying pace', unit: '% off pole', better: 'low', weight: 3, digits: 2, help: 'Best qualifying lap of the team in each race compared with the pole lap, averaged over the season.' },
  { key: 'points_per_race', label: 'Points per race', unit: 'pts', better: 'high', weight: 2, digits: 1, help: 'Championship points scored in Grand Prix races (sprint points excluded) divided by the number of races entered.' },
  { key: 'points_finish', label: 'Points finishes', unit: '% of starts', better: 'high', weight: 1, digits: 0, help: 'Share of race starts that ended in the points zone (top 10): a measure of both cars delivering.' },
  { key: 'mech_rate', label: 'Reliability', unit: '% mechanical DNFs', better: 'low', weight: 2, digits: 1, help: 'Share of race starts that ended with a mechanical retirement. Lower is better.' },
  { key: 'pit_s', label: 'Pit stops', unit: 's median', better: 'low', weight: 1, digits: 2, help: 'Median time in the pit lane (entry to exit) over all the stops of the team. Includes strategy-driven differences such as stop type.' },
  { key: 'gained', label: 'Race craft', unit: 'places gained', better: 'high', weight: 1, digits: 2, help: 'Average of grid position minus finishing position for classified cars: how many places a car typically gains during a race.' },
];

/** One team-season: identifiers plus one numeric (or missing) value per metric key. */
export interface TeamMetrics {
  team_id: string;
  races: number;
  [metric: string]: number | string | null;
}

const num = (v: number | string | null | undefined): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export interface Scored {
  team_id: string;
  raw: Record<string, number | null>;
  /** Standardised, "higher is better" score per metric; null when the metric is unavailable. */
  z: Record<string, number | null>;
  /** Weighted mean of the available z-scores; null when no metric is available. */
  tpi: number | null;
}

/** Minimum number of teams with a value before a metric is standardised (a z-score of 2 teams is meaningless). */
export const MIN_TEAMS = 4;

export function scoreTeams(rows: TeamMetrics[], weights: Record<string, number>, metrics: MetricDef[] = METRICS): Scored[] {
  const stats = new Map<string, { m: number; s: number } | null>();
  for (const def of metrics) {
    const vals = rows.map((r) => num(r[def.key])).filter((v): v is number => v != null);
    stats.set(def.key, vals.length >= MIN_TEAMS ? { m: mean(vals), s: std(vals) } : null);
  }
  const out = rows.map((r) => {
    const z: Record<string, number | null> = {};
    const raw: Record<string, number | null> = {};
    let sum = 0;
    let den = 0;
    for (const def of metrics) {
      const v = num(r[def.key]);
      const st = stats.get(def.key);
      raw[def.key] = v;
      if (v == null || !st) {
        z[def.key] = null;
        continue;
      }
      const base = st.s > 0 ? (v - st.m) / st.s : 0;
      z[def.key] = def.better === 'low' ? -base : base;
      const w = weights[def.key] ?? def.weight;
      sum += w * (z[def.key] as number);
      den += w;
    }
    return { team_id: r.team_id, raw, z, tpi: den > 0 ? sum / den : null };
  });
  return out.sort((a, b) => (b.tpi ?? -Infinity) - (a.tpi ?? -Infinity));
}
