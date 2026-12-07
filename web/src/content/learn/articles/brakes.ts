import type { Article, Ref } from '../types';

const C = (article: string): Ref => ({ doc: 'sec-c', article });

export const brakes: Article = {
  slug: 'brakes',
  title: 'Brakes: one pedal, two circuits',
  summary: 'What an F1 braking system must have, how large the discs may be, why the rear brakes are partly computer controlled and what is forbidden.',
  topic: 'cars',
  level: 'intermediate',
  minutes: 5,
  checked: '2026-12-07',
  edition: '2026 regulations (Section C, Issue 21)',
  keywords: ['brakes', 'braking', 'brake discs', 'caliper', 'brake balance', 'brake by wire', 'rear brake', 'locking', 'friction'],
  related: ['driver-aids', 'power-unit-and-energy', 'parc-ferme-before-race'],
  blocks: [
    { type: 'h2', id: 'layout', text: 'The layout' },
    {
      type: 'rule',
      text: 'One pedal works two master cylinders, one circuit for the front wheels and one for the rear. If one circuit fails, the pedal still operates the other.',
      refs: [C('C11.1.1')],
    },
    {
      type: 'table',
      caption: 'Discs and callipers',
      head: ['Part', 'Limit'],
      rows: [
        ['Front disc diameter', '325 to 345 mm'],
        ['Rear disc diameter', '260 to 280 mm'],
        ['Disc thickness', 'No more than 34 mm'],
        ['Cooling holes', 'At least 2.5 mm across'],
        ['Callipers', 'One per wheel, aluminium, one to four pairs of pistons'],
      ],
      refs: [C('C11.2'), C('C11.3')],
    },

    { type: 'h2', id: 'rear', text: 'The computer on the rear axle' },
    {
      type: 'rule',
      text: 'The rear pressure may be supplied by a powered control system run by the car’s control electronics. It may not exceed 1.2 times the pressure the driver is generating, and the pedal must still work the rear brakes if it is disabled.',
      refs: [C('C11.6')],
    },
    {
      type: 'p',
      text: 'The reason is the hybrid system. Under braking the electric motor on the rear axle recovers energy, which also slows the car, and the amount it takes changes from moment to moment. The control system adjusts the friction brakes so that the total stays predictable for the driver.',
    },
    { type: 'link', to: '/learn/power-unit-and-energy', text: 'The power unit and the energy it recovers' },

    { type: 'h2', id: 'forbidden', text: 'What is forbidden' },
    {
      type: 'list',
      items: [
        'Stopping the wheels from locking: there are no anti-lock brakes (C11.4.1).',
        'Braking one wheel of an axle harder than the other on purpose (C11.1.2).',
        'Raising calliper pressure above what the driver applies, except through the rear system (C11.4.2).',
        'Liquid cooling of the brakes (C11.5).',
        'Pre-set changes on track: any change must come from the driver or the rear control system (C11.1.4).',
      ],
    },
    {
      type: 'rule',
      text: 'The rear brakes must be able to produce at least 2,500 Nm of torque at each rear wheel without any help from the power unit, so the car can stop even with no electrical braking.',
      refs: [C('C11.1.1')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: standard supply and set-up lock',
      blocks: [
        {
          type: 'rule',
          text: 'Discs, pads, callipers, master cylinders and the rear brake control system are classed as open source components: their design is made available to all teams.',
          refs: [C('C11.7'), C('C17.5.1')],
        },
        {
          type: 'p',
          text: 'Once qualifying starts the car is under parc fermé. Brake friction material may still be removed, measured and refitted, and the system may be bled, but the parts cannot be swapped freely.',
        },
        { type: 'link', to: '/learn/parc-ferme-before-race', text: 'What teams may still change after qualifying starts' },
      ],
    },
  ],
};
