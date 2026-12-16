// Statistics › Driver × track: where a driver does better than usual, who shines where on the current calendar,
// and (from 2018) one qualifying lap taken apart corner by corner to show where the time comes from.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DriverAvatar } from '../../components/badges';
import { ChartCard } from '../../components/ChartCard';
import { chartTheme, EChart, type ChartInstance } from '../../components/EChart';
import { baseOption, categoryAxis, valueAxis } from '../../components/chartHelpers';
import { Empty, ErrorBox, Panel, Segmented, Select, Spinner, useAsync } from '../../components/ui';
import { getTrack, type Track } from '../../data/api';
import { driverName, teamColor, useDims, type Dims } from '../../data/dims';
import { getSessions, type SessionInfo } from '../../data/session';
import { ident, sql } from '../../data/views';
import { quantile } from '../../lib/distributions';
import { lapTime } from '../../lib/format';
import { cornerMetric, deltaSeries, timeAt } from '../../lib/telemetry';
import { circuitForm, type CircuitForm, type Visit } from '../../lib/trackForm';
import { Chart, distinctColors, FilterBar, Insight, WhenSeen } from './parts';
import { bestQualifyingLaps, type BestLap } from './qualifying';
import { started, teammateGap } from './shared';

const GOOD = '#3ddc84';
const BAD = '#e10600';
const circuitName = (dims: Dims, id: string) => dims.circuits[id]?.n ?? id;
const signed = (v: number, digits: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(digits)}`;

export default function Tracks() {
  const dims = useDims();
  const [params, setParams] = useSearchParams();
  const asked = ident(params.get('d') ?? '');
  const id = dims.drivers[asked] ? asked : 'max-verstappen';
  const pick = (d: string) => setParams({ d }, { replace: true });

  return (
    <div className="space-y-4">
      <DriverSearch value={id} onChange={pick} />
      <Form driverId={id} />
      <WhoShines selected={id} onPick={pick} />
      <WhenSeen><Microscope driverId={id} /></WhenSeen>
    </div>
  );
}

function DriverSearch({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const dims = useDims();
  const [text, setText] = useState('');
  const choices = useMemo(() => Object.entries(dims.drivers).sort((a, b) => a[1].n.localeCompare(b[1].n)), [dims]);
  const type = (next: string) => {
    const hit = choices.find(([, d]) => d.n.toLowerCase() === next.trim().toLowerCase());
    if (hit) {
      onChange(hit[0]);
      setText('');
    } else setText(next);
  };
  return (
    <FilterBar>
      <DriverAvatar driverId={value} size={44} />
      <div className="mr-2 text-lg font-semibold">{driverName(dims, value)}</div>
      <input
        list="stats-track-driver"
        value={text}
        onChange={(e) => type(e.target.value)}
        placeholder="Choose another driver…"
        aria-label="Choose a driver"
        className="w-56 rounded-md border border-line bg-panel2 px-2 py-1.5 text-sm text-fg pointer-coarse:py-2.5"
      />
      <datalist id="stats-track-driver">
        {choices.map(([id, d]) => <option key={id} value={d.n} />)}
      </datalist>
    </FilterBar>
  );
}

// ---------------------------------------------------------------------------------------------------------------

const MEASURES = {
  finish: { label: 'In the race', axis: 'Places better than usual', edge: (c: CircuitForm) => c.finishEdge, text: (v: number) => `${Math.abs(v).toFixed(1)} places ${v >= 0 ? 'better' : 'worse'}` },
  quali: { label: 'In qualifying', axis: '% better than usual', edge: (c: CircuitForm) => c.qualiEdge, text: (v: number) => `${Math.abs(v).toFixed(2)}% ${v >= 0 ? 'better' : 'worse'} against the team-mate` },
} as const;
type Measure = keyof typeof MEASURES;

function Form({ driverId }: { driverId: string }) {
  const dims = useDims();
  const [measure, setMeasure] = useState<Measure>('finish');
  const id = ident(driverId);
  const { data, error, loading } = useAsync(
    () => sql<Visit>(`WITH mate AS (${teammateGap(`'${id}'`)})
