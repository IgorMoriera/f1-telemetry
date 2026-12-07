import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const driversAndReserves: Article = {
  slug: 'drivers-and-reserves',
  title: 'Who drives: reserves, rookies and mid-season changes',
  summary: 'Why a team sometimes runs a driver you have never heard of on Friday, how late a driver can be swapped and what the stand-in inherits.',
  topic: 'teams',
  level: 'beginner',
  minutes: 5,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09)',
  keywords: ['driver change', 'reserve driver', 'substitute', 'rookie', 'young driver', 'fp1', 'super licence', 'replacement', 'four drivers'],
  related: ['weekend-and-qualifying', 'engine-parts-and-grid-penalties'],
  blocks: [
    { type: 'h2', id: 'limit', text: 'How many drivers a team may use' },
    {
      type: 'rule',
      text: 'A team may use at most four drivers in races during a championship, and a new driver can score points like anyone else.',
      refs: [B('B1.7.1')],
    },

    { type: 'h2', id: 'timing', text: 'How late a change can be made' },
    {
      type: 'table',
      caption: 'Latest moment for a driver change (the stewards must consent after initial scrutineering)',
      head: ['Weekend', 'Driver for', 'Change allowed until'],
      rows: [
        ['Without a sprint', 'The race', 'The start of qualifying'],
        ['With a sprint', 'The sprint', 'The start of sprint qualifying'],
        ['With a sprint', 'The race', 'The start of qualifying'],
      ],
      refs: [B('B1.7.2')],
    },
    {
      type: 'p',
      text: 'So on a sprint weekend a team can, in principle, have one driver in the sprint and another in the Grand Prix. Changes forced by events outside anyone’s control are considered separately.',
    },
    {
      type: 'rule',
      text: 'If a driver cannot continue after initial scrutineering and the stewards accept a replacement, the replacement must use the power unit and tyres that had been allocated to the original driver.',
      refs: [B('B1.7.5'), B('B8.2.7')],
    },

    { type: 'h2', id: 'rookies', text: 'The compulsory rookie sessions' },
    {
      type: 'rule',
      text: 'For each of its two cars, a team must at two events of the season give the first or second practice session to a driver who has taken part in no more than two championship races.',
      refs: [B('B1.7.3')],
    },
    {
      type: 'rule',
      text: 'That driver needs a Super Licence or a Free Practice Super Licence, uses the competition number given to them but the power unit and tyres of the driver they replace, and must actually take the car out of the pit lane during the session.',
      refs: [B('B1.7.3 a'), B('B1.7.3 b'), B('B1.7.3 c'), B('B1.7.3 d')],
    },
    {
      type: 'callout',
      tone: 'tip',
      title: 'Reading Friday times',
      text: 'When a regular driver sits out a practice session, the team’s Friday comparison is missing half of its usual picture. Check who was in the car before reading too much into the time sheets.',
    },

    { type: 'h2', id: 'extra', text: 'Other practice drivers' },
    {
      type: 'rule',
      text: 'Teams may also run additional drivers in the first two practice sessions. The FIA must be told at least 24 hours before first practice, and no more than two drivers may be used in any one session.',
      refs: [B('B1.7.4 a'), B('B1.7.4 b')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: the paperwork for a rookie session',
      blocks: [
        {
          type: 'rule',
          text: 'The team must tell the FIA in writing, seven days before the event, who the driver is, which of its cars they will use and in which session.',
          refs: [B('B1.7.3 e')],
        },
        {
          type: 'rule',
          text: 'Changes to the practice line-up less than two hours before first practice need the consent of the stewards.',
          refs: [B('B1.7.4 a')],
        },
      ],
    },
  ],
};
