// Statistics › Seasons: up to four championships side by side (how open they were, how close the field was,
// how the title fight unfolded) and a map that places every season since 1950.
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChartCard } from '../../components/ChartCard';
import { chartTheme } from '../../components/EChart';
import { baseOption, valueAxis } from '../../components/chartHelpers';
import { ErrorBox, Spinner, useAsync } from '../../components/ui';
import { driverName, useDims } from '../../data/dims';
import { sql } from '../../data/views';
import { ensureContrast } from '../../lib/colors';
import { quantile } from '../../lib/distributions';
import { boxOption, Chart, CompareTable, FilterBar, Insight, MultiPicker, type CompareRow, type Series } from './parts';
import { started } from './shared';

interface Season {
  year: number; races: number; drivers: number; winners: number; winning_teams: number; polesitters: number;
  podium_drivers: number; finish_rate: number; top_wins: number; margin: number | null;
  leader: string; champion: boolean; title_gap: number | null;
}
interface QualiGap { year: number; gap: number }
interface Step { year: number; round: number; rounds: number; lead: number; leader: string }
interface Margin { year: number; s: number }

const PALETTE = ['#e10600', '#4da3ff', '#ffd33d', '#3ddc84'];

/** First and second of a championship table. Numbered here because drivers level on points can share a position. */
const PLACE = 'row_number() OVER (PARTITION BY s.year, s.round ORDER BY s.position NULLS LAST, s.points DESC)';

const ALL_SEASONS = `WITH r AS (
  SELECT year, count(DISTINCT race_id) AS races, count(DISTINCT driver_id) AS drivers,
    count(DISTINCT CASE WHEN position = 1 THEN driver_id END) AS winners,
    count(DISTINCT CASE WHEN position = 1 THEN team_id END) AS winning_teams,
    count(DISTINCT CASE WHEN pole THEN driver_id END) AS polesitters,
    count(DISTINCT CASE WHEN position <= 3 THEN driver_id END) AS podium_drivers,
    100.0 * count(*) FILTER (WHERE position IS NOT NULL) / count(*) AS finish_rate
  FROM results WHERE session = 'R' AND ${started()} GROUP BY year),
w AS (SELECT year, max(n) AS top_wins FROM (
  SELECT year, driver_id, count(*) AS n FROM results WHERE session = 'R' AND position = 1 GROUP BY year, driver_id) GROUP BY year),
m AS (SELECT year, median(gap_ms) / 1000.0 AS margin FROM results WHERE session = 'R' AND position = 2 AND gap_ms > 0 GROUP BY year),
final AS (SELECT year, max(round) AS round FROM standings_drivers GROUP BY year),
table_end AS (SELECT s.year, s.driver_id, s.points, s.champion, ${PLACE} AS place
  FROM standings_drivers s JOIN final ON final.year = s.year AND final.round = s.round),
t AS (SELECT year, max(points) FILTER (WHERE place = 1) AS p1, max(points) FILTER (WHERE place = 2) AS p2,
    any_value(driver_id) FILTER (WHERE place = 1) AS leader, bool_or(champion) AS champion
  FROM table_end GROUP BY year)
SELECT r.*, w.top_wins, m.margin, t.leader, t.champion, 100.0 * (t.p1 - t.p2) / t.p1 AS title_gap
FROM r JOIN w ON w.year = r.year JOIN t ON t.year = r.year LEFT JOIN m ON m.year = r.year ORDER BY r.year`;

