"""Fetch candidate metadata from arXiv. The caller decides which papers belong to the author."""
import argparse
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ENDPOINT = "https://export.arxiv.org/api/query"
PAGE = 100
IDENTIFIER = re.compile(r"(?:[0-9]{4}\.[0-9]{4,5}|[a-zA-Z.-]+/[0-9]{7})(?:v[0-9]+)?")
ATOM = "{http://www.w3.org/2005/Atom}"


def canonical(value):
    value = re.sub(r"^https?://(?:www\.)?arxiv\.org/(?:abs|pdf)/", "", value.strip())
    value = re.sub(r"\.pdf$", "", value)
    if not IDENTIFIER.fullmatch(value):
        raise ValueError("Unexpected arXiv identifier: " + value[:100])
    return re.sub(r"v[0-9]+$", "", value)


def clean(text):
    return " ".join((text or "").split())


def parse(xml):
    feed = ET.fromstring(xml)
    records = {}
    entries = feed.findall(ATOM + "entry")
    for entry in entries:
        title = clean(entry.findtext(ATOM + "title"))
        if title.lower() == "error":
            raise ValueError(clean(entry.findtext(ATOM + "summary"))[:300])
        key = canonical(entry.findtext(ATOM + "id", ""))
        date = entry.findtext(ATOM + "published", "")[:10]
        authors = [clean(a.findtext(ATOM + "name")) for a in entry.findall(ATOM + "author")]
        if not title or not date or not authors or not all(authors):
            raise ValueError("Missing metadata for " + key)
        records[key] = dict(title=title, authors=authors, date=date, venue="arXiv",
                            arxiv="https://arxiv.org/abs/" + key, paper="https://arxiv.org/pdf/" + key)
    count = feed.findtext("{*}totalResults")
    if count is None:
        raise ValueError("Missing arXiv result count. Check the API response.")
    return int(count), len(entries), records


def fetch(params):
    url = ENDPOINT + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": "AcademicHomepage/1.0 (arXiv metadata)"})
    with urllib.request.urlopen(req, timeout=60) as response:
        return response.read()


def search(names, ids):
    queries = []
    for name in dict.fromkeys(names):
        if not name.strip() or '"' in name or '@' in name or '://' in name:
            raise ValueError("Use a verified author name, not a contact address or URL.")
        queries.append({"search_query": 'au:"' + clean(name) + '"'})
    keys = list(dict.fromkeys(canonical(x) for x in ids))
    for i in range(0, len(keys), PAGE):
        queries.append({"id_list": ",".join(keys[i:i + PAGE])})
    records = {}
    first = True
    for query in queries:
        start = 0
        while True:
            if not first:
                time.sleep(3.1)
            first = False
            total, size, page = parse(fetch(dict(query, start=start, max_results=PAGE)))
            records.update(page)
            start += size
            if start >= total:
                break
            if not size or start >= 30000:
                raise ValueError("Incomplete arXiv pagination. Narrow the query or check the remaining records manually.")
    missing = set(keys).difference(records)
    if missing:
        raise ValueError("Missing requested IDs: " + ", ".join(sorted(missing)))
    return records


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("names", nargs="*", help="Verified publication names, one quoted argument each")
    cli.add_argument("--id", dest="ids", action="append", default=[], help="Additional arXiv ID or URL, repeatable")
    args = cli.parse_args()
    if not args.names and not args.ids:
        cli.error("Supply a verified author name or --id.")
    try:
        found = search(args.names, args.ids)
    except urllib.error.HTTPError as err:
        if err.code in (429, 503):
            retry = err.headers.get("Retry-After")
            when = " Respect Retry-After: " + retry if retry else " Pause API calls and retry later."
            sys.exit("arXiv search incomplete (HTTP " + str(err.code) + ")." + when)
        sys.exit("arXiv search incomplete. " + str(err))
    except (OSError, ET.ParseError, ValueError) as err:
        sys.exit("arXiv search incomplete. Do not interpret this as zero papers. " + str(err))
    print(json.dumps(found, ensure_ascii=False, indent=2))
