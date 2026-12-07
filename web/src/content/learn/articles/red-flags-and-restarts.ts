import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const redFlagsAndRestarts: Article = {
  slug: 'red-flags-and-restarts',
  title: 'Red flag: the stoppage, the work allowed and the restart',
  summary: 'What happens from the moment a race is stopped: where the cars wait, what mechanics may touch, how the order is decided and the two ways of getting going again.',
  topic: 'rules',
  level: 'intermediate',
  minutes: 7,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09)',
  keywords: ['red flag', 'suspension', 'restart', 'resumption', 'standing restart', 'rolling restart', 'fast lane', 'repairs', 'free pit stop'],
  related: ['flags-and-safety-car', 'safety-car-in-detail', 'tyres'],
  blocks: [
    { type: 'h2', id: 'stop', text: 'The moment of the red flag' },
    {
      type: 'rule',
      text: 'Overtaking is forbidden and the pit exit closes. Every car drives slowly into the pit lane and queues in the fast lane in the order of arrival, the first one at the pit exit.',
      refs: [B('B5.14.2 a'), B('B5.14.2 b')],
    },
    {
      type: 'rule',
      text: 'If the pit entry has to be closed for safety, the cars go to the starting grid instead, and everything that would happen in the pit lane happens there.',
      refs: [B('B5.14.2 b')],
    },
    {
      type: 'rule',
      text: 'The clock keeps running. If the race cannot be resumed, the result is taken at the end of the penultimate lap before the one on which the red flag was given.',
      refs: [B('B5.14.2')],
    },
    {
      type: 'p',
      text: 'In numbers: a red flag on lap 30 with no restart gives the order at the end of lap 28.',
    },

    { type: 'h2', id: 'work', text: 'What may be done to the car' },
    {
      type: 'rule',
      text: 'Once a car has stopped in the fast lane it may be worked on, but only on a closed list of jobs, and the work must not delay the restart.',
      refs: [B('B5.14.4 a')],
    },
    {
      type: 'list',
      items: [
        'Starting the engine and selecting gears.',
        'Adding compressed gases.',
        'Fitting or removing cooling and heating devices.',
        'Changing the brake and radiator ducts.',
        'Changes for driver comfort.',
        '**Changing wheels and tyres.**',
        'Repairing genuine accident damage.',
        'Adjusting the front wing by the manual adjuster, without adding or replacing parts.',
        'Refilling the driver cooling system when a Heat Hazard is in force.',
      ],
    },
    {
      type: 'p',
      text: 'This list is why a red flag can reshuffle a race. A driver who has not stopped yet gets fresh tyres without losing time to the rest, and a damaged car may be repaired.',
    },
    {
      type: 'rule',
      text: 'A car moved out of the fast lane during the stoppage, other than at the FIA’s request, goes to the back of the queue.',
      refs: [B('B5.14.4 c')],
    },

    { type: 'h2', id: 'order', text: 'Who restarts where' },
    {
      type: 'rule',
      text: 'The order is the one at the last point where the position of every car could be determined, not necessarily the order in which they reached the pit lane.',
      refs: [B('B5.15.1 b')],
    },
    {
      type: 'rule',
      text: 'Cars that were in their garage, or were moved from the fast lane, join at the back of the queue.',
      refs: [B('B5.15.1')],
    },
    {
      type: 'rule',
      text: 'At least ten minutes’ notice of the restart time is given. Two minutes before it, lapped cars, and any between the Safety Car and the leader, may be sent out for an extra lap to rejoin the queue.',
      refs: [B('B5.15.2'), B('B5.15.2 c')],
    },

    { type: 'h2', id: 'restart', text: 'Standing or rolling' },
    {
      type: 'rule',
      text: 'The cars first leave the pit lane behind the Safety Car, and those laps count as race laps. When conditions allow, the Race Director chooses the type of restart.',
      refs: [B('B5.15.2 f'), B('B5.15.2 g')],
    },
    {
      type: 'table',
      caption: 'The two kinds of restart',
      head: ['Restart', 'What the drivers see', 'How it begins'],
      rows: [
        ['Standing', 'Light panels show “SS”', 'The Safety Car pits, the field takes grid positions and the normal five-light start follows'],
        ['Rolling', 'Light panels show “RS”', 'The Safety Car pits, the leader sets the pace, and nobody may run alongside the car ahead until the restart'],
      ],
      refs: [B('B5.15.4'), B('B5.15.5')],
    },
    { type: 'link', to: '/learn/race-start', text: 'How the five-light start works →' },

    {
      type: 'detail',
      summary: 'Technical detail: tyres and wheels at the restart',
      blocks: [
        {
          type: 'rule',
          text: 'At the 5-minute signal all wheels must be fitted and tyre blankets disconnected. A car without its wheels on, or with a wheel changed after that and before leaving the pit lane, gets a stop-and-go penalty.',
          refs: [B('B5.15.2 b')],
        },
        {
          type: 'rule',
          text: 'If the Race Director considers it necessary, wet tyres are made compulsory at the 10-minute signal.',
          refs: [B('B5.15.2 a')],
        },
        {
          type: 'rule',
          text: 'A car still being touched or connected after the 15-second signal must pit after the Safety Car laps and rejoin from the pit lane.',
          refs: [B('B5.15.2 e')],
        },
      ],
    },
  ],
};
