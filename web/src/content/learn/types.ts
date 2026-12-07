// Types for the Learn section. Articles are typed data, not free-form markup, so the tests can
// enforce the editorial rule: every statement of a rule carries an official source.

/** Ids of the interactive explainers a page can embed (see learn/registry.tsx). */
export const ANIM_IDS = ['race-distance', 'points', 'flags', 'weekend', 'stewards', 'after-race'] as const;
export type AnimId = (typeof ANIM_IDS)[number];

export type TopicId = 'races' | 'points' | 'rules' | 'stewards' | 'cars' | 'teams' | 'data';

export interface Topic {
  id: TopicId;
  title: string;
  blurb: string;
}

/** An official document the site cites. `url` points at the publisher; we never host the PDF. */
export interface DocSource {
  id: string;
  title: string;
  /** Label used in citations, e.g. "FIA 2026 F1 Regulations, Section B". */
  label: string;
  /** Very short label for chips, e.g. "Sec. B". */
  short: string;
  edition: string;
  /** ISO date of the edition. */
  published: string;
  url: string;
}

/** A pointer to the exact article of a document that supports a statement. */
export interface Ref {
  doc: string;
  /** Article or table number as printed in the document, e.g. "B2.5.2 b". */
  article: string;
}

export type Block =
  | { type: 'p'; text: string }
  | { type: 'h2'; id: string; text: string }
  | { type: 'h3'; text: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  /** tone "reported" is for press-reported or illustrative figures that are not in an official document. */
  | { type: 'callout'; tone: 'note' | 'tip' | 'reported'; title: string; text: string }
  /** A statement of an official rule in our own words. Must cite at least one source. */
  | { type: 'rule'; text: string; refs: Ref[]; quote?: string }
  /** Collapsible "Technical detail" block. */
  | { type: 'detail'; summary: string; blocks: Block[] }
  | { type: 'anim'; id: AnimId; caption: string }
  | { type: 'table'; caption?: string; head: string[]; rows: string[][]; refs?: Ref[] }
  | { type: 'link'; to: string; text: string };

export interface Article {
  slug: string;
  title: string;
  /** One or two sentences shown on the hub card and in search. */
  summary: string;
  topic: TopicId;
  level: 'beginner' | 'intermediate';
  minutes: number;
  /** ISO date the text was last checked against the sources. */
  checked: string;
  /** Which edition of the rules the text describes. */
  edition: string;
  keywords: string[];
  blocks: Block[];
  /** Slugs of related articles. */
  related: string[];
}

/** Recursively visit every block, including those nested in "Technical detail". */
export function walkBlocks(blocks: Block[], visit: (b: Block) => void): void {
  for (const b of blocks) {
    visit(b);
    if (b.type === 'detail') walkBlocks(b.blocks, visit);
  }
}
