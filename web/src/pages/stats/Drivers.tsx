// Statistics › Drivers: one driver in depth, or up to four side by side. Finishing positions and the gap to
// the team-mate as distributions, box plots, the shape of the career and, from 2018, how steady the race pace was.
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DriverAvatar } from '../../components/badges';
import { ChartCard } from '../../components/ChartCard';
import { chartTheme } from '../../components/EChart';
import { baseOption, valueAxis } from '../../components/chartHelpers';
import { Empty, ErrorBox, Segmented, Select, Spinner, useAsync } from '../../components/ui';
import { parquet, query } from '../../data/duck';
import { driverName, teamColor, useDims } from '../../data/dims';
import { getSessions } from '../../data/session';
import { ident, int, sql } from '../../data/views';
import { box, quantile, shape, summary } from '../../lib/distributions';
import { driverIdByCode } from '../../lib/drivers';
import { mean } from '../../lib/stats';
import { boxOption, Chart, CompareTable, distinctColors, distributionOption, FilterBar, Insight, MultiPicker, type CompareRow, type Series, type Trend } from './parts';
import { idList, started, teammateGap } from './shared';

export interface Entry {
  driver_id: string; year: number; round: number; team_id: string; position: number | null; grid: number | null;
  points: number | null; status_class: string; pole: boolean | null; gap: number | null;
}

export interface Career {
  id: string; name: string; color: string; entries: Entry[];
  finishes: number[]; gaps: number[]; gains: number[];
}

/** The lists the distributions and the side-by-side table are made from, for any set of race entries. */
const figures = (entries: Entry[]) => ({
  finishes: entries.flatMap((e) => (e.position != null ? [e.position] : [])),
  gaps: entries.flatMap((e) => (e.gap != null ? [e.gap] : [])),
  gains: entries.flatMap((e) => (e.position != null && e.grid != null && e.grid > 0 ? [e.grid - e.position] : [])),
});

const median = (v: number[]) => quantile([...v].sort((a, b) => a - b), 0.5);
const pct = (k: number, n: number) => (n ? (100 * k) / n : NaN);
const signed = (v: number, digits = 2) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(digits)}`;

export default function Drivers() {
  const dims = useDims();
  const [params, setParams] = useSearchParams();
  const first = dims.years[0] ?? 1950;
  const last = dims.years[dims.years.length - 1] ?? new Date().getFullYear();
  const ids = (params.get('d') ?? 'max-verstappen,lewis-hamilton').split(',').map(ident).filter((v) => dims.drivers[v]).slice(0, 4);
  const from = Math.min(Math.max(int(params.get('from') ?? first), first), last);
  const to = Math.max(Math.min(int(params.get('to') ?? last), last), from);
  const set = (patch: Record<string, string>) => setParams({ d: ids.join(','), from: String(from), to: String(to), ...patch }, { replace: true });
  const years = dims.years.map((y) => ({ value: y, label: String(y) }));
  const choices = useMemo(
    () => Object.entries(dims.drivers).map(([value, d]) => ({ value, label: d.n })).sort((a, b) => a.label.localeCompare(b.label)),
    [dims],
  );

  const text = `WITH mate AS (${teammateGap(idList(ids))})
SELECT r.driver_id, r.year, r.round, r.team_id, r.position, r.grid, r.points, r.status_class, r.pole, mate.gap
FROM driver_results r LEFT JOIN mate ON mate.race_id = r.race_id AND mate.driver_id = r.driver_id
WHERE r.session = 'R' AND ${started('r.')} AND r.driver_id IN (${idList(ids)}) AND r.year BETWEEN ${from} AND ${to}
ORDER BY r.year, r.round`;
  const { data, error, loading } = useAsync(() => sql<Entry>(text), [text]);

  const careers: Career[] = useMemo(() => {
    const panel = chartTheme().panel;
    const mine = ids.map((id) => (data ?? []).filter((e) => e.driver_id === id));
    const colors = distinctColors(mine.map((e) => teamColor(dims, e[e.length - 1]?.team_id)), panel);
    return ids.map((id, i) => ({
      id,
      name: driverName(dims, id),
      color: colors[i],
      entries: mine[i],
      ...figures(mine[i]),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, ids.join(','), dims]);

  const shown = careers.filter((c) => c.entries.length);

  // Today's drivers: those who started at least half of the races of the latest season.
  const latest = useAsync(
    () => sql<{ driver_id: string; n: number; rounds: number }>(`SELECT driver_id, count(*) AS n,
  (SELECT max(round) FROM results WHERE session = 'R' AND year = ${int(last)}) AS rounds
