import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });
const C = (article: string): Ref => ({ doc: 'sec-c', article });

export const afterTheRace: Article = {
  slug: 'after-the-race',
  title: 'After the chequered flag: parc fermé, the scales and what the FIA measures',
  summary: 'What happens to the cars when the race ends, how a car can be disqualified after the podium, and the numbers the FIA actually checks: weight, fuel flow, electrical power and plank wear.',
  topic: 'cars',
  level: 'intermediate',
  minutes: 9,
  checked: '2026-12-07',
  edition: '2026 regulations (Sections B, Issue 09, and C, Issue 21)',
  keywords: ['parc ferme', 'scrutineering', 'weighing', 'minimum weight', '724 kg', 'fuel flow', 'plank', 'disqualification', 'technical delegate', 'ers', 'energy', 'scales'],
  related: ['stewards-and-penalties', 'weekend-and-qualifying'],
  blocks: [
    { type: 'h2', id: 'the-first-minutes', text: 'The first minutes after the flag' },
    {
      type: 'rule',
      text: 'After the end-of-session signal every car must go straight to the parc fermé, with no unnecessary delay, receiving nothing and with no help except from marshals. A classified car that cannot get there on its own power is taken there by the marshals.',
      refs: [B('B5.16.3')],
    },
    {
      type: 'rule',
      text: 'The winner may celebrate before reaching the parc fermé, provided it is safe, does not question the legality of the car and does not delay the podium.',
      refs: [B('B5.16.3')],
    },
    { type: 'anim', id: 'after-race', caption: 'Step through what follows: parc fermé, the scales, the scrutineers’ checks, the stewards, and the numbers they look at.' },

    { type: 'h2', id: 'parc-ferme', text: 'What “parc fermé” means' },
    {
      type: 'p',
      text: '“Parc fermé” is French for closed park. It is both a place and a state: from the first time a car leaves the pit lane in qualifying until the race starts, the car is under parc fermé conditions. After the race the cars are held again, now under the control of officials.',
    },
    {
      type: 'rule',
      text: 'In parc fermé no part of the car may be replaced or modified and no setting changed, apart from the work listed in an appendix or approved in writing by the Technical Delegate. A team that breaks this before a Standard Format race must start from the pit lane.',
      refs: [B('B3.5.1'), B('B3.5.3')],
    },
    {
      type: 'rule',
      text: 'One scrutineer is assigned to each car, and each car has a parc fermé camera in its garage, which must always be uncovered and working. The list of parts replaced with the Technical Delegate’s agreement is published to all teams before the race.',
      refs: [B('B3.5.8'), B('B3.5.9')],
    },
    {
      type: 'rule',
      text: 'After the race only the officials in charge may enter the parc fermé, with no more than three team members per car, for fitting cooling fans and doing work the officials require. Drivers must stay fully dressed (helmet, gloves) until they have been weighed.',
      refs: [B('B3.6.1'), B('B3.6.3'), B('B3.6.4')],
    },

    { type: 'h2', id: 'scales', text: 'On the scales' },
    {
      type: 'rule',
      text: 'Any classified car may be weighed after a race. A driver who wants to leave the car before it is weighed must ask the Technical Delegate to weigh them separately, so the driver’s weight can be added to the car’s.',
      refs: [B('B3.2.2')],
    },
    {
      type: 'rule',
      text: 'A car lighter than the minimum mass may be disqualified, except where the shortfall comes from the accidental loss of a component. No substance may be added to or removed from the car once it has been selected for weighing or has finished the session.',
      refs: [B('B3.2.3'), B('B3.2.4')],
    },
    {
      type: 'rule',
      text: 'The minimum mass in 2026 is 724 kg plus the nominal mass of the tyres in all sessions, except Qualifying and Sprint Qualifying, where it is 726 kg plus the tyres. The car must never be lighter than this at any time during the competition. “Car mass” counts the car with its tyres, plus the driver and any driver ballast, but without fuel.',
      refs: [C('C4.1'), C('Definitions: Car Mass')],
    },
    {
      type: 'rule',
      text: 'The driver’s reference mass plus any driver ballast must never be less than 82 kg, so a light driver cannot give the car an advantage. Ballast must be fixed so that tools are needed to remove it, and the FIA can seal it.',
      refs: [C('C4.5.2'), C('C4.3.1')],
    },

    { type: 'h2', id: 'scrutineering', text: 'What the scrutineers can do' },
    {
      type: 'rule',
      text: 'The scrutineers may check a car’s eligibility at any time of the competition, including immediately after the race. They may require a car to be dismantled, and require the team to supply parts or samples for the FIA to examine elsewhere.',
      refs: [B('B3.1.4')],
    },
    {
      type: 'rule',
      text: 'The stewards publish the scrutineers’ findings each time cars are checked. The results include no specific figure unless a car is found in breach.',
      refs: [B('B3.1.8')],
    },
    {
      type: 'p',
      text: 'That is why a race result is provisional until all checks are done: a car can finish on the podium and later be excluded if a check fails.',
    },
    {
      type: 'rule',
      text: 'The provisional classification is published after the race. It is the only valid result, subject to any amendment made under the International Sporting Code and the regulations, such as time penalties added after the finish.',
      refs: [B('B2.5.5 c'), B('B1.9.6 d')],
    },

    { type: 'h2', id: 'what-is-measured', text: 'Numbers the FIA measures on the cars' },
    {
      type: 'p',
      text: 'The table below lists a handful of limits that the 2026 technical regulations define as measurable quantities. Each is checked with FIA-approved sensors or measuring equipment, which is why compliance is a matter of data and not of opinion.',
    },
    {
      type: 'table',
      caption: 'Selected 2026 limits (Section C, Issue 21).',
      head: ['What', 'Limit', 'How it is checked', 'Source'],
      rows: [
        ['Car mass (car, tyres and driver; no fuel)', 'At least 724 kg plus nominal tyre mass; 726 kg in qualifying', 'Weighed on FIA scales after sessions', 'C4.1; B3.2'],
        ['Fuel energy flow', 'No more than 3,000 MJ/h, and 550 MJ/h per cylinder', 'The Fuel Flow Meter reading is converted to energy using the fuel’s measured energy density', 'C5.2.3; C5.2.6'],
        ['Electric motor (ERS-K) power', 'No more than 350 kW DC', 'Electrical measurement on the control electronics', 'C5.2.7'],
        ['Energy recovered per lap', 'No more than 8.5 MJ per lap, reduced at some circuits and in qualifying', 'Measured at the high-voltage bus of the control unit', 'C5.2.10'],
        ['Battery charge swing', 'Between maximum and minimum no more than 4 MJ while on track', 'Battery state-of-charge data', 'C5.2.9'],
        ['Plank thickness (skid wear)', '10 mm ± 0.2 mm when new, never less than 8 mm after wear', 'Skid wear is measured with a micrometer, with the skid removed from the car, around the edge of each of the three holes', 'C3.6.1 d'],
      ],
      refs: [C('C4.1'), C('C5.2'), C('C3.6.1')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: units and the 2026 power-unit measurements',
      blocks: [
        {
          type: 'p',
          text: 'The regulation limits fuel by energy flow (megajoules per hour) rather than by mass because the energy content of a litre varies with its chemistry. The Fuel Flow Meter measures mass flow; the control electronics multiply it by the energy density and heating value of the fuel as measured by the FIA (C5.2.6). Below 10,500 rpm there is a lower limit, EF = 0.27 × rpm + 165 (C5.2.4).',
        },
        {
          type: 'p',
          text: 'The electrical limits (350 kW, 8.5 MJ per lap, 4 MJ battery swing) are measured on the FIA-standard control electronics, not by team-supplied data. The rule on how much electrical power may be used for propulsion depends on speed: when the Overtake mode is not active it falls as car speed rises and reaches zero at 345 km/h (C5.2.8).',
        },
        {
          type: 'p',
          text: 'The mass limit is a minimum, not an average: the same article adds a 5 kg increase when a Heat Hazard is declared and requires that the minimum is respected at all times (C4.1). The front and rear axle must each carry at least 44 % and 54 % of the minimum mass in qualifying (C4.2).',
        },
      ],
    },
    { type: 'link', to: '/fia', text: 'Read the stewards’ and technical documents for a race →' },
  ],
};
