import type { Article, Ref } from '../types';

const C = (article: string): Ref => ({ doc: 'sec-c', article });

export const driverAids: Article = {
  slug: 'driver-aids',
  title: 'No help allowed: the driver aids F1 forbids',
  summary: 'Traction control, anti-lock brakes, automatic gear changes and launch helpers are all banned. The wording of each ban, and what the standard control unit does to enforce them.',
  topic: 'cars',
  level: 'intermediate',
  minutes: 5,
  checked: '2026-12-07',
  edition: '2026 regulations (Section C, Issue 21)',
  keywords: ['driver aids', 'traction control', 'abs', 'anti-lock', 'automatic gearbox', 'launch control', 'standard ecu', 'clutch', 'wheelspin', 'software'],
  related: ['gearbox', 'brakes', 'radio-and-telemetry'],
  blocks: [
    { type: 'h2', id: 'banned', text: 'What is banned' },
    {
      type: 'table',
      caption: 'Aids common in road cars and what the F1 rules say',
      head: ['Aid', 'Rule', 'Article'],
      rows: [
        ['Traction control', 'No system may be able to stop the driven wheels spinning under power or make up for too much throttle', 'C9.1.2'],
        ['Wheelspin warning', 'No device may tell the driver that the wheels are starting to spin', 'C9.1.2'],
        ['Anti-lock brakes', 'No brake system may be designed to stop the wheels locking', 'C11.4.1'],
        ['Automatic gear changes', 'Considered a driver aid and not permitted', 'C9.8.1'],
        ['Torque vectoring', 'Nothing may transfer torque from a slower to a faster wheel', 'C9.9.1'],
        ['Active suspension', 'No powered device may alter the suspension, and nothing is adjusted while the car moves', 'C10.2.4, C10.2.5'],
      ],
      refs: [C('C9'), C('C10.2'), C('C11.4')],
    },

    { type: 'h2', id: 'start', text: 'The start' },
    {
      type: 'rule',
      text: 'No system may detect when the race start signal is given.',
      refs: [C('C8.3.1')],
    },
    {
      type: 'rule',
      text: 'After each race start or pit stop, the standard control unit freezes or disables a number of engine and transmission functions for a period.',
      refs: [C('C8.3.2')],
    },
    {
      type: 'rule',
      text: 'The driver controls the clutch with no more than two paddles on the steering wheel. Nothing may help the driver find or hold a point in the travel, or report how much the clutch is slipping.',
      refs: [C('C9.2.1'), C('C9.2.2'), C('C9.2.7')],
    },
    {
      type: 'p',
      text: 'This is why a start is still a skill. The driver has to judge the clutch by feel and the grip by experience, and a poor release can cost several places before the first corner.',
    },
    { type: 'link', to: '/learn/race-start', text: 'The start procedure and what counts as a false start' },

    { type: 'h2', id: 'ecu', text: 'How the bans are enforced' },
    {
      type: 'rule',
      text: 'The power unit, fuel system, transmission, brakes, tyre pressure monitoring and moving bodywork are all controlled by one FIA Standard ECU, running only software the FIA has approved.',
      refs: [C('C8.2.1')],
    },
    {
      type: 'rule',
      text: 'The FIA has unlimited access to the unit’s settings, logged data and live telemetry, before, during and after any session. Only an FIA engineer may clear its memory.',
      refs: [C('C8.4.1')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: pedals, paddles and software versions',
      blocks: [
        {
          type: 'rule',
          text: 'The accelerator pedal is the only way to ask for drive torque, and no feature may help the driver find or hold a position between zero and full.',
          refs: [C('C8.6.4')],
        },
        {
          type: 'rule',
          text: 'Every switch, paddle and pedal goes to its own input on the standard unit, so the logged signals show what the driver actually did.',
          refs: [C('C8.6.2'), C('C8.6.3')],
        },
        {
          type: 'rule',
          text: 'Teams run only software the FIA has homologated, with a cap on how many versions of each application are used in a season: five in 2026 (counted from the fifth event) and 2027, three from 2028.',
          refs: [C('C8.1.7'), C('C8.1.8')],
        },
      ],
    },
  ],
};
