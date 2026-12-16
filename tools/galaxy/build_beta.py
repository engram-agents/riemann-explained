"""Build the downloadable and served copy of the reader from its input folder.

    python3 -I tools/galaxy/build_beta.py <pub dir> <out dir>

<out dir> is deleted and rebuilt. Needs node and the repository's dev dependencies (npm ci).
The download opens by double-click from disk: no server, no fetch. Pages load data through atlasFetch (loader.js),
which adds a script tag for data/<path>.js. Page names in the download: index.html = the sky (the landing view),
home.html = the reader's home, read.html = a star's page and the list of readings.
Every replacement below asserts how many places it changed, so a drifted source fails loudly instead of shipping half-patched.
Last steps: every inline script moves to a file beside its page; the side panels move out of read.html into the data
files under data/panels/ (panels.py, with a digest of the set in the page and in those files); the zip and its .sha256
are written, twice, because Home states the zip's size and Home is in the zip (zipsize.py); and the reader's gates (check-reader-gates.mjs)
run over the result, among them the limit on the size of every output file. Any failure fails the build.
"""
import json, os, re, shutil, subprocess, sys

TOOLS = os.path.dirname(os.path.realpath(__file__))
sys.path[:0] = [os.path.join(TOOLS, "..", "..", "viewer", "sky"), TOOLS]      # -I leaves them off the path
sys.dont_write_bytecode = True
import make_sky
import panels
import zipsize
if len(sys.argv) != 3:
    sys.exit("usage: python3 -I build_beta.py <pub dir> <out dir>")
pub, out = sys.argv[1].rstrip("/"), sys.argv[2].rstrip("/")
PIN = "72fead102f663d5c7a407964a13dc0cf9d977207"


def holds(parent, child):
    return os.path.commonpath([os.path.realpath(parent), os.path.realpath(child)]) == os.path.realpath(parent)


# The out folder is deleted first, so it must not hold, or sit inside, the input or these tools.
for kept in (pub, TOOLS):
    if holds(out, kept) or holds(kept, out):
        sys.exit("build_beta: refused: the out folder overlaps " + kept)


def run(*cmd):
    sys.stdout.flush()
    code = subprocess.run(list(cmd)).returncode
    if code != 0:
        sys.exit("build_beta: failed: " + os.path.basename(cmd[1] if cmd[1] != "-I" else cmd[2]) + " exited " + str(code))


try:      # before the out folder is deleted: a refusal leaves it as it was
    with open(pub + "/stars.json", encoding="utf-8") as starred:
        make_sky.check_numbers(json.load(starred))
except make_sky.Refused as e:
    sys.exit("build_beta: refused: " + str(e))

def sub(s, a, b, n, what):
    c = s.count(a)
    assert c == n, f"{what}: expected {n} of {a[:60]!r}, found {c}"
    return s.replace(a, b)

def pages(s, what):
    """Rename the pages: the old home (index.html) becomes home.html, the sky (sky.html) becomes index.html."""
    s = s.replace("index.html", "\0HOME\0").replace("sky.html", "index.html").replace("\0HOME\0", "home.html")
    return s

HEAD = '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<script src="loader.js"></script>\n'

shutil.rmtree(out, ignore_errors=True); os.makedirs(out)

# ---- data: every file the pages load, as a script that hands its value to the loader ----
run(sys.executable, "-I", TOOLS + "/pack_data.py", pub, out)
shutil.copy(TOOLS + "/loader.js", out + "/loader.js")

# ---- the sky: the landing page ----
s = open(pub + "/sky.html", encoding="utf-8").read()
s = sub(s, "await fetch(", "await atlasFetch(", 5, "sky fetch")
s = sub(s, '<html lang="en"><head>', '<html lang="en"><head><script src="loader.js"></script>', 1, "sky head")
s = sub(s, '<nav class="atlaspill" aria-label="Views"><a href="index.html">Home</a><a href="read.html">Readings</a><a href="#s0">Final theorem</a></nav>',
        '<nav class="atlaspill" aria-label="Views"><a href="home.html">Home</a><a href="index.html" aria-current="page">Sky</a><a href="read.html">Readings</a><a href="#s0">Final theorem</a></nav>', 1, "sky nav")
s = sub(s, "sky.html#s<index>", "index.html#s<index>", 1, "sky comment")
assert "sky.html" not in s, "sky page still names sky.html"
open(out + "/index.html", "w", encoding="utf-8").write(s)

# ---- the reader's home ----
h = open(pub + "/index.html", encoding="utf-8").read()
h = sub(h, "await fetch(f)", "await atlasFetch(f)", 1, "home fetch")
h = pages(h, "home")
assert 'href="home.html" aria-current="page">Home' in h and 'href="index.html">Sky' in h, "home nav"
open(out + "/home.html", "w", encoding="utf-8").write(HEAD.replace("<script", "<title>Home · Riemann Proof Reader</title>\n<style>body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>\n<script", 1) + "</head><body>\n" + h + "</body></html>\n")

# ---- a star's page and the list of readings ----
r = open(pub + "/read.html", encoding="utf-8").read()
r = sub(r, "fetch(", "atlasFetch(", 6, "read fetch")      # four in the module script, two in the panels' script
r = pages(r, "read")
r = sub(r, "<head>", '<head><script src="loader.js"></script>', 1, "read head")
assert 'href="home.html">Home' in r and "index.html#s" in r, "read nav"
open(out + "/read.html", "w", encoding="utf-8").write(r)

