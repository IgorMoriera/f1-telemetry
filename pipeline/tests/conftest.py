"""Shared fixtures: every test works in a throw-away data directory and never touches the network."""

from __future__ import annotations

import pytest

from f1lab import config


@pytest.fixture
def data_dir(tmp_path, monkeypatch):
    """Point the pipeline at an empty temporary data directory."""
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    return tmp_path
