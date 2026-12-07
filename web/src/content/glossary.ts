// Glossary shown on the Learn page. Terms are plain language first, technical detail second.
export const GLOSSARY: { term: string; meaning: string }[] = [
  { term: 'Lap time', meaning: 'Time to complete one lap, measured between two crossings of the timing line.' },
  { term: 'Sector / mini-sector', meaning: 'The track is split into 3 official sectors. This site also splits it into 25 equal mini-sectors to show where time is won.' },
  { term: 'Delta', meaning: 'The time difference between two laps at the same point of the track. When the delta line rises, the compared lap is losing time.' },
  { term: 'Telemetry', meaning: 'Data sent by the car: speed, throttle, brake, gear, engine speed and position, about 3.7 times per second here.' },
  { term: 'Throttle / brake', meaning: 'Throttle is the accelerator pedal (0–100 %). Brake is shown as on/off.' },
  { term: 'Clean air', meaning: 'Running more than 2 seconds behind nobody, so the car in front does not disturb the airflow. Race pace is fairest in clean air.' },
  { term: 'Undercut / overcut', meaning: 'Pitting earlier (undercut) or later (overcut) than a rival to come out ahead thanks to the tyre or traffic advantage.' },
  { term: 'Compound', meaning: 'Tyre type: soft (fastest, wears quickly), medium, hard, plus intermediate and wet for rain.' },
  { term: 'Tyre age / degradation', meaning: 'Laps already done on a set and the lap time lost per extra lap as the rubber wears.' },
  { term: 'Stint', meaning: 'The laps driven between two pit stops on one set of tyres.' },
  { term: 'Safety car (SC) / virtual safety car (VSC)', meaning: 'Neutralisations that slow the field. SC: a car leads the pack. VSC: everyone follows a speed limit. Laps under them are not representative of pace.' },
  { term: 'Fuel correction', meaning: 'An adjustment that removes the benefit of a lighter car late in a stint, so laps at different fuel loads can be compared.' },
  { term: 'DRS', meaning: 'Drag Reduction System, a movable rear-wing flap used until 2025. It no longer exists in 2026; the data field is empty.' },
  { term: 'z-score', meaning: 'How many standard deviations a value is from the average of its group. 0 is average, +1 is clearly above.' },
  { term: 'Confidence interval', meaning: 'A range that, under the chosen method, contains the true value 95 % of the time. A wide range means the sample is small.' },
  { term: 'Elo rating', meaning: 'A rating borrowed from chess: winning a duel against a strong opponent raises it more than beating a weak one.' },
  { term: 'Pole', meaning: 'The first place on the grid, awarded to the fastest qualifier.' },
  { term: 'Grid penalty', meaning: 'A starting position drop applied by the stewards or for power-unit changes.' },
  { term: 'Stewards', meaning: 'The officials who decide on incidents and penalties. Their written decisions are published as FIA documents.' },
];

export const GUIDE: { title: string; body: string }[] = [
  { title: '1. Pick a session', body: 'Open Analysis, choose a season, a Grand Prix and a session. Qualifying is the best place to start: every driver does a few flat-out laps.' },
  { title: '2. Choose drivers', body: 'Add two drivers. Their fastest laps are selected automatically and drawn in their team colours (teammates use different line styles).' },
  { title: '3. Read the lap-time chart', body: 'Dots lower on the chart are faster laps. Click a dot to put that lap into the telemetry charts.' },
  { title: '4. Read the telemetry', body: 'Look for where the lines separate: a driver braking later shows a speed line that stays high deeper into the corner; a higher minimum speed means more grip or confidence.' },
  { title: '5. Read the delta', body: 'The delta line tells you where time was gained. Steep segments are the corners that matter; flat segments change nothing.' },
  { title: '6. Verify', body: 'Every chart has an “i” button explaining the method and its limits. Use the SQL Lab to rerun any number yourself.' },
];
