"""A small, polite HTTP client: per-host throttling plus retry with exponential backoff.

OpenF1 answers HTTP 429 after a short burst of calls, and fia.com asks for a 10 s
crawl delay, so every request goes through this module.
"""

from __future__ import annotations

import threading
import time
from urllib.parse import urlparse

import requests

from .config import MIN_INTERVAL, USER_AGENT


class NotFound(Exception):
    """Raised for HTTP 404 when the caller did not ask to treat it as 'empty'."""


class HttpClient:
    """Thread-safe HTTP client with host-level throttling and retries."""

    def __init__(self, timeout: float = 90.0, max_retries: int = 7) -> None:
        self._session = requests.Session()
        self._session.headers.update({"User-Agent": USER_AGENT, "Accept": "application/json, */*"})
        self._timeout = timeout
        self._max_retries = max_retries
        self._last_call: dict[str, float] = {}
        self._lock = threading.Lock()

    def _throttle(self, host: str) -> None:
        """Sleep until at least MIN_INTERVAL[host] seconds passed since the last call to the host."""
        gap = MIN_INTERVAL.get(host, 0.0)
        if gap <= 0:
            return
        with self._lock:
            now = time.monotonic()
            wait = self._last_call.get(host, 0.0) + gap - now
            if wait > 0:
                time.sleep(wait)
            self._last_call[host] = time.monotonic()

    def get(self, url: str, *, allow_404: bool = False, stream: bool = False, headers: dict | None = None):
        """GET a URL and return the `requests.Response` (or None for an allowed 404).

        The URL is passed as a fully built string on purpose: OpenF1 filters use operators such as
        `date>=...` in the query string, which must not be percent-encoded by a params dict.
        """
        host = urlparse(url).netloc
        last_error: Exception | None = None
        for attempt in range(self._max_retries):
            self._throttle(host)
            try:
                resp = self._session.get(url, timeout=self._timeout, stream=stream, headers=headers)
            except requests.RequestException as exc:  # network hiccup: back off and retry
                last_error = exc
                time.sleep(min(60, 2 ** attempt))
                continue
            if resp.status_code == 404:
                if allow_404:
                    return None
                raise NotFound(url)
            if resp.status_code == 429 or resp.status_code >= 500:
                retry_after = resp.headers.get("Retry-After")
                delay = float(retry_after) if retry_after and retry_after.isdigit() else min(90, 2 ** (attempt + 1))
                time.sleep(delay)
                last_error = RuntimeError(f"HTTP {resp.status_code} for {url}")
                continue
            resp.raise_for_status()
            return resp
        raise RuntimeError(f"giving up on {url}: {last_error}")

    def get_json(self, url: str, *, allow_404: bool = False):
        """GET and decode JSON. Returns None when the (allowed) 404 happens."""
        resp = self.get(url, allow_404=allow_404)
        return None if resp is None else resp.json()


# One shared client for the whole process so throttling is global.
client = HttpClient()
