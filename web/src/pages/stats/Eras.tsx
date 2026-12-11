// Statistics › Eras: did the cars get faster or slower? Year against year on the same track layouts, what each
// rule change did, and two cars from different years traced over the same circuit.
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChartCard } from '../../components/ChartCard';
import { chartTheme } from '../../components/EChart';
import { baseOption, valueAxis } from '../../components/chartHelpers';
import { Empty, ErrorBox, Segmented, Select, Spinner, useAsync } from '../../components/ui';
import { parquet, query } from '../../data/duck';
import { driverName, useDims, type Dims } from '../../data/dims';
import { getSessions, type SessionInfo } from '../../data/session';
import { ident, sql } from '../../data/views';
import { ensureContrast } from '../../lib/colors';
import { compareByShare, yearOnYear } from '../../lib/eras';
import { lapTime } from '../../lib/format';
import { alignToCorners } from '../../lib/telemetry';
import { boxOption, Chart, FilterBar, Insight, WhenSeen } from './parts';
import { bestQualifyingLaps, type BestLap } from './qualifying';

const GOOD = '#3ddc84';
const BAD = '#e10600';

/** The big rule changes of the recent past, by the first season they applied to. */
const RULES: Record<number, string> = {
  2005: 'Tyres must last the whole race',
  2009: 'Slick tyres, less downforce',
  2014: 'Turbo hybrid engines',
  2017: 'Wider cars and tyres',
  2022: 'Ground effect',
  2026: 'New engines and aero',
};

interface Fastest { year: number; round: number; circuit_id: string; layout_id: string; ms: number; driver_id: string; wet: boolean }

/** The pole-fastest lap of every Grand Prix since 1950, marked wet when it rained in qualifying (known from 2018). */
async function loadFastest(): Promise<Fastest[]> {
  const [laps, sessions] = await Promise.all([
    sql<Omit<Fastest, 'wet'>>(`SELECT q.year, q.round, ra.circuit_id, ra.layout_id, min(q.best_ms) AS ms, min_by(q.driver_id, q.best_ms) AS driver_id
FROM qualifying q JOIN races ra ON ra.race_id = q.race_id WHERE q.session = 'Q' AND q.best_ms > 0
GROUP BY q.year, q.round, ra.circuit_id, ra.layout_id ORDER BY q.year, q.round`),
    getSessions(),
  ]);
  const years = [...new Set(sessions.filter((s) => s.t === 'Q').map((s) => s.y))];
  const rain = await Promise.all(
    years.map(async (y) => {
      try {
        const file = await parquet(`sessions/weather/${y}.parquet`);
        return await query<{ session_id: string }>(`SELECT session_id FROM ${file} WHERE session_id LIKE '%-Q' GROUP BY session_id HAVING bool_or(rainfall)`);
      } catch {
        return []; // A season without weather data is treated as dry.
      }
    }),
  );
  const wet = new Set(rain.flat().map((r) => `${r.session_id.slice(0, 4)}-${Number(r.session_id.slice(5, 7))}`));
  return laps.map((l) => ({ ...l, wet: wet.has(`${l.year}-${l.round}`) }));
}

