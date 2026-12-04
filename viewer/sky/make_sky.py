"""Make the reader's sky page (the input folder's sky.html) from the repository.

explorer.html is another builder's single-file page, kept here byte for byte and never edited by hand: PAGE_SHA256
pins it, and a file with another sha256 is refused. fill() makes the site's form of it with the edits in edits(),
each of which is refused unless its target is in the page exactly once, then appends the site's navigation pill
(data/galaxy/pill.html). The result is in the INPUT folder's naming (sky.html = the sky, index.html = Home): build_beta.py
renames the pill's links and comment. The two links the page itself makes to Home are written here with their
final name, home.html.

refresh.py (in the website repository, until the build moves) calls page() and writes the result as <pub out>/sky.html; the input folder's sky.html is not read.
check_numbers() is the star file's `numbers` contract, called by refresh.py and build_beta.py.
"""
import hashlib
import os
import re

HERE = os.path.dirname(os.path.realpath(__file__))
# The site's navigation pill is the website's chrome. Here it is a pinned input (data/galaxy/PROVENANCE.md: who made it, from what, sha256).
PILL = os.path.join(HERE, "..", "..", "data", "galaxy", "pill.html")
# The sha256 of explorer.html. A new page means a new value here (the file and this value change in one PR).
PAGE_SHA256 = "0117cb6510a3f7a1869e0e2dd561108ccfe2279425e37217b6cccf224012e6c7"
WANTED_ADDRESS = "api/wanted"      # this release asks for nothing there, and the built page may not name it
# The site's pill is fixed at 64 px from the top (its own CSS) and is 34 px high, so it ends at 98 px; on a phone the page's subtitle wraps into that box and
# lies under it. At 600 px and narrower (the width where the subtitle wraps) the subtitle now starts at least 6 px below the pill: 98 px + 6 px, less the 31 px
# a one-line heading ends at (the pill's top and the header's top both add the same safe-area inset). Where the heading wraps to two lines the gap is larger.
# No header text meets the pill's box at any width; the words are the same.
# At 400 px and narrower (every phone in portrait) the moved subtitle would lie on the labels the sky draws in its first view (Luria's QA, 12-04; Ariadne's rulings, crossings 49489 and 49578:
# 360 px held only for today's star file and tall screens; the labels move with the data and the screen), so there it is not shown and the Key carries the same sentence, word for word, as its first line at every width.
HINT = "Drag to move, pinch or scroll to zoom, tap a cloud or a star."
HEADER_CLEARS_PILL = "<style>@media (max-width:600px){header p{margin-top:73px}}@media (max-width:400px){header p{display:none}}#keypanel .keyhint{margin:0 0 8px}</style>\n"
NUMBER = re.compile(r"[0-9]+(?:\.[0-9]+)*")


class Refused(Exception):
    pass


def edits(pill):
    """(name, target, replacement), applied in this order. Each target must be in the page exactly once."""
    return [
        # the build switch: the code line only; the comment that quotes it is left as it is
        ("published switch", "\n  const PUBLISHED = false;\n", "\n  const PUBLISHED = true;\n"),
        ("wanted address", 'wanted: "/api/wanted"', 'wanted: ""'),
        # one navigation bar: the page adds none of its own; the site's pill (below) is the one
        ("page's own nav", "nav: true, ", "nav: false, "),
        # the one-line head that build_beta.py and the gates require
        ("head", '<html lang="en">\n<head>\n<meta charset="utf-8">', '<html lang="en"><head><meta charset="utf-8">'),
        # the gates refuse every <link> element
        ("icon link", '<link rel="icon" href="data:,">\n', ""),
        # the request itself is removed, not only switched off by the empty address
        ("wanted request", 'const r = await fetch(CONFIG.wanted, { credentials: "omit", cache: "no-store" });',
         "const r = { ok: false, status: 0 };"),
        # in the built folder index.html is the sky and Home is home.html
        ("intro about link", 'introAbout: "index.html"', 'introAbout: "home.html"'),
        ("nav home link", '["Home", "index.html"]', '["Home", "home.html"]'),
        ("key holds the hint", '<h2>Key</h2><ul id="keylist"></ul>', '<h2>Key</h2><p class="keyhint">' + HINT + '</p><ul id="keylist"></ul>'),
        ("navigation pill", "</body>\n</html>\n", HEADER_CLEARS_PILL + pill + "</body>\n</html>\n"),
    ]


def fill(page_text, pill):
    """The sky page made from the page's text and the pill block."""
    for what, old, new in edits(pill):
        found = page_text.count(old)
        if found != 1:
            raise Refused("%s: expected its target once, found %d times: %r" % (what, found, old[:80]))
        page_text = page_text.replace(old, new)
    if WANTED_ADDRESS in page_text:
        raise Refused("the built sky page still names %s %d times" % (WANTED_ADDRESS, page_text.count(WANTED_ADDRESS)))
    return page_text


def page(here=HERE, pill_path=PILL):
    with open(here + "/explorer.html", "rb") as f:
        raw = f.read()
    got = hashlib.sha256(raw).hexdigest()
    if got != PAGE_SHA256:
        raise Refused("explorer.html has sha256 %s; the pinned sha256 is %s" % (got, PAGE_SHA256))
    with open(pill_path, encoding="utf-8", newline="") as f:
        pill = f.read()
    return fill(raw.decode("utf-8"), pill)


def check_numbers(star_file):
    """The star file's optional `numbers`: one entry per star, each null or a dotted-digit string, no repeats.
    The page refuses a field that breaks this and turns search by number off, so the build refuses it first."""
    numbers = star_file.get("numbers")
    if numbers is None:
        return
    if not isinstance(numbers, list):
        raise Refused("numbers: not a list")
    stars = len(star_file.get("stars", {}).get("x", []))
    if len(numbers) != stars:
        raise Refused("numbers: %d entries for %d stars" % (len(numbers), stars))
    seen = {}
    for i, v in enumerate(numbers):
        if v is None:
            continue
        if not isinstance(v, str) or not NUMBER.fullmatch(v):
            raise Refused("numbers: star %d has %r, which is neither null nor a dotted-digit string" % (i, v))
        if v in seen:
            raise Refused("numbers: stars %d and %d both have %s" % (seen[v], i, v))
        seen[v] = i
