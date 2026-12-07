import { describe, expect, it } from 'vitest';
import { METRICS, MIN_TEAMS, scoreTeams, type TeamMetrics } from './scorecard';

const teams: TeamMetrics[] = [
  { team_id: 'alpha', races: 10, points_per_race: 30, race_pace: 0.0, mech_rate: 0 },
  { team_id: 'bravo', races: 10, points_per_race: 20, race_pace: 0.4, mech_rate: 5 },
  { team_id: 'charlie', races: 10, points_per_race: 10, race_pace: 0.9, mech_rate: 10 },
  { team_id: 'delta', races: 10, points_per_race: 5, race_pace: 1.5, mech_rate: 10 },
  { team_id: 'echo', races: 10, points_per_race: 0, race_pace: 2.2, mech_rate: 20 },
];
const only = (...keys: string[]) => Object.fromEntries(METRICS.map((m) => [m.key, keys.includes(m.key) ? m.weight || 1 : 0]));

describe('team scorecard', () => {
  it('ranks the team that is better on every weighted metric first', () => {
    const scored = scoreTeams(teams, only('points_per_race', 'race_pace', 'mech_rate'));
    expect(scored.map((s) => s.team_id)).toEqual(['alpha', 'bravo', 'charlie', 'delta', 'echo']);
    expect(scored[0].tpi!).toBeGreaterThan(0);
    expect(scored.at(-1)!.tpi!).toBeLessThan(0);
  });

  it('flips metrics where lower is better, so that a higher z is always better', () => {
    const scored = scoreTeams(teams, only('race_pace'));
    const byId = Object.fromEntries(scored.map((s) => [s.team_id, s]));
    expect(byId.alpha.z.race_pace!).toBeGreaterThan(0); // smallest gap to the fastest team = best
    expect(byId.echo.z.race_pace!).toBeLessThan(0);
  });

  it('standardised scores of one metric average to zero', () => {
    const scored = scoreTeams(teams, only('points_per_race'));
    const total = scored.reduce((acc, s) => acc + (s.z.points_per_race ?? 0), 0);
    expect(total).toBeCloseTo(0, 10);
  });

  it('does not standardise a metric known for fewer than MIN_TEAMS teams', () => {
    const sparse = teams.map((t, i) => ({ ...t, pit_s: i < MIN_TEAMS - 1 ? 2.5 + i : null }));
    const scored = scoreTeams(sparse, only('pit_s', 'points_per_race'));
    expect(scored.every((s) => s.z.pit_s === null)).toBe(true);
    expect(scored[0].tpi).not.toBeNull(); // the other metric still ranks the teams
  });

  it('uses the weights: doubling a weight moves the index towards that metric', () => {
    const a = scoreTeams(teams, { ...only('points_per_race', 'mech_rate'), points_per_race: 1, mech_rate: 1 });
    const b = scoreTeams(teams, { ...only('points_per_race', 'mech_rate'), points_per_race: 1, mech_rate: 5 });
    const tpi = (rows: ReturnType<typeof scoreTeams>, id: string) => rows.find((r) => r.team_id === id)!.tpi!;
    // "charlie" and "delta" have the same reliability, so a heavier reliability weight pulls their gap towards zero.
    expect(Math.abs(tpi(b, 'charlie') - tpi(b, 'delta'))).toBeLessThan(Math.abs(tpi(a, 'charlie') - tpi(a, 'delta')));
  });

  it('gives no index when every weight is zero', () => {
    const scored = scoreTeams(teams, only());
    expect(scored.every((s) => s.tpi === null)).toBe(true);
  });

  it('treats a metric without spread as no information', () => {
    const flat = teams.map((t) => ({ ...t, points_per_race: 10 }));
    const scored = scoreTeams(flat, only('points_per_race'));
    expect(scored.every((s) => s.z.points_per_race === 0)).toBe(true);
  });
});
