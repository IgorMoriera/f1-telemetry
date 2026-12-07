import { describe, expect, it } from 'vitest';
import {
  RACE_POINTS_COLUMNS,
  addMonths,
  buildGrid,
  deadHeatPoints,
  eliminationCounts,
  isClassified,
  lapsAfterSafetyCarStart,
  racePoints,
  racePointsColumn,
  raceTimeLimitHours,
  rankStandings,
  scheduledDistance,
  simulateLicence,
  sprintPoints,
  sprintScores,
  tieBreak,
  totalOn,
  type Standing,
} from './rules';

describe('scheduled distance (B2.5.2, B2.3.2)', () => {
  it('matches the lap counts of real circuits', () => {
    expect(scheduledDistance(5.891, 'race').laps).toBe(52); // Silverstone
    expect(scheduledDistance(5.793, 'race').laps).toBe(53); // Monza
    expect(scheduledDistance(7.004, 'race').laps).toBe(44); // Spa-Francorchamps
  });

  it('uses 260 km at Monaco and gets 78 laps', () => {
    const d = scheduledDistance(3.337, 'monaco-race');
    expect(d.laps).toBe(78);
    expect(d.km).toBeGreaterThan(260);
    expect(d.minKm).toBe(260);
    // With the normal 305 km rule Monaco would need 92 laps.
    expect(scheduledDistance(3.337, 'race').laps).toBe(92);
  });

  it('treats "exceed" strictly: landing exactly on the minimum needs one more lap', () => {
    expect(scheduledDistance(5, 'race').laps).toBe(62); // 61 laps = 305 km exactly
    expect(scheduledDistance(5, 'sprint').laps).toBe(21); // 20 laps = 100 km exactly
  });

  it('computes sprint laps over 100 km', () => {
    expect(scheduledDistance(5.891, 'sprint').laps).toBe(17);
  });

  it('rejects a non-positive lap length', () => {
    expect(() => scheduledDistance(0, 'race')).toThrow(RangeError);
  });

  it('reduces laps when the formation lap starts behind the Safety Car', () => {
    expect(lapsAfterSafetyCarStart(52, 0)).toBe(52);
    expect(lapsAfterSafetyCarStart(52, 1)).toBe(52);
    expect(lapsAfterSafetyCarStart(52, 3)).toBe(50);
  });

  it('extends the two-hour limit by suspension time up to three hours', () => {
    expect(raceTimeLimitHours(0)).toBe(2);
    expect(raceTimeLimitHours(0.5)).toBe(2.5);
    expect(raceTimeLimitHours(2)).toBe(3);
  });

  it('classifies cars with at least 90 % of the winner laps, rounded down', () => {
    expect(isClassified(63, 70)).toBe(true);
    expect(isClassified(62, 70)).toBe(false);
    expect(isClassified(47, 53)).toBe(true); // 0.9 * 53 = 47.7, rounded down to 47
    expect(isClassified(46, 53)).toBe(false);
  });
});

