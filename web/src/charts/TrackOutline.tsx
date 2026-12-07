// Static circuit outline from tracks/{circuit}.json: racing line, start marker, sector ticks and numbered corners.
import { useMemo } from 'react';
import type { Track } from '../data/api';

interface Props {
  track: Track;
  /** Draw corner numbers and sector ticks (off for gallery thumbnails). */
  detail?: boolean;
  className?: string;
  color?: string;
}

export function TrackOutline({ track, detail = false, className = '', color = 'var(--fg)' }: Props) {
  const g = useMemo(() => {
    // Y is flipped because the source frame has Y pointing up while SVG has Y pointing down.
    const xs = track.x;
    const ys = track.y.map((v) => -v);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const size = Math.max(maxX - minX, maxY - minY);
    const pad = size * 0.08;
    const path = xs.map((x, i) => `${i ? 'L' : 'M'}${x} ${ys[i]}`).join('') + 'Z';
    const at = (d: number) => {
      const i = Math.max(0, Math.min(xs.length - 1, Math.round(d / track.step_m)));
      return { x: xs[i], y: ys[i] };
    };
    return { xs, ys, path, size, at, vb: `${minX - pad} ${minY - pad} ${maxX - minX + 2 * pad} ${maxY - minY + 2 * pad}` };
  }, [track]);

  const stroke = g.size * (detail ? 0.014 : 0.03);
  return (
    <svg viewBox={g.vb} className={className} role="img" aria-label={`Layout of ${track.circuit_id}`}>
      <path d={g.path} fill="none" stroke="var(--border)" strokeWidth={stroke * 2.4} strokeLinejoin="round" strokeLinecap="round" />
      <path d={g.path} fill="none" stroke={color} strokeWidth={stroke} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={g.xs[0]} cy={g.ys[0]} r={stroke * 1.7} fill="var(--accent)" />
      {detail &&
        track.sectors_m.map((d, i) => {
          const p = g.at(d);
          return <circle key={i} cx={p.x} cy={p.y} r={stroke * 1.3} fill="var(--panel)" stroke="var(--muted)" strokeWidth={stroke * 0.5} />;
        })}
      {detail &&
        track.corners.map((c) => {
          const p = g.at(c.d_m);
          return (
            <text
              key={c.n}
              x={p.x}
              y={p.y}
              fill="var(--fg)"
              fontSize={stroke * 3}
              textAnchor="middle"
              dominantBaseline="central"
              stroke="var(--panel)"
              strokeWidth={stroke * 0.8}
              style={{ paintOrder: 'stroke' }}
            >
              {c.n}
            </text>
          );
        })}
    </svg>
  );
}