SELECT r.year, ra.circuit_id, r.position, mate.gap FROM driver_results r JOIN races ra ON ra.race_id = r.race_id
LEFT JOIN mate ON mate.race_id = r.race_id AND mate.driver_id = r.driver_id
WHERE r.session = 'R' AND ${started('r.')} AND r.driver_id = '${id}'`),
    [id],
  );
  const m = MEASURES[measure];
  const ranked = useMemo(
    () => circuitForm(data ?? [])
      .flatMap((c) => { const v = m.edge(c); return v == null ? [] : [{ ...c, value: v }]; })
      .sort((a, b) => b.value - a.value),
    [data, m],
  );
  const shown = ranked.length > 14 ? [...ranked.slice(0, 7), ...ranked.slice(-7)] : ranked;

  const th = chartTheme();
  const option = shown.length
    ? {
        ...baseOption(th),
        tooltip: {
          ...baseOption(th).tooltip,
          trigger: 'item',
          formatter: (p: { dataIndex: number }) => {
            const c = shown[p.dataIndex];
            return `<b>${circuitName(dims, c.circuit)}</b><br/>${m.text(c.value)} than usual<br/>${c.starts} races, ${c.wins} wins, ${c.podiums} podiums${c.finish == null ? '' : `<br/>Average finish: P${c.finish.toFixed(1)}`}`;
          },
        },
        grid: { left: 130, right: 24, top: 8, bottom: 44 },
        xAxis: valueAxis(th, { name: m.axis, nameLocation: 'middle', nameGap: 28 }),
        yAxis: categoryAxis(th, shown.map((c) => circuitName(dims, c.circuit)), { inverse: true, axisLabel: { color: th.fg, fontSize: 11, width: 118, overflow: 'truncate' } }),
        series: [{ type: 'bar', data: shown.map((c) => ({ value: +c.value.toFixed(3), itemStyle: { color: c.value >= 0 ? GOOD : BAD } })) }],
      }
    : null;

  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  return (
    <ChartCard id="st_track_form" controls={<Segmented value={measure} onChange={setMeasure} options={(Object.keys(MEASURES) as Measure[]).map((k) => ({ value: k, label: MEASURES[k].label }))} />}>
      <Chart option={option} loading={loading} error={error} height={Math.max(220, shown.length * 26 + 60)} empty="This driver has not raced three times at any circuit with a usable comparison." />
      {!loading && best && worst && best !== worst && (
        <Insight>
          <b>{circuitName(dims, best.circuit)}</b> is where {driverName(dims, driverId)} stands out: {m.text(best.value)} than usual over {best.starts} races
          {best.wins > 0 ? `, with ${best.wins} ${best.wins === 1 ? 'win' : 'wins'}` : ''}. The weakest is <b>{circuitName(dims, worst.circuit)}</b> ({m.text(worst.value)}).
        </Insight>
      )}
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------------------------------------------

interface Cell { driver_id: string; circuit_id: string; n: number; edge: number }

function WhoShines({ selected, onPick }: { selected: string; onPick: (id: string) => void }) {
  const dims = useDims();
  const last = dims.years[dims.years.length - 1];
  const { data, error, loading } = useAsync(
    () => Promise.all([
      sql<{ driver_id: string }>(`SELECT driver_id FROM results WHERE year = ${last} AND session IN ('R', 'S') GROUP BY driver_id ORDER BY sum(points) DESC, driver_id`),
      sql<{ circuit_id: string }>(`SELECT circuit_id FROM races WHERE year = ${last} GROUP BY circuit_id ORDER BY min(round)`),
      sql<Cell>(`WITH grid AS (SELECT DISTINCT driver_id FROM results WHERE year = ${last}),
s AS (SELECT r.driver_id, r.year, ra.circuit_id, r.position FROM driver_results r JOIN races ra ON ra.race_id = r.race_id
  WHERE r.session = 'R' AND r.position IS NOT NULL AND r.driver_id IN (SELECT driver_id FROM grid)),
