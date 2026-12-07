import { useMemo } from 'react';
import { ChartCard } from '../components/ChartCard';
import type { Track } from '../data/api';
import type { DriverStyle } from '../lib/styles';
import { indexAt, miniSectors, type LapTel } from '../lib/telemetry';

interface Props {
  laps: LapTel[];
  styles: Record<string, DriverStyle>;
  track: Track | null;
  cursorD: number | null;
}

/** Track outline coloured by the fastest lap in each of 25 mini-sectors, with a cursor linked to the charts. */
export function TrackMap({ laps, styles, track, cursorD }: Props) {
  const geo = useMemo(() => {
    const ref = laps[0];
    if (!ref) return null;
    // Flip Y: OpenF1 uses a cartesian frame (Y up), SVG has Y pointing down.
    const xs = ref.x;
    const ys = ref.y.map((v) => -v);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const pad = Math.max(maxX - minX, maxY - minY) * 0.06;
    return { xs, ys, vb: `${minX - pad} ${minY - pad} ${maxX - minX + 2 * pad} ${maxY - minY + 2 * pad}`, w: maxX - minX, stroke: Math.max(maxX - minX, maxY - minY) * 0.012 };
  }, [laps]);

  const sectors = useMemo(() => miniSectors(laps, 25), [laps]);

  if (!geo || !laps.length) return null;
  const ref = laps[0];
  const wins: Record<string, number> = {};
  for (const s of sectors) if (s.winner) wins[s.winner] = (wins[s.winner] ?? 0) + 1;

  const segmentPath = (from: number, to: number) => {
    const a = indexAt(ref, from), b = indexAt(ref, to);
    let p = '';
    for (let i = a; i <= Math.min(b + 1, ref.d.length - 1); i++) p += `${i === a ? 'M' : 'L'}${geo.xs[i]} ${geo.ys[i]}`;
    return p;
  };
  const cursorIdx = cursorD == null ? null : indexAt(ref, cursorD);

  return (
    <ChartCard id="track_map" footer={track ? `Layout: ${track.source_session} · corner numbers from MultiViewer` : 'Corner numbers are not available for this circuit yet.'}>
      <svg viewBox={geo.vb} className="mx-auto block h-[330px] w-full" role="img" aria-label="Track map coloured by mini-sector winner">
        <path d={segmentPath(0, ref.d[ref.d.length - 1])} fill="none" stroke="var(--border)" strokeWidth={geo.stroke * 2.2} strokeLinecap="round" strokeLinejoin="round" />
        {sectors.map((s) => {
          const winner = laps.find((l) => l.key === s.winner);
          const color = winner ? styles[winner.driver]?.color ?? '#999' : '#999';
          return <path key={s.index} d={segmentPath(s.from, s.to)} fill="none" stroke={color} strokeWidth={geo.stroke * 1.5} strokeLinecap="butt" />;
        })}
        {track?.corners.map((c) => {
          const i = indexAt(ref, c.d_m);
          return (
            <text key={c.n} x={geo.xs[i]} y={geo.ys[i]} fill="var(--fg)" fontSize={geo.stroke * 3.2} textAnchor="middle" dominantBaseline="central" style={{ paintOrder: 'stroke' }} stroke="var(--panel)" strokeWidth={geo.stroke * 0.8}>
              {c.n}
            </text>
          );
        })}
        <circle cx={geo.xs[0]} cy={geo.ys[0]} r={geo.stroke * 1.6} fill="none" stroke="var(--fg)" strokeWidth={geo.stroke * 0.5} />
        {cursorIdx != null &&
          laps.map((l) => {
            const i = indexAt(l, cursorD as number);
            return <circle key={l.key} cx={l.x[i]} cy={-l.y[i]} r={geo.stroke * 1.8} fill={styles[l.driver]?.color ?? '#fff'} stroke="var(--fg)" strokeWidth={geo.stroke * 0.5} />;
          })}
      </svg>
      <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted">
        {laps.map((l) => (
          <span key={l.key} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: styles[l.driver]?.color }} />
            {l.driver} L{l.lap}: <b className="num text-fg">{wins[l.key] ?? 0}</b> of 25 mini-sectors
          </span>
        ))}
      </div>
    </ChartCard>
  );
}
