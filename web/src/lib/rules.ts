// Pure implementations of the 2026 FIA F1 rules that the Learn animations explain.
// Every function cites the article it implements (Section A = General Provisions Issue 03,
// Section B = Sporting Regulations Issue 09), so a reader can check the maths against the PDF.
// Nothing here touches the DOM or the network: it is all unit-tested in rules.test.ts.

// ---------------------------------------------------------------------------------------------
// Race distance — Section B, Articles B2.5.2 and B2.3.2
// ---------------------------------------------------------------------------------------------

/** Minimum distance a Race must exceed, in km (B2.5.2). */
export const RACE_MIN_KM = 305;
/** Monaco is the exception to B2.5.2: its Race must exceed only 260 km (B2.5.2 b). */
export const MONACO_MIN_KM = 260;
/** A Sprint must exceed 100 km (B2.3.2). */
export const SPRINT_MIN_KM = 100;
/** Race time limit before the end-of-session signal is given, in hours (B2.5.3 a). */
export const RACE_TIME_LIMIT_H = 2;
/** The time limit including suspensions can never exceed this many hours (B2.5.3 b). */
export const RACE_TIME_LIMIT_MAX_H = 3;

export type SessionKind = 'race' | 'monaco-race' | 'sprint';

export interface Distance {
  /** Scheduled number of laps. */
  laps: number;
  /** Total distance of those laps in km. */
  km: number;
  /** The minimum distance the session had to exceed, in km. */
  minKm: number;
}

export function minimumKm(kind: SessionKind): number {
  return kind === 'monaco-race' ? MONACO_MIN_KM : kind === 'sprint' ? SPRINT_MIN_KM : RACE_MIN_KM;
}

/**
 * "The least number of complete laps which exceed" the minimum distance. The word "exceed" is
 * strict: a distance that lands exactly on the minimum needs one more lap. Lengths are compared in
 * whole metres so floating point error cannot flip that comparison.
 */
export function scheduledDistance(lapKm: number, kind: SessionKind): Distance {
  if (!(lapKm > 0)) throw new RangeError('lap length must be positive');
  const minKm = minimumKm(kind);
  const lapM = Math.round(lapKm * 1000);
  const laps = Math.floor((minKm * 1000) / lapM) + 1;
  return { laps, km: (laps * lapM) / 1000, minKm };
}

/**
 * If the formation lap(s) start behind the Safety Car, the number of laps is reduced by the number
 * of laps the Safety Car carried out minus one (B2.5.2 a, B2.3.2 a).
 */
export function lapsAfterSafetyCarStart(scheduledLaps: number, safetyCarLaps: number): number {
  if (safetyCarLaps < 1) return scheduledLaps;
  return scheduledLaps - (safetyCarLaps - 1);
}

/** Race time-limit window in hours: 2 h, extended by suspensions up to a total of 3 h (B2.5.3). */
export function raceTimeLimitHours(suspensionHours: number): number {
  return Math.min(RACE_TIME_LIMIT_H + Math.max(0, suspensionHours), RACE_TIME_LIMIT_MAX_H);
}

/** A car is classified only if it covered at least 90 % of the winner's laps, rounded down (B2.5.5 b). */
export function isClassified(carLaps: number, winnerLaps: number): boolean {
  return carLaps >= Math.floor(winnerLaps * 0.9);
}

// ---------------------------------------------------------------------------------------------
// Championship points — Section A, Article A2.2
// ---------------------------------------------------------------------------------------------

/** Points per finishing position (index 0 = 1st) for each column of the A2.2.1 table. */
export const RACE_POINTS_COLUMNS: Record<1 | 2 | 3 | 4, number[]> = {
  1: [6, 4, 3, 2, 1], // leader completed 2 laps but < 25 % of the scheduled distance
  2: [13, 10, 8, 6, 5, 4, 3, 2, 1], // >= 25 % and < 50 %
  3: [19, 14, 12, 10, 8, 6, 4, 3, 2, 1], // >= 50 % and < 75 %
  4: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], // >= 75 %
};
export const COLUMN_LABEL: Record<1 | 2 | 3 | 4, string> = {
  1: '2 laps to under 25 %',
  2: '25 % to under 50 %',
  3: '50 % to under 75 %',
  4: '75 % or more',
};
/** Sprint points, available only when the leader completed at least 50 % (A2.2.2). */
export const SPRINT_POINTS: number[] = [8, 7, 6, 5, 4, 3, 2, 1];

export type PointsColumn = 1 | 2 | 3 | 4;

/**
 * Which column of the Race table applies, or null when no points are awarded.
 * `leaderLaps` is the number of laps the leader completed between the start signal and the
 * end-of-session signal. Points need at least two complete, consecutive laps without a Safety Car
 * or Virtual Safety Car procedure, so `twoCleanLaps` must be true (A2.2.1).
 */
export function racePointsColumn(leaderLaps: number, scheduledLaps: number, twoCleanLaps = true): PointsColumn | null {
  if (!twoCleanLaps || leaderLaps < 2 || scheduledLaps <= 0) return null;
  const share = leaderLaps / scheduledLaps;
  if (share >= 0.75) return 4;
  if (share >= 0.5) return 3;
  if (share >= 0.25) return 2;
  return 1;
}

