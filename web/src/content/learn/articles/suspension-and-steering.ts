import type { Article, Ref } from '../types';

const C = (article: string): Ref => ({ doc: 'sec-c', article });

export const suspensionAndSteering: Article = {
  slug: 'suspension-and-steering',
  title: 'Suspension, steering and wheels',
  summary: 'Springs and dampers only, no active systems, steering on the front wheels, one nut per wheel and tight rules on how tyres may be warmed.',
  topic: 'cars',
  level: 'intermediate',
  minutes: 6,
  checked: '2026-12-07',
  edition: '2026 regulations (Section C, Issue 21)',
  keywords: ['suspension', 'steering', 'wheels', 'wheel nut', 'dampers', 'springs', 'mass damper', 'active suspension', 'ride height', 'tyre blankets', 'power steering', 'wheel tethers'],
  related: ['tyres', 'pit-lane', 'driver-aids'],
  blocks: [
    { type: 'h2', id: 'passive', text: 'A passive suspension' },
    {
      type: 'rule',
      text: 'No powered device may alter the suspension or its performance, and nothing may be adjusted while the car is moving.',
      refs: [C('C10.2.4'), C('C10.2.5')],
    },
    {
      type: 'rule',
      text: 'The only suspension elements allowed are springs and dampers. Springs that use a fluid medium are not permitted.',
      refs: [C('C10.4.3')],
    },
    {
      type: 'list',
      items: [
        'Mass dampers and inerters, which respond to acceleration (C10.2.6 a and h).',
        'Any link between the suspension and the brakes or steering (C10.2.6 b).',
        'Self-levelling or any other ride height control (C10.2.6 c).',
        'Switches or valves that change the suspension between different states (C10.2.6 g).',
        'Front and rear suspension that affect each other (C10.2.2).',
      ],
    },
    {
      type: 'p',
      text: 'The downforce made under the car depends strongly on how high it rides. With no system allowed to manage that height, it has to be handled by springs, dampers and geometry, and the set-up for one circuit can be poor at another.',
    },

    { type: 'h2', id: 'steering', text: 'Steering' },
    {
      type: 'rule',
      text: 'Only the front wheels steer, from a single steering wheel. Power assistance may not be electronically controlled or electrically powered, and may do nothing except reduce the effort needed.',
      refs: [C('C10.5.1'), C('C10.5.2'), C('C10.5.3')],
    },

    { type: 'h2', id: 'wheels', text: 'Wheels and wheel nuts' },
    {
      type: 'rule',
      text: 'Each wheel is held by a single fastener. Cars must have a two-stage device that keeps the wheel on if the fastener comes loose, and that lets the mechanic see when it has been fitted wrongly.',
      refs: [C('C10.9.1'), C('C10.9.3'), C('C10.9.5')],
    },
    {
      type: 'rule',
      text: 'Flexible tethers must also be fitted to stop a wheel leaving the car if all the suspension arms holding it fail.',
      refs: [C('C10.3.8')],
    },
    {
      type: 'rule',
      text: 'In qualifying and races the tools that fit and remove wheel nuts, other than manual torque wrenches, may be powered only by compressed air, nitrogen or electricity, and any sensors on them may only act passively.',
      refs: [C('C10.9.2')],
    },
    { type: 'link', to: '/learn/pit-lane', text: 'The pit stop and unsafe release' },

    { type: 'h2', id: 'heat', text: 'Keeping tyres warm' },
    {
      type: 'rule',
      text: 'The only heating allowed is by approved tyre blankets, apart from driving the car. Blankets heat the outer surface of the tyre with electrical elements, in no more than three controlled zones.',
      refs: [C('C10.8.3 d'), C('C10.8.4')],
    },
    {
      type: 'rule',
      text: 'Tyres may be filled only with air or nitrogen, may not be dried to remove moisture, and may not be cut, grooved or treated with solvents.',
      refs: [C('C10.8.1 a'), C('C10.8.3 a'), C('C10.8.3 b')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: arms, rockers and records',
      blocks: [
        {
          type: 'rule',
          text: 'Each upright is joined to the car by exactly six suspension members, and each wheel works its springs and dampers through a single rocker.',
          refs: [C('C10.3.2'), C('C10.4.1')],
        },
        {
          type: 'rule',
          text: 'No rear suspension member may be attached to the power unit.',
          refs: [C('C10.3.10')],
        },
        {
          type: 'rule',
          text: 'Tyre blankets must keep a downloadable record of their last 96 hours of operation, including the power used.',
          refs: [C('C10.8.4 e')],
        },
      ],
    },
  ],
};
