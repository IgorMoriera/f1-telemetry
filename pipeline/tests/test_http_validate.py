"""HTTP client (throttling, retries) and the quality gate."""

from __future__ import annotations

import pandas as pd
import pytest

from f1lab import http as http_mod
from f1lab import schemas, store, validate


class _Resp:
    def __init__(self, status: int, headers: dict | None = None, payload: object = None) -> None:
        self.status_code = status
        self.headers = headers or {}
        self._payload = payload

    def raise_for_status(self) -> None:
        if self.status_code >= 400:
            raise RuntimeError(f"HTTP {self.status_code}")

    def json(self):
        return self._payload


class _Session:
    """Replays scripted responses and records the URLs it was asked for."""

    def __init__(self, responses: list[_Resp]) -> None:
        self.responses = list(responses)
        self.calls: list[str] = []

    def get(self, url, **_kwargs):
        self.calls.append(url)
        return self.responses.pop(0)


@pytest.fixture
def sleeps(monkeypatch):
    """Record sleeps instead of waiting."""
    recorded: list[float] = []
    monkeypatch.setattr(http_mod.time, "sleep", recorded.append)
    return recorded


def _client(responses: list[_Resp]) -> http_mod.HttpClient:
    client = http_mod.HttpClient(max_retries=3)
    client._session = _Session(responses)
    return client


def test_retries_after_http_429_and_honours_retry_after(sleeps):
    client = _client([_Resp(429, {"Retry-After": "7"}), _Resp(200, payload={"ok": True})])
    assert client.get_json("https://example.org/a") == {"ok": True}
    assert 7.0 in sleeps
    assert len(client._session.calls) == 2


def test_gives_up_after_max_retries(sleeps):
    client = _client([_Resp(503)] * 3)
    with pytest.raises(RuntimeError, match="giving up"):
        client.get("https://example.org/a")
    assert len(client._session.calls) == 3


def test_404_is_empty_when_allowed_and_an_error_otherwise(sleeps):
    assert _client([_Resp(404)]).get_json("https://example.org/a", allow_404=True) is None
    with pytest.raises(http_mod.NotFound):
        _client([_Resp(404)]).get("https://example.org/a")


def test_requests_to_the_same_host_are_spaced(sleeps):
    client = _client([_Resp(200, payload=1), _Resp(200, payload=2)])
    client.get_json("https://api.openf1.org/v1/a")
    client.get_json("https://api.openf1.org/v1/b")
    assert sleeps and 0 < sleeps[0] <= 0.35  # the second call had to wait out the minimum interval


def _laps(rows: list[dict]) -> pd.DataFrame:
    base = {"is_pit_in": False, "is_pit_out": False, "team_id": "red-bull", "lap_ms": 90_000}
    return pd.DataFrame([{**base, **r} for r in rows])


def test_quality_gate_flags_duplicates_and_impossible_laps(data_dir):
    store.write_table(pd.DataFrame({"team_id": ["red-bull"]}), "dim/teams.parquet")
    rows = [{"session_id": "2026-01-R", "driver": "VER", "lap": 1}, {"session_id": "2026-01-R", "driver": "VER", "lap": 1},
            {"session_id": "2026-01-R", "driver": "NOR", "lap": 1, "lap_ms": 12_000}]
    store.write_table(_laps(rows), "sessions/laps/2026.parquet")
    report = validate.validate()
    text = " | ".join(report.errors)
    assert "duplicate" in text
    assert "lap_ms below 30 s" in text


def test_quality_gate_accepts_clean_laps(data_dir):
    store.write_table(pd.DataFrame({"team_id": ["red-bull"]}), "dim/teams.parquet")
    rows = [{"session_id": "2026-01-R", "driver": f"D{i:02d}", "lap": lap} for i in range(20) for lap in (1, 2)]
    store.write_table(_laps(rows), "sessions/laps/2026.parquet")
    report = validate.validate()
    assert not [e for e in report.errors if e.startswith("sessions/laps")]


def test_red_flag_laps_are_tolerated_but_a_valid_lap_over_ten_minutes_is_not(data_dir):
    store.write_table(pd.DataFrame({"team_id": ["red-bull"]}), "dim/teams.parquet")
    rows = [{"session_id": "2026-01-R", "driver": f"D{i:02d}", "lap": lap, "is_valid": True} for i in range(20) for lap in (1, 2)]
    rows.append({"session_id": "2026-01-R", "driver": "D00", "lap": 3, "is_valid": False, "lap_ms": 1_800_000})  # red flag
    store.write_table(_laps(rows), "sessions/laps/2026.parquet")
    assert not [e for e in validate.validate().errors if "10 min" in e]
    rows.append({"session_id": "2026-01-R", "driver": "D01", "lap": 3, "is_valid": True, "lap_ms": 1_800_000})
    store.write_table(_laps(rows), "sessions/laps/2026.parquet")
    assert [e for e in validate.validate().errors if "10 min" in e]


def test_quality_gate_flags_shrinking_tables(data_dir):
    store.write_table(pd.DataFrame({"team_id": ["red-bull"]}), "dim/teams.parquet")
    remote = {"dim/teams.parquet": {"rows": 100}}
    report = validate.validate(remote)
    assert any("shrank" in e for e in report.errors)


def test_every_schema_has_unique_column_names_and_descriptions():
    for name in schemas.all_names():
        sch = schemas.schema(name)
        assert len(set(sch.names)) == len(sch.names), name
        assert all(schemas.descriptions(name)[c] for c in sch.names), f"{name}: column without a description"
