import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });
const C = (article: string): Ref => ({ doc: 'sec-c', article });

export const powerUnitAndEnergy: Article = {
  slug: 'power-unit-and-energy',
  title: 'The 2026 engine: a small V6, a big electric motor and an energy budget',
  summary: 'What sits behind the driver, how much fuel and electricity may flow, and why drivers talk about “harvesting” and “running out of battery”.',
  topic: 'cars',
  level: 'intermediate',
  minutes: 8,
  checked: '2026-12-07',
  edition: '2026 regulations (Section C, Issue 21)',
  keywords: ['engine', 'power unit', 'hybrid', 'v6', 'turbo', 'mgu-k', 'ers', 'battery', 'energy store', 'recharge', 'harvest', 'fuel', 'sustainable fuel', 'horsepower', 'kw'],
  related: ['overtaking-and-active-aero', 'engine-parts-and-grid-penalties'],
  blocks: [
    { type: 'h2', id: 'hardware', text: 'What is allowed to push the car' },
    {
      type: 'rule',
      text: 'Only two things may propel the car or recover energy: the combustion engine and the electric motor-generator called the ERS-K.',
      refs: [C('C5.2.1')],
    },
    {
      type: 'rule',
      text: 'The engine is a four-stroke V6 of 1.6 litres, with the two banks of cylinders at 90 degrees and two intake and two exhaust valves per cylinder.',
      refs: [C('C5.1.1'), C('C5.1.2'), C('C5.1.3'), C('C5.1.4')],
    },
    {
      type: 'rule',
      text: 'The fuel must be an Advanced Sustainable fuel: made only from certified sustainable components, with a minimum saving in greenhouse-gas emissions compared with fossil petrol.',
      refs: [C('C16.1.2')],
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'What changed from 2025',
      text: 'The hybrid engines of 2014 to 2025 also had a motor on the turbocharger shaft, known as the MGU-H. It is not part of the 2026 design, and the electric share of the power is much larger than before.',
    },

    { type: 'h2', id: 'fuel', text: 'The limit on fuel is a limit on energy' },
    {
      type: 'rule',
      text: 'Fuel energy may flow into the engine at no more than 3,000 MJ per hour. Below 10,500 rpm the limit is lower and follows the formula 0.27 × rpm + 165.',
      refs: [C('C5.2.3'), C('C5.2.4')],
    },
    {
      type: 'p',
      text: 'In other units, 3,000 MJ per hour is about 833 kW of chemical energy arriving every second. Only part of it becomes power at the wheels, and how much is the engineering contest: the rules cap the fuel, not the horsepower of the engine.',
    },

    { type: 'h2', id: 'electric', text: 'The electric side' },
    {
      type: 'table',
      caption: 'The main electrical limits',
      head: ['Limit', 'Value'],
      rows: [
        ['Electric power of the ERS-K', '350 kW at most'],
        ['Torque of the motor', '500 Nm at most'],
        ['Usable window of the battery while on track', '4 MJ'],
        ['Energy recovered per lap', '8.5 MJ at most (see below)'],
      ],
      refs: [C('C5.2.7'), C('C5.2.9'), C('C5.2.10'), C('C5.2.11')],
    },
    {
      type: 'p',
      text: 'A quick sum shows why energy management matters. At the full 350 kW, a 4 MJ window is used up in a little over 11 seconds. A lap can recover more than the window holds, but only if the car keeps emptying and refilling it: spending on the straights, recovering under braking and at part throttle.',
    },
    {
      type: 'rule',
      text: 'The more speed a car has, the less electric power it may use to push itself. Outside Overtake, the allowance starts to fall above 290 km/h and reaches zero at 345 km/h.',
      refs: [C('C5.2.8 i')],
    },
    { type: 'link', to: '/learn/overtaking-and-active-aero', text: 'How the Overtake button changes that curve →' },

    { type: 'h2', id: 'recharge', text: 'Recharge: how much may come back each lap' },
    {
      type: 'rule',
      text: 'The general limit is 8.5 MJ per lap. The FIA may cut it to 7 MJ at circuits where braking and part-throttle running cannot realistically recover more.',
      refs: [C('C5.2.10'), C('C5.2.10 i')],
    },
    {
      type: 'rule',
      text: 'For qualifying sessions the FIA may lower it further, to no less than 4 MJ, at no more than 12 events in a season, with at most four of those below 5 MJ.',
      refs: [C('C5.2.10 ii'), B('B7.2.1 c')],
    },
    {
      type: 'p',
      text: 'This is the reason a driver may slow down before a braking point in qualifying, or lift early on a straight: sometimes the quickest lap is the one that collects energy in the cheapest places and spends it where it buys the most time.',
    },
    { type: 'link', to: '/analysis', text: 'Look for lifts before braking points in the throttle traces →' },

    {
      type: 'detail',
      summary: 'Technical detail: starts, oil and how the FIA checks the numbers',
      blocks: [
        {
          type: 'rule',
          text: 'At a standing start the electric motor may only push once the car has reached 50 km/h, with narrow exceptions managed by the FIA Standard ECU, such as stall prevention. On the grid before the start it may only charge.',
          refs: [C('C5.2.12'), C('C5.2.19')],
        },
        {
          type: 'rule',
          text: 'Engine oil consumption may never exceed 0.30 litres per 100 km in normal operating conditions.',
          refs: [C('C5.1.13')],
        },
        {
          type: 'rule',
          text: 'Every car carries two electrical sensors, one on the battery and one on the motor’s control unit, so that all energy flowing through the high-voltage system can be measured.',
          refs: [C('C5.2.14')],
        },
        {
          type: 'rule',
          text: 'No external charger of any kind may be connected to the battery while the car is in the pit lane.',
          refs: [C('C5.2.20')],
        },
      ],
    },
  ],
};
