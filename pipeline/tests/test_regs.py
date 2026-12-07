"""FIA regulations index: title parsing, classification and the latest-edition flag."""

from __future__ import annotations

import pytest

from f1lab.sources import regs

INDEX = """
<html><body>
<ul>
  <li class="list-item"><a href="https://www.fia.com/system/files/documents/b_iss_09.pdf" download>
    <div class="title">FIA 2026 F1 Regulations - Section B [Sporting] - Iss 09 - 2026-10-01</div>
    <div class="published">Published on <span>01.10.26</span></div></a></li>
  <li class="list-item"><a href="/system/files/documents/b_iss_08.pdf">
    <div class="title">FIA 2026 F1 Regulations - Section B [Sporting] - Iss 08 - 2026-08-05</div>
    <div class="published">Published on 05.08.26</div></a></li>
  <li class="list-item"><a href="https://www.fia.com/system/files/documents/b_iss_09.pdf">
    <div class="title">FIA 2026 F1 Regulations - Section B [Sporting] - Iss 09 - 2026-10-01</div>
    <div class="published">Published on 01.10.26</div></a></li>
  <li class="list-item"><a href="/system/files/documents/fin_23.pdf">
    <div class="title">FIA Formula 1 Financial Regulations - Issue 23  - 2025-02-26</div>
    <div class="published">Published on 26.02.25</div></a></li>
  <li class="list-item"><a href="/system/files/documents/pu_fin.pdf">
    <div class="title">FIA Formula 1 PU Financial Regulations - Issue 6 - 2024-06-11</div>
    <div class="published">Published on 11.06.24</div></a></li>
  <li class="list-item"><a href="/page/not-a-pdf"><div class="title">About the regulations</div></a></li>
  <li class="list-item"><span>no link</span></li>
</ul>
</body></html>
"""


@pytest.mark.parametrize(
    ("title", "kind", "section", "pu"),
    [
        ("FIA 2027 F1 Regulations - Section C [Technical] - Iss 04 - 2026-10-19", "technical", "C", False),
        ("FIA 2026 F1 Regulations - Section D [Financial - F1 Teams]– Iss01- 2024-10-17", "financial_teams", "D", False),
        ("FIA 2026 F1 Regulations - Section E [Financial - Power Unit Manufacturers] - Iss 03", "financial_pu", "E", True),
        ("FIA 2026 F1 Regulations - Section A [General Regulatory Provisions] - Iss 01", "general", "A", False),
        ("FIA 2026 Formula 1 Sporting Regulations PU - Issue 6 - 2024-06-11", "sporting", None, True),
        ("FIA Formula 1 PU Financial Regulations - Issue 6 - 2024-06-11", "financial_pu", None, True),
        ("FIA Formula 1 Financial Regulations - Issue 21 - 2024-07-31", "financial_teams", None, False),
        ("Formula 1 - Technical Regulations - 2021 - iss 10 - 2021-06-28", "technical", None, False),
        ("Something unrelated", "other", None, False),
    ],
)
def test_classify(title, kind, section, pu):
    assert regs.classify(title) == (kind, section, pu)


@pytest.mark.parametrize(
    ("title", "season"),
    [
        ("FIA 2027 F1 Regulations - Section B [Sporting] - Iss 01 - 2026-10-19", 2027),  # the edition date must not win
        ("Formula 1 - Sporting Regulations - 2022 - iss 5 - 2022-03-15", 2022),
        ("Formula 1 - Sporting Regulations - 2020 - published on 04.11.2020", 2020),
        ("Formula One - Sporting Regulations - 2018", 2018),
        ("FIA Formula 1 Financial Regulations - Issue 23  - 2025-02-26", None),  # applies to every season
    ],
)
def test_season(title, season):
    assert regs.season_of(title) == season


@pytest.mark.parametrize(
    ("text", "iso"),
    [("Published on 19.10.26", "2026-10-19"), ("Published on 04.11.2020", "2020-11-04"), ("Published on 31.02.26", None), ("no date", None)],
)
def test_parse_published(text, iso):
    assert regs.parse_published(text) == iso


def test_parse_index_dedupes_and_reads_fields():
    rows = regs.parse_index(INDEX)
    assert len(rows) == 4  # duplicate, non-PDF and link-less rows are dropped
    first = rows[0]
    assert (first["season"], first["kind"], first["issue"]) == (2026, "sporting", 9)
    assert first["published"] == "2026-10-01" and first["edition_date"] == "2026-10-01"
    assert first["url"] == "https://www.fia.com/system/files/documents/b_iss_09.pdf"
    assert rows[1]["url"].startswith("https://www.fia.com/system/files/")  # relative links become absolute
    fin = next(r for r in rows if "Issue 23" in r["title"])
    assert fin["season"] is None and fin["issue"] == 23 and "  " not in fin["title"]


def test_latest_flag_is_per_document():
    editions = regs.build_editions(regs.parse_index(INDEX))
    sporting = [e for e in editions if e["kind"] == "sporting"]
    assert [e["issue"] for e in sporting] == [9, 8]  # newest first
    assert [e["latest"] for e in sporting] == [True, False]
    # The PU financial regulation is its own document: it keeps its own "latest".
    assert next(e for e in editions if e["kind"] == "financial_pu")["latest"] is True
    assert editions[0]["season"] == 2026 and editions[-1]["season"] is None  # undated seasons last
