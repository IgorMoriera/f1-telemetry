# The News page

Formula 1 headlines with a short summary and a link to the story on the publisher's own site. Never the article, never
a picture.

## Sources

| Source | Feed | Filter |
|---|---|---|
| FIA | `fia.com/rss/news`, `fia.com/rss/press-release` | headline names F1 or Formula 1 / One (the feeds cover all motor sport) |
| BBC Sport | `feeds.bbci.co.uk/sport/formula1/rss.xml` | sport articles and videos only; F1 Academy stories are left out |

**Not used:** formula1.com. The "RSS feed terms of use" in its [legal notices](https://formula1.com/en/information/legal-notices.7egvZU48hzrypubGBNcQKt)
forbid publishing a page that gathers the feed (read on 2026-12-08). The page links to its news section instead.

## Reuse terms: what is known

* FIA [website terms](https://www.fia.com/file/83930/download): direct links are tolerated and short extracts may be
  quoted with a reference; other reuse needs the FIA's consent. Hence a headline, an extract of up to 220 characters and
  the link.
* BBC: the feed points to its [terms for metadata and RSS feeds](https://www.bbc.co.uk/usingthebbc/terms-of-use/#15metadataandrssfeeds).
  **That page had not been checked when this was built.** The feed's text is shown unchanged, credited to BBC Sport, with
  no BBC logo.
* If a publisher objects, remove its entry from `SOURCES` in `pipeline/src/f1lab/news.py`.

## How it updates

The `News` workflow runs every three hours: `f1lab pull "news/*"`, then `f1lab news --publish`. It keeps 30 days of
stories (200 at most) in `news/news.json` on the Hugging Face dataset, outside the data manifest, and uploads only when
the headlines changed. A feed that does not answer keeps its earlier stories.

The subjects behind the filter buttons are guessed from words in the headline and summary (`TOPICS` in `news.py`).

## Key dates

The dates at the top of the page come from two places: pre-season testing and the first race from the season calendar
(automatic), and other events, such as F1's season launch, from `web/src/content/keyDates.ts` (written by hand, each with
a link to its announcement). An event disappears by itself once it is over.
