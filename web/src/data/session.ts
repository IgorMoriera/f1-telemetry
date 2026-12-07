// Loading of one session's tables (laps, results, stints, pit stops) and telemetry through DuckDB-WASM.
import { fetchJson } from './api';
import { parquet, query } from './duck';
import { deriveResults } from '../lib/results';
import { groupRows, type LapTel } from '../lib/telemetry';

export interface SessionInfo {
  id: string; y: number; r: number; t: string; gp: string; c: string; tel: boolean; p?: string; len: number | null;
}
export interface LapRow {
  driver: string; driver_number: number; team_id: string | null; lap: number; lap_ms: number | null;
  s1_ms: number | null; s2_ms: number | null; s3_ms: number | null; st_kph: number | null;
  is_pit_out: boolean; is_pit_in: boolean; stint: number | null; compound: string | null; tyre_age: number | null;
  track_status: string; position: number | null; gap_ahead_ms: number | null; is_clean_air: boolean | null;
  is_valid: boolean; quality_flags: string;
}
export interface DriverRow { driver: string; driver_number: number; full_name: string; team_name: string; team_id: string | null; team_colour: string | null }
export interface ResultRow { position: number | null; driver: string; team_id: string | null; laps: number | null; points: number | null; dnf: boolean; dns: boolean; dsq: boolean; duration_ms: number | null; gap_ms: number | null; q1_ms: number | null; q2_ms: number | null; q3_ms: number | null }
export interface StintRow { driver: string; stint: number; lap_start: number; lap_end: number; compound: string | null; tyre_age_start: number | null }
export interface PitRow { driver: string; lap: number; lane_ms: number | null; stop_ms: number | null }

export const getSessions = () => fetchJson<{ sessions: SessionInfo[] }>('hot/sessions.json').then((d) => d.sessions);

const safe = (s: string) => s.replace(/[^A-Za-z0-9_-]/g, '');

export interface SessionData {
  laps: LapRow[]; drivers: DriverRow[]; results: ResultRow[]; stints: StintRow[]; pit: PitRow[];
}

/** Load every light table of a session in parallel (only the rows of that session are fetched). */
export async function loadSession(s: SessionInfo): Promise<SessionData> {
  const id = safe(s.id);
  const t = async (name: string) => `${await parquet(`sessions/${name}/${s.y}.parquet`)}`;
  const [laps, drivers, results, stints, pit] = await Promise.all([
    t('laps').then((f) => query<LapRow>(`SELECT driver, driver_number, team_id, lap, lap_ms, s1_ms, s2_ms, s3_ms, st_kph, is_pit_out, is_pit_in, stint, compound, tyre_age, track_status, position, gap_ahead_ms, is_clean_air, is_valid, quality_flags FROM ${f} WHERE session_id='${id}' ORDER BY driver, lap`)),
    t('drivers').then((f) => query<DriverRow>(`SELECT driver, driver_number, full_name, team_name, team_id, team_colour FROM ${f} WHERE session_id='${id}' ORDER BY driver_number`)),
    // Results exist from 2023 (OpenF1); older seasons have laps only, so `null` means "derive them from the laps".
    t('results')
      .then((f) => query<ResultRow>(`SELECT position, driver, team_id, laps, points, dnf, dns, dsq, duration_ms, gap_ms, q1_ms, q2_ms, q3_ms FROM ${f} WHERE session_id='${id}' ORDER BY position NULLS LAST`))
      .catch(() => null),
    t('stints').then((f) => query<StintRow>(`SELECT driver, stint, lap_start, lap_end, compound, tyre_age_start FROM ${f} WHERE session_id='${id}' ORDER BY driver, stint`)),
    t('pit').then((f) => query<PitRow>(`SELECT driver, lap, lane_ms, stop_ms FROM ${f} WHERE session_id='${id}' ORDER BY lap`)),
  ]);
  return { laps, drivers, results: results ?? deriveResults(laps, s.t), stints, pit };
}

/** Load aligned telemetry for specific laps of a session ("NOR:18"). */
export async function loadTelemetry(path: string, keys: string[]): Promise<LapTel[]> {
  if (!keys.length) return [];
  const f = await parquet(path);
  const where = keys
    .map((k) => {
      const [d, l] = k.split(':');
      return `(driver='${safe(d)}' AND lap=${Number(l)})`;
    })
    .join(' OR ');
  const rows = await query(`SELECT driver, lap, d_m, t_ms, speed_kph, throttle, brake, gear, rpm, x, y FROM ${f} WHERE ${where} ORDER BY driver, lap, d_m`);
  return groupRows(rows);
}

/** Laps that have telemetry in a file (lets the UI mark clickable dots). */
export async function telemetryLapIndex(path: string): Promise<Set<string>> {
  const f = await parquet(path);
  const rows = await query<{ driver: string; lap: number }>(`SELECT DISTINCT driver, lap FROM ${f}`);
  return new Set(rows.map((r) => `${r.driver}:${r.lap}`));
}
