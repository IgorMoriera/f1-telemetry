// Small visual atoms: country flag, team logo (with a coloured fallback badge), driver portrait.
import { useState } from 'react';
import { teamColor, useDims } from '../data/dims';
import { textOn } from '../lib/colors';

// Logo files found at build time, keyed by team id: adding a file is all it takes (see docs/logos.md).
const LOGOS: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../assets/logos/teams/*.{svg,png,webp}', { eager: true, query: '?url', import: 'default' }),
  ).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.')), url]),
);

/** Country flag from flag-icons (MIT). `iso2` is lower-case ISO 3166-1 alpha-2. */
export function Flag({ iso2, className = '' }: { iso2: string | null | undefined; className?: string }) {
  if (!iso2) return <span className={`inline-block w-5 ${className}`} />;
  return <span className={`fi fi-${iso2.toLowerCase()} ${className}`} title={iso2.toUpperCase()} style={{ borderRadius: 2 }} />;
}

/**
 * Team logo in a tile about `size` tall. Most team marks are wide and detailed, so the tile is twice as wide as it is
 * tall (and a little taller than text-sized `size`); it is the same for every team, which keeps names aligned.
 * A team with no logo file gets a coloured tile with its initials.
 */
export function TeamLogo({ teamId, size = 22, className = '' }: { teamId: string | null | undefined; size?: number; className?: string }) {
  const dims = useDims();
  if (!teamId) return null;
  const name = dims.teams[teamId]?.n ?? teamId;
  // By team id only: a past team must not wear the logo of its successor.
  const logo = LOGOS[teamId];
  const height = size < 40 ? Math.round(size * 1.2) : size;
  const width = height * 2;
  if (logo) {
    // A white tile keeps dark artwork visible on the dark theme.
    return (
      <img
        src={logo}
        alt={name}
        title={name}
        width={width}
        height={height}
        loading="lazy"
        className={`inline-block shrink-0 rounded bg-white object-contain ${className}`}
        style={{ width, height, padding: Math.max(1, Math.round(height * 0.08)) }}
      />
    );
  }
  const color = teamColor(dims, teamId);
  const initials = name.split(/[\s-]+/).map((w) => w[0]).join('').slice(0, 3).toUpperCase();
  return (
    <span
      title={name}
      className={`inline-flex shrink-0 items-center justify-center rounded font-bold ${className}`}
      style={{ width, height, background: color, color: textOn(color), fontSize: Math.max(8, height * 0.38) }}
    >
      {initials}
    </span>
  );
}

/** Driver portrait (hot-linked from the URL OpenF1 publishes) with a code badge as fallback. */
export function DriverAvatar({ driverId, size = 32, color }: { driverId: string; size?: number; color?: string }) {
  const dims = useDims();
  const [failed, setFailed] = useState(false);
  const d = dims.drivers[driverId];
  const bg = color ?? '#3a4156';
  if (d?.h && !failed) {
    return (
      <img
        src={d.h}
        alt={d.n}
        title={d.n}
        loading="lazy"
        referrerPolicy="no-referrer"
        width={size}
        height={size}
        className="rounded-full object-cover object-top"
        style={{ width: size, height: size, background: bg }}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span
      title={d?.n ?? driverId}
      className="inline-flex items-center justify-center rounded-full font-semibold"
      style={{ width: size, height: size, background: bg, color: textOn(bg), fontSize: size * 0.34 }}
    >
      {d?.c ?? driverId.slice(0, 3).toUpperCase()}
    </span>
  );
}

export function ColorDot({ color, className = '' }: { color: string; className?: string }) {
  return <span className={`inline-block h-2.5 w-2.5 rounded-full ${className}`} style={{ background: color }} />;
}
