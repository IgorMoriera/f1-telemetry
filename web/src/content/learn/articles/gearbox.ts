import type { Article, Ref } from '../types';

const C = (article: string): Ref => ({ doc: 'sec-c', article });

export const gearbox: Article = {
  slug: 'gearbox',
  title: 'The gearbox: eight speeds, one request at a time',
  summary: 'Eight forward gears chosen for the whole season, changes that must each come from the driver, and a design frozen for years.',
  topic: 'cars',
  level: 'intermediate',
  minutes: 5,
  checked: '2026-12-07',
  edition: '2026 regulations (Section C, Issue 21)',
  keywords: ['gearbox', 'gears', 'gear ratios', 'eight speed', 'shift', 'reverse gear', 'transmission', 'differential', 'clutch', 'driveshaft'],
  related: ['driver-aids', 'power-unit-and-energy', 'engine-parts-and-grid-penalties'],
  blocks: [
    { type: 'h2', id: 'ratios', text: 'Eight gears, picked in advance' },
    {
      type: 'rule',
      text: 'There must be exactly eight forward gears, and continuously variable transmissions are not allowed. All cars must also be able to reverse.',
      refs: [C('C9.6.1'), C('C9.7')],
    },
    {
      type: 'rule',
      text: 'Each team declares its forward ratios by the first event. In 2026 only, the set may be changed once during the season, and a team may go back to the original and then must stay with it.',
      refs: [C('C9.6.2')],
    },
    {
      type: 'p',
      text: 'One set of ratios has to serve Monaco and Monza alike. A team that gears for long straights gives something away in slow corners, and the other way round.',
    },

    { type: 'h2', id: 'changing', text: 'Changing gear' },
    {
      type: 'rule',
      text: 'Automatic changes count as a driver aid. Each change must be started separately by the driver and engaged at once, unless the over-rev protection refuses it.',
      refs: [C('C9.8.1'), C('C9.8.3')],
    },
    {
      type: 'table',
      caption: 'Time limits for a gear change',
      head: ['Change', 'Maximum duration'],
      rows: [
        ['Upshift', '200 ms'],
        ['Downshift', '300 ms'],
      ],
      refs: [C('C9.8.4')],
    },
    {
      type: 'rule',
      text: 'After a race or Sprint start, only one gear change is allowed before the car reaches 80 km/h, and every gear must be able to reach that speed.',
      refs: [C('C9.8.2')],
    },
    {
      type: 'rule',
      text: 'The car’s position on the track may not be used as an input to gearbox control.',
      refs: [C('C9.8.5')],
    },

    { type: 'h2', id: 'frozen', text: 'A design that stays put' },
    {
      type: 'rule',
      text: 'A gearbox supplier homologates the internal design and may not change it in later seasons except for reliability, cost or unavailable materials. One upgrade is allowed in a four-year period, between seasons.',
      refs: [C('C9.4')],
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Customer teams',
      text: 'Many teams buy their gearbox from a rival. An upgrade must be offered to those customers, who may keep the older version and take it a year later (C9.4).',
    },
    {
      type: 'detail',
      summary: 'Technical detail: shafts, mass and the dead engine',
      blocks: [
        {
          type: 'rule',
          text: 'The driveline and gear-change parts together weigh at least 22 kg. Gear pairs and driveshafts are made of steel.',
          refs: [C('C9.5.2'), C('C9.6.4'), C('C9.10')],
        },
        {
          type: 'rule',
          text: 'If a car stops with the engine off, a button on top of the survival cell lets the driver or a marshal disengage the clutch for at least fifteen minutes. It also shuts down the hybrid system.',
          refs: [C('C9.3')],
        },
      ],
    },
  ],
};
