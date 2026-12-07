// Rules Hub helpers: group the FIA regulation editions by season and by document, and count them per year.
import type { RegEdition, RegKind } from '../data/api';

/** Order in which the documents of a season are listed. */
export const KIND_ORDER: RegKind[] = ['general', 'sporting', 'technical', 'financial_teams', 'financial_pu', 'operational', 'other'];

export const KIND_LABEL: Record<RegKind, string> = {
  general: 'General',
  sporting: 'Sporting',
  technical: 'Technical',
  financial_teams: 'Financial (teams)',
  financial_pu: 'Financial (power unit makers)',
  operational: 'Operational',
  other: 'Other',
};

/** One line on what each document is about. Kept general on purpose: the official text is one click away. */
export const KIND_BLURB: Record<RegKind, string> = {
  general: 'General regulatory provisions that apply across the other documents.',
  sporting: 'How the championship is run: weekend format, race procedures, points and penalties.',
  technical: 'What the cars and power units must be and how they may be built.',
  financial_teams: 'The financial rules for teams, including the cost cap.',
  financial_pu: 'The financial rules for power unit manufacturers.',
  operational: 'The operational rules of the championship, a separate document from the 2026 structure on.',
  other: 'Other regulation documents.',
};

export interface DocGroup {
  key: string;
  kind: RegKind;
  /** Section letter of the 2026 structure when every edition of the group has one. */
  section: string | null;
  pu: boolean;
  /** Newest first. */
  editions: RegEdition[];
}

/** Season options that exist in the index, newest first (documents with no season are handled apart). */
export const seasonsOf = (editions: RegEdition[]): number[] =>
  [...new Set(editions.map((e) => e.season).filter((s): s is number => s != null))].sort((a, b) => b - a);

/** The documents of one season (null = the documents that name no season), each with its editions newest first. */
export function groupDocs(editions: RegEdition[], season: number | null): DocGroup[] {
  const by = new Map<string, RegEdition[]>();
  for (const e of editions) {
    if (e.season !== season) continue;
    const key = `${e.kind}:${e.pu ? 'pu' : 'std'}`;
    by.set(key, [...(by.get(key) ?? []), e]);
  }
  return [...by.entries()]
    .map(([key, list]): DocGroup => {
      const sorted = [...list].sort((a, b) => (b.published ?? '').localeCompare(a.published ?? '') || (b.issue ?? 0) - (a.issue ?? 0));
      const letters = new Set(sorted.map((e) => e.section));
      return { key, kind: sorted[0].kind, section: letters.size === 1 ? sorted[0].section : null, pu: sorted[0].pu, editions: sorted };
    })
    .sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || Number(a.pu) - Number(b.pu));
}

/** "Section B · Sporting", "Technical (power unit)". */
export function groupTitle(g: Pick<DocGroup, 'kind' | 'section' | 'pu'>): string {
  const base = g.section ? `Section ${g.section} · ${KIND_LABEL[g.kind]}` : KIND_LABEL[g.kind];
  return g.pu && !g.section && g.kind !== 'financial_pu' ? `${base} (power unit)` : base;
}

/** Editions published per calendar year, split by kind (for the "how often do the rules change" chart). */
export function perYear(editions: RegEdition[]): { years: number[]; kinds: RegKind[]; counts: Record<string, number[]> } {
  const dated = editions.filter((e) => e.published);
  const years: number[] = [];
  if (dated.length) {
    const ys = dated.map((e) => Number(e.published!.slice(0, 4)));
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) years.push(y);
  }
  const kinds = KIND_ORDER.filter((k) => dated.some((e) => e.kind === k));
  const counts: Record<string, number[]> = Object.fromEntries(kinds.map((k) => [k, years.map(() => 0)]));
  for (const e of dated) counts[e.kind][years.indexOf(Number(e.published!.slice(0, 4)))] += 1;
  return { years, kinds, counts };
}
