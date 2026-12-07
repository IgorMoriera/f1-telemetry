import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const safetyCarInDetail: Article = {
  slug: 'safety-car-in-detail',
  title: 'Behind the Safety Car: queueing, unlapping and the restart',
  summary: 'The finer rules of a neutralised race: how fast you must come round to join the queue, who may overtake, how lapped cars get their lap back and what happens on the last lap.',
  topic: 'rules',
  level: 'intermediate',
  minutes: 7,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09)',
  keywords: ['unlapping', 'lapped cars may overtake', 'restart after neutralisation', 'minimum time', 'ten car lengths', 'safety car line', 'last lap neutralised'],
  related: ['flags-and-safety-car', 'red-flags-and-restarts', 'pit-lane'],
  blocks: [
    { type: 'h2', id: 'joining', text: 'Slowing down and joining the queue' },
    {
      type: 'rule',
      text: 'The Safety Car is used only when competitors or officials are in immediate physical danger and the race does not need to be stopped. It joins the track wherever the leader happens to be.',
      refs: [B('B5.13'), B('B5.13.1')],
    },
    {
      type: 'rule',
      text: 'From the announcement until each car has crossed the first safety car line for the second time, drivers must stay above a minimum time set by the car’s electronics in every marshalling sector and at both safety car lines. Being too fast can bring a time penalty, a drive-through or a stop-and-go.',
      refs: [B('B5.13.2 b')],
    },
    {
      type: 'rule',
      text: 'In the queue, cars stay no more than ten car lengths apart. The Race Director may double that to twenty in poor visibility.',
      refs: [B('B5.13.2 b')],
    },

    { type: 'h2', id: 'overtaking', text: 'When overtaking is still allowed' },
    {
      type: 'p',
      text: 'The base rule is no overtaking until a driver passes the Control Line after the Safety Car has headed into the pit entry. The exceptions are narrow:',
    },
    {
      type: 'list',
      items: [
        'The Safety Car shows its green light, telling cars to pass it.',
        'A car entering the pits may pass others after the first safety car line; one leaving may pass before the second.',
        'Cars in the pit lane may pass each other there, and a car stopping at its garage may be passed.',
        'A car that slows with an obvious problem may be passed.',
        'The returning Safety Car may be passed once it reaches the first safety car line.',
      ],
    },
    {
      type: 'rule',
      text: 'These exceptions are written into the regulation; any other pass under the Safety Car is not allowed.',
      refs: [B('B5.13.2 c')],
    },

    { type: 'h2', id: 'unlapping', text: 'Lapped cars get their lap back' },
    {
      type: 'rule',
      text: 'If the Race Director considers it safe, the message “LAPPED CARS MAY NOW OVERTAKE” is sent. Lapped cars must then pass the cars on the lead lap and the Safety Car, go round and rejoin at the back.',
      refs: [B('B5.13.4 c')],
    },
    {
      type: 'rule',
      text: 'While they pass, the cars on the lead lap must stay on the racing line unless that cannot be avoided.',
      refs: [B('B5.13.4 c')],
    },
    {
      type: 'rule',
      text: 'Unless the Race Director still needs the Safety Car, it comes in at the end of the lap following that message. It does not wait for the unlapped cars to reach the queue.',
      refs: [B('B5.13.5 b')],
    },

    { type: 'h2', id: 'restart', text: 'Getting going again' },
    {
      type: 'rule',
      text: '“SAFETY CAR IN THIS LAP” is announced and its orange lights go out. From then the leader sets the pace and may drop back. Nobody may brake or accelerate erratically, or put any part of their car alongside the car ahead, until the Safety Car has entered the pit entry.',
      refs: [B('B5.13.6')],
    },
    {
      type: 'rule',
      text: 'Every lap behind the Safety Car counts as a lap of the race.',
      refs: [B('B5.13.7')],
    },

    { type: 'h2', id: 'last-lap', text: 'If it is still out on the last lap' },
    {
      type: 'rule',
      text: 'Normally the Safety Car pits at the end of the final lap and the cars take the chequered flag without overtaking. If it is still needed, it leads the field over the line.',
      refs: [B('B5.13.8')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: driving through the pit lane, and pit stops',
      blocks: [
        {
          type: 'rule',
          text: 'The Race Director may send the Safety Car and the field through the pit lane. Failing to follow earns a drive-through penalty.',
          refs: [B('B5.13.3')],
        },
        {
          type: 'rule',
          text: 'Apart from that case, a car may enter the pits under the Safety Car only to change tyres.',
          refs: [B('B5.13.3')],
        },
        {
          type: 'p',
          text: 'In the lap data, laps run under the Safety Car carry their own track status. Leave them out when you compare race pace.',
        },
      ],
    },
  ],
};