describe('championship points (A2.2)', () => {
  it('selects the table column from the share of the distance the leader completed', () => {
    expect(racePointsColumn(52, 52)).toBe(4);
    expect(racePointsColumn(39, 52)).toBe(4); // exactly 75 %
    expect(racePointsColumn(38, 52)).toBe(3);
    expect(racePointsColumn(26, 52)).toBe(3); // exactly 50 %
    expect(racePointsColumn(25, 52)).toBe(2);
    expect(racePointsColumn(13, 52)).toBe(2); // exactly 25 %
    expect(racePointsColumn(12, 52)).toBe(1);
    expect(racePointsColumn(2, 52)).toBe(1);
  });

  it('awards nothing without two complete laps free of Safety Car or VSC', () => {
    expect(racePointsColumn(1, 52)).toBeNull();
    expect(racePointsColumn(30, 52, false)).toBeNull();
    expect(racePoints(1, null)).toBe(0);
  });

  it('reads points from the full-distance column', () => {
    expect(racePoints(1, 4)).toBe(25);
    expect(racePoints(2, 4)).toBe(18);
    expect(racePoints(10, 4)).toBe(1);
    expect(racePoints(11, 4)).toBe(0);
    expect(RACE_POINTS_COLUMNS[4].reduce((a, b) => a + b, 0)).toBe(101);
    expect(racePoints(1, 1)).toBe(6);
    expect(racePoints(6, 1)).toBe(0);
    expect(racePoints(5, 2)).toBe(5);
  });

  it('keeps every column ordered from most to fewest points', () => {
    for (const col of Object.values(RACE_POINTS_COLUMNS)) {
      for (let i = 1; i < col.length; i += 1) expect(col[i]!).toBeLessThanOrEqual(col[i - 1]!);
    }
  });

  it('scores a Sprint only from 50 % of the distance', () => {
    expect(sprintScores(8, 17)).toBe(false);
    expect(sprintScores(9, 17)).toBe(true);
    expect(sprintScores(17, 17, false)).toBe(false);
    expect(sprintPoints(1)).toBe(8);
    expect(sprintPoints(8)).toBe(1);
    expect(sprintPoints(9)).toBe(0);
  });

  it('shares points equally in a dead heat', () => {
    const pts = (p: number) => racePoints(p, 4);
    expect(deadHeatPoints([2, 3], pts)).toBe(16.5);
    expect(deadHeatPoints([], pts)).toBe(0);
  });
});

describe('championship tie-break (A2.1.4 c)', () => {
  const base = { points: 100 };
  const a: Standing = { id: 'A', ...base, raceResults: [1, 1, 3, 4], qualifyingResults: [1, 2] };
  const b: Standing = { id: 'B', ...base, raceResults: [1, 2, 2, 2], qualifyingResults: [1, 1] };

  it('puts more points first', () => {
    expect(tieBreak({ ...a, points: 101 }, b).order).toBeLessThan(0);
    expect(tieBreak({ ...a, points: 99 }, b).order).toBeGreaterThan(0);
  });

  it('breaks equal points by the number of 1st places', () => {
    const r = tieBreak(a, b);
    expect(r.order).toBeLessThan(0);
    expect(r.reason).toContain('1st');
  });

  it('moves down to 2nd places when wins are equal', () => {
    const c: Standing = { id: 'C', ...base, raceResults: [1, 2, 3, 4] };
    const d: Standing = { id: 'D', ...base, raceResults: [1, 2, 2, 4] };
    const r = tieBreak(c, d);
    expect(r.order).toBeGreaterThan(0); // D has two 2nd places
    expect(r.reason).toContain('2nd');
  });

  it('falls back to qualifying results when every race result is the same', () => {
    const e: Standing = { id: 'E', ...base, raceResults: [1, 2], qualifyingResults: [1, 1] };
    const f: Standing = { id: 'F', ...base, raceResults: [1, 2], qualifyingResults: [1, 2] };
    const r = tieBreak(e, f);
    expect(r.order).toBeLessThan(0);
    expect(r.reason).toContain('qualifying');
  });

  it('reports a true tie and ranks consistently', () => {
    const g: Standing = { id: 'G', ...base, raceResults: [1], qualifyingResults: [1] };
    expect(tieBreak(g, { ...g, id: 'H' }).order).toBe(0);
    expect(rankStandings([b, a]).map((s) => s.id)).toEqual(['A', 'B']);
  });
});

describe('qualifying elimination (B2.4.2)', () => {
  it('eliminates 6 + 6 cars with 22 on the grid and leaves 10 for Q3', () => {
    expect(eliminationCounts(22)).toEqual({ q1Out: 6, q2Out: 6, q2Cars: 16 });
  });
  it('scales with the size of the field as the regulation describes', () => {
    expect(eliminationCounts(20)).toEqual({ q1Out: 5, q2Out: 5, q2Cars: 15 });
    expect(eliminationCounts(24)).toEqual({ q1Out: 7, q2Out: 7, q2Cars: 17 });
  });
  it('declines fields the regulation does not describe', () => {
    expect(eliminationCounts(21)).toBeNull();
    expect(eliminationCounts(18)).toBeNull();
  });
});

