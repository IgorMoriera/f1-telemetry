import { describe, expect, it } from 'vitest';
import type { LapRow } from '../data/session';
import { deriveResults } from './results';

function lap(driver: string, n: number, ms: number | null, position: number | null, valid = true): LapRow {
  return {
    driver, driver_number: 1, team_id: 't', lap: n, lap_ms: ms, s1_ms: null, s2_ms: null, s3_ms: null, st_kph: null,
    is_pit_out: false, is_pit_in: false, stint: 1, compound: null, tyre_age: null, track_status: 'green',
    position, gap_ahead_ms: null, is_clean_air: null, is_valid: valid, quality_flags: '',
  };
}

describe('deriveResults', () => {
  it('orders a race by laps completed, then by the last position', () => {
    const laps = [
      lap('AAA', 1, 90000, 2), lap('AAA', 2, 90000, 2),
      lap('BBB', 1, 91000, 1), lap('BBB', 2, 91000, 1),
      lap('CCC', 1, 92000, 3), // retired after one lap
    ];
    const r = deriveResults(laps, 'R');
    expect(r.map((x) => x.driver)).toEqual(['BBB', 'AAA', 'CCC']);
    expect(r.map((x) => x.position)).toEqual([1, 2, 3]);
    expect(r[2].laps).toBe(1);
    expect(r[0].duration_ms).toBeNull();
  });

  it('orders qualifying by the best valid lap and gives the gap to the fastest', () => {
    const laps = [
      lap('AAA', 1, 80000, null), lap('AAA', 2, 79000, null, false), // faster lap was deleted
      lap('BBB', 1, 79500, null),
      lap('CCC', 1, null, null), // no time set
    ];
    const r = deriveResults(laps, 'Q');
    expect(r.map((x) => x.driver)).toEqual(['BBB', 'AAA', 'CCC']);
    expect(r[0].duration_ms).toBe(79500);
    expect(r[1].gap_ms).toBe(500);
    expect(r[2].position).toBeNull();
    expect(r[2].duration_ms).toBeNull();
  });

  it('returns an empty list when there are no laps', () => {
    expect(deriveResults([], 'R')).toEqual([]);
  });
});
