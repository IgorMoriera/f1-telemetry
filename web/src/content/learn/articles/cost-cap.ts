import type { Article, Ref } from '../types';

const D = (article: string): Ref => ({ doc: 'sec-d', article });

export const costCap: Article = {
  slug: 'cost-cap',
  title: 'The cost cap: what counts and what does not',
  summary: 'How much a team may spend in 2026, the large items that sit outside the limit, and the dates by which the accounts have to be filed.',
  topic: 'teams',
  level: 'beginner',
  minutes: 6,
  checked: '2026-12-07',
  edition: '2026 regulations (Section D, Issue 08)',
  keywords: ['cost cap', 'budget cap', 'budget', 'spending', 'money', 'salaries', 'driver salary', 'financial regulations', '215 million'],
  related: ['cost-cap-breaches', 'points-and-championships', 'team-at-the-track'],
  blocks: [
    { type: 'h2', id: 'limit', text: 'The limit' },
    {
      type: 'rule',
      text: 'The cap is 215 million US dollars for a year with 24 events or fewer, plus 1.8 million for each event above 24. Both figures are adjusted for inflation where the rules provide for it.',
      refs: [D('D4.1.2')],
    },
    {
      type: 'rule',
      text: 'It limits certain costs of developing, building, testing and racing the cars, and leaves each team free to decide how to divide the money inside it.',
      refs: [D('D1.2.1')],
    },
    {
      type: 'rule',
      text: 'The stated aims are competitive balance, sporting fairness and the long-term financial stability of the teams.',
      refs: [D('D1.2.2')],
    },

    { type: 'h2', id: 'outside', text: 'What sits outside the cap' },
    {
      type: 'p',
      text: 'A team’s real spending is well above 215 million, because a long list of costs is excluded from the calculation. These are some of the largest.',
    },
    {
      type: 'table',
      caption: 'Selected excluded costs',
      head: ['Excluded', 'Article'],
      rows: [
        ['What the race drivers are paid, and their travel and accommodation', 'D5.1.1 b'],
        ['Reserve and other drivers, and the young driver academy', 'D5.1.1 c'],
        ['The three highest-paid other people', 'D5.1.1 d'],
        ['Marketing', 'D5.1.1 a'],
        ['Human resources, finance and legal work', 'D5.1.1 i'],
        ['Property costs, finance costs and corporate income tax', 'D5.1.1 f, g, j'],
        ['Entry fees and super licence fees paid to the FIA', 'D5.1.1 l'],
        ['Power units, up to the maximum price set in the regulations', 'D5.1.1 n'],
        ['Hotels, flights and local transport for events and tests', 'D5.1.1 r'],
        ['Race and test fuel', 'D5.1.1 t'],
        ['Health and safety, and sustainability initiatives', 'D5.1.1 x, y'],
      ],
      refs: [D('D5.1.1')],
    },
    {
      type: 'callout',
      tone: 'tip',
      title: 'Why drivers are left out',
      text: 'If a driver’s salary counted, every dollar paid to a star would be a dollar taken from developing the car. Leaving it outside lets teams compete for drivers without that trade.',
    },

    { type: 'h2', id: 'accounts', text: 'Filing the accounts' },
    {
      type: 'table',
      caption: 'Reporting dates (19:00 CET, or the next business day)',
      head: ['Report', 'Covers', 'Due'],
      rows: [
        ['Interim', 'Period to 30 April', '30 June of the same year'],
        ['Full year', 'Year to 31 December', '31 March of the next year'],
      ],
      refs: [D('Appendix D1')],
    },
    {
      type: 'rule',
      text: 'The full-year filing includes an assessment of its completeness and accuracy from the same independent audit firm that signs the team’s annual accounts.',
      refs: [D('D7.1.1')],
    },
    { type: 'link', to: '/learn/cost-cap-breaches', text: 'What happens to a team that spends too much' },
    {
      type: 'detail',
      summary: 'Technical detail: who is counted, and engine makers',
      blocks: [
        {
          type: 'rule',
          text: 'The costs counted are those of a reporting group: the team and, where needed, related companies, until at least 98 % of the cost of its Formula 1 activity is inside.',
          refs: [D('D4.2.1')],
        },
        {
          type: 'rule',
          text: 'Power unit makers have a separate set of financial rules. A company that is both a team and an engine maker must satisfy both, separately.',
          refs: [D('D1.6.1')],
        },
        {
          type: 'rule',
          text: 'A new team must already comply in the year before its first season.',
          refs: [D('D14.1.1')],
        },
      ],
    },
  ],
};
