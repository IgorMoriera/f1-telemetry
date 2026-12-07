import type { Article } from '../types';

export const racePaceAndStints: Article = {
  slug: 'race-pace-and-stints',
  title: 'Lap times, stints and real race pace',
  summary: 'Why the fastest lap says little about a race, which laps to leave out, and how fuel and tyre wear pull the lap time in opposite directions.',
  topic: 'data',
  level: 'intermediate',
  minutes: 6,
  checked: '2026-12-07',
  edition: 'data and charts of this site',
  keywords: ['race pace', 'lap times', 'stint', 'degradation', 'fuel correction', 'representative lap', 'undercut', 'overcut', 'traffic'],
  related: ['tyres', 'comparing-two-drivers', 'fuel'],
  blocks: [
    { type: 'h2', id: 'which', text: 'Which laps count' },
    {
      type: 'p',
      text: 'A race contains many laps that say nothing about how fast a car is. Comparing averages without removing them mostly measures who was unlucky.',
    },
    {
      type: 'list',
      items: [
        'The first lap, which starts from a standstill in a crowd.',
        'Laps into and out of the pits.',
        'Laps behind the Safety Car or under the Virtual Safety Car.',
        'Laps spent stuck behind another car or fighting for position.',
        'Laps with a mistake, damage or a change in the weather.',
      ],
    },
    {
      type: 'p',
      text: 'In Analysis, “Hide slow laps” removes the first lap of a race, pit laps, laps under a Safety Car, Virtual Safety Car or red flag, and anything above 107 % of the fastest representative lap. It cannot know about traffic, so check the position chart before drawing conclusions.',
    },

    { type: 'h2', id: 'two-forces', text: 'Two forces in every stint' },
    {
      type: 'p',
      text: 'As the fuel burns off the car gets lighter and faster. As the tyres wear it gets slower. A flat line of lap times does not mean the tyres are fine: it can mean the wear is exactly cancelling the lighter load.',
    },
    {
      type: 'p',
      text: 'The “Fuel-corrected” option removes an estimate of the fuel effect. What is left is closer to what the tyres are doing, and a line that rises through a stint is degradation showing itself.',
    },

    { type: 'h2', id: 'comparing', text: 'Comparing stints fairly' },
    {
      type: 'list',
      items: [
        'Compare the same compound, or say clearly that you did not.',
        'Compare tyres of a similar age: a set that was already used in qualifying does not start at zero.',
        'Compare the same part of the race, when the track had a similar amount of rubber on it.',
        'Use many laps. One quick lap on a clear track is not pace.',
      ],
    },
    {
      type: 'callout',
      tone: 'tip',
      title: 'Spotting an undercut',
      text: 'A driver who stops first gets fresh tyres while the rival is still on worn ones. Look at the in-lap and the out-lap together with the stint chart: the places change in the stops, not on the road.',
    },
    { type: 'link', to: '/analysis', text: 'Open a race in Analysis and compare two stints' },
    {
      type: 'detail',
      summary: 'Technical detail: the fuel correction and its limits',
      blocks: [
        {
          type: 'p',
          text: 'The correction on this site assumes every car starts with 100 kg of fuel, burns it at a constant rate and gives up 0.03 seconds a lap for each kilogram on board. Those are round figures, the same for every season and circuit. Real teams save fuel on some laps and push on others, and the effect of weight differs from track to track.',
        },
        {
          type: 'p',
          text: 'Treat the corrected line as an aid to the eye, not as a measurement. Two drivers whose corrected pace differs by a few hundredths per lap are level as far as this data can tell.',
        },
      ],
    },
  ],
};
