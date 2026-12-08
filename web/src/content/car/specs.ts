// What the car blueprint page knows about each season. A figure only goes in here with an official source.
// `eras` are ranges of seasons with the same wording; a topic "changed" between two seasons when its `value` differs.
import { DOCS, type DocId } from './sources';

export const SEASONS = [2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028] as const;
export type Season = (typeof SEASONS)[number];
/** Seasons with no regulation document of their own: only changes already approved are shown. */
export const APPROVED_ONLY: Season[] = [2028];

export type Category = 'size' | 'aero' | 'power' | 'wheels';
export const CATEGORIES: Record<Category, { label: string; color: string }> = {
  size: { label: 'Size and mass', color: '#ffb000' },
  aero: { label: 'Aerodynamics', color: '#3fd0ff' },
  power: { label: 'Power unit', color: '#ff5da8' },
  wheels: { label: 'Wheels and tyres', color: '#7ee787' },
};

/** Where on the drawing a topic points. */
export type Part =
  | 'wheelbase' | 'body' | 'width' | 'floor' | 'frontWing' | 'rearWing' | 'wake' | 'rim' | 'tyreWidth' | 'tyreDia'
  | 'engine' | 'motor' | 'turbo' | 'fuelFlow' | 'fuelTank' | 'battery';

/** `reg` means "the technical regulations of the season being read". */
export interface Ref { doc: DocId | 'reg'; art?: string }
export interface Era { from: Season; to: Season; value: string; refs: Ref[]; note?: string }
export interface Topic { id: string; part: Part; category: Category; name: string; about: string; eras: Era[] }

const reg = (art: string): Ref => ({ doc: 'reg', art });
const news = (doc: DocId): Ref => ({ doc });
/** A change approved for 2028, listed in Appendix C7 of the 2027 regulations. */
const c7: Ref = { doc: 't2027', art: 'Appendix C7' };

