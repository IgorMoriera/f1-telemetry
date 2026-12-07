// Small visual atoms: country flag, team logo (with a coloured fallback badge), driver portrait.
import { useState } from 'react';
import { teamColor, useDims } from '../data/dims';
import { textOn } from '../lib/colors';

const BASE = import.meta.env.BASE_URL;

/** Country flag from flag-icons (MIT). `iso2` is lower-case ISO 3166-1 alpha-2. */
export function Flag({ iso2, className = '' }: { iso2: string | null | undefined; className?: string }) {
  if (!iso2) return <span className={`inline-block w-5 ${className}`} />;
  return <span className={`fi fi-${iso2.toLowerCase()} ${className}`} title={iso2.toUpperCase()} style={{ borderRadius: 2 }} />;
}

/** Team logo. Logo files are optional: when one is missing the badge shows a coloured square with the initials. */
export function TeamLogo({ teamId, size = 22, className = '' }: { teamId: string | null | undefined; size?: number; className?: string }) {
  const dims = useDims();
  const [failed, setFailed] = useState(false);
  if (!teamId) return null;
  const lineage = dims.teams[teamId]?.l ?? teamId;
  const color = teamColor(dims, teamId);
  const name = dims.teams[teamId]?.n ?? teamId;
  if (!failed) {
    return (
      <img
        src={`${BASE}logos/teams/${lineage}.svg`}
        alt={name}
        title={name}
        width={size}
        height={size}
        loading="lazy"
        className={`inline-block object-contain ${className}`}
        style={{ width: size, height: size }}
        onError={() => setFailed(true)}
      />
    );
  }
  const initials = name.split(/[\s-]+/).map((w) => w[0]).join('').slice(0, 3).toUpperCase();
  return (
    <span
      title={name}
      className={`inline-flex items-center justify-center rounded font-bold ${className}`}
      style={{ width: size, height: size, background: color, color: textOn(color), fontSize: Math.max(8, size * 0.38) }}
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
