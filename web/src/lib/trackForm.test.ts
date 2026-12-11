import { describe, expect, it } from 'vitest';
import { circuitForm, type Visit } from './trackForm';

const visit = (year: number, circuit_id: string, position: number | null, gap: number | null = null): Visit => ({ year, circuit_id, position, gap });

describe('circuitForm', () => {
  // Three seasons: the driver usually finishes sixth, but always third at "home".
  const visits = [2020, 2021, 2022].flatMap((y) => [visit(y, 'home', 3, -0.6), visit(y, 'away', 9, 0)]);

  it('measures each circuit against the average of the same season', () => {
    const home = circuitForm(visits).find((c) => c.circuit === 'home')!;
    expect(home.finish).toBe(3);
    expect(home.finishEdge).toBeCloseTo(3);
    expect(home.qualiEdge).toBeCloseTo(0.3);
    expect(home.podiums).toBe(3);
    expect(home.wins).toBe(0);
  });

  it('shows the weak circuit with a negative edge', () => {
    expect(circuitForm(visits).find((c) => c.circuit === 'away')!.finishEdge).toBeCloseTo(-3);
  });

  it('leaves out circuits with too few visits, and edges without enough finishes', () => {
    const few = [...visits, visit(2022, 'new', 1), visit(2020, 'dnf', null), visit(2021, 'dnf', null), visit(2022, 'dnf', 4)];
    const out = circuitForm(few);
    expect(out.some((c) => c.circuit === 'new')).toBe(false);
    expect(out.find((c) => c.circuit === 'dnf')!.finishEdge).toBeNull();
  });
});
