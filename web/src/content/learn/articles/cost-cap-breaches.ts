import type { Article, Ref } from '../types';

const D = (article: string): Ref => ({ doc: 'sec-d', article });

export const costCapBreaches: Article = {
  slug: 'cost-cap-breaches',
  title: 'Breaking the cost cap: breaches and penalties',
  summary: 'The difference between a paperwork error, a small overspend and a large one, who decides, and the penalties that can follow, up to exclusion.',
  topic: 'teams',
  level: 'intermediate',
  minutes: 5,
  checked: '2026-12-07',
  edition: '2026 regulations (Section D, Issue 08)',
  keywords: ['overspend', 'breach', 'cost cap penalty', 'points deduction', 'fine', 'adjudication panel', 'minor breach', 'material breach'],
  related: ['cost-cap', 'stewards-and-penalties', 'points-and-championships'],
  blocks: [
    { type: 'h2', id: 'kinds', text: 'The kinds of breach' },
    {
      type: 'table',
      caption: 'From least to most serious',
      head: ['Breach', 'What it is', 'What must follow'],
      rows: [
        ['Procedural', 'Any breach that is not an overspend or a failure to file', 'A fine, unless mitigation justifies no action; aggravation can add a minor sporting penalty'],
        ['Minor overspend', 'Over the cap by less than 2 %', 'A fine, plus any suitable minor sporting penalties'],
        ['Material overspend', 'Over the cap by 2 % or more', 'Loss of constructors’ points and a fine, plus other suitable penalties'],
        ['Non-submission', 'The full-year accounts are not properly filed', 'Loss of constructors’ points; a fine and other penalties are possible'],
      ],
      refs: [D('D10.1'), D('D10.2'), D('D10.3')],
    },
    {
      type: 'p',
      text: 'With a cap of 215 million dollars, the 2 % line is about 4.3 million: below it the overspend is minor, from it upwards it is material.',
    },

    { type: 'h2', id: 'penalties', text: 'The penalties' },
    {
      type: 'rule',
      text: 'Minor sporting penalties include a public reprimand, loss of constructors’ or drivers’ points, suspension from parts of an event other than the race or Sprint, limits on aerodynamic or other testing, and a lower cap in later years.',
      refs: [D('D12.1.1 b')],
    },
    {
      type: 'rule',
      text: 'Material sporting penalties add the possibility of suspension from whole events, including the race, and exclusion from the championship for a period.',
      refs: [D('D12.1.1 c')],
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Which season loses the points',
      text: 'Points are deducted from the championship that took place in the financial period of the breach. Because accounts are filed the following spring, this can change a result after the season has ended.',
    },

    { type: 'h2', id: 'who', text: 'Who decides' },
    {
      type: 'rule',
      text: 'The FIA’s Cost Cap Administration reviews the accounts. Contested and serious cases go to the Cost Cap Adjudication Panel, made up of independent judges.',
      refs: [D('Appendix D1')],
    },
    {
      type: 'rule',
      text: 'The panel weighs aggravating and mitigating factors, and may place a team under enhanced monitoring on top of any penalty.',
      refs: [D('D12.2.1'), D('D12.3.1')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: late filing, fines and individuals',
      blocks: [
        {
          type: 'rule',
          text: 'A team that files late receives a notice and has two business days to explain. An extension may be granted; without a satisfactory answer or a filing by the new date, it becomes a non-submission breach.',
          refs: [D('D10.2.1'), D('D10.2.2'), D('D10.2.3'), D('D10.2.4')],
        },
        {
          type: 'rule',
          text: 'Fines are due within 30 days, with payment suspended during an appeal. A team that pays late loses the right to take part in the championship until it has paid.',
          refs: [D('D12.5.1'), D('D12.5.2')],
        },
        {
          type: 'rule',
          text: 'Team members have obligations of their own and may be warned or publicly reprimanded, among other sanctions. Teams are strictly responsible for what their staff do.',
          refs: [D('D11.1.2'), D('D13.1.1')],
        },
      ],
    },
  ],
};