/** Sprint: no points below 50 % of the distance, otherwise the single sprint table (A2.2.2). */
export function sprintScores(leaderLaps: number, scheduledLaps: number, twoCleanLaps = true): boolean {
  if (!twoCleanLaps || leaderLaps < 2 || scheduledLaps <= 0) return false;
  return leaderLaps / scheduledLaps >= 0.5;
}

export function racePoints(position: number, column: PointsColumn | null): number {
  if (column === null || position < 1) return 0;
  return RACE_POINTS_COLUMNS[column][position - 1] ?? 0;
}

export function sprintPoints(position: number): number {
  return position >= 1 ? (SPRINT_POINTS[position - 1] ?? 0) : 0;
}

/** Dead heat (A2.2.3): the points of the tied positions are added together and shared equally. */
export function deadHeatPoints(positions: number[], pointsOf: (position: number) => number): number {
  if (positions.length === 0) return 0;
  return positions.reduce((sum, p) => sum + pointsOf(p), 0) / positions.length;
}

export interface Standing {
  id: string;
  points: number;
  /** Finishing positions in races, one entry per race (A2.1.4 c: "a race"). */
  raceResults: number[];
  /** Qualifying positions, used only when every race result is identical (A2.1.4 c iv). */
  qualifyingResults?: number[];
}

export interface TieBreak {
  /** Negative when `a` ranks higher, positive when `b` does, 0 when nothing separates them. */
  order: number;
  /** Plain-language reason, e.g. "more 2nd places in a race (3 vs 2)". */
  reason: string;
}

const ORDINAL = ['1st', '2nd', '3rd'];
export const ordinal = (n: number): string => ORDINAL[n - 1] ?? `${n}th`;

function countAt(results: number[], position: number): number {
  return results.filter((r) => r === position).length;
}

/**
 * Championship order (A2.1.4 c). Equal points are separated by the number of 1st places in a race,
 * then 2nd places, then 3rd, and so on; if that fails, the same test is applied to qualifying results.
 */
export function tieBreak(a: Standing, b: Standing): TieBreak {
  if (a.points !== b.points) return { order: b.points - a.points, reason: 'more points' };
  const maxPos = Math.max(24, ...a.raceResults, ...b.raceResults, ...(a.qualifyingResults ?? []), ...(b.qualifyingResults ?? []));
  for (let p = 1; p <= maxPos; p += 1) {
    const ca = countAt(a.raceResults, p);
    const cb = countAt(b.raceResults, p);
    if (ca !== cb) return { order: cb - ca, reason: `more ${ordinal(p)} places in a race (${Math.max(ca, cb)} vs ${Math.min(ca, cb)})` };
  }
  for (let p = 1; p <= maxPos; p += 1) {
    const ca = countAt(a.qualifyingResults ?? [], p);
    const cb = countAt(b.qualifyingResults ?? [], p);
    if (ca !== cb) return { order: cb - ca, reason: `more ${ordinal(p)} places in qualifying (${Math.max(ca, cb)} vs ${Math.min(ca, cb)})` };
  }
  return { order: 0, reason: 'nothing separates them' };
}

export function rankStandings(entries: Standing[]): Standing[] {
  return [...entries].sort((a, b) => tieBreak(a, b).order);
}

// ---------------------------------------------------------------------------------------------
// Qualifying elimination and the starting grid — Section B, Articles B2.4.2 and B2.5.4
// ---------------------------------------------------------------------------------------------

/** Cars that go through to Q3 whatever the size of the field (B2.4.2 c). */
export const Q3_CARS = 10;

/**
 * Cars eliminated after Q1 and after Q2. The procedures are written for 22 cars (6 + 6 out);
 * with 20 cars 5 are eliminated each time and with 24 cars 7 "and so on" (B2.4.2 final paragraph),
 * which is (cars - 10) / 2. Odd fields and fields below 20 are not described, so we return null.
 */
export function eliminationCounts(cars: number): { q1Out: number; q2Out: number; q2Cars: number } | null {
  if (cars < 20 || cars % 2 !== 0) return null;
  const out = (cars - Q3_CARS) / 2;
  return { q1Out: out, q2Out: out, q2Cars: cars - out };
}

export interface GridEntry {
  id: string;
  /** Qualifying classification, 1 = pole. */
  qualifying: number;
  /** Cumulative unserved grid-place penalties for this Race (B2.5.4 b). */
  penalty: number;
}

/** More than this many cumulative unserved penalties send a driver behind every classified car. */
export const GRID_PENALTY_CAP = 15;

/**
 * Starting grid for the classified drivers (B2.5.4 b). Returns driver ids from pole to last place.
 *  i.   penalised drivers get a temporary slot = qualifying position + penalty; if several share one,
 *       the slowest keeps it and the others take the slots just ahead;
 *  ii.  unpenalised drivers take the free slots in qualifying order;
 *  iii. penalised drivers whose temporary slot lay beyond the grid move up to fill what is left;
 *  iv.  drivers over the cap start behind everyone else, in qualifying order.
 */
