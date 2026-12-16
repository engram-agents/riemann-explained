"""Move the side panels of the built reading page into data files (website issue 152).

reader/make.py writes each panel into the page as <template id="pN" data-kind data-title>body</template>, and
build_beta.py calls split() on the built folder: the templates leave read.html and each distinct body is stored once.

    data/panels/index.json.js   {"digest": of the whole set,
                                 "titles": [[kind, title], ...],      each pair once
                                 "starts": [first body of chunk 0, of chunk 1, ...],
                                 "title":  [for panel pN its pair],
                                 "body":   [for panel pN its body]}
    data/panels/NNN.json.js     {"digest": the same,
                                 "bodies": [body, body, ...]}         in the order of the first panel that has them
    read.html                   <div id="panel-set" data-digest="..." hidden></div>, where the templates stood

The page script (reader/shell.html) loads the index and one chunk through atlasFetch on the first click that needs
them. A panel is found by its position and the file names are the same in every build, so the page shows one only if
its own digest, the index's and the chunk's are the same. A body is the template's text exactly as the page held it;
the title and kind are the attributes' values. check-reader-gates.mjs judges each body as the HTML it is, holds it to a
closed set of tags, and computes the digest again. Every shape this does not know is refused.
"""
import hashlib
import html
import json
import os
import re
import sys

CHUNK_BYTES = 256 * 1024      # a chunk is closed before it would pass this
FILE_MAX = 1024 * 1024        # no panel data file may be larger
DIGEST_HEX = 32               # hex digits of the sha256 that names a set of panels
MARK = '<div id="panel-set" data-digest="%s" hidden></div>'
TEMPLATE = re.compile(r'<template id="(p[0-9]+)" data-kind="([a-z]+)" data-title="([^"<>]*)">(.*?)</template>', re.S)
OPENER = re.compile(r'\sdata-p="([^"]*)"')


def refuse(why):
    sys.exit("build_beta: refused: " + why)


def extract(page):
    """(the page without its panels, [(kind, title, body)] with panel pN at N)."""
    found = list(TEMPLATE.finditer(page))
    opened = OPENER.findall("".join(re.findall(r"<button\b[^>]*>", TEMPLATE.sub("", page))))
    tags, ends = len(re.findall(r"<template\b", page, re.I)), len(re.findall(r"</template\b", page, re.I))
    if tags != len(found) or ends != len(found):
        refuse("read.html has %d <template and %d </template, but %d templates of the panels' shape" % (tags, ends, len(found)))
    out = []
    for n, m in enumerate(found):
        pid, kind, written, body = m.groups()
        if pid != "p%d" % n:
            refuse("panel %s stands where p%d is expected" % (pid, n))
        if n and found[n - 1].end() != m.start():
            refuse("there is text between the panels p%d and %s" % (n - 1, pid))
        title = html.unescape(written)
        if html.escape(title) != written:
            refuse("the title of %s is not written as html.escape writes it: %r" % (pid, written))
        if not body or not title:
            refuse("panel %s has an empty body or title" % pid)
        out.append((kind, title, body))
    ids = {"p%d" % n for n in range(len(out))}
    if set(opened) != ids:
        refuse("the buttons and the panels differ: opened but absent %s; present but never opened %s"
               % (sorted(set(opened) - ids)[:5], sorted(ids - set(opened))[:5]))
    if not out:
        return page, out
    return page[:found[0].start()] + page[found[-1].end():], out


def statement(rel, value):
    """One data file, in the shape pack_data.py writes."""
    text = json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    return ("__atlasData(%s, %s);\n" % (json.dumps(rel), text)).encode("utf-8")


def digest_of(titles, starts, title_of, body_of, chunks):
    """The digest of a set of panels: over everything that decides what any pN shows. The text hashed is the one
    JavaScript's JSON.stringify writes for the same value, so that check-reader-gates.mjs can compute it again."""
    whole = json.dumps([titles, starts, title_of, body_of, chunks], ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(whole.encode("utf-8")).hexdigest()[:DIGEST_HEX]


def files_for(panels):
    """(the digest of the set, {relative data path: the file's bytes})."""
    titles, bodies, chunks, starts = {}, {}, [], []
    title_of = [titles.setdefault((kind, title), len(titles)) for kind, title, _ in panels]
    body_of = [bodies.setdefault(body, len(bodies)) for _, _, body in panels]
    size = 0
    for n, body in enumerate(bodies):
        cost = len(json.dumps(body, ensure_ascii=False).encode("utf-8")) + 1
        if not chunks or size + cost > CHUNK_BYTES:
            chunks.append([])
            starts.append(n)
            size = 0
        chunks[-1].append(body)
        size += cost
    digest = digest_of(list(titles), starts, title_of, body_of, chunks)
    out = {"panels/index.json": statement("panels/index.json", {"digest": digest, "titles": list(titles), "starts": starts, "title": title_of, "body": body_of})}
    for c, chunk in enumerate(chunks):
        rel = "panels/%03d.json" % c
        out[rel] = statement(rel, {"digest": digest, "bodies": chunk})
    for rel, data in out.items():
        if len(data) > FILE_MAX:
            refuse("%s would be %d bytes, over the %d a panel data file may have" % (rel, len(data), FILE_MAX))
    return digest, out


def split(out):
    """Rewrite <out>/read.html without its panels, with the set's digest where they stood, and write <out>/data/panels/.
    A page with no panel and no button for one is left alone."""
    path = os.path.join(out, "read.html")
    with open(path, encoding="utf-8", newline="") as f:
        page = f.read()
    rest, panels = extract(page)
    if not panels:
        return
    digest, files = files_for(panels)
    at = TEMPLATE.search(page).start()
    rest = rest[:at] + MARK % digest + rest[at:]
    os.makedirs(os.path.join(out, "data", "panels"))      # fails if something else already wrote there
    for rel, data in files.items():
        with open(os.path.join(out, "data", *rel.split("/")) + ".js", "wb") as f:
            f.write(data)
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(rest)
    print("panels: %d in %d distinct bodies, %d data files, %d bytes; read.html %d bytes"
          % (len(panels), len({p[2] for p in panels}), len(files), sum(map(len, files.values())), len(rest.encode("utf-8"))))
