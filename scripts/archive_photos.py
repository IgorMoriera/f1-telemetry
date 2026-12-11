"""Find a free-licensed portrait on Wikimedia Commons for every driver the site has no official photo for.

Usage: python scripts/archive_photos.py web/src/data/driverPhotos.json [earlier_list.json]
See docs/driver-photos.md.

Reads the site's driver list (in memory), asks the Wikipedia API for the page of each name, keeps a result only if the
page is about a racing driver and its lead image is on Commons (free licence), then reads the credit of each image.
Nothing is downloaded but small JSON answers; the pictures stay where they are and the site links to them.
"""
import json
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

UA = 'f1-lab-site/1.0 (hobby statistics site)'
DIMS = 'https://huggingface.co/datasets/Igor-Moreira/f1-lab-data/resolve/main/hot/dims.json'
WIKI = 'https://en.wikipedia.org/w/api.php'
COMMONS = 'https://commons.wikimedia.org/w/api.php'
BASE = 'https://upload.wikimedia.org/wikipedia/commons/'
ABOUT_DRIVER = re.compile(r'racing|driver|formula|motorsport|motor sport|rally|racer|motorcyclist|grand prix', re.I)


def words(s: str) -> list[str]:
    s = unicodedata.normalize('NFD', s or '')
    s = ''.join(c for c in s if not unicodedata.combining(c)).lower()
    return [w for w in re.sub(r'[^a-z]+', ' ', s).split() if w]


def official_photo(d: dict) -> bool:
    """Same rule as officialPhoto() in web/src/lib/drivers.ts: a portrait counts when its address names the driver."""
    url = d.get('h')
    if not url or not re.match(r'https?://', url):
        return False
    m = re.search(r'/drivers/[A-Za-z]/[A-Za-z0-9]+_([^/]+)/', url)
    if not m:
        return True
    shown = words(urllib.parse.unquote(m.group(1)).replace('_', ' '))
    own = words(d['n'])
    return all(w in own for w in shown) or all(w in shown for w in own)


def get(url: str) -> dict:
    last = None
    for attempt in range(8):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/json'})
            with urllib.request.urlopen(req, timeout=40) as r:
                time.sleep(1.0)  # one request a second at most
                return json.load(r)
        except urllib.error.HTTPError as e:
            last = e
            wait = int(e.headers.get('Retry-After', '0') or 0) if e.code == 429 else 0
            print(f'  HTTP {e.code} from {url.split("?")[0]}, waiting {max(wait, 5) + 2 * attempt}s', flush=True)
            time.sleep(max(wait, 5) + 2 * attempt)
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(2 * (attempt + 1))
    raise last  # type: ignore[misc]


def pages_for(titles: list[str]) -> dict[str, dict]:
    """requested title -> page (after normalisation and redirects)."""
    out: dict[str, dict] = {}
    for i in range(0, len(titles), 50):
        chunk = titles[i:i + 50]
        q = dict(action='query', format='json', formatversion='2', redirects='1', titles='|'.join(chunk),
                 prop='pageimages|description|pageprops', piprop='thumbnail|name', pithumbsize='250', ppprop='disambiguation')
        data = get(WIKI + '?' + urllib.parse.urlencode(q))['query']
        rename = {n['from']: n['to'] for n in data.get('normalized', [])}
        redirect = {r['from']: r['to'] for r in data.get('redirects', [])}
        by_title = {p['title']: p for p in data['pages']}
        for t in chunk:
            n = rename.get(t, t)
            n = redirect.get(n, n)
            if n in by_title:
                out[t] = by_title[n]
        time.sleep(0.2)
    return out


def good(page: dict) -> bool:
    if page.get('missing') or 'disambiguation' in page.get('pageprops', {}):
        return False
    return bool(ABOUT_DRIVER.search(page.get('description', '')))


def search_title(name: str) -> str | None:
    q = dict(action='query', format='json', formatversion='2', list='search', srlimit='3', srsearch=f'"{name}" Formula One driver')
    hits = get(WIKI + '?' + urllib.parse.urlencode(q))['query']['search']
    return hits[0]['title'] if hits else None


