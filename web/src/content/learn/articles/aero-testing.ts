import type { Article, Ref } from '../types';

const F = (article: string): Ref => ({ doc: 'sec-f', article });

export const aeroTesting: Article = {
  slug: 'aero-testing',
  title: 'Wind tunnels and simulations: how aerodynamic testing is rationed',
  summary: 'One tunnel per team, a model no larger than 60 %, six testing periods a year and a tenfold penalty for going over the limit.',
  topic: 'teams',
  level: 'intermediate',
  minutes: 5,
  checked: '2026-12-07',
  edition: '2026 regulations (Section F, Issue 11)',
  keywords: ['wind tunnel', 'cfd', 'aerodynamic testing', 'atr', 'simulation', 'scale model', 'testing periods', 'development'],
  related: ['points-and-championships', 'flexible-wings', 'cost-cap'],
  blocks: [
    { type: 'h2', id: 'what', text: 'What is rationed' },
    {
      type: 'rule',
      text: 'Restricted testing covers any wind tunnel test or computer simulation of a car or part of it that measures or infers forces, pressures or airflow. Work done for a team by others counts against the same limits.',
      refs: [F('F4.1.2'), F('F4.2.6')],
    },
    {
      type: 'p',
      text: 'Money is not the only thing a team can run out of. Even a team well inside the cost cap has only so many attempts to try an idea, so it has to choose which ideas deserve them.',
    },
    { type: 'link', to: '/learn/points-and-championships', text: 'How championship position sets each team’s allowance' },

    { type: 'h2', id: 'tunnel', text: 'In the wind tunnel' },
    {
      type: 'rule',
      text: 'Each team may nominate only one wind tunnel in any twelve months.',
      refs: [F('F4.2.1')],
    },
    {
      type: 'table',
      caption: 'Limits on the test itself',
      head: ['Limit', 'Value'],
      rows: [
        ['Model size', 'No more than 60 % of full size'],
        ['Air speed', 'No more than 50 m/s (180 km/h)'],
        ['Shifts of occupancy', 'No more than two a day'],
        ['Models', 'Two at most, with one change in 24 hours'],
        ['Test fluid', 'Air at atmospheric pressure only'],
      ],
      refs: [F('F4.2.4'), F('F4.3.1'), F('F4.3.2'), F('F4.3.3')],
    },
    {
      type: 'rule',
      text: 'A run starts each time the air speed rises above 5 m/s. The model must then stay fixed and unmodified until the speed is back below 1 m/s.',
      refs: [F('F4.2.2 a'), F('F4.2.2 b')],
    },

    { type: 'h2', id: 'periods', text: 'The calendar and the penalty' },
    {
      type: 'rule',
      text: 'The year is split into six testing periods with no gaps between them. The fourth is longer because it contains the summer shutdown. Teams report each period within 14 days of its end.',
      refs: [F('F4.1.4'), F('F4.6.4')],
    },
    {
      type: 'rule',
      text: 'A team that exceeds a limit has later allowances cut by at least ten times the excess. The regulation’s own example: 325 runs against a maximum of 320 leaves 270 for the next period.',
      refs: [F('F4.6.10')],
    },

    { type: 'h2', id: 'free', text: 'What does not count' },
    {
      type: 'list',
      items: [
        'Testing on a real car at a race weekend or official track test (F4.5.1).',
        'Tunnel work only on engine heat exchangers, with no measurement of aerodynamic force (F4.5.2).',
        'Tunnel work only on brakes, wheels and tyres, or to calibrate pressure instruments, if it teaches nothing about bodywork (F4.5.4).',
      ],
    },
    {
      type: 'detail',
      summary: 'Technical detail: records and inspections',
      blocks: [
        {
          type: 'rule',
          text: 'Time-stamped images of each tunnel run must be kept, clear enough to check for example whether the wings were fitted.',
          refs: [F('F4.6.5')],
        },
        {
          type: 'rule',
          text: 'The surface mesh of each restricted simulation is stored for at least 24 months, unless the FIA agrees to earlier deletion.',
          refs: [F('F4.6.7')],
        },
        {
          type: 'rule',
          text: 'The FIA arranges independent inspections of tunnel and simulation work to make sure the limits are applied the same way by everyone.',
          refs: [F('F4.6.9')],
        },
      ],
    },
  ],
};
