import type { Article, Ref } from '../types';

const A = (article: string): Ref => ({ doc: 'sec-a', article });

export const whoMakesTheRules: Article = {
  slug: 'who-makes-the-rules',
  title: 'Who makes the rules, and how they change',
  summary: 'The FIA, the commercial rights holder, the teams and the engine makers each have a part. How a rule is changed, what a technical directive really is and which text wins.',
  topic: 'teams',
  level: 'beginner',
  minutes: 5,
  checked: '2026-12-07',
  edition: '2026 regulations (Section A, Issue 03)',
  keywords: ['fia', 'governance', 'f1 commission', 'world motor sport council', 'wmsc', 'technical directive', 'rule change', 'regulations', 'advisory committee', 'promoter'],
  related: ['changes-for-2027', 'stewards-and-penalties', 'cost-cap'],
  blocks: [
    { type: 'h2', id: 'sections', text: 'One rulebook in several sections' },
    {
      type: 'table',
      caption: 'The 2026 Formula 1 regulations',
      head: ['Section', 'Covers'],
      rows: [
        ['A', 'General provisions: who is bound, entries, roles, hearings and sanctions'],
        ['B', 'Sporting: how a competition is run'],
        ['C', 'Technical: what the car must be'],
        ['D', 'Financial rules for teams'],
        ['E', 'Financial rules for power unit makers'],
        ['F', 'Operational: testing limits, shutdowns and similar'],
      ],
      refs: [A('A1.2.2')],
    },
    {
      type: 'rule',
      text: 'Above them sit the FIA Statutes, the International Sporting Code and other FIA rules, which apply as well.',
      refs: [A('A1.2.1')],
    },

    { type: 'h2', id: 'change', text: 'How a rule changes' },
    {
      type: 'rule',
      text: 'Changes must be approved by the FIA World Motor Sport Council, after the other steps required, including the advisory committees and the F1 Commission.',
      refs: [A('A9.3.1')],
    },
    {
      type: 'rule',
      text: 'Each advisory committee brings together the FIA, the commercial rights holder and, where relevant, the teams and the power unit makers. The FIA chairs it.',
      refs: [A('Appendix A2')],
    },
    {
      type: 'rule',
      text: 'Some changes need only the Council: those made for safety, removing articles overtaken by their dates, updating year references and fixing minor errors.',
      refs: [A('A9.3.2')],
    },
    {
      type: 'rule',
      text: 'Unless changed through this process, each year’s regulations are assumed to be the same as the year before.',
      refs: [A('A9.3.3')],
    },

    { type: 'h2', id: 'directives', text: 'Technical directives' },
    {
      type: 'rule',
      text: 'Technical and sporting directives are advisory. They set out how the FIA reads a rule and what it expects, but they are not part of the regulations and may not add obligations beyond them.',
      refs: [A('A1.2.3 d')],
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Why a directive still changes cars',
      text: 'A directive tells every team how the FIA intends to check something. A team that ignores it risks a dispute it may well lose, so in practice most designs follow.',
    },

    { type: 'h2', id: 'bound', text: 'Who is bound' },
    {
      type: 'rule',
      text: 'Anyone taking part agrees to the rules by doing so: teams, engine makers, drivers, national motorsport authorities, organisers, promoters, suppliers, circuits and officials.',
      refs: [A('A1.3.1'), A('A1.3.2')],
    },
    {
      type: 'rule',
      text: 'The promoter of a race controls only its financial and commercial side and may never intervene in safety, sporting, technical or organisational matters.',
      refs: [A('A5.3.1')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: language and responsibility',
      blocks: [
        {
          type: 'rule',
          text: 'The English version is the definitive one, and the text is governed by French law.',
          refs: [A('A9.4.1'), A('A9.4.2')],
        },
        {
          type: 'rule',
          text: 'A team or engine maker is strictly liable for breaches caused by anyone acting for it, and not knowing a rule is no defence.',
          refs: [A('A1.4.1'), A('A1.4.4')],
        },
      ],
    },
  ],
};