export function buildGrid(entries: GridEntry[]): string[] {
  const byQuali = [...entries].sort((a, b) => a.qualifying - b.qualifying);
  const capped = byQuali.filter((e) => e.penalty > GRID_PENALTY_CAP);
  const rest = byQuali.filter((e) => e.penalty <= GRID_PENALTY_CAP);
  const size = rest.length;
  const slots: (string | null)[] = Array.from({ length: size }, () => null);

  const penalised = rest.filter((e) => e.penalty > 0);
  const free = rest.filter((e) => e.penalty <= 0);
  const taken = new Set<number>();
  const overflow: { id: string; temp: number; qualifying: number }[] = [];

  // Step i: temporary slots, slowest first so the slowest of a tie keeps its slot.
  const ordered = penalised
    .map((e) => ({ id: e.id, temp: e.qualifying + e.penalty, qualifying: e.qualifying }))
    .sort((a, b) => b.temp - a.temp || b.qualifying - a.qualifying);
  for (const p of ordered) {
    let pos = p.temp;
    while (taken.has(pos)) pos -= 1;
    if (pos > size || pos < 1) {
      overflow.push(p);
      continue;
    }
    taken.add(pos);
    slots[pos - 1] = p.id;
  }

  // Step ii: unpenalised drivers fill the free slots in qualifying order.
  let cursor = 0;
  for (const e of free) {
    while (slots[cursor] !== null) cursor += 1;
    slots[cursor] = e.id;
  }

  // Step iii: remaining penalised drivers move up into whatever is still empty.
  overflow.sort((a, b) => a.temp - b.temp || a.qualifying - b.qualifying);
  for (const o of overflow) {
    const idx = slots.indexOf(null);
    if (idx >= 0) slots[idx] = o.id;
  }

  return [...(slots.filter((s): s is string => s !== null)), ...capped.map((e) => e.id)];
}

// ---------------------------------------------------------------------------------------------
// Super Licence penalty points — Section A, Article A3.3.1 b
// ---------------------------------------------------------------------------------------------

/** Penalty points that trigger a one-Competition suspension. */
export const SUSPENSION_POINTS = 12;
/** A point stays on the licence for 12 months and is removed on the anniversary. */
export const POINT_LIFETIME_MONTHS = 12;

export interface PenaltyEvent {
  /** ISO date (YYYY-MM-DD) on which the points were imposed. */
  date: string;
  points: number;
}

export interface LicenceStep {
  date: string;
  /** Points on the licence right after this step. */
  total: number;
  kind: 'imposed' | 'expired' | 'suspension';
  /** Points added, removed or cleared in this step. */
  points: number;
}

const dayMs = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);

export function addMonths(iso: string, months: number): string {
  const d = new Date(dayMs(iso));
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

/**
 * Walks the licence day by day through imposed points and anniversaries.
 * When the total reaches 12 the driver is suspended for the next Competition and 12 points are
 * removed. The article does not say which points are removed when the total exceeds 12, so this
 * model removes the oldest first.
 */
export function simulateLicence(events: PenaltyEvent[]): LicenceStep[] {
  const live: { date: string; expires: string; points: number }[] = [];
  const steps: LicenceStep[] = [];
  const sorted = [...events].sort((a, b) => dayMs(a.date) - dayMs(b.date));
  const dates = new Set<string>();
  for (const e of sorted) {
    dates.add(e.date);
    dates.add(addMonths(e.date, POINT_LIFETIME_MONTHS));
  }
  const total = (): number => live.reduce((s, p) => s + p.points, 0);

  for (const date of [...dates].sort()) {
    // Anniversaries first, so a point imposed exactly 12 months earlier no longer counts.
    for (let i = live.length - 1; i >= 0; i -= 1) {
      const point = live[i];
      if (point && point.expires <= date) {
        live.splice(i, 1);
        steps.push({ date, total: total(), kind: 'expired', points: point.points });
      }
    }
    for (const e of sorted.filter((x) => x.date === date)) {
      live.push({ date, expires: addMonths(date, POINT_LIFETIME_MONTHS), points: e.points });
      steps.push({ date, total: total(), kind: 'imposed', points: e.points });
    }
    if (total() >= SUSPENSION_POINTS) {
      let toRemove = SUSPENSION_POINTS;
      live.sort((a, b) => a.date.localeCompare(b.date));
      while (toRemove > 0 && live.length > 0) {
        const first = live[0];
        if (!first) break;
        const take = Math.min(first.points, toRemove);
        first.points -= take;
        toRemove -= take;
        if (first.points === 0) live.shift();
      }
      steps.push({ date, total: total(), kind: 'suspension', points: SUSPENSION_POINTS });
    }
  }
  return steps;
}

/** Points on the licence on a given day, read from `simulateLicence` steps. */
export function totalOn(steps: LicenceStep[], date: string): number {
  let total = 0;
  for (const s of steps) {
    if (s.date <= date) total = s.total;
    else break;
  }
  return total;
}