FROM results WHERE session = 'R' AND ${started()} AND year = ${int(last)} AND driver_id IN (${idList(ids)}) GROUP BY driver_id`),
    [ids.join(','), last],
  );
  const current = useMemo(() => new Set((latest.data ?? []).filter((r) => 2 * r.n >= r.rounds).map((r) => r.driver_id)), [latest.data]);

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
          noun="driver" choices={choices} value={ids} onChange={(v) => set({ d: v.join(',') })} colors={careers.map((c) => c.color)} listId="stats-drivers"
          mark={(id) => <DriverAvatar driverId={id} size={24} color={careers.find((c) => c.id === id)?.color} />}
        />
      </FilterBar>

      {error ? <ErrorBox error={error} /> : loading && !data ? <Spinner /> : !shown.length ? (
        <Empty>No race starts for this choice between {from} and {to}. Try a wider range of seasons.</Empty>
      ) : (
        <div className={`space-y-4 transition-opacity ${loading ? 'opacity-50' : ''}`} aria-busy={loading}>
          <Glance careers={shown} current={current} />
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <FinishShape careers={shown} />
            <MateGap careers={shown} />
          </div>
          <Spread careers={shown} />
          <Arc careers={shown} />
          <RacePace careers={shown} from={from} to={to} />
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------------------------------------------

const winRate = (c: Career) => pct(c.entries.filter((e) => e.position === 1).length, c.entries.length);
const poleRate = (c: Career) => pct(c.entries.filter((e) => e.pole).length, c.entries.length);
const podiumRate = (c: Career) => pct(c.entries.filter((e) => e.position != null && e.position <= 3).length, c.entries.length);
const retiredRate = (c: Career) => pct(c.entries.filter((e) => e.position == null).length, c.entries.length);
const aheadOfMate = (c: Career) => pct(c.gaps.filter((g) => g < 0).length, c.gaps.length);
const placesGained = (c: Career) => (c.gains.length ? mean(c.gains) : NaN);
const percent = (digits: number) => (v: number) => `${v.toFixed(digits)}%`;

/** A driver needs this many starts in the latest season, and this many before it, for the arrow to mean anything. */
const MIN_RECENT = 5;
const MIN_BEFORE = 10;

/**
 * Which way a measure is moving for a driver on today's grid: the latest season in the selected years against all the
 * seasons before it. Differences smaller than `flat` count as no change.
 */
function trendOf(c: Career, current: Set<string>, value: (c: Career) => number, show: (v: number) => string, flat: number): Trend | null {
  if (!current.has(c.id) || !c.entries.length) return null;
  const year = Math.max(...c.entries.map((e) => e.year));
  const part = (entries: Entry[]): Career => ({ ...c, entries, ...figures(entries) });
  const recent = part(c.entries.filter((e) => e.year === year));
  const before = part(c.entries.filter((e) => e.year < year));
  if (recent.entries.length < MIN_RECENT || before.entries.length < MIN_BEFORE) return null;
  const [then, now] = [value(before), value(recent)];
  if (!Number.isFinite(then) || !Number.isFinite(now)) return null;
  return { change: Math.abs(now - then) < flat ? 0 : now - then, hint: `${year}: ${show(now)}, the seasons before: ${show(then)}` };
}

function Glance({ careers, current }: { careers: Career[]; current: Set<string> }) {
  const arrow = (value: (c: Career) => number, show: (v: number) => string, flat: number) => (c: Career) => trendOf(c, current, value, show, flat);
  const rows: CompareRow<Career>[] = [
    { label: 'Race starts', value: (c) => c.entries.length, show: String, best: null },
    { label: 'Wins', value: (c) => c.entries.filter((e) => e.position === 1).length, show: String, best: 'high', trend: arrow(winRate, percent(0), 3) },
    { label: 'Win rate', value: winRate, show: percent(1), best: 'high', trend: arrow(winRate, percent(0), 3) },
    { label: 'Podium rate', value: podiumRate, show: percent(1), best: 'high', trend: arrow(podiumRate, percent(0), 3) },
    { label: 'Poles', value: (c) => c.entries.filter((e) => e.pole).length, show: String, best: 'high', trend: arrow(poleRate, percent(0), 3) },
    { label: 'Median finish', value: (c) => median(c.finishes), show: (v) => `P${v}`, best: 'low', trend: arrow((c) => median(c.finishes), (v) => `P${v}`, 0.5) },
    { label: 'Did not finish', value: retiredRate, show: percent(0), best: 'low', trend: arrow(retiredRate, percent(0), 2) },
    { label: 'Qualified ahead of team-mate', value: aheadOfMate, show: percent(0), best: 'high', trend: arrow(aheadOfMate, percent(0), 5) },
    {
      label: 'Typical gap to team-mate in qualifying', hint: 'Below zero: faster than the team-mate',
      value: (c) => median(c.gaps), show: (v) => `${signed(v)}%`, best: 'low', trend: arrow((c) => median(c.gaps), (v) => `${signed(v)}%`, 0.05),
    },
    { label: 'Places gained on Sunday (average)', value: placesGained, show: (v) => signed(v, 1), best: 'high', trend: arrow(placesGained, (v) => signed(v, 1), 0.3) },
  ];
  return (
    <CompareTable
      info="st_driver_table"
      title="Side by side"
      note="In the selected seasons · ★ best of those compared"
      legend={<>▲ ▼ for drivers on today’s grid: the latest season against the ones before it. Green is the better direction, amber the worse; wins and poles follow the share of races won or started from pole.</>}
      items={careers}
      keyOf={(c) => c.id}
      head={(c) => (
        <span className="inline-flex flex-col items-end gap-1">
          <DriverAvatar driverId={c.id} size={40} color={c.color} />
          <span className="text-xs font-semibold" style={{ color: c.color }}>{c.name}</span>
        </span>
      )}
      rows={rows}
    />
  );
}

// ---------------------------------------------------------------------------------------------------------------

const asSeries = (careers: Career[], values: (c: Career) => number[]): Series[] => careers.map((c) => ({ name: c.name, color: c.color, values: values(c) }));

function FinishShape({ careers }: { careers: Career[] }) {
  const option = useMemo(
    () => distributionOption(chartTheme(), asSeries(careers, (c) => c.finishes), {
      min: 0.5, max: 22.5, width: 1, xName: 'Finishing position', format: (v) => `P${Math.round(v)}`, binLabel: (x) => `Finished P${Math.round(x + 0.5)}`,
    }),
    [careers],
  );
  const leader = careers[0];
  const s = summary(leader.finishes);
  const podiums = pct(leader.finishes.filter((p) => p <= 3).length, s.n);
  return (
    <ChartCard id="st_finish_dist">
      <Chart option={option} />
      {s.n >= 10 && (
        <Insight>
          {leader.name} finished in the top three {podiums.toFixed(0)}% of the times they were classified.
          {shape(s.skew) === 'bell'
            ? ' The results sit close to the dashed bell curve: good and bad days are about equally likely.'
            : shape(s.skew) === 'tail-low'
              ? ' The results lean towards the back of the field, with a few unusually good days.'
              : podiums >= 40
                ? ' The results pile up at the front with a long tail of bad days, so they do not follow the dashed bell curve: that gap is the signature of a front-runner.'
                : ' Most results are bunched together, with a long tail of bad days, so they do not follow the dashed bell curve.'}
        </Insight>
      )}
    </ChartCard>
  );
}

function MateGap({ careers }: { careers: Career[] }) {
  const option = useMemo(
    () => distributionOption(chartTheme(), asSeries(careers, (c) => c.gaps), {
      min: -2.5, max: 2.5, width: 0.25, xName: 'Gap to team-mate (%), left is faster', format: (v) => `${signed(v, Number.isInteger(v) ? 0 : 2)}%`,
    }),
    [careers],
  );
  return (
    <ChartCard id="st_mate_gap">
      <Chart option={option} empty="No qualifying comparison with a team-mate in these seasons." />
      {careers.filter((c) => c.gaps.length > 4).map((c) => {
        const m = median(c.gaps);
        return (
          <Insight key={c.id}>
            <b style={{ color: c.color }}>{c.name}</b> out-qualified the other car {pct(c.gaps.filter((g) => g < 0).length, c.gaps.length).toFixed(0)}% of {c.gaps.length} times.
            Typically {Math.abs(m).toFixed(2)}% {m <= 0 ? 'faster' : 'slower'} (about {Math.abs(m * 0.9).toFixed(2)} s on a 90-second lap).
          </Insight>
        );
      })}
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------------------------------------------

const SPREAD = {
  finish: { label: 'Finishing position', axis: 'Position', pick: (e: Entry) => e.position, format: (v: number) => `P${Math.round(v * 10) / 10}`, inverse: true, zero: false, min: 1 },
  gap: { label: 'Gap to team-mate', axis: '% (below zero is faster)', pick: (e: Entry) => e.gap, format: (v: number) => `${signed(v)}%`, inverse: false, zero: true, min: undefined },
  gain: {
    label: 'Places gained', axis: 'Grid minus finish',
    pick: (e: Entry) => (e.position != null && e.grid ? e.grid - e.position : null), format: (v: number) => signed(v, 0), inverse: false, zero: true, min: undefined,
  },
} as const;
type SpreadKey = keyof typeof SPREAD;

function Spread({ careers }: { careers: Career[] }) {
  const [key, setKey] = useState<SpreadKey>('finish');
  const m = SPREAD[key];
  const single = careers.length === 1;
  const option = useMemo(() => {
    const values = (entries: Entry[]) => entries.flatMap((e) => { const v = m.pick(e); return v == null ? [] : [v]; });
    const items: Series[] = single
      ? [...new Set(careers[0].entries.map((e) => e.year))].map((y) => ({ name: String(y), color: careers[0].color, values: values(careers[0].entries.filter((e) => e.year === y)) }))
      : careers.map((c) => ({ name: c.name, color: c.color, values: values(c.entries) }));
    return boxOption(chartTheme(), items, { yName: m.axis, format: m.format, inverse: m.inverse, zeroLine: m.zero, min: m.min });
  }, [careers, m, single]);
  return (
    <ChartCard
      id="st_driver_box"
      title={single ? 'Season by season spread' : 'Spread side by side'}
      controls={<Segmented value={key} onChange={setKey} options={(Object.keys(SPREAD) as SpreadKey[]).map((k) => ({ value: k, label: SPREAD[k].label }))} />}
    >
      <Chart option={option} height={340} />
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------------------------------------------

const ARC = {
  wins: { label: 'Wins', counts: (e: Entry) => e.position === 1 },
  podiums: { label: 'Podiums', counts: (e: Entry) => e.position != null && e.position <= 3 },
  poles: { label: 'Poles', counts: (e: Entry) => !!e.pole },
} as const;
type ArcKey = keyof typeof ARC;

function Arc({ careers }: { careers: Career[] }) {
  const [key, setKey] = useState<ArcKey>('wins');
  const lines = useMemo(
    () => careers.map((c) => {
      let total = 0;
      return c.entries.map((e, i) => [i + 1, (total += ARC[key].counts(e) ? 1 : 0)]);
    }),
    [careers, key],
  );
  const option = useMemo(() => {
    const th = chartTheme();
    return {
      ...baseOption(th),
      tooltip: { ...baseOption(th).tooltip, axisPointer: { type: 'line' } },
      legend: { top: 0, textStyle: { color: th.muted, fontSize: 11 } },
      grid: { left: 44, right: 20, top: 34, bottom: 44 },
      xAxis: valueAxis(th, { min: 1, name: 'Race number', nameLocation: 'middle', nameGap: 28 }),
      yAxis: valueAxis(th, { name: ARC[key].label, minInterval: 1 }),
      series: careers.map((c, i) => ({ name: c.name, type: 'line', step: 'end', data: lines[i], symbol: 'none', lineStyle: { color: c.color, width: 2 }, itemStyle: { color: c.color } })),
    };
  }, [careers, lines, key]);

  const shortest = Math.min(...lines.map((l) => l.length));
  return (
    <ChartCard id="st_career_arc" controls={<Segmented value={key} onChange={setKey} options={(Object.keys(ARC) as ArcKey[]).map((k) => ({ value: k, label: ARC[k].label }))} />}>
      <Chart option={option} />
      {careers.length > 1 && shortest > 0 && (
        <Insight>
          At the same point, after {shortest} races: {careers.map((c, i) => `${c.name} had ${lines[i][shortest - 1][1]}`).join(', ')} {ARC[key].label.toLowerCase()}.
        </Insight>
      )}
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------------------------------------------

interface PaceRow { driver: string; session_id: string; d: number }

/** Every clean racing lap of a season, as the difference to the middle of the field on that same lap. */
async function loadPace(year: number): Promise<{ rows: PaceRow[]; names: { driver: string; full_name: string }[] }> {
  const laps = await parquet(`sessions/laps/${int(year)}.parquet`);
  const drivers = await parquet(`sessions/drivers/${int(year)}.parquet`);
  const [rows, names] = await Promise.all([
    query<PaceRow>(`WITH clean AS (SELECT session_id, driver, lap, lap_ms FROM ${laps}
  WHERE session_id LIKE '%-R' AND is_valid AND NOT is_pit_in AND NOT is_pit_out AND lap > 1 AND lap_ms IS NOT NULL AND track_status = 'green'),
