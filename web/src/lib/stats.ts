// Small statistics helpers used by the history, team and head-to-head pages. Pure functions, unit-tested.

export const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

export function median(xs: number[]): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Population standard deviation. */
export function std(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
}

/** z-scores across a set; a constant set gives zeros (no information) instead of NaN. */
export function zscores(xs: number[]): number[] {
  const m = mean(xs);
  const s = std(xs);
  return xs.map((x) => (s > 0 ? (x - m) / s : 0));
}

/**
 * Wilson score interval for a proportion k/n (default 95%). Behaves well for small n and for p near 0 or 1,
 * unlike the normal approximation.
 */
export function wilson(k: number, n: number, z = 1.96): { p: number; lo: number; hi: number } {
  if (n <= 0) return { p: NaN, lo: NaN, hi: NaN };
  const p = k / n;
  const z2 = z * z;
  const denom = 1 + z2 / n;
  const centre = (p + z2 / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom;
  return { p, lo: Math.max(0, centre - half), hi: Math.min(1, centre + half) };
}

export interface EloRace {
  year: number;
  round: number;
  /** Driver ids from first to last. Entries sharing a `tier` are tied (e.g. all retirements). */
  order: { id: string; tier: number }[];
}

export interface EloPoint { year: number; round: number; rating: number }

/**
 * Pairwise Elo for drivers. In every race each pair of drivers is one match, won by the better classified one.
 * K is divided by (n - 1) so a race moves a rating by at most about K whatever the field size.
 * Ratings are relative to the field of drivers, so they mix car and driver effects (documented on the page).
 */
export function eloRatings(races: EloRace[], opts: { k?: number; start?: number } = {}): Map<string, EloPoint[]> {
  const K = opts.k ?? 32;
  const start = opts.start ?? 1500;
  const rating = new Map<string, number>();
  const history = new Map<string, EloPoint[]>();
  const sorted = [...races].sort((a, b) => a.year - b.year || a.round - b.round);
  for (const race of sorted) {
    const n = race.order.length;
    if (n < 2) continue;
    const delta = new Map<string, number>();
    for (const e of race.order) if (!rating.has(e.id)) rating.set(e.id, start);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = race.order[i];
        const b = race.order[j];
        const s = a.tier === b.tier ? 0.5 : a.tier < b.tier ? 1 : 0;
        const ra = rating.get(a.id) as number;
        const rb = rating.get(b.id) as number;
        const ea = 1 / (1 + 10 ** ((rb - ra) / 400));
        const step = (K / (n - 1)) * (s - ea);
        delta.set(a.id, (delta.get(a.id) ?? 0) + step);
        delta.set(b.id, (delta.get(b.id) ?? 0) - step);
      }
    }
    for (const [id, d] of delta) {
      const next = (rating.get(id) as number) + d;
      rating.set(id, next);
      const h = history.get(id) ?? [];
      h.push({ year: race.year, round: race.round, rating: next });
      history.set(id, h);
    }
  }
  return history;
}

/** Last rating of each season for one driver (used by the Elo chart). */
export function seasonEnd(points: EloPoint[]): Map<number, number> {
  const out = new Map<number, number>();
  for (const p of points) out.set(p.year, p.rating);
  return out;
}
