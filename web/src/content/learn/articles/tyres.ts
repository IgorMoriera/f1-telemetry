import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const tyres: Article = {
  slug: 'tyres',
  title: 'Tyres: how many sets, which ones, and the two-compound rule',
  summary: 'Every driver gets a fixed number of sets for the weekend. Here is what is in the box, when sets have to be handed back, and why a dry race forces at least one change of compound.',
  topic: 'cars',
  level: 'beginner',
  minutes: 7,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09)',
  keywords: ['tyres', 'tires', 'compound', 'soft', 'medium', 'hard', 'intermediate', 'wet tyres', 'tyre allocation', 'mandatory stop', 'sets', 'pirelli'],
  related: ['weekend-and-qualifying', 'race-distance'],
  blocks: [
    { type: 'h2', id: 'who-supplies', text: 'One supplier, five kinds of tyre' },
    {
      type: 'rule',
      text: 'The FIA appoints a single tyre supplier. At every event it brings three dry-weather specifications, one intermediate and one wet-weather tyre, and each must be visibly different from the others when the car is on track.',
      refs: [B('B6.1.1 a')],
    },
    {
      type: 'callout',
      tone: 'reported',
      title: 'Names and colours are convention, not regulation',
      text: 'Pirelli, the current supplier, calls the three dry tyres soft, medium and hard and marks them red, yellow and white, with green for intermediates and blue for wets. The regulations only require that they can be told apart.',
    },
    {
      type: 'rule',
      text: 'Two weeks before an event the FIA tells the teams which specifications will be available, which dry specification or specifications are mandatory for the race (up to two), and, on a standard weekend, which one must be used in Q3: always the softest of the three.',
      refs: [B('B6.1.2 b')],
    },

    { type: 'h2', id: 'allocation', text: 'What a driver gets for the weekend' },
    {
      type: 'table',
      caption: 'Sets allocated to each driver (“Alternative” is a Sprint weekend)',
      head: ['Type', 'Standard weekend', 'Alternative weekend', 'Standard with tyre testing'],
      rows: [
        ['Hard', '2', '2', '2'],
        ['Medium', '3', '4', '3'],
        ['Soft', '8', '6', '7'],
        ['Intermediate', '5', '6', '5'],
        ['Wet', '2', '2', '2'],
      ],
      refs: [B('B6.2.4')],
    },
    {
      type: 'table',
      caption: 'Maximum number of sets a driver may actually use',
      head: ['Type', 'Standard weekend', 'Alternative weekend', 'Standard with tyre testing'],
      rows: [
        ['Dry (not counting test tyres)', '13', '12', '12'],
        ['Intermediate', '5', '5', '5'],
        ['Wet', '2', '2', '2'],
      ],
      refs: [B('B6.3.4'), B('B6.3.9 b')],
    },
    {
      type: 'rule',
      text: 'A set is four tyres, two front and two rear, all of the same specification. Sets must be used as complete sets, although sets of the same specification may be mixed after Qualifying.',
      refs: [B('B6.2.2'), B('B6.3.3')],
    },
    {
      type: 'rule',
      text: 'Every tyre carries a unique identification on its outer sidewall. Using tyres without it can cost grid places in the race or disqualification.',
      refs: [B('B6.2.5')],
    },
    {
      type: 'p',
      text: 'Sets are not all available until the end of the weekend: teams must hand some back at fixed moments (after each practice session, and on Sprint weekends after the Sprint and Qualifying). This is why a driver’s “new softs” for Sunday depend on what happened on Friday.',
    },

    { type: 'h2', id: 'two-compounds', text: 'The two-compound rule' },
    {
      type: 'rule',
      text: 'Unless a driver has used intermediate or wet tyres in the race, they must use at least two different dry specifications, at least one of them a mandatory race specification. Failing to do so means disqualification from the race.',
      refs: [B('B6.3.6')],
    },
    {
      type: 'rule',
      text: 'If a race is suspended and cannot be restarted, a driver who was required to use two specifications and did not gets 30 seconds added to their time instead.',
      refs: [B('B6.3.6')],
    },
    {
      type: 'p',
      text: 'The rule does not say “you must pit”: it says two specifications. In practice a change of compound needs a pit stop or a red flag. A wet race lifts the obligation altogether.',
    },
    {
      type: 'rule',
      text: 'While a race is suspended, cars waiting in the fast lane may change wheels and tyres. This is why a red flag at the right moment can replace a pit stop.',
      refs: [B('B5.14.4 a')],
    },
    {
      type: 'rule',
      text: 'A driver who fits a set mixing specifications, or tyres not allocated to them, in a race or sprint may not cross the control line more than twice before pitting for a matching set; otherwise they get a stop-and-go penalty. A mixed set does not count as a specification used.',
      refs: [B('B6.3.1')],
    },

    { type: 'h2', id: 'wet', text: 'Rain' },
    {
      type: 'rule',
      text: 'In free practice, intermediate and wet tyres may only be used once the Race Director has declared the track wet. After that, any kind of tyre may be used for the rest of the session.',
      refs: [B('B6.3.5')],
    },
    {
      type: 'rule',
      text: 'When a formation lap starts behind the Safety Car, or a race resumes behind it, full wet tyres are compulsory until the Safety Car returns to the pit lane. Using another type in that period brings a stop-and-go penalty.',
      refs: [B('B6.3.7')],
    },
    { type: 'link', to: '/analysis', text: 'See stints, tyre ages and lap times of a real race in Analysis.' },

    {
      type: 'detail',
      summary: 'Technical detail: when sets must be returned on a standard weekend',
      blocks: [
        {
          type: 'rule',
          text: 'On a standard weekend without tyre testing: one set of the mandatory Q3 specification is kept back until Q3; two sets of the mandatory race specification may not be returned before the race; two sets are returned after FP1 and two more after each of FP2 and FP3.',
          refs: [B('B6.3.8 a')],
        },
        {
          type: 'rule',
          text: 'The cars that reach Q3 must return one set of the Q3 specification by the covers-on time after the session. If a practice session is declared wet, one set of intermediates is returned after FP3.',
          refs: [B('B6.3.8 a'), B('B6.3.8 b')],
        },
        {
          type: 'rule',
          text: 'On a Sprint weekend, SQ1 and SQ2 each allow at most one set, which must be a new medium; SQ3 allows at most one set, which must be a soft.',
          refs: [B('B6.3.9 a')],
        },
        {
          type: 'p',
          text: 'The data on this site records each driver’s stints with compound and tyre age at the start of the stint, which is how you can check who started on used tyres after Qualifying.',
        },
      ],
    },
  ],
};
