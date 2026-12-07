import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const testing: Article = {
  slug: 'testing',
  title: 'Testing: why a team cannot just go and drive',
  summary: 'Track time outside race weekends is rationed. Pre-season tests, tyre tests, filming days and old cars each have their own limits.',
  topic: 'teams',
  level: 'intermediate',
  minutes: 6,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09)',
  keywords: ['testing', 'pre-season test', 'filming day', 'tpc', 'previous car', 'young driver test', 'post-season test', 'tyre test', 'demonstration'],
  related: ['team-at-the-track', 'drivers-and-reserves', 'changes-for-2027'],
  blocks: [
    { type: 'h2', id: 'current-cars', text: 'Testing a current car' },
    {
      type: 'rule',
      text: 'Testing with a current car is limited to the occasions listed in the regulations. It runs between 09:00 and 19:00 unless agreed otherwise, and normally on circuits in Europe.',
      refs: [B('B11.2.1'), B('B11.2.7')],
    },
    {
      type: 'table',
      caption: 'The collective tests of 2026',
      head: ['Test', 'Length', 'Limit per team'],
      rows: [
        ['Private pre-season test, January', '5 days', '3 days of running, one car a day'],
        ['Two public pre-season tests, from February', '3 days each', 'One car a day'],
        ['Post-season test, at the final circuit', '1 day', 'Two cars: one for next year’s tyres, one for young drivers'],
      ],
      refs: [B('B11.2.7 a'), B('B11.2.7 b'), B('B11.2.7 c')],
    },
    {
      type: 'rule',
      text: 'A young driver at the post-season test must hold an International A licence and have started no more than two World Championship races.',
      refs: [B('B11.2.7 c')],
    },
    {
      type: 'p',
      text: 'For 2027 the approved changes list a single public pre-season test of four days.',
    },
    { type: 'link', to: '/learn/changes-for-2027', text: 'Everything approved for 2027 →' },

    { type: 'h2', id: 'tyres', text: 'Tyre testing and substitute drivers' },
    {
      type: 'rule',
      text: 'There are up to 40 car-days of testing a season for the tyre supplier, organised by the FIA with the teams.',
      refs: [B('B11.2.7 d')],
    },
    {
      type: 'rule',
      text: 'A team replacing a race driver with someone who has not raced in the previous two years gets one extra test day for the newcomer, on a circuit that does not host a race that season.',
      refs: [B('B11.2.7 e')],
    },

    { type: 'h2', id: 'old-cars', text: 'Older cars' },
    {
      type: 'rule',
      text: 'Testing of previous cars is allowed with cars and parts of their period: at most 20 days a year per team, one car a day, on circuits of the highest FIA grades.',
      refs: [B('B11.3.2'), B('B11.3.4'), B('B11.3.5'), B('B11.3.6')],
    },
    {
      type: 'rule',
      text: 'Race drivers may cover at most 1,000 km a year of this running for each team.',
      refs: [B('B11.3.7')],
    },

    { type: 'h2', id: 'filming', text: 'Filming days and demonstrations' },
    {
      type: 'table',
      caption: 'Running a current car for marketing',
      head: ['Activity', 'How many', 'Distance limit', 'Tyres'],
      rows: [
        ['Promotional event (“filming day”)', '2 a year', '200 km, one per day', 'Special tyres made for the purpose'],
        ['Demonstration event', '2 a year, at the FIA’s discretion, plus those of the commercial rights holder', '15 km with a current car', 'Special tyres made for the purpose'],
      ],
      refs: [B('B11.6'), B('B11.7')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: notice, observers and safety',
      blocks: [
        {
          type: 'rule',
          text: 'A team must tell the FIA and the other teams about testing of previous cars, filming days or demonstrations at least seven days ahead, with the car, drivers, dates, purpose and venue. An FIA observer may attend.',
          refs: [B('B11.1.1'), B('B11.1.2')],
        },
        {
          type: 'rule',
          text: 'In a current-car test, a car driven by someone who does not qualify for a Super Licence must run a blue rear light.',
          refs: [B('B11.2.3')],
        },
        {
          type: 'rule',
          text: 'Cars used for tests and filming days must have passed the crash tests of their year and carry the FIA standard control unit.',
          refs: [B('B11.8.1')],
        },
      ],
    },
  ],
};
