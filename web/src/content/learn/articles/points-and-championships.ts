import type { Article, Ref } from '../types';

const A = (article: string): Ref => ({ doc: 'sec-a', article });
const F = (article: string): Ref => ({ doc: 'sec-f', article });

export const pointsAndChampionships: Article = {
  slug: 'points-and-championships',
  title: 'Points, titles and what a championship is worth',
  summary: 'How the 25-18-15 points work (and what changes when a race is cut short), how ties are broken, and what the Constructors’ title really brings a team.',
  topic: 'points',
  level: 'beginner',
  minutes: 8,
  checked: '2026-12-07',
  edition: '2026 regulations (Section A, Issue 03; Section F, Issue 11)',
  keywords: ['points', '25', 'sprint', 'tie', 'countback', 'drivers championship', 'constructors', 'trophy', 'wind tunnel', 'dead heat', 'half points'],
  related: ['race-distance', 'weekend-and-qualifying'],
  blocks: [
    { type: 'h2', id: 'race-points', text: 'Points for a race' },
    {
      type: 'rule',
      text: 'Points go to both championships at once, based on the final race classification. The table used depends on how much of the scheduled distance the leader completed.',
      refs: [A('A2.2.1')],
    },
    {
      type: 'table',
      caption: 'Points by finishing position and share of the race distance completed by the leader.',
      head: ['Position', '2 laps to under 25 %', '25 % to under 50 %', '50 % to under 75 %', '75 % or more'],
      rows: [
        ['1st', '6', '13', '19', '25'],
        ['2nd', '4', '10', '14', '18'],
        ['3rd', '3', '8', '12', '15'],
        ['4th', '2', '6', '10', '12'],
        ['5th', '1', '5', '8', '10'],
        ['6th', '–', '4', '6', '8'],
        ['7th', '–', '3', '4', '6'],
        ['8th', '–', '2', '3', '4'],
        ['9th', '–', '1', '2', '2'],
        ['10th', '–', '–', '1', '1'],
      ],
      refs: [A('A2.2.1')],
    },
    {
      type: 'rule',
      text: 'No points at all are given unless the leader completed at least two consecutive laps without a Safety Car or Virtual Safety Car procedure.',
      refs: [A('A2.2.1')],
    },
    { type: 'anim', id: 'points', caption: 'Try it: slide how much of the race was run, pick a finishing position, and see which column applies. Then compare two drivers on equal points.' },

    { type: 'h2', id: 'sprint-points', text: 'Sprint points and dead heats' },
    {
      type: 'rule',
      text: 'A Sprint pays 8, 7, 6, 5, 4, 3, 2 and 1 points to the first eight. If the leader did not complete 50 % of the scheduled Sprint distance, no points are awarded.',
      refs: [A('A2.2.2')],
    },
    {
      type: 'rule',
      text: 'If cars are tied for the same position, the points of the tied positions are added together and shared equally.',
      refs: [A('A2.2.3')],
    },
    { type: 'p', text: 'Two cars tied for 2nd in a full race would share 18 + 15 = 33 points: 16.5 each.' },

    { type: 'h2', id: 'two-titles', text: 'Two championships' },
    {
      type: 'rule',
      text: 'The Drivers’ title goes to the driver with the most points from all the Competitions that actually took place. The Constructors’ title goes to the team with the most points counting both cars.',
      refs: [A('A2.1.4 a'), A('A2.1.4 b')],
    },
    {
      type: 'rule',
      text: 'If a team that buys its power unit from another manufacturer wins the Constructors’ title, the title is awarded to the team, not to the engine maker.',
      refs: [A('A2.1.4 b')],
    },

    { type: 'h2', id: 'ties', text: 'What happens when points are equal' },
    {
      type: 'rule',
      text: 'Equal points are separated by counting race results: the one with more first places wins; if that is equal, more second places; then third places, and so on. If that still fails, the same count is made with the qualifying results of the season.',
      refs: [A('A2.1.4 c')],
    },
    {
      type: 'p',
      text: 'This is often called “countback”. It is why a driver with one more win beats a driver with the same points and more podium finishes, however many seconds and thirds the other has.',
    },

    { type: 'h2', id: 'what-champions-get', text: 'What the champions receive' },
    {
      type: 'p',
      text: 'The regulations list very little as a “prize”. What they do list is below. Each item is in the rules; anything else (salaries, bonuses, prize money) is private contract and not published.',
    },
    {
      type: 'table',
      head: ['Who', 'What the regulations give', 'Source'],
      rows: [
        ['Drivers’ champion', 'The Drivers’ Championship Trophy, presented at the FIA Prize Giving Ceremony and Gala Dinner, engraved with the name before the next season starts', 'A2.6.2, Appendix A8'],
        ['Drivers’ champion', 'The right to use the number 1 in the next Championship; the previous number is kept reserved for them', 'A2.4.2'],
        ['Constructors’ champion', 'The Constructors’ Trophy, held for a period set by the FIA, after which the team receives a replica to keep', 'A2.6.2, Appendix A8 (5 a)'],
        ['Top three drivers and the winning team', 'A duty rather than a prize: they must attend the gala at their own cost or the team can be fined up to €250,000', 'A2.6.1'],
      ],
      refs: [A('A2.6'), A('A2.4.2'), A('Appendix A8')],
    },
    {
      type: 'callout',
      tone: 'reported',
      title: 'Prize money is not in the regulations',
      text: 'Money paid to teams for their championship position comes from confidential commercial agreements, not from the FIA rules. This site does not quote figures it cannot source to an official document. If you find a press report, treat it as “reported, not official”.',
    },

    { type: 'h2', id: 'why-constructors-matters', text: 'Why the Constructors’ position matters' },
    {
      type: 'p',
      text: 'The regulations do contain one very concrete consequence of the Constructors’ table: the lower a team finishes, the more it is allowed to test its aerodynamics. The wind-tunnel and computer-simulation (CFD) allowances are multiplied by a coefficient that depends on championship position. The champion gets the smallest.',
    },
    {
      type: 'rule',
      text: 'Each team’s restricted aerodynamic testing limits are the base allowance multiplied by a coefficient C: 70 % for 1st in the Constructors’ Championship, rising by 5 points per place to 115 % for 10th or lower, and the same 115 % for a new team. For the first three testing periods the position is the previous year’s final position; for the last three it is the position at the end of the third period.',
      refs: [F('F4.6.1')],
    },
    {
      type: 'table',
      caption: 'Wind-tunnel runs allowed per period for each Constructors’ position (base 320 runs at C = 100 %, rounded up).',
      head: ['Position', 'C', 'Wind-tunnel runs', 'Wind-on hours (base 80)', 'Occupancy hours (base 400)'],
      rows: [
        ['1st', '70 %', '224', '56', '280'],
        ['2nd', '75 %', '240', '60', '300'],
        ['3rd', '80 %', '256', '64', '320'],
        ['4th', '85 %', '272', '68', '340'],
        ['5th', '90 %', '288', '72', '360'],
        ['6th', '95 %', '304', '76', '380'],
        ['7th', '100 %', '320', '80', '400'],
        ['8th', '105 %', '336', '84', '420'],
        ['9th', '110 %', '352', '88', '440'],
        ['10th or lower, or new team', '115 %', '368', '92', '460'],
      ],
      refs: [F('F4.6.1')],
    },
    {
      type: 'p',
      text: 'So winning the title has a built-in price: the following year the champion has the tightest budget of wind-tunnel time and simulation, a deliberate handicap in favour of the teams behind.',
    },
    {
      type: 'detail',
      summary: 'Technical detail: how the table above was computed',
      blocks: [
        {
          type: 'p',
          text: 'Section F article F4.6.1 gives the base limits for C = 100 %: 320 wind-tunnel runs, 80 hours of wind-on time and 400 hours of tunnel occupancy per testing period, 2,000 new 3D aerodynamic test geometries for CFD and 6 MAUh of compute. Each number is multiplied by C and runs and geometries are rounded up to a whole number. The columns here are those products for the tunnel limits.',
        },
        {
          type: 'p',
          text: 'The article also says that if the championship order changes after the third period (for example a race result is revised later), the limits change from the start of the next period, and the FIA may allow over- or under-use to be absorbed later in the year (F4.6.2 and F4.6.3).',
        },
      ],
    },
    { type: 'link', to: '/teams', text: 'See the team scorecards on this site →' },
  ],
};
