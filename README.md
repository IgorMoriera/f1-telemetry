# F1 Telemetry Analytics

Open Formula 1 data, analysed in the browser. Compare drivers lap by lap, rate the teams with transparent metrics,
read every stewards' decision next to the race it belongs to, walk through 75 years of history, and run your own SQL
over the same Parquet files the charts use.

* **Site:** https://igormoriera.github.io/f1-telemetry/ (GitHub Pages)
* **Data:** https://huggingface.co/datasets/Igor-Moreira/f1-lab-data (Parquet, rewritten after every race weekend)
* **No backend, no database, no paid service.** A scheduled GitHub Action builds the data; the browser reads it.

> Unofficial and non-commercial. Not affiliated with Formula 1, the FIA or any team. See [Sources and licences](#sources-and-licences).

## What is in the site

| Page | What you can do |
|---|---|
| **Home** | Current championship (drivers and constructors), points progression, last race, next race, data freshness |
| **News** | F1 headlines from the FIA and BBC Sport with a short summary and a link to the story, key dates, filters by subject ([`docs/news.md`](docs/news.md)) |
| **Analysis** | Pick a session and drivers: lap times, tyre stints, speed/throttle/brake/gear traces on a shared distance axis, delta time, mini-sector winners, corner table, track map with a linked cursor |
| **Compare** | Two drivers head to head: qualifying and race results, teammate battles with confidence intervals (Wilson), timeline |
| **Teams** | Team scorecard: seven metrics standardised (z-scores) and combined with weights **you** choose into a Team Performance Index; radar and scatter views |
| **Races** | Race hub: results, positions chart, pit stops, qualifying gaps, places gained, and the FIA documents of that weekend |
| **FIA** | Every stewards' document of the season, penalties extracted from the PDFs, each one linking to the official PDF |
| **Circuits** | Layout of every circuit measured from telemetry, numbered corners, history of wins and grid-to-finish correlation |
| **History** | 1950 onwards: leaders, pole-to-win, grid-to-win, reliability, dominance, championship margins, pit-stop trend, winner age, driver Elo |
| **SQL Lab** | DuckDB in your browser over the published Parquet files; every chart can open its own query here |
| **Learn / About** | How to read each chart, glossary, methodology, data sources |

Every chart sits in a `ChartCard` with an info panel (*how to read it*, *how to use it*, *method*, *caveats*). A unit
test fails when a chart has no documentation entry in [`web/src/content/charts.ts`](web/src/content/charts.ts).
Chart state lives in the URL, so any view can be shared as a link.

## How it works

```
 f1db (CC BY 4.0)  OpenF1 (2023+)  TracingInsights (2018-22)  MultiViewer  FIA documents
        │               │                 │                    │            │
        └───────────────┴─────────┬───────┴────────────────────┴────────────┘
                               ▼
              pipeline/  (Python package `f1lab`)
     clean → align telemetry on a 10 m grid → validate → Parquet (zstd)
                               │  one atomic commit, only changed files
                               ▼
             Hugging Face dataset  Igor-Moreira/f1-lab-data
                               │  HTTP range requests
                               ▼
          web/  (React + TypeScript + Vite + Tailwind + ECharts + DuckDB-WASM)
                               │
                               ▼
                        GitHub Pages
```

* **Distance-aligned telemetry** is the core algorithm: OpenF1 samples cars at about 3.7 Hz (TracingInsights, for 2018-2022, at
  about 8 Hz) on a time axis, so each lap is integrated to distance, scaled to the session's reference lap length and resampled every 10 m. Two laps can then be
  compared point by point. The 10 m grid is interpolation, not new resolution (see `pipeline/src/f1lab/transform/telemetry.py`).
* **Quality gate** (`f1lab validate`): nothing is published when keys are duplicated, physical ranges are broken
  (speed, gear, throttle, brake), ids are unknown, or a table shrinks by more than 5 % against the last publication.
* **Incremental and idempotent.** There is no state file: a session that already has rows in `sessions/laps/<year>` is
  skipped, and `publish` uploads only files whose SHA-256 differs from `manifest.json`. An idle run changes nothing.
* **The browser does the analytics.** Elo, the Team Performance Index and every history chart are computed in the
  browser with DuckDB-WASM and small TypeScript functions in `web/src/lib`, with the SQL one click away.

## Repository layout

```
.github/workflows/   ci · data-update · backfill · site-deploy · keepalive
.github/actions/     setup-pipeline (shared by the data workflows)
pipeline/            Python package `f1lab`: sources, transforms, Parquet writer, Hugging Face sync, CLI, tests
web/                 The site (Vite project): pages, charts, DuckDB layer, content, tests
data_contracts/      Team colours, the team-name → f1db map, and the TracingInsights folder of every 2018-2022 round
docs/                Design document, data dictionary (generated), logo guide
scripts/             Local helpers (Windows PowerShell) and one-off generators
```

## Run it locally

Requirements: Python 3.11+, Node 22+.

```bash
# 1. Pipeline
cd pipeline
python -m venv .venv && . .venv/bin/activate        # Windows: .venv\Scripts\Activate.ps1
pip install -e ".[dev]"
export F1LAB_DATA_DIR=$HOME/f1lab-data               # where Parquet files are written (never inside the repository)
f1lab base                                           # f1db → dim/ and history/
f1lab sessions --years 2026                          # OpenF1 → laps, stints, pit stops, weather, race control, ...
f1lab telemetry --years 2026 --rounds 23 --types Q R # distance-aligned telemetry
f1lab tracks && f1lab hot && f1lab validate          # outlines, home-page files, quality gate
pytest && ruff check .

# 2. Site (reads the published dataset by default)
cd ../web
npm ci
npm run dev                                          # http://localhost:5173
npm test && npm run typecheck && npm run build
```

`VITE_DATA_BASE_URL` points the site at another copy of the dataset (for example a local static server).
`F1LAB_HF_REPO` does the same for the pipeline.

| Command | What it does |
|---|---|
| `f1lab base` | f1db release → `dim/*` and `history/*` (1950 onwards) |
| `f1lab pull <patterns>` | Download part of the dataset from Hugging Face (incremental runs start from it) |
| `f1lab sessions --years …` | OpenF1 (2023 onwards) or TracingInsights (2018-2022) → `sessions/<table>/<year>.parquet` |
| `f1lab telemetry --years … [--rounds …] [--types …]` | Distance-aligned telemetry per session |
| `f1lab fia --years …` | FIA document index, penalties read from the decision PDFs (10 s between requests, as robots.txt asks) |
| `f1lab tracks` | Circuit outlines, sectors and numbered corners |
| `f1lab hot` | The few small JSON files the home page reads |
| `f1lab news [--publish]` | FIA and BBC Sport feeds → `news/news.json`, published on its own |
| `f1lab validate` | Quality gate (exit code 1 on failure) |
| `f1lab docs` | Regenerate `docs/data-dictionary.md` from the schemas |
| `f1lab publish` | One atomic commit to the Hugging Face dataset |

## Automation

| Workflow | When | What |
|---|---|---|
| `ci.yml` | every push and pull request | ruff + pytest; type-check + vitest + production build |
| `data-update.yml` | every 3 h from Friday to Monday (UTC) and daily at 06:00 UTC; or manually | pull previous state → f1db (daily) → FIA documents → sessions → telemetry → outlines → home files → quality gate → publish |
| `news.yml` | every 3 h; or manually | FIA and BBC Sport feeds → the headlines of the News page |
| `backfill.yml` | manually | Past seasons, optionally with telemetry. Work is saved as it goes; run it again to continue |
| `site-deploy.yml` | push to `main` that touches `web/`; or manually | Build and deploy to GitHub Pages |
| `keepalive.yml` | monthly | Re-enables the scheduled updates, because GitHub disables schedules after 60 days without repository activity |

### One-time setup (repository owner)

1. **Secret.** *Settings → Secrets and variables → Actions → New repository secret*: name `HF_TOKEN`, value a Hugging Face token
   with **write access to the dataset only** (fine-grained). It is the only secret the project uses; it is never written to a file or a log.
2. **Pages.** *Settings → Pages → Build and deployment → Source: GitHub Actions*.
3. Run **Actions → Backfill** once for the seasons you want (for example `2023 2024 2025 2026`), then let `data-update.yml` take over.

## Data

The dataset layout, row counts and hashes are in `manifest.json` on Hugging Face; the column dictionary is in
[`docs/data-dictionary.md`](docs/data-dictionary.md) (generated from `pipeline/src/f1lab/schemas.py`, so it cannot drift).

```python
import duckdb
duckdb.sql("""
  SELECT driver, min(lap_ms) / 1000.0 AS best_s
  FROM read_parquet('https://huggingface.co/datasets/Igor-Moreira/f1-lab-data/resolve/main/sessions/laps/2026.parquet')
  WHERE is_valid GROUP BY driver ORDER BY best_s LIMIT 5
""").show()
```

Honest limits: OpenF1 starts in 2023, so 2018-2022 comes from the TracingInsights archive instead (same tables, `dim/sessions.source`
says which). It passed the quality test: lap times equal the f1db qualifying times, speed traces agree with OpenF1's to about
3 km/h and 10 m on the 2026 season, and about 8 samples per second are available. Known defects: round 1 of 2018 is missing at the
source, and in 2022 about one lap in six has a gap of about a second without samples (interpolated). The gap to the car ahead is
derived from line-crossing times. Telemetry is interpolated to a 10 m grid: good for
analysis, not for official timing differences of a few thousandths. Penalties are read from the PDFs with patterns and
are marked `unclear` when the wording is unusual; the link to the official PDF is always the reference.

## Team logos

Logo files are optional: a missing file shows a coloured badge with the team's initials. Put `<team id>.svg` files (the
team's symbol alone) in `web/src/assets/logos/teams/` and pick the tile colour in `web/src/components/teamTiles.ts` — see [`docs/logos.md`](docs/logos.md) for the names, sources and trademark notes.

## Roadmap

* **Rules Hub**: FIA regulation editions side by side with a *Simple* and a *Detailed* reading, and an *excerpts* mode
  (official changes, short quotations, link to the PDF). Design in [`docs/PROJECT_DESIGN.md`](docs/PROJECT_DESIGN.md) §9A.
* **AI Q&A**: semantic search with citations first; generation only after the FIA terms are read. §9B of the design.
* **Portuguese** version of the site.

## Sources and licences

* **Code:** MIT (see [LICENSE](LICENSE)). **Data:** non-commercial use with attribution (see the dataset card on Hugging Face).
* [f1db](https://github.com/f1db/f1db) — CC BY 4.0 — history, calendar, dimensions. Changes: converted to Parquet, renamed and typed columns, derived classifications.
* [OpenF1](https://openf1.org) — timing and car data from 2023.
* [TracingInsights](https://github.com/TracingInsights) — FastF1-processed laps and telemetry for 2018-2022 (repositories `TracingInsights/2018` … `2022`; 2018: Apache-2.0, 2019-2022: MIT). Changes: reshaped into the tables above, laps selected as for OpenF1, telemetry resampled on a 10 m grid.
* [MultiViewer](https://multiviewer.app) circuit API — corner positions.
* [FIA documents](https://www.fia.com/documents/championships/fia-formula-one-world-championship-14) — **linked, not re-hosted**; the site reads them politely (10 s between requests).
* News headlines and summaries belong to their publishers (FIA, BBC Sport) and link to them; see [`docs/news.md`](docs/news.md).
* [flag-icons](https://github.com/lipis/flag-icons) — MIT. Driver portraits are loaded from the address OpenF1 publishes.
* F1, FORMULA ONE and related marks are trademarks of Formula One Licensing B.V. Team names and logos belong to their owners and are used only to identify them.
