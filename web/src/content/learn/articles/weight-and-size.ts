import type { Article, Ref } from '../types';

const C = (article: string): Ref => ({ doc: 'sec-c', article });
const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const weightAndSize: Article = {
  slug: 'weight-and-size',
  title: 'How heavy and how big is an F1 car?',
  summary: 'The minimum mass, why it depends on the tyres and the driver, what ballast is for and the largest a 2026 car may be.',
  topic: 'cars',
  level: 'beginner',
  minutes: 5,
  checked: '2026-12-07',
  edition: '2026 regulations (Section C, Issue 21)',
  keywords: ['weight', 'mass', 'minimum weight', '724 kg', '726 kg', 'ballast', 'wheelbase', 'width', 'dimensions', 'heat hazard', 'driver weight', 'underweight'],
  related: ['after-the-race', 'tyres', 'driver-protection'],
  blocks: [
    { type: 'h2', id: 'mass', text: 'The minimum mass' },
    {
      type: 'rule',
      text: 'The mass that is checked is the car with its tyres, plus the driver and the driver ballast, but without fuel.',
      refs: [C('Appendix C1, “Car Mass”')],
    },
    {
      type: 'table',
      caption: 'Minimum mass, before heat adjustments',
      head: ['Session', 'Minimum'],
      rows: [
        ['Qualifying and Sprint Qualifying', '726 kg plus the nominal tyre mass'],
        ['All other sessions', '724 kg plus the nominal tyre mass'],
      ],
      refs: [C('C4.1')],
    },
    {
      type: 'rule',
      text: 'The nominal tyre mass is measured by the tyre supplier from samples of new dry tyres and published before the season, so the tyre part of the limit is the same for every team.',
      refs: [C('C4.7')],
    },
    {
      type: 'rule',
      text: 'A car may be disqualified if it is under the limit when weighed, unless the shortfall comes from a part lost by accident.',
      refs: [B('B3.2.3')],
    },
    {
      type: 'p',
      text: 'Mass costs lap time everywhere: in acceleration, braking and cornering. Teams therefore build as light as they can and then add ballast where they want it.',
    },

    { type: 'h2', id: 'ballast', text: 'The driver and the ballast' },
    {
      type: 'rule',
      text: 'The driver’s reference mass plus any driver ballast must be at least 82 kg. That ballast sits by the cockpit, is fixed to the survival cell, sealed by the FIA and may do nothing else.',
      refs: [C('C4.5.2'), C('C4.3.2')],
    },
    {
      type: 'callout',
      tone: 'tip',
      title: 'Why this matters for tall drivers',
      text: 'A lighter driver cannot turn the saving into ballast placed wherever the team likes: the difference up to 82 kg has to sit at the cockpit. This removes much of the advantage of being very light.',
    },
    {
      type: 'rule',
      text: 'In qualifying sessions the front axle must carry at least 44 % of the minimum mass and the rear axle at least 54 %.',
      refs: [C('C4.2')],
    },
    {
      type: 'rule',
      text: 'During a race or Sprint nothing may be added to the car except compressed gases, and a replacement part may not be heavier than the one it replaces.',
      refs: [C('C4.4')],
    },

    { type: 'h2', id: 'size', text: 'The largest it may be' },
    {
      type: 'table',
      caption: 'Fundamental limits',
      head: ['Measure', 'Limit'],
      rows: [
        ['Width, apart from tyres, rims and parts on the rims', 'No part more than 950 mm from the centre line (1.9 m in all)'],
        ['Wheelbase', 'No more than 3,400 mm'],
        ['Driven wheels', 'Rear wheels only'],
      ],
      refs: [C('C2.3.1'), C('C2.3.3'), C('C9.1.1')],
    },

    { type: 'h2', id: 'heat', text: 'When it is very hot' },
    {
      type: 'rule',
      text: 'When a heat hazard is declared for a session, the minimum mass rises by 5 kg to cover the driver’s cooling equipment. Other sessions of the same event get 2 kg.',
      refs: [C('C4.1'), C('C4.6')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: how ballast is secured',
      blocks: [
        {
          type: 'rule',
          text: 'Ballast must need tools to remove, must not move, and the FIA must be able to seal it.',
          refs: [C('C4.3.1')],
        },
        {
          type: 'rule',
          text: 'Teams show by calculation that ballast in the cockpit would stay in place under 100 g, even with one of its fixings removed.',
          refs: [C('C4.3.1')],
        },
        {
          type: 'rule',
          text: 'Driver ballast must be denser than 7,500 kg per cubic metre, which in practice means heavy metal.',
          refs: [C('C4.3.2 d')],
        },
      ],
    },
  ],
};