field AS (SELECT session_id, lap, median(lap_ms) AS m FROM clean GROUP BY session_id, lap)
SELECT c.driver, c.session_id, 100.0 * (c.lap_ms - field.m) / field.m AS d FROM clean c
JOIN field ON field.session_id = c.session_id AND field.lap = c.lap WHERE abs(c.lap_ms - field.m) < 0.07 * field.m`),
    query<{ driver: string; full_name: string }>(`SELECT DISTINCT driver, full_name FROM ${drivers}`),
  ]);
  return { rows, names };
}

function RacePace({ careers, from, to }: { careers: Career[]; from: number; to: number }) {
  const dims = useDims();
  const seasons = [...new Set(careers.flatMap((c) => c.entries.map((e) => e.year)))].filter((y) => y >= 2018 && y >= from && y <= to).sort((a, b) => b - a);
  const [chosen, setChosen] = useState<number | null>(null);
  const year = chosen != null && seasons.includes(chosen) ? chosen : seasons[0];
  const pace = useAsync(() => (year ? loadPace(year) : Promise.resolve(null)), [year]);
  const sessions = useAsync(getSessions, []);
  // Reading a season takes a few seconds. Until it is in, nothing of the previous season may stay on screen.
  const ready = pace.loading ? undefined : pace.data;

  const mine = useMemo(() => {
    if (!ready) return [];
    const codeOf = new Map<string, string>();
    for (const n of ready.names) {
      const id = driverIdByCode(dims, n.driver, n.full_name);
      if (id) codeOf.set(id, n.driver);
    }
    return careers.map((c) => ({ career: c, laps: ready.rows.filter((r) => r.driver === codeOf.get(c.id)) }));
  }, [ready, careers, dims]);

  const single = careers.length === 1;
  const option = useMemo(() => {
    const items: Series[] = single
      ? [...new Set((mine[0]?.laps ?? []).map((r) => r.session_id))].sort().map((id) => ({
          name: sessions.data?.find((s) => s.id === id)?.gp ?? id,
          color: mine[0].career.color,
          values: mine[0].laps.filter((r) => r.session_id === id).map((r) => r.d),
        }))
      : mine.map((m) => ({ name: m.career.name, color: m.career.color, values: m.laps.map((r) => r.d) }));
    return boxOption(chartTheme(), items, { yName: '% vs the field (below zero is faster)', format: (v) => `${signed(v)}%`, zeroLine: true });
  }, [mine, single, sessions.data]);

  const measured = mine.filter((m) => m.laps.length > 20).map((m) => ({ ...m, box: box(m.laps.map((r) => r.d))! }));
  const quickest = [...measured].sort((a, b) => a.box.median - b.box.median)[0];
  const steadiest = [...measured].sort((a, b) => a.box.q3 - a.box.q1 - (b.box.q3 - b.box.q1))[0];

  return (
    <ChartCard
      id="st_race_pace"
      controls={year ? <Select label="Season" value={year} onChange={setChosen} options={seasons.map((y) => ({ value: y, label: String(y) }))} /> : undefined}
    >
      {!year ? <Empty>Lap-by-lap data starts in 2018. None of the selected drivers raced from then on in these seasons.</Empty> : (
        <Chart option={option} loading={pace.loading} loadingLabel={`Reading every lap of ${year}…`} error={pace.error} height={340} empty="No clean laps for this driver in this season." />
      )}
      {!single && measured.length > 1 && quickest && steadiest && (
        <Insight>
          In {year}, <b style={{ color: quickest.career.color }}>{quickest.career.name}</b> had the quickest typical race lap ({signed(quickest.box.median)}% vs the field)
          {quickest === steadiest ? ' and was also' : <> and <b style={{ color: steadiest.career.color }}>{steadiest.career.name}</b> was</>} the most
          consistent (half of the laps within {(steadiest.box.q3 - steadiest.box.q1).toFixed(2)}%).
        </Insight>
      )}
    </ChartCard>
  );
}
