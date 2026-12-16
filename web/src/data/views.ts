// Friendly SQL views over the always-needed Parquet files. The same names are used by the SQL Lab, so the SQL
// behind any chart can be copied into the lab unchanged ("Open in SQL Lab" links).
import { attach, query } from './duck';

export const VIEWS: Record<string, string> = {
  drivers: 'dim/drivers.parquet',
  teams: 'dim/teams.parquet',
  circuits: 'dim/circuits.parquet',
  races: 'dim/races.parquet',
  countries: 'dim/countries.parquet',
  results: 'history/results.parquet',
  qualifying: 'history/qualifying.parquet',
  grid: 'history/grid.parquet',
  practice: 'history/practice.parquet',
  pitstops: 'history/pitstops.parquet',
  fastest_laps: 'history/fastest_laps.parquet',
  standings_drivers: 'history/standings_drivers.parquet',
  standings_constructors: 'history/standings_constructors.parquet',
};

/**
 * `driver_results`: one row per driver per race. Until 1964 a driver could move to a second car during a race,
 * which gives two rows in `results`, so counting those rows would count two starts. The row kept is the best one
 * (a start before a non-start, then the best position), with the points and the pole of all of them.
 */
export const DRIVER_RESULTS = `CREATE OR REPLACE VIEW driver_results AS
SELECT * REPLACE (
  sum(points) OVER (PARTITION BY race_id, session, driver_id) AS points,
  bool_or(pole) OVER (PARTITION BY race_id, session, driver_id) AS pole)
FROM results
QUALIFY row_number() OVER (PARTITION BY race_id, session, driver_id ORDER BY
  coalesce(status_class = 'dns' OR position_text IN ('EX', 'DNP'), false), position NULLS LAST, laps DESC NULLS LAST) = 1`;

let ready: Promise<void> | null = null;

/** Register the files and create the views once per page load. */
export function ensureViews(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      for (const [alias, path] of Object.entries(VIEWS)) await attach(alias, path);
      await query(Object.keys(VIEWS).map((a) => `CREATE OR REPLACE VIEW ${a} AS SELECT * FROM read_parquet('${a}')`).join(';\n'));
      await query(DRIVER_RESULTS);
    })();
    ready.catch(() => {
      ready = null; // allow a retry after a network failure
    });
  }
  return ready;
}

/** Run SQL after the views exist. */
export async function sql<T = Record<string, unknown>>(text: string): Promise<T[]> {
  await ensureViews();
  return query<T>(text);
}

/** Link that opens the SQL Lab pre-filled with a query. */
export const sqlLabLink = (text: string): string => `/query?q=${encodeURIComponent(text)}`;

/** Numbers are interpolated into SQL only after this check, so a crafted URL cannot inject SQL. */
export function int(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`Not a number: ${String(v)}`);
  return Math.trunc(n);
}

/** Identifier-like strings (driver ids, circuit ids) allowed into SQL literals. */
export function ident(v: string): string {
  return v.replace(/[^A-Za-z0-9_-]/g, '');
}
