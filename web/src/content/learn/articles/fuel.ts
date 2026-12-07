import type { Article, Ref } from '../types';

const C = (article: string): Ref => ({ doc: 'sec-c', article });

export const fuel: Article = {
  slug: 'fuel',
  title: 'Fuel: sustainable, sampled and never added during a race',
  summary: 'What 2026 fuel must be made from, why there is no refuelling, how cold it may be and the sample every car must be able to give.',
  topic: 'cars',
  level: 'intermediate',
  minutes: 5,
  checked: '2026-12-07',
  edition: '2026 regulations (Section C, Issue 21)',
  keywords: ['fuel', 'sustainable fuel', 'petrol', 'refuelling', 'refueling', 'fuel sample', 'fuel temperature', 'fuel tank', 'octane', 'fuel saving'],
  related: ['power-unit-and-energy', 'after-the-race', 'weight-and-size'],
  blocks: [
    { type: 'h2', id: 'what', text: 'What is in the tank' },
    {
      type: 'rule',
      text: 'The rules require advanced sustainable fuel made only of advanced sustainable components, kept separate from non-sustainable ones at all times, and without certain power-boosting chemicals.',
      refs: [C('C16.1.2')],
    },
    {
      type: 'rule',
      text: 'The final blend must save greenhouse gas emissions, compared with fossil petrol, by at least the amount set for transport in the EU Renewable Energy Directive of the year before the season.',
      refs: [C('C16.1.2')],
    },
    {
      type: 'table',
      caption: 'Some of the required properties',
      head: ['Property', 'Limit'],
      rows: [
        ['Research octane number', '95 to 102'],
        ['Energy content (lower heating value)', '38 to 41 MJ/kg'],
        ['Density at 15 °C', '720 to 785 kg/m³'],
        ['Methanol', 'No more than 3 % by volume'],
        ['Oxygen', '6.7 to 7.1 % by weight'],
      ],
      refs: [C('C16.2')],
    },
    {
      type: 'rule',
      text: 'Only approved fuel may be injected into the engine, and only ambient air may be mixed with it to burn it.',
      refs: [C('C16.1.3'), C('C16.1.4')],
    },

    { type: 'h2', id: 'no-refuelling', text: 'No refuelling' },
    {
      type: 'rule',
      text: 'Fuel may not be added to or removed from a car during a race.',
      refs: [C('C6.4.4')],
    },
    {
      type: 'p',
      text: 'The car therefore starts with everything it will use and gets lighter lap by lap. In the lap times on this site, part of the improvement through a stint is simply the fuel burning off, and it hides some of the tyre wear.',
    },

    { type: 'h2', id: 'checks', text: 'Temperature and samples' },
    {
      type: 'rule',
      text: 'Fuel in a car on track may not be colder than ten degrees below ambient or ten degrees Celsius, whichever is lower. No device on board may cool it.',
      refs: [C('C6.4.2'), C('C6.4.3')],
    },
    {
      type: 'callout',
      tone: 'tip',
      title: 'Why anyone would chill fuel',
      text: 'Cold fuel is denser, so the same mass takes less room and the charge of fuel and air can be cooler. The limit stops teams turning this into a contest of refrigeration.',
    },
    {
      type: 'rule',
      text: 'A team must be able to give a 0.7 litre sample from the car at any time during an event, without starting the engine.',
      refs: [C('C6.5.2'), C('C6.5.4')],
    },
    {
      type: 'p',
      text: 'This is the reason for the radio call to stop on the way back after a session: a car with too little fuel left to give a sample would be in breach.',
    },
    {
      type: 'detail',
      summary: 'Technical detail: the tank',
      blocks: [
        {
          type: 'rule',
          text: 'The tank is a single rubber bladder built to an FIA standard, and none may be used more than five years after it was made.',
          refs: [C('C6.1.1'), C('C6.1.3')],
        },
        {
          type: 'rule',
          text: 'Fuel lines to the engine have valves that seal themselves if they break away, and no fuel line may pass through the cockpit.',
          refs: [C('C6.2.3'), C('C6.2.4')],
        },
      ],
    },
  ],
};
