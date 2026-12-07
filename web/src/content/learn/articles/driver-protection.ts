import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });
const C = (article: string): Ref => ({ doc: 'sec-c', article });

export const driverProtection: Article = {
  slug: 'driver-protection',
  title: 'What protects the driver: halo, survival cell and more',
  summary: 'The structures, equipment and sensors the rules require around the driver, and why someone can walk away from an accident that destroys the rest of the car.',
  topic: 'cars',
  level: 'beginner',
  minutes: 7,
  checked: '2026-12-07',
  edition: '2026 regulations (Section C, Issue 21; Section B, Issue 09)',
  keywords: ['halo', 'survival cell', 'monocoque', 'cockpit', 'crash test', 'roll hoop', 'wheel tethers', 'fire', 'harness', 'helmet', 'hans', 'medical', 'heat hazard', 'rain light'],
  related: ['flags-and-safety-car', 'pit-lane'],
  blocks: [
    { type: 'h2', id: 'structure', text: 'The structure around the driver' },
    {
      type: 'rule',
      text: 'The central part of the car, the survival cell, has to pass impact and load tests, witnessed by an FIA delegate, before the car may race. A significant change to a tested structure means testing it again.',
      refs: [C('C13.1.3'), C('C13.1.5'), C('C13.1.7')],
    },
    {
      type: 'rule',
      text: 'Every car has two roll structures to help protect the driver if it turns over. The main one, behind the driver’s head, has parts designed to support the car in a vertical impact of 20 g.',
      refs: [C('C12.4'), C('C12.4.1')],
    },
    {
      type: 'rule',
      text: 'The second roll structure is the halo, the bar around the cockpit. It is built to an FIA standard and supplied by manufacturers designated by the FIA, so teams do not design their own.',
      refs: [C('C12.4.2')],
    },
    {
      type: 'rule',
      text: 'Each wheel is held by three tethers, so that a wheel torn off in an accident stays with the car. Teams must show that each tether alone would keep the wheel away from a driver’s head.',
      refs: [C('C14.4.1')],
    },

    { type: 'h2', id: 'cockpit', text: 'Inside the cockpit' },
    {
      type: 'rule',
      text: 'Drivers must always wear flame-resistant clothing, a helmet and a frontal head restraint, and a safety harness approved to the FIA standard.',
      refs: [B('B1.8.2'), C('C14.5')],
    },
    {
      type: 'rule',
      text: 'A driver, strapped in and wearing the usual equipment, must be able to remove the steering wheel and get out within 7 seconds, and have the wheel back on within 12 seconds in total. No door may be opened and nothing else removed except the headrest.',
      refs: [C('C12.5.1')],
    },
    {
      type: 'p',
      text: 'The second half of that test matters for the people who recover the car: with the wheel back on, it can still be steered and moved.',
    },
    {
      type: 'rule',
      text: 'The car carries a fire extinguisher system that discharges into the cockpit.',
      refs: [C('C14.1')],
    },
    {
      type: 'rule',
      text: 'The driver can cut the ignition, the fuel pumps and the rear lights from a switch on the dashboard. Marshals can do the same with a hook, using handles on both sides of the car at the base of the main roll structure.',
      refs: [C('C8.7.1'), C('C8.7.2')],
    },

    { type: 'h2', id: 'sensors', text: 'Sensors that tell the doctors what happened' },
    {
      type: 'rule',
      text: 'For accident analysis and rescue, each car carries an accident data recorder, a high-range accelerometer and a high-speed camera, and each driver wears accelerometers in their ears. The FIA may also require biometric devices.',
      refs: [C('C8.9')],
    },
    {
      type: 'rule',
      text: 'If the impact warning light is triggered by an incident, the Race Director or the medical officials may require the driver to be examined without delay. They can require a medical examination at any time during an event.',
      refs: [B('B1.1.5')],
    },

    { type: 'h2', id: 'conditions', text: 'Rain and heat' },
    {
      type: 'rule',
      text: 'The rear lights must be on whenever intermediate or wet tyres are fitted, and they must all be working when the car first leaves the pit lane for a session.',
      refs: [B('B1.5.5 a')],
    },
    {
      type: 'rule',
      text: 'If the weather service predicts a Heat Index above 31 °C during a sprint or race, or the Race Director decides so, a Heat Hazard can be declared a day ahead. The driver cooling system must then be fitted and working.',
      refs: [B('B1.5.10')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: the frontal crash test and the cooling system',
      blocks: [
        {
          type: 'rule',
          text: 'In the frontal test of the survival cell, a trolley of 900 to 925 kg including the cell hits a barrier of crushable tubes at no less than 15 metres per second (54 km/h). The fuel tank is filled with water and a dummy of at least 75 kg is strapped in.',
          refs: [C('C13.2')],
        },
        {
          type: 'rule',
          text: 'A driver may choose not to wear the personal parts of the cooling system. The rest of it must still be fitted, and 0.5 kg of ballast goes into the cockpit to make up the difference.',
          refs: [B('B1.5.10 b')],
        },
        {
          type: 'rule',
          text: 'The refrigerant must have a very low global warming potential, and dry ice may not be used.',
          refs: [C('C14.6.2'), C('C14.6.3')],
        },
      ],
    },
  ],
};
