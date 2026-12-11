// Circuits: a gallery of every circuit in the data, and a page per circuit with its layout and history.
import { useLayoutEffect, useMemo, useState, type MouseEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { TrackOutline } from '../charts/TrackOutline';
import { ChartCard } from '../components/ChartCard';
import { EChart } from '../components/EChart';
import { baseOption, useOption } from '../components/chartHelpers';
import { Flag, TeamLogo } from '../components/badges';
import { Empty, ErrorBox, PageHeader, Panel, riseAt, Segmented, Spinner, useAsync } from '../components/ui';
import { getManifest, getTrack, type Track } from '../data/api';
import { driverName, teamColor, useDims } from '../data/dims';
import { ident, sql, sqlLabLink } from '../data/views';
import { ensureContrast } from '../lib/colors';
import { circuitType, dateLong, lapTime } from '../lib/format';

export default function Circuits() {
  const { id } = useParams();
  return id ? <CircuitPage id={ident(id)} /> : <Gallery />;
}

interface CircuitRow {
  circuit_id: string; name: string; full_name: string | null; type: string | null; iso: string | null; place: string | null;
  length_km: number | null; turns: number | null; races_held: number | null; first_year: number | null; last_year: number | null;
}

// What the gallery already has when a card is clicked, so the circuit page can show it before its own data arrives.
const outlines = new Map<string, Track>();
let opening: CircuitRow | null = null;
/** Tells the running transition that the circuit page is on screen. */
let arrived: (() => void) | null = null;

/** Opens a circuit by letting its card grow into the page. Without browser support the link just works as usual. */
function useCardTransition() {
  const navigate = useNavigate();
  return (event: MouseEvent<HTMLAnchorElement>, row: CircuitRow) => {
    opening = row;
    const modified = event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (modified || !document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    event.preventDefault();
    event.currentTarget.style.viewTransitionName = 'circuit-card';
    document.startViewTransition(
      () =>
        new Promise<void>((done) => {
          arrived = done;
          setTimeout(done, 600); // never leave the screen frozen
          void navigate(`/circuits/${row.circuit_id}`);
        }),
    );
  };
}

function Gallery() {
  const openCard = useCardTransition();
  const [type, setType] = useState<'ALL' | 'RACE' | 'STREET' | 'ROAD'>('ALL');
  const [onlyRecent, setOnlyRecent] = useState(true);
  const [q, setQ] = useState('');
  const manifest = useAsync(getManifest, []);
  const { data, error, loading } = useAsync(
    () =>
      sql<CircuitRow>(`SELECT c.circuit_id, c.name, c.full_name, c.type, c.country_iso2 AS iso, c.place, c.length_km, c.turns, c.races_held,
  min(r.year) AS first_year, max(r.year) AS last_year
FROM circuits c LEFT JOIN races r ON r.circuit_id = c.circuit_id GROUP BY ALL ORDER BY c.races_held DESC, c.name`),
    [],
  );
  const rows = useMemo(() => {
    const latest = Math.max(...(data ?? []).map((r) => r.last_year ?? 0), 0);
    const needle = q.trim().toLowerCase();
    return (data ?? []).filter(
      (r) =>
        (type === 'ALL' || r.type === type) &&
        (!onlyRecent || (r.last_year ?? 0) >= latest - 5) &&
        (!needle || `${r.name} ${r.full_name ?? ''} ${r.place ?? ''}`.toLowerCase().includes(needle)),
    );
  }, [data, type, onlyRecent, q]);
  const hasTrack = (id: string) => manifest.data != null && `tracks/${id}.json` in manifest.data.files;

  return (
    <>
      <PageHeader
        title="Circuits"
        subtitle="Every circuit that hosted a championship Grand Prix. Layouts with detailed outlines and corner numbers appear as soon as a race there has been processed from telemetry."
        right={
          <>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search circuit or city"
              aria-label="Search circuits"
              className="rounded-md border border-line bg-panel2 px-3 py-1.5 text-sm"
            />
            <Segmented
              value={type}
              onChange={setType}
              options={[{ value: 'ALL', label: 'All' }, { value: 'RACE', label: 'Permanent' }, { value: 'STREET', label: 'Street' }, { value: 'ROAD', label: 'Road' }]}
            />
            <label className="inline-flex items-center gap-1.5 text-xs text-muted pointer-coarse:py-2">
              <input type="checkbox" checked={onlyRecent} onChange={(e) => setOnlyRecent(e.target.checked)} className="accent-[var(--accent)]" />
              Used in the last 5 seasons
            </label>
          </>
        }
      />
      {loading && <Spinner />}
      {error ? <ErrorBox error={error} /> : null}
      {data && rows.length === 0 && <Empty>No circuit matches the filters.</Empty>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {rows.map((c, i) => (
          <Link
            key={c.circuit_id}
            to={`/circuits/${c.circuit_id}`}
            onClick={(e) => openCard(e, c)}
            style={riseAt(i)}
            className="rise press group rounded-xl border border-line bg-panel p-4 transition-colors hover:border-accent"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-medium group-hover:text-accent">
                  <Flag iso2={c.iso} />
                  <span className="truncate">{c.name}</span>
                </div>
                <div className="mt-0.5 truncate text-xs text-muted">{c.full_name ?? c.place}</div>
              </div>
              <span className="shrink-0 rounded border border-line px-1.5 py-0.5 text-[10px] text-muted">{circuitType(c.type)}</span>
            </div>
            <div className="my-3 grid h-28 place-items-center">
              {hasTrack(c.circuit_id) ? <GalleryThumb id={c.circuit_id} /> : <span className="text-xs text-muted">Outline pending</span>}
            </div>
            <dl className="grid grid-cols-3 gap-2 text-xs">
              <Stat label="Length" value={c.length_km ? `${c.length_km.toFixed(3)} km` : '–'} />
              <Stat label="Corners" value={c.turns != null ? String(c.turns) : '–'} />
              <Stat label="Races" value={c.races_held != null ? `${c.races_held}` : '–'} />
            </dl>
            <div className="mt-2 text-[11px] text-muted">{c.first_year}{c.last_year && c.last_year !== c.first_year ? `–${c.last_year}` : ''}</div>
          </Link>
        ))}
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="num font-medium">{value}</dd>
    </div>
  );
}

function GalleryThumb({ id }: { id: string }) {
  const { data } = useAsync(() => getTrack(id), [id]);
  if (data) outlines.set(id, data);
  return data ? <TrackOutline track={data} className="h-28 w-full" /> : null;
}

// ---------------------------------------------------------------------------------------------------------------

interface HistRow {
  year: number; round: number; date: string; winner: string | null; winner_team: string | null; pole: string | null;
  grid_of_winner: number | null; fl_ms: number | null; fl_driver: string | null;
}

function CircuitPage({ id }: { id: string }) {
  const dims = useDims();
  const info = useAsync(
    async () =>
      (await sql<CircuitRow & { lat: number | null; lon: number | null; direction: string | null }>(
        `SELECT c.circuit_id, c.name, c.full_name, c.type, c.direction, c.place, c.country_iso2 AS iso, c.lat, c.lon, c.length_km, c.turns, c.races_held,
  min(r.year) AS first_year, max(r.year) AS last_year FROM circuits c LEFT JOIN races r ON r.circuit_id = c.circuit_id WHERE c.circuit_id = '${id}' GROUP BY ALL`,
      ))[0] ?? null,
    [id],
  );
  const track = useAsync(() => getTrack(id).catch(() => null as Track | null), [id]);
  const histSql = `SELECT r.year, r.round, r.date, w.driver_id AS winner, w.team_id AS winner_team, p.driver_id AS pole,
  w.grid AS grid_of_winner, f.time_ms AS fl_ms, f.driver_id AS fl_driver
FROM races r
LEFT JOIN results w ON w.race_id = r.race_id AND w.session = 'R' AND w.position = 1
LEFT JOIN results p ON p.race_id = r.race_id AND p.session = 'R' AND p.pole
LEFT JOIN fastest_laps f ON f.race_id = r.race_id AND f.position = 1
WHERE r.circuit_id = '${id}'
-- A shared fastest lap would repeat the race; shared wins keep one row per winner.
QUALIFY row_number() OVER (PARTITION BY r.race_id, w.driver_id ORDER BY f.driver_id) = 1
ORDER BY r.year DESC`;
  const hist = useAsync(() => sql<HistRow>(histSql), [id]);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    arrived?.();
    arrived = null;
  }, [id]);

  if (info.loading) return opening?.circuit_id === id ? <Arriving row={opening} /> : <Spinner />;
  if (info.error) return <ErrorBox error={info.error} />;
  const c = info.data;
  if (!c) {
    return (
      <>
        <PageHeader title="Circuit not found" />
        <Empty>No circuit with id “{id}”. <Link className="text-accent hover:underline" to="/circuits">Back to all circuits</Link></Empty>
      </>
    );
  }

  const rows = hist.data ?? [];
  const best = rows.filter((r) => r.fl_ms != null).sort((a, b) => (a.fl_ms as number) - (b.fl_ms as number))[0];

  return (
    <>
      <PageHeader
        title={c.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="flex items-center gap-1.5"><Flag iso2={c.iso} /> {c.full_name ?? c.name}{c.place ? ` · ${c.place}` : ''}</span>
            <span>{circuitType(c.type)}{c.direction ? ` · ${c.direction.toLowerCase().replace('_', '-')}` : ''}</span>
          </span>
        }
        right={<Link to="/circuits" className="rounded-md border border-line px-3 py-1.5 text-xs text-muted hover:text-fg">← All circuits</Link>}
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <ChartCard
          id="circuit_map"
          footer={track.data ? `Layout seen in the ${track.data.year} data · circles mark the sector boundaries · corner numbers from MultiViewer` : undefined}
        >
          {track.loading ? (
            <Spinner />
          ) : track.data ? (
            <TrackOutline track={track.data} detail className="mx-auto block h-[420px] w-full" />
          ) : (
            <Empty>The outline is built from race telemetry, so it is not available for circuits without a processed race (2018 onwards).</Empty>
          )}
        </ChartCard>
        <Panel title="Facts">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
            <Stat label="Length" value={c.length_km ? `${c.length_km.toFixed(3)} km` : '–'} />
            <Stat label="Corners" value={c.turns != null ? String(c.turns) : '–'} />
            <Stat label="Races held" value={String(c.races_held ?? rows.length)} />
            <Stat label="First race" value={c.first_year ? String(c.first_year) : '–'} />
            <Stat label="Last race" value={c.last_year ? String(c.last_year) : '–'} />
            <Stat label="Lap record*" value={best ? `${lapTime(best.fl_ms)} (${best.year})` : '–'} />
          </dl>
          {track.data?.pit_loss && (
            <p className="mt-4 text-sm">
              Time lost in a pit stop: <b className="num">{track.data.pit_loss.normal} s</b> under green, <b className="num">{track.data.pit_loss.sc} s</b> under safety car,{' '}
              <b className="num">{track.data.pit_loss.vsc} s</b> under virtual safety car.
            </p>
          )}
          <p className="mt-4 text-xs text-muted">
            *Fastest race lap in the data for this circuit; layouts have changed over the years, so very old records may not be comparable.
            {c.lat != null && c.lon != null ? ` Coordinates: ${c.lat.toFixed(3)}, ${c.lon.toFixed(3)}.` : ''}
          </p>
          {rows[0] && (
            <p className="mt-3 text-sm">
              <Link className="text-accent hover:underline" to={`/races/${rows[0].year}/${rows[0].round}`}>Most recent race here: {rows[0].year}</Link>
            </p>
          )}
        </Panel>
        <WinsChart id={id} />
        <GridChart id={id} />
        <CorrChart id={id} />
      </div>

      <Panel title="Every Grand Prix at this circuit" className="mt-4" right={<Link className="text-xs text-accent hover:underline" to={sqlLabLink(histSql)}>SQL</Link>}>
        {hist.loading && <Spinner />}
        <div className="max-h-[520px] overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-panel text-xs text-muted">
              <tr className="text-left"><th className="py-1.5">Year</th><th>Date</th><th>Winner</th><th className="num text-right">From grid</th><th>Pole</th><th className="num text-right">Fastest lap</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.year}-${r.round}-${r.winner}`} className="border-t border-line hover:bg-panel2">
                  <td className="py-1.5"><Link className="text-accent hover:underline" to={`/races/${r.year}/${r.round}`}>{r.year}</Link></td>
                  <td className="text-muted">{dateLong(r.date)}</td>
                  <td>{r.winner ? <span className="flex items-center gap-2"><span className="h-4 w-1 rounded" style={{ background: teamColor(dims, r.winner_team) }} /><TeamLogo teamId={r.winner_team} size={16} />{driverName(dims, r.winner)}</span> : '–'}</td>
                  <td className="num text-right text-muted">{r.grid_of_winner && r.grid_of_winner > 0 ? r.grid_of_winner : r.winner ? 'PL' : ''}</td>
                  <td className="text-muted">{r.pole ? driverName(dims, r.pole) : '–'}</td>
                  <td className="num text-right text-muted">{lapTime(r.fl_ms)}{r.fl_driver ? ` · ${dims.drivers[r.fl_driver]?.c ?? ''}` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}

/** The top of a circuit page, drawn from what the clicked card knew: it is what the card grows into. */
function Arriving({ row }: { row: CircuitRow }) {
  const outline = outlines.get(row.circuit_id);
  return (
    <>
      <PageHeader title={row.name} subtitle={<span className="flex items-center gap-1.5"><Flag iso2={row.iso} /> {row.full_name ?? row.name}</span>} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div style={{ viewTransitionName: 'circuit-card' }}>
          <ChartCard id="circuit_map">
            {outline ? <TrackOutline track={outline} detail className="mx-auto block h-[420px] w-full" /> : <div className="h-[420px]" />}
          </ChartCard>
        </div>
        <Panel title="Facts">
          <Spinner />
        </Panel>
      </div>
    </>
  );
}

function WinsChart({ id }: { id: string }) {
  const dims = useDims();
  const text = `SELECT d.name AS name, count(*) AS wins, any_value(r.team_id) AS team_id FROM results r JOIN drivers d USING (driver_id)
JOIN races ra ON ra.race_id = r.race_id WHERE ra.circuit_id = '${id}' AND r.session = 'R' AND r.position = 1
GROUP BY d.name ORDER BY wins DESC, name LIMIT 10`;
  const { data } = useAsync(() => sql<{ name: string; wins: number; team_id: string }>(text), [id]);
  const option = useOption(data, (rows, th) => ({
    ...baseOption(th),
    grid: { left: 130, right: 24, top: 8, bottom: 24 },
    xAxis: { type: 'value', minInterval: 1, axisLabel: { color: th.muted }, splitLine: { lineStyle: { color: th.grid, opacity: 0.5 } } },
    yAxis: { type: 'category', inverse: true, data: rows.map((r) => r.name), axisLabel: { color: th.fg, fontSize: 11 }, axisLine: { lineStyle: { color: th.grid } } },
    series: [{ type: 'bar', data: rows.map((r) => ({ value: r.wins, itemStyle: { color: ensureContrast(teamColor(dims, r.team_id), th.panel) } })), label: { show: true, position: 'right', color: th.fg } }],
  }));
  if (!option) return null;
  return (
    <ChartCard id="circuit_wins" footer={<Link className="text-accent hover:underline" to={sqlLabLink(text)}>Open this query in the SQL Lab</Link>}>
      <EChart option={option} height={300} />
    </ChartCard>
  );
}

function GridChart({ id }: { id: string }) {
  const text = `SELECT CASE WHEN r.grid IS NULL OR r.grid < 1 THEN 0 ELSE r.grid END AS grid, count(*) AS wins FROM results r
JOIN races ra ON ra.race_id = r.race_id WHERE ra.circuit_id = '${id}' AND r.session = 'R' AND r.position = 1 GROUP BY 1 ORDER BY 1`;
  const { data } = useAsync(() => sql<{ grid: number; wins: number }>(text), [id]);
  const option = useOption(data, (rows, th) => ({
    ...baseOption(th),
    grid: { left: 40, right: 16, top: 12, bottom: 40 },
    xAxis: { type: 'category', name: 'Starting position of the winner', nameLocation: 'middle', nameGap: 26, nameTextStyle: { color: th.muted }, data: rows.map((r) => (r.grid === 0 ? 'Pit' : String(r.grid))), axisLabel: { color: th.muted } },
    yAxis: { type: 'value', minInterval: 1, name: 'Wins', nameTextStyle: { color: th.muted }, axisLabel: { color: th.muted }, splitLine: { lineStyle: { color: th.grid, opacity: 0.5 } } },
    series: [{ type: 'bar', data: rows.map((r) => r.wins), itemStyle: { color: '#e10600' } }],
  }));
  if (!option) return null;
  return (
    <ChartCard id="circuit_grid" footer={<Link className="text-accent hover:underline" to={sqlLabLink(text)}>Open this query in the SQL Lab</Link>}>
      <EChart option={option} height={260} />
    </ChartCard>
  );
}

function CorrChart({ id }: { id: string }) {
  const text = `SELECT r.year, round(corr(r.grid, r.position), 3) AS r
FROM results r JOIN races ra ON ra.race_id = r.race_id
WHERE ra.circuit_id = '${id}' AND r.session = 'R' AND r.position IS NOT NULL AND r.grid > 0
GROUP BY r.year ORDER BY r.year`;
  const { data } = useAsync(() => sql<{ year: number; r: number }>(text), [id]);
  const option = useOption(data, (rows, th) => ({
    ...baseOption(th),
    tooltip: { trigger: 'axis', backgroundColor: th.panel, borderColor: th.grid, textStyle: { color: th.fg, fontSize: 12 } },
    grid: { left: 44, right: 16, top: 16, bottom: 32 },
    xAxis: { type: 'category', data: rows.map((r) => String(r.year)), axisLabel: { color: th.muted } },
    yAxis: { type: 'value', min: 0, max: 1, name: 'Correlation', nameTextStyle: { color: th.muted }, axisLabel: { color: th.muted }, splitLine: { lineStyle: { color: th.grid, opacity: 0.5 } } },
    series: [{ type: 'line', data: rows.map((r) => r.r), showSymbol: true, symbolSize: 6, lineStyle: { color: '#3d8bff', width: 2 }, itemStyle: { color: '#3d8bff' } }],
  }));
  if (!option) return null;
  return (
    <ChartCard id="circuit_corr" className="xl:col-span-2" footer={<Link className="text-accent hover:underline" to={sqlLabLink(text)}>Open this query in the SQL Lab</Link>}>
      <EChart option={option} height={240} />
    </ChartCard>
  );
}
