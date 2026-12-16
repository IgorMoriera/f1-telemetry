// Statistics › Overview: the whole of Formula 1 in numbers, a few records worth knowing, where the drivers
// come from, how the championship grew and how the age of the grid changed.
import { useMemo, useState } from 'react';
import { DriverAvatar, Flag } from '../../components/badges';
import { ChartCard } from '../../components/ChartCard';
import { chartTheme } from '../../components/EChart';
import { baseOption, categoryAxis, valueAxis } from '../../components/chartHelpers';
import { ErrorBox, Panel, riseAt, Segmented, Spinner, useAsync } from '../../components/ui';
import { sql } from '../../data/views';
import { box } from '../../lib/distributions';
import { exactAge, hms } from '../../lib/format';
import { boxOption, Chart, Insight, Tile } from './parts';
import { started } from './shared';

const EARTH_KM = 40075;
const n = (v: number) => Math.round(v).toLocaleString('en-US');

interface Totals {
  races: number; circuits: number; laps: number; all_laps: number; km: number; first_year: number; last_year: number;
  drivers: number; nations: number; teams: number; winners: number; winning_teams: number;
}

const TOTALS = `WITH r AS (SELECT race_id, max(laps) AS lead_laps, sum(laps) AS all_laps FROM results WHERE session = 'R' GROUP BY 1),
s AS (SELECT count(*) AS races, count(DISTINCT ra.circuit_id) AS circuits, CAST(sum(r.lead_laps) AS INTEGER) AS laps,
    CAST(sum(r.all_laps) AS INTEGER) AS all_laps, CAST(sum(r.lead_laps * ra.length_km) AS DOUBLE) AS km,
    min(ra.year) AS first_year, max(ra.year) AS last_year
  FROM r JOIN races ra USING (race_id)),
d AS (SELECT count(*) AS drivers, count(DISTINCT country_id) AS nations FROM drivers WHERE starts > 0),
c AS (SELECT count(*) AS teams, count(*) FILTER (WHERE wins > 0) AS winning_teams FROM teams WHERE starts > 0),
w AS (SELECT count(DISTINCT driver_id) AS winners FROM results WHERE session = 'R' AND position = 1)
SELECT * FROM s, d, c, w`;

