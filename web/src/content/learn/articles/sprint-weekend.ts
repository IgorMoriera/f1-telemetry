import type { Article, Ref } from '../types';

const A = (article: string): Ref => ({ doc: 'sec-a', article });
const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const sprintWeekend: Article = {
  slug: 'sprint-weekend',
  title: 'The Sprint weekend: a second race, and only one practice',
  summary: 'The rules call it the Alternative Format. What changes in the timetable, how the Sprint grid is set, how long the short race lasts and what it pays.',
  topic: 'races',
  level: 'beginner',
  minutes: 5,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09; Section A, Issue 03)',
  keywords: ['sprint', 'sprint race', 'sprint qualifying', 'sq1', 'sq2', 'sq3', 'alternative format', '100 km', 'shootout'],
  related: ['weekend-and-qualifying', 'tyres', 'points-and-championships'],
  blocks: [
    { type: 'h2', id: 'timetable', text: 'The timetable' },
    {
      type: 'table',
      caption: 'The two layouts side by side',
      head: ['Day of running', 'Standard weekend', 'Sprint weekend'],
      rows: [
        ['First', 'Practice 1 and 2', 'Practice 1, then Sprint Qualifying'],
        ['Second', 'Practice 3, then Qualifying', 'Sprint, then Qualifying'],
        ['Third', 'Race', 'Race'],
      ],
      refs: [B('B2.1'), B('B2.2.1'), B('B2.3.1'), B('B2.4.1')],
    },
    {
      type: 'rule',
      text: 'Sprint Qualifying starts between two and a half and three and a half hours after the only practice session. Qualifying for the Grand Prix starts three to four hours after the Sprint.',
      refs: [B('B2.2.1'), B('B2.4.1 b')],
    },
    {
      type: 'p',
      text: 'With one practice hour instead of three, a team has far less time to find a set-up and to learn how the tyres behave. Mistakes made on Friday are harder to undo.',
    },

    { type: 'h2', id: 'sprint-qualifying', text: 'Sprint Qualifying' },
    {
      type: 'table',
      caption: 'The three parts, for a field of 22 cars',
      head: ['Part', 'Length', 'Eliminated at the end'],
      rows: [
        ['SQ1', '12 minutes', '6'],
        ['SQ2', '10 minutes', '6'],
        ['SQ3', '8 minutes', 'None: the last ten fight for pole'],
      ],
      refs: [B('B2.2.2')],
    },
    {
      type: 'rule',
      text: 'There are seven-minute breaks between the parts, and times are wiped before each new one.',
      refs: [B('B2.2.2')],
    },
    {
      type: 'rule',
      text: 'The tyres are prescribed: at most one set in SQ1 and in SQ2, which must be a new medium, and at most one set in SQ3, which must be a soft.',
      refs: [B('B6.3.9 a')],
    },

    { type: 'h2', id: 'the-race', text: 'The Sprint itself' },
    {
      type: 'rule',
      text: 'The Sprint is the least number of complete laps that exceeds 100 km.',
      refs: [B('B2.3.2')],
    },
    {
      type: 'rule',
      text: 'It has a one-hour limit. If it is suspended, the stoppage is added, up to a total of one and a half hours.',
      refs: [B('B2.3.3')],
    },
    {
      type: 'rule',
      text: 'The first eight score 8, 7, 6, 5, 4, 3, 2 and 1 points. No points are given if the leader did not complete half of the scheduled distance.',
      refs: [A('A2.2.2')],
    },
    {
      type: 'rule',
      text: 'The Sprint grid comes from Sprint Qualifying, with grid penalties applied. Its result does not set the grid for the Grand Prix: that comes from Qualifying.',
      refs: [B('B2.3.4'), B('B2.4.1')],
    },

    { type: 'h2', id: 'parc-ferme', text: 'Two spells of parc fermé' },
    {
      type: 'rule',
      text: 'A car is under parc fermé from leaving the pit lane in Sprint Qualifying until the Sprint starts, and again from leaving the pit lane in Qualifying until the Grand Prix starts.',
      refs: [B('B3.5.1')],
    },
    {
      type: 'p',
      text: 'The gap between those two spells matters: after the Sprint and before Qualifying a team may change the set-up.',
    },
    { type: 'link', to: '/learn/parc-ferme-before-race', text: 'What parc fermé allows →' },
    {
      type: 'detail',
      summary: 'Technical detail: penalties and breaches',
      blocks: [
        {
          type: 'rule',
          text: 'A grid penalty for an incident in Sprint Qualifying is served in the Sprint, not in the Grand Prix.',
          refs: [B('B1.9.4 b')],
        },
        {
          type: 'rule',
          text: 'Breaking parc fermé before the Sprint means starting the Sprint from the pit lane. Breaking it after Qualifying has started means starting the Grand Prix from the pit lane.',
          refs: [B('B3.5.3 b')],
        },
      ],
    },
  ],
};
