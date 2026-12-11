// The analysis dashboard: Year > Event > Session > Drivers, with Essential and Expert modes.
// All selections live in the URL query string, so "Copy link" reproduces the exact analysis.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CornerTable } from '../charts/CornerTable';
import { LapTimesChart } from '../charts/LapTimesChart';
import { PitChart, PositionsChart, QualiGapChart, StintsChart } from '../charts/RaceCharts';
import { DeltaChart, TelemetryStack } from '../charts/TelemetryStack';
import { TrackMap } from '../charts/TrackMap';
import { ChartCard } from '../components/ChartCard';
import { chartTheme } from '../components/EChart';
import { ColorDot, DriverAvatar } from '../components/badges';
import { driverIdByCode } from '../lib/drivers';
import { Check, Empty, ErrorBox, PageHeader, Segmented, Select, Spinner, useAsync } from '../components/ui';
import { getTrack, type Track } from '../data/api';
import { useDims } from '../data/dims';
import { getSessions, loadSession, loadTelemetry, telemetryLapIndex, type LapRow, type SessionData, type SessionInfo } from '../data/session';
import { lapTime } from '../lib/format';
import { driverStyles } from '../lib/styles';
import { lineUp, type LapTel } from '../lib/telemetry';

const TYPE_LABEL: Record<string, string> = { FP1: 'Practice 1', FP2: 'Practice 2', FP3: 'Practice 3', SQ: 'Sprint qualifying', S: 'Sprint', Q: 'Qualifying', R: 'Race' };
const TYPE_ORDER = ['FP1', 'FP2', 'FP3', 'SQ', 'S', 'Q', 'R'];

export default function Analysis() {
  const sessions = useAsync(getSessions, []);
  if (sessions.loading) return <Spinner label="Loading the session list…" />;
  if (sessions.error || !sessions.data) return <ErrorBox error={sessions.error} />;
  if (!sessions.data.length) return <Empty>No session data has been published yet. The first data update will fill this page.</Empty>;
  return <Dashboard sessions={sessions.data} />;
}

function Dashboard({ sessions }: { sessions: SessionInfo[] }) {
  const dims = useDims();
  const [params, setParams] = useSearchParams();
  const years = useMemo(() => [...new Set(sessions.map((s) => s.y))].sort((a, b) => b - a), [sessions]);

  // Defaults: the latest session with telemetry, preferring qualifying.
  const fallback = useMemo(() => {
    const withTel = sessions.filter((s) => s.tel);
    const pool = withTel.length ? withTel : sessions;
    return [...pool].sort((a, b) => b.y - a.y || b.r - a.r || TYPE_ORDER.indexOf(a.t) - TYPE_ORDER.indexOf(b.t)).find((s) => s.t === 'Q') ?? pool[0];
  }, [sessions]);

  const year = Number(params.get('y')) || fallback.y;
  const rounds = useMemo(
    () => [...new Map(sessions.filter((s) => s.y === year).map((s) => [s.r, s.gp])).entries()].sort((a, b) => a[0] - b[0]),
    [sessions, year],
  );
  const round = Number(params.get('r')) || (year === fallback.y ? fallback.r : rounds[rounds.length - 1]?.[0]);
  const types = useMemo(
    () => sessions.filter((s) => s.y === year && s.r === round).sort((a, b) => TYPE_ORDER.indexOf(a.t) - TYPE_ORDER.indexOf(b.t)),
    [sessions, year, round],
  );
  const type = params.get('s') || (year === fallback.y && round === fallback.r ? fallback.t : types.find((t) => t.t === 'Q')?.t ?? types[types.length - 1]?.t);
  const session = types.find((t) => t.t === type) ?? types[0];
  const expert = params.get('mode') === 'expert';
  const hideSlow = params.get('slow') !== '0';
  const fuel = params.get('fc') === '1';

  const set = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(params);
      for (const [k, v] of Object.entries(patch)) (v == null || v === '' ? next.delete(k) : next.set(k, v));
      setParams(next, { replace: true });
    },
    [params, setParams],
  );
  const reset = (patch: Record<string, string | null>) => set({ d: null, l: null, ...patch });

  return (
    <>
      <PageHeader
        title="Analysis"
        subtitle="Pick a session, choose drivers, click a lap. Every chart has an “i” button that explains how to read it."
        right={
          <>
            <Segmented value={expert ? 'expert' : 'essential'} onChange={(m) => set({ mode: m === 'expert' ? 'expert' : null })}
              options={[{ value: 'essential', label: 'Essential' }, { value: 'expert', label: 'Expert' }]} />
            <button type="button" className="rounded-md border border-line px-3 py-1.5 text-xs text-muted hover:text-fg"
              onClick={() => navigator.clipboard?.writeText(window.location.href)}>Copy link</button>
          </>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-line bg-panel px-4 py-3">
        <Select label="Season" value={year} onChange={(y) => reset({ y: String(y), r: null, s: null })} options={years.map((y) => ({ value: y, label: String(y) }))} />
        <Select label="Event" value={round} onChange={(r) => reset({ y: String(year), r: String(r), s: null })} options={rounds.map(([r, gp]) => ({ value: r, label: `R${r} · ${gp}` }))} />
        <Select label="Session" value={session?.t} onChange={(t) => reset({ y: String(year), r: String(round), s: t })}
          options={types.map((t) => ({ value: t.t, label: TYPE_LABEL[t.t] + (t.tel ? '' : ' (laps only)') }))} />
        {dims.circuits[session?.c ?? ''] && <span className="text-xs text-muted">{dims.circuits[session.c].n}</span>}
      </div>
      {session ? (
        <SessionView key={session.id} session={session} expert={expert} hideSlow={hideSlow} fuel={fuel} params={params} set={set} />
      ) : (
        <Empty>This event has no sessions in the dataset.</Empty>
      )}
    </>
  );
}

