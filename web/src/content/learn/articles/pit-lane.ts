import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const pitLane: Article = {
  slug: 'pit-lane',
  title: 'The pit lane: speed limit, pit stops and unsafe releases',
  summary: 'The narrowest and busiest part of the circuit has its own rules: how fast you may drive, where the crew may work and what happens when a car is sent out at the wrong moment.',
  topic: 'rules',
  level: 'beginner',
  minutes: 6,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09)',
  keywords: ['pit lane', 'pit stop', 'pit speed limit', '80 km/h', 'speeding', 'unsafe release', 'pit box', 'mechanics', 'pit exit', 'pit entry closed', 'fine'],
  related: ['tyres', 'stewards-and-penalties'],
  blocks: [
    { type: 'h2', id: 'speed', text: 'The speed limit' },
    {
      type: 'rule',
      text: 'The pit lane is limited to 80 km/h for the whole event. The Race Director may change the figure for safety.',
      refs: [B('B1.6.3 a')],
    },
    {
      type: 'table',
      caption: 'What speeding costs',
      head: ['Session', 'Consequence'],
      rows: [
        ['Practice, qualifying, sprint qualifying', '€100 for each km/h over the limit, up to €1,000; more if it looks like an attempt to gain an advantage'],
        ['Sprint and race', 'A 5-second penalty, 10-second penalty, drive-through or stop-and-go'],
      ],
      refs: [B('B1.6.3 a')],
    },

    { type: 'h2', id: 'where-work', text: 'Where the work happens' },
    {
      type: 'rule',
      text: 'Each team gets a garage area and one pit stop position in front of it, shared by its two cars. Work on a car is allowed in the inner lane; the fast lane is for driving, with a few exceptions at starts and suspensions.',
      refs: [B('B1.6.1')],
    },
    {
      type: 'rule',
      text: 'No powered device may be used to lift any part of a car in the pit lane, which is why the jacks are operated by hand. Teams also may not paint lines or treat the surface to gain grip.',
      refs: [B('B1.6.1 a'), B('B1.6.1 b'), B('B1.6.1 d')],
    },
    {
      type: 'rule',
      text: 'Team members may be in the pit lane only just before they have to work on a car and must leave as soon as they finish. Anyone working on a car at a pit stop in qualifying, a sprint or a race must wear an approved helmet and eye protection.',
      refs: [B('B1.6.2 c'), B('B1.6.2 d')],
    },

    { type: 'h2', id: 'release', text: 'Releasing the car' },
    {
      type: 'rule',
      text: 'A car must not be released in a way that creates an unsafe situation for pit crew or another driver, or a clear and immediate risk of contact with or damage to another car. It must not be released in an unsafe condition either.',
      refs: [B('B1.6.2 a'), B('B1.6.2 b')],
    },
    {
      type: 'rule',
      text: 'An unsafe condition in a race or sprint brings a stop-and-go penalty for the driver; if the car retires because of it, the team may be fined. In practice or qualifying the stewards may give a grid drop. A driver who carries on knowing the car is unsafe gets an extra penalty.',
      refs: [B('B1.6.2 b')],
    },
    {
      type: 'rule',
      text: 'There is a green and a red light at the end of the pit lane: cars may only leave on green. A blue flag or flashing blue light in the pit exit warns that cars are arriving on track.',
      refs: [B('B1.6.3 e')],
    },
    {
      type: 'rule',
      text: 'A car may never reverse in the pit lane under its own power.',
      refs: [B('B1.6.3 b')],
    },

    { type: 'h2', id: 'closed', text: 'When the pits are closed' },
    {
      type: 'rule',
      text: 'In exceptional circumstances the Race Director may close the pit entry. Drivers may then come in only for essential and obvious repairs. Entering for any other reason during a race or sprint means a stop-and-go penalty.',
      refs: [B('B1.6.4')],
    },
    { type: 'link', to: '/analysis', text: 'See when each driver stopped and what they fitted →' },

    {
      type: 'detail',
      summary: 'Technical detail: when a car counts as released, and the pit stop camera',
      blocks: [
        {
          type: 'rule',
          text: 'Leaving the garage, a car is released once it has been driven out of the team’s area. After a pit stop it is released once its rear axle passes the spot where its front axle stood.',
          refs: [B('B1.6.2')],
        },
        {
          type: 'rule',
          text: 'Each team must install a camera directly above its pit stop position, showing the whole car when it is stopped, and keep it uncovered and working during every race and sprint.',
          refs: [B('B1.6.1')],
        },
      ],
    },
  ],
};