# ---- pictures, licence ----
shutil.copy(pub + "/rests.js", out + "/rests.js")      # the decoder of the mechanical rests-on and used-by lists
shutil.copytree(pub + "/img", out + "/img")
open(out + "/LICENCE-LEAN-TEXT.txt", "w", encoding="utf-8").write(
    "The Lean text shown in this reader (the files under data/lean/, and the Lean lines quoted on the pages and in the files under data/panels/) is quoted from\n"
    "the readable edition of the proof, https://github.com/lsernau/grh-lean , folder grh/, commit " + PIN + ",\n"
    "and is licensed under the Apache License, Version 2.0: https://www.apache.org/licenses/LICENSE-2.0\n"
    "The readings, the sky and the pages are by the ENGRAM team's AI agents and are not part of that repository.\n")
for page in ("index.html", "home.html", "read.html"):
    t = open(out + "/" + page, encoding="utf-8").read()
    assert not re.search(r"(?<![A-Za-z])fetch\(", t.replace("atlasFetch(", "")), page + " still calls fetch"
    assert "googleapis" not in t and "gstatic" not in t, page + " names a third-party host"
with open(pub + "/readings.json", encoding="utf-8") as listed:
    read_count = len(json.load(listed))
open(out + "/README.txt", "w", encoding="utf-8").write('Riemann Proof Reader: beta 0 (2026-11-29)\n\nHOW TO OPEN\n  Unzip the folder anywhere. Open index.html in your browser (double-click it).\n  No installation and no internet connection are needed.\n\nWHAT IS IN IT\n  index.html   The sky: every result of the Lean proof of the Riemann hypothesis as a star (23,832 results).\n               Not sure where to begin? Press "Final theorem" at the top.\n               Choose a star to see what it rests on and what uses it, then "Open this result".\n  read.html    A star\'s own page. For ' + str(read_count) + ' results: a step-by-step reading, each step tied to its Lean lines.\n               For every other result: its Lean statement as the proof\'s authors wrote it.\n  home.html    Your progress, recently opened results, bookmarks and notes.\n\nYOUR MARKS AND NOTES\n  They are kept by your browser, on this computer only. Nothing is sent anywhere.\n  In that browser they are shared by every copy of this reader you open from disk, and any other page\n  you open from disk in the same browser could read them. Another browser, or another user profile, starts empty. "Copy my notes" on the reading page gives you the text of your notes to keep somewhere safe.\n  Save profile to file writes your marks, notes and bookmarks to a file. Load profile from file reads such a file back, on this computer or another, and shows what will change before anything does.\n\nWHAT THIS IS, HONESTLY\n  The readings were written by AI agents; each step was compared with the Lean text by a second AI agent.\n  No mathematician has checked them. A mark you set is yours alone; it does not check the proof.\n  This is an early test version: tell us what confuses you.\n\nLICENCE\n  See LICENCE-LEAN-TEXT.txt for the Lean text. Proof: https://github.com/lsernau/grh-lean\n')
# ---- inline scripts become files beside their pages; then the zip; then the gates over all of it ----
run("node", TOOLS + "/move-scripts.mjs", out)
# ---- the readings' source: the commit and folder refresh.py recorded stand in the served pages exactly once each ----
served = {f: open(os.path.join(out, f), encoding="utf-8").read() for f in sorted(os.listdir(out)) if f.endswith((".html", ".js"))}
# refresh.py writes riemann-source.json beside the data. A hand-made input folder (the build's own test fixtures) has none, and its pages hold no readings commit; output that lost its record while its pages hold one is refused.
if not os.path.exists(pub + "/riemann-source.json"):
    stray = {f: re.findall(r'RCOMMIT = "([0-9a-f]{40})"', t_) for f, t_ in served.items() if re.search(r'RCOMMIT = "[0-9a-f]{40}"', t_)}
    assert not stray, "a served page holds a readings commit but %s/riemann-source.json is missing: %r" % (pub, stray)
else:
    with open(pub + "/riemann-source.json", encoding="utf-8") as recorded:
        src = json.load(recorded)
    for what, needle in (("commit", src["commit"]), ("folder", 'RFOLDER = "%s"' % src["folder"])):
        found = {f: t.count(needle) for f, t in served.items() if needle in t}
        assert sum(found.values()) == 1, "the readings' %s %s is not in the served pages exactly once: %r" % (what, needle, found)
assert not any("__RCOMMIT__" in t or "__RFOLDER__" in t for t in served.values()), "a placeholder of the readings' source is left in a served page"
# ---- the side panels leave read.html; the checks above have read them in the page ----
panels.split(out)
run("node", TOOLS + "/zip.mjs", out)
# Home states the zip's size, and Home is in the zip: write the size, zip again, and refuse if the figure moved (zipsize.py)
try:
    zipsize.fill(out, lambda: run("node", TOOLS + "/zip.mjs", out), "riemann-proof-reader-beta-0.zip")
except zipsize.Refused as e:
    sys.exit("build_beta: refused: " + str(e))
run("node", TOOLS + "/check-reader-gates.mjs", out)
size = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(out) for f in fs)
print("beta folder:", out, "files", sum(len(fs) for _, _, fs in os.walk(out)), "bytes", size)
