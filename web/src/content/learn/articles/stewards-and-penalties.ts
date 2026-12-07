import type { Article, Ref } from '../types';

const A = (article: string): Ref => ({ doc: 'sec-a', article });
const B = (article: string): Ref => ({ doc: 'sec-b', article });
const IB = (article: string): Ref => ({ doc: 'isc-b', article });

export const stewardsAndPenalties: Article = {
  slug: 'stewards-and-penalties',
  title: 'The stewards: how penalties are decided and what each one means',
  summary: 'Who investigates an incident, the one principle behind “no further action”, the full menu of penalties and how each is served, and how licence penalty points can lead to a race ban.',
  topic: 'stewards',
  level: 'intermediate',
  minutes: 10,
  checked: '2026-12-07',
  edition: '2026 regulations (Sections A and B; ISC Appendix B, 2025)',
  keywords: ['stewards', 'penalty', '5 second', '10 second', 'drive through', 'stop and go', 'grid drop', 'reprimand', 'disqualification', 'licence', 'penalty points', 'track limits', 'investigation', 'appeal'],
  related: ['flags-and-safety-car', 'after-the-race', 'weekend-and-qualifying'],
  blocks: [
    { type: 'h2', id: 'who-decides', text: 'Who decides, and how it starts' },
    {
      type: 'rule',
      text: 'The Race Director may report an on-track incident or a suspected breach of the rules to the stewards. The stewards decide whether to open an investigation and can also investigate something they spotted themselves.',
      refs: [B('B1.9.1'), B('B1.9.2')],
    },
    {
      type: 'rule',
      text: 'When an incident is under investigation a message tells every team which drivers are involved. If that message is shown within 60 minutes of the end of a race, the drivers concerned cannot leave the circuit without the stewards’ consent.',
      refs: [B('B1.9.2')],
    },
    {
      type: 'callout',
      tone: 'tip',
      title: 'Where to read the actual decisions',
      text: 'Each decision is published as an FIA document with the stewards’ reasoning. This site indexes them race by race, so you can read the decision next to the data of that race.',
    },
    { type: 'link', to: '/fia', text: 'Browse the stewards’ documents by race →' },

    { type: 'h2', id: 'the-principle', text: 'The principle behind “no further action”' },
    {
      type: 'rule',
      text: 'Unless it is clear to the stewards that a driver was wholly or predominantly to blame for an incident, no penalty is imposed.',
      refs: [B('B1.9.3')],
      quote: 'wholly or predominantly to blame',
    },
    {
      type: 'p',
      text: 'This is why “racing incidents” and shared blame often end with no penalty. The test is not “was there contact?” but “was one driver clearly responsible?”. The same article lets the stewards use the penalties written in these regulations in addition to, or instead of, the ones available under the International Sporting Code.',
    },

    { type: 'h2', id: 'driving-standards', text: 'The driving rules the stewards apply' },
    {
      type: 'list',
      items: [
        '**Track limits.** A driver has left the track when no part of the car is in contact with it. The white lines count as track; the kerbs do not. A driver who leaves the track may rejoin only when it is safe and without gaining a lasting advantage, and the Race Director may let the driver give the advantage back (B1.8.6).',
        '**Dangerous driving.** A car may never be driven unnecessarily slowly, erratically or in a way that could endanger others (B1.8.5).',
        '**Damaged cars.** A car with obvious structural damage or a major fault must leave the track as soon as it is safe (B1.8.7).',
        '**Flags.** Yellow-flag and VSC/Safety Car obligations are checked afterwards; a driver who is faster than the limit in a VSC or Safety Car period can be penalised (B1.8.4, B5.12.2 b, B5.13.2 b).',
        '**Parc fermé and weighing** breaches also go to the stewards (B3.2.5, B3.5.3).',
      ],
    },

    { type: 'h2', id: 'the-menu', text: 'The menu of penalties' },
    { type: 'anim', id: 'stewards', caption: 'Two things in one: the menu of penalties with how each one is served, and a simulated Super Licence, where penalty points build up, expire and can trigger a race ban.' },
    {
      type: 'rule',
      text: 'For an incident in a race or sprint the stewards may impose any one of: a 5-second time penalty; a 10-second time penalty; a drive-through; a ten-second stop-and-go; a time penalty; a driver reprimand; a team reprimand; a drop of any number of grid places at the next sprint or race within the following 12 months; disqualification; or suspension from the next Competition.',
      refs: [B('B1.9.5')],
    },
    {
      type: 'rule',
      text: 'Five reprimands in one championship, at least four of them for driving, give the driver an automatic ten-place grid penalty.',
      refs: [B('B1.9.5 f')],
    },
    {
      type: 'rule',
      text: 'For an incident in qualifying (or practice-style sessions) the stewards can delete lap times or drop the driver a number of grid places. These are normally looked at after the session, unless the infringement is completely clear.',
      refs: [B('B1.9.4')],
    },
    {
      type: 'table',
      caption: 'How the four “in-race” penalties are served.',
      head: ['Penalty', 'How it is served', 'If imposed in the last 3 laps', 'If imposed after the end'],
      rows: [
        ['5-second', 'Stop at your pit box for at least 5 s the next time you enter the pit lane. The car may not be worked on until it has stood still for the full time. If the driver makes no further stop, 5 s are added to the race time instead.', 'No special rule', '+5 s'],
        ['10-second', 'Same, for 10 s.', 'No special rule', '+10 s'],
        ['Drive-through', 'Enter the pit lane and rejoin without stopping, after crossing the Control Line on track no more than twice from the moment of notification.', 'The driver may cross the line three times, and 20 s is added to the race time', '+20 s'],
        ['Stop-and-go (10 s)', 'Enter the pits, stop at the pit box for at least 10 s and rejoin, within two crossings. No work on the car.', 'The driver may cross the line three times, and 30 s is added to the race time', '+30 s'],
      ],
      refs: [B('B1.9.6')],
    },
    {
      type: 'p',
      text: 'A drive-through or stop-and-go cannot be served during a VSC or after the Safety Car has been deployed (unless the driver was already in the pit entry). If a driver cannot serve a penalty because the car retired or was unclassified, the stewards may give a grid penalty at the driver’s next race (B1.9.6 e).',
    },

    { type: 'h2', id: 'licence-points', text: 'Penalty points on the Super Licence' },
    {
      type: 'rule',
      text: 'When the stewards impose a penalty other than a reprimand or a fine, they may also add penalty points to the driver’s Super Licence. At 12 points the driver is suspended for the next Competition and 12 points are then removed. Each point stays for 12 months and is removed on its anniversary.',
      refs: [A('A3.3.1 b')],
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'The simulator is an illustration',
      text: 'The article does not say which points are removed when a driver’s total goes above 12 at once. The simulator removes the oldest first. The dates and points in the animation are invented to show how the mechanism works; they are not any real driver’s record. The number of points for a specific offence is not in the articles cited here.',
    },

    { type: 'h2', id: 'appeals-and-fines', text: 'Appeals, and fines for misconduct' },
    {
      type: 'rule',
      text: 'Appeals are not allowed against the penalties listed in B1.9.5 a to h (time penalties, drive-through, stop-and-go, reprimands and grid drops), against any penalty for a qualifying incident (B1.9.4), against the stewards’ decisions on the grid procedure, or against penalty points on the Super Licence. Disqualification and suspension are not on that list.',
      refs: [B('B1.9.7'), A('A3.3.1 b')],
    },
    {
      type: 'rule',
      text: 'Off-track misconduct is handled with a separate scale. The Stewards’ Penalty Guidelines are explicitly “a guideline only”; the stewards keep their discretion, considering mitigating and aggravating circumstances. For example, offences such as insulting language in a controlled environment can bring a fine of up to €5,000, while political, religious or personal statements that breach the FIA’s neutrality principle can bring up to €20,000.',
      refs: [IB('Notes 1-5'), IB('Offences table')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: why the penalty is a time and not a position',
      blocks: [
        {
          type: 'p',
          text: 'Time penalties are added to the elapsed race time and the classification is recomputed, so a 5-second penalty only changes the order if another car finished within 5 seconds behind. This is why data-driven views (gaps, undercuts) matter for understanding why a penalty did or did not change the result.',
        },
        {
          type: 'p',
          text: 'Penalty decisions are published by the FIA as separate documents. On this site each race page lists them with a link to the original PDF, which is always the authoritative text.',
        },
      ],
    },
  ],
};
