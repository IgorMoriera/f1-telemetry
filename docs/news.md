# The News page

Formula 1 headlines with a link to the story on the publisher's own site. Never the article, never a picture. Stories
from the FIA and BBC Sport also show a short summary.

## Sources

| Source | Feed | How it is cut down to F1 | Summary shown |
|---|---|---|---|
| FIA | `fia.com/rss/news`, `fia.com/rss/press-release` | headline names F1 or Formula 1 / One (the feeds cover all motor sport) | yes |
| BBC Sport | `feeds.bbci.co.uk/sport/formula1/rss.xml` | sport articles and videos only | yes |
| Sky Sports | `skysports.com/rss/12433` | addresses under `/f1/` | no |
| Autosport | `autosport.com/rss/f1/news/` | addresses under `/f1/` | no |
| Motorsport.com | `motorsport.com/rss/f1/news/` | addresses under `/f1/` | no |
| The Race | `the-race.com/rss/` | addresses under `/formula-1/` | no |
| PlanetF1 | `planetf1.com/feed` | headlines about another series are left out, unless they also name F1 | no |
| RacingNews365 | `racingnews365.com/feed/news.xml` (Atom) | same | no |
| Motorsport.com Brasil (Portuguese) | `motorsport.uol.com.br/rss/f1/news/` | addresses under `/f1/` | no |
| Boletim do Paddock (Portuguese) | `boletimdopaddock.com.br/category/formula-1/feed/` | headlines about another series are left out, unless they also name F1 | no |

F1 Academy stories are left out everywhere.

Autosport and Motorsport.com run the same stories minutes apart under reworded headlines. A Motorsport.com story that
Autosport has too is marked `same_as` and left out of the list of all sources; it is still there when Motorsport.com is
the chosen source.

**Not used:** formula1.com. The "RSS feed terms of use" in its [legal notices](https://formula1.com/en/information/legal-notices.7egvZU48hzrypubGBNcQKt)
forbid publishing a page that gathers the feed (read on 2026-12-08). The page links to its news section instead.

## Reuse terms: what is known

* FIA [website terms](https://www.fia.com/file/83930/download): direct links are tolerated and short extracts may be
  quoted with a reference; other reuse needs the FIA's consent. Hence a headline, an extract of up to 220 characters and
  the link.
* BBC: the feed points to its [terms for metadata and RSS feeds](https://www.bbc.co.uk/usingthebbc/terms-of-use/#15metadataandrssfeeds).
  **That page had not been checked when this was built.** The feed's text is shown unchanged, credited to BBC Sport, with
  no BBC logo.
* [Motorsport Network](https://www.motorsport.com/info/terms-of-use/) (Autosport, Motorsport.com and its Brazilian
  edition), [The Race](https://www.the-race.com/terms-and-conditions/), [PlanetF1](https://www.planetf1.com/terms-conditions)
  and [RacingNews365](https://racingnews365.com/terms-and-conditions) forbid copying or republishing their content without
  written permission (read on 2026-12-16). None of those pages mentions RSS feeds or links to their articles. This is why
  only their headline and the link are published, never their summary. It is not a permission.
* Sky Sports and Boletim do Paddock: no readable terms were found on 2026-12-16. They are treated the same way.
* If a publisher objects, remove its entry from `SOURCES` in `pipeline/src/f1lab/news.py`: its stories leave the page on
  the next run.

## How it updates

The `News` workflow runs every three hours: `f1lab pull "news/*"`, then `f1lab news --publish`. It keeps 30 days of
stories (the newest 120 of each source at most) in `news/news.json` on the Hugging Face dataset, outside the data
manifest, and uploads only when the headlines changed. A feed that does not answer keeps its earlier stories.

The subjects behind the filter buttons are guessed from words in English or Portuguese: from the headline and summary
(`TOPICS` in `news.py`), and for Business and Analysis from the headline alone.

## Key dates

The dates at the top of the page come from two places: pre-season testing and the first race from the season calendar
(automatic), and other events, such as F1's season launch, from `web/src/content/keyDates.ts` (written by hand, each with
a link to its announcement). An event disappears by itself once it is over.
