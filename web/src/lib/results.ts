// Result rows built from lap data, for sessions that have no `sessions/results` table.
// OpenF1 (2023 onwards) publishes results; the 2018-2022 archive only has laps, so the table is derived here.
import type { LapRow, ResultRow } from '../data/session';

const RACE_TYPES = new Set(['R', 'S']);

/**
 * Order drivers the way a viewer expects and fill the fields the charts use.
 * Races: most laps first, then the position shown on the driver's last lap.
 * Qualifying and practice: fastest valid lap first (`duration_ms` is that lap, `gap_ms` the gap to the best).
 * Points, retirements and per-round qualifying times are not known from laps, so they stay empty.
 */
export function deriveResults(laps: LapRow[], sessionType: string): ResultRow[] {
  const byDriver = new Map<string, LapRow[]>();
  for (const l of laps) {
    const list = byDriver.get(l.driver);
    if (list) list.push(l);
    else byDriver.set(l.driver, [l]);
  }

  const rows = [...byDriver.entries()].map(([driver, ls]) => {
    const completed = ls.reduce((m, l) => Math.max(m, l.lap), 0);
    const last = ls.find((l) => l.lap === completed);
    const valid = ls.filter((l) => l.lap_ms != null && l.is_valid).map((l) => l.lap_ms as number);
    return {
      driver,
      team_id: ls[0].team_id,
      completed,
      lastPos: last?.position ?? null,
      best: valid.length ? Math.min(...valid) : null,
    };
  });

  const asRace = RACE_TYPES.has(sessionType);
  rows.sort((a, b) => {
    if (asRace) {
      if (a.completed !== b.completed) return b.completed - a.completed;
      if (a.lastPos !== b.lastPos) return (a.lastPos ?? 99) - (b.lastPos ?? 99);
    } else if (a.best !== b.best) {
      return (a.best ?? Infinity) - (b.best ?? Infinity);
    }
    return a.driver.localeCompare(b.driver);
  });

  const fastest = rows.reduce<number | null>((m, r) => (r.best != null && (m == null || r.best < m) ? r.best : m), null);
  return rows.map((r, i) => ({
    position: asRace || r.best != null ? i + 1 : null,
    driver: r.driver,
    team_id: r.team_id,
    laps: r.completed,
    points: null,
    dnf: false,
    dns: false,
    dsq: false,
    duration_ms: asRace ? null : r.best,
    gap_ms: !asRace && r.best != null && fastest != null ? r.best - fastest : null,
    q1_ms: null,
    q2_ms: null,
    q3_ms: null,
  }));
}
