# Design standard

Every page of the site follows these rules, new ones included. Paths are inside `web/src/`.

## Every chart explains itself

- A chart goes inside `<ChartCard id="...">`. That gives it the round **i** button with *How to read*, *How to use*,
  *Method* and *Data*.
- A table or ranking that has to be interpreted gets the same button: `<Panel info="...">`.
- The text lives in `content/charts.ts`. Say what the colours and axes mean, what a reader can do, how the numbers
  were computed and where they can mislead.
- `content/charts.test.ts` fails when a chart has no card or no text. It cannot see hand-drawn graphics (SVG) or
  tables, so check those by eye.
- A chart that only has data from a certain year says so (lap-by-lap data and telemetry start in 2018).

## The look

| Piece | Use |
|---|---|
| Top of a page | `PageHeader`, with the page's main choice on the right |
| Choosing between sections or topics | round buttons, the chosen one filled red (Statistics, Learn, History) |
| Filters | one bordered bar under the header; the years on its right |
| Chosen drivers or teams | chips ringed in their colour, with the driver's photo or the team's symbol; in a chip the symbol is a circle (`TeamMark round`) so it stays inside the rounded end |
| A switch with two or three options | `Segmented` |
| Content that is not a chart | `Panel`; `glow` with the team colour when a card belongs to a team |
| Teams | the symbol alone (`TeamMark`); the name only where a chart axis or legend needs it |
| Drivers | photo (`DriverAvatar`) next to the name in rankings and records; past drivers get an archive photo in black and white ([driver-photos.md](driver-photos.md)) |
| A number that has a direction | ▲ ▼ in front of it, green when that direction is better and amber when worse, `=` when about the same; say in a legend what it is compared with |
| Something is loading after a choice changed | the chart is replaced by a spinner (`Chart` does it) and the sentence under it waits too: the old picture must never stay under the new label |
| Countries | `Flag` |
| Movement | the rules in [motion.md](motion.md) |

Check every new page on a phone width (375 px) and in both the dark and the light theme.