function SessionView({
  session, expert, hideSlow, fuel, params, set,
}: {
  session: SessionInfo; expert: boolean; hideSlow: boolean; fuel: boolean; params: URLSearchParams; set: (p: Record<string, string | null>) => void;
}) {
  const dims = useDims();
  const data = useAsync(() => loadSession(session), [session.id]);
  const lapIndex = useAsync(() => (session.tel && session.p ? telemetryLapIndex(session.p) : Promise.resolve(new Set<string>())), [session.id]);
  const track = useAsync<Track | null>(() => getTrack(session.c).catch(() => null), [session.c]);

  if (data.loading) return <Spinner label="Reading laps from the dataset…" />;
  if (data.error || !data.data) return <ErrorBox error={data.error} hint="This session may not have been ingested yet." />;
  return (
    <Loaded
      session={session} d={data.data} withTel={lapIndex.data ?? new Set()} track={track.data ?? null}
      expert={expert} hideSlow={hideSlow} fuel={fuel} params={params} set={set} dims={dims}
    />
  );
}

function bestLaps(laps: LapRow[], drivers: string[], withTel: Set<string>): string[] {
  const out: string[] = [];
  for (const d of drivers) {
    const mine = laps.filter((l) => l.driver === d && l.lap_ms != null && l.is_valid && (withTel.size === 0 || withTel.has(`${d}:${l.lap}`)));
    mine.sort((a, b) => (a.lap_ms as number) - (b.lap_ms as number));
    if (mine[0]) out.push(`${d}:${mine[0].lap}`);
  }
  return out;
}

