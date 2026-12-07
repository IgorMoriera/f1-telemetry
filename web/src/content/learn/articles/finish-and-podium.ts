import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const finishAndPodium: Article = {
  slug: 'finish-and-podium',
  title: 'The finish, the podium and the press',
  summary: 'What the chequered flag does, why drivers may not accept anything on the way back, how the podium ceremony is staged and who has to talk to the media.',
  topic: 'races',
  level: 'beginner',
  minutes: 5,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09)',
  keywords: ['podium', 'trophy', 'trophies', 'national anthem', 'drivers parade', 'interviews', 'press conference', 'cool-down lap', 'celebration', 'donuts'],
  related: ['after-the-race', 'race-distance', 'team-at-the-track'],
  blocks: [
    { type: 'h2', id: 'flag', text: 'The chequered flag' },
    {
      type: 'rule',
      text: 'The chequered flag ends the session. It is shown at the Control Line on the track as soon as the leading car has covered the full distance, with separate rules when the time limit ends a race first.',
      refs: [B('B5.16.1')],
    },
    {
      type: 'rule',
      text: 'If the flag is shown early by mistake, the session counts as finished when the leader last crossed the line before it. If it is shown late, it counts as finished when it should have.',
      refs: [B('B5.16.2')],
    },
    { type: 'link', to: '/learn/race-distance', text: 'How many laps a race has, and the time limits' },

    { type: 'h2', id: 'back', text: 'The lap back' },
    {
      type: 'rule',
      text: 'After the flag every car goes round the circuit straight to parc fermé, without unnecessary delay, without receiving any object and without help, except from marshals if needed.',
      refs: [B('B5.16.3')],
    },
    {
      type: 'rule',
      text: 'The race winner may celebrate on the way, as long as it is safe, does not call the legality of the car into question and does not delay the podium ceremony.',
      refs: [B('B5.16.3')],
    },
    {
      type: 'p',
      text: 'The ban on receiving objects matters because the car and driver may still be weighed. Anything picked up on the way could change the result of that check.',
    },
    { type: 'link', to: '/learn/after-the-race', text: 'Parc fermé, the scales and what the FIA measures' },

    { type: 'h2', id: 'podium', text: 'The podium' },
    {
      type: 'rule',
      text: 'The first three drivers and a representative of the winning constructor must attend the ceremony. The three drivers keep their driving suits done up to the neck while it lasts.',
      refs: [B('B10.2.1'), B('B10.2.2')],
    },
    {
      type: 'rule',
      text: 'The national anthems of the winning driver and of the winning constructor are played.',
      refs: [B('Appendix B4, item 3')],
    },
    {
      type: 'table',
      caption: 'The four trophies',
      head: ['Trophy', 'Height', 'Presented by (except Monaco)'],
      rows: [
        ['Winning driver', '50 to 65 cm', 'Head of state or prime minister of the host country, or the FIA President'],
        ['Winning constructor', '50 to 65 cm', 'Representative of the event’s title sponsor'],
        ['Second driver', '35 to 45 cm', 'President of the national motorsport authority, or another dignitary'],
        ['Third driver', '35 to 45 cm', 'President of the national motorsport authority'],
      ],
      refs: [B('Appendix B4, items 4 and 11')],
    },
    {
      type: 'rule',
      text: 'No trophy may weigh more than 5 kg, and they must take the form of traditional cups.',
      refs: [B('Appendix B4, item 4')],
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'When there is no podium',
      text: 'If a race awards no points, the ceremony does not take place. The television interviews are held at the time it would have happened (B10.2.4).',
    },

    { type: 'h2', id: 'media', text: 'Talking to the media' },
    {
      type: 'rule',
      text: 'After the ceremony the top three stay available for television interviews and the press conference. Every other finisher must be available for interviews straight after being weighed.',
      refs: [B('B10.2.1'), B('B10.1.4 e')],
    },
    {
      type: 'rule',
      text: 'A driver who retires must also be available for interviews after returning to the paddock.',
      refs: [B('B10.1.4 c')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: the duties before the start and for team bosses',
      blocks: [
        {
          type: 'rule',
          text: 'All drivers attend a 30-minute parade or presentation starting two hours before the formation lap, and must be at the front of the grid for the national anthem at least 16 minutes before it.',
          refs: [B('B10.1.4 a'), B('B10.1.4 b')],
        },
        {
          type: 'rule',
          text: 'During the race each team makes at least one senior spokesperson available to accredited television crews.',
          refs: [B('B10.1.4 f')],
        },
        {
          type: 'rule',
          text: 'The parc fermé should be as close to the podium as possible, and a course car goes out to collect any top-three finisher stranded on the circuit.',
          refs: [B('Appendix B4, item 7')],
        },
      ],
    },
  ],
};
