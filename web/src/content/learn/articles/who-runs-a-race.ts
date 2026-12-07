import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const whoRunsARace: Article = {
  slug: 'who-runs-a-race',
  title: 'Who is who on a race weekend',
  summary: 'The Race Director, the stewards, the clerk of the course and the FIA delegates: who controls the sessions, who judges and who checks the cars.',
  topic: 'stewards',
  level: 'beginner',
  minutes: 4,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09)',
  keywords: ['race director', 'officials', 'clerk of the course', 'technical delegate', 'medical delegate', 'starter', 'scrutineering', 'race control', 'who decides'],
  related: ['stewards-and-penalties', 'protests-and-appeals', 'who-makes-the-rules'],
  blocks: [
    { type: 'h2', id: 'officials', text: 'The officials' },
    {
      type: 'table',
      caption: 'Officials of a competition',
      head: ['Role', 'Named by', 'Main job'],
      rows: [
        ['Stewards (three or four, one as chair, plus one from the host country)', 'The FIA, and the national authority for the local one', 'Judge incidents and breaches, and give penalties'],
        ['Race Director', 'The FIA', 'Control the sessions, starts, stoppages and the Safety Car'],
        ['Clerk of the course', 'The national authority', 'Run the circuit side with the Race Director, including the marshals'],
        ['Permanent Starter', 'The FIA', 'Appointed to the start'],
      ],
      refs: [B('B1.3.1'), B('B1.3.2'), B('B1.3.3'), B('B1.3.6')],
    },
    {
      type: 'p',
      text: 'The split matters when watching a race. The Race Director can send out the Safety Car or stop a session, but a penalty for causing the incident comes from the stewards.',
    },

    { type: 'h2', id: 'director', text: 'The Race Director’s authority' },
    {
      type: 'rule',
      text: 'The clerk of the course works in constant consultation with the Race Director, who has the final say on the running of sessions, stopping a car, stopping or suspending a session, the starting procedure and the use of the Safety Car.',
      refs: [B('B1.3.3')],
    },
    {
      type: 'rule',
      text: 'The Race Director must stay in radio contact with the clerk of the course and the chair of the stewards whenever cars may be on track.',
      refs: [B('B1.3.6')],
    },
    {
      type: 'rule',
      text: 'The stewards may use video or electronic evidence, and may overrule judges of fact.',
      refs: [B('B1.3.7')],
    },

    { type: 'h2', id: 'delegates', text: 'The FIA delegates' },
    {
      type: 'rule',
      text: 'For every event the FIA names safety, medical, technical, sporting and media delegates. Their role is to help the officials, see that the regulations are respected in their field and report.',
      refs: [B('B1.2.1'), B('B1.2.2')],
    },
    {
      type: 'rule',
      text: 'The Technical Delegate is responsible for scrutineering and may check any car at any time until the end of the competition, without being asked by the stewards.',
      refs: [B('B1.2.3')],
    },
    {
      type: 'rule',
      text: 'The Race Director, the Chief Medical Officer or the Medical Delegate may require a driver to have a medical examination at any time.',
      refs: [B('B1.1.5')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: the briefings',
      blocks: [
        {
          type: 'rule',
          text: 'The Race Director chairs official meetings. On a standard weekend, team managers meet three hours before first practice, and drivers and team managers meet an hour and a half after second practice.',
          refs: [B('B1.4.2')],
        },
        {
          type: 'rule',
          text: 'If another meeting is needed before a race, it is held three hours before the start and all drivers and team managers must attend.',
          refs: [B('B1.4.3')],
        },
      ],
    },
  ],
};