function Loaded({
  session, d, withTel, track, expert, hideSlow, fuel, params, set, dims,
}: {
  session: SessionInfo; d: SessionData; withTel: Set<string>; track: Track | null; expert: boolean; hideSlow: boolean; fuel: boolean;
  params: URLSearchParams; set: (p: Record<string, string | null>) => void; dims: ReturnType<typeof useDims>;
}) {
  const isRace = session.t === 'R' || session.t === 'S';
  const order = useMemo(() => {
    const byResult = d.results.map((r) => r.driver);
    const rest = [...new Set(d.laps.map((l) => l.driver))].filter((x) => !byResult.includes(x));
    return [...byResult, ...rest];
  }, [d]);
  const available = order.filter((x) => d.laps.some((l) => l.driver === x));

  const selected = useMemo(() => {
    const raw = (params.get('d') ?? '').split(',').filter((x) => available.includes(x));
    return raw.length ? raw : available.slice(0, 2);
  }, [params, available]);
  const [theme, setTheme] = useState(chartTheme().panel);
  useEffect(() => {
    const obs = new MutationObserver(() => setTheme(chartTheme().panel));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  const styles = useMemo(
    () => driverStyles(d.drivers.filter((x) => selected.includes(x.driver) || true), dims, theme),
    [d.drivers, dims, theme, selected],
  );

  const keys = useMemo(() => {
    const raw = (params.get('l') ?? '').split(',').filter(Boolean).filter((k) => selected.includes(k.split(':')[0]));
    return raw.length ? raw : bestLaps(d.laps, selected, withTel);
  }, [params, selected, d.laps, withTel]);

  const toggleLap = (key: string) => {
    const next = keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key].slice(-6);
    const driver = key.split(':')[0];
    set({ l: next.join(','), d: selected.includes(driver) ? params.get('d') : [...selected, driver].join(',') });
  };
  const toggleDriver = (drv: string) => {
    const next = selected.includes(drv) ? selected.filter((x) => x !== drv) : [...selected, drv].slice(-8);
    set({ d: next.join(','), l: null });
  };

  const tel = useAsync<LapTel[]>(async () => {
    const wanted = keys.filter((k) => withTel.has(k));
    if (!session.p || !wanted.length) return [];
    // The best lap of every driver comes along as a yardstick, so a badly cut lap can be spotted and fixed.
    const yardstick = bestLaps(d.laps, [...new Set(d.laps.map((l) => l.driver))], withTel);
    const loaded = await loadTelemetry(session.p, [...new Set([...wanted, ...yardstick])]);
    return lineUp(loaded.filter((l) => wanted.includes(l.key)), loaded.filter((l) => yardstick.includes(l.key)));
  }, [session.p, keys.join('|'), withTel.size]);
  const [cursor, setCursor] = useState<number | null>(null);
  const totalLaps = useMemo(() => Math.max(0, ...d.laps.map((l) => l.lap)), [d.laps]);
  const lapsOfSelected = useMemo(() => d.laps.filter((l) => selected.includes(l.driver)), [d.laps, selected]);
  const telLaps = useMemo(() => {
    // Keep the order the user picked laps in: the first one is the delta reference.
    const m = new Map((tel.data ?? []).map((t) => [t.key, t]));
    return keys.map((k) => m.get(k)).filter((x): x is LapTel => !!x);
  }, [tel.data, keys]);
  const refKey = telLaps[0]?.key ?? null;
  const corners = useMemo(() => (track?.corners ?? []).map((c) => ({ n: c.n, d_m: c.d_m })), [track]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-panel px-4 py-3">
        <span className="mr-1 text-xs text-muted">Drivers</span>
        {available.map((drv) => {
          const row = d.drivers.find((x) => x.driver === drv);
          const on = selected.includes(drv);
          const color = styles[drv]?.color ?? '#888';
          return (
            <button key={drv} type="button" onClick={() => toggleDriver(drv)} aria-pressed={on}
              title={row?.full_name ?? drv}
              className={`flex items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2.5 text-xs transition-colors ${on ? 'border-transparent text-fg' : 'border-line text-muted hover:text-fg'}`}
              style={on ? { background: `${color}33`, boxShadow: `inset 0 0 0 1.5px ${color}` } : undefined}>
              {driverIdByCode(dims, drv, row?.full_name) ? (
                <DriverAvatar driverId={driverIdByCode(dims, drv, row?.full_name) as string} size={22} color={color} />
              ) : <ColorDot color={color} className="ml-1.5" />}
              <span className="font-medium">{drv}</span>
            </button>
          );
        })}
      </div>

      {!session.tel && (
        <Empty>
          Telemetry for this session has not been processed yet (lap times and strategy are available). Qualifying and race sessions are processed first.
        </Empty>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ChartCard id="lap_times"
          controls={
            <>
              <Check checked={hideSlow} onChange={(v) => set({ slow: v ? null : '0' })}>Hide slow laps</Check>
              {isRace && <Check checked={fuel} onChange={(v) => set({ fc: v ? '1' : null })}>Fuel-corrected</Check>}
            </>
          }
          footer={`${keys.length ? 'Selected: ' + keys.map((k) => `${k.replace(':', ' L')} ${lapTime(d.laps.find((l) => `${l.driver}:${l.lap}` === k)?.lap_ms)}`).join(' · ') : 'Click a dot to select a lap.'}`}>
          <LapTimesChart laps={lapsOfSelected} styles={styles} selected={keys} withTelemetry={withTel} onToggle={toggleLap} hideSlow={hideSlow} fuelCorrect={fuel} totalLaps={totalLaps} isRace={isRace} />
        </ChartCard>
        {telLaps.length > 0 ? (
          <TrackMap laps={telLaps} styles={styles} track={track} cursorD={cursor} />
        ) : (
          <Empty>{tel.loading ? 'Loading telemetry…' : 'Select a lap with telemetry (full dots) to draw the track map.'}</Empty>
        )}
      </div>

      {tel.error ? <ErrorBox error={tel.error} /> : null}
      {telLaps.length > 0 && (
        <>
          <TelemetryStack laps={telLaps} styles={styles} corners={corners} onCursor={setCursor} expert={expert} />
          <DeltaChart laps={telLaps} styles={styles} refKey={refKey} />
          {expert && <CornerTable laps={telLaps} styles={styles} corners={corners} refKey={refKey} />}
        </>
      )}

      {expert && d.stints.length > 0 && <StintsChart stints={d.stints} order={order} />}
      {expert && isRace && d.laps.some((l) => l.position != null) && <PositionsChart laps={d.laps} styles={styles} selected={selected} />}
      {expert && isRace && d.pit.length > 0 && <PitChart pit={d.pit} styles={styles} teamOf={(drv) => d.drivers.find((x) => x.driver === drv)?.team_id ?? null} />}
      {expert && (session.t === 'Q' || session.t === 'SQ') && d.results.length > 0 && <QualiGapChart results={d.results} styles={styles} />}
    </div>
  );
}
