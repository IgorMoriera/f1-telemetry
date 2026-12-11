// Small visual atoms: country flag, team logo (with a coloured fallback badge), driver portrait.
import { useState } from 'react';
import { useArchivePhoto } from '../data/archivePhotos';
import { teamColor, teamName, useDims } from '../data/dims';
import { textOn } from '../lib/colors';
import { officialPhoto } from '../lib/drivers';
import { INK, TILES } from './teamTiles';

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
 * A team's symbol on a tile in the team's colour. Every tile is the same shape, which keeps columns aligned.
 * A team with no logo file gets a coloured tile with its initials.
 */
export function TeamLogo({ teamId, size = 22, round = false, className = '' }: { teamId: string | null | undefined; size?: number; round?: boolean; className?: string }) {
  const dims = useDims();
  if (!teamId) return null;
  const name = teamName(dims, teamId);
  // By team id only: a past team must not wear the logo of its successor.
  const logo = LOGOS[teamId];
  // `round` is a circle of `size` pixels, for the rounded ends of a chip; the wide logos are scaled to sit inside it.
  const height = round ? size : size < 40 ? Math.round(size * 1.35) : size;
  const width = round ? size : Math.round(height * 1.8);
  const shape = { width, height, borderRadius: round ? 9999 : Math.max(4, Math.round(height / 7)) };
  // The faint inner edge keeps the black tiles visible on the dark theme.
  const tileClass = `inline-flex shrink-0 items-center justify-center shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)] ${className}`;
  const color = teamColor(dims, teamId);
  if (logo) {
    const tile = TILES[teamId] ?? { bg: color };
    return (
      <span title={name} className={tileClass} style={{ ...shape, background: tile.bg }}>
        <img
          src={logo}
          alt={name}
          loading="lazy"
          className="object-contain"
          style={{ width: Math.round(width * (round ? 0.68 : 0.82)), height: Math.round(height * (round ? 0.58 : 0.74)), filter: tile.ink && INK[tile.ink] }}
        />
      </span>
    );
  }
  const initials = name.split(/[\s-]+/).map((w) => w[0]).join('').slice(0, 3).toUpperCase();
  return (
    <span title={name} className={`${tileClass} font-bold`} style={{ ...shape, background: color, color: textOn(color), fontSize: Math.max(8, height * 0.38) }}>
      {initials}
    </span>
  );
}

/** A team shown by its symbol alone; the name is written only for a team there is no symbol for. */
export function TeamMark({ teamId, size, round, className }: { teamId: string | null | undefined; size?: number; round?: boolean; className?: string }) {
  const dims = useDims();
  if (!teamId) return <>–</>;
  if (LOGOS[teamId]) return <TeamLogo teamId={teamId} size={size} round={round} className={className} />;
  return (
    <span className="inline-flex items-center gap-1.5">
      <TeamLogo teamId={teamId} size={size} round={round} className={className} />
      {teamName(dims, teamId)}
    </span>
  );
}

/**
 * Driver portrait (hot-linked from the URL OpenF1 publishes). Drivers from before that feed get an archive photo from
 * Wikimedia Commons instead, in black and white so it reads as "from the past"; a code badge is the last resort.
 */
export function DriverAvatar({ driverId, size = 32, color }: { driverId: string; size?: number; color?: string }) {
  const dims = useDims();
  const [failed, setFailed] = useState(false);
  const [archiveFailed, setArchiveFailed] = useState(false);
  const d = dims.drivers[driverId];
  const portrait = officialPhoto(d);
  const archive = useArchivePhoto(driverId, (!portrait || failed) && !archiveFailed);
  const bg = color ?? '#3a4156';
  if (portrait && !failed) {
    return (
      <img
        src={portrait}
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
  if (archive) {
    return (
      <img
        src={archive.src}
        alt={d?.n ?? driverId}
        title={`${d?.n ?? driverId} · archive photo by ${archive.author || 'unknown'}, ${archive.licence}, Wikimedia Commons`}
        loading="lazy"
        referrerPolicy="no-referrer"
        width={size}
        height={size}
        className="rounded-full object-cover grayscale"
        style={{ width: size, height: size, objectPosition: '50% 18%', background: '#3a4156', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.18)' }}
        onError={() => setArchiveFailed(true)}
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
