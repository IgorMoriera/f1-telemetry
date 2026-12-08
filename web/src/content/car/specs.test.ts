import { describe, expect, it } from 'vitest';
import { SHAPES } from '../../components/blueprint/shapes';
import { changedTopics, eraAt, SEASONS, sourcesFor, TOPICS } from './specs';

const ids = (from: (typeof SEASONS)[number], to: (typeof SEASONS)[number]) => changedTopics(from, to).map((t) => t.id);

describe('car specs', () => {
  it('has exactly one figure per topic and season', () => {
    for (const t of TOPICS) {
      for (const y of SEASONS) {
        expect(t.eras.filter((e) => y >= e.from && y <= e.to), `${t.id} ${y}`).toHaveLength(1);
      }
    }
    expect(new Set(TOPICS.map((t) => t.id)).size).toBe(TOPICS.length);
  });

  it('gives every figure a link to an official document', () => {
    for (const t of TOPICS) {
      for (const y of SEASONS) {
        const sources = sourcesFor(t, y);
        expect(sources.length, `${t.id} ${y}`).toBeGreaterThan(0);
        for (const s of sources) {
          expect(s.url, `${t.id} ${y}`).toMatch(/^https:\/\/www\.fia\.com\//);
          expect(s.label).not.toContain('undefined');
        }
      }
    }
  });

  it('reports what changed between two seasons', () => {
    expect(ids(2025, 2026)).toEqual(expect.arrayContaining(['wheelbase', 'mass', 'motor', 'mgu_h', 'fuel']));
    expect(ids(2025, 2026)).not.toContain('engine');
    expect(ids(2023, 2024)).toEqual([]);
    expect(ids(2026, 2027)).toEqual(['front_wing', 'rear_wing', 'motor', 'fuel_flow', 'battery_window']);
    expect(ids(2027, 2028)).toEqual(['motor', 'fuel_flow', 'battery_window']);
  });

  it('keeps the 2028 values out of 2027', () => {
    const at2027 = (id: string) => eraAt(TOPICS.find((t) => t.id === id)!, 2027).value;
    expect([at2027('motor'), at2027('fuel_flow'), at2027('battery_window')]).toEqual(['375 kW', '3150 MJ/h', '4.5 MJ']);
  });

  it('draws every season within the wheelbase limit', () => {
    for (const y of SEASONS) {
      const limit = eraAt(TOPICS.find((t) => t.id === 'wheelbase')!, y).value.match(/^(\d+) mm max$/);
      if (limit) expect(SHAPES[y].dim.wheelbase, String(y)).toBeLessThanOrEqual(Number(limit[1]));
    }
  });
});