describe('grid with penalties (B2.5.4 b)', () => {
  const six = (penalties: Record<string, number> = {}) =>
    ['A', 'B', 'C', 'D', 'E', 'F'].map((id, i) => ({ id, qualifying: i + 1, penalty: penalties[id] ?? 0 }));

  it('keeps qualifying order with no penalties', () => {
    expect(buildGrid(six())).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
  });

  it('applies a drop of places and closes the gap behind it', () => {
    expect(buildGrid(six({ A: 3 }))).toEqual(['B', 'C', 'D', 'A', 'E', 'F']);
  });

  it('moves a driver whose slot is beyond the grid to the back', () => {
    expect(buildGrid(six({ B: 10 }))).toEqual(['A', 'C', 'D', 'E', 'F', 'B']);
  });

  it('lets the slowest of two drivers sharing a temporary slot keep it', () => {
    // A: 1 + 2 = 3, B: 2 + 1 = 3. B qualified behind A, so B keeps slot 3 and A takes slot 2.
    expect(buildGrid(six({ A: 2, B: 1 }))).toEqual(['C', 'A', 'B', 'D', 'E', 'F']);
  });

  it('sends a driver with more than 15 penalty places behind every other classified driver', () => {
    expect(buildGrid(six({ A: 16 }))).toEqual(['B', 'C', 'D', 'E', 'F', 'A']);
    expect(buildGrid(six({ A: 15 }))).toEqual(['B', 'C', 'D', 'E', 'F', 'A']); // 1 + 15 = 16 > 6 slots
  });

  it('always returns each driver exactly once', () => {
    const grid = buildGrid(six({ A: 4, C: 2, D: 20, E: 1 }));
    expect([...grid].sort()).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
    expect(grid.at(-1)).toBe('D');
  });
});

describe('Super Licence penalty points (A3.3.1 b)', () => {
  it('computes anniversaries with calendar months', () => {
    expect(addMonths('2026-01-31', 12)).toBe('2027-01-31');
    expect(addMonths('2026-03-05', 12)).toBe('2027-03-05');
  });

  it('suspends the driver when the active points reach 12 and clears 12 points', () => {
    const steps = simulateLicence([
      { date: '2026-01-01', points: 4 },
      { date: '2026-03-01', points: 4 },
      { date: '2026-06-01', points: 4 },
    ]);
    const suspension = steps.find((s) => s.kind === 'suspension');
    expect(suspension?.date).toBe('2026-06-01');
    expect(suspension?.total).toBe(0);
    expect(totalOn(steps, '2026-05-31')).toBe(8);
  });

  it('removes points on their 12-month anniversary', () => {
    const steps = simulateLicence([
      { date: '2026-01-10', points: 3 },
      { date: '2027-01-10', points: 3 },
    ]);
    expect(totalOn(steps, '2026-12-31')).toBe(3);
    expect(totalOn(steps, '2027-01-09')).toBe(3);
    // The first 3 points expire the same day the new ones arrive: the total never reaches 6.
    expect(totalOn(steps, '2027-01-10')).toBe(3);
    expect(Math.max(...steps.map((s) => s.total))).toBe(3);
  });

  it('keeps the surplus above 12 on the licence, removing the oldest points first', () => {
    const steps = simulateLicence([
      { date: '2026-01-01', points: 10 },
      { date: '2026-02-01', points: 5 },
    ]);
    const suspension = steps.find((s) => s.kind === 'suspension');
    expect(suspension?.total).toBe(3);
    // The 3 left are from the second batch, so they expire on its anniversary, not the first.
    expect(totalOn(steps, '2027-01-01')).toBe(3);
    expect(totalOn(steps, '2027-02-01')).toBe(0);
  });

  it('handles a single event of 12 points', () => {
    const steps = simulateLicence([{ date: '2026-05-01', points: 12 }]);
    expect(steps.some((s) => s.kind === 'suspension')).toBe(true);
    expect(totalOn(steps, '2026-05-02')).toBe(0);
  });
});
