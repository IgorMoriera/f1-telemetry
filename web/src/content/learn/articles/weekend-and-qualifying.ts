import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const weekendAndQualifying: Article = {
  slug: 'weekend-and-qualifying',
  title: 'The race weekend: practice, qualifying, sprints and the starting grid',
  summary: 'How a Grand Prix weekend is laid out, how qualifying knocks cars out in three rounds, what happens when two drivers set the same time, and how grid penalties move everybody.',
  topic: 'races',
  level: 'beginner',
  minutes: 9,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09)',
  keywords: ['weekend', 'practice', 'qualifying', 'q1', 'q2', 'q3', 'sprint', 'grid', 'penalty', 'tie', 'pole', '107%', 'elimination'],
  related: ['race-distance', 'stewards-and-penalties', 'after-the-race'],
  blocks: [
    { type: 'h2', id: 'two-formats', text: 'Two kinds of weekend' },
    {
      type: 'p',
      text: 'The regulations call them the Standard Format and the Alternative Format weekend. The alternative one is what fans call a sprint weekend. Both end with the Grand Prix on the third day of track running.',
    },
    {
      type: 'rule',
      text: 'Standard weekend: two one-hour practice sessions on day one (FP1, FP2); a third hour (FP3) on day two, at least 18 hours after FP2; then qualifying two to three hours after FP3; the Race on day three.',
      refs: [B('B2.1.1'), B('B2.4.1 a'), B('B2.5.1')],
    },
    {
      type: 'rule',
      text: 'Sprint weekend: one hour of practice (FP1) and then Sprint Qualifying on the first day, 2.5 to 3.5 hours after FP1; the Sprint on day two; qualifying for the Race 3 to 4 hours after the Sprint; the Race on day three.',
      refs: [B('B2.1.2'), B('B2.2.1'), B('B2.3.1'), B('B2.4.1 b')],
    },
    { type: 'anim', id: 'weekend', caption: 'Compare the two weekend layouts, then watch qualifying cut the field from 22 to 16 to 10 and see how a penalty reshuffles the grid.' },

    { type: 'h2', id: 'qualifying', text: 'Qualifying: three rounds, six knocked out each time' },
    {
      type: 'rule',
      text: 'Q1 lasts 18 minutes with every car on track; at the end the slowest six are out. After a 7-minute break Q2 lasts 15 minutes with the remaining 16; the slowest six are out again. After another 7-minute break Q3 lasts 13 minutes with the last 10 cars. The times of the cars that survive a round are deleted, so every round starts from scratch.',
      refs: [B('B2.4.2')],
    },
    {
      type: 'rule',
      text: 'Sprint Qualifying is the same idea but shorter: 12 minutes for SQ1, 10 for SQ2 and 8 for SQ3, with the same knock-out of six cars.',
      refs: [B('B2.2.2')],
    },
    {
      type: 'rule',
      text: 'These numbers are written for a 22-car field. With 20 cars, 5 are eliminated after Q1 and 5 after Q2; with 24 cars, 7 and 7. Q3 is always 10 cars.',
      refs: [B('B2.4.2'), B('B2.4.3')],
    },
    {
      type: 'p',
      text: 'The animation uses the same formula as the regulation’s examples: (cars − 10) ÷ 2 cars go out in each of the first two rounds.',
    },

    { type: 'h2', id: 'ties-and-gaps', text: 'What if drivers are tied, or do not set a time?' },
    {
      type: 'rule',
      text: 'If several drivers set an identical time in a qualifying round, the one who set it first is ranked ahead of the others.',
      refs: [B('B2.4.3 a (iv)')],
    },
    {
      type: 'rule',
      text: 'The top 10 places go to the Q3 drivers in order of their best Q3 time; places 11 to 16 to the Q2 drop-outs by their Q2 time; places 17 to 22 to the Q1 drop-outs by their Q1 time.',
      refs: [B('B2.4.3 a')],
    },
    {
      type: 'rule',
      text: 'Several drivers with no time in Q2 or Q3 are ordered in three groups: first those who started a flying lap, then those who did not start one, then those who never left the pits. Within each group the order from the previous round is kept.',
      refs: [B('B2.4.3 a (v)')],
    },
    {
      type: 'rule',
      text: 'A driver eliminated in Q1 whose best lap was slower than 107 % of the fastest Q1 time is unclassified, unless the track was declared wet. A driver with no Q1 time, with all times deleted, or who is disqualified is unclassified too. The Stewards decide whether such drivers may still start.',
      refs: [B('B2.4.3 b')],
    },

    { type: 'h2', id: 'grid', text: 'From qualifying result to starting grid' },
    {
      type: 'p',
      text: 'The starting grid is the qualifying order, adjusted for penalties. The regulation gives an exact step-by-step algorithm, so two people always get the same grid from the same inputs.',
    },
    {
      type: 'rule',
      text: 'A penalised driver (15 or fewer cumulative unserved penalty places) gets a temporary slot equal to the qualifying position plus the penalty. If several drivers share a temporary slot, the slowest keeps it and the others take the slots just ahead. The unpenalised drivers then fill the free slots in qualifying order, and any penalised driver whose slot was beyond the end of the grid moves up to fill what is left.',
      refs: [B('B2.5.4 b (i)'), B('B2.5.4 b (ii)'), B('B2.5.4 b (iii)')],
    },
    {
      type: 'rule',
      text: 'A driver with more than 15 cumulative unserved grid-place penalties in the previous twelve months starts behind every other classified driver. Unclassified drivers allowed to start are placed after all the classified ones.',
      refs: [B('B2.5.4 b (iv)'), B('B2.5.4 b (v)')],
    },
    {
      type: 'rule',
      text: 'The provisional grid is published at least two hours before the formation lap and the final grid one hour before it. A team must tell the Stewards that a car cannot start no later than 1¼ hours before the formation lap; the grid is then closed up. A car withdrawn after that time leaves its grid slot empty.',
      refs: [B('B2.5.4 c')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: when qualifying does not take place',
      blocks: [
        {
          type: 'p',
          text: 'If qualifying cannot take place and the Stewards agree, the Race grid is built the same way from the Drivers’ Championship standings, with every driver treated as classified. If neither method can be applied, the grid is at the sole discretion of the Stewards (B2.5.4 a). The same applies to the Sprint grid, using Sprint Qualifying (B2.3.4).',
        },
        {
          type: 'p',
          text: 'Drivers unclassified in qualifying are ranked by their position in the last lap-time-classified session in which all of them took part (B2.4.3 b). In Sprint Qualifying the reference is FP1 (B2.2.3 b).',
        },
      ],
    },
    { type: 'link', to: '/races', text: 'Open a race and see its qualifying and starting grid →' },
  ],
};
