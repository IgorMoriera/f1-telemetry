// How much better or worse than usual a driver does at each circuit. "Usual" is measured season by season, so a
// circuit is not flattered just because it was visited in the driver's best years.
import { quantile } from './distributions';
import { mean } from './stats';

export interface Visit {
  year: number;
  circuit_id: string;
  /** Finishing position, or null when not classified. */
  position: number | null;
  /** Qualifying gap to the team-mate in percent (negative = faster), or null. */
  gap: number | null;
}

export interface CircuitForm {
  circuit: string;
  starts: number;
  wins: number;
  podiums: number;
  /** Average finishing position when classified. */
  finish: number | null;
  /** Places better than the driver's own average of the same season (positive = shines here). */
  finishEdge: number | null;
  /** Qualifying against the team-mate compared with the usual gap of that season, in % (positive = shines here). */
  qualiEdge: number | null;
}

const median = (v: number[]) => quantile([...v].sort((a, b) => a - b), 0.5);

const group = <K, V>(items: V[], key: (v: V) => K): Map<K, V[]> => {
  const out = new Map<K, V[]>();
  for (const item of items) out.set(key(item), [...(out.get(key(item)) ?? []), item]);
  return out;
};

const present = (v: (number | null)[]): number[] => v.filter((x): x is number => x != null);

/** One entry per circuit visited at least `minVisits` times. An edge needs that many usable visits too. */
export function circuitForm(visits: Visit[], minVisits = 3): CircuitForm[] {
  const seasons = group(visits, (v) => v.year);
  const usualFinish = new Map<number, number>();
  const usualGap = new Map<number, number>();
  for (const [year, list] of seasons) {
    const finishes = present(list.map((v) => v.position));
    const gaps = present(list.map((v) => v.gap));
    if (finishes.length) usualFinish.set(year, mean(finishes));
    if (gaps.length) usualGap.set(year, median(gaps));
  }
  const edge = (values: number[]) => (values.length >= minVisits ? mean(values) : null);
  return [...group(visits, (v) => v.circuit_id)]
    .filter(([, list]) => list.length >= minVisits)
    .map(([circuit, list]) => {
      const finishes = present(list.map((v) => v.position));
      return {
        circuit,
        starts: list.length,
        wins: finishes.filter((p) => p === 1).length,
        podiums: finishes.filter((p) => p <= 3).length,
        finish: finishes.length ? mean(finishes) : null,
        finishEdge: edge(present(list.map((v) => (v.position == null ? null : usualFinish.get(v.year)! - v.position)))),
        qualiEdge: edge(present(list.map((v) => (v.gap == null ? null : usualGap.get(v.year)! - v.gap)))),
      };
    });
}
