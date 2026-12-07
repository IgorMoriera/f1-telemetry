import type { Article } from '../types';

export const dataLimits: Article = {
  slug: 'data-limits',
  title: 'Where the data comes from, and what it cannot tell you',
  summary: 'The public sources behind the charts, how coarse the telemetry is, what is missing altogether and how to check a number yourself.',
  topic: 'data',
  level: 'beginner',
  minutes: 4,
  checked: '2026-12-07',
  edition: 'data and charts of this site',
  keywords: ['data sources', 'openf1', 'f1db', 'limitations', 'accuracy', 'sampling', 'missing data', 'sql lab', 'unofficial'],
  related: ['reading-a-speed-trace', 'radio-and-telemetry', 'comparing-two-drivers'],
  blocks: [
    { type: 'h2', id: 'sources', text: 'The sources' },
    {
      type: 'list',
      items: [
        'OpenF1: laps, stints, pit stops, weather, race control messages and car telemetry from 2023.',
        'TracingInsights: the same kinds of session data for 2018 to 2022.',
        'f1db: results, standings, drivers, teams, circuits and calendars since 1950.',
        'MultiViewer circuit data: corner numbers and positions.',
      ],
    },
    {
      type: 'p',
      text: 'These are independent projects, not the teams’ own data and not an official service. This site is not connected with Formula 1, the FIA or any team.',
    },

    { type: 'h2', id: 'missing', text: 'What is not there' },
    {
      type: 'list',
      items: [
        'Tyre temperatures, tyre wear, fuel load and engine modes.',
        'How hard the brake was pressed: only whether it was.',
        'Steering angle and the forces on the car.',
        'The state of the car’s electrical energy.',
        'What the team told the driver to do, beyond what was broadcast.',
      ],
    },
    {
      type: 'p',
      text: 'When a chart shows that a driver was slower somewhere, it shows what happened and not why. Saving tyres, saving energy, traffic and a damaged part can all look like the same slow corner.',
    },

    { type: 'h2', id: 'which-laps', text: 'Which laps have telemetry' },
    {
      type: 'p',
      text: 'Every lap time is listed, but speed, throttle, brake and gear are kept only for part of the laps, to keep the files small enough to load in a browser.',
    },
    {
      type: 'list',
      items: [
        'Races and sprints: the representative laps and the laps behind a Safety Car or Virtual Safety Car, without in-laps and out-laps.',
        'Qualifying and sprint qualifying: the timed laps within 107 % of the best lap of the session.',
        'Practice: only the three fastest laps of each driver.',
      ],
    },

    { type: 'h2', id: 'check', text: 'Checking for yourself' },
    {
      type: 'p',
      text: 'Every chart has an “i” button with its method and limits. The data behind the site is public, and the SQL Lab lets you run your own query on it in the browser.',
    },
    { type: 'link', to: '/about', text: 'Sources and licences' },
    {
      type: 'detail',
      summary: 'Technical detail: gaps and rounding',
      blocks: [
        {
          type: 'p',
          text: 'Car telemetry arrives about 3.7 times a second, and position data is matched to it afterwards. Some sessions have gaps in the source, and a lap with too little data may be missing from the telemetry charts even though its lap time is listed.',
        },
        {
          type: 'p',
          text: 'Sources can disagree with the final official result, for example when a penalty is applied hours after a race. For results and standings, the FIA’s classification is the one that counts.',
        },
      ],
    },
  ],
};
