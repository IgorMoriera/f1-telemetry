// Compare: head-to-head between two drivers over any range of seasons, with confidence intervals.
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChartCard } from '../components/ChartCard';
import { chartTheme, EChart } from '../components/EChart';
import { baseOption, categoryAxis, valueAxis } from '../components/chartHelpers';
import { DriverAvatar, TeamLogo } from '../components/badges';
import { Empty, ErrorBox, PageHeader, Panel, Select, Spinner, useAsync } from '../components/ui';
import { teamColor, teamName, useDims, type Dims } from '../data/dims';
import { ident, int, sql, sqlLabLink } from '../data/views';
import { ensureContrast } from '../lib/colors';
import { pts } from '../lib/format';
import { wilson } from '../lib/stats';

interface Row {
  year: number; round: number; gp: string; ta: string; tb: string; pa: number | null; pb: number | null; ga: number | null; gb: number | null;
  qa: number | null; qb: number | null; pts_a: number | null; pts_b: number | null;
}

const pct = (v: number): string => `${(v * 100).toFixed(0)}%`;

export default function Compare() {
  const dims = useDims();
  const [params, setParams] = useSearchParams();
  const first = dims.years[0] ?? 1950;
  const last = dims.years[dims.years.length - 1] ?? new Date().getFullYear();
  const a = ident(params.get('a') ?? (dims.drivers['max-verstappen'] ? 'max-verstappen' : Object.keys(dims.drivers)[0]));
  const b = ident(params.get('b') ?? (dims.drivers['lewis-hamilton'] ? 'lewis-hamilton' : Object.keys(dims.drivers)[1]));
  const from = Math.min(Math.max(int(params.get('from') ?? first), first), last);
  const to = Math.max(Math.min(int(params.get('to') ?? last), last), from);
  const update = (patch: Record<string, string>) => setParams({ a, b, from: String(from), to: String(to), ...patch }, { replace: true });
  const years = dims.years.map((y) => ({ value: y, label: String(y) }));

  const text = `SELECT a.year, a.round, ra.gp_name AS gp, a.team_id AS ta, b.team_id AS tb, a.position AS pa, b.position AS pb, a.grid AS ga, b.grid AS gb,
  qa.position AS qa, qb.position AS qb, a.points AS pts_a, b.points AS pts_b
FROM results a JOIN results b ON b.race_id = a.race_id AND b.session = 'R' AND b.driver_id = '${b}'
JOIN races ra ON ra.race_id = a.race_id
LEFT JOIN qualifying qa ON qa.race_id = a.race_id AND qa.session = 'Q' AND qa.driver_id = a.driver_id
LEFT JOIN qualifying qb ON qb.race_id = a.race_id AND qb.session = 'Q' AND qb.driver_id = b.driver_id
WHERE a.session = 'R' AND a.driver_id = '${a}' AND a.status_class <> 'dns' AND b.status_class <> 'dns' AND a.year BETWEEN ${from} AND ${to}
ORDER BY a.year, a.round`;
  const { data, error, loading } = useAsync(() => sql<Row>(text), [text]);

  return (
    <>
      <PageHeader
        title="Compare drivers"
        subtitle="Who finished ahead of whom when both were in the race? Pick any two drivers and a range of seasons. Teammates give the fairest comparison because the car is the same."
        right={
          <>
            <Select label="From" value={from} onChange={(v) => update({ from: String(v), to: String(Math.max(v, to)) })} options={years} />
            <Select label="To" value={to} onChange={(v) => update({ to: String(v), from: String(Math.min(from, v)) })} options={years} />
          </>
        }
      />
      <datalist id="driver-names">
        {Object.values(dims.drivers).map((d) => d.n).sort().map((n) => <option key={n} value={n} />)}
      </datalist>
      <div className="mb-4 flex flex-wrap items-end gap-4">
        <DriverPicker label="Driver A" value={a} onChange={(id) => update({ a: id })} dims={dims} />
        <button type="button" className="mb-1 rounded-md border border-line px-2 py-1 text-xs text-muted hover:text-fg" onClick={() => update({ a: b, b: a })} aria-label="Swap drivers">⇄ swap</button>
        <DriverPicker label="Driver B" value={b} onChange={(id) => update({ b: id })} dims={dims} />
      </div>

      {loading && <Spinner />}
      {error ? <ErrorBox error={error} /> : null}
      {data && data.length === 0 && <Empty>These two drivers never started the same race in {from}–{to}. Try a wider range of seasons.</Empty>}
      {data && data.length > 0 && <Result rows={data} a={a} b={b} dims={dims} text={text} />}
    </>
  );
}