/** Lead of the championship leader after every round, counted in race wins so that points systems can be compared. */
const titleSteps = (list: string) => `WITH win AS (
  SELECT year, median(points) AS w FROM results WHERE session = 'R' AND position = 1 AND points > 0 AND year IN (${list}) GROUP BY year),
total AS (SELECT year, count(*) AS n FROM races WHERE year IN (${list}) GROUP BY year),
ranked AS (SELECT s.year, s.round, s.driver_id, s.points, ${PLACE} AS place FROM standings_drivers s WHERE s.year IN (${list}))
SELECT s.year, s.round, any_value(total.n) AS rounds,
  CAST((max(s.points) FILTER (WHERE s.place = 1) - coalesce(max(s.points) FILTER (WHERE s.place = 2), 0)) / any_value(win.w) AS DOUBLE) AS lead,
  any_value(s.driver_id) FILTER (WHERE s.place = 1) AS leader
FROM ranked s JOIN win ON win.year = s.year JOIN total ON total.year = s.year
GROUP BY s.year, s.round ORDER BY s.year, s.round`;

export default function Seasons() {
  const dims = useDims();
  const [params, setParams] = useSearchParams();
  const last = dims.years[dims.years.length - 1] ?? new Date().getFullYear();
  const picked = (params.get('y') ?? `${last - 1},${last}`).split(',').map(Number).filter((y) => dims.years.includes(y)).slice(0, 4);
  const years = picked.length ? picked : [last];
  const list = years.join(', ');
  const choices = useMemo(() => [...dims.years].reverse().map((y) => ({ value: String(y), label: String(y) })), [dims]);
  const colors = PALETTE.map((c) => ensureContrast(c, chartTheme().panel));

  const all = useAsync(() => sql<Season>(ALL_SEASONS), []);
  const detail = useAsync(
    () => Promise.all([
      sql<QualiGap>(`WITH pole AS (SELECT race_id, min(best_ms) AS t FROM qualifying WHERE session = 'Q' AND best_ms > 0 GROUP BY race_id)
SELECT q.year, 100.0 * (q.best_ms - pole.t) / pole.t AS gap FROM qualifying q JOIN pole ON pole.race_id = q.race_id
WHERE q.session = 'Q' AND q.best_ms > 0 AND q.year IN (${list})`),
      sql<Step>(titleSteps(list)),
      sql<Margin>(`SELECT year, gap_ms / 1000.0 AS s FROM results WHERE session = 'R' AND position = 2 AND gap_ms > 0 AND year IN (${list})`),
    ]),
    [list],
  );

  // What belongs to the seasons picked a moment ago is never shown under the new ones.
  const fresh = detail.loading ? undefined : detail.data;
  const selected = years.flatMap((y) => all.data?.find((s) => s.year === y) ?? []);

  const rows: CompareRow<Season>[] = [
    {
      label: 'Champion', value: () => 0, best: null,
      show: (_, s) => <>{driverName(dims, s.leader)}{!s.champion && <span className="text-muted"> (leading)</span>}</>,
    },
    { label: 'Races', value: (s) => s.races, show: String, best: null },
    { label: 'Different race winners', value: (s) => s.winners, show: String, best: 'high' },
    { label: 'Different winning teams', value: (s) => s.winning_teams, show: String, best: 'high' },
    { label: 'Different drivers on the podium', value: (s) => s.podium_drivers, show: String, best: 'high' },
    { label: 'Different drivers on pole', value: (s) => s.polesitters, show: String, best: 'high' },
    { label: 'Most wins by one driver', value: (s) => (100 * s.top_wins) / s.races, show: (v, s) => `${s.top_wins} of ${s.races} (${v.toFixed(0)}%)`, best: 'low' },
    { label: 'Title won by (share of the champion’s points)', value: (s) => s.title_gap ?? NaN, show: (v) => `${v.toFixed(1)}%`, best: 'low' },
    { label: 'Typical winning margin', value: (s) => s.margin ?? NaN, show: (v) => `${v.toFixed(1)} s`, best: 'low' },
    { label: 'Cars that reached the finish', value: (s) => s.finish_rate, show: (v) => `${v.toFixed(0)}%`, best: 'high' },
  ];

  return (
    <>
      <FilterBar>
        <MultiPicker
          noun="season"
          choices={choices}
          value={years.map(String)}
          onChange={(v) => setParams({ y: v.join(',') }, { replace: true })}
          colors={colors}
          listId="stats-seasons"
        />
      </FilterBar>
      {all.error ? <ErrorBox error={all.error} /> : !all.data ? <Spinner /> : (
        <div className="space-y-4">
          <CompareTable
            info="st_season_table"
            title="Season against season"
            note="★ marks the more open or closer season"
            items={selected}
            keyOf={(s) => String(s.year)}
            head={(s) => <span className="num text-base font-semibold" style={{ color: colors[years.indexOf(s.year)] }}>{s.year}</span>}
            rows={rows}
          />
          <TitleFight years={years} colors={colors} steps={fresh?.[1]} loading={detail.loading} error={detail.error} />
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Field years={years} colors={colors} gaps={fresh?.[0]} loading={detail.loading} error={detail.error} />
            <Margins years={years} colors={colors} margins={fresh?.[2]} loading={detail.loading} error={detail.error} />
          </div>
          <SeasonMap all={all.data} years={years} colors={colors} />
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------------------------------------------

interface DetailProps { years: number[]; colors: string[]; loading: boolean; error: unknown }

function TitleFight({ years, colors, steps, loading, error }: DetailProps & { steps?: Step[] }) {
  const dims = useDims();
  const lines = years.map((y) => (steps ?? []).filter((s) => s.year === y));
  const th = chartTheme();
  const option = lines.some((l) => l.length)
    ? {
        ...baseOption(th),
        tooltip: {
          ...baseOption(th).tooltip,
          trigger: 'item',
          formatter: (p: { data: { step: Step } }) => {
            const s = p.data.step;
            return `<b>${s.year}</b>, after race ${s.round} of ${s.rounds}<br/>${driverName(dims, s.leader)} led by ${s.lead.toFixed(1)} race wins`;
          },
        },
        legend: { top: 0, textStyle: { color: th.muted, fontSize: 11 } },
        grid: { left: 44, right: 20, top: 44, bottom: 44 },
        xAxis: valueAxis(th, { min: 0, max: 100, name: 'Share of the season completed', nameLocation: 'middle', nameGap: 28, axisLabel: { color: th.muted, formatter: '{value}%' } }),
        yAxis: valueAxis(th, { min: 0, name: 'Lead over second place, in race wins' }),
        series: years.map((y, i) => ({
          name: String(y),
          type: 'line',
          symbolSize: 6,
          lineStyle: { color: colors[i], width: 2 },
          itemStyle: { color: colors[i] },
          data: lines[i].map((s) => ({ value: [+((100 * s.round) / s.rounds).toFixed(1), +s.lead.toFixed(2)], step: s })),
        })),
      }
    : null;

  return (
    <ChartCard id="st_title_fight">
      <Chart option={option} loading={loading} error={error} height={340} />
      {lines.map((l, i) => {
        if (!l.length) return null;
        const changes = l.filter((s, k) => k > 0 && s.leader !== l[k - 1].leader).length;
        const end = l[l.length - 1];
        return (
          <Insight key={years[i]}>
            <b style={{ color: colors[i] }}>{years[i]}</b>: the championship lead {changes === 0 ? 'never changed hands' : `changed hands ${changes === 1 ? 'once' : changes === 2 ? 'twice' : `${changes} times`}`}.
            {' '}{driverName(dims, end.leader)} ended {end.lead < 1 ? 'less than one race win' : `${end.lead.toFixed(1)} race wins`} ahead.
          </Insight>
        );
      })}
    </ChartCard>
  );
}

const median = (v: number[]) => quantile([...v].sort((a, b) => a - b), 0.5);

function Field({ years, colors, gaps, loading, error }: DetailProps & { gaps?: QualiGap[] }) {
  const items: Series[] = years.map((y, i) => ({ name: String(y), color: colors[i], values: (gaps ?? []).filter((g) => g.year === y && g.gap < 10).map((g) => g.gap) }));
  const filled = items.filter((s) => s.values.length);
  const tightest = [...filled].sort((a, b) => median(a.values) - median(b.values))[0];
  return (
    <ChartCard id="st_season_field">
      <Chart option={boxOption(chartTheme(), items, { yName: 'Gap to pole in qualifying', format: (v) => `+${v.toFixed(1)}%` })} loading={loading} error={error} />
      {filled.length > 1 && tightest && (
        <Insight>
          <b style={{ color: tightest.color }}>{tightest.name}</b> had the tightest field: half of the cars qualified within {median(tightest.values).toFixed(2)}% of pole position.
        </Insight>
      )}
    </ChartCard>
  );
}

function Margins({ years, colors, margins, loading, error }: DetailProps & { margins?: Margin[] }) {
  const items: Series[] = years.map((y, i) => ({ name: String(y), color: colors[i], values: (margins ?? []).filter((m) => m.year === y).map((m) => m.s) }));
  const close = items.filter((s) => s.values.length).map((s) => ({ ...s, n: s.values.filter((v) => v < 2).length }));
  return (
    <ChartCard id="st_season_margins">
      <Chart option={boxOption(chartTheme(), items, { yName: 'Winner ahead of second place', format: (v) => `${v.toFixed(0)} s` })} loading={loading} error={error} />
      {close.length > 0 && (
        <Insight>Races won by less than 2 seconds: {close.map((s) => `${s.n} of ${s.values.length} in ${s.name}`).join(', ')}.</Insight>
      )}
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------------------------------------------

function SeasonMap({ all, years, colors }: { all: Season[]; years: number[]; colors: string[] }) {
  const dims = useDims();
  const th = chartTheme();
  const done = all.filter((s) => s.title_gap != null);
  const per10 = (s: Season) => (10 * s.winners) / s.races;
  const option = {
    ...baseOption(th),
    tooltip: {
      ...baseOption(th).tooltip,
      trigger: 'item',
      formatter: (p: { data: { season: Season } }) => {
        const s = p.data.season;
        return `<b>${s.year}</b>: ${driverName(dims, s.leader)}<br/>${s.winners} different winners in ${s.races} races<br/>Title won by ${s.title_gap!.toFixed(1)}%`;
      },
    },
    grid: { left: 48, right: 20, top: 34, bottom: 44 },
    xAxis: valueAxis(th, { name: 'Winners per 10 races', nameLocation: 'middle', nameGap: 28, scale: true }),
    yAxis: valueAxis(th, { name: 'Title gap (lower is closer)', axisLabel: { color: th.muted, formatter: '{value}%' } }),
    series: [
      {
        type: 'scatter',
        symbolSize: 8,
        itemStyle: { color: th.muted, opacity: 0.55 },
        data: done.filter((s) => !years.includes(s.year)).map((s) => ({ value: [per10(s), s.title_gap], season: s })),
      },
      {
        type: 'scatter',
        symbolSize: 15,
        z: 5,
        label: { show: true, position: 'top', color: th.fg, fontWeight: 'bold', formatter: (p: { data: { season: Season } }) => String(p.data.season.year) },
        data: done.filter((s) => years.includes(s.year)).map((s) => ({ value: [per10(s), s.title_gap], season: s, itemStyle: { color: colors[years.indexOf(s.year)] } })),
      },
    ],
  };
  const finished = done.filter((s) => s.champion);
  const closest = [...finished].sort((a, b) => a.title_gap! - b.title_gap!)[0];
  const varied = [...finished].sort((a, b) => per10(b) - per10(a))[0];
  return (
    <ChartCard id="st_season_map">
      <Chart option={option} height={380} />
      {closest && varied && (
        <Insight>
          The closest title fight ever was {closest.year}: first and second were only {closest.title_gap!.toFixed(1)}% apart in points. The most varied season was{' '}
          {varied.year}, with {varied.winners} different winners in {varied.races} races.
        </Insight>
      )}
    </ChartCard>
  );
}
