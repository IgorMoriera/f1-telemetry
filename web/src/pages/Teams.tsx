// Teams: a season scorecard. Every metric is standardised across the teams of the season (z-score) and combined
// into a weighted Team Performance Index. All weights are sliders; nothing is hidden in the maths.
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChartCard } from '../components/ChartCard';
import { chartTheme, EChart } from '../components/EChart';
import { baseOption, categoryAxis, valueAxis } from '../components/chartHelpers';
import { TeamLogo } from '../components/badges';
import { Empty, ErrorBox, PageHeader, Panel, Select, Spinner, useAsync } from '../components/ui';
import { getManifest } from '../data/api';
import { parquet } from '../data/duck';
import { teamColor, teamName, useDims } from '../data/dims';
import { int, sql, sqlLabLink } from '../data/views';
import { ensureContrast } from '../lib/colors';
import { METRICS, scoreTeams, type MetricDef, type TeamMetrics } from '../lib/scorecard';

function seasonSql(y: number): string {
  return `WITH rr AS (
  SELECT race_id, team_id, position, grid, points, status_class FROM results
  WHERE session = 'R' AND year = ${y} AND status_class <> 'dns'
),
q AS (
  SELECT race_id, team_id, min(best_ms) AS tb, min(min(best_ms)) OVER (PARTITION BY race_id) AS pole
  FROM qualifying WHERE session = 'Q' AND year = ${y} AND best_ms IS NOT NULL GROUP BY race_id, team_id
),
qg AS (SELECT team_id, avg(100.0 * (tb / pole - 1)) AS quali_gap FROM q GROUP BY team_id),
perf AS (
  SELECT team_id, count(DISTINCT race_id) AS races, sum(points) / count(DISTINCT race_id) AS points_per_race,
    100.0 * avg(CASE WHEN position <= 10 THEN 1.0 ELSE 0.0 END) AS points_finish,
    100.0 * avg(CASE WHEN status_class = 'mechanical' THEN 1.0 ELSE 0.0 END) AS mech_rate,
    avg(CASE WHEN position IS NOT NULL AND grid > 0 THEN grid - position END) AS gained
  FROM rr GROUP BY team_id
),
pit AS (
  SELECT team_id, quantile_cont(duration_ms, 0.5) / 1000.0 AS pit_s FROM pitstops
  WHERE year = ${y} AND duration_ms BETWEEN 1500 AND 120000 GROUP BY team_id
)
SELECT perf.team_id, perf.races, perf.points_per_race, perf.points_finish, perf.mech_rate, perf.gained, qg.quali_gap, pit.pit_s
FROM perf LEFT JOIN qg USING (team_id) LEFT JOIN pit USING (team_id) ORDER BY perf.points_per_race DESC`;
}

/** Race pace needs lap data (2018 onwards): median clean-air lap of each team against the fastest team of the race. */
async function paceSql(y: number): Promise<string> {
  const f = await parquet(`sessions/laps/${y}.parquet`);
  return `WITH l AS (
  SELECT session_id, team_id, lap_ms FROM ${f}
  WHERE session_id LIKE '${y}-%-R' AND is_valid AND is_clean_air AND lap_ms IS NOT NULL AND team_id IS NOT NULL
),
tm AS (SELECT session_id, team_id, median(lap_ms) AS med FROM l GROUP BY 1, 2 HAVING count(*) >= 8),
best AS (SELECT session_id, min(med) AS bm FROM tm GROUP BY 1)
SELECT team_id, avg(100.0 * (med / bm - 1)) AS race_pace FROM tm JOIN best USING (session_id) GROUP BY team_id`;
}

async function loadSeason(year: number, hasLaps: boolean): Promise<TeamMetrics[]> {
  const base = await sql<TeamMetrics>(seasonSql(year));
  const pace = hasLaps ? await sql<{ team_id: string; race_pace: number }>(await paceSql(year)).catch(() => []) : [];
  const paceBy = new Map(pace.map((p) => [p.team_id, p.race_pace]));
  const maxRaces = Math.max(0, ...base.map((r) => r.races));
  return base
    .filter((r) => r.races >= Math.max(Math.min(3, maxRaces), 0.5 * maxRaces))
    .map((r) => ({ ...r, race_pace: paceBy.get(r.team_id) ?? null }));
}

const parseWeights = (raw: string | null): Record<string, number> => {
  const parts = (raw ?? '').split(',').map((s) => Number(s));
  return Object.fromEntries(METRICS.map((m, i) => [m.key, Number.isFinite(parts[i]) && parts[i] >= 0 && parts[i] <= 5 && (raw ?? '') !== '' ? parts[i] : m.weight]));
};

