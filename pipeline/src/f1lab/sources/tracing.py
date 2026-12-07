"""TracingInsights archive (FastF1-processed JSON on GitHub): the source for 2018-2022, before OpenF1 exists.

One public repository per season, `TracingInsights/<year>`:

    <Grand Prix>/<Session>/drivers.json            drivers, teams, colours, headshots
    <Grand Prix>/<Session>/session_laptimes.json   every lap of every driver (times, sectors, tyres, flags)
    <Grand Prix>/<Session>/session_info.json       session clock, track status, session status
    <Grand Prix>/<Session>/rcm.json                race control messages
    <Grand Prix>/<Session>/weather.json            weather samples (about one per minute)
    <Grand Prix>/<Session>/<DRV>/<lap>_tel.json    one file per lap: ~8 Hz car data and position

Licences: 2018 Apache-2.0, 2019-2022 MIT (credited in the README). The folder of every round is listed in
`data_contracts/tracing_events.yaml`, so no directory listing (and no GitHub API quota) is needed at run time.
"""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path
from urllib.parse import quote

import pandas as pd
import yaml

from ..http import client

RAW = "https://raw.githubusercontent.com/TracingInsights/{year}/main/{path}"
# Seasons served by this source (OpenF1 starts in 2023).
YEARS = range(2018, 2023)
# Channels of a lap file that the aligned telemetry uses (the files carry 17 columns, most of them unused here).
_CHANNELS = ("time", "speed", "rpm", "throttle", "brake", "gear", "drs", "x", "y", "z")
# Session file names, in the order a bundle is read.
_FILES = {"drivers": "drivers.json", "laps": "session_laptimes.json", "info": "session_info.json",
          "rcm": "rcm.json", "weather": "weather.json"}


def url(year: int, *parts: str) -> str:
    """Raw URL of a file of the season repository (every path part is percent-encoded)."""
    return RAW.format(year=year, path="/".join(quote(p) for p in parts))


def get_json(year: int, *parts: str):
    """Download and decode one JSON file; None when it does not exist."""
    return client.get_json(url(year, *parts), allow_404=True)


@lru_cache(maxsize=1)
def _contract() -> dict:
    path = Path(__file__).resolve().parents[4] / "data_contracts" / "tracing_events.yaml"
    return yaml.safe_load(path.read_text(encoding="utf-8")) if path.exists() else {}


def events(year: int) -> dict[int, dict]:
    """`{round: {"folder": "Abu Dhabi Grand Prix", "sessions": {"Q": "Qualifying", ...}}}` for one season."""
    return {int(r): ev for r, ev in (_contract().get(year) or {}).items()}


def session_bundle(year: int, folder: str, session_folder: str) -> dict:
    """The five small files of one session. A missing file comes back as None."""
    return {key: get_json(year, folder, session_folder, name) for key, name in _FILES.items()}


def lap_table(year: int, folder: str, session_folder: str, driver: str, lap: int) -> pd.DataFrame | None:
    """Telemetry of one lap as a table (one column per channel), or None when the file does not exist.

    A download that still fails after the client's retries raises: the caller must tell "no such lap" (normal) from
    "the network failed" (the session has to be built again later).
    """
    data = get_json(year, folder, session_folder, driver, f"{lap}_tel.json")
    if not data or "tel" not in data:
        return None
    return pd.DataFrame({k: v for k, v in data["tel"].items() if k in _CHANNELS and isinstance(v, list)})


def make_fetcher(year: int, folder: str, session_folder: str, laps: list[tuple[str, int]], workers: int = 8):
    """Download all `laps` of a session in parallel and return a `fetch(driver, lap)` lookup over the results.

    `fetch.errors` is the number of laps whose download failed (as opposed to files that simply do not exist).
    """
    failed: list[tuple[str, int]] = []

    def one(key: tuple[str, int]) -> pd.DataFrame | None:
        try:
            return lap_table(year, folder, session_folder, key[0], key[1])
        except Exception:  # noqa: BLE001 - counted, and the session is rejected when too many fail
            failed.append(key)
            return None

    with ThreadPoolExecutor(workers) as pool:
        tables = list(pool.map(one, laps))
    found = dict(zip(laps, tables, strict=True))

    def fetch(driver: str, lap: int) -> pd.DataFrame | None:
        return found.get((driver, lap))

    fetch.errors = len(failed)  # type: ignore[attr-defined]
    return fetch
