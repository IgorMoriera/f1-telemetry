# Statistics tab

Route `#/stats`. Everything is computed in the browser with DuckDB-WASM over the files already published in the
dataset, so the pipeline does not change and the numbers update with the data.

| Section | Address | What it shows |
|---|---|---|
| Overview | `#/stats` | Totals since 1950, record cards, drivers by country, growth of the championship, ages by decade |
| Drivers | `#/stats/drivers?d=a,b&from=&to=` | Up to four drivers: table, finishing and team-mate distributions, box plots, career arc, race pace (2018+) |
| Teams | `#/stats/teams?t=a,b&from=&to=` | Up to four teams: pace to pole, share of points, spread of the gap, failures, pit stops (1994+) |
| Seasons | `#/stats/seasons?y=2025,2026` | Up to four seasons: title fight, closeness of the field, winning margins, all seasons on one map |
| Driver × track | `#/stats/tracks?d=a` | Circuits where a driver beats their own usual level, a driver × circuit heat map, one qualifying lap corner by corner (2018+) |
| Eras | `#/stats/eras?c=monza` | Lap time change at each rule change, one circuit through the years, two cars on the same lap, speed trap |

Code: `web/src/pages/stats/` (screens) and `web/src/lib/distributions.ts`, `trackForm.ts`, `eras.ts`,
`telemetry.ts` (maths, with tests). Every chart has its "how to read" text in `web/src/content/charts.ts`.

## How the numbers are defined

- **Start:** a race entry that actually started (did-not-start and excluded entries do not count). One per driver per race:
  until 1964 a driver could move to a second car, so per-driver numbers read the view `driver_results` (`data/views.ts`),
  which keeps the best of those rows and adds up their points.
- **Gap to team-mate:** percentage difference in the last qualifying part both drivers set a time in. Gaps above 5%
  are ignored, because they come from crashes, rain or breakdowns. "Typical" is the median over all those races.
  Below zero the driver was ahead: −0.40% is about 0.36 s quicker on a 90-second lap.
- **Arrows (▲ ▼ =):** only for drivers who started at least half of the latest season's races, and only when there are
  5 starts in the latest selected season and 10 before it. The latest selected season is compared with all the seasons
  before it in the selection. Wins and poles follow the share of races, not the count. Differences under 3 points for
  rates (0.5 place for the median finish, 0.05 points for the gap) show `=`. Green is the better direction for that row.
- **Bell curve:** the normal distribution with the same average and spread as the data, drawn for comparison.
- **Box plot:** the box holds the middle half; whiskers reach the furthest value within 1.5 box heights.
- **Where a driver shines:** places better than that driver's own average *of the same season*, for circuits visited
  at least three times. It compares drivers with themselves, so a slow car does not hide a strong track.
- **Cars faster or slower:** the fastest qualifying lap on each layout against the year before; the median over all
  layouts raced dry in both years. Changes above 8% are treated as unrecorded rain. Rain is only known from 2018.

## Comparing two laps

The distance in the telemetry files is added up from speed, so two laps do not line up by themselves. `lineUp`
(`lib/telemetry.ts`) corrects them before they are compared, here and on the Analysis page:

1. `backToTheLine`: now and then a lap's data begins about a second late. It is spotted when both its position on the
   map and its corners disagree with the other laps, and moved back.
2. `fromTheLine`: the first sample is taken a fraction of a second after the line; the lap is moved to start at 0.
3. `alignToCorners`: each lap is stretched so that the shape of the speed trace in every corner falls in the same
   place. Laps more than 15% slower than the quickest (safety car, pit lane) are not stretched.

Checked against the official sector times in three qualifying sessions: the typical difference is under 0.1 s.
A gap in a car's data can still distort a single corner by a few tenths, and the chart notes say so.

## Limits

- Lap-by-lap data and telemetry start in 2018; pit stop times in 1994.
- Old seasons had shared drives and dropped scores, so points are best compared as shares, not as totals.
