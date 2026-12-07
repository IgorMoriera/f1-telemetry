import type { Article } from '../types';

export const comparingTwoDrivers: Article = {
  slug: 'comparing-two-drivers',
  title: 'Comparing two drivers without fooling yourself',
  summary: 'The delta line, mini-sectors and head-to-head counts, and the traps that make one driver look better for reasons that are not about driving.',
  topic: 'data',
  level: 'intermediate',
  minutes: 6,
  checked: '2026-12-07',
  edition: 'data and charts of this site',
  keywords: ['compare drivers', 'delta', 'mini-sector', 'teammate', 'head to head', 'sample size', 'confidence interval', 'who is faster'],
  related: ['reading-a-speed-trace', 'race-pace-and-stints', 'data-limits'],
  blocks: [
    { type: 'h2', id: 'delta', text: 'One lap: the delta' },
    {
      type: 'p',
      text: 'The delta chart shows the time gap between two laps at every point of the track. The first lap you select is the reference. When the line rises, the other driver is losing time there; when it falls, they are gaining.',
    },
    {
      type: 'p',
      text: 'Read the slopes, not the height. A line sitting at plus three tenths along a straight means the time was lost earlier and nothing is changing now. The steep sections are the places to look at in the speed trace.',
    },
    {
      type: 'p',
      text: 'The track map says the same thing in colour: the lap is split into 25 equal mini-sectors, each painted for whoever was quickest through it. A driver can win more mini-sectors and still lose the lap, by losing a lot in a few places.',
    },

    { type: 'h2', id: 'fair', text: 'Is the comparison fair?' },
    {
      type: 'list',
      items: [
        'Same car: only teammates remove the largest difference of all.',
        'Same conditions: track grip improves through a session, so a later lap has an advantage.',
        'Same tyres: compound and age can be worth more than the drivers’ difference.',
        'Same task: a slipstream on the straight, or a different amount of fuel, changes the picture.',
      ],
    },

    { type: 'h2', id: 'seasons', text: 'Many races: head-to-head' },
    {
      type: 'p',
      text: 'The Compare page counts who finished ahead when both were in the same session. It is simple and hard to argue with, but it hides how big the gap was, and a car failure counts against a driver who did nothing wrong.',
    },
    {
      type: 'callout',
      tone: 'tip',
      title: 'Small numbers swing wildly',
      text: 'Winning four races out of six looks dominant, but with so few the honest answer is that either driver could be the better one. Look at the interval printed next to the percentage before believing it.',
    },
    { type: 'link', to: '/compare', text: 'Open the head-to-head comparison' },
    {
      type: 'detail',
      summary: 'Technical detail: how the numbers are built',
      blocks: [
        {
          type: 'p',
          text: 'The delta is the time of the compared lap minus the time of the reference lap on a shared 10 metre distance grid. Each lap is rescaled to its official lap time, so the line ends at the same gap the timing screens show. Gaps under about 0.05 seconds are inside the measurement error.',
        },
        {
          type: 'p',
          text: 'The 95 % range on the head-to-head percentages is a Wilson score interval, which behaves sensibly when there are few races or the result is close to all or nothing.',
        },
      ],
    },
  ],
};
