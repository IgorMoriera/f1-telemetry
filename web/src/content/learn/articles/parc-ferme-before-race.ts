import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const parcFermeBeforeRace: Article = {
  slug: 'parc-ferme-before-race',
  title: 'Locked set-up: what a team can still change after Qualifying starts',
  summary: 'From the first qualifying lap to the race start the car is under parc fermé. The short list of what mechanics may do, what happens if rain arrives and the price of breaking it.',
  topic: 'cars',
  level: 'intermediate',
  minutes: 6,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09)',
  keywords: ['parc ferme', 'parc fermé', 'set-up', 'setup', 'pit lane start', 'overnight', 'compromise', 'part change'],
  related: ['after-the-race', 'sprint-weekend', 'pit-lane'],
  blocks: [
    { type: 'h2', id: 'when', text: 'When it starts' },
    {
      type: 'rule',
      text: 'A car is under parc fermé from the moment it first leaves the pit lane in Qualifying until the race starts. A car that never leaves the pits is under it from the end of Q1.',
      refs: [B('B3.5.1')],
    },
    {
      type: 'rule',
      text: 'Unless the work is on the permitted list or approved by the Technical Delegate, no part may be replaced or modified and the set-up and configuration may not change.',
      refs: [B('B3.5.3')],
    },
    {
      type: 'p',
      text: 'This forces a compromise. The set-up that is quickest over one lap with little fuel is not necessarily the one that treats the tyres well with a full tank, and the team has to choose before Qualifying.',
    },

    { type: 'h2', id: 'allowed', text: 'What is still allowed' },
    {
      type: 'table',
      caption: 'Examples from the permitted list',
      head: ['Area', 'Allowed'],
      rows: [
        ['Brakes', 'Friction material may be removed, measured, de-glazed and refitted; the system may be bled'],
        ['Front wing', 'The manual adjuster may be used; no parts added, removed or replaced'],
        ['Bodywork', 'It may be removed, inspected, cleaned, taped and patched'],
        ['Fluids', 'Fuel and compressed gases may be added or drained; other fluids replenished to the same specification'],
        ['Tyres and wheels', 'They may be changed or rebalanced and the pressures adjusted'],
        ['Powertrain', 'Engines may be started; spark plugs removed for inspection'],
        ['Driver', 'Changes for comfort; drinking fluid added'],
      ],
      refs: [B('Appendix B2'), B('B3.5.3')],
    },
    {
      type: 'rule',
      text: 'Genuine accident damage may be repaired when it can be traced to a specific incident on track. The Technical Delegate decides whether it qualifies.',
      refs: [B('Appendix B2, item 7')],
    },

    { type: 'h2', id: 'replacing', text: 'Replacing a part' },
    {
      type: 'rule',
      text: 'Other work needs a written request and the Technical Delegate’s approval. A replacement part must be the same in design and similar in mass, inertia and function, and the removed part stays with the FIA.',
      refs: [B('B3.5.4')],
    },
    {
      type: 'rule',
      text: 'Six times in a season, a team may ask to fit a front wing, rear wing, rear bodywork or floor of a different design, if that specification has already been run at pre-season testing, a qualifying session or a race.',
      refs: [B('B3.5.5')],
    },
    {
      type: 'rule',
      text: 'The list of parts changed with the delegate’s agreement is published to all teams before the race.',
      refs: [B('B3.5.9')],
    },

    { type: 'h2', id: 'weather', text: 'If the weather changes' },
    {
      type: 'rule',
      text: 'When the Technical Delegate declares a change in climatic conditions, teams may alter certain components until the race: mainly cooling bodywork, cooling system settings and the driver cooling scoop.',
      refs: [B('Appendix B2, item 3')],
    },

    { type: 'h2', id: 'breach', text: 'Breaking it' },
    {
      type: 'rule',
      text: 'The driver of a car that breaches parc fermé must start from the pit lane.',
      refs: [B('B3.5.3')],
    },
    {
      type: 'callout',
      tone: 'tip',
      title: 'Why a driver starts from the pit lane by choice',
      text: 'A team that qualified badly may decide to change the set-up or fit new parts anyway. It gives up a grid slot it did not value much and gets a car better suited to the race.',
    },
    {
      type: 'detail',
      summary: 'Technical detail: how the FIA watches',
      blocks: [
        {
          type: 'rule',
          text: 'Each car has a scrutineer assigned to it, and a camera above it that must stay uncovered and working during the event.',
          refs: [B('B3.5.8')],
        },
        {
          type: 'rule',
          text: 'Before first leaving the pits in qualifying, a team hands in a suspension set-up sheet for each car. Suspension and aerodynamic settings, apart from the front wing, must be impossible to change without tools.',
          refs: [B('B3.5.2'), B('B3.5.7')],
        },
        {
          type: 'rule',
          text: 'Parts removed for permitted work must stay near the car, in view of the scrutineer, and be refitted before it leaves the pit lane.',
          refs: [B('B3.5.4')],
        },
      ],
    },
  ],
};