function DriverPicker({ label, value, onChange, dims }: { label: string; value: string; onChange: (id: string) => void; dims: Dims }) {
  const [text, setText] = useState(dims.drivers[value]?.n ?? '');
  useEffect(() => setText(dims.drivers[value]?.n ?? ''), [value, dims]);
  const byName = useMemo(() => new Map(Object.entries(dims.drivers).map(([id, d]) => [d.n.toLowerCase(), id])), [dims]);
  return (
    <label className="flex items-center gap-3 text-xs text-muted">
      <DriverAvatar driverId={value} size={40} />
      <span className="flex flex-col gap-1">
        {label}
        <input
          list="driver-names"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            const id = byName.get(e.target.value.trim().toLowerCase());
            if (id) onChange(id);
          }}
          onBlur={() => setText(dims.drivers[value]?.n ?? text)}
          placeholder="Type a name"
          className="w-56 rounded-md border border-line bg-panel2 px-2 py-1.5 text-sm text-fg"
        />
      </span>
    </label>
  );
}

/** Which of the two was better: 1 = A, −1 = B, 0 = no verdict (both without a position, or equal). */
function verdict(pa: number | null, pb: number | null, retiredCountsBehind: boolean): number {
  if (pa != null && pb != null) return pa < pb ? 1 : pa > pb ? -1 : 0;
  if (!retiredCountsBehind) return 0;
  if (pa != null) return 1;
  if (pb != null) return -1;
  return 0;
}

