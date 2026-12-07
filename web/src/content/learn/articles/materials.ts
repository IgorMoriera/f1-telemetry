import type { Article, Ref } from '../types';

const C = (article: string): Ref => ({ doc: 'sec-c', article });

export const materials: Article = {
  slug: 'materials',
  title: 'Materials: why you cannot build the car from anything you like',
  summary: 'The rules list what an F1 car may be made of. The reasons behind a positive list, the stiffness limit on metals and what it means for 3D printed parts.',
  topic: 'cars',
  level: 'intermediate',
  minutes: 4,
  checked: '2026-12-07',
  edition: '2026 regulations (Section C, Issue 21)',
  keywords: ['materials', 'carbon fibre', 'titanium', 'aluminium', 'composite', 'beryllium', '3d printing', 'additive manufacturing', 'exotic materials', 'cost'],
  related: ['weight-and-size', 'driver-protection', 'testing'],
  blocks: [
    { type: 'h2', id: 'list', text: 'A positive list' },
    {
      type: 'rule',
      text: 'Outside the power unit, a car may be built only from the materials listed in the regulations, plus specific exceptions for certain components. Everything used must be commercially available.',
      refs: [C('C15.1.1'), C('C15.1.3'), C('C15.2')],
    },
    {
      type: 'p',
      text: 'A list of what is allowed, instead of a list of what is banned, means a new material is illegal until it is added. It stops a team with a large budget gaining an edge from something nobody else can buy.',
    },
    {
      type: 'table',
      caption: 'The main families of permitted metals',
      head: ['Family', 'Condition'],
      rows: [
        ['Iron alloys', 'Any'],
        ['Aluminium alloys', 'Listed cast and wrought series, the wrought ones with under 1 % lithium, plus three named grades'],
        ['Magnesium alloys', 'Four named grades'],
        ['Titanium alloys', 'Named grades only'],
        ['Nickel and cobalt superalloys', 'Named grades only'],
        ['Copper alloys', 'Under 2.5 % beryllium'],
        ['Tungsten alloys', 'Any'],
      ],
      refs: [C('C15.2.1')],
    },

    { type: 'h2', id: 'stiffness', text: 'The stiffness limit' },
    {
      type: 'rule',
      text: 'No part of the car may be made from a metal whose specific modulus of elasticity is above 40 GPa per gram per cubic centimetre.',
      refs: [C('C15.1.4')],
    },
    {
      type: 'p',
      text: 'Specific modulus is stiffness divided by density: how rigid a material is for its weight. Steel, aluminium, titanium and magnesium all sit well under the limit. It is the rare and expensive materials above it, beryllium being the classic example, that this rule shuts out.',
    },

    { type: 'h2', id: 'changes', text: 'Adding a material' },
    {
      type: 'rule',
      text: 'A team or engine maker may propose adding or removing a material, giving its properties, cost and supply. The relevant technical committee considers it after the others have reviewed it.',
      refs: [C('C15.1.5')],
    },
    {
      type: 'rule',
      text: 'For the power unit, a material must be approved by the FIA Technical Department and available to every manufacturer on equivalent commercial terms.',
      refs: [C('C15.1.8')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: printed parts and resins',
      blocks: [
        {
          type: 'rule',
          text: 'Parts made by additive manufacturing have their own list of permitted metal powders, and the finished part should keep at least 60 % of the mass of what was printed, not counting supports.',
          refs: [C('C15.2.2')],
        },
        {
          type: 'rule',
          text: 'Composite parts must use one of the listed resin families, such as epoxy, bismaleimide or phenolic, or a thermoplastic.',
          refs: [C('C15.2.3 a')],
        },
      ],
    },
  ],
};
