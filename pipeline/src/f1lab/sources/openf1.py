"""OpenF1 adapter (https://openf1.org, free historical data since 2023, no API key).

All calls go through the shared throttled client. Filters that use comparison operators
(`date>=...`) are appended verbatim to the query string, which is how OpenF1 expects them.
"""

from __future__ import annotations

from urllib.parse import quote

import pandas as pd

from .. import config
from ..http import client


def _url(endpoint: str, **filters: object) -> str:
    """Build `/endpoint?a=b&date>=...`; a key may carry an operator suffix such as `date>=`."""
    parts = []
    for key, value in filters.items():
        # Keys may end in an operator (`date>`, `date<`, `date>=`); python kwargs cannot, so use `date_gte`.
        for suffix, op in (("_gte", ">="), ("_lte", "<="), ("_gt", ">"), ("_lt", "<")):
            if key.endswith(suffix):
                key = key[: -len(suffix)] + op
                break
        # '+' must be sent as %2B: a literal '+' in a query string is decoded as a space by most servers.
        joiner = "" if key.endswith((">", "<", ">=", "<=")) else "="  # the operator already contains the '='
        parts.append(f"{key}{joiner}{quote(str(value), safe=':-.')}")
    qs = "&".join(parts)
    return f"{config.OPENF1_BASE}/{endpoint}" + (f"?{qs}" if qs else "")


def fetch(endpoint: str, **filters: object) -> pd.DataFrame:
    """Fetch one endpoint as a DataFrame (empty frame when OpenF1 answers 404 'no results')."""
    data = client.get_json(_url(endpoint, **filters), allow_404=True)
    return pd.DataFrame(data or [])


def parse_ts(series: pd.Series) -> pd.Series:
    """Parse OpenF1 timestamps. They come in mixed formats (with/without fractional seconds)."""
    return pd.to_datetime(series, format="ISO8601", utc=True, errors="coerce")


def meetings(year: int) -> pd.DataFrame:
    return fetch("meetings", year=year)


def sessions(year: int) -> pd.DataFrame:
    return fetch("sessions", year=year)


def session_bundle(session_key: int, *, with_intervals: bool) -> dict[str, pd.DataFrame]:
    """All the light endpoints of one session (everything except car_data and location)."""
    names = ["drivers", "laps", "stints", "pit", "weather", "race_control", "overtakes", "session_result", "position"]
    if with_intervals:
        names.append("intervals")
    return {n: fetch(n, session_key=session_key) for n in names}


def car_data(session_key: int, driver_number: int, start: str | None = None, end: str | None = None) -> pd.DataFrame:
    """Car telemetry (~3.7 Hz) for one driver, optionally restricted to a UTC time window."""
    f: dict[str, object] = {"session_key": session_key, "driver_number": driver_number}
    if start:
        f["date_gte"] = start
    if end:
        f["date_lte"] = end
    return fetch("car_data", **f)


def location(session_key: int, driver_number: int, start: str | None = None, end: str | None = None) -> pd.DataFrame:
    """Car XYZ position (~3.7 Hz) for one driver, optionally restricted to a UTC time window."""
    f: dict[str, object] = {"session_key": session_key, "driver_number": driver_number}
    if start:
        f["date_gte"] = start
    if end:
        f["date_lte"] = end
    return fetch("location", **f)
