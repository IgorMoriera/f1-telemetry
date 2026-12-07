import type { Article, Ref } from '../types';

const C = (article: string): Ref => ({ doc: 'sec-c', article });

export const flexibleWings: Article = {
  slug: 'flexible-wings',
  title: 'Flexible wings: how the FIA tests for bending bodywork',
  summary: 'Bodywork must be rigid, yet everything bends a little. The load tests that set how much, and why a wing that bends at speed is worth chasing.',
  topic: 'cars',
  level: 'intermediate',
  minutes: 5,
  checked: '2026-12-07',
  edition: '2026 regulations (Section C, Issue 21)',
  keywords: ['flexible wings', 'flexi wing', 'aero', 'aerodynamics', 'deflection', 'load test', 'front wing', 'rear wing', 'floor', 'rigid', 'downforce'],
  related: ['overtaking-and-active-aero', 'after-the-race', 'stewards-and-penalties'],
  blocks: [
    { type: 'h2', id: 'rigid', text: 'The rule: rigid and still' },
    {
      type: 'rule',
      text: 'Apart from the driver-adjustable wing elements when they are deployed, and a few listed seals and parts, all bodywork must be rigidly built, must not move relative to its reference and must present a solid, continuous surface.',
      refs: [C('C3.2.2')],
    },
    {
      type: 'rule',
      text: 'Anything designed to bridge the gap between the car and the ground is strictly prohibited.',
      refs: [C('C3.2.2')],
    },
    {
      type: 'p',
      text: 'No real structure is perfectly rigid. A wing that flattens as speed rises would shed drag on the straight and recover its shape for the corners, which is why teams are tempted to design the bending in.',
    },

    { type: 'h2', id: 'tests', text: 'The tests' },
    {
      type: 'rule',
      text: 'A part that passes the load test written for it is treated as rigid enough for the deflection tested.',
      refs: [C('C3.2.2')],
    },
    {
      type: 'table',
      caption: 'A selection of the limits',
      head: ['Part', 'Load', 'Most it may move', 'Article'],
      rows: [
        ['Front wing, both sides loaded', '1,000 N down per side', '15 mm', 'C3.18.2'],
        ['Front wing, one side loaded', '1,000 N down', '20 mm', 'C3.18.2'],
        ['Front wing flap trailing edge', '60 N', '10 mm', 'C3.18.3'],
        ['Front wing endplate', '60 N', '7 mm', 'C3.18.4'],
        ['Floor edge', '60 N', '7 mm', 'C3.18.6 b'],
        ['Rear wing mainplane trailing edge', '200 N', '3 mm', 'C3.18.12'],
        ['Rear wing skin', '60 N pulling away', '2 mm', 'C3.18.14'],
      ],
      refs: [C('C3.18')],
    },
    {
      type: 'p',
      text: 'For scale, 1,000 N is roughly the weight of a 100 kg mass. The loads on track at high speed are larger and spread differently, which is why passing a test does not end the argument.',
    },

    { type: 'h2', id: 'new-tests', text: 'When the tests change' },
    {
      type: 'rule',
      text: 'Any system or procedure that gets round the tests, or is suspected of doing so, is prohibited. The FIA may add or change tests for any bodywork that appears to be moving while the car is running.',
      refs: [C('C3.18.1')],
    },
    {
      type: 'rule',
      text: 'The FIA may require teams to put contrasting markers on the bodywork and run extra cameras to watch how it behaves.',
      refs: [C('C3.18.15')],
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Legal is not the same as unchanging',
      text: 'Because the FIA can tighten a test during a season, a design that passed at one race may have to be changed for a later one.',
    },
    {
      type: 'detail',
      summary: 'Technical detail: why the aerodynamic rules exist',
      blocks: [
        {
          type: 'rule',
          text: 'The stated aims of the aerodynamic rules are to keep the loss suffered by a car following another as small as possible, and to keep aerodynamic performance compatible with the power unit.',
          refs: [C('C3.2.1')],
        },
        {
          type: 'rule',
          text: 'Apart from the permitted wing adjustments and the incidental effect of steering, nothing may change the car’s aerodynamics through the movement of the driver.',
          refs: [C('C3.2.2')],
        },
      ],
    },
  ],
};