export default function Teams() {
  const dims = useDims();
  const [params, setParams] = useSearchParams();
  const latest = dims.years[dims.years.length - 1] ?? new Date().getFullYear();
  const year = Math.min(Math.max(int(params.get('y') ?? latest), dims.years[0] ?? 1950), latest);
  const weights = useMemo(() => parseWeights(params.get('w')), [params]);
  const setWeights = (w: Record<string, number>) => {
    const next = new URLSearchParams(params);
    next.set('w', METRICS.map((m) => w[m.key]).join(','));
    setParams(next, { replace: true });
  };

  const manifest = useAsync(getManifest, []);
  const hasLaps = manifest.data != null && `sessions/laps/${year}.parquet` in manifest.data.files;
  const { data, error, loading } = useAsync(() => (manifest.loading ? Promise.resolve(null) : loadSeason(year, hasLaps)), [year, hasLaps, manifest.loading]);
  const scored = useMemo(() => (data ? scoreTeams(data, weights) : []), [data, weights]);
  const years = [...dims.years].reverse().map((y) => ({ value: y, label: String(y) }));

  return (
    <>
      <PageHeader
        title="Teams"
        subtitle="How strong was each team in a season? Seven metrics are standardised across the teams and combined into one index. Move the sliders to decide what matters to you: the table and charts update instantly."
        right={<Select label="Season" value={year} onChange={(v) => { const n = new URLSearchParams(params); n.set('y', String(v)); setParams(n); }} options={years} />}
      />
      {(loading || manifest.loading) && <Spinner />}
      {error ? <ErrorBox error={error} /> : null}
      {data && data.length === 0 && <Empty>No race results for {year}.</Empty>}
      {data && data.length > 0 && (
        <div className="space-y-4">
          {/* The table has the full width. The weights sit above it on a wide screen, where both fit in view, and below it on a phone. */}
          <div className="flex flex-col gap-4">
            <div className="order-2 min-w-0 xl:order-1">
              <Weights weights={weights} onChange={setWeights} available={new Set(METRICS.filter((m) => scored.some((s) => s.z[m.key] != null)).map((m) => m.key))} />
            </div>
            <div className="order-1 min-w-0 xl:order-2">
              <Scorecard scored={scored} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <TpiChart scored={scored} />
            <Radar scored={scored} />
          </div>
          <Explorer scored={scored} hasPace={scored.some((s) => s.raw.race_pace != null)} />
          <Method year={year} hasPace={hasLaps} />
        </div>
      )}
    </>
  );
}

type Scored = ReturnType<typeof scoreTeams>[number];

const fmt = (v: number | null, d: number): string => (v == null ? '–' : v.toFixed(d));

function tint(z: number | null): string | undefined {
  if (z == null) return undefined;
  const a = Math.min(Math.abs(z) / 2, 1) * 0.35;
  return z >= 0 ? `rgba(62, 207, 142, ${a})` : `rgba(245, 100, 80, ${a})`;
}

