// SQL fragments used by more than one Statistics section.
import { ident } from '../../data/views';

/**
 * A car that took the start. The results table also lists drivers who failed to qualify, were excluded
 * beforehand or did not practise.
 */
export const started = (alias = ''): string => `${alias}status_class <> 'dns' AND ${alias}position_text NOT IN ('EX', 'DNP')`;

/** `'a', 'b'` for an IN (...) list of ids taken from the address bar. */
export const idList = (ids: string[]): string => ids.map((v) => `'${ident(v)}'`).join(', ') || "''";

/**
 * Qualifying gap of each driver to the team-mate in the same race, in percent (negative = faster). The two are
 * compared in the last part of qualifying both took part in, so a driver is not punished for the track
 * getting faster later on. Gaps above 5% (crashes, rain, mechanical trouble) are left out.
 */
export const teammateGap = (drivers: string): string => `SELECT race_id, driver_id, avg(gap) AS gap FROM (
    SELECT a.race_id, a.driver_id, CASE
      WHEN a.q3_ms IS NOT NULL AND b.q3_ms IS NOT NULL THEN 100.0 * (a.q3_ms - b.q3_ms) / b.q3_ms
      WHEN a.q2_ms IS NOT NULL AND b.q2_ms IS NOT NULL THEN 100.0 * (a.q2_ms - b.q2_ms) / b.q2_ms
      WHEN a.q1_ms IS NOT NULL AND b.q1_ms IS NOT NULL THEN 100.0 * (a.q1_ms - b.q1_ms) / b.q1_ms
      ELSE 100.0 * (a.best_ms - b.best_ms) / b.best_ms END AS gap
    FROM qualifying a JOIN qualifying b
      ON b.race_id = a.race_id AND b.session = a.session AND b.team_id = a.team_id AND b.driver_id <> a.driver_id
    WHERE a.session = 'Q' AND a.driver_id IN (${drivers})
  ) WHERE abs(gap) <= 5 GROUP BY race_id, driver_id`;
