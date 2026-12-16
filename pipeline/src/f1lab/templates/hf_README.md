---
pretty_name: F1 Lab Data
license: other
license_name: non-commercial-attribution
tags:
  - formula-1
  - motorsport
  - telemetry
  - parquet
viewer: false
---

# F1 Lab Data

Open Formula 1 data in Parquet: results since 1950, lap-by-lap timing and distance-aligned car telemetry since 2018,
circuit layouts, and the numbers behind the **F1 Telemetry Analytics** website
([source code](https://github.com/IgorMoriera/f1-telemetry)).

The files are rewritten by an automatic pipeline after every race weekend. Open `manifest.json` for the file list,
row counts, hashes and the last update time, and `dictionary.json` for the column dictionary.

## Folders

| Folder | Content |
|---|---|
| `dim/` | Drivers, teams (with lineage and colours), circuits and layouts, countries, races, sessions |
| `history/` | Results, qualifying, grid, pit stops, fastest laps and standings since 1950 |
| `sessions/<table>/<year>.parquet` | Laps, stints, pit stops, weather, race control, overtakes, results, drivers (2018 onwards; overtakes and results from 2023) |
| `telemetry/<year>/<round>_<gp>/<session>.parquet` | Speed, throttle, brake, gear, rpm and position on a 10 m distance grid, one row per lap and 10 m |
| `tracks/` | Circuit outline, sectors and numbered corners |
| `hot/` | Tiny JSON documents read by the website |
| `news/` | Headlines and short extracts from public feeds, with links, for the website's News page |

## Query it

```python
import duckdb
duckdb.sql("""
  SELECT driver, min(lap_ms) / 1000.0 AS best_s
  FROM read_parquet('https://huggingface.co/datasets/Igor-Moreira/f1-lab-data/resolve/main/sessions/laps/2026.parquet')
  WHERE is_valid GROUP BY driver ORDER BY best_s LIMIT 5
""").show()
```

## Sources, licences and attribution

* **f1db** ([github.com/f1db/f1db](https://github.com/f1db/f1db)), licence **CC BY 4.0**: history, dimensions and calendar.
  Changes made: converted to Parquet, columns renamed and typed, derived classifications added.
* **OpenF1** ([openf1.org](https://openf1.org)): timing and car data from 2023 onwards.
* **TracingInsights** ([github.com/TracingInsights](https://github.com/TracingInsights)): FastF1-processed laps and car data for 2018-2022 (2018: Apache-2.0, 2019-2022: MIT), reshaped into the same tables; `dim/sessions.source` tells which source a session comes from.
* **MultiViewer** circuit API: corner positions and pit-lane time loss.
* FIA documents are **linked, not re-hosted**.
* `news/news.json`: headlines and extracts belong to their publishers (named in the file's `sources`), link back to them, and
  are **not** data you may reuse under this dataset's terms.

This is an unofficial, non-commercial project. It is not affiliated with Formula 1, the FIA or any team. F1, FORMULA ONE and
related marks are trademarks of Formula One Licensing B.V. Use the data for non-commercial purposes and keep the attributions
above. Telemetry is about 3.7 samples per second and was interpolated to a 10 m grid: it is suitable for analysis, not for
official timing.
