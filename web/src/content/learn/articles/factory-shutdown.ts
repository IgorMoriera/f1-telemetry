import type { Article, Ref } from '../types';

const F = (article: string): Ref => ({ doc: 'sec-f', article });

export const factoryShutdown: Article = {
  slug: 'factory-shutdown',
  title: 'The summer break: why the factories really do close',
  summary: 'The gap in the calendar is not just a holiday for drivers. Twice a year the teams must stop designing and building, and the rules list what may carry on.',
  topic: 'teams',
  level: 'beginner',
  minutes: 4,
  checked: '2026-12-07',
  edition: '2026 regulations (Section F, Issue 11)',
  keywords: ['summer break', 'shutdown', 'factory', 'august', 'christmas', 'holiday', 'development freeze'],
  related: ['team-at-the-track', 'points-and-championships'],
  blocks: [
    { type: 'h2', id: 'when', text: 'Two compulsory shutdowns' },
    {
      type: 'rule',
      text: 'Every team must close for 14 consecutive days during July and/or August. If two events in that period are only 17 days apart, the shutdown is 13 days.',
      refs: [F('F3.1.1 a')],
    },
    {
      type: 'rule',
      text: 'There is a second shutdown of nine consecutive days starting on 24 December.',
      refs: [F('F3.1.1 b')],
    },

    { type: 'h2', id: 'banned', text: 'What has to stop' },
    {
      type: 'list',
      items: [
        'Running a wind tunnel for the team.',
        'Running computer fluid dynamics simulations for the team.',
        'Producing or developing car parts, test parts, wind tunnel parts or tooling.',
        'Assembling cars or sub-assemblies.',
        'Any design, development or production work by employees, consultants or sub-contractors, apart from preparation at the circuit for the next event.',
      ],
    },
    {
      type: 'rule',
      text: 'The five activities above are forbidden to the team, its affiliates and any supplier it instructs. Teams must tell their suppliers the dates and may not set up arrangements to get around the ban.',
      refs: [F('F3.1.2'), F('F3.1.3')],
    },

    { type: 'h2', id: 'allowed', text: 'What may carry on' },
    {
      type: 'rule',
      text: 'With the FIA’s agreement, a car badly damaged at the last event before the break may be repaired. Show cars may be assembled and serviced, as long as no current car parts are involved.',
      refs: [F('F3.1.4 a'), F('F3.1.4 b')],
    },
    {
      type: 'rule',
      text: 'Maintenance of buildings and IT systems, preparing sea freight (other than car parts), staff wellbeing and entertainment, and approved projects unconnected to Formula One are also allowed.',
      refs: [F('F3.1.4 e'), F('F3.1.4 f'), F('F3.1.4 g'), F('F3.1.4 h'), F('F3.1.4 i')],
    },
    {
      type: 'callout',
      tone: 'tip',
      title: 'Why it exists',
      text: 'Without a compulsory stop, any team that rested would fall behind one that did not. Closing everyone at once removes the temptation.',
    },
    {
      type: 'detail',
      summary: 'Technical detail: shared facilities and the winter count',
      blocks: [
        {
          type: 'rule',
          text: 'A wind tunnel or computer system may keep working during a team’s shutdown if it is serving a project unrelated to Formula One or a different team that is not in its own shutdown at that moment, or for maintenance.',
          refs: [F('F3.1.4 c'), F('F3.1.4 d')],
        },
        {
          type: 'rule',
          text: 'During the December shutdown only, a team may count its inventory for financial purposes, putting items back where they were.',
          refs: [F('F3.1.4 j')],
        },
      ],
    },
  ],
};
