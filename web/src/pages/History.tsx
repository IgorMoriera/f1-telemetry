// History: statistics over every season since 1950. Each chart is one SQL query run in the browser, with a link
// that opens the same query in the SQL Lab, plus an Elo rating computed from all race results.
import { useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChartCard } from '../components/ChartCard';
import { chartTheme, EChart } from '../components/EChart';
import { baseOption, categoryAxis, useOption, valueAxis, type Theme } from '../components/chartHelpers';
import { Empty, ErrorBox, PageHeader, Panel, Segmented, Select, Spinner, useAsync } from '../components/ui';
import { teamColor, useDims } from '../data/dims';
import { int, sql, sqlLabLink } from '../data/views';
import { ensureContrast } from '../lib/colors';
import { eloRatings, type EloRace } from '../lib/stats';

const PRESETS: { label: string; from: number; to: number | null }[] = [
  { label: 'All time', from: 1950, to: null },
  { label: 'Ground effect (2022–)', from: 2022, to: null },
  { label: 'Hybrid (2014–)', from: 2014, to: null },
  { label: 'V8 era (2006–13)', from: 2006, to: 2013 },
  { label: 'V10 era (1995–2005)', from: 1995, to: 2005 },
];

export default function History() {
  const dims = useDims();
  const [params, setParams] = useSearchParams();
  const first = dims.years[0] ?? 1950;
  const last = dims.years[dims.years.length - 1] ?? new Date().getFullYear();
  const from = Math.min(Math.max(int(params.get('from') ?? first), first), last);
  const to = Math.max(Math.min(int(params.get('to') ?? last), last), from);
  const set = (f: number, t: number) => setParams({ from: String(f), to: String(t) }, { replace: true });
  const years = dims.years.map((y) => ({ value: y, label: String(y) }));

  return (
    <>
      <PageHeader
        title="History"
        subtitle="Seventy-plus years of Formula 1 in charts. Pick an era and every chart on the page follows. Each chart can be opened as a SQL query to change it."
        right={
          <>
            <Select label="From" value={from} onChange={(v) => set(v, Math.max(v, to))} options={years} />
            <Select label="To" value={to} onChange={(v) => set(Math.min(from, v), v)} options={years} />
          </>
        }
      />
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Era presets">
        {PRESETS.map((p) => {
          const pf = Math.max(p.from, first);
          const pt = p.to ?? last;
          const active = pf === from && pt === to;
          return (
            <button
              key={p.label}
              type="button"
              aria-pressed={active}
              onClick={() => set(pf, pt)}
              className={`rounded-full border px-3 py-1 text-xs ${active ? 'border-accent bg-accent text-white' : 'border-line text-muted hover:text-fg'}`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Leaders from={from} to={to} />
        <PoleWin from={from} to={to} />
        <GridWin from={from} to={to} />
        <Reliability from={from} to={to} />
        <Dominance from={from} to={to} />
        <Margin from={from} to={to} />
        <PitTrend from={from} to={to} />
        <WinAge from={from} to={to} />
      </div>
      <div className="mt-4">
        <Elo from={from} to={to} />
      </div>
      <p className="mt-6 text-xs text-muted">
        Data: f1db (CC BY 4.0), derived from official FIA results. Early seasons have fewer fields and different points systems, so compare eras with care.
      </p>
    </>
  );
}

// ---------------------------------------------------------------------------------------------------------------

/** Chart that runs one SQL query and draws the result; shows loading and error states and the SQL link. */
function SqlChart<T>({
  id, text, build, height = 300, controls, note, className = '', extra = [],
}: {
  id: string;
  text: string;
  build: (rows: T[], th: Theme) => Record<string, unknown>;
  height?: number;
  controls?: ReactNode;
  note?: ReactNode;
  className?: string;
  extra?: unknown[];
}) {
  const { data, error, loading } = useAsync(() => sql<T>(text), [text]);
  const option = useOption(data, build, extra);
  return (
    <ChartCard
      id={id}
      className={className}
      controls={controls}
      footer={
        <span>
          {note && <span className="mr-2">{note}</span>}
          <Link className="text-accent hover:underline" to={sqlLabLink(text)}>Open this query in the SQL Lab</Link>
        </span>
      }
    >
      {loading ? <Spinner /> : error ? <ErrorBox error={error} /> : option ? <EChart option={option} height={height} /> : <Empty>No data for this selection.</Empty>}
    </ChartCard>
  );
}

interface Era { from: number; to: number }
const between = (e: Era) => `BETWEEN ${int(e.from)} AND ${int(e.to)}`;

const METRICS = {
  wins: { label: 'Wins', where: "r.session = 'R' AND r.position = 1", agg: 'count(*)' },
  podiums: { label: 'Podiums', where: "r.session = 'R' AND r.position <= 3", agg: 'count(*)' },
  poles: { label: 'Poles', where: "r.session = 'R' AND r.pole", agg: 'count(*)' },
  fastest: { label: 'Fastest laps', where: "r.session = 'R' AND r.fastest_lap", agg: 'count(*)' },
  points: { label: 'Points', where: 'TRUE', agg: 'sum(r.points)' },
} as const;
type MetricKey = keyof typeof METRICS;

function Leaders(e: Era) {
  const dims = useDims();
  const [metric, setMetric] = useState<MetricKey>('wins');
  const m = METRICS[metric];
  const text = `SELECT d.name AS name, ${m.agg} AS v, arg_max(r.team_id, CAST(r.year AS INTEGER) * 100 + r.round) AS team_id
FROM driver_results r JOIN drivers d USING (driver_id)
WHERE ${m.where} AND r.year ${between(e)}
GROUP BY d.name ORDER BY v DESC, d.name LIMIT 15`;
  return (
    <SqlChart<{ name: string; v: number; team_id: string }>
      id="h_leaders"
      text={text}
      extra={[dims]}
      height={420}
      controls={
        <Segmented
          value={metric}
          onChange={setMetric}
          options={(Object.keys(METRICS) as MetricKey[]).map((k) => ({ value: k, label: METRICS[k].label }))}
        />
      }
      build={(rows, th) => ({
        ...baseOption(th),
        grid: { left: 130, right: 36, top: 8, bottom: 24 },
        xAxis: valueAxis(th, { minInterval: 1 }),
        yAxis: categoryAxis(th, rows.map((r) => r.name), { inverse: true, axisLabel: { color: th.fg, fontSize: 11 } }),
        series: [{
          type: 'bar',
          data: rows.map((r) => ({ value: r.v, itemStyle: { color: ensureContrast(teamColor(dims, r.team_id), th.panel) } })),
          label: { show: true, position: 'right', color: th.fg },
        }],
      })}
    />
  );
}

function PoleWin(e: Era) {
  const text = `SELECT (year // 10) * 10 AS decade, count(*) AS poles,
  round(100.0 * avg(CASE WHEN position = 1 THEN 1.0 ELSE 0.0 END), 1) AS pct
FROM results WHERE session = 'R' AND grid = 1 AND year ${between(e)} GROUP BY 1 ORDER BY 1`;
  return (
    <SqlChart<{ decade: number; poles: number; pct: number }>
      id="h_pole_win"
      text={text}
      height={300}
      build={(rows, th) => ({
        ...baseOption(th),
        grid: { left: 44, right: 16, top: 16, bottom: 32 },
        tooltip: { ...baseOption(th).tooltip, formatter: (p: { dataIndex: number }[]) => `${rows[p[0].dataIndex].decade}s<br/>${rows[p[0].dataIndex].pct}% of ${rows[p[0].dataIndex].poles} poles became wins` },
        xAxis: categoryAxis(th, rows.map((r) => `${r.decade}s`)),
        yAxis: valueAxis(th, { min: 0, max: 100, name: '% of poles converted' }),
        series: [{ type: 'bar', data: rows.map((r) => r.pct), itemStyle: { color: '#e10600' }, label: { show: true, position: 'top', color: th.fg, formatter: '{c}%' } }],
      })}
    />
  );
}

const DECADE_COLORS = ['#8b93a7', '#9b7ede', '#3d8bff', '#00d2be', '#3ecf8e', '#f5a524', '#ff8a3d', '#e10600'];

function GridWin(e: Era) {
  const text = `SELECT (year // 10) * 10 AS decade, grid, count(*) AS n,
  round(100.0 * avg(CASE WHEN position = 1 THEN 1.0 ELSE 0.0 END), 1) AS p_win
FROM results WHERE session = 'R' AND grid BETWEEN 1 AND 10 AND year ${between(e)} GROUP BY 1, 2 ORDER BY 1, 2`;
  return (
    <SqlChart<{ decade: number; grid: number; n: number; p_win: number }>
      id="h_grid_win"
      text={text}
      height={300}
      build={(rows, th) => {
        const decades = [...new Set(rows.map((r) => r.decade))];
        return {
          ...baseOption(th),
          tooltip: { ...baseOption(th).tooltip, axisPointer: { type: 'line' } },
          grid: { left: 44, right: 16, top: 40, bottom: 32 },
          legend: { top: 0, textStyle: { color: th.muted, fontSize: 11 }, type: 'scroll' },
          xAxis: categoryAxis(th, Array.from({ length: 10 }, (_, i) => String(i + 1)), { name: 'Grid position', nameLocation: 'middle', nameGap: 24 }),
          yAxis: valueAxis(th, { name: '% of starts won', min: 0 }),
          series: decades.map((d, i) => ({
            name: `${d}s`, type: 'line', symbolSize: 5,
            data: Array.from({ length: 10 }, (_, k) => rows.find((r) => r.decade === d && r.grid === k + 1)?.p_win ?? null),
            lineStyle: { width: 2, color: DECADE_COLORS[(i + DECADE_COLORS.length - decades.length) % DECADE_COLORS.length] },
            itemStyle: { color: DECADE_COLORS[(i + DECADE_COLORS.length - decades.length) % DECADE_COLORS.length] },
          })),
        };
      }}
    />
  );
}

function Reliability(e: Era) {
  const text = `SELECT (year // 10) * 10 AS decade,
  round(100.0 * avg(CASE WHEN status_class = 'mechanical' THEN 1.0 ELSE 0.0 END), 1) AS mechanical,
  round(100.0 * avg(CASE WHEN status_class = 'incident' THEN 1.0 ELSE 0.0 END), 1) AS incident,
  round(100.0 * avg(CASE WHEN status_class = 'other' THEN 1.0 ELSE 0.0 END), 1) AS other,
  count(*) AS starts
FROM results WHERE session = 'R' AND status_class NOT IN ('dns', 'dsq') AND year ${between(e)} GROUP BY 1 ORDER BY 1`;
  return (
    <SqlChart<{ decade: number; mechanical: number; incident: number; other: number; starts: number }>
      id="h_reliability"
      text={text}
      height={300}
      build={(rows, th) => ({
        ...baseOption(th),
        grid: { left: 44, right: 16, top: 40, bottom: 32 },
        legend: { top: 0, textStyle: { color: th.muted, fontSize: 11 } },
        xAxis: categoryAxis(th, rows.map((r) => `${r.decade}s`)),
        yAxis: valueAxis(th, { name: '% of starts that retired' }),
        series: [
          { name: 'Mechanical', type: 'bar', stack: 'dnf', data: rows.map((r) => r.mechanical), itemStyle: { color: '#f5a524' } },
          { name: 'Accident / collision', type: 'bar', stack: 'dnf', data: rows.map((r) => r.incident), itemStyle: { color: '#e10600' } },
          { name: 'Other', type: 'bar', stack: 'dnf', data: rows.map((r) => r.other), itemStyle: { color: '#8b93a7' } },
        ],
      })}
    />
  );
}

function Dominance(e: Era) {
  const dims = useDims();
  const text = `WITH last AS (SELECT year, max(round) AS rnd FROM standings_constructors GROUP BY year),
f AS (SELECT s.year, s.team_id, s.points FROM standings_constructors s JOIN last l ON l.year = s.year AND l.rnd = s.round)
SELECT year, arg_max(team_id, points) AS team_id, round(100.0 * max(points) / sum(points), 1) AS share
FROM f WHERE year ${between(e)} GROUP BY year ORDER BY year`;
  return (
    <SqlChart<{ year: number; team_id: string; share: number }>
      id="h_dominance"
      text={text}
      extra={[dims]}
      height={300}
      build={(rows, th) => ({
        ...baseOption(th),
        grid: { left: 44, right: 16, top: 16, bottom: 32 },
        tooltip: { ...baseOption(th).tooltip, formatter: (p: { dataIndex: number }[]) => `${rows[p[0].dataIndex].year}: ${dims.teams[rows[p[0].dataIndex].team_id]?.n ?? rows[p[0].dataIndex].team_id}<br/>${rows[p[0].dataIndex].share}% of all constructor points` },
        xAxis: categoryAxis(th, rows.map((r) => String(r.year)), { axisLabel: { color: th.muted, interval: Math.max(0, Math.ceil(rows.length / 14) - 1) } }),
        yAxis: valueAxis(th, { name: 'Share of all points, %', min: 0 }),
        series: [{ type: 'bar', data: rows.map((r) => ({ value: r.share, itemStyle: { color: ensureContrast(teamColor(dims, r.team_id), th.panel) } })) }],
      })}
    />
  );
}

function Margin(e: Era) {
  const text = `WITH last AS (SELECT year, max(round) AS rnd FROM standings_drivers GROUP BY year),
f AS (SELECT s.year, s.driver_id, s.points, s.position FROM standings_drivers s JOIN last l ON l.year = s.year AND l.rnd = s.round)
SELECT a.year, d.name AS champion, a.points AS p1, b.points AS p2, round(100.0 * (a.points - b.points) / a.points, 1) AS margin_pct
FROM f a JOIN f b ON a.year = b.year AND a.position = 1 AND b.position = 2 JOIN drivers d ON d.driver_id = a.driver_id
WHERE a.year ${between(e)} ORDER BY a.year`;
  return (
    <SqlChart<{ year: number; champion: string; p1: number; p2: number; margin_pct: number }>
      id="h_champ_margin"
      text={text}
      height={300}
      build={(rows, th) => ({
        ...baseOption(th),
        grid: { left: 44, right: 16, top: 16, bottom: 32 },
        tooltip: { ...baseOption(th).tooltip, formatter: (p: { dataIndex: number }[]) => { const r = rows[p[0].dataIndex]; return `${r.year}: ${r.champion}<br/>${r.p1} vs ${r.p2} points (${r.margin_pct}% margin)`; } },
        xAxis: categoryAxis(th, rows.map((r) => String(r.year)), { axisLabel: { color: th.muted, interval: Math.max(0, Math.ceil(rows.length / 14) - 1) } }),
        yAxis: valueAxis(th, { name: 'Margin to runner-up, % of champion points', min: 0 }),
        series: [{ type: 'bar', data: rows.map((r) => ({ value: r.margin_pct, itemStyle: { color: r.margin_pct < 3 ? '#e10600' : '#3d8bff' } })) }],
      })}
      note={<span>Red bars: decided by less than 3%.</span>}
    />
  );
}

function PitTrend(e: Era) {
  const text = `SELECT year, round(quantile_cont(duration_ms, 0.5) / 1000.0, 2) AS median_s, round(quantile_cont(duration_ms, 0.1) / 1000.0, 2) AS fast_s, count(*) AS stops
FROM pitstops WHERE duration_ms BETWEEN 1500 AND 120000 AND year ${between(e)} GROUP BY year ORDER BY year`;
  return (
    <SqlChart<{ year: number; median_s: number; fast_s: number; stops: number }>
      id="h_pit_trend"
      text={text}
      height={300}
      build={(rows, th) => ({
        ...baseOption(th),
        tooltip: { ...baseOption(th).tooltip, axisPointer: { type: 'line' } },
        grid: { left: 48, right: 16, top: 40, bottom: 32 },
        legend: { top: 0, textStyle: { color: th.muted, fontSize: 11 } },
        xAxis: categoryAxis(th, rows.map((r) => String(r.year))),
        yAxis: valueAxis(th, { name: 'Seconds', scale: true }),
        series: [
          { name: 'Median stop', type: 'line', data: rows.map((r) => r.median_s), lineStyle: { color: '#3d8bff', width: 2 }, itemStyle: { color: '#3d8bff' }, symbolSize: 5 },
          { name: 'Fastest 10%', type: 'line', data: rows.map((r) => r.fast_s), lineStyle: { color: '#3ecf8e', width: 2, type: 'dashed' }, itemStyle: { color: '#3ecf8e' }, symbolSize: 5 },
        ],
      })}
    />
  );
}

function WinAge(e: Era) {
  const text = `SELECT r.year, d.name AS name, round(date_diff('day', CAST(d.dob AS DATE), CAST(ra.date AS DATE)) / 365.25, 2) AS age
FROM results r JOIN races ra ON ra.race_id = r.race_id JOIN drivers d ON d.driver_id = r.driver_id
WHERE r.session = 'R' AND r.position = 1 AND r.year ${between(e)} AND d.dob IS NOT NULL ORDER BY r.year`;
  return (
    <SqlChart<{ year: number; name: string; age: number }>
      id="h_win_age"
      text={text}
      height={300}
      build={(rows, th) => ({
        ...baseOption(th),
        tooltip: { ...baseOption(th).tooltip, trigger: 'item', formatter: (p: { data: [number, number, string] }) => `${p.data[2]}<br/>${p.data[1].toFixed(1)} years old, ${p.data[0]}` },
        grid: { left: 44, right: 16, top: 16, bottom: 32 },
        xAxis: valueAxis(th, { scale: true, axisLabel: { color: th.muted, formatter: (v: number) => String(v) }, splitLine: { show: false } }),
        yAxis: valueAxis(th, { name: 'Age at the win, years', scale: true }),
        series: [{ type: 'scatter', symbolSize: 5, data: rows.map((r) => [r.year, r.age, r.name]), itemStyle: { color: '#e10600', opacity: 0.55 } }],
      })}
    />
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Elo
// ---------------------------------------------------------------------------------------------------------------

const ELO_COLORS = ['#e10600', '#3d8bff', '#3ecf8e', '#f5a524', '#b16cff', '#00d2be', '#ff8fab', '#c9d1e0'];

function Elo(e: Era) {
  const dims = useDims();
  const eloSql = `SELECT year, round, driver_id, position FROM driver_results WHERE session = 'R' AND status_class NOT IN ('dns', 'dsq') ORDER BY year, round`;
  const { data, error, loading } = useAsync(() => sql<{ year: number; round: number; driver_id: string; position: number | null }>(eloSql), []);

  const ratings = useMemo(() => {
    if (!data) return null;
    const races = new Map<string, EloRace>();
    for (const r of data) {
      const k = `${r.year}-${r.round}`;
      const race = races.get(k) ?? { year: r.year, round: r.round, order: [] };
      // Retirements share one tier behind every classified driver: who retired first is not a performance order.
      race.order.push({ id: r.driver_id, tier: r.position ?? 1000 });
      races.set(k, race);
    }
    for (const race of races.values()) race.order.sort((a, b) => a.tier - b.tier);
    return eloRatings([...races.values()]);
  }, [data]);

  const view = useMemo(() => {
    if (!ratings) return null;
    const rows = [...ratings.entries()]
      .map(([id, pts]) => {
        const inEra = pts.filter((p) => p.year >= e.from && p.year <= e.to);
        const peak = inEra.reduce((m, p) => (p.rating > m.rating ? p : m), inEra[0]);
        return { id, inEra, peak, races: inEra.length };
      })
      .filter((r) => r.inEra.length >= 10)
      .sort((a, b) => b.peak.rating - a.peak.rating);
    return rows;
  }, [ratings, e.from, e.to]);

  const top = view?.slice(0, 8) ?? [];
  const option = useMemo(() => {
    if (!top.length) return null;
    const th = chartTheme();
    return {
      ...baseOption(th),
      tooltip: { ...baseOption(th).tooltip, trigger: 'axis', axisPointer: { type: 'line', label: { precision: 0 } }, valueFormatter: (v: number) => (v == null ? '–' : v.toFixed(0)) },
      grid: { left: 52, right: 16, top: 44, bottom: 32 },
      legend: { top: 0, textStyle: { color: th.muted, fontSize: 11 }, type: 'scroll' },
      xAxis: valueAxis(th, { scale: true, axisLabel: { color: th.muted, formatter: (v: number) => String(v) }, splitLine: { show: false } }),
      yAxis: valueAxis(th, { name: 'Elo rating', scale: true }),
      series: top.map((r, i) => {
        // One point per season: the rating after the last race of that year.
        const byYear = new Map<number, number>();
        for (const p of r.inEra) byYear.set(p.year, p.rating);
        return {
          name: dims.drivers[r.id]?.n ?? r.id, type: 'line', symbolSize: 4, emphasis: { focus: 'series' },
          data: [...byYear.entries()], lineStyle: { width: 2, color: ELO_COLORS[i] }, itemStyle: { color: ELO_COLORS[i] },
        };
      }),
    };
  }, [top, dims]);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <ChartCard id="h_elo" footer={<span>Computed in your browser from <Link className="text-accent hover:underline" to={sqlLabLink(eloSql)}>this query</Link>.</span>}>
        {loading ? <Spinner label="Rating every race since 1950…" /> : error ? <ErrorBox error={error} /> : option ? <EChart option={option} height={380} /> : <Empty>Not enough races in this era.</Empty>}
      </ChartCard>
      <Panel title="Highest ratings in this era" info="h_elo_table">
        {!view ? <Spinner /> : (
          <table className="w-full text-sm">
            <thead className="text-xs text-muted"><tr className="text-left"><th className="w-6 py-1.5">#</th><th>Driver</th><th className="num text-right">Peak</th><th className="num text-right">When</th><th className="num text-right">Races</th></tr></thead>
            <tbody>
              {view.slice(0, 15).map((r, i) => (
                <tr key={r.id} className="border-t border-line">
                  <td className="num py-1.5 text-muted">{i + 1}</td>
                  <td className="font-medium">{dims.drivers[r.id]?.n ?? r.id}</td>
                  <td className="num text-right">{r.peak.rating.toFixed(0)}</td>
                  <td className="num text-right text-muted">{r.peak.year} R{r.peak.round}</td>
                  <td className="num text-right text-muted">{r.races}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