export const TOPICS: Topic[] = [
  {
    id: 'wheelbase', part: 'wheelbase', category: 'size', name: 'Wheelbase',
    about: 'The distance between the front and rear axles. A shorter car is easier to place and change direction.',
    eras: [
      { from: 2020, to: 2021, value: 'No limit', refs: [reg('whole document: no maximum is set')], note: 'The drawing uses 3700 mm to give the car a shape.' },
      { from: 2022, to: 2025, value: '3600 mm max', refs: [reg('3.4.2')] },
      { from: 2026, to: 2028, value: '3400 mm max', refs: [reg('C2.3.3')] },
    ],
  },
  {
    id: 'mass', part: 'body', category: 'size', name: 'Minimum mass',
    about: 'The lightest the car may be, without fuel, with the driver in it. Lighter cars brake and turn better.',
    eras: [
      { from: 2020, to: 2020, value: '746 kg', refs: [reg('4.1')] },
      { from: 2021, to: 2021, value: '752 kg', refs: [reg('4.1')] },
      { from: 2022, to: 2024, value: '798 kg', refs: [reg('4.1')] },
      { from: 2025, to: 2025, value: '800 kg', refs: [reg('4.1')] },
      {
        from: 2026, to: 2028, value: '724 kg + tyres', refs: [reg('C4.1'), news('news2024')],
        note: '726 kg + tyres in qualifying. Tyres are now counted apart (the FIA estimated about 46 kg), so add them before comparing.',
      },
    ],
  },
  {
    id: 'width', part: 'width', category: 'size', name: 'Overall width',
    about: 'How wide the car is. A narrower car leaves more room to overtake.',
    eras: [
      { from: 2020, to: 2021, value: '2000 mm', refs: [reg('3.2.2')], note: 'Maximum, not counting the tyres.' },
      { from: 2022, to: 2025, value: '2000 mm', refs: [reg('3.4.1')], note: 'Maximum, not counting tyres, rims and wheel covers.' },
      {
        from: 2026, to: 2028, value: '1900 mm', refs: [news('news2024'), reg('C10.10.1')],
        note: 'Announced figure. The wheels also sit closer in: at most 603 mm (front) and 525 mm (rear) from the centre line, against 635 and 548 mm before.',
      },
    ],
  },
  {
    id: 'floor', part: 'floor', category: 'aero', name: 'Floor',
    about: 'The underside of the car, a large source of downforce.',
    eras: [
      { from: 2020, to: 2020, value: 'Flat, with a 50 mm step', refs: [reg('3.7.1')] },
      { from: 2021, to: 2021, value: 'Flat, trimmed ahead of the rear wheels', refs: [reg('3.7.2')], note: 'A diagonal cut that removed downforce.' },
      { from: 2022, to: 2022, value: 'Venturi tunnels (ground effect)', refs: [news('news2019')] },
      { from: 2023, to: 2025, value: 'Tunnels, edges raised 15 mm', refs: [news('news2022')], note: 'Raised to calm the bouncing seen in 2022; the diffuser throat went up too.' },
      { from: 2026, to: 2028, value: 'Partly flat, weaker diffuser', refs: [news('news2024')], note: 'Less ground effect, so cars need not run so low and stiff.' },
    ],
  },
  {
    id: 'front_wing', part: 'frontWing', category: 'aero', name: 'Front wing',
    about: 'Makes downforce on the front axle and steers the air that reaches the rest of the car.',
    eras: [
      { from: 2020, to: 2021, value: 'Complex, fixed on track', refs: [news('news2019'), reg('3.6.8')] },
      { from: 2022, to: 2025, value: 'Simpler, fixed on track', refs: [news('news2019'), reg('3.10.10')] },
      { from: 2026, to: 2026, value: 'Active, switches in 400 ms max', refs: [reg('C3.10.10'), news('news2024')], note: 'Also 100 mm narrower than before.' },
      { from: 2027, to: 2028, value: 'Active, switches in 300 ms max', refs: [reg('C3.10.10')] },
    ],
  },
  {
    id: 'rear_wing', part: 'rearWing', category: 'aero', name: 'Rear wing',
    about: 'Makes downforce at the back, and drag on the straights. Opening it trades one for speed.',
    eras: [
      { from: 2020, to: 2021, value: 'DRS flap', refs: [reg('3.6.8')] },
      { from: 2022, to: 2025, value: 'DRS flap, with a beam wing below', refs: [reg('3.10.10')] },
      { from: 2026, to: 2026, value: 'Active, no beam wing, 400 ms max', refs: [reg('C3.11.6'), news('news2024')] },
      { from: 2027, to: 2028, value: 'Active, no beam wing, 300 ms max', refs: [reg('C3.11.6')] },
    ],
  },
  {
    id: 'wake', part: 'wake', category: 'aero', name: 'Wheel wake',
    about: 'Spinning front wheels throw disturbed air at the car and at whoever follows. These parts manage it.',
    eras: [
      { from: 2020, to: 2021, value: 'Bargeboards', refs: [news('news2019')] },
      { from: 2022, to: 2025, value: 'Arches over the front wheels', refs: [news('news2024'), reg('3.13.7')], note: 'Wheel covers came in at the same time.' },
      { from: 2026, to: 2028, value: 'Boards on the sidepods, no arches', refs: [news('news2024')] },
    ],
  },
  {
    id: 'rim', part: 'rim', category: 'wheels', name: 'Wheel size',
    about: 'The size of the rim. Bigger rims leave a thinner tyre sidewall.',
    eras: [
      { from: 2020, to: 2021, value: '13 inch', refs: [reg('12.4.4'), news('news2024')] },
      { from: 2022, to: 2025, value: '18 inch', refs: [reg('10.7.2'), news('news2024')] },
      { from: 2026, to: 2028, value: '18 inch', refs: [reg('C10.7.2'), news('news2024')] },
    ],
  },
  {
    id: 'tyre_width', part: 'tyreWidth', category: 'wheels', name: 'Tyre width',
    about: 'Wider tyres grip more and drag more.',
    eras: [
      { from: 2020, to: 2021, value: 'Front 370-385, rear 455-470 mm', refs: [reg('12.4.1')] },
      { from: 2022, to: 2025, value: 'Front 345-375, rear 440-470 mm', refs: [reg('10.8.1')] },
      { from: 2026, to: 2028, value: 'Front 25 mm and rear 30 mm narrower', refs: [news('news2024')], note: 'Compared with 2025. The 2026 rules leave tyre sizes to the supplier.' },
    ],
  },
  {
    id: 'tyre_dia', part: 'tyreDia', category: 'wheels', name: 'Tyre diameter',
    about: 'The height of the wheel with a dry tyre fitted.',
    eras: [
      { from: 2020, to: 2021, value: '670 mm max', refs: [reg('12.4.2')] },
      { from: 2022, to: 2025, value: '725 mm max', refs: [reg('10.8.1')] },
      { from: 2026, to: 2028, value: 'Set by the tyre supplier', refs: [reg('C10.8.2')] },
    ],
  },
  {
    id: 'engine', part: 'engine', category: 'power', name: 'Combustion engine',
    about: 'The petrol engine at the heart of the power unit.',
    eras: [
      { from: 2020, to: 2021, value: '1.6 l turbo V6', refs: [reg('5.1.2')] },
      { from: 2022, to: 2025, value: '1.6 l turbo V6', refs: [reg('5.2.2')] },
      { from: 2026, to: 2028, value: '1.6 l turbo V6', refs: [reg('C5.1.2')] },
    ],
  },
  {
    id: 'motor', part: 'motor', category: 'power', name: 'Electric motor power',
    about: 'The most power of the motor on the crankshaft (the MGU-K), which also recovers energy under braking.',
    eras: [
      { from: 2020, to: 2021, value: '120 kW', refs: [reg('Appendix 3')] },
      { from: 2022, to: 2025, value: '120 kW', refs: [reg('5.3.2')] },
      { from: 2026, to: 2026, value: '350 kW', refs: [reg('C5.2.7')] },
      { from: 2027, to: 2027, value: '375 kW', refs: [reg('C5.2.7'), reg('C5.2.8')], note: 'To drive the car: 350 kW with Overtake active, 300 kW or less otherwise in power-limited periods.' },
      { from: 2028, to: 2028, value: '400 kW', refs: [c7] },
    ],
  },
  {
    id: 'mgu_h', part: 'turbo', category: 'power', name: 'Heat recovery (MGU-H)',
    about: 'A second motor on the turbocharger that turned exhaust energy into electricity.',
    eras: [
      { from: 2020, to: 2021, value: 'Fitted', refs: [reg('5.2.4')] },
      { from: 2022, to: 2025, value: 'Fitted', refs: [reg('5.3.2')] },
      { from: 2026, to: 2028, value: 'Removed', refs: [news('news2024')] },
    ],
  },
  {
    id: 'fuel_flow', part: 'fuelFlow', category: 'power', name: 'Fuel flow limit',
    about: 'How fast fuel may reach the engine. It sets the ceiling on engine power.',
    eras: [
      { from: 2020, to: 2021, value: '100 kg/h', refs: [reg('5.1.4')] },
      { from: 2022, to: 2025, value: '100 kg/h', refs: [reg('5.2.3')] },
      { from: 2026, to: 2026, value: '3000 MJ/h', refs: [reg('C5.2.3')], note: 'The limit is now on energy, not on mass.' },
      { from: 2027, to: 2027, value: '3150 MJ/h', refs: [reg('C5.2.3')] },
      { from: 2028, to: 2028, value: '3400 MJ/h', refs: [c7] },
    ],
  },
  {
    id: 'recovery', part: 'battery', category: 'power', name: 'Energy recovered per lap',
    about: 'How much the electric motor may put back into the battery in one lap.',
    eras: [
      { from: 2020, to: 2021, value: '2 MJ', refs: [reg('Appendix 3')], note: 'Through the MGU-K; the MGU-H could add more without limit.' },
      { from: 2022, to: 2025, value: '2 MJ', refs: [reg('5.3.2')], note: 'Through the MGU-K; the MGU-H could add more without limit.' },
      { from: 2026, to: 2028, value: '8.5 MJ', refs: [reg('C5.2.10')], note: 'The FIA may lower it at some circuits. From 2027 some slow laps may take 10 MJ.' },
    ],
  },
  {
    id: 'battery_window', part: 'battery', category: 'power', name: 'Usable battery energy',
    about: 'The most the battery charge may swing while the car is on track.',
    eras: [
      { from: 2020, to: 2021, value: '4 MJ', refs: [reg('Appendix 3')] },
      { from: 2022, to: 2025, value: '4 MJ', refs: [reg('5.3.2')] },
      { from: 2026, to: 2026, value: '4 MJ', refs: [reg('C5.2.9')] },
      { from: 2027, to: 2027, value: '4.5 MJ', refs: [reg('C5.2.9')] },
      { from: 2028, to: 2028, value: '5 MJ', refs: [c7] },
    ],
  },
  {
    id: 'fuel', part: 'fuelTank', category: 'power', name: 'Fuel',
    about: 'What is in the tank.',
    eras: [
      { from: 2020, to: 2021, value: 'At least 5.75% bio-components', refs: [reg('19.4.4')] },
      { from: 2022, to: 2025, value: 'At least 10% sustainable ethanol', refs: [reg('16.4.4')] },
      { from: 2026, to: 2028, value: '100% advanced sustainable', refs: [reg('C16.1.2')] },
    ],
  },
];

export function eraAt(topic: Topic, season: Season): Era {
  const era = topic.eras.find((e) => season >= e.from && season <= e.to);
  if (!era) throw new Error(`${topic.id} has nothing for ${season}`);
  return era;
}

export function changedTopics(from: Season, to: Season): Topic[] {
  return TOPICS.filter((t) => eraAt(t, from).value !== eraAt(t, to).value);
}

/** Turn the references of a figure into links, for the season being read. */
export function sourcesFor(topic: Topic, season: Season): { label: string; url: string }[] {
  return eraAt(topic, season).refs.map(({ doc, art }) => {
    // 2028 has no document yet: whatever did not change is read from the 2027 regulations.
    const id = doc === 'reg' ? (`t${Math.min(season, 2027)}` as DocId) : doc;
    const d = DOCS[id];
    return { label: art ? `${d.label}, ${/^[C\d]/.test(art) ? 'art. ' : ''}${art}` : d.label, url: d.url };
  });
}
