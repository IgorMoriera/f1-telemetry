import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const raceStart: Article = {
  slug: 'race-start',
  title: 'The start: the countdown, five red lights and false starts',
  summary: 'Everything that happens between the cars leaving the pits and the lights going out, and what can send a driver to the pit lane or earn a penalty before the first corner.',
  topic: 'races',
  level: 'beginner',
  minutes: 8,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09)',
  keywords: ['start', 'race start', 'formation lap', 'lights out', 'red lights', 'false start', 'jump start', 'aborted start', 'rolling start', 'standing start', 'grid procedure', 'pit lane start', 'reconnaissance lap'],
  related: ['weekend-and-qualifying', 'flags-and-safety-car', 'race-distance'],
  blocks: [
    { type: 'h2', id: 'countdown', text: 'The countdown' },
    {
      type: 'rule',
      text: 'Before the start, drivers drive from the pits to the grid on “reconnaissance” laps. For a race the pit exit opens 40 minutes before the formation lap and stays open for 10 minutes; for a sprint it opens 30 minutes before, for 5 minutes, and allows one lap.',
      refs: [B('B5.2.2')],
    },
    {
      type: 'table',
      caption: 'Signals before the formation lap, each with an audible warning',
      head: ['Signal', 'What must happen'],
      rows: [
        ['10 minutes', 'Everyone except drivers, officials and team technical staff leaves the grid'],
        ['5 minutes', 'All wheels must be fitted and tyre blankets disconnected from power; staff start to leave'],
        ['3 minutes', 'No more than 16 people from each team may remain on the grid'],
        ['1 minute', 'Engines are started and the team leaves'],
        ['15 seconds', 'Nobody may be touching a car and no equipment may be connected'],
      ],
      refs: [B('B5.5.1'), B('B5.5.2'), B('B5.5.3'), B('B5.5.4'), B('B5.5.5')],
    },
    {
      type: 'rule',
      text: 'A car without all its wheels fitted at the 5-minute signal earns a stop-and-go penalty. A car still being touched or connected after the 15-second signal must start from the pit lane.',
      refs: [B('B5.5.3 a'), B('B5.5.5 a')],
    },

    { type: 'h2', id: 'formation', text: 'The formation lap' },
    {
      type: 'rule',
      text: 'The field leaves behind the car on pole and must stay as tight as possible. Practice starts are forbidden. Overtaking is allowed only to get back past cars that had to go around a delayed one.',
      refs: [B('B5.6.1'), B('B5.6.3'), B('B5.6.4')],
    },
    {
      type: 'rule',
      text: 'A delayed driver who has not recovered their place before the first safety car line must start from the end of the pit lane.',
      refs: [B('B5.6.4')],
    },

    { type: 'h2', id: 'lights', text: 'Five red lights, then none' },
    {
      type: 'rule',
      text: 'Once every car has stopped on the grid, the light panels flash blue for five seconds. Then five red lights come on, one per second. After the fifth, the starter chooses the moment to switch them all off: that is the start.',
      refs: [B('B5.7.2')],
    },
    {
      type: 'p',
      text: 'The pause after the fifth light is not fixed on purpose. A driver cannot count it, only react to the lights going out.',
    },
    {
      type: 'rule',
      text: 'A false start is judged on position, not only on timing: after the third red light the car must stay still until the lights go out, and no part of the front tyres’ contact patch may be outside the grid box lines at the front or sides. The stewards may give a 5-second or 10-second penalty, a drive-through or a stop-and-go.',
      refs: [B('B5.11.1')],
    },

    { type: 'h2', id: 'problems', text: 'When something goes wrong' },
    {
      type: 'rule',
      text: 'A driver stuck on the grid raises their hands. Marshals wave yellow flags and, when it is safe, push the car into the pit lane, where the team may try to start it. It can join once the race has started.',
      refs: [B('B5.7.1 a')],
    },
    {
      type: 'list',
      items: [
        '**Delayed start**: the formation lap has not begun yet. Orange lights show, and the countdown restarts from the 10-minute signal (B5.4).',
        '**Aborted start**: a problem after the formation lap. Teams may return to the grid and the countdown restarts. The driver who caused it, if able to race, starts from the pit lane (B5.8).',
        '**Extra formation lap**: a smaller problem. The field goes round again. The driver who caused it starts from the pit lane (B5.9).',
      ],
    },
    {
      type: 'rule',
      text: 'Every aborted start and every extra formation lap shortens the race by one lap.',
      refs: [B('B5.8.3'), B('B5.9.5')],
    },
    { type: 'link', to: '/learn/race-distance', text: 'How the race distance is calculated in the first place →' },

    { type: 'h2', id: 'wet-start', text: 'Starting in bad conditions' },
    {
      type: 'rule',
      text: 'If the track is not fit for a normal start, the formation laps can be run behind the Safety Car. When conditions improve, the Race Director chooses a standing start from the grid, or a rolling start in which the Safety Car pulls in and the race begins as the leader crosses the Control Line, with no overtaking before the line.',
      refs: [B('B5.10.1'), B('B5.10.8'), B('B5.10.9')],
    },
    {
      type: 'rule',
      text: 'Laps driven behind the Safety Car before the start count against the distance: the race is shortened by the number of those laps minus one.',
      refs: [B('B5.10.7')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: pit lane starters',
      blocks: [
        {
          type: 'rule',
          text: 'Drivers starting from the pit lane may do the reconnaissance laps, but then stay in the garage until the pit exit closes, and line up in the fast lane. A car arriving after the 5-minute signal goes behind those already there.',
          refs: [B('B5.3.1'), B('B5.3.2')],
        },
        {
          type: 'rule',
          text: 'In the fast lane the team may start the engine, handle cooling and heating devices, make changes for driver comfort, change wheels and tyres and adjust the front wing by hand, until 15 seconds before the formation lap.',
          refs: [B('B5.3.3')],
        },
        {
          type: 'rule',
          text: 'They join the formation lap after the rest of the field has passed the pit exit, return to the pit lane at the end of it and start the race once the field has gone by.',
          refs: [B('B5.6.1'), B('B5.7.3')],
        },
      ],
    },
  ],
};
