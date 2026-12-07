import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });
const H = (article: string): Ref => ({ doc: 'isc-h', article });

export const flagsAndSafetyCar: Article = {
  slug: 'flags-and-safety-car',
  title: 'Flags, the Virtual Safety Car and the Safety Car',
  summary: 'What each flag asks of a driver, and the step-by-step difference between a yellow flag, a Virtual Safety Car, a Safety Car and a red flag.',
  topic: 'rules',
  level: 'beginner',
  minutes: 8,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09; ISC Appendix H, 2026)',
  keywords: ['flags', 'yellow', 'double yellow', 'vsc', 'safety car', 'red flag', 'blue flag', 'light blue', 'black flag', 'chequered', 'overtaking', 'lapped cars'],
  related: ['stewards-and-penalties', 'race-distance'],
  blocks: [
    { type: 'h2', id: 'flags', text: 'The flags, in plain words' },
    {
      type: 'p',
      text: 'Flags are the sport’s traffic signals. They are waved at marshal posts around the circuit and repeated on light panels and on the steering-wheel display, and the regulations say the lights have the same meaning and the same regulatory weight as the flags.',
    },
    {
      type: 'rule',
      text: 'The light signals on the trackside panels and on the car’s steering-wheel display carry the same meaning as the flags.',
      refs: [B('B1.8.4')],
    },
    {
      type: 'table',
      caption: 'What each flag means for the driver.',
      head: ['Flag', 'What the driver must do', 'Source'],
      rows: [
        ['Green', 'Track is clear. Shown at the post after an incident to end the yellow flag zone.', 'App. H 2.5.5 (g)'],
        ['Single waved yellow', 'Slow down, do not overtake, be ready to change direction. A hazard is beside or partly on the track. The driver is expected to have braked earlier or visibly reduced speed.', 'App. H 2.5.5 (b); B1.8.4 a'],
        ['Double waved yellow', 'Slow down significantly, do not overtake, be ready to change direction or stop. The track is blocked or marshals are working on it. In practice and qualifying the driver must abandon the lap.', 'App. H 2.5.5 (b); B1.8.4 b'],
        ['Yellow with red stripes', 'Less grip ahead because of oil or water. Shown motionless, for at least four laps unless the track recovers first.', 'App. H 2.5.5 (d)'],
        ['Light blue', 'In a race: a faster car is about to lap you; let it pass at the first opportunity. In practice: a faster car is close behind. Also shown to a car leaving the pits when traffic is approaching.', 'App. H 2.5.5 (e)'],
        ['White', 'A much slower vehicle is on that stretch of track.', 'App. H 2.5.5 (f)'],
        ['Red', 'The session or race is stopped. Cars slow down and return to the pits.', 'App. H 2.5.4.1 (b)'],
        ['Black and white chequered', 'End of the session or race.', 'App. H 2.5.4.1 (c)'],
        ['Black, shown with a car number', 'The driver must stop at the pits on the next approach to the pit entry. Only the Stewards decide to show it.', 'App. H 2.5.4.1 (d)'],
        ['Black with an orange disc', 'The car has a mechanical problem that is a danger to the driver or others; stop at the pits on the next lap.', 'App. H 2.5.4.1 (e)'],
        ['Black and white, split diagonally', 'A one-time warning for unsporting behaviour or an action that could bring a penalty if repeated.', 'App. H 2.5.4.1 (f)'],
      ],
      refs: [H('2.5.4.1'), H('2.5.5')],
    },
    {
      type: 'rule',
      text: 'Overtaking is not allowed from the first yellow flag until the green flag shown after the incident.',
      refs: [H('2.5.5 (b)')],
    },
    {
      type: 'rule',
      text: 'During a qualifying session, any driver who passes through a double-waved-yellow sector has that lap time deleted.',
      refs: [B('B1.8.4 b')],
    },

    { type: 'h2', id: 'neutralisation', text: 'When yellow is not enough' },
    { type: 'anim', id: 'flags', caption: 'A step-by-step incident on an animated track. Use Play, or step through each phase and read what the rules require at that moment.' },
    {
      type: 'p',
      text: 'There are three levels of neutralisation, in rising order of seriousness: a local yellow flag, a Virtual Safety Car (everyone slows down where they are) and a Safety Car (a real car leads the field). If the track is blocked or unsafe the race is stopped with a red flag.',
    },

    { type: 'h2', id: 'vsc', text: 'Virtual Safety Car (VSC)' },
    {
      type: 'rule',
      text: 'The VSC is used when double waved yellow flags are needed on part of the track and people may be in danger, but the situation does not call for the Safety Car.',
      refs: [B('B5.12')],
    },
    {
      type: 'rule',
      text: 'While the VSC is in use every car must reduce speed and stay above a minimum time set by the FIA ECU in each marshalling sector (the stretch between two light panels), and must be above it when the panels turn green. Stewards can penalise a driver who is faster than the limit.',
      refs: [B('B5.12.2 b')],
    },
    {
      type: 'rule',
      text: 'Overtaking on track is not allowed during a VSC, with exceptions such as cars entering or leaving the pits and a car that slows with an obvious problem. Cars may not enter the pits unless it is to change tyres.',
      refs: [B('B5.12.2 c'), B('B5.12.3')],
    },
    {
      type: 'rule',
      text: 'When the Race Director ends it, the message “VSC ENDING” is sent. Between 10 and 15 seconds later the panels turn green and racing resumes at once.',
      refs: [B('B5.12.4')],
    },

    { type: 'h2', id: 'safety-car', text: 'Safety Car (SC)' },
    {
      type: 'rule',
      text: 'The Safety Car is used only if drivers or officials are in immediate physical danger on or near the track, but the circumstances do not require suspending the race.',
      refs: [B('B5.13')],
    },
    {
      type: 'rule',
      text: 'It joins the track with its orange lights on wherever the leader is. All cars slow down and form a queue behind it, no more than ten car lengths apart (twenty in poor visibility, if the Race Director says so).',
      refs: [B('B5.13.1'), B('B5.13.2 b')],
    },
    {
      type: 'rule',
      text: 'Overtaking is banned until the cars pass the Control Line after the Safety Car has gone into the pit entry, with specific exceptions, for example when a driver is signalled to pass by the green light on the Safety Car.',
      refs: [B('B5.13.2 c')],
    },
    {
      type: 'rule',
      text: 'Cars that were lapped when the Safety Car was deployed can be told to unlap themselves: the message “LAPPED CARS MAY NOW OVERTAKE” is sent and the Safety Car’s green light is lit. After that the Safety Car goes in at the end of the next lap unless it is still needed.',
      refs: [B('B5.13.4 c'), B('B5.13.5 b')],
    },
    {
      type: 'rule',
      text: 'When it is safe, “SAFETY CAR IN THIS LAP” is sent and the orange lights go out. The leader can now set the pace and drop back from the Safety Car. A green flag or green light at the Control Line restarts the race.',
      refs: [B('B5.13.6')],
    },
    {
      type: 'rule',
      text: 'Laps run behind the Safety Car or under the VSC count as race laps.',
      refs: [B('B5.12.5'), B('B5.13.7')],
    },
    {
      type: 'p',
      text: 'That last point is why a safety-car lap is not a “wasted” lap for the race distance, and why this site’s pace analysis excludes those laps: nobody is trying to go fast.',
    },

    { type: 'h2', id: 'red-flag', text: 'Red flag: stopping the race' },
    {
      type: 'rule',
      text: 'To suspend a race the Race Director sends “RED FLAG - RACE SUSPENDED”, red flags are shown at every marshal post and the Control Line, and the orange lights on the start gantry come on. Overtaking is forbidden, the pit-lane exit is closed and all cars proceed slowly into the pit lane, queuing in the order they arrive. The clock and the timing do not stop: the length of the suspension is added to the two-hour limit, up to three hours in total.',
      refs: [B('B5.14.2'), B('B2.5.3 b')],
    },
    {
      type: 'rule',
      text: 'If a suspended race cannot be resumed, the results are taken at the end of the penultimate lap before the lap during which the suspension signal was given.',
      refs: [B('B5.14.2')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: penalties during a neutralisation',
      blocks: [
        {
          type: 'p',
          text: 'A driver who is told to serve a drive-through or stop-and-go penalty cannot serve it while the VSC is in use or after the Safety Car has been deployed (unless already in the pit entry). The number of times the driver crosses the Control Line behind the Safety Car or in the VSC still counts towards the limit of two crossings allowed before entering the pits (B1.9.6 c).',
        },
        {
          type: 'p',
          text: 'In the data on this site every lap carries a track status that records the worst condition seen during that lap (green, yellow, Safety Car, VSC or red). The lap-time chart names the status in the tooltip of any lap that was not run under green, because such a lap says little about pace.',
        },
      ],
    },
    { type: 'link', to: '/analysis', text: 'See flags and safety cars in a real race on the analysis page →' },
  ],
};
