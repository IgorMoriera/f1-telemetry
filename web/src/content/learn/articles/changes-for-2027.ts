import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });
const next = (article: string): Ref => B(`Appendix B5, 2027: ${article}`);

export const changesFor2027: Article = {
  slug: 'changes-for-2027',
  title: 'Already approved for 2027: what changes next season',
  summary: 'The sporting rules carry an appendix of changes voted for future years. Here is what it says about 2027: race length, the time limit, wheels and the work of the teams.',
  topic: 'races',
  level: 'intermediate',
  minutes: 5,
  checked: '2026-12-07',
  edition: '2027 changes listed in the 2026 regulations (Section B, Issue 09, Appendix B5)',
  keywords: ['2027', 'next season', 'new rules', 'rule changes', '290 km', 'cut-off time', 'wheel rim'],
  related: ['race-distance', 'engine-parts-and-grid-penalties', 'team-at-the-track'],
  blocks: [
    {
      type: 'callout',
      tone: 'note',
      title: 'Approved is not the same as final',
      text: 'This describes the appendix in Issue 09 of the 2026 sporting regulations, dated 1 October 2026. The FIA has since published a separate 2027 sporting regulation (19 October 2026), which this article has not been checked against.',
    },

    { type: 'h2', id: 'race-length', text: 'Shorter races' },
    {
      type: 'table',
      caption: 'Race distance: the least number of complete laps that exceeds this figure',
      head: ['Where', '2026', '2027'],
      rows: [
        ['All circuits except Monaco', '305 km', '290 km'],
        ['Monaco', '260 km', '260 km'],
      ],
      refs: [B('B2.5.2'), next('B2.5.2')],
    },
    {
      type: 'p',
      text: 'On a 5 km lap, 305 km means 62 laps and 290 km means 59: about three laps fewer for the same tyres and the same fuel strategy questions.',
    },

    { type: 'h2', id: 'time-limit', text: 'A cut-off time instead of a three-hour window' },
    {
      type: 'rule',
      text: 'The two-hour limit stays. The rule that adds the length of a red-flag stoppage to it, up to three hours in total, is removed.',
      refs: [B('B2.5.3'), next('B2.5.3'), next('B5.14.2')],
    },
    {
      type: 'rule',
      text: 'In its place comes a “Race Session Cut-Off Time”: a time of day, published for each event, after which the leader is flagged at the end of the following lap.',
      refs: [next('B2.5.3 b'), next('Appendix B1, definitions')],
    },
    {
      type: 'p',
      text: 'Read literally, the two hours now run from the start signal whether or not the race is stopped, so a long interruption would eat into them. How it is applied is worth watching the first time it matters.',
    },

    { type: 'h2', id: 'on-track', text: 'Before the start and on the car' },
    {
      type: 'rule',
      text: 'The FIA may limit how many reconnaissance laps a driver can do before a race, with at least one always allowed. The teams are told four weeks ahead.',
      refs: [next('B5.2.2 b')],
    },
    {
      type: 'rule',
      text: 'From parc fermé before a sprint or race until its end, only one specification of front wheel rim and one of rear wheel rim may be used on a car.',
      refs: [next('B8.3')],
    },
    {
      type: 'rule',
      text: 'The extra power unit element of each type given to every driver in 2026 is also given in 2027 and 2028.',
      refs: [next('B8.2.3 a')],
    },

    { type: 'h2', id: 'teams', text: 'Fewer late nights for the teams' },
    {
      type: 'table',
      caption: 'Number of times a season a team may break each curfew',
      head: ['Restricted Period', '2026', '2027', '2028'],
      rows: [
        ['One', '6', '5', '4'],
        ['Two', '5', '4', '3'],
        ['Three', '4', '3', '2'],
      ],
      refs: [B('B9.5.3'), next('B9.5.3'), B('Appendix B5, 2028: B9.5.3')],
    },
    {
      type: 'rule',
      text: 'Earlier plans to lower the limit of 60 operational staff at an event are struck out in this issue.',
      refs: [next('B9.2.1'), B('B9.2.1')],
    },
    {
      type: 'rule',
      text: 'Pre-season testing in public becomes a single test of four consecutive days, held between 1 February and a week before the first event.',
      refs: [next('B11.2.7 a')],
    },

    {
      type: 'detail',
      summary: 'Technical detail: how to read the appendix, and a loose end about 2028',
      blocks: [
        {
          type: 'p',
          text: 'In the PDF, coloured text marks what changed since the previous issue and struck-through text marks what was removed. Copying the text out of the file loses both, which can make a deleted rule look current.',
        },
        {
          type: 'rule',
          text: 'The same appendix lists changes for 2028, and its text on race distance reads 305 km again. Treat figures beyond 2027 as provisional.',
          refs: [B('Appendix B5, 2028: B2.5.2')],
        },
        { type: 'link', to: '/rules', text: 'See every published edition of the regulations in the Rules Hub →' },
      ],
    },
  ],
};
