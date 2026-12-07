import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const raceDistance: Article = {
  slug: 'race-distance',
  title: 'How long is a Grand Prix? Distance, time limit and the Monaco exception',
  summary: 'A race is not a fixed number of laps. It is the shortest whole number of laps that goes past 305 km, except in Monaco, and a two-hour clock can end it early.',
  topic: 'races',
  level: 'beginner',
  minutes: 6,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09)',
  keywords: ['laps', 'distance', '305 km', '260 km', 'monaco', 'time limit', 'two hours', 'sprint', 'classification', '90%'],
  related: ['weekend-and-qualifying', 'flags-and-safety-car'],
  blocks: [
    { type: 'h2', id: 'the-rule', text: 'The rule in one sentence' },
    {
      type: 'rule',
      text: 'The Race lasts for the least number of complete laps that together exceed 305 km, counted from the start signal to the end-of-session signal.',
      refs: [B('B2.5.2')],
    },
    {
      type: 'p',
      text: 'So the number of laps depends on the track. Silverstone is 5.891 km per lap: 305 ÷ 5.891 is 51.8, so 51 laps is not enough and the race is **52 laps**, which is 306.3 km. A short lap means more laps, a long lap means fewer, but the distance always lands just past 305 km.',
    },
    {
      type: 'callout',
      tone: 'tip',
      title: '“Exceed” really means exceed',
      text: 'If a track were exactly 5.000 km, 61 laps would be exactly 305 km. That does not exceed 305 km, so the race would need a 62nd lap. A distance that merely equals the minimum does not count.',
    },
    { type: 'anim', id: 'race-distance', caption: 'Every circuit of the latest season, with the number of laps the rule gives. Switch the Monaco rule on and off to see what changes.' },

    { type: 'h2', id: 'monaco', text: 'Why Monaco is different' },
    {
      type: 'rule',
      text: 'At Monaco the Race lasts for the least number of complete laps that exceed 260 km instead of 305 km.',
      refs: [B('B2.5.2 b')],
    },
    {
      type: 'p',
      text: 'Monaco’s lap is 3.337 km. At 260 km the rule gives **78 laps** (260.3 km). With the normal 305 km it would be **92 laps**, 14 more.',
    },
    {
      type: 'callout',
      tone: 'reported',
      title: 'The usual explanation is not in the regulations',
      text: 'The article states the 260 km figure but does not say why. The common explanation is the time limit below: Monaco is slow and twisty, so a 305 km race would risk running into the two-hour limit. The slider in the animation shows the sum, using an average race lap that you choose (our assumption, not an official number): at 1 min 20 s a lap, 92 laps would take about 123 minutes and 78 laps about 104 minutes.',
    },

    { type: 'h2', id: 'the-clock', text: 'The two-hour clock' },
    {
      type: 'rule',
      text: 'If two hours pass from the start signal before the scheduled distance is finished, the leader is shown the end-of-session signal at the end of the lap after the one in which the two hours ran out, as long as that does not go past the scheduled number of laps.',
      refs: [B('B2.5.3 a')],
    },
    {
      type: 'rule',
      text: 'If the race is suspended (red flag), the length of the suspension is added to the two hours, up to a maximum total race duration of three hours.',
      refs: [B('B2.5.3 b')],
    },
    {
      type: 'p',
      text: 'In practice the lap count ends almost every race well inside the two hours. The clock matters in rain, with many red flags, or at a slow track.',
    },

    { type: 'h2', id: 'sprint-and-safety-car', text: 'Sprints and Safety Car starts' },
    {
      type: 'rule',
      text: 'A Sprint lasts for the least number of complete laps that exceed 100 km. It has a one-hour clock that a suspension can extend up to a total of one and a half hours.',
      refs: [B('B2.3.2'), B('B2.3.3')],
    },
    {
      type: 'rule',
      text: 'If the formation lap starts behind the Safety Car, the number of laps of the Race (or Sprint) is reduced by the number of laps the Safety Car carried out, minus one.',
      refs: [B('B2.5.2 a'), B('B2.3.2 a')],
    },

    { type: 'h2', id: 'who-wins', text: 'Who wins, and who is classified' },
    {
      type: 'rule',
      text: 'The winner is the car that covered the scheduled distance in the shortest time or, when the clock ended the race, the one first across the line. Cars are ordered by complete laps and, on the same laps, by the order they crossed the line.',
      refs: [B('B2.5.5 a')],
    },
    {
      type: 'rule',
      text: 'A car that covered less than 90 % of the winner’s laps (rounded down to a whole number of laps) is not classified.',
      refs: [B('B2.5.5 b')],
    },
    {
      type: 'p',
      text: 'For a 70-lap race the cut-off is 63 laps (90 % of 70). A car that stopped on lap 62 is not classified; one that stopped on lap 63 is.',
    },
    {
      type: 'detail',
      summary: 'Technical detail: the formula and the corner cases',
      blocks: [
        {
          type: 'p',
          text: 'With lap length L in metres and a minimum distance D in metres, the scheduled number of laps is floor(D ÷ L) + 1. The “+ 1” is what makes the comparison strict. This site computes it from whole metres to avoid floating-point surprises. The unit tests in `rules.test.ts` check it against real circuits (Silverstone 52, Monza 53, Spa 44, Monaco 78).',
        },
        {
          type: 'p',
          text: 'The regulation measures distance “from the start signal to the end-of-session signal”. That is why a formation lap behind the Safety Car, which does not count towards the race distance, is handled by its own reduction rule.',
        },
        {
          type: 'p',
          text: 'The animation uses the lap lengths in the f1db data set. Those are the published lap lengths, which can differ from the measured length of the racing line used in the telemetry on this site.',
        },
      ],
    },
    { type: 'link', to: '/circuits', text: 'Browse circuits and their lap lengths →' },
  ],
};
