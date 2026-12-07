import type { Article, Ref } from '../types';

const C = (article: string): Ref => ({ doc: 'sec-c', article });

export const radioAndTelemetry: Article = {
  slug: 'radio-and-telemetry',
  title: 'Radio, telemetry and the black box',
  summary: 'Data flows from the car to the pits but not the other way. What the team radio may carry, who can listen, and the safety electronics every car and driver wears.',
  topic: 'cars',
  level: 'intermediate',
  minutes: 5,
  checked: '2026-12-07',
  edition: '2026 regulations (Section C, Issue 21)',
  keywords: ['radio', 'team radio', 'telemetry', 'black box', 'adr', 'data', 'sensors', 'cameras', 'cockpit lights', 'transponder', 'pit wall'],
  related: ['driver-aids', 'driver-protection', 'team-at-the-track'],
  blocks: [
    { type: 'h2', id: 'one-way', text: 'Telemetry goes one way' },
    {
      type: 'rule',
      text: 'Every car carries a standard car-to-team telemetry system. Sending telemetry from the team to the car is prohibited, apart from the FIA marshalling system and the handshake the link needs to work.',
      refs: [C('C8.5.1'), C('C8.5.3')],
    },
    {
      type: 'p',
      text: 'Engineers can see temperatures, pressures and driver inputs as they happen, but they cannot change a setting from the garage. To change something, they have to ask the driver to do it with the controls in the cockpit. That is why so much of the radio traffic is settings.',
    },

    { type: 'h2', id: 'radio', text: 'The team radio' },
    {
      type: 'rule',
      text: 'The voice radio is a standard system. Apart from authorised connections to the standard control unit it stands alone, carries no other data, and all of it is open to the FIA and to broadcasters.',
      refs: [C('C8.8.1'), C('C8.8.2')],
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'What you hear on television',
      text: 'Broadcasters have access to the channel, but what goes on air is an edited selection, often played with a delay. A message heard late in a broadcast may have been sent laps earlier.',
    },

    { type: 'h2', id: 'safety', text: 'The safety electronics' },
    {
      type: 'table',
      caption: 'Carried for accident analysis and rescue',
      head: ['Item', 'Where'],
      rows: [
        ['Accident data recorder', 'In the car'],
        ['External 500 g accelerometer', 'In the car'],
        ['High-speed camera', 'In the car'],
        ['In-ear accelerometers', 'Worn by the driver'],
        ['Biometric devices', 'Worn by the driver'],
      ],
      refs: [C('C8.9')],
    },
    {
      type: 'rule',
      text: 'Red, blue and yellow lights sit in the driver’s line of sight and repeat track signals inside the cockpit. A separate light on top of the survival cell tells rescue crews how severe an impact was.',
      refs: [C('C8.12'), C('C8.13')],
    },
    {
      type: 'rule',
      text: 'After an accident the team must give the FIA access to the recorder. Conclusions about the cause may only be published in a report agreed by the team and the FIA.',
      refs: [C('C8.10')],
    },

    { type: 'h2', id: 'public', text: 'What reaches the public' },
    {
      type: 'p',
      text: 'The charts on this site do not come from the team telemetry described above, which is private to each team. They come from public timing and broadcast feeds, sampled far less often and with fewer channels.',
    },
    {
      type: 'detail',
      summary: 'Technical detail: timing, positioning and cameras',
      blocks: [
        {
          type: 'rule',
          text: 'Each car carries two timing transponders supplied by the official timekeepers.',
          refs: [C('C8.15')],
        },
        {
          type: 'rule',
          text: 'A marshalling system reports each car’s position and gives race control a two-way link with the car.',
          refs: [C('C8.11.1')],
        },
        {
          type: 'rule',
          text: 'There are six positions for cameras or dummy camera housings. A housing must match the size, shape and mass of the camera it stands in for.',
          refs: [C('C8.16.1'), C('C8.16.3')],
        },
      ],
    },
  ],
};