function Scorecard({ scored }: { scored: Scored[] }) {
  const dims = useDims();
  return (
    <Panel title="Team Performance Index" right={<span className="text-xs text-muted">0 = average team of the season</span>}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted">
            <tr className="align-bottom">
              <th className="w-8 py-2 pr-2 text-left">#</th>
              <th className="px-2 py-2 text-left">Team</th>
              <th className="num px-2 py-2 text-right sm:px-3">TPI</th>
              {METRICS.map((m) => (
                <th key={m.key} className="num min-w-24 px-2 py-2 text-right leading-tight sm:px-3" title={m.help}>
                  {m.label}
                  <div className="mt-0.5 text-[11px] font-normal opacity-70">{m.unit}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {scored.map((s, i) => (
              <tr key={s.team_id} className="border-t border-line">
                <td className="num py-2 pr-2 text-muted">{i + 1}</td>
                <td className="px-2">
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    <span className="h-5 w-1 shrink-0 rounded" style={{ background: teamColor(dims, s.team_id) }} />
                    <TeamLogo teamId={s.team_id} size={20} />
                    <span className="font-medium">{teamName(dims, s.team_id)}</span>
                  </span>
                </td>
                <td className="num px-2 text-right font-semibold sm:px-3" style={{ background: tint(s.tpi) }}>{s.tpi == null ? '–' : (s.tpi >= 0 ? '+' : '−') + Math.abs(s.tpi).toFixed(2)}</td>
                {METRICS.map((m) => (
                  <td key={m.key} className="num px-2 text-right sm:px-3" style={{ background: tint(s.z[m.key]) }}>{fmt(s.raw[m.key], m.digits)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">Green cells are better than the average team of the season, red cells worse. Hover a column title for its definition.</p>
    </Panel>
  );
}

function Weights({ weights, onChange, available }: { weights: Record<string, number>; onChange: (w: Record<string, number>) => void; available: Set<string> }) {
  return (
    <Panel title="Weights: what matters to you" right={<button type="button" className="text-xs text-accent hover:underline" onClick={() => onChange(Object.fromEntries(METRICS.map((m) => [m.key, m.weight])))}>Reset</button>}>
      <div className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {METRICS.map((m) => (
          <label key={m.key} className={`block min-w-0 text-xs ${available.has(m.key) ? '' : 'opacity-40'}`}>
            <span className="flex justify-between gap-2"><span>{m.label}</span><span className="num font-semibold">{weights[m.key]}</span></span>
            <input
              type="range" min={0} max={5} step={1} value={weights[m.key]} disabled={!available.has(m.key)}
              onChange={(e) => onChange({ ...weights, [m.key]: Number(e.target.value) })}
              className="slider mt-1" style={{ '--fill': `${(weights[m.key] / 5) * 100}%` } as CSSProperties} aria-label={`Weight of ${m.label}`}
            />
            {!available.has(m.key) && <span className="text-muted">Not available for this season</span>}
          </label>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">From 0 (ignored) to 5. The index is the weighted average of the standardised metrics, and the weights are saved in the page link so you can share your view.</p>
    </Panel>
  );
}

function TpiChart({ scored }: { scored: Scored[] }) {
  const dims = useDims();
  const option = useMemo(() => {
    const th = chartTheme();
    const rows = scored.filter((s) => s.tpi != null);
    return {
      ...baseOption(th),
      grid: { left: 110, right: 40, top: 8, bottom: 24 },
      xAxis: valueAxis(th, { name: 'TPI (standard deviations from the average team)', nameLocation: 'middle', nameGap: 24 }),
      yAxis: categoryAxis(th, rows.map((r) => teamName(dims, r.team_id)), { inverse: true, axisLabel: { color: th.fg, fontSize: 11 } }),
      series: [{
        type: 'bar',
        data: rows.map((r) => ({ value: Number((r.tpi as number).toFixed(2)), itemStyle: { color: ensureContrast(teamColor(dims, r.team_id), th.panel) } })),
        label: { show: true, position: 'right', color: th.fg, fontSize: 11 },
      }],
    };
  }, [scored, dims]);
  return (
    <ChartCard id="team_tpi">
      <EChart option={option} height={Math.max(260, scored.length * 30 + 50)} />
    </ChartCard>
  );
}

function Radar({ scored }: { scored: Scored[] }) {
  const dims = useDims();
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => setPicked(scored.slice(0, 3).map((s) => s.team_id)), [scored.map((s) => s.team_id).join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const defs = METRICS.filter((m) => scored.some((s) => s.z[m.key] != null));
  const option = useMemo(() => {
    const th = chartTheme();
    return {
      ...baseOption(th),
      tooltip: { trigger: 'item', backgroundColor: th.panel, borderColor: th.grid, textStyle: { color: th.fg, fontSize: 12 } },
      legend: { bottom: 0, textStyle: { color: th.muted, fontSize: 11 } },
      radar: {
        indicator: defs.map((m) => ({ name: m.label, min: -2, max: 2 })),
        radius: '62%', splitNumber: 4,
        axisName: { color: th.fg, fontSize: 11 },
        splitLine: { lineStyle: { color: th.grid } }, splitArea: { show: false }, axisLine: { lineStyle: { color: th.grid } },
      },
      series: [{
        type: 'radar',
        data: picked.map((id) => {
          const s = scored.find((x) => x.team_id === id);
          const color = ensureContrast(teamColor(dims, id), th.panel);
          return {
            name: teamName(dims, id),
            value: defs.map((m) => Math.max(-2, Math.min(2, s?.z[m.key] ?? 0))),
            lineStyle: { color, width: 2 }, itemStyle: { color }, areaStyle: { color, opacity: 0.12 },
          };
        }),
      }],
    };
  }, [picked, scored, defs, dims]);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 4 ? [...p.slice(1), id] : [...p, id]));
  return (
    <ChartCard
      id="team_radar"
      controls={<span>Pick up to 4 teams</span>}
      footer={
        <div className="flex flex-wrap gap-1.5">
          {scored.map((s) => (
            <button key={s.team_id} type="button" aria-pressed={picked.includes(s.team_id)} onClick={() => toggle(s.team_id)}
              className={`flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs ${picked.includes(s.team_id) ? 'border-accent text-fg' : 'border-line text-muted'}`}>
              <TeamLogo teamId={s.team_id} size={12} />{teamName(dims, s.team_id)}
            </button>
          ))}
        </div>
      }
    >
      <EChart option={option} height={340} />
    </ChartCard>
  );
}

function Explorer({ scored, hasPace }: { scored: Scored[]; hasPace: boolean }) {
  const dims = useDims();
  const avail = METRICS.filter((m) => scored.some((s) => s.raw[m.key] != null));
  const [xk, setX] = useState('quali_gap');
  const [yk, setY] = useState(hasPace ? 'race_pace' : 'points_per_race');
  const xDef = (avail.find((m) => m.key === xk) ?? avail[0]) as MetricDef;
  const yDef = (avail.find((m) => m.key === yk) ?? avail[1] ?? avail[0]) as MetricDef;
  const option = useMemo(() => {
    const th = chartTheme();
    const rows = scored.filter((s) => s.raw[xDef.key] != null && s.raw[yDef.key] != null);
    return {
      ...baseOption(th),
      tooltip: { trigger: 'item', backgroundColor: th.panel, borderColor: th.grid, textStyle: { color: th.fg, fontSize: 12 }, formatter: (p: { data: { name: string; value: number[] } }) => `<b>${p.data.name}</b><br/>${xDef.label}: ${p.data.value[0].toFixed(xDef.digits)}<br/>${yDef.label}: ${p.data.value[1].toFixed(yDef.digits)}` },
      grid: { left: 56, right: 24, top: 20, bottom: 44 },
      // Axes of "lower is better" metrics are reversed, so the top-right corner is always the best.
      xAxis: valueAxis(th, { scale: true, inverse: xDef.better === 'low', name: `${xDef.label} (${xDef.unit})`, nameLocation: 'middle', nameGap: 28 }),
      yAxis: valueAxis(th, { scale: true, inverse: yDef.better === 'low', name: `${yDef.label} (${yDef.unit})`, nameLocation: 'middle', nameGap: 40 }),
      series: [{
        type: 'scatter', symbolSize: 14,
        data: rows.map((r) => ({
          name: teamName(dims, r.team_id), value: [r.raw[xDef.key], r.raw[yDef.key]],
          itemStyle: { color: ensureContrast(teamColor(dims, r.team_id), th.panel) },
          label: { show: true, formatter: teamName(dims, r.team_id), position: 'right', color: th.fg, fontSize: 11 },
        })),
      }],
    };
  }, [scored, xDef, yDef, dims]);
  const options = avail.map((m) => ({ value: m.key, label: m.label }));
  return (
    <ChartCard
      id="team_scatter"
      controls={<><Select label="X" value={xDef.key} onChange={setX} options={options} /><Select label="Y" value={yDef.key} onChange={setY} options={options} /></>}
    >
      <EChart option={option} height={360} />
    </ChartCard>
  );
}

function Method({ year, hasPace }: { year: number; hasPace: boolean }) {
  return (
    <Panel title="Method and limits">
      <ul className="space-y-2 text-sm">
        {METRICS.map((m) => (
          <li key={m.key}><b>{m.label}</b> <span className="text-muted">({m.better === 'low' ? 'lower' : 'higher'} is better, {m.unit})</span>: {m.help}</li>
        ))}
      </ul>
      <p className="mt-3 text-sm">
        <b>Index.</b> Each metric is turned into a z-score across the teams of {year}: (value − average) / standard deviation, flipped for the metrics where lower is better.
        The Team Performance Index is the weighted mean of the available z-scores. Teams with fewer than half of the season&apos;s races are left out.
      </p>
      <p className="mt-2 text-xs text-muted">
        Limits: the scores describe the season, not the absolute quality of a car. A z-score depends on which teams are in the field, and with ten teams a metric can move a lot with one failed race.
        {!hasPace && ' Race pace needs lap-by-lap data, which exists from 2018; for earlier seasons the index uses the other six metrics.'} The SQL behind the table is open in the{' '}
        <Link className="text-accent hover:underline" to={sqlLabLink(seasonSql(year))}>SQL Lab</Link>.
      </p>
    </Panel>
  );
}
