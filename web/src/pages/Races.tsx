// Races: season calendar with results, and a hub page per race weekend (classifications, FIA documents, charts).
import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { StintsChart, PositionsChart } from '../charts/RaceCharts';
import { ChartCard } from '../components/ChartCard';
import { chartTheme, EChart } from '../components/EChart';
import { FiaPanel } from '../components/FiaDocs';
import { DriverAvatar, Flag, TeamLogo } from '../components/badges';
import { Empty, ErrorBox, PageHeader, Panel, Segmented, Select, Spinner, useAsync } from '../components/ui';
import { driverName, teamColor, teamName, useDims } from '../data/dims';
import { getSessions, loadSession, type SessionInfo } from '../data/session';
import { int, sql, sqlLabLink } from '../data/views';
import { ensureContrast } from '../lib/colors';
import { dateLong, hms, lapTime, pts, secs } from '../lib/format';
import { driverStyles } from '../lib/styles';

export default function Races() {
  const { year, round } = useParams();
  return year && round ? <RaceHub year={int(year)} round={int(round)} /> : <RaceList />;
}

// ---------------------------------------------------------------------------------------------------------------
// Season calendar
// ---------------------------------------------------------------------------------------------------------------

interface CalRow {
  round: number; date: string; gp_name: string; circuit_id: string; iso: string | null; has_sprint: boolean;
  winner: string | null; winner_team: string | null; pole: string | null; fl: string | null;
}

function seasonSql(y: number): string {
  return `SELECT r.round, r.date, r.gp_name, r.circuit_id, r.country_iso2 AS iso, r.has_sprint,
  w.driver_id AS winner, w.team_id AS winner_team, p.driver_id AS pole, f.driver_id AS fl
FROM races r
LEFT JOIN results w ON w.race_id = r.race_id AND w.session = 'R' AND w.position = 1
LEFT JOIN results p ON p.race_id = r.race_id AND p.session = 'R' AND p.pole
LEFT JOIN results f ON f.race_id = r.race_id AND f.session = 'R' AND f.fastest_lap
WHERE r.year = ${y} ORDER BY r.round`;
}

