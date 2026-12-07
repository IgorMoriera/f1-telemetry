import type { Article, Ref } from '../types';

const A = (article: string): Ref => ({ doc: 'sec-a', article });
const D = (article: string): Ref => ({ doc: 'sec-d', article });

export const engineSupply: Article = {
  slug: 'engine-supply',
  title: 'Customer engines: price and the duty to supply',
  summary: 'What a power unit costs a customer team, why a manufacturer cannot simply refuse to sell one, and how many teams one maker may equip.',
  topic: 'teams',
  level: 'intermediate',
  minutes: 4,
  checked: '2026-12-07',
  edition: '2026 regulations (Section A, Issue 03)',
  keywords: ['engine supply', 'customer team', 'works team', 'engine price', 'power unit manufacturer', 'supplier', '22 million'],
  related: ['power-unit-and-energy', 'cost-cap', 'engine-parts-and-grid-penalties'],
  blocks: [
    { type: 'h2', id: 'price', text: 'The price' },
    {
      type: 'rule',
      text: 'The listed power unit supply package is capped at 22 million euros, adjusted for inflation where applicable. Goods or services outside the list cost extra, at market practice.',
      refs: [A('Appendix A7, 1.4')],
    },
    {
      type: 'rule',
      text: 'Up to that maximum price, what a team pays for its power unit supply does not count against its cost cap.',
      refs: [D('D5.1.1 n')],
    },

    { type: 'h2', id: 'duty', text: 'The duty to supply' },
    {
      type: 'rule',
      text: 'If the FIA calls on it, a manufacturer must supply a minimum number of teams, worked out from the number of teams and manufacturers. New manufacturers are exempt from this duty.',
      refs: [A('Appendix A7, 1.2.2')],
    },
    {
      type: 'rule',
      text: 'Teams left without an agreement are allocated first to the manufacturers supplying the fewest, by a ballot if two are level.',
      refs: [A('Appendix A7, 1.2.2')],
    },
    {
      type: 'rule',
      text: 'Without the FIA’s agreement, a manufacturer may not supply more than one team above that minimum.',
      refs: [A('Appendix A7, 1.2.3')],
    },
    {
      type: 'p',
      text: 'The two rules work together. One stops a team being left with no engine; the other stops one manufacturer gathering most of the grid.',
    },

    { type: 'h2', id: 'works', text: 'Works teams and customers' },
    {
      type: 'rule',
      text: 'Each manufacturer names a works team. If only one of its teams belongs to the same group, or it supplies just one, that is the works team; otherwise it is the supplied team that finished highest in the Constructors’ Championship two seasons earlier.',
      refs: [A('Appendix A7, 1.2.1')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: dates a manufacturer must meet',
      blocks: [
        {
          type: 'rule',
          text: 'By 15 May of the year before a season, each manufacturer tells the FIA which teams it has agreed to supply.',
          refs: [A('Appendix A7, 1.2.1')],
        },
        {
          type: 'rule',
          text: 'A manufacturer wishing to stop supplying must say so by 1 January of the year before its last supply would be missed.',
          refs: [A('Appendix A7, 1.2.4')],
        },
      ],
    },
  ],
};
