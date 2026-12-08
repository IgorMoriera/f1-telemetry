// One entry per chart: the "how to read / how to use / method" text shown in every chart's info panel.
// A unit test fails when a <ChartCard id="..."> has no entry here, so no chart can ship without documentation.
export interface ChartDoc {
  title: string;
  how_to_read: string;
  how_to_use: string;
  method: string;
  caveats?: string;
  data?: string;
}

export const CHARTS: Record<string, ChartDoc> = {
  points_progression: {
    title: 'Points progression',
    how_to_read:
      'Each line is a driver (or team). The x-axis is the race round and the y-axis the cumulative championship points after that round. A steeper line means a stronger streak; lines crossing mean the order changed.',
    how_to_use:
      'Hover to see every competitor at that round. Click a name in the legend to hide or show it. Use the switch above the chart to change between drivers and constructors, and between total points and the gap to the leader.',
    method: 'Points come from the official standings after each race (f1db, derived from FIA results). Sprint points are included. The gap view subtracts the leader of that round.',
    data: 'history/standings_drivers, history/standings_constructors',
  },
  lap_times: {
    title: 'Lap times',
    how_to_read:
      'Every dot is one lap. The x-axis is the lap number and the y-axis the lap time (lower is faster). The colour is the team colour; teammates use different marker shapes. The ring colour shows the tyre compound (red soft, yellow medium, white hard, green intermediate, blue wet).',
    how_to_use:
      'Click a dot to load that lap into the telemetry charts below. Drag on the chart to zoom into a range of laps. Tick "Hide slow laps" to remove in/out laps, safety-car laps and laps over 107% of the fastest lap; tick "Fuel-corrected" to subtract the estimated fuel-load effect.',
    method:
      'Lap times are OpenF1 timing data. A lap is "slow" when it is above 107% of the fastest representative lap of the session. Fuel correction subtracts 0.03 s per kilogram burnt using a constant burn rate and is only an approximation.',
    caveats: 'Safety-car and yellow-flag laps are not representative of pace even when they look quick.',
    data: 'sessions/laps',
  },
  speed_trace: {
    title: 'Speed, throttle and brake vs distance',
    how_to_read:
      'Each line is one lap. The x-axis is distance from the start line, so two laps are compared at the same point of the track. Dips in speed are corners; the bottom of a dip is the minimum speed. Where one line is higher than another, that driver is faster at that point.',
    how_to_use:
      'Move the mouse to move one shared cursor across all charts and the track map. Drag on a chart to zoom into one corner; double-click to reset. Add another driver or lap from the lap-time chart; the first selected lap is the reference for the delta. Switch the page to Expert to add gear and rpm.',
    method:
      'Speed, throttle, brake, gear and rpm come from the car data stream (about 3.7 samples per second). Distance is the integral of speed over time, scaled so every lap of the session has the same reference length, then resampled every 10 m.',
    caveats: 'At 300 km/h two samples are about 22 m apart: the 10 m grid is smooth interpolation, not extra resolution. Differences under about 0.05 s are inside the measurement error.',
    data: 'telemetry/*',
  },
  delta_time: {
    title: 'Time delta vs reference lap',
    how_to_read:
      'The line shows how much time the compared lap is behind (above zero) or ahead of (below zero) the reference lap at each point of the track. When the line rises the compared driver is losing time; when it falls they are gaining.',
    how_to_use: 'The reference is the first lap you selected. Click a different lap in the legend to make it the reference. Hover to read the exact delta at any distance.',
    method: 'Delta(d) = t_compared(d) − t_reference(d), computed on the shared 10 m distance grid. Each lap time is rescaled to the official lap time so the final value matches the timing screens.',
    caveats: 'The delta uncertainty is a few hundredths of a second. Treat gaps below 0.05 s as noise.',
    data: 'telemetry/*',
  },
  track_map: {
    title: 'Track map by mini-sector',
    how_to_read:
      'The circuit is split into 25 equal-length mini-sectors. Each one is coloured with the team colour of the driver who was fastest through it. A long stretch of one colour shows where that driver or team is quicker.',
    how_to_use: 'Hover over the map to place the shared cursor and see the matching point on the charts. Numbers mark the corners. Select two or more laps to compare them.',
    method: 'For each mini-sector the time spent between its two distance marks is computed from the aligned telemetry; the minimum wins. The outline is the position (x, y) of the fastest lap; corner numbers come from the MultiViewer circuit data.',
    data: 'telemetry/*, tracks/*',
  },
  corner_table: {
    title: 'Corner analysis',
    how_to_read:
      'One row per numbered corner. "Brake" is where the driver first pressed the brake in the approach, "Min speed" is the lowest speed in the corner and "Exit" the speed 100 m later. The last column is the time gained or lost against the reference lap between 50 m before and 100 m after the corner.',
    how_to_use: 'Click a column title to sort. Click a row to zoom the telemetry charts to that corner.',
    method: 'Corner positions are projected from MultiViewer onto the lap path. Metrics are read from the aligned 10 m telemetry.',
    data: 'telemetry/*, tracks/*',
  },
  stints: {
    title: 'Tyre stints',
    how_to_read: 'Each row is a driver in finishing order. Bars are stints, labelled with the compound and coloured with the tyre colour. The x-axis is the lap number, so bar length is the number of laps on that set.',
    how_to_use: 'Hover a bar to see the lap range and the tyre age at the start. Compare where rivals stopped to spot undercut and overcut attempts.',
    method: 'Stints come from OpenF1; tyre age at the start counts laps already done on a used set.',
    data: 'sessions/stints',
  },
  positions: {
    title: 'Race positions',
    how_to_read: 'One line per driver showing the running position at the end of every lap. Position 1 is at the top. Lines that rise are gaining places; sudden drops are pit stops or incidents.',
    how_to_use: 'Hover a line to highlight a driver. Click a name in the legend to hide it.',
    method: 'Positions are the last OpenF1 position event before the end of each lap.',
    data: 'sessions/laps',
  },
  pit_stops: {
    title: 'Pit lane time',
    how_to_read: 'Each bar is the time one stop took from pit-lane entry to exit (not only the stationary time). Shorter is better. Bars are coloured by team.',
    how_to_use: 'Hover for the lap and driver. Compare teams by looking at the cluster of their bars.',
    method: 'OpenF1 `lane_duration`, in seconds. Stops under a red flag are not representative and can be very long.',
    data: 'sessions/pit',
  },
  quali_gap: {
    title: 'Qualifying gap to pole',
    how_to_read: 'Each bar is the percentage by which a driver\'s best qualifying lap was slower than pole. Smaller bars are closer to pole.',
    how_to_use: 'Hover for the lap time and gap in seconds.',
    method: 'Best of Q1/Q2/Q3 from the official classification (OpenF1 session result).',
    data: 'sessions/results',
  },
  h2h: {
    title: 'Head-to-head',
    how_to_read: 'The bars count how many times each driver finished ahead of the other, in qualifying and in races, when both took part. The percentages carry a 95% confidence interval: with few races it can be wide.',
    how_to_use: 'Pick a season and two drivers. They do not have to be teammates, but teammate comparisons are fairer because the car is the same.',
    method: 'Qualifying: the better classified of the two. Race: the better classified of the two among finishers; retirements count as being behind a finisher. Interval: Wilson score interval for a proportion.',
    caveats: 'Retirements through car failure punish a driver for something they did not control.',
    data: 'history/results, history/qualifying',
  },
  h2h_timeline: {
    title: 'Race by race: finishing positions',
    how_to_read: 'One point per race the two drivers shared, in calendar order. The y-axis is the finishing position (1 at the top, "DNF" at the bottom). The driver whose line is higher finished ahead in that race.',
    how_to_use: 'Hover a race to see both finishing positions and both grid slots. Drag the slider under the chart or scroll to zoom into a period.',
    method: 'Positions come from the official race classification; a retirement is plotted at the bottom of the chart.',
    caveats: 'A retirement is not always the driver\'s fault; check the SQL Lab (reason_retired) before drawing conclusions about a single race.',
    data: 'history/results',
  },
  team_tpi: {
    title: 'Team Performance Index',
    how_to_read: 'Each bar is a team. The index is how many standard deviations the team is above (right) or below (left) the average team of the season, combining the seven metrics with the weights you chose. Zero is an average team.',
    how_to_use: 'Move the weight sliders next to the table: the bars re-sort instantly. For example, put all the weight on qualifying pace to rank the teams by one-lap speed only.',
    method: 'Index = Σ weight × z / Σ weight over the metrics available for the season. z = (value − mean) / standard deviation across the teams; metrics where lower is better are flipped first.',
    caveats: 'With about ten teams the standard deviation is itself uncertain, and one failed race can move a reliability or points figure. Read differences smaller than 0.3 as ties.',
    data: 'history/results, history/qualifying, history/pitstops, sessions/laps',
  },
  team_scatter: {
    title: 'Metric explorer',
    how_to_read: 'Every dot is a team, placed by two metrics of your choice. The axes of "lower is better" metrics are reversed, so the top-right corner is always the best on both.',
    how_to_use: 'Use the X and Y selectors above the chart. A good pair to try is qualifying pace against race pace: teams far from the diagonal are better at one than the other.',
    method: 'The raw (not standardised) season values of the metrics, as in the table above.',
    data: 'history/results, history/qualifying, history/pitstops, sessions/laps',
  },
  team_radar: {
    title: 'Team scorecard radar',
    how_to_read: 'Each axis is one metric, standardised across the teams of the season (z-score): the centre is below average, the outer ring is far above average. A bigger area means a stronger all-round team.',
    how_to_use: 'Pick the teams to overlay and move the weight sliders to see how the Team Performance Index changes.',
    method: 'Metrics are defined in the Method panel of the Teams page. z = (value − mean) / standard deviation across the teams of that season.',
    caveats: 'Standardised values depend on which teams are in the season. Rankings are descriptive, not an absolute truth.',
    data: 'sessions/laps, history/results, sessions/pit',
  },
  circuit_map: {
    title: 'Circuit layout',
    how_to_read: 'The line is the racing line of the fastest lap. The red dot marks the start line, numbers are corners and the small circles are the sector boundaries.',
    how_to_use: 'Use the page to look up corner numbers before opening the Analysis page: its corner table and track map use the same numbering.',
    method: 'Geometry is the (x, y) position of the fastest lap in the telemetry; corner labels come from MultiViewer.',
    caveats: 'The outline shows the layout of the processed race. If the circuit was modified later, the newest layout appears after its first processed race.',
    data: 'tracks/*',
  },
  circuit_wins: {
    title: 'Most wins at this circuit',
    how_to_read: 'Each bar is a driver and its length is the number of Grand Prix won at this circuit. Bar colour is the team colour of the driver\'s most recent win here.',
    how_to_use: 'Hover for the count. Use the link under the chart to open the SQL and change the limit or the filter.',
    method: 'Count of race wins (position 1 in the Grand Prix classification) at every layout of the circuit.',
    caveats: 'Sprint races are not counted. Different layouts of one circuit are grouped together.',
    data: 'history/results, dim/races, dim/drivers',
  },
  circuit_grid: {
    title: 'Where do winners start from?',
    how_to_read: 'Each bar counts the wins by starting position. A tall bar at 1 means the circuit rewards pole position; a spread across many positions means the race is easy to overtake in.',
    how_to_use: 'Hover for the count. "Pit" is a start from the pit lane.',
    method: 'Official starting grid after penalties, of the winner of each Grand Prix at the circuit.',
    data: 'history/results',
  },
  circuit_corr: {
    title: 'How much does the grid decide the race?',
    how_to_read: 'One point per season: the correlation between starting position and finishing position of the classified drivers. Close to 1 means the race order mostly copied the grid (hard to overtake); lower values mean many positions changed.',
    how_to_use: 'Look at the trend across years; a drop after a layout change or a DRS zone change is a typical story. Hover for the value.',
    method: 'Pearson correlation of grid and finishing position over the classified finishers of each race, one value per year.',
    caveats: 'Safety cars, rain and retirements weaken the correlation in a single race, so single years are noisy. Pit-lane starters are excluded.',
    data: 'history/results',
  },
  race_gain: {
    title: 'Positions gained or lost',
    how_to_read: 'Each bar is one classified driver: grid position minus finishing position. Above zero the driver gained places during the race; below zero they lost places.',
    how_to_use: 'Hover a bar for the exact number. Colours are team colours. Open the SQL behind the chart with the link under it.',
    method: 'grid − finish, using the official starting grid after penalties. Drivers who did not finish or started from the pit lane are left out.',
    caveats: 'A big gain from a back-of-the-grid start (penalty or crash in qualifying) says little about pace.',
    data: 'history/results',
  },
  h_leaders: {
    title: 'All-time leaders',
    how_to_read: 'Each bar is a driver; its length is the total of the chosen statistic inside the selected era. Colours are the team colour of the driver\'s latest result in that era.',
    how_to_use: 'Use the switch above the chart to change the statistic (wins, podiums, poles, fastest laps, points) and the era controls at the top of the page to limit the years.',
    method: 'Counts of rows in the race classification (sprint points are included in "Points" only). Poles are the front-row starters flagged as pole by f1db; fastest laps are the race fastest-lap flags.',
    caveats: 'Seasons have grown from 7 to 24 races and points systems changed, so all-time totals favour recent drivers. Use the era presets for fair comparisons.',
    data: 'history/results, dim/drivers',
  },
  h_pole_win: {
    title: 'How often does pole turn into a win?',
    how_to_read: 'One bar per decade: the percentage of pole-sitters who went on to win the race. Taller bars mean pole position mattered more.',
    how_to_use: 'Hover for the number of poles behind each percentage. Change the era at the top of the page.',
    method: 'Pole = starting 1st on the official grid; win = finishing 1st in the race classification.',
    caveats: 'Grid penalties move the pole-sitter back; those races count as a pole that did not convert only if the driver actually started 1st.',
    data: 'history/results',
  },
  h_grid_win: {
    title: 'Win probability by grid position',
    how_to_read: 'The x-axis is the starting slot (1 to 10) and the y-axis the share of starts from that slot that ended in a win. One line per decade: a steeper drop means the front of the grid decided the race.',
    how_to_use: 'Click a decade in the legend to hide it. Hover to read every decade at one slot.',
    method: 'Share of results with position = 1 among all race starts from each grid slot.',
    caveats: 'Slots further back have few wins, so their percentages move a lot with a single surprising race.',
    data: 'history/results',
  },
  h_reliability: {
    title: 'Retirements by cause',
    how_to_read: 'For each decade, the percentage of race starts that ended in a retirement, split into mechanical failures, accidents or collisions, and other reasons. The total height is the retirement rate.',
    how_to_use: 'Hover for the exact shares. Pick an era at the top of the page to zoom into a period.',
    method: 'Causes are bucketed from the official retirement reason text (engine, gearbox, hydraulics... are mechanical; collision, spin, accident are accidents). Did-not-start and disqualifications are excluded.',
    caveats: 'The reason text is free-form and some are ambiguous: "Other" collects the entries that could not be classified.',
    data: 'history/results',
  },
  h_dominance: {
    title: 'Constructor dominance',
    how_to_read: 'One bar per season: the share of all constructor points won by the champion team. A tall bar means one team took most of the points; a short bar means a close fight. Bar colour is the champion\'s team colour.',
    how_to_use: 'Hover for the team and the exact share. Combine with the era presets to see the dominant periods.',
    method: 'Final constructors\' standings of each season: points of the leader divided by the sum of points of all teams.',
    caveats: 'The constructors\' championship started in 1958. Points were awarded to only the top few finishers in early years, which inflates shares.',
    data: 'history/standings_constructors',
  },
  h_champ_margin: {
    title: 'How close were the championships?',
    how_to_read: 'One bar per season: the champion\'s lead over the runner-up as a percentage of the champion\'s points. Red bars are championships decided by less than 3%.',
    how_to_use: 'Hover for the names and the points of the champion and the runner-up.',
    method: 'Final drivers\' standings of each season: (champion points − runner-up points) / champion points.',
    caveats: 'Points systems changed many times and early seasons dropped each driver\'s worst results, so use the percentage, not the raw points.',
    data: 'history/standings_drivers',
  },
  h_pit_trend: {
    title: 'Pit stop time through the years',
    how_to_read: 'The solid line is the median time of a pit stop in the given season; the dashed line is the 10% fastest stops. Lower is better. Both lines are in seconds.',
    how_to_use: 'Hover for the values. Narrow the era to look at one regulation period.',
    method: 'Pit stop duration from the official timing as published by f1db, restricted to stops between 1.5 and 120 seconds to drop timing errors and red-flag stops.',
    caveats: 'Pit lanes differ in length between circuits and the way durations were measured changed over time. Compare the shape, not tiny differences.',
    data: 'history/pitstops',
  },
  h_win_age: {
    title: 'Age of the winners',
    how_to_read: 'Each dot is a race win: the x-axis is the season and the y-axis the driver\'s age on race day. The cloud shows how the typical winning age moved over the decades.',
    how_to_use: 'Hover a dot for the driver and the exact age.',
    method: 'Age = days between the birth date and the race date, divided by 365.25.',
    data: 'history/results, dim/drivers, dim/races',
  },
  h_elo: {
    title: 'Driver Elo ratings',
    how_to_read: 'Higher is better. Every driver starts at 1500. In every race each pair of drivers is a duel won by the better classified of the two, so beating a highly rated driver moves a rating up more. Lines show the rating at the end of each season for the eight highest peaks of the era.',
    how_to_use: 'Hover to read every line at a season, click a name in the legend to hide it. The table lists the 15 highest peaks and when they happened. Change the era at the top of the page.',
    method: 'Pairwise Elo with K = 32 / (field size − 1), so one race can change a rating by about 32 points at most. Retirements share the last tier (they are not ordered among themselves). Ratings are computed from 1950 every time, then cut to the era.',
    caveats: 'Elo here mixes the driver and the car: a great driver in a poor car will not climb. Use it as a summary of results, not as a pure measure of talent.',
    data: 'history/results',
  },
  fia_penalties: {
    title: 'Penalties by driver',
    how_to_read: 'Each bar counts the stewards\' decisions of the season in which a penalty was imposed on that driver (time penalties, drive-throughs, grid drops, reprimands and so on).',
    how_to_use: 'Open the weekend below to read the original decision; the link on every row goes to the official PDF.',
    method: 'The decision PDFs are downloaded once, their text is searched for the penalty named in the "Decision" part, and the car number in the title is matched to the driver of that race.',
    caveats: 'Automatic reading can miss unusual wording, and a driver can be missing when the car number could not be matched. Treat counts as a guide and check the PDFs.',
    data: 'fia/*.json',
  },
  reg_editions: {
    title: 'Regulation editions per year',
    how_to_read: 'Each bar is a calendar year and each colour a kind of document (sporting, technical, financial and so on). The height is the number of editions the FIA published that year.',
    how_to_use: 'Hover a bar to see the count for each document. Click a name in the legend to hide it. Pick a season above to list the editions themselves, each with a link to the official PDF.',
    method: 'Counted from the publication dates the FIA shows next to each PDF on its regulations page: one edition is one PDF. Documents without a date are left out.',
    caveats: 'The count says how often a text was reissued, not how big the changes were: a one-word fix and a full rewrite are both one edition.',
    data: 'regs/editions.json',
  },
};