export default function Overview() {
  const totals = useAsync(() => sql<Totals>(TOTALS), []);
  const t = totals.data?.[0];

  return (
    <div className="space-y-6">
      {totals.error ? <ErrorBox error={totals.error} /> : !t ? <Spinner label="Counting every lap since 1950…" /> : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          <Tile index={0} value={n(t.races)} label="Grands Prix" note={`${t.first_year} to ${t.last_year}`} />
          <Tile index={1} value={n(t.circuits)} label="Circuits raced on" />
          <Tile index={2} value={n(t.drivers)} label="Drivers who started a race" />
          <Tile index={3} value={n(t.nations)} label="Nationalities on the grid" />
          <Tile index={4} value={n(t.teams)} label="Constructors" />
          <Tile index={5} value={n(t.winners)} label="Different race winners" note={`${((100 * t.winners) / t.drivers).toFixed(0)}% of all drivers ever won`} />
          <Tile index={6} value={n(t.winning_teams)} label="Constructors with a win" note={`out of ${n(t.teams)}`} />
          <Tile index={7} value={n(t.laps)} label="Race laps led to the flag" note="Laps completed by the winner of each race" />
          <Tile index={8} value={n(t.all_laps)} label="Laps driven in races, all cars" />
          <Tile index={9} value={`${n(t.km)} km`} label="Distance raced by the winners" note={`About ${(t.km / EARTH_KM).toFixed(1)} times around the Earth`} />
        </div>
      )}

      <Records />
      <Nations />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Growth />
        <Ages />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------

interface RecordRow { who: string; v: number; detail: string | null; driver_id?: string; iso2?: string | null; dob?: string; date?: string }

const WINNERS = `FROM results r JOIN drivers d ON d.driver_id = r.driver_id JOIN races ra ON ra.race_id = r.race_id
WHERE r.session = 'R' AND r.position = 1`;
const AGE = `date_diff('day', CAST(d.dob AS DATE), CAST(ra.date AS DATE))`;
const RACE_NAME = `CAST(ra.year AS VARCHAR) || ' ' || ra.gp_name || ' Grand Prix'`;

const ordinal = (v: number) => `${v}${['th', 'st', 'nd', 'rd'][v % 10 < 4 && Math.floor((v % 100) / 10) !== 1 ? v % 10 : 0]}`;
const winnerAge = (order: 'ASC' | 'DESC') =>
  `SELECT d.name AS who, d.driver_id, ${AGE} AS v, ${RACE_NAME} AS detail, d.dob, ra.date ${WINNERS} AND d.dob IS NOT NULL ORDER BY v ${order} LIMIT 1`;

const RECORDS: { title: string; query: string; value: (v: number, row: RecordRow) => string }[] = [
  { title: 'Youngest race winner', query: winnerAge('ASC'), value: (_, r) => exactAge(r.dob!, r.date!) },
  { title: 'Oldest race winner', query: winnerAge('DESC'), value: (_, r) => exactAge(r.dob!, r.date!) },
  {
    title: 'Won from furthest back',
    query: `SELECT d.name AS who, d.driver_id, r.grid AS v, ${RACE_NAME} AS detail ${WINNERS} AND r.grid IS NOT NULL ORDER BY r.grid DESC, ra.year DESC LIMIT 1`,
    value: (v) => `P${v} on the grid`,
  },
  {
    title: 'Longest wait for a first win',
    query: `WITH s AS (SELECT driver_id, position, row_number() OVER (PARTITION BY driver_id ORDER BY year, round) AS start
  FROM driver_results WHERE session = 'R' AND ${started()}),
f AS (SELECT driver_id, min(start) AS start FROM s WHERE position = 1 GROUP BY 1)
SELECT d.name AS who, d.driver_id, f.start AS v, NULL AS detail FROM f JOIN drivers d ON d.driver_id = f.driver_id ORDER BY v DESC LIMIT 1`,
    value: (v) => `${ordinal(v)} start`,
  },
  {
    title: 'Most races without ever winning',
    query: `SELECT d.name AS who, d.driver_id, count(DISTINCT r.race_id) AS v, NULL AS detail FROM results r JOIN drivers d ON d.driver_id = r.driver_id
WHERE r.session = 'R' AND ${started('r.')} AND d.wins = 0 GROUP BY d.name, d.driver_id ORDER BY v DESC LIMIT 1`,
    value: (v) => `${v} races`,
  },
  {
    title: 'Most wins without a title',
    query: `SELECT name AS who, driver_id, wins AS v, CAST(podiums AS VARCHAR) || ' podiums' AS detail FROM drivers WHERE titles = 0 ORDER BY wins DESC LIMIT 1`,
    value: (v) => `${v} wins`,
  },
  {
    title: 'Closest finish',
    query: `SELECT d.name AS who, d.driver_id, s.gap_ms AS v, ${RACE_NAME} AS detail FROM results s
JOIN results r ON r.race_id = s.race_id AND r.session = 'R' AND r.position = 1
JOIN drivers d ON d.driver_id = r.driver_id JOIN races ra ON ra.race_id = r.race_id
WHERE s.session = 'R' AND s.position = 2 AND s.gap_ms > 0 ORDER BY s.gap_ms LIMIT 1`,
    value: (v) => `${(v / 1000).toFixed(3)} s`,
  },
  {
    title: 'Biggest winning margin',
    query: `SELECT d.name AS who, d.driver_id, s.gap_ms AS v, ${RACE_NAME} AS detail FROM results s
JOIN results r ON r.race_id = s.race_id AND r.session = 'R' AND r.position = 1
JOIN drivers d ON d.driver_id = r.driver_id JOIN races ra ON ra.race_id = r.race_id
WHERE s.session = 'R' AND s.position = 2 AND s.gap_ms IS NOT NULL ORDER BY s.gap_ms DESC LIMIT 1`,
    value: (v) => hms(v),
  },
  {
    title: 'Fewest cars classified',
    query: `SELECT ${RACE_NAME} AS who, count(r.position) AS v, CAST(count(*) AS VARCHAR) || ' cars were entered' AS detail
FROM results r JOIN races ra ON ra.race_id = r.race_id WHERE r.session = 'R' GROUP BY ra.year, ra.gp_name, ra.race_id
HAVING count(r.position) > 0 ORDER BY v, ra.year DESC LIMIT 1`,
    value: (v) => `${v} cars`,
  },
  {
    title: 'Most different winners in a season',
    query: `SELECT CAST(year AS VARCHAR) || ' season' AS who, count(DISTINCT driver_id) AS v, CAST(count(DISTINCT race_id) AS VARCHAR) || ' races' AS detail
FROM results WHERE session = 'R' AND position = 1 GROUP BY year ORDER BY v DESC, year DESC LIMIT 1`,
    value: (v) => `${v} winners`,
  },
  {
    title: 'Busiest circuit',
    query: `SELECT c.name AS who, count(DISTINCT r.race_id) AS v, NULL AS detail FROM results r JOIN races ra ON ra.race_id = r.race_id
JOIN circuits c ON c.circuit_id = ra.circuit_id WHERE r.session = 'R' GROUP BY c.name ORDER BY v DESC LIMIT 1`,
    value: (v) => `${v} Grands Prix`,
  },
  {
    title: 'Country with most champions',
    query: `SELECT c.name AS who, any_value(c.iso2) AS iso2, count(*) AS v, CAST(sum(d.titles) AS VARCHAR) || ' titles between them' AS detail
FROM drivers d JOIN countries c ON c.country_id = d.country_id WHERE d.titles > 0 GROUP BY c.name ORDER BY v DESC, sum(d.titles) DESC LIMIT 1`,
    value: (v) => `${v} champions`,
  },
];

function Records() {
  const { data, error } = useAsync(() => Promise.all(RECORDS.map((r) => sql<RecordRow>(r.query).then((rows) => rows[0]))), []);
  return (
    <Panel title="Records worth knowing" info="st_records">
      {error ? <ErrorBox error={error} /> : !data ? <Spinner /> : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {RECORDS.map((r, i) => data[i] && (
            <div key={r.title} className="rise rounded-lg border border-line bg-panel2 p-4" style={riseAt(i)}>
              <div className="text-xs font-semibold uppercase tracking-wide text-accent">{r.title}</div>
              <div className="num mt-1 text-xl font-semibold">{r.value(data[i].v, data[i])}</div>
              <div className="mt-2 flex items-center gap-2.5">
                {data[i].driver_id && <DriverAvatar driverId={data[i].driver_id} size={36} />}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-sm">{data[i].iso2 && <Flag iso2={data[i].iso2} />}{data[i].who}</div>
                  {data[i].detail && <div className="text-xs text-muted">{data[i].detail}</div>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

// ---------------------------------------------------------------------------------------------------------------

interface NationRow { country: string; iso2: string | null; drivers: number; winners: number; champions: number }

const NATIONS = `SELECT c.name AS country, c.iso2, count(*) AS drivers, count(*) FILTER (WHERE d.wins > 0) AS winners,
  count(*) FILTER (WHERE d.titles > 0) AS champions
FROM drivers d JOIN countries c ON c.country_id = d.country_id WHERE d.starts > 0 GROUP BY c.name, c.iso2 ORDER BY drivers DESC, c.name`;

const MEASURES = { drivers: 'Drivers', winners: 'Race winners', champions: 'Champions' } as const;
type Measure = keyof typeof MEASURES;

const TILE_COLORS = ['#e10600', '#b8352f', '#8f4a8c', '#5560b8', '#2f7fb5', '#238f8a', '#3d8f4f', '#8a8a2c', '#b8742a'];

function Nations() {
  const { data, error } = useAsync(() => sql<NationRow>(NATIONS), []);
  const [measure, setMeasure] = useState<Measure>('drivers');
  const ranked = useMemo(
    () => (data ?? []).filter((r) => r[measure] > 0).sort((a, b) => b[measure] - a[measure] || a.country.localeCompare(b.country)),
    [data, measure],
  );
  const option = useMemo(() => {
    if (!ranked.length) return null;
    const th = chartTheme();
    return {
      ...baseOption(th),
      tooltip: {
        ...baseOption(th).tooltip,
        trigger: 'item',
        formatter: (p: { name: string }) => {
          const r = ranked.find((x) => x.country === p.name);
          return r ? `<b>${r.country}</b><br/>${r.drivers} drivers<br/>${r.winners} race winners<br/>${r.champions} world champions` : '';
        },
      },
      series: [{
        type: 'treemap',
        roam: false,
        nodeClick: false,
        breadcrumb: { show: false },
        left: 0, right: 0, top: 0, bottom: 0,
        label: { show: true, formatter: '{b}\n{c}', color: '#fff', fontSize: 12, overflow: 'truncate' },
        itemStyle: { borderColor: th.panel, borderWidth: 2, gapWidth: 2 },
        data: ranked.map((r, i) => ({ name: r.country, value: r[measure], itemStyle: { color: TILE_COLORS[i % TILE_COLORS.length] } })),
      }],
    };
  }, [ranked, measure]);

  const total = ranked.reduce((s, r) => s + r[measure], 0);
  const top = ranked.slice(0, 3).reduce((s, r) => s + r[measure], 0);

  return (
    <ChartCard id="st_nations" controls={<Segmented value={measure} onChange={setMeasure} options={(Object.keys(MEASURES) as Measure[]).map((k) => ({ value: k, label: MEASURES[k] }))} />}>
      <Chart option={option} loading={!data} error={error} height={340} />
      {ranked.length > 0 && (
        <>
          <ol className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {ranked.slice(0, 8).map((r) => (
              <li key={r.country} className="flex items-center gap-1.5"><Flag iso2={r.iso2} />{r.country} <b className="num">{r[measure]}</b></li>
            ))}
          </ol>
          <Insight>
            {ranked.length} countries have produced {measure === 'drivers' ? 'a Formula 1 driver' : measure === 'winners' ? 'a race winner' : 'a world champion'}.
            The top three ({ranked.slice(0, 3).map((r) => r.country).join(', ')}) account for {((100 * top) / total).toFixed(0)}% of them.
          </Insight>
        </>
      )}
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------------------------------------------

interface GrowthRow { year: number; races: number; drivers: number; circuits: number }

const GROWTH = `SELECT ra.year, count(DISTINCT ra.race_id) AS races, count(DISTINCT r.driver_id) AS drivers, count(DISTINCT ra.circuit_id) AS circuits
FROM results r JOIN races ra ON ra.race_id = r.race_id WHERE r.session = 'R' GROUP BY ra.year ORDER BY ra.year`;

function Growth() {
  const { data, error } = useAsync(() => sql<GrowthRow>(GROWTH), []);
  const option = useMemo(() => {
    if (!data?.length) return null;
    const th = chartTheme();
    return {
      ...baseOption(th),
      tooltip: { ...baseOption(th).tooltip, axisPointer: { type: 'line' } },
      legend: { top: 0, textStyle: { color: th.muted, fontSize: 11 } },
      grid: { left: 36, right: 40, top: 34, bottom: 28 },
      xAxis: categoryAxis(th, data.map((r) => r.year)),
      yAxis: [valueAxis(th, { name: 'Races' }), valueAxis(th, { name: 'Drivers', splitLine: { show: false } })],
      series: [
        { name: 'Races in the season', type: 'bar', data: data.map((r) => r.races), itemStyle: { color: '#e10600' } },
        { name: 'Drivers who raced', type: 'line', yAxisIndex: 1, data: data.map((r) => r.drivers), symbol: 'none', lineStyle: { color: th.fg, width: 2 }, itemStyle: { color: th.fg } },
      ],
    };
  }, [data]);
  const first = data?.[0];
  const last = data?.[data.length - 1];
  return (
    <ChartCard id="st_growth">
      <Chart option={option} loading={!data} error={error} />
      {first && last && (
        <Insight>
          The {first.year} season had {first.races} races and {first.drivers} different drivers; {last.year} had {last.races} races and {last.drivers} drivers.
          {last.races > first.races && last.drivers < first.drivers ? ' More racing, by far fewer people.' : ''}
        </Insight>
      )}
    </ChartCard>
  );
}

const AGES = `SELECT (r.year // 10) * 10 AS decade, ${AGE} / 365.2425 AS age
FROM results r JOIN drivers d ON d.driver_id = r.driver_id JOIN races ra ON ra.race_id = r.race_id
WHERE r.session = 'R' AND ${started('r.')} AND d.dob IS NOT NULL`;

function Ages() {
  const { data, error } = useAsync(() => sql<{ decade: number; age: number }>(AGES), []);
  const decades = useMemo(() => {
    const m = new Map<number, number[]>();
    for (const r of data ?? []) m.set(r.decade, [...(m.get(r.decade) ?? []), r.age]);
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [data]);
  const option = useMemo(
    () => boxOption(chartTheme(), decades.map(([d, values]) => ({ name: `${d}s`, color: '#4da3ff', values })), { yName: 'Age at the race', format: (v) => v.toFixed(0) }),
    [decades],
  );
  const first = decades[0];
  const last = decades[decades.length - 1];
  return (
    <ChartCard id="st_ages">
      <Chart option={option} loading={!data} error={error} />
      {first && last && (
        <Insight>
          The typical (median) driver on the grid was {box(first[1])!.median.toFixed(0)} years old in the {first[0]}s and is {box(last[1])!.median.toFixed(0)} in the {last[0]}s.
        </Insight>
      )}
    </ChartCard>
  );
}
