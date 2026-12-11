// Statistics › Teams: one constructor in depth, or up to four side by side. Speed in qualifying, share of the
// points, why the cars stopped, pit stops and who delivered the results.
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DriverAvatar, TeamMark } from '../../components/badges';
import { ChartCard } from '../../components/ChartCard';
import { chartTheme } from '../../components/EChart';
import { baseOption, categoryAxis, valueAxis } from '../../components/chartHelpers';
import { Empty, ErrorBox, Panel, riseAt, Select, Spinner, useAsync } from '../../components/ui';
import { driverName, teamColor, teamName, useDims } from '../../data/dims';
import { ident, int, sql } from '../../data/views';
import { quantile } from '../../lib/distributions';
import { pts } from '../../lib/format';
import { boxOption, Chart, CompareTable, distinctColors, FilterBar, Insight, MultiPicker, type CompareRow, type Series } from './parts';
import { idList, started } from './shared';

interface Car { team_id: string; year: number; race_id: number; position: number | null; status_class: string; pole: boolean | null; gap: number | null }
interface Share { team_id: string; year: number; points: number; share: number }
interface Title { team_id: string; titles: number }
interface Stop { team_id: string; year: number; d: number }
interface Scorer { team_id: string; driver_id: string; points: number; wins: number; races: number }

interface Team {
  id: string; name: string; color: string; cars: Car[];
  /** Best qualifying gap to pole of the team, one value per race. */
  gaps: { year: number; gap: number }[];
  shares: Share[]; titles: number; stops: Stop[]; scorers: Scorer[];
}

const median = (v: number[]) => quantile([...v].sort((a, b) => a - b), 0.5);

