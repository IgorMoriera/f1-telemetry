import { describe, expect, it } from 'vitest';
import type { RegEdition } from '../data/api';
import { groupDocs, groupTitle, perYear, seasonsOf } from './regs';

const ed = (o: Partial<RegEdition>): RegEdition => ({
  season: 2026, kind: 'sporting', section: 'B', pu: false, issue: 1, published: '2026-01-01', edition_date: null, title: 't', url: 'https://x/y.pdf', latest: false, ...o,
});

const SAMPLE: RegEdition[] = [
  ed({ issue: 8, published: '2026-08-05' }),
  ed({ issue: 9, published: '2026-10-01', latest: true }),
  ed({ kind: 'technical', section: 'C', issue: 21, published: '2026-10-19', latest: true }),
  ed({ kind: 'financial_pu', section: null, pu: true, issue: 6, published: '2024-06-11', season: null, latest: true }),
  ed({ season: 2025, kind: 'sporting', section: null, issue: 3, published: '2024-12-12' }),
];

describe('Rules Hub grouping', () => {
  it('lists the seasons newest first and ignores documents with no season', () => {
    expect(seasonsOf(SAMPLE)).toEqual([2026, 2025]);
  });

  it('groups one season by document and puts the newest edition first', () => {
    const groups = groupDocs(SAMPLE, 2026);
    expect(groups.map((g) => g.kind)).toEqual(['sporting', 'technical']);
    expect(groups[0].editions.map((e) => e.issue)).toEqual([9, 8]);
    expect(groups[0].section).toBe('B');
  });

  it('handles the documents that name no season', () => {
    const groups = groupDocs(SAMPLE, null);
    expect(groups).toHaveLength(1);
    expect(groupTitle(groups[0])).toBe('Financial (power unit makers)');
  });

  it('titles lettered sections and old documents', () => {
    expect(groupTitle({ kind: 'sporting', section: 'B', pu: false })).toBe('Section B · Sporting');
    expect(groupTitle({ kind: 'technical', section: null, pu: false })).toBe('Technical');
    expect(groupTitle({ kind: 'sporting', section: null, pu: true })).toBe('Sporting (power unit)');
  });
});

describe('perYear', () => {
  it('counts editions per calendar year and kind, filling the gap years with zero', () => {
    const r = perYear(SAMPLE);
    expect(r.years).toEqual([2024, 2025, 2026]);
    expect(r.counts.sporting).toEqual([1, 0, 2]);
    expect(r.counts.technical).toEqual([0, 0, 1]);
    expect(r.kinds).toEqual(['sporting', 'technical', 'financial_pu']);
  });

  it('is empty without dated editions', () => {
    expect(perYear([ed({ published: null })])).toEqual({ years: [], kinds: [], counts: {} });
  });
});
