import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });
const C = (article: string): Ref => ({ doc: 'sec-c', article });

export const overtakingAndActiveAero: Article = {
  slug: 'overtaking-and-active-aero',
  title: 'Overtaking in 2026: moving wings and the Overtake button',
  summary: 'Two different tools that are easy to mix up: wings that flatten on the straights for everybody, and extra electric power that only the chasing driver gets in a race.',
  topic: 'cars',
  level: 'beginner',
  minutes: 7,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09; Section C, Issue 21)',
  keywords: ['overtaking', 'overtake mode', 'active aero', 'straight mode', 'corner mode', 'drs', 'activation zone', 'detection line', 'wings', 'ers', 'boost'],
  related: ['power-unit-and-energy', 'flags-and-safety-car'],
  blocks: [
    { type: 'h2', id: 'two-tools', text: 'Two tools, two different jobs' },
    {
      type: 'list',
      items: [
        '**Driver Adjustable Bodywork**: the front and rear wings change angle to cut drag on the straights. It does not depend on being close to another car.',
        '**Overtake**: the electric motor may keep delivering power at higher speeds. In a race it depends on the gap to the car ahead.',
      ],
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Looking for DRS?',
      text: 'Until 2025 a following driver could open a flap in the rear wing, the Drag Reduction System. The 2026 rules do not use it; the two tools above are what replaced it.',
    },

    { type: 'h2', id: 'wings', text: 'The moving wings' },
    {
      type: 'rule',
      text: 'The driver can adjust the angle of the front wing profiles and of the rear wing flap. Both movements are controlled by the FIA Standard ECU.',
      refs: [B('B7.1.1 a'), C('C3.10.10'), C('C3.11.6')],
    },
    {
      type: 'table',
      caption: 'The three states of the wings',
      head: ['State', 'Front wing', 'Rear wing flap'],
      rows: [
        ['Deactivated', 'Corner Mode', 'Corner Mode'],
        ['Fully activated', 'Straight Mode', 'Straight Mode'],
        ['Partially activated', 'Straight Mode', 'Corner Mode'],
      ],
      refs: [B('B7.1.1 b'), B('B7.1.1 c'), B('B7.1.1 d')],
    },
    {
      type: 'rule',
      text: 'At least four weeks before an event the FIA tells the teams where the Activation Zones are, including separate zones for low-grip conditions. The start of each zone is signed beside the track. Later changes need every team to agree, except when the FIA changes them for safety.',
      refs: [B('B7.1.1 e'), B('B7.1.1 f'), B('B7.1.1 g')],
    },
    {
      type: 'rule',
      text: 'A driver may only open the wings after being told by the car’s electronics that it is allowed. When the Race Director has declared low-grip conditions, only partial activation is allowed, and only in the low-grip zones.',
      refs: [B('B7.1.2 a'), B('B7.1.2 b')],
    },

    { type: 'h2', id: 'overtake', text: 'Overtake: power that lasts to a higher speed' },
    {
      type: 'rule',
      text: 'The electric motor may never use more than 350 kW. As speed rises the rules take that power away, and they take it away much later when Overtake is active.',
      refs: [C('C5.2.7'), C('C5.2.8')],
    },
    {
      type: 'table',
      caption: 'Electric power allowed to push the car, from the general formulas (an event may set lower values)',
      head: ['Speed (km/h)', 'Normal', 'Overtake active'],
      rows: [
        ['Up to 290', '350 kW', '350 kW'],
        ['300', '300 kW', '350 kW'],
        ['320', '200 kW', '350 kW'],
        ['340', '100 kW', '300 kW'],
        ['345', '0', '200 kW'],
        ['355 and above', '0', '0'],
      ],
      refs: [C('C5.2.7'), C('C5.2.8 i'), C('C5.2.8 ii'), B('B7.2.1 b')],
    },
    {
      type: 'p',
      text: 'So the advantage is small below about 290 km/h and large near the end of a long straight, which is where a pass is usually completed. The engine itself is not changed by the button: only the electric share is.',
    },

    { type: 'h2', id: 'who-gets-it', text: 'Who gets Overtake, and when' },
    {
      type: 'rule',
      text: 'In practice and qualifying Overtake is switched on before the session and a driver may use it at any time.',
      refs: [B('B7.2.2 a'), B('B7.2.3 b')],
    },
    {
      type: 'rule',
      text: 'In a race or sprint a driver gets it after crossing the Detection Line less than the “Detection Gap” behind another car, and may then use it from the Activation Line. Crossing the Detection Line further back switches it off at the next Activation Line.',
      refs: [B('B7.2.3 c')],
    },
    {
      type: 'rule',
      text: 'The size of the gap and the positions of both lines are announced for each event, at least four weeks before it. The Detection Line is a solid yellow line across the track.',
      refs: [B('B7.2.1 b'), B('B7.2.1 f')],
    },
    {
      type: 'rule',
      text: 'After a start or a restart Overtake stays off until the leader has crossed the Detection Line. It is off while the Safety Car is out, until every car has crossed the Control Line after the Safety Car has headed for the pits, and it is off in low-grip conditions. The Race Director can also switch it off for safety.',
      refs: [B('B7.2.2 b'), B('B7.2.2 c'), B('B7.2.2 d'), B('B7.2.2 e')],
    },
    {
      type: 'p',
      text: 'The regulations do not fix the gap at one second or at any other number. To know the value for a given race you need the notes published for that event.',
    },
    { type: 'link', to: '/analysis', text: 'Compare speed traces of two drivers in Analysis →' },

    {
      type: 'detail',
      summary: 'Technical detail: extra recharge, special sectors and broken systems',
      blocks: [
        {
          type: 'rule',
          text: 'A car may recover up to 0.5 MJ of extra energy on a lap. In a race the event notes give that allowance for laps on which Overtake was enabled and active when the driver crossed the Control Line to start the lap.',
          refs: [C('C5.2.10 iii'), B('B7.2.1 b')],
        },
        {
          type: 'rule',
          text: 'On sectors named for each circuit, a race or sprint can use a third power curve during power-limited periods: 250 kW below 310 km/h, then the normal curve above it.',
          refs: [C('C5.2.8 iii'), B('B7.2.1 b')],
        },
        {
          type: 'rule',
          text: 'If the system that tells the driver about Overtake fails, a team may ask the Race Director to operate it manually. The team then carries the responsibility of using it only when allowed.',
          refs: [B('B7.2.4')],
        },
      ],
    },
  ],
};
