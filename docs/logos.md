# Team logos

The site shows a team logo next to team names when a file exists, and a coloured badge with the team's initials when it
does not (`web/src/components/badges.tsx`). Nothing breaks without logos, so they can be added at any time.

## How to add them

1. Save each logo as an **SVG** named after the team *lineage id* (the stable id that follows a team through renames, e.g.
   Toro Rosso → AlphaTauri → RB → Racing Bulls is one lineage).
2. Put the files in `web/public/logos/teams/`, for example `web/public/logos/teams/ferrari.svg`.
3. Commit; the site deploys by itself.

Square or near-square artwork looks best (the logo is drawn in a 22–32 px box). A single colour or the official colours
both work on the dark and the light theme; avoid black-only logos, which disappear on the dark theme.

## File names for the 2026 grid

| Team | File |
|---|---|
| Mercedes | `mercedes.svg` |
| Ferrari | `ferrari.svg` |
| Red Bull | `red-bull.svg` |
| McLaren | `mclaren.svg` |
| Racing Bulls | `racing-bulls.svg` |
| Alpine | `alpine.svg` |
| Haas | `haas.svg` |
| Audi | `audi.svg` |
| Williams | `williams.svg` |
| Aston Martin | `aston-martin.svg` |
| Cadillac | `cadillac.svg` |

Historical teams use the same rule: the lineage id is column `lineage_id` of `dim/teams` (also `l` in `hot/dims.json`).

## Notes

* Team logos are trademarks of their owners. They are used only to identify the team, never to suggest endorsement.
  The project is not affiliated with any team, Formula 1 or the FIA.
* Prefer files the team publishes for press or fan use, and keep a note of where each one came from next to the file.
* Driver portraits are different: they are loaded from the address OpenF1 publishes, not stored in this repository.
