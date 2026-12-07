import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const engineParts: Article = {
  slug: 'engine-parts-and-grid-penalties',
  title: 'Engine parts: why a new engine can put a driver at the back',
  summary: 'Each driver has a season allowance of power unit parts. Go past it and the grid drops start, even though nothing wrong happened on track.',
  topic: 'cars',
  level: 'beginner',
  minutes: 6,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09)',
  keywords: ['engine penalty', 'grid drop', 'new engine', 'allocation', 'components', 'ice', 'turbocharger', 'exhaust', 'energy store', 'control electronics', 'mgu-k', 'reliability', 'sealed'],
  related: ['power-unit-and-energy', 'weekend-and-qualifying'],
  blocks: [
    { type: 'h2', id: 'allowance', text: 'The season allowance' },
    {
      type: 'table',
      caption: 'Power unit elements each driver may use in a season without a penalty',
      head: ['Element', 'Normal allowance', 'In 2026'],
      rows: [
        ['Internal combustion engine', '3', '4'],
        ['Turbocharger', '3', '4'],
        ['Exhaust set', '3', '4'],
        ['Energy store (battery)', '2', '3'],
        ['Control electronics', '2', '3'],
        ['MGU-K (electric motor)', '2', '3'],
        ['Each power unit ancillary', '5', '6'],
      ],
      refs: [B('B8.2.2'), B('B8.2.3')],
    },
    {
      type: 'rule',
      text: 'Every driver gets one extra unit of each element in the 2026 championship, and the approved changes extend this to 2027 and 2028. The extra also applies to drivers using a manufacturer that did not supply in 2026 and is in its first year of supply.',
      refs: [B('B8.2.3'), B('Appendix B5, 2027: B8.2.3 a')],
    },
    {
      type: 'rule',
      text: 'An element counts as used as soon as the car’s timing transponder shows that it has left the pit lane with it fitted.',
      refs: [B('B8.2.8')],
    },

    { type: 'h2', id: 'penalties', text: 'What an extra part costs' },
    {
      type: 'rule',
      text: 'The first time a driver goes over the allowance for a type of element, they drop 10 grid places. Every further extra element of that type costs 5 places. The penalties add up.',
      refs: [B('B8.2.8')],
    },
    {
      type: 'p',
      text: 'The count is per type. A weekend with a new engine and a new turbocharger, both over the limit for the first time, is two separate 10-place penalties, 20 places in total. Beyond 15 places the grid rules send the driver to the back.',
    },
    { type: 'link', to: '/learn/weekend-and-qualifying', text: 'How grid penalties are turned into a starting grid →' },
    {
      type: 'rule',
      text: 'If a driver fits more than one of the same penalised element during one event, only the last one fitted can be used at later events without a new penalty.',
      refs: [B('B8.2.8')],
    },
    {
      type: 'callout',
      tone: 'tip',
      title: 'Why teams sometimes take the penalty on purpose',
      text: 'Parts added to the allowance stay available for later races. A team that expects to start low anyway, or races on a circuit where passing is easier, may choose that weekend to bank several new elements at once.',
    },
    {
      type: 'rule',
      text: 'A grid drop for going over the allowance cannot be appealed.',
      refs: [B('B1.9.7 b')],
    },

    { type: 'h2', id: 'exceptions', text: 'What does not count' },
    {
      type: 'rule',
      text: 'Some parts are excluded from the sealed units and may be changed without a grid penalty, under FIA supervision if a seal has to be broken. Approved minor parts may also be changed, as long as no seal is broken.',
      refs: [B('B8.2.10'), B('B8.2.11')],
    },
    {
      type: 'rule',
      text: 'A replacement driver takes over the count of the driver they replace.',
      refs: [B('B8.2.7')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: seals, and the limit of two cars',
      blocks: [
        {
          type: 'rule',
          text: 'The FIA seals each element before it is first used so that major parts cannot be rebuilt or swapped. Used engines, turbochargers and electric motors get extra seals after a race so that they cannot be run or taken apart between events.',
          refs: [B('B8.2.9')],
        },
        {
          type: 'rule',
          text: 'A team may have no more than two cars available at a time during an event. A change of survival cell needs a written request and the Technical Delegate’s approval, after accident damage or a serious failure.',
          refs: [B('B8.1.1')],
        },
      ],
    },
  ],
};