function RaceList() {
  const dims = useDims();
  const [params, setParams] = useSearchParams();
  const latest = dims.years[dims.years.length - 1] ?? new Date().getFullYear();
  const year = int(params.get('y') ?? latest);
  const { data, error, loading } = useAsync(() => sql<CalRow>(seasonSql(year)), [year]);
  const years = [...dims.years].reverse();

  return (
    <>
      <PageHeader
        title="Races"
        subtitle="Every Grand Prix of a season with its winner, pole sitter and fastest lap. Open a race for the full weekend: classification, qualifying, pit stops, charts and the FIA documents."
        right={<Select label="Season" value={year} onChange={(v) => setParams({ y: String(v) })} options={years.map((y) => ({ value: y, label: String(y) }))} />}
      />
      {loading && <Spinner />}
      {error ? <ErrorBox error={error} /> : null}
      {data && (
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted">
                <tr className="text-left">
                  <th className="w-10 py-1.5">Rd</th>
                  <th>Grand Prix</th>
                  <th>Date</th>
                  <th>Winner</th>
                  <th>Pole</th>
                  <th>Fastest lap</th>
                </tr>
              </thead>
              <tbody>
                {data.map((r) => (
                  <tr key={r.round} className="border-t border-line hover:bg-panel2">
                    <td className="num py-2 text-muted">{r.round}</td>
                    <td>
                      <Link to={`/races/${year}/${r.round}`} className="flex items-center gap-2 font-medium hover:text-accent">
                        <Flag iso2={r.iso} />
                        {r.gp_name} Grand Prix
                        {r.has_sprint && <span className="rounded border border-line px-1 text-[10px] font-normal text-muted">Sprint</span>}
                      </Link>
                    </td>
                    <td className="text-muted">{dateLong(r.date)}</td>
                    <td>
                      {r.winner ? (
                        <span className="flex items-center gap-2">
                          <span className="h-4 w-1 rounded" style={{ background: teamColor(dims, r.winner_team) }} />
                          <TeamLogo teamId={r.winner_team} size={16} />
                          {driverName(dims, r.winner)}
                        </span>
                      ) : (
                        <span className="text-muted">–</span>
                      )}
                    </td>
                    <td className="text-muted">{r.pole ? driverName(dims, r.pole) : '–'}</td>
                    <td className="text-muted">{r.fl ? driverName(dims, r.fl) : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted">
            Results from f1db (CC BY 4.0). <Link className="text-accent hover:underline" to={sqlLabLink(seasonSql(year))}>Open this query in the SQL Lab</Link>
          </p>
        </Panel>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Race hub
// ---------------------------------------------------------------------------------------------------------------

interface RaceInfo {
  race_id: number; year: number; round: number; date: string; gp_name: string; official_name: string | null;
  circuit_id: string; circuit_name: string | null; place: string | null; laps: number | null; length_km: number | null;
  iso: string | null; has_sprint: boolean;
}
interface ResRow {
  position: number | null; position_text: string; driver_id: string; team_id: string; driver_number: number | null;
  laps: number | null; time_ms: number | null; gap_ms: number | null; points: number | null; grid: number | null;
  fastest_lap: boolean; reason_retired: string | null; status_class: string; grid_penalty: string | null;
}
interface QualiRow { position: number | null; position_text: string; driver_id: string; team_id: string; q1_ms: number | null; q2_ms: number | null; q3_ms: number | null; best_ms: number | null }
interface PracRow { session: string; position: number; driver_id: string; team_id: string; best_ms: number | null; laps: number | null }
interface PitRow { driver_id: string; team_id: string; stop: number; lap: number; duration_ms: number | null }

function RaceHub({ year, round }: { year: number; round: number }) {
  const info = useAsync(
    async () =>
      (await sql<RaceInfo>(`SELECT r.race_id, r.year, r.round, r.date, r.gp_name, r.official_name, r.circuit_id, c.name AS circuit_name, c.place,
  r.laps, r.length_km, r.country_iso2 AS iso, r.has_sprint
FROM races r LEFT JOIN circuits c ON c.circuit_id = r.circuit_id WHERE r.year = ${int(year)} AND r.round = ${int(round)}`))[0] ?? null,
    [year, round],
  );
  if (info.loading) return <Spinner />;
  if (info.error) return <ErrorBox error={info.error} />;
  if (!info.data) {
    return (
      <>
        <PageHeader title="Race not found" />
        <Empty>
          There is no round {round} in {year}. <Link className="text-accent hover:underline" to={`/races?y=${year}`}>Back to the {year} calendar</Link>
        </Empty>
      </>
    );
  }
  return <Hub race={info.data} />;
}

function Hub({ race }: { race: RaceInfo }) {
  const sessions = useAsync(getSessions, []);
  const mine = useMemo(() => (sessions.data ?? []).filter((s) => s.y === race.year && s.r === race.round), [sessions.data, race]);
  const raceSession = mine.find((s) => s.t === 'R') ?? null;

  return (
    <>
      <PageHeader
        title={`${race.gp_name} Grand Prix ${race.year}`}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="flex items-center gap-1.5"><Flag iso2={race.iso} /> {race.official_name ?? `${race.gp_name} Grand Prix`}</span>
            <span>{dateLong(race.date)}</span>
            <Link className="text-accent hover:underline" to={`/circuits/${race.circuit_id}`}>{race.circuit_name ?? race.circuit_id}{race.place ? `, ${race.place}` : ''}</Link>
            {race.laps && <span>{race.laps} laps{race.length_km ? ` · ${race.length_km.toFixed(3)} km` : ''}</span>}
          </span>
        }
        right={
          <>
            <Link to={`/races?y=${race.year}`} className="rounded-md border border-line px-3 py-1.5 text-xs text-muted hover:text-fg">← {race.year} calendar</Link>
            {race.round > 1 && <Link to={`/races/${race.year}/${race.round - 1}`} className="rounded-md border border-line px-3 py-1.5 text-xs text-muted hover:text-fg">Previous</Link>}
            <Link to={`/races/${race.year}/${race.round + 1}`} className="rounded-md border border-line px-3 py-1.5 text-xs text-muted hover:text-fg">Next</Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4">
          <Classification race={race} session="R" title="Race classification" />
          {race.has_sprint && <Classification race={race} session="S" title="Sprint classification" />}
          <GridGain race={race} />
          <Qualifying race={race} />
          {raceSession && <RaceStory session={raceSession} />}
          <Practice race={race} />
          <PitStops race={race} />
        </div>
        <div className="min-w-0 space-y-4">
          <FiaPanel year={race.year} round={race.round} />
          <Panel title="Analyse this weekend">
            {mine.length === 0 ? (
              <p className="text-sm text-muted">
                Lap-by-lap data (2018 onwards) is not available for this event. The classifications on this page come from the f1db history.
              </p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {mine.map((s) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <Link className="text-accent hover:underline" to={`/analysis?y=${s.y}&r=${s.r}&s=${s.t}`}>{SESSION_LABEL[s.t] ?? s.t}</Link>
                    {s.tel && <span className="rounded border border-line px-1 text-[10px] text-muted">telemetry</span>}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}

const SESSION_LABEL: Record<string, string> = {
  FP1: 'Practice 1', FP2: 'Practice 2', FP3: 'Practice 3', SQ: 'Sprint qualifying', S: 'Sprint', Q: 'Qualifying', R: 'Race',
};

function Classification({ race, session, title }: { race: RaceInfo; session: 'R' | 'S'; title: string }) {
  const dims = useDims();
  const text = `SELECT r.position, r.position_text, r.driver_id, r.team_id, r.driver_number, r.laps, r.time_ms, r.gap_ms, r.points, r.grid,
  r.fastest_lap, r.reason_retired, r.status_class, g.grid_penalty
FROM results r LEFT JOIN grid g ON g.race_id = r.race_id AND g.driver_id = r.driver_id
WHERE r.race_id = ${int(race.race_id)} AND r.session = '${session}'
ORDER BY coalesce(r.position, 999), r.driver_number`;
  const { data, error, loading } = useAsync(() => sql<ResRow>(text), [race.race_id, session]);
  if (loading) return <Panel title={title}><Spinner /></Panel>;
  if (error) return <ErrorBox error={error} />;
  if (!data || data.length === 0) return null;
  const winnerLaps = data[0]?.laps ?? 0;

  const timeCell = (r: ResRow, i: number): string => {
    if (r.position == null) return r.reason_retired ?? r.position_text;
    if (i === 0) return hms(r.time_ms);
    if (r.gap_ms != null) return `+${secs(r.gap_ms)}`;
    const down = winnerLaps - (r.laps ?? winnerLaps);
    return down > 0 ? `+${down} lap${down > 1 ? 's' : ''}` : '';
  };

  return (
    <Panel title={title} right={<Link className="text-xs text-accent hover:underline" to={sqlLabLink(text)}>SQL</Link>}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted">
            <tr className="text-left">
              <th className="w-10 py-1.5">Pos</th>
              <th>Driver</th>
              <th>Team</th>
              <th className="num text-right">Grid</th>
              <th className="num text-right">+/−</th>
              <th className="num text-right">Laps</th>
              <th className="num text-right">Time / status</th>
              <th className="num text-right">Pts</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r, i) => {
              const gained = r.grid && r.grid > 0 && r.position != null ? r.grid - r.position : null;
              return (
                <tr key={r.driver_id} className="border-t border-line">
                  <td className="num py-1.5 font-medium">{r.position ?? r.position_text}</td>
                  <td>
                    <span className="flex items-center gap-2">
                      <span className="h-5 w-1 rounded" style={{ background: teamColor(dims, r.team_id) }} />
                      <DriverAvatar driverId={r.driver_id} size={22} color={teamColor(dims, r.team_id)} />
                      <span className="font-medium">{driverName(dims, r.driver_id)}</span>
                      {r.fastest_lap && <span title="Fastest lap" className="text-purple-400">●</span>}
                      {r.grid_penalty && (
                        <span title={r.grid_penalty === 'SFB' ? 'Started from the back of the grid' : `Grid penalty: ${r.grid_penalty} places`} className="text-warn">⚠</span>
                      )}
                    </span>
                  </td>
                  <td>
                    <span className="flex items-center gap-2 text-muted"><TeamLogo teamId={r.team_id} size={16} />{teamName(dims, r.team_id)}</span>
                  </td>
                  <td className="num text-right text-muted">{r.grid && r.grid > 0 ? r.grid : 'PL'}</td>
                  <td className={`num text-right ${gained == null ? 'text-muted' : gained > 0 ? 'text-good' : gained < 0 ? 'text-warn' : 'text-muted'}`}>
                    {gained == null ? '' : gained > 0 ? `+${gained}` : gained === 0 ? '0' : `−${Math.abs(gained)}`}
                  </td>
                  <td className="num text-right text-muted">{r.laps ?? ''}</td>
                  <td className="num text-right">{timeCell(r, i)}</td>
                  <td className="num text-right font-semibold">{r.points ? pts(r.points) : ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">
        <span className="text-purple-400">●</span> fastest lap · <span className="text-warn">⚠</span> grid penalty or back-of-the-grid start · PL = pit lane start. Retirement reasons are the official ones.
      </p>
    </Panel>
  );
}

function GridGain({ race }: { race: RaceInfo }) {
  const dims = useDims();
  const text = `SELECT driver_id, team_id, grid - position AS gained FROM results
WHERE race_id = ${int(race.race_id)} AND session = 'R' AND position IS NOT NULL AND grid > 0 ORDER BY gained DESC`;
  const { data } = useAsync(() => sql<{ driver_id: string; team_id: string; gained: number }>(text), [race.race_id]);
  const option = useMemo(() => {
    if (!data?.length) return null;
    const th = chartTheme();
    return {
      animation: false, backgroundColor: 'transparent', textStyle: { color: th.fg },
      grid: { left: 40, right: 12, top: 12, bottom: 56 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: th.panel, borderColor: th.grid, textStyle: { color: th.fg, fontSize: 12 } },
      xAxis: { type: 'category', data: data.map((d) => dims.drivers[d.driver_id]?.c ?? d.driver_id), axisLabel: { color: th.muted, rotate: 60, fontSize: 11 }, axisLine: { lineStyle: { color: th.grid } } },
      yAxis: { type: 'value', axisLabel: { color: th.muted }, splitLine: { lineStyle: { color: th.grid, opacity: 0.5 } } },
      series: [{ type: 'bar', data: data.map((d) => ({ value: d.gained, itemStyle: { color: ensureContrast(teamColor(dims, d.team_id), th.panel) } })) }],
    };
  }, [data, dims]);
  if (!option) return null;
  return (
    <ChartCard id="race_gain" footer={<Link className="text-accent hover:underline" to={sqlLabLink(text)}>Open this query in the SQL Lab</Link>}>
      <EChart option={option} height={260} />
    </ChartCard>
  );
}

function Qualifying({ race }: { race: RaceInfo }) {
  const dims = useDims();
  const [kind, setKind] = useState<'Q' | 'SQ'>('Q');
  const text = `SELECT position, position_text, driver_id, team_id, q1_ms, q2_ms, q3_ms, best_ms FROM qualifying
WHERE race_id = ${int(race.race_id)} AND session = '${kind}' ORDER BY coalesce(position, 999)`;
  const { data } = useAsync(() => sql<QualiRow>(text), [race.race_id, kind]);
  const best = (k: 'q1_ms' | 'q2_ms' | 'q3_ms') => Math.min(...(data ?? []).map((r) => r[k] ?? Infinity));
  const b = { q1_ms: best('q1_ms'), q2_ms: best('q2_ms'), q3_ms: best('q3_ms') };
  if (!data || (data.length === 0 && kind === 'Q' && !race.has_sprint)) return null;
  return (
    <Panel
      title="Qualifying"
      right={race.has_sprint ? <Segmented value={kind} onChange={setKind} options={[{ value: 'Q', label: 'Qualifying' }, { value: 'SQ', label: 'Sprint qualifying' }]} /> : undefined}
    >
      {data.length === 0 ? (
        <p className="text-sm text-muted">No results for this session.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted">
              <tr className="text-left"><th className="w-10 py-1.5">Pos</th><th>Driver</th><th>Team</th><th className="num text-right">Q1</th><th className="num text-right">Q2</th><th className="num text-right">Q3</th></tr>
            </thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.driver_id} className="border-t border-line">
                  <td className="num py-1.5 font-medium">{r.position ?? r.position_text}</td>
                  <td><span className="flex items-center gap-2"><span className="h-5 w-1 rounded" style={{ background: teamColor(dims, r.team_id) }} />{driverName(dims, r.driver_id)}</span></td>
                  <td><span className="flex items-center gap-2 text-muted"><TeamLogo teamId={r.team_id} size={16} />{teamName(dims, r.team_id)}</span></td>
                  {(['q1_ms', 'q2_ms', 'q3_ms'] as const).map((k) => (
                    <td key={k} className={`num text-right ${r[k] != null && r[k] === b[k] ? 'font-semibold text-purple-400' : ''}`}>{lapTime(r[k])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function RaceStory({ session }: { session: SessionInfo }) {
  const dims = useDims();
  const { data, error, loading } = useAsync(() => loadSession(session), [session.id]);
  if (loading) return <Panel title="Race story"><Spinner label="Loading the lap data…" /></Panel>;
  if (error) return <ErrorBox error={error} />;
  if (!data || data.laps.length === 0) return null;
  const styles = driverStyles(data.drivers, dims, chartTheme().panel);
  const order = data.results.filter((r) => r.position != null).map((r) => r.driver);
  const rest = data.results.filter((r) => r.position == null).map((r) => r.driver);
  return (
    <>
      {data.stints.length > 0 && <StintsChart stints={data.stints} order={[...order, ...rest]} />}
      {data.laps.some((l) => l.position != null) && <PositionsChart laps={data.laps} styles={styles} selected={order.slice(0, 3)} />}
      <p className="text-xs text-muted">
        Want lap times, telemetry and corner analysis for this race? <Link className="text-accent hover:underline" to={`/analysis?y=${session.y}&r=${session.r}&s=R`}>Open the Analysis page</Link>.
      </p>
    </>
  );
}

function Practice({ race }: { race: RaceInfo }) {
  const dims = useDims();
  const [fp, setFp] = useState('FP1');
  const text = `SELECT session, position, driver_id, team_id, best_ms, laps FROM practice WHERE race_id = ${int(race.race_id)} ORDER BY session, position`;
  const { data } = useAsync(() => sql<PracRow>(text), [race.race_id]);
  if (!data || data.length === 0) return null;
  const sessions = [...new Set(data.map((r) => r.session))].sort();
  const current = sessions.includes(fp) ? fp : sessions[0];
  const rows = data.filter((r) => r.session === current).slice(0, 10);
  const lead = rows[0]?.best_ms ?? null;
  return (
    <Panel title="Practice – top 10" right={<Segmented value={current} onChange={setFp} options={sessions.map((s) => ({ value: s, label: s }))} />}>
      <table className="w-full text-sm">
        <thead className="text-xs text-muted"><tr className="text-left"><th className="w-10 py-1.5">Pos</th><th>Driver</th><th>Team</th><th className="num text-right">Best</th><th className="num text-right">Gap</th><th className="num text-right">Laps</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.driver_id} className="border-t border-line">
              <td className="num py-1.5">{r.position}</td>
              <td><span className="flex items-center gap-2"><span className="h-5 w-1 rounded" style={{ background: teamColor(dims, r.team_id) }} />{driverName(dims, r.driver_id)}</span></td>
              <td><span className="flex items-center gap-2 text-muted"><TeamLogo teamId={r.team_id} size={16} />{teamName(dims, r.team_id)}</span></td>
              <td className="num text-right">{lapTime(r.best_ms)}</td>
              <td className="num text-right text-muted">{r.best_ms != null && lead != null && r.position > 1 ? `+${secs(r.best_ms - lead)}` : ''}</td>
              <td className="num text-right text-muted">{r.laps ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

function PitStops({ race }: { race: RaceInfo }) {
  const dims = useDims();
  const text = `SELECT driver_id, team_id, stop, lap, duration_ms FROM pitstops WHERE race_id = ${int(race.race_id)} ORDER BY driver_id, stop`;
  const { data } = useAsync(() => sql<PitRow>(text), [race.race_id]);
  if (!data || data.length === 0) return null;
  const by = new Map<string, PitRow[]>();
  for (const r of data) by.set(r.driver_id, [...(by.get(r.driver_id) ?? []), r]);
  const rows = [...by.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  return (
    <Panel title="Pit stops">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted"><tr className="text-left"><th className="py-1.5">Driver</th><th className="num text-right">Stops</th><th>Laps and pit-lane time</th></tr></thead>
          <tbody>
            {rows.map(([id, list]) => (
              <tr key={id} className="border-t border-line">
                <td className="py-1.5"><span className="flex items-center gap-2"><span className="h-5 w-1 rounded" style={{ background: teamColor(dims, list[0].team_id) }} />{driverName(dims, id)}</span></td>
                <td className="num text-right">{list.length}</td>
                <td className="num text-muted">{list.map((s) => `L${s.lap} ${secs(s.duration_ms, 1)}s`).join(' · ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">Pit-lane time is measured from entry to exit of the pit lane, so it is longer than the stationary time.</p>
    </Panel>
  );
}
