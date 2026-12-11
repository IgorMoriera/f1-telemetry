// The best qualifying laps of one session, with their telemetry (2018 onwards).
import { parquet, query } from '../../data/duck';
import { driverName, type Dims } from '../../data/dims';
import { loadTelemetry, telemetryLapIndex, type SessionInfo } from '../../data/session';
import { driverIdByCode } from '../../lib/drivers';
import { lineUp, type LapTel } from '../../lib/telemetry';

export interface BestLap { code: string; name: string; team: string | null; driverId: string | null; lapMs: number; sectors: (number | null)[]; tel: LapTel }

/** The best lap of each driver, fastest first; `count` keeps only that many drivers. */
export async function bestQualifyingLaps(dims: Dims, s: SessionInfo, count = 100): Promise<BestLap[]> {
  const id = s.id.replace(/[^A-Za-z0-9_-]/g, '');
  const lapsFile = await parquet(`sessions/laps/${s.y}.parquet`);
  const driversFile = await parquet(`sessions/drivers/${s.y}.parquet`);
  const [rows, names, withTelemetry] = await Promise.all([
    query<{ driver: string; team_id: string | null; lap: number; lap_ms: number; s1_ms: number | null; s2_ms: number | null; s3_ms: number | null }>(
      `SELECT driver, team_id, lap, lap_ms, s1_ms, s2_ms, s3_ms FROM ${lapsFile}
WHERE session_id = '${id}' AND lap_ms IS NOT NULL AND NOT coalesce(deleted_by_stewards, false) AND NOT is_pit_in AND NOT is_pit_out ORDER BY lap_ms`,
    ),
    query<{ driver: string; full_name: string }>(`SELECT driver, full_name FROM ${driversFile} WHERE session_id = '${id}'`),
    telemetryLapIndex(s.p!),
  ]);
  // Everyone's best lap is read even when only a few are asked for: comparing them is how a badly cut lap is spotted,
  // and it is what the Analysis page does, so both show the same figures.
  const best = new Map<string, (typeof rows)[number]>();
  for (const r of rows) if (!best.has(r.driver) && withTelemetry.has(`${r.driver}:${r.lap}`)) best.set(r.driver, r);
  const telemetry = await loadTelemetry(s.p!, [...best.values()].map((r) => `${r.driver}:${r.lap}`));
  const lined = lineUp(telemetry.filter((t) => t.d.length > 1));
  return [...best.values()].slice(0, count).flatMap((r) => {
    const tel = lined.find((t) => t.key === `${r.driver}:${r.lap}`);
    if (!tel) return [];
    const full = names.find((n) => n.driver === r.driver)?.full_name;
    const driverId = driverIdByCode(dims, r.driver, full);
    return [{ code: r.driver, name: driverId ? driverName(dims, driverId) : (full ?? r.driver), team: r.team_id, driverId, lapMs: r.lap_ms, sectors: [r.s1_ms, r.s2_ms, r.s3_ms], tel }];
  });
}
