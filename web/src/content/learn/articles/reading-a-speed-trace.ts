import type { Article } from '../types';

export const readingASpeedTrace: Article = {
  slug: 'reading-a-speed-trace',
  title: 'How to read a speed trace',
  summary: 'Corners, braking points, minimum speed and exits: what the shape of the line says, with the throttle, brake and gear underneath it.',
  topic: 'data',
  level: 'beginner',
  minutes: 5,
  checked: '2026-12-07',
  edition: 'data and charts of this site',
  keywords: ['speed trace', 'telemetry', 'braking point', 'minimum speed', 'throttle', 'gear', 'corner', 'apex', 'traction'],
  related: ['comparing-two-drivers', 'data-limits', 'brakes'],
  blocks: [
    { type: 'h2', id: 'shape', text: 'The shape of a lap' },
    {
      type: 'p',
      text: 'The horizontal axis is distance from the start line, not time, so two laps line up corner for corner. The line climbs on the straights and drops into the corners. Each dip is a corner, and the lowest point of the dip is the minimum speed.',
    },
    {
      type: 'list',
      items: [
        'A long, high plateau is a straight where the car has nothing more to give.',
        'A sharp, deep dip is a slow corner reached from high speed: a heavy braking zone.',
        'A shallow, rounded dip is a fast corner taken with little or no braking.',
        'A run of small dips is a sequence of bends where one exit becomes the next entry.',
      ],
    },

    { type: 'h2', id: 'corner', text: 'One corner in four parts' },
    {
      type: 'list',
      ordered: true,
      items: [
        'Braking point: where the line turns sharply down and the brake channel switches on. A line that stays high further along braked later.',
        'Entry: how quickly the speed falls. A driver may brake later and still lose time if the car is not slowed enough to turn.',
        'Minimum speed: how much speed was carried through the middle.',
        'Exit: where the throttle comes back and how soon it reaches 100 %. This speed is carried all the way down the next straight.',
      ],
    },
    {
      type: 'callout',
      tone: 'tip',
      title: 'Exits are worth more than entries',
      text: 'A few km/h gained at the exit of a corner before a long straight keeps paying until the next braking point. The same gain before a short straight is worth far less.',
    },

    { type: 'h2', id: 'channels', text: 'The other channels' },
    {
      type: 'p',
      text: 'Throttle runs from 0 to 100 %. A dip or a ragged climb on the way out of a corner usually means the driver is managing grip. The brake is only on or off in this data, so it shows when the pedal was used but not how hard. Gear steps down through a braking zone and up again on the exit; the Analysis page shows gear and rpm in Expert mode.',
    },
    { type: 'link', to: '/analysis', text: 'Try it on a real qualifying lap in Analysis' },
    {
      type: 'detail',
      summary: 'Technical detail: how far to trust the line',
      blocks: [
        {
          type: 'p',
          text: 'The car data arrives about 3.7 times a second. At 300 km/h that is one sample every 22 metres or so. The site rebuilds distance from speed and time, scales every lap of a session to the same length and resamples it every 10 metres.',
        },
        {
          type: 'p',
          text: 'The 10 metre grid is smooth interpolation, not extra detail. A braking point read from these charts is an estimate, good for comparing broad habits and not for arguing over a few metres.',
        },
      ],
    },
  ],
};
