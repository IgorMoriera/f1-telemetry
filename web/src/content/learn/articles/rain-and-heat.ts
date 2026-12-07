import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const rainAndHeat: Article = {
  slug: 'rain-and-heat',
  title: 'When the weather turns: wet track, low grip and heat',
  summary: 'What changes when the Race Director declares low grip conditions or a wet track, and the extra rules that apply when a heat hazard is declared.',
  topic: 'rules',
  level: 'beginner',
  minutes: 5,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09)',
  keywords: ['rain', 'wet race', 'wet track', 'low grip', 'weather', 'heat hazard', 'driver cooling', 'rear light', 'spray'],
  related: ['tyres', 'red-flags-and-restarts', 'overtaking-and-active-aero'],
  blocks: [
    { type: 'h2', id: 'grip', text: 'Low grip conditions' },
    {
      type: 'rule',
      text: 'The Race Director may declare low grip conditions at any time, and later declare normal grip again. In qualifying sessions, normal grip can only be declared with more than five minutes left in the part being run.',
      refs: [B('B1.5.11')],
    },
    {
      type: 'rule',
      text: 'While low grip conditions apply, Overtake is disabled, and the moving wings may only be partly activated: the front wing goes to its straight position while the rear flap stays in its cornering position.',
      refs: [B('B7.2.2 d'), B('B7.1.2 b'), B('B7.1.1 d')],
    },
    {
      type: 'p',
      text: 'Keeping the rear flap closed keeps downforce on the driven wheels, where a loss of grip is most likely to spin the car.',
    },
    { type: 'link', to: '/learn/overtaking-and-active-aero', text: 'How the moving wings and Overtake work' },

    { type: 'h2', id: 'wet', text: 'A wet track' },
    {
      type: 'rule',
      text: 'In free practice, intermediate and wet tyres may be used only after the Race Director declares the track wet. After that, any tyre may be used for the rest of the session.',
      refs: [B('B6.3.5')],
    },
    {
      type: 'rule',
      text: 'The rear lights must be on whenever a car is on intermediate or wet tyres.',
      refs: [B('B1.5.5 a')],
    },
    {
      type: 'rule',
      text: 'The 107 % qualifying limit does not apply when the track has been declared wet.',
      refs: [B('B2.4.3 b')],
    },
    {
      type: 'rule',
      text: 'A driver who has used intermediates or wets in a race is no longer required to use two different dry compounds.',
      refs: [B('B6.3.6')],
    },
    {
      type: 'callout',
      tone: 'tip',
      title: 'Reading wet lap times',
      text: 'On a drying or flooding track, a lap set a few minutes later can be seconds faster for no reason to do with the driver. Compare laps set close together in time.',
    },

    { type: 'h2', id: 'heat', text: 'Heat' },
    {
      type: 'rule',
      text: 'A heat hazard may be declared 24 hours ahead when the forecast heat index for a race or Sprint is above 31.0 °C, or at the Race Director’s discretion.',
      refs: [B('B1.5.10')],
    },
    {
      type: 'rule',
      text: 'The driver cooling system must then be fitted. A driver may choose not to wear its personal items, and 0.5 kg of ballast goes in the cockpit to make up the difference.',
      refs: [B('B1.5.10 a'), B('B1.5.10 b')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: weight, and the grip of the road',
      blocks: [
        {
          type: 'rule',
          text: 'The minimum mass of the car goes up by 5 kg for a session with a declared heat hazard, to cover the cooling equipment.',
          refs: [B('B1.5.10 c'), { doc: 'sec-c', article: 'C4.6' }],
        },
        {
          type: 'rule',
          text: 'Apart from driving on it, teams may not try to change the grip of any part of the track.',
          refs: [B('B1.1.4')],
        },
      ],
    },
  ],
};