usual AS (SELECT driver_id, year, avg(position) AS p FROM s GROUP BY driver_id, year)
SELECT s.driver_id, s.circuit_id, count(*) AS n, avg(usual.p - s.position) AS edge
FROM s JOIN usual ON usual.driver_id = s.driver_id AND usual.year = s.year GROUP BY s.driver_id, s.circuit_id HAVING count(*) >= 3`),
    ]),
    [last],
  );

  const drivers = data?.[0].map((d) => d.driver_id) ?? [];
  const circuits = data?.[1].map((c) => c.circuit_id) ?? [];
  const cells = (data?.[2] ?? []).filter((c) => circuits.includes(c.circuit_id) && drivers.includes(c.driver_id));
  const rows = drivers.filter((d) => cells.some((c) => c.driver_id === d));

  // The chart is created once, so its click handler reads the current rows from here.
  const clickRows = useRef<string[]>([]);
  clickRows.current = rows;
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const ready = (chart: ChartInstance) => {
    chart.on('click', (p) => {
      const v = (p as { value?: number[] }).value;
      const id = v && clickRows.current[v[1]];
      if (id) pickRef.current(id);
    });
  };

  const th = chartTheme();
  const option = cells.length
    ? {
        ...baseOption(th),
        tooltip: {
          ...baseOption(th).tooltip,
          trigger: 'item',
          formatter: (p: { value: number[] }) => {
            const [x, y, edge, n] = p.value;
            return `<b>${driverName(dims, rows[y])}</b> at ${circuitName(dims, circuits[x])}<br/>${Math.abs(edge).toFixed(1)} places ${edge >= 0 ? 'better' : 'worse'} than usual<br/>${n} races`;
          },
        },
        grid: { left: 132, right: 8, top: 8, bottom: 110 },
        xAxis: categoryAxis(th, circuits.map((c) => circuitName(dims, c)), { axisLabel: { color: th.muted, fontSize: 10, interval: 0, rotate: 60 } }),
        yAxis: categoryAxis(th, rows.map((d) => driverName(dims, d)), {
          inverse: true,
          axisLabel: { interval: 0, fontSize: 11, color: th.muted, formatter: (name: string) => (name === driverName(dims, selected) ? `{on|${name}}` : name), rich: { on: { color: th.fg, fontWeight: 'bold', fontSize: 11 } } },
        }),
        visualMap: { show: false, min: -5, max: 5, dimension: 2, inRange: { color: [BAD, th.grid, GOOD] } },
        series: [{
          type: 'heatmap',
          itemStyle: { borderColor: th.panel, borderWidth: 2 },
          data: cells.map((c) => ({ value: [circuits.indexOf(c.circuit_id), rows.indexOf(c.driver_id), +c.edge.toFixed(2), c.n] })),
        }],
      }
    : null;

  return (
    <ChartCard id="st_track_heat">
      {error ? <ErrorBox error={error} /> : loading && !option ? <Spinner /> : option ? (
        <div className="overflow-x-auto">
          <div className="min-w-[640px]"><EChart option={option} height={rows.length * 22 + 130} onReady={ready} /></div>
        </div>
      ) : <Empty>No data yet.</Empty>}
      <p className="mt-2 text-xs text-muted">Green: better than that driver usually does. Red: worse. Empty: fewer than three races there. Tap a square to open that driver above.</p>
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------------------------------------------

interface Qualifying { laps: BestLap[]; corners: Track['corners'] }

/** Everyone's best lap in one qualifying session, and where the corners of the circuit are. */
async function loadQualifying(dims: Dims, s: SessionInfo): Promise<Qualifying> {
  const [laps, track] = await Promise.all([bestQualifyingLaps(dims, s), getTrack(s.c).catch(() => null)]);
  return { laps, corners: track?.corners ?? [] };
}

const cornerLabel = (c: { n: number; letter: string }) => `${c.n}${c.letter ?? ''}`;

function Microscope({ driverId }: { driverId: string }) {
  const dims = useDims();
  const sessions = useAsync(getSessions, []);
  const qualis = useMemo(() => (sessions.data ?? []).filter((s) => s.t === 'Q' && s.tel && s.p), [sessions.data]);
  const years = [...new Set(qualis.map((s) => s.y))].sort((a, b) => b - a);
  const [yearChoice, setYear] = useState<number | null>(null);
  const year = yearChoice ?? years[0];
  const rounds = qualis.filter((s) => s.y === year).sort((a, b) => a.r - b.r);
  const [circuit, setCircuit] = useState<string | null>(null);
  const session = rounds.find((s) => s.c === circuit) ?? rounds[rounds.length - 1];
  const loaded = useAsync(() => (session ? loadQualifying(dims, session) : Promise.resolve(null)), [session?.id]);

  const [codeChoice, setCode] = useState<string | null>(null);
  const [refChoice, setRef] = useState<string | null>(null);
  // A new driver at the top of the page takes over the comparison.
  useEffect(() => {
    setCode(null);
    setRef(null);
  }, [driverId]);

  const laps = loaded.data?.laps ?? [];
  const me = laps.find((l) => l.code === codeChoice) ?? laps.find((l) => l.driverId === driverId) ?? laps[0];
  const mate = me && laps.find((l) => l.team === me.team && l.code !== me.code);
  const ref = laps.find((l) => l.code === refChoice && l.code !== me?.code) ?? mate ?? laps.find((l) => l.code !== me?.code);
  const absent = !!loaded.data && !codeChoice && !laps.some((l) => l.driverId === driverId);
  const options = laps.map((l) => ({ value: l.code, label: l.name }));

  return (
    <Panel title="Under the microscope: one qualifying lap, corner by corner">
      {!sessions.data ? <Spinner /> : !session ? <Empty>Telemetry starts in 2018.</Empty> : (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <Select label="Season" value={year} onChange={(v) => setYear(v)} options={years.map((y) => ({ value: y, label: String(y) }))} />
            <Select label="Grand Prix" value={session.c} onChange={(v) => setCircuit(v)} options={rounds.map((s) => ({ value: s.c, label: s.gp }))} />
            {me && ref && (
              <>
                <Select label="Driver" value={me.code} onChange={(v) => setCode(v)} options={options} />
                <Select label="Compared with" value={ref.code} onChange={(v) => setRef(v)} options={options.filter((o) => o.value !== me.code)} />
              </>
            )}
          </div>
          {loaded.error ? <ErrorBox error={loaded.error} /> : loaded.loading || !loaded.data ? <Spinner label="Reading the telemetry…" /> : !me || !ref ? (
            <Empty>There is no telemetry to compare for this session.</Empty>
          ) : (
            <>
              {absent && <p className="mb-3 text-sm text-muted">{driverName(dims, driverId)} did not set a lap in this session, so {me.name} is shown.</p>}
              <LapBreakdown me={me} other={ref} laps={laps} corners={loaded.data.corners} gp={`${session.gp} ${session.y}`} />
            </>
          )}
        </>
      )}
    </Panel>
  );
}

function LapBreakdown({ me, other, laps, corners, gp }: { me: BestLap; other: BestLap; laps: BestLap[]; corners: Track['corners']; gp: string }) {
  const dims = useDims();
  const th = chartTheme();
  const [mine, theirs] = distinctColors([teamColor(dims, me.team), teamColor(dims, other.team)], th.panel);
  const gap = (me.lapMs - other.lapMs) / 1000;
  const rows = corners.map((c) => ({
    corner: c,
    me: cornerMetric(me.tel, c, other.tel),
    other: cornerMetric(other.tel, c),
  }));
  const byTime = [...rows].sort((a, b) => (a.me.dt ?? 0) - (b.me.dt ?? 0));
  const gain = byTime[0];
  const loss = byTime[byTime.length - 1];
  const delta = deltaSeries(other.tel, me.tel);

  const deltaOption = {
    ...baseOption(th),
    tooltip: {
      ...baseOption(th).tooltip,
      axisPointer: { type: 'line' },
      formatter: (p: { value: number[] }[]) => `${Math.round(p[0].value[0])} m<br/>${me.name} ${Math.abs(p[0].value[1]).toFixed(3)} s ${p[0].value[1] <= 0 ? 'ahead' : 'behind'}`,
    },
    grid: { left: 54, right: 14, top: 34, bottom: 44 },
    xAxis: valueAxis(th, { min: 0, max: me.tel.d[delta.length - 1], name: 'Kilometres from the start line', nameLocation: 'middle', nameGap: 28, axisLabel: { color: th.muted, formatter: (v: number) => String(+(v / 1000).toFixed(1)) } }),
    yAxis: valueAxis(th, { name: '+ behind, − ahead (s)', axisLabel: { color: th.muted, formatter: (v: number) => signed(v, 2) } }),
    series: [{
      type: 'line',
      symbol: 'none',
      data: delta.map((v, i) => [me.tel.d[i], v / 1000]),
      lineStyle: { color: mine, width: 2.5 },
      areaStyle: { color: mine, opacity: 0.15 },
      markLine: {
        silent: true,
        symbol: 'none',
        lineStyle: { color: th.muted, type: 'dotted', opacity: 0.6 },
        data: corners.map((c) => ({ xAxis: c.d_m, label: { formatter: cornerLabel(c), color: th.muted, fontSize: 9 } })),
      },
    }],
  };

  // Every driver through every corner, against the middle of the field.
  const times = corners.map((c) => laps.map((l) => (timeAt(l.tel, c.d_m + 100) - timeAt(l.tel, c.d_m - 50)) / 1000));
  const middles = times.map((t) => quantile([...t].sort((a, b) => a - b), 0.5));
  const heat = {
    ...baseOption(th),
    tooltip: {
      ...baseOption(th).tooltip,
      trigger: 'item',
      formatter: (p: { value: number[] }) => {
        const [x, y, v] = p.value;
        return `<b>${laps[y].name}</b>, turn ${cornerLabel(corners[x])}<br/>${Math.abs(v).toFixed(3)} s ${v <= 0 ? 'faster' : 'slower'} than the typical driver`;
      },
    },
    grid: { left: 132, right: 8, top: 8, bottom: 40 },
    xAxis: categoryAxis(th, corners.map(cornerLabel), { name: 'Corner', nameLocation: 'middle', nameGap: 24, axisLabel: { color: th.muted, fontSize: 10, interval: 0 } }),
    yAxis: categoryAxis(th, laps.map((l) => l.name), {
      inverse: true,
      axisLabel: { interval: 0, fontSize: 11, color: th.muted, formatter: (n: string) => (n === me.name ? `{on|${n}}` : n), rich: { on: { color: th.fg, fontWeight: 'bold', fontSize: 11 } } },
    }),
    visualMap: { show: false, min: -0.15, max: 0.15, dimension: 2, inRange: { color: [GOOD, th.grid, BAD] } },
    series: [{
      type: 'heatmap',
      itemStyle: { borderColor: th.panel, borderWidth: 2 },
      data: corners.flatMap((_, x) => laps.map((_l, y) => ({ value: [x, y, +(times[x][y] - middles[x]).toFixed(3)] }))),
    }],
  };

  return (
    <div className="space-y-4">
      <Insight>
        At {gp}, <b style={{ color: mine }}>{me.name}</b> ({lapTime(me.lapMs)}) was <b>{Math.abs(gap).toFixed(3)} s {gap <= 0 ? 'faster' : 'slower'}</b> than{' '}
        <b style={{ color: theirs }}>{other.name}</b> ({lapTime(other.lapMs)}).
        {gain && gain.me.dt! < -5 && <> The biggest gain is at turn {cornerLabel(gain.corner)} ({(-gain.me.dt! / 1000).toFixed(3)} s).</>}
        {loss && loss.me.dt! > 5 && <> The biggest loss is at turn {cornerLabel(loss.corner)} ({(loss.me.dt! / 1000).toFixed(3)} s).</>}
      </Insight>

      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => {
          const a = me.sectors[i];
          const b = other.sectors[i];
          const d = a != null && b != null ? (a - b) / 1000 : null;
          return (
            <div key={i} className="rounded-lg border border-line bg-panel2 p-3 text-center">
              <div className="text-xs text-muted">Sector {i + 1}</div>
              <div className="num text-lg font-semibold" style={{ color: d == null ? undefined : d <= 0 ? GOOD : '#ff5a52' }}>{d == null ? '–' : `${signed(d, 3)} s`}</div>
              <div className="num text-xs text-muted">{a == null ? '–' : (a / 1000).toFixed(3)} vs {b == null ? '–' : (b / 1000).toFixed(3)}</div>
            </div>
          );
        })}
      </div>

      <ChartCard id="st_track_delta">
        <EChart option={deltaOption} height={300} />
      </ChartCard>

      {corners.length > 0 && (
        <>
          <ChartCard id="st_corner_table">
            <div className="max-h-80 overflow-auto rounded-lg border border-line">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-panel2 text-xs text-muted">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">Turn</th>
                    <th className="px-3 py-2 text-right font-medium">Slowest speed (km/h)</th>
                    <th className="px-3 py-2 text-right font-medium">Braking</th>
                    <th className="px-3 py-2 text-right font-medium">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const brake = r.me.brakeAt != null && r.other.brakeAt != null ? r.me.brakeAt - r.other.brakeAt : null;
                    const dt = (r.me.dt ?? 0) / 1000;
                    return (
                      <tr key={cornerLabel(r.corner)} className="border-t border-line">
                        <td className="px-3 py-1.5">{cornerLabel(r.corner)}</td>
                        <td className="num px-3 py-1.5 text-right">{Math.round(r.me.minSpeed)} <span className="text-muted">vs {Math.round(r.other.minSpeed)}</span></td>
                        <td className="num px-3 py-1.5 text-right">{brake == null ? <span className="text-muted">–</span> : Math.abs(brake) < 5 ? 'same spot' : `${Math.abs(brake).toFixed(0)} m ${brake > 0 ? 'later' : 'earlier'}`}</td>
                        <td className="num px-3 py-1.5 text-right" style={{ color: Math.abs(dt) < 0.01 ? undefined : dt < 0 ? GOOD : '#ff5a52' }}>{signed(dt, 3)} s</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </ChartCard>

          <ChartCard id="st_track_corners">
            <div className="overflow-x-auto">
              <div className="min-w-[640px]"><EChart option={heat} height={laps.length * 20 + 60} /></div>
            </div>
          </ChartCard>
        </>
      )}
    </div>
  );
}