export default function Teams() {
  const dims = useDims();
  const [params, setParams] = useSearchParams();
  const first = dims.years[0] ?? 1950;
  const last = dims.years[dims.years.length - 1] ?? new Date().getFullYear();
  const ids = (params.get('t') ?? 'ferrari,mclaren,mercedes').split(',').map(ident).filter((v) => dims.teams[v]).slice(0, 4);
  const from = Math.min(Math.max(int(params.get('from') ?? last - 11), first), last);
  const to = Math.max(Math.min(int(params.get('to') ?? last), last), from);
  const set = (patch: Record<string, string>) => setParams({ t: ids.join(','), from: String(from), to: String(to), ...patch }, { replace: true });
  const years = dims.years.map((y) => ({ value: y, label: String(y) }));
  const choices = useMemo(
    () => Object.entries(dims.teams).map(([value, t]) => ({ value, label: t.n })).sort((a, b) => a.label.localeCompare(b.label)),
    [dims],
  );

  const list = idList(ids);
  const range = `BETWEEN ${from} AND ${to}`;
  const { data, error, loading } = useAsync(
    () => Promise.all([
      sql<Car>(`WITH pole AS (SELECT race_id, min(best_ms) AS t FROM qualifying WHERE session = 'Q' AND best_ms > 0 GROUP BY race_id),
team AS (SELECT race_id, team_id, min(best_ms) AS t FROM qualifying WHERE session = 'Q' AND best_ms > 0 AND team_id IN (${list}) GROUP BY race_id, team_id)
SELECT r.team_id, r.year, r.race_id, r.position, r.status_class, r.pole, 100.0 * (team.t - pole.t) / pole.t AS gap
FROM results r LEFT JOIN team ON team.race_id = r.race_id AND team.team_id = r.team_id LEFT JOIN pole ON pole.race_id = r.race_id
WHERE r.session = 'R' AND ${started('r.')} AND r.team_id IN (${list}) AND r.year ${range} ORDER BY r.year, r.round`),
      sql<Share>(`WITH total AS (SELECT year, sum(points) AS t FROM results WHERE year ${range} GROUP BY year)
SELECT r.team_id, r.year, CAST(sum(r.points) AS DOUBLE) AS points, CAST(100.0 * sum(r.points) / any_value(total.t) AS DOUBLE) AS share
FROM results r JOIN total ON total.year = r.year WHERE r.team_id IN (${list}) AND r.year ${range} GROUP BY r.team_id, r.year ORDER BY r.year`),
      sql<Title>(`SELECT team_id, count(DISTINCT year) AS titles FROM standings_constructors WHERE champion AND team_id IN (${list}) AND year ${range} GROUP BY team_id`),
      sql<Stop>(`WITH race AS (SELECT race_id, median(duration_ms) AS m FROM pitstops WHERE duration_ms BETWEEN 10000 AND 90000 GROUP BY race_id)
SELECT p.team_id, p.year, (p.duration_ms - race.m) / 1000.0 AS d FROM pitstops p JOIN race ON race.race_id = p.race_id
WHERE p.team_id IN (${list}) AND p.year ${range} AND p.duration_ms BETWEEN 10000 AND 90000 AND abs(p.duration_ms - race.m) < 15000`),
      sql<Scorer>(`SELECT team_id, driver_id, CAST(sum(points) AS DOUBLE) AS points, count(*) FILTER (WHERE session = 'R' AND position = 1) AS wins,
  count(DISTINCT race_id) AS races
FROM results WHERE team_id IN (${list}) AND year ${range} GROUP BY team_id, driver_id ORDER BY points DESC, wins DESC`),
    ]),
    [list, from, to],
  );

  const teams: Team[] = useMemo(() => {
    const [cars, shares, titles, stops, scorers] = data ?? [[], [], [], [], []];
    const colors = distinctColors(ids.map((id) => teamColor(dims, id)), chartTheme().panel);
    return ids.map((id, i) => {
      const mine = cars.filter((c) => c.team_id === id);
      const perRace = new Map(mine.filter((c) => c.gap != null && c.gap < 15).map((c) => [c.race_id, { year: c.year, gap: c.gap! }]));
      return {
        id,
        name: teamName(dims, id),
        color: colors[i],
        cars: mine,
        gaps: [...perRace.values()],
        shares: shares.filter((s) => s.team_id === id),
        titles: titles.find((t) => t.team_id === id)?.titles ?? 0,
        stops: stops.filter((s) => s.team_id === id),
        scorers: scorers.filter((s) => s.team_id === id),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, dims, ids.join(',')]);

  const shown = teams.filter((t) => t.cars.length);

  return (
    <>
      <FilterBar
        right={(
          <>
            <Select label="From" value={from} onChange={(v) => set({ from: String(v), to: String(Math.max(v, to)) })} options={years} />
            <Select label="To" value={to} onChange={(v) => set({ to: String(v), from: String(Math.min(from, v)) })} options={years} />
          </>
        )}
      >
        <MultiPicker
          noun="team" choices={choices} value={ids} onChange={(v) => set({ t: v.join(',') })} colors={teams.map((t) => t.color)} listId="stats-teams"
          mark={(id) => <TeamMark teamId={id} size={26} round />} hideName
        />
      </FilterBar>

      {error ? <ErrorBox error={error} /> : loading && !data ? <Spinner /> : !shown.length ? (
        <Empty>None of these teams raced between {from} and {to}. Try a wider range of seasons.</Empty>
      ) : (
        <div className={`space-y-4 transition-opacity ${loading ? 'opacity-50' : ''}`} aria-busy={loading}>
          <Glance teams={shown} />
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Pace teams={shown} />
            <PointsShare teams={shown} />
            <GapBox teams={shown} />
            <Failures teams={shown} />
          </div>
          <Pits teams={shown} />
          <Scorers teams={shown} />
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------------------------------------------

function Glance({ teams }: { teams: Team[] }) {
  const races = (t: Team) => new Set(t.cars.map((c) => c.race_id)).size;
  const rows: CompareRow<Team>[] = [
    { label: 'Grands Prix entered', value: races, show: String, best: null },
    { label: 'Constructors’ titles', value: (t) => t.titles, show: String, best: 'high' },
    { label: 'Wins', value: (t) => t.cars.filter((c) => c.position === 1).length, show: String, best: 'high' },
    { label: 'Podium finishes', value: (t) => t.cars.filter((c) => c.position != null && c.position <= 3).length, show: String, best: 'high' },
    { label: 'Poles', value: (t) => t.cars.filter((c) => c.pole).length, show: String, best: 'high' },
    { label: 'Points scored', value: (t) => t.shares.reduce((s, x) => s + x.points, 0), show: pts, best: 'high' },
    { label: 'Typical gap to pole in qualifying', value: (t) => median(t.gaps.map((g) => g.gap)), show: (v) => `+${v.toFixed(2)}%`, best: 'low' },
    { label: 'Cars that did not finish', value: (t) => (100 * t.cars.filter((c) => c.position == null).length) / t.cars.length, show: (v) => `${v.toFixed(0)}%`, best: 'low' },
  ];
  return (
    <CompareTable
      info="st_team_table"
      title="Side by side"
      note="In the selected seasons · ★ best of those compared"
      items={teams}
      keyOf={(t) => t.id}
      head={(t) => <span className="inline-flex justify-end"><TeamMark teamId={t.id} size={26} /></span>}
      rows={rows}
    />
  );
}

// ---------------------------------------------------------------------------------------------------------------

const seasonsOf = (teams: Team[]) => [...new Set(teams.flatMap((t) => t.cars.map((c) => c.year)))].sort((a, b) => a - b);

/** One line per team over the seasons. */
function seasonLines(teams: Team[], value: (t: Team, year: number) => number | null, axis: string, format: (v: number) => string, inverse = false) {
  const th = chartTheme();
  const years = seasonsOf(teams);
  return {
    ...baseOption(th),
    tooltip: { ...baseOption(th).tooltip, axisPointer: { type: 'line' }, valueFormatter: (v: number | null) => (v == null ? '–' : format(v)) },
    legend: { top: 0, textStyle: { color: th.muted, fontSize: 11 } },
    grid: { left: 52, right: 16, top: 52, bottom: 28 },
    xAxis: categoryAxis(th, years),
    yAxis: valueAxis(th, { name: axis, inverse, axisLabel: { color: th.muted, formatter: format } }),
    series: teams.map((t) => ({
      name: t.name, type: 'line', data: years.map((y) => value(t, y)), symbolSize: 6,
      lineStyle: { color: t.color, width: 2 }, itemStyle: { color: t.color },
    })),
  };
}

function Pace({ teams }: { teams: Team[] }) {
  const option = useMemo(
    () => seasonLines(teams, (t, y) => {
      const v = t.gaps.filter((g) => g.year === y).map((g) => g.gap);
      return v.length ? +median(v).toFixed(3) : null;
    }, 'Gap to pole (top is fastest)', (v) => `+${v.toFixed(1)}%`, true),
    [teams],
  );
  return (
    <ChartCard id="st_team_pace">
      <Chart option={option} />
    </ChartCard>
  );
}

function PointsShare({ teams }: { teams: Team[] }) {
  const option = useMemo(
    () => seasonLines(teams, (t, y) => {
      const s = t.shares.find((x) => x.year === y);
      return s ? +s.share.toFixed(1) : null;
    }, 'Share of all points', (v) => `${Math.round(v)}%`),
    [teams],
  );
  const best = teams.flatMap((t) => t.shares.map((s) => ({ ...s, name: t.name, color: t.color }))).sort((a, b) => b.share - a.share)[0];
  return (
    <ChartCard id="st_team_share">
      <Chart option={option} />
      {best && <Insight>The most dominant season here: <b style={{ color: best.color }}>{best.name}</b> took {best.share.toFixed(0)}% of all the points in {best.year}.</Insight>}
    </ChartCard>
  );
}

function bySeasonOrTeam(teams: Team[], values: (t: Team, year: number | null) => number[]): Series[] {
  if (teams.length > 1) return teams.map((t) => ({ name: t.name, color: t.color, values: values(t, null) }));
  return seasonsOf(teams).map((y) => ({ name: String(y), color: teams[0].color, values: values(teams[0], y) }));
}

function GapBox({ teams }: { teams: Team[] }) {
  const option = useMemo(
    () => boxOption(chartTheme(), bySeasonOrTeam(teams, (t, y) => t.gaps.filter((g) => y == null || g.year === y).map((g) => g.gap)), {
      yName: 'Gap to pole (lower is faster)', format: (v) => `+${v.toFixed(2)}%`,
    }),
    [teams],
  );
  return (
    <ChartCard id="st_team_gap_box">
      <Chart option={option} />
    </ChartCard>
  );
}

const OUTCOMES: { label: string; color: string; match: (c: Car) => boolean }[] = [
  { label: 'Finished', color: '#3ddc84', match: (c) => c.position != null },
  { label: 'Car broke', color: '#ffb020', match: (c) => c.position == null && c.status_class === 'mechanical' },
  { label: 'Crash or collision', color: '#e10600', match: (c) => c.position == null && c.status_class === 'incident' },
  { label: 'Other', color: '#8b93a7', match: (c) => c.position == null && c.status_class !== 'mechanical' && c.status_class !== 'incident' },
];

function Failures({ teams }: { teams: Team[] }) {
  const option = useMemo(() => {
    const th = chartTheme();
    return {
      ...baseOption(th),
      tooltip: { ...baseOption(th).tooltip, valueFormatter: (v: number) => `${v.toFixed(1)}%` },
      legend: { top: 0, textStyle: { color: th.muted, fontSize: 11 } },
      grid: { left: 92, right: 16, top: 34, bottom: 24 },
      xAxis: valueAxis(th, { max: 100, axisLabel: { color: th.muted, formatter: '{value}%' } }),
      yAxis: categoryAxis(th, teams.map((t) => t.name), { inverse: true, axisLabel: { color: th.fg, fontSize: 11 } }),
      series: OUTCOMES.map((o) => ({
        name: o.label, type: 'bar', stack: 'all', itemStyle: { color: o.color },
        data: teams.map((t) => +((100 * t.cars.filter(o.match).length) / t.cars.length).toFixed(2)),
      })),
    };
  }, [teams]);
  return (
    <ChartCard id="st_team_failures">
      <Chart option={option} />
    </ChartCard>
  );
}

function Pits({ teams }: { teams: Team[] }) {
  const option = useMemo(
    () => boxOption(chartTheme(), bySeasonOrTeam(teams, (t, y) => t.stops.filter((s) => y == null || s.year === y).map((s) => s.d)), {
      yName: 'Seconds vs a typical stop in that race', format: (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)} s`, zeroLine: true, hideOutliers: true,
    }),
    [teams],
  );
  const typical = teams.filter((t) => t.stops.length > 20).map((t) => ({ team: t, s: median(t.stops.map((x) => x.d)) })).sort((a, b) => a.s - b.s);
  return (
    <ChartCard id="st_team_pits">
      <Chart option={option} empty="Pit stop times start in 1994." />
      {typical.length > 1 && (
        <Insight>
          <b style={{ color: typical[0].team.color }}>{typical[0].team.name}</b> had the quickest typical stop: {(typical[typical.length - 1].s - typical[0].s).toFixed(2)} s
          better than {typical[typical.length - 1].team.name}.
        </Insight>
      )}
    </ChartCard>
  );
}

function Scorers({ teams }: { teams: Team[] }) {
  const dims = useDims();
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(17rem,1fr))] gap-4">
      {teams.map((t, k) => (
        <div key={t.id} className="rise" style={riseAt(k)}>
          <Panel title="Who delivered" info="st_team_scorers" glow={t.color} right={<TeamMark teamId={t.id} size={18} />} className="h-full">
            <ol className="space-y-1.5 text-sm">
              {t.scorers.slice(0, 6).map((s, i) => (
                <li key={s.driver_id} className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="num w-3 text-muted">{i + 1}</span>
                    <DriverAvatar driverId={s.driver_id} size={24} color={t.color} />
                    <span className="truncate">{driverName(dims, s.driver_id)}</span>
                  </span>
                  <span className="num whitespace-nowrap text-xs text-muted">{pts(s.points)} pts · {s.wins} {s.wins === 1 ? 'win' : 'wins'}</span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      ))}
    </div>
  );
}