def dedupe(artist: str) -> str:
    """The credit field sometimes repeats itself ("UnknownUnknown", "Jane DoeJane Doe")."""
    n = len(artist)
    if n and n % 2 == 0 and artist[: n // 2] == artist[n // 2:]:
        return artist[: n // 2]
    return artist


def main(out_path: str) -> None:
    dims = get(DIMS)
    everyone = {k: v['n'] for k, v in dims['drivers'].items() if not official_photo(v)}
    # A second run only looks up the drivers a first run did not (it kept what it found in `before`).
    before = json.load(open(sys.argv[2], encoding='utf-8'))['photos'] if len(sys.argv) > 2 else {}
    already = set(before) | {k for k, v in dims['drivers'].items() if not v.get('h')} if before else set()
    wanted = {k: n for k, n in everyone.items() if k not in already}
    print('drivers without a usable official photo:', len(everyone), '| to look up now:', len(wanted), flush=True)

    found: dict[str, dict] = {}   # driver id -> page
    left = dict(wanted)
    for suffix in ['', ' (racing driver)', ' (Formula One driver)', ' (racing driver, born']:
        if not left or suffix.endswith('born'):
            continue
        res = pages_for([n + suffix for n in left.values()])
        for k, n in list(left.items()):
            page = res.get(n + suffix)
            if page and good(page):
                found[k] = page
                del left[k]
        print(f'after "{suffix or "plain"}": {len(found)} matched, {len(left)} left', flush=True)

    # Last try: the search box, accepting only a page that says it is about a driver.
    guessed: dict[str, str] = {}
    for k, n in list(left.items()):
        t = search_title(n)
        time.sleep(0.15)
        if t:
            guessed[k] = t
    if guessed:
        res = pages_for(sorted(set(guessed.values())))
        for k, t in guessed.items():
            page = res.get(t)
            surname = left[k].split()[-1].lower()
            if page and good(page) and surname in page['title'].lower():
                found[k] = page
                del left[k]
    print(f'after search: {len(found)} matched, {len(left)} not found', flush=True)

    # Keep only lead images that live on Commons (free licences).
    photos: dict[str, dict] = {}
    for k, p in found.items():
        th = p.get('thumbnail')
        if not th or not p.get('pageimage'):
            continue
        u = urllib.parse.urlsplit(th['source'])
        # The API hands out thumb.wikimedia.org links; the same file is served from upload.wikimedia.org.
        if u.netloc in ('thumb.wikimedia.org', 'upload.wikimedia.org') and u.path.startswith('/wikipedia/commons/'):
            photos[k] = {'path': u.path[len('/wikipedia/commons/'):], 'file': p['pageimage'], 'page': p['title']}
    print('with a free picture:', len(photos), '| matched but no free picture:', len(found) - len(photos), flush=True)

    # Credits.
    files = sorted({v['file'] for v in photos.values()})
    credit: dict[str, tuple[str, str]] = {}
    for i in range(0, len(files), 50):
        chunk = files[i:i + 50]
        q = dict(action='query', format='json', formatversion='2', titles='|'.join('File:' + f for f in chunk),
                 prop='imageinfo', iiprop='extmetadata')
        for page in get(COMMONS + '?' + urllib.parse.urlencode(q))['query']['pages']:
            meta = (page.get('imageinfo') or [{}])[0].get('extmetadata', {})
            strip = lambda s: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', s or '')).strip()  # noqa: E731
            credit[page['title'][5:].replace(' ', '_')] = (strip(meta.get('Artist', {}).get('value'))[:70], strip(meta.get('LicenseShortName', {}).get('value')))
        time.sleep(0.2)

    # A picture is kept only when its licence is known: that is what the credit on screen is based on.
    out: dict[str, list[str]] = dict(before)
    for k, v in photos.items():
        artist, lic = credit.get(v['file'].replace(' ', '_'), ('', ''))
        if lic:
            out[k] = [v['path'], v['file'].replace('_', ' '), dedupe(artist), lic]
    print('kept with a known licence:', len(out), flush=True)

    with open(out_path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'base': BASE, 'photos': dict(sorted(out.items()))}, f, ensure_ascii=False, separators=(',', ':'))
    missing = sorted(everyone[k] for k in everyone if k not in out)
    with open(out_path.replace('.json', '.missing.txt'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(missing))
    print('written', out_path, '| without a photo:', len(missing))


if __name__ == '__main__':
    main(sys.argv[1])
