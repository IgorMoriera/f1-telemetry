import type { Article, Ref } from '../types';

const ISC = (article: string): Ref => ({ doc: 'isc', article });
const A = (article: string): Ref => ({ doc: 'sec-a', article });

export const protestsAndAppeals: Article = {
  slug: 'protests-and-appeals',
  title: 'Protests, reviews and appeals: how a result can be challenged',
  summary: 'Three different routes with different deadlines and deposits: a protest, a right of review and an appeal. Which one applies, and what cannot be challenged at all.',
  topic: 'stewards',
  level: 'intermediate',
  minutes: 6,
  checked: '2026-12-07',
  edition: '2026 regulations (Section A, Issue 03) and Sporting Code from June 2026',
  keywords: ['protest', 'appeal', 'right of review', 'court of appeal', 'deposit', 'complaint', 'challenge a result', 'new evidence'],
  related: ['stewards-and-penalties', 'after-the-race', 'cost-cap-breaches'],
  blocks: [
    { type: 'h2', id: 'routes', text: 'Three routes' },
    {
      type: 'table',
      caption: 'The three ways to challenge',
      head: ['Route', 'Used when', 'Deadline', 'Deposit'],
      rows: [
        ['Protest', 'A competitor believes a rule was broken or the classification is wrong', 'Usually 30 minutes after the provisional classification', '€20,000'],
        ['Right of review', 'A significant and relevant new element appears after a decision', '96 hours after the end of the competition', '€20,000'],
        ['Appeal', 'A party disputes a decision that can be appealed', 'Set by the Sporting Code and judicial rules', '€20,000 plus a €5,000 fee for teams and drivers'],
      ],
      refs: [ISC('13.3.5'), ISC('14.1.1, 14.4.1'), A('A7.5.4, A7.6, A7.7')],
    },

    { type: 'h2', id: 'protest', text: 'Protests' },
    {
      type: 'rule',
      text: 'Only a competitor, meaning an entrant such as a team, may protest. It must be in writing and name the rules concerned, the complaint and whom it is against, with a separate protest for each competitor and car.',
      refs: [ISC('13.1'), ISC('13.4.1')],
    },
    {
      type: 'rule',
      text: 'If checking a car means taking it apart, the stewards may require an extra deposit for the cost. The loser of the argument pays for the work, shared if the protest is only partly upheld.',
      refs: [ISC('13.4.3')],
    },

    { type: 'h2', id: 'review', text: 'Right of review' },
    {
      type: 'rule',
      text: 'Stewards may re-examine a decision if a significant and relevant new element is found that was not available at the time. Whether such an element exists is for the stewards alone and cannot be appealed.',
      refs: [ISC('14.1.1'), ISC('14.3')],
    },
    {
      type: 'rule',
      text: 'Asking for a review does not suspend the original decision.',
      refs: [ISC('14.2')],
    },
    {
      type: 'callout',
      tone: 'tip',
      title: 'Why many requests fail early',
      text: 'The first hearing is not about who was right. It is only about whether there is something new that matters. New camera footage may qualify; a better argument about the same footage generally does not.',
    },

    { type: 'h2', id: 'appeal', text: 'Appeals' },
    {
      type: 'rule',
      text: 'Appeals against stewards’ decisions go to the FIA International Court of Appeal, which has all the powers of the body whose decision is being challenged.',
      refs: [A('A7.3.1'), A('A7.5.1')],
    },
    {
      type: 'rule',
      text: 'Some decisions cannot be appealed at all, including drive-through and stop-and-go penalties and others that the sporting regulations list.',
      refs: [ISC('12.3.4')],
    },
    {
      type: 'rule',
      text: 'An appeal normally holds back the challenged sanction until it is decided, but some decisions bind immediately, for example where a delay would leave a safety problem in place.',
      refs: [A('A7.5.5'), ISC('12.3.3 b')],
    },
    { type: 'link', to: '/learn/stewards-and-penalties', text: 'The penalties themselves, and which cannot be appealed' },
    {
      type: 'detail',
      summary: 'Technical detail: reporting a rival, and time limits',
      blocks: [
        {
          type: 'rule',
          text: 'A team or engine maker may report a suspected breach by another to the FIA. The report needs evidence, two senior signatures, a €10,000 fee and a €40,000 deposit, and must be kept confidential.',
          refs: [A('A6.1.2'), A('A6.1.2 c')],
        },
        {
          type: 'rule',
          text: 'The general limitation period for pursuing a breach is five years.',
          refs: [A('A7.9.1')],
        },
      ],
    },
  ],
};