export default function Eras() {
  const dims = useDims();
  const [params, setParams] = useSearchParams();
  const fastest = useAsync(loadFastest, []);
  const sessions = useAsync(getSessions, []);

  const circuits = useMemo(() => {
    const years = new Map<string, Set<number>>();
    for (const l of fastest.data ?? []) years.set(l.circuit_id, (years.get(l.circuit_id) ?? new Set()).add(l.year));
    return [...years].filter(([, y]) => y.size >= 5).map(([id]) => ({ value: id, label: dims.circuits[id]?.n ?? id })).sort((a, b) => a.label.localeCompare(b.label));
  }, [fastest.data, dims]);

  const asked = ident(params.get('c') ?? '');
  const circuit = dims.circuits[asked] ? asked : 'monza';
  const here = useMemo(
    () => (sessions.data ?? []).filter((s) => s.c === circuit && s.t === 'Q').sort((a, b) => a.y - b.y || a.r - b.r),
    [sessions.data, circuit],
  );

  if (fastest.error) return <ErrorBox error={fastest.error} />;
  if (!fastest.data) return <Spinner label="Reading every qualifying lap since 1950…" />;

  return (
    <div className="space-y-4">
      <FasterOrSlower fastest={fastest.data} />
      <FilterBar right={<Select label="Circuit" value={circuit} onChange={(c) => setParams({ c }, { replace: true })} options={circuits} />}>
        <h2 className="text-sm font-semibold">One circuit through the years</h2>
      </FilterBar>
      <History fastest={fastest.data.filter((l) => l.circuit_id === circuit)} />
      <WhenSeen><TwoCars key={circuit} sessions={here.filter((s) => s.tel && s.p)} /></WhenSeen>
      <WhenSeen><SpeedTrap sessions={here} /></WhenSeen>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------

function FasterOrSlower({ fastest }: { fastest: Fastest[] }) {
  const [since, setSince] = useState<'2000' | '1950'>('2000');
  const all = useMemo(() => yearOnYear(fastest.map((l) => ({ year: l.year, layout: l.layout_id, ms: l.ms, wet: l.wet }))).filter((c) => c.tracks >= 3), [fastest]);
  const shown = all.filter((c) => c.year > Number(since));
  const th = chartTheme();
  const option = shown.length
    ? {
        ...baseOption(th),
        tooltip: {
          ...baseOption(th).tooltip,
          trigger: 'item',
          formatter: (p: { dataIndex: number }) => {
            const c = shown[p.dataIndex];
            const rule = RULES[c.year];
            return `<b>${c.year} against ${c.year - 1}</b><br/>Typically ${Math.abs(c.median).toFixed(2)}% ${c.median > 0 ? 'slower' : 'faster'}<br/>Slower on ${c.slower} of ${c.tracks} tracks${rule ? `<br/><i>${rule}</i>` : ''}`;
          },
        },
        grid: { left: 52, right: 12, top: 40, bottom: 28 },
        xAxis: { type: 'category', data: shown.map((c) => String(c.year)), axisLabel: { color: th.muted }, axisLine: { lineStyle: { color: th.grid } } },
        yAxis: valueAxis(th, { name: '+ slower, − faster', axisLabel: { color: th.muted, formatter: (v: number) => `${v > 0 ? '+' : ''}${v}%` } }),
        series: [{
          type: 'bar',
          data: shown.map((c) => ({ value: +c.median.toFixed(3), itemStyle: { color: c.median > 0 ? BAD : GOOD } })),
          markLine: {
            silent: true,
            symbol: 'none',
            lineStyle: { color: th.muted, type: 'dotted' },
            data: shown.filter((c) => RULES[c.year] && since === '2000').map((c) => ({ xAxis: String(c.year), label: { formatter: String(c.year), color: th.muted, fontSize: 10 } })),
          },
        }],
      }
    : null;

  const ruled = all.filter((c) => RULES[c.year] && c.year >= 2005).reverse();
  return (
    <ChartCard id="st_era_change" controls={<Segmented value={since} onChange={setSince} options={[{ value: '2000', label: 'Since 2000' }, { value: '1950', label: 'Since 1950' }]} />}>
      <Chart option={option} height={340} />
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {ruled.map((c) => (
          <div key={c.year} className="rounded-lg border border-line bg-panel2 p-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="num font-semibold">{c.year}</span>
              <span className="num text-lg font-semibold" style={{ color: c.median > 0 ? '#ff5a52' : GOOD }}>{c.median > 0 ? '+' : '−'}{Math.abs(c.median).toFixed(1)}%</span>
            </div>
            <div className="text-sm">{RULES[c.year]}</div>
            <div className="text-xs text-muted">Cars were {c.median > 0 ? 'slower' : 'faster'} on {c.median > 0 ? c.slower : c.tracks - c.slower} of {c.tracks} tracks</div>
          </div>
        ))}
      </div>
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------------------------------------------

const LAYOUT_COLORS = ['#4da3ff', '#ffd33d', '#3ddc84', '#ff7ad9', '#ff9f43', '#b18cff', '#e8eaf0', '#e10600'];

function History({ fastest }: { fastest: Fastest[] }) {
  const dims = useDims();
  const th = chartTheme();
  const layouts = [...new Set(fastest.map((l) => l.layout_id))];
  const option = fastest.length
    ? {
        ...baseOption(th),
        tooltip: {
          ...baseOption(th).tooltip,
          trigger: 'item',
          formatter: (p: { data: { lap: Fastest } }) => {
            const l = p.data.lap;
            return `<b>${l.year}</b>: ${lapTime(l.ms)}<br/>${driverName(dims, l.driver_id)}${l.wet ? '<br/>Rain in qualifying' : ''}`;
          },
        },
        grid: { left: 64, right: 16, top: 30, bottom: 28 },
        xAxis: valueAxis(th, { min: 'dataMin', max: 'dataMax', minInterval: 1, axisLabel: { color: th.muted, formatter: (v: number) => String(v) } }),
        yAxis: valueAxis(th, { name: 'Fastest qualifying lap', scale: true, axisLabel: { color: th.muted, formatter: (v: number) => lapTime(v * 1000).slice(0, -2) } }),
        series: layouts.map((layout, i) => {
          const color = ensureContrast(LAYOUT_COLORS[i % LAYOUT_COLORS.length], th.panel);
          return {
            type: 'line',
            symbolSize: 7,
            lineStyle: { color, width: 2 },
            itemStyle: { color },
            data: fastest.filter((l) => l.layout_id === layout).map((l) => ({ value: [l.year, l.ms / 1000], lap: l, symbol: l.wet ? 'emptyCircle' : 'circle' })),
          };
        }),
      }
    : null;
  const dry = fastest.filter((l) => !l.wet);
  const last = dry[dry.length - 1];
  const record = [...dry].filter((l) => l.layout_id === last?.layout_id).sort((a, b) => a.ms - b.ms)[0];
  return (
    <ChartCard id="st_era_circuit">
      <Chart option={option} />
      {record && last && (
        <Insight>
          On the present layout the quickest qualifying lap is <b>{lapTime(record.ms)}</b>, by {driverName(dims, record.driver_id)} in {record.year}.
          {record.year !== last.year && <> The {last.year} cars were {((last.ms - record.ms) / 1000).toFixed(3)} s off it.</>}
          {layouts.length > 1 && <> The circuit has had {layouts.length} different layouts, one colour each.</>}
        </Insight>
      )}
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------------------------------------------

/** Every driver's best qualifying lap in both sessions, fastest first. */
async function loadPair(dims: Dims, a: SessionInfo, b: SessionInfo) {
  const [first, second] = await Promise.all([bestQualifyingLaps(dims, a), bestQualifyingLaps(dims, b)]);
  return { a: first, b: second };
}

const QUICKEST = 'quickest';
const whoIs = (l: BestLap) => l.driverId ?? l.code;

function TwoCars({ sessions }: { sessions: SessionInfo[] }) {
  const dims = useDims();
  // One session per season: the last one held at the circuit that year.
  const bySeason = [...new Map(sessions.map((s) => [s.y, s])).values()];
  const [choiceA, setA] = useState<number | null>(null);
  const [choiceB, setB] = useState<number | null>(null);
  const [driver, setDriver] = useState(QUICKEST);
  const b = bySeason.find((s) => s.y === choiceB) ?? bySeason[bySeason.length - 1];
  const a = bySeason.find((s) => s.y === choiceA) ?? [...bySeason].reverse().find((s) => s.y !== b?.y);
  const pair = useAsync(() => (a && b && a.id !== b.id ? loadPair(dims, a, b) : Promise.resolve(null)), [a?.id, b?.id]);
  const options = bySeason.map((s) => ({ value: s.y, label: String(s.y) }));

  // The drivers with a lap in both seasons can be followed from one year to the other.
  const both = useMemo(() => {
    const later = new Set((pair.data?.b ?? []).map(whoIs));
    return (pair.data?.a ?? []).filter((l) => later.has(whoIs(l))).map((l) => ({ value: whoIs(l), label: l.name })).sort((x, y) => x.label.localeCompare(y.label));
  }, [pair.data]);
  const who = both.some((o) => o.value === driver) ? driver : QUICKEST;
  const compared = useMemo(() => {
    if (!pair.data) return null;
    const pick = (laps: BestLap[]) => (who === QUICKEST ? laps[0] : laps.find((l) => whoIs(l) === who));
    const [first, second] = [pick(pair.data.a), pick(pair.data.b)];
    if (!first || !second) return null;
    const [one, two] = alignToCorners([first.tel, second.tel]);
    return { a: first, b: second, ...compareByShare(one, two) };
  }, [pair.data, who]);

  const th = chartTheme();
  const colorA = ensureContrast('#4da3ff', th.panel);
  const colorB = ensureContrast('#ffd33d', th.panel);
  const d = pair.loading ? null : compared;
  const option = d && a && b
    ? {
        ...baseOption(th),
        tooltip: { ...baseOption(th).tooltip, axisPointer: { type: 'line' }, valueFormatter: (v: number) => `${Math.round(v)} km/h` },
        legend: { top: 0, textStyle: { color: th.muted, fontSize: 11 } },
        grid: { left: 46, right: 14, top: 40, bottom: 44 },
        xAxis: valueAxis(th, { min: 0, max: 100, name: 'Share of the lap', nameLocation: 'middle', nameGap: 28, axisLabel: { color: th.muted, formatter: '{value}%' } }),
        yAxis: valueAxis(th, { name: 'km/h', scale: true }),
        series: [
          { name: `${a.y} · ${d.a.name}`, type: 'line', symbol: 'none', lineStyle: { color: colorA, width: 2 }, itemStyle: { color: colorA }, data: d.speeds.map((s) => [+s[0].toFixed(1), Math.round(s[1])]) },
          { name: `${b.y} · ${d.b.name}`, type: 'line', symbol: 'none', lineStyle: { color: colorB, width: 2 }, itemStyle: { color: colorB }, data: d.speeds.map((s) => [+s[0].toFixed(1), Math.round(s[2])]) },
        ],
      }
    : null;

  const total = d ? (d.b.lapMs - d.a.lapMs) / 1000 : 0;
  const part = (ms: number) => `${ms > 0 ? 'lost' : 'gained'} ${(Math.abs(ms) / 1000).toFixed(2)} s`;
  return (
    <ChartCard
      id="st_era_trace"
      controls={a && b && bySeason.length > 1 ? (
        <>
          <Select label="Compare" value={a.y} onChange={setA} options={options.filter((o) => o.value !== b.y)} />
          <Select label="with" value={b.y} onChange={setB} options={options.filter((o) => o.value !== a.y)} />
          <Select label="Driver" value={who} onChange={setDriver} options={[{ value: QUICKEST, label: 'Quickest of each year' }, ...both]} />
        </>
      ) : undefined}
    >
      {bySeason.length < 2 ? <Empty>This needs two seasons of telemetry at the circuit (2018 or later).</Empty> : (
        <>
          <Chart option={option} loading={pair.loading} loadingLabel="Reading the two laps…" error={pair.error} height={340} empty="No telemetry for one of these laps." />
          {d && a && b && (
            <Insight>
              The {b.y} lap ({lapTime(d.b.lapMs)}) was <b>{Math.abs(total).toFixed(3)} s {total > 0 ? 'slower' : 'faster'}</b> than the {a.y} one ({lapTime(d.a.lapMs)}).
              With both cars flat out, the {b.y} car {part(d.flat)}; in braking zones and corners it {part(d.rest)}. Top speed went from {Math.round(d.topA)} to {Math.round(d.topB)} km/h.
              {who === QUICKEST
                ? ' These are the quickest qualifying laps of each year, so the drivers can differ: pick one above to follow the same driver.'
                : <> The same driver both times ({d.a.name}), so the difference comes mostly from the car, the tyres and the track.</>}
            </Insight>
          )}
        </>
      )}
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------------------------------------------

async function loadTraps(sessions: SessionInfo[]): Promise<{ year: number; values: number[] }[]> {
  const out = await Promise.all(
    sessions.map(async (s) => {
      const file = await parquet(`sessions/laps/${s.y}.parquet`);
      const rows = await query<{ v: number }>(`SELECT max(st_kph) AS v FROM ${file} WHERE session_id = '${s.id.replace(/[^A-Za-z0-9_-]/g, '')}' AND st_kph > 0 GROUP BY driver`);
      return { year: s.y, values: rows.map((r) => r.v) };
    }),
  );
  return out.filter((o) => o.values.length);
}

function SpeedTrap({ sessions }: { sessions: SessionInfo[] }) {
  const ids = sessions.map((s) => s.id).join();
  const traps = useAsync(() => loadTraps(sessions), [ids]);
  const th = chartTheme();
  const color = ensureContrast('#4da3ff', th.panel);
  const years = [...new Set((traps.data ?? []).map((t) => t.year))];
  const items = years.map((y) => ({ name: String(y), color, values: (traps.data ?? []).filter((t) => t.year === y).flatMap((t) => t.values) }));
  return (
    <ChartCard id="st_era_trap">
      <Chart option={boxOption(th, items, { yName: 'Top speed at the speed trap (km/h)', format: (v) => `${Math.round(v)}`, hideOutliers: true })} loading={traps.loading} error={traps.error} empty="Speed trap data starts in 2018." />
    </ChartCard>
  );
}
