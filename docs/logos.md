# Team logos

The site shows a team by its **symbol alone**, on a tile in the team's colour, when a file exists; otherwise it shows a
coloured badge with the team's initials and writes the name (`web/src/components/badges.tsx`). Nothing breaks without
logos. The name is still there when the pointer rests on a logo, and for screen readers.

## How to add one

1. Save the symbol as **SVG** (or PNG / WebP) named after the **team id**, for example `ferrari.svg`. Leave out sponsors
   and wording such as "F1 Team", and crop to the edges of the artwork.
2. Put it in `web/src/assets/logos/teams/`.
3. Choose its tile in `web/src/components/teamTiles.ts`: a background colour and, for one-colour artwork, the ink to draw
   it in (`white`, `black` or `invert`). Without an entry the tile takes the team's chart colour.
4. Commit; the site deploys by itself.

Each id has its own file: a past team keeps its own logo and never borrows the one of its successor.

## The files and where they came from

Downloaded on 2026-12-08 and then cut down to the team's symbol: sponsors and wording around it were removed, the
drawing itself was not altered (the site recolours some of them with CSS). Alfa Romeo, Kick Sauber, Racing Point and
Williams have no separate symbol in these files, so their own lettering is what remains. The "free" files are marked public domain on Wikimedia Commons (simple shapes and lettering). The others exist only on
English Wikipedia as **non-free** images: their owners keep the copyright, and Wikipedia's right to show them does not
extend to this site. They are here by the site owner's choice; remove a file and the initials badge takes its place.

| File name | Seasons | Source page (file name there) | Where | Licence shown |
|---|---|---|---|---|
| `mercedes` | 2018– | Mercedes-AMG Petronas F1 Team logo (2026).svg | Commons | public domain |
| `ferrari` | 2018– | Scuderia Ferrari HP logo 24.svg | English Wikipedia | non-free |
| `red-bull` | 2018– | Red Bull Racing Logo 2026.svg | English Wikipedia | non-free |
| `mclaren` | 2018– | McLaren Speedmark.svg | Commons | public domain |
| `racing-bulls`, `rb` | 2024– | VCARB F1 logo.svg | English Wikipedia | non-free |
| `alpine` | 2021– | Alpine F1 Team Logo.svg | Commons | public domain |
| `haas` | 2018– | TGR Haas F1 Team Logo (2026).svg | Commons | public domain |
| `audi` | 2026– | Audif1.com logo17 (cropped).svg | Commons | public domain |
| `williams` | 2018– | Atlassian Williams F1 Team logo.svg | Commons | public domain |
| `aston-martin` | 2021– | Aston Martin Aramco 2024 logo.png | English Wikipedia | non-free |
| `cadillac` | 2026– | Cadillac Formula 1 Team Logo (2025).svg | English Wikipedia | non-free |
| `toro-rosso` | 2018–2019 | Scuderia Toro Rosso logo.svg | English Wikipedia | non-free |
| `alphatauri` | 2020–2023 | Scuderia Alpha-Tauri.svg | English Wikipedia | non-free |
| `force-india` | 2018 | Force India.svg | English Wikipedia | non-free |
| `racing-point` | 2019–2020 | BWT Racing Point Logo.svg | Commons | public domain |
| `renault` | 2018–2020 | Renault F1 Team logo 2019.svg | English Wikipedia | non-free |
| `alfa-romeo` | 2019–2023 | Alfa Romeo F1 Team Stake Logo.svg | Commons | public domain |
| `sauber` | 2018 | Sauber F1 Team logo.svg | Commons | public domain |
| `kick-sauber` | 2024–2025 | 2023 Stake F1 Team Kick Sauber logo.png | Commons | public domain |

`rb.svg` is a copy of `racing-bulls.svg`. A team that still races shows today's logo in its past seasons too, and teams
from before 2018 show the initials badge.

## Notes

* Team logos are trademarks of their owners, whatever their copyright status. They are used only to identify the team,
  never to suggest endorsement. The project is not affiliated with any team, Formula 1 or the FIA.
* Driver portraits are different: they are loaded from the address OpenF1 publishes, not stored in this repository.