function Result({ rows, a, b, dims, text }: { rows: Row[]; a: string; b: string; dims: Dims; text: string }) {
  const stats = useMemo(() => {
    const race = rows.map((r) => verdict(r.pa, r.pb, true));
    const quali = rows.filter((r) => r.qa != null && r.qb != null).map((r) => verdict(r.qa, r.qb, false));
    const count = (v: number[]) => ({ a: v.filter((x) => x === 1).length, b: v.filter((x) => x === -1).length, n: v.filter((x) => x !== 0).length });
    const teamOf = (key: 'ta' | 'tb') => {
      const c = new Map<string, number>();
      for (const r of rows) c.set(r[key], (c.get(r[key]) ?? 0) + 1);
      return [...c.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] ?? '';
    };
    const mates = rows.filter((r) => r.ta === r.tb).length;
    return {
      race: count(race), quali: count(quali), mates,
      ptsA: rows.reduce((s, r) => s + (r.pts_a ?? 0), 0), ptsB: rows.reduce((s, r) => s + (r.pts_b ?? 0), 0),
      teamA: teamOf('ta'), teamB: teamOf('tb'),
    };
  }, [rows]);

  const th = chartTheme();
  const colA = ensureContrast(teamColor(dims, stats.teamA), th.panel);
  const colBraw = ensureContrast(teamColor(dims, stats.teamB), th.panel);
  // Same team colour for both: the second driver gets a neutral light colour so the bars stay distinguishable.
  const colB = colBraw.toLowerCase() === colA.toLowerCase() ? '#c9d1e0' : colBraw;
  const nameA = dims.drivers[a]?.n ?? a;
  const nameB = dims.drivers[b]?.n ?? b;

  const cards: { title: string; s: { a: number; b: number; n: number } }[] = [
    { title: 'Qualifying', s: stats.quali },
    { title: 'Race', s: stats.race },
  ];

  const barOption = useMemo(() => {
    const t = chartTheme();
    return {
      ...baseOption(t),
      grid: { left: 90, right: 16, top: 28, bottom: 8 },
      legend: { top: 0, textStyle: { color: t.muted, fontSize: 11 } },
      xAxis: valueAxis(t, { max: 100, axisLabel: { color: t.muted, formatter: '{value}%' } }),
      yAxis: categoryAxis(t, cards.map((c) => c.title), { inverse: true, axisLabel: { color: t.fg } }),
      series: [
        { name: nameA, type: 'bar', stack: 's', data: cards.map((c) => (c.s.n ? (100 * c.s.a) / c.s.n : 0)), itemStyle: { color: colA }, label: { show: true, color: '#fff', formatter: (p: { dataIndex: number }) => `${cards[p.dataIndex].s.a}` } },
        { name: nameB, type: 'bar', stack: 's', data: cards.map((c) => (c.s.n ? (100 * c.s.b) / c.s.n : 0)), itemStyle: { color: colB }, label: { show: true, color: '#111', formatter: (p: { dataIndex: number }) => `${cards[p.dataIndex].s.b}` } },
      ],
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats, colA, colB, nameA, nameB]);

  const timeline = useMemo(() => {
    const t = chartTheme();
    const worst = Math.max(20, ...rows.map((r) => Math.max(r.pa ?? 0, r.pb ?? 0))) + 1;
    const pos = (p: number | null) => p ?? worst;
    return {
      ...baseOption(t),
      tooltip: {
        ...baseOption(t).tooltip, axisPointer: { type: 'line' },
        formatter: (p: { dataIndex: number }[]) => {
          const r = rows[p[0].dataIndex];
          const f = (v: number | null) => (v == null ? 'DNF' : `P${v}`);
          return `${r.year} ${r.gp}<br/>${nameA}: ${f(r.pa)} (grid ${r.ga ?? '–'})<br/>${nameB}: ${f(r.pb)} (grid ${r.gb ?? '–'})`;
        },
      },
      grid: { left: 44, right: 16, top: 36, bottom: 56 },
      legend: { top: 0, textStyle: { color: t.muted, fontSize: 11 } },
      dataZoom: [{ type: 'inside' }, { type: 'slider', height: 18, bottom: 6, borderColor: t.grid }],
      xAxis: categoryAxis(t, rows.map((r) => `${r.year} R${r.round}`), { axisLabel: { color: t.muted, interval: Math.max(0, Math.ceil(rows.length / 12) - 1) } }),
      yAxis: valueAxis(t, { inverse: true, min: 1, max: worst, name: 'Finishing position', axisLabel: { color: t.muted, formatter: (v: number) => (v >= worst ? 'DNF' : String(v)) } }),
      series: [
        { name: nameA, type: 'line', data: rows.map((r) => pos(r.pa)), symbolSize: 5, lineStyle: { color: colA, width: 1.5 }, itemStyle: { color: colA } },
        { name: nameB, type: 'line', data: rows.map((r) => pos(r.pb)), symbolSize: 5, lineStyle: { color: colB, width: 1.5, type: 'dashed' }, itemStyle: { color: colB }, symbol: 'diamond' },
      ],
    };
  }, [rows, colA, colB, nameA, nameB]);

  const bySeason = useMemo(() => {
    const m = new Map<number, Row[]>();
    for (const r of rows) m.set(r.year, [...(m.get(r.year) ?? []), r]);
    return [...m.entries()].map(([year, rs]) => {
      const rv = rs.map((r) => verdict(r.pa, r.pb, true));
      const qv = rs.filter((r) => r.qa != null && r.qb != null).map((r) => verdict(r.qa, r.qb, false));
      return {
        year, n: rs.length, ta: rs[0].ta, tb: rs[0].tb,
        qa: qv.filter((x) => x === 1).length, qb: qv.filter((x) => x === -1).length,
        ra: rv.filter((x) => x === 1).length, rb: rv.filter((x) => x === -1).length,
        pa: rs.reduce((s, r) => s + (r.pts_a ?? 0), 0), pb: rs.reduce((s, r) => s + (r.pts_b ?? 0), 0),
      };
    });
  }, [rows]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {cards.map(({ title, s }) => {
          const w = wilson(s.a, s.n);
          return (
            <Panel key={title} title={`${title}: who was ahead?`}>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="num text-3xl font-semibold" style={{ color: colA }}>{s.a}</div>
                  <div className="text-xs text-muted">{nameA}</div>
                </div>
                <div className="text-right">
                  <div className="num text-3xl font-semibold" style={{ color: colB }}>{s.b}</div>
                  <div className="text-xs text-muted">{nameB}</div>
                </div>
              </div>
              <p className="mt-3 text-sm">
                {nameA} was ahead in <b className="num">{s.n ? pct(w.p) : '–'}</b> of {s.n} decided {title.toLowerCase()} duels.
              </p>
              <p className="text-xs text-muted">95% confidence interval for that share: {s.n ? `${pct(w.lo)} – ${pct(w.hi)}` : '–'}. {s.n < 10 ? 'Few duels: treat it as a hint, not a verdict.' : ''}</p>
            </Panel>
          );
        })}
        <Panel title="Context">
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Races together</dt><dd className="num">{rows.length}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">As teammates</dt><dd className="num">{stats.mates} ({pct(stats.mates / rows.length)})</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Points in those races</dt><dd className="num">{pts(stats.ptsA)} – {pts(stats.ptsB)}</dd></div>
            <div className="flex items-center justify-between"><dt className="text-muted">Main team A</dt><dd className="flex items-center gap-1.5"><TeamLogo teamId={stats.teamA} size={16} />{teamName(dims, stats.teamA)}</dd></div>
            <div className="flex items-center justify-between"><dt className="text-muted">Main team B</dt><dd className="flex items-center gap-1.5"><TeamLogo teamId={stats.teamB} size={16} />{teamName(dims, stats.teamB)}</dd></div>
          </dl>
          {stats.mates / rows.length < 0.5 && <p className="mt-3 text-xs text-warn">They were mostly in different cars, so this compares cars as much as drivers.</p>}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <ChartCard id="h2h" footer={<Link className="text-accent hover:underline" to={sqlLabLink(text)}>Open this query in the SQL Lab</Link>}>
          <EChart option={barOption} height={220} />
        </ChartCard>
        <ChartCard id="h2h_timeline">
          <EChart option={timeline} height={300} />
        </ChartCard>
      </div>

      <Panel title="Season by season">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted">
              <tr className="text-left"><th className="py-1.5">Year</th><th>Teams</th><th className="num text-right">Races</th><th className="num text-right">Qualifying</th><th className="num text-right">Race</th><th className="num text-right">Points</th></tr>
            </thead>
            <tbody>
              {bySeason.map((s) => (
                <tr key={s.year} className="border-t border-line">
                  <td className="num py-1.5">{s.year}</td>
                  <td className="text-muted"><span className="flex items-center gap-1.5"><TeamLogo teamId={s.ta} size={14} />{teamName(dims, s.ta)}{s.ta !== s.tb && <> vs <TeamLogo teamId={s.tb} size={14} />{teamName(dims, s.tb)}</>}</span></td>
                  <td className="num text-right text-muted">{s.n}</td>
                  <td className="num text-right">{s.qa} – {s.qb}</td>
                  <td className="num text-right">{s.ra} – {s.rb}</td>
                  <td className="num text-right text-muted">{pts(s.pa)} – {pts(s.pb)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">Scores read “{nameA} – {nameB}”. Retirements count as being behind any driver who finished.</p>
      </Panel>
    </div>
  );
}
