"""Render structured readings as the reader's reading page: one layered card per reading.

build() is called by refresh.py, which makes the list of readings and the extractor's records and gives the folders.
The readings are those of one edition of a riemann-readings checkout: refresh.py refuses the build unless the HEAD commit
there holds PROOF-PIN, naming PROOF_REPO and PIN below, the HEAD of the proof's checkout and the proof's Lean toolchain, and carries
exactly one edition tag (YYYY.MM.DD or YYYY.MM.DD.N). build() is given that commit and the readings folder in it.
"""
import hashlib, html, json, os, re, subprocess

from add_read import key
from cited import Resolver
from make_list import is_lean_name, row_words

STEPLOG = {}
STAR_IDX = {}        # name without the private prefix -> the star's index (set by build)
NAME_IDX = set()     # every star name without the private prefix, and each dotted short form of it (set by build)
_SKY = None          # the star file (set by build)
USEREF = [0, 0]      # uses lines with a star / without
PIN = "72fead102f663d5c7a407964a13dc0cf9d977207"
PROOF_REPO = "lsernau/grh-lean"      # the repository PIN is a commit of, as shell.html, desk/atlas.js and the Home page's home.html link to it
MATHLIB_PIN = "56a005855ea1"   # = the mathlib rev in grh/lake-manifest.json and the HEAD of the Mathlib folder; asserted in build()
NO_STATEMENT = "No plain-words statement yet."
NO_NUMBER = "These results have no number in the proof's text; they are in alphabetical order."      # above the contents list's last group
# above the contents list's first group. It speaks of the lead readings (beta0_titles.json) by count: a cell in
# contents.test.mjs (not in this repository yet) holds its numbers to that list.
ORDER_SENTENCE = "In the order of the page: the main theorem in its half-plane form, 18 more chosen results, a chain of six on Galois representations, then the numbered results by number."
NO_ROWS = "No readings here yet."      # in the contents list, shown by the page script when no row passes the pressed filter
BACK = '<p class="small back"><a href="#contents">Back to contents</a></p>'      # under each card's title
RESOLVER = None      # set by build
CITED = []           # one row per Lean button of a cited NAME: {card, name, panel, how}
ATLAS_CARDS = []
E = html.escape
panels = []          # (id, kind, title, body_html)
# the variables that make git answer about a repository other than the folder it is asked in
GIT_LOCATION = ("GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE", "GIT_OBJECT_DIRECTORY",
                "GIT_ALTERNATE_OBJECT_DIRECTORIES", "GIT_NAMESPACE")


def git_env(safe):
    """The environment of one git run of the build: the caller's without the variables of GIT_LOCATION, with replace refs off (a local
    refs/replace/ entry would give another object's content under a commit's name), and with `safe` as one safe.directory entry after
    any GIT_CONFIG_COUNT entries already there."""
    env = {k: v for k, v in os.environ.items() if k not in GIT_LOCATION}
    n = int(env.get("GIT_CONFIG_COUNT", "0"))
    env.update({"GIT_CONFIG_COUNT": str(n + 1), f"GIT_CONFIG_KEY_{n}": "safe.directory", f"GIT_CONFIG_VALUE_{n}": safe,
                "GIT_NO_REPLACE_OBJECTS": "1"})
    return env


def lines_of(rel):
    return RESOLVER.lines_of(rel)


def lean_block(rel, a, b):
    ls = lines_of(rel)
    assert 1 <= a <= b <= len(ls), (rel, a, b)
    rows = "".join(f'<span class="ln">{n}</span>{E(ls[n - 1])}\n' for n in range(a, b + 1))
    where = f"Mathlib (commit {MATHLIB_PIN[:8]}), {rel}" if rel.startswith("Mathlib/") else rel
    return f'<p class="where">{E(where)}, lines {a} to {b}</p><pre class="lean">{rows}</pre>'


def _wrap(inner):
    """The class of a script longer than 20 characters of source, which may wrap (riemann-explained #373: one ran past a
    360 px phone)."""
    return ' class="w"' if len(inner) > 20 else ""


def sup_sub(s):
    """Typeset ^ and _ inside one formula (already escaped text is NOT passed here; we escape at the leaves)."""
    out, i, n = [], 0, len(s)
    tok = re.compile(r"(?:[^\W_]|[∞₀-₉'])+|-?[0-9A-Za-z]+")

    def group(j):
        if j < n and s[j] == "{":
            depth, k = 0, j
            while k < n:
                depth += s[k] == "{"
                depth -= s[k] == "}"
                if depth == 0:
                    return s[j + 1:k], k + 1
                k += 1
        if j < n and s[j] == "(":
            depth, k = 0, j
            while k < n:
                depth += s[k] == "("
                depth -= s[k] == ")"
                if depth == 0:
                    return s[j + 1:k], k + 1
                k += 1
        m = tok.match(s, j)
        if m:
            return m.group(0), m.end()
        return None, j

    while i < n:
        ch = s[i]
        if ch in "^_":
            inner, k = group(i + 1)
            if inner is None:
                out.append(E(ch)); i += 1; continue
            tag = "sup" if ch == "^" else "sub"
            out.append(f"<{tag}{_wrap(inner)}>{sup_sub(inner)}</{tag}>"); i = k; continue
        if s.startswith(" ^ ", i):
            inner, k = group(i + 3)
            if inner is not None:
                out.append(f"<sup{_wrap(inner)}>{sup_sub(inner)}</sup>"); i = k; continue
        out.append(E(ch)); i += 1
    return "".join(out)


def name_index(names):
    """Every name without the private prefix, and each of its dotted short forms (A.B.c gives A.B.c, B.c and c)."""
    out = set()
    for n in names:
        parts = key(n).split(".")
        out.update(".".join(parts[i:]) for i in range(len(parts)))
    return out


BACKUP_NAME = re.compile(r"[^\W\d][\w'.]*")      # a letter (any script) or _, then letters, digits, _, ' and .


def is_name(span):
    """A backtick span that is a Lean name, shown as typed (riemann-explained 643): a star name, whole or
    short, or, as a backup, an identifier with at least two _-parts of 4 or more characters. The backup's catch on the
    committed page is pinned by a cell (test_reader.py, BACKUP_SEEN). Any other span is a formula, where _x is a subscript.
    Only a span holding _ can be a name: the bug is _ read as a subscript, and an index of every dotted short form holds
    one-letter names (Foo.x gives x), which would otherwise turn the formula `x` into a name."""
    s = span.strip()
    if "_" not in s:
        return False
    if s in NAME_IDX:
        return True
    return bool(BACKUP_NAME.fullmatch(s)) and sum(len(p) >= 4 for p in s.split("_")) >= 2


def inline(t):
    """Plain text with `formula` and `Lean name` spans; markers must be removed before."""
    parts = re.split(r"`([^`]*)`", t)
    # a Lean name is shown as typed and may break anywhere; a short formula (20 characters of source or fewer) is kept
    # on one line; a long one may wrap
    return "".join(E(p) if k % 2 == 0 else f'<span class="lname">{E(p)}</span>' if is_name(p)
                   else f'<span class="{"m nb" if len(p) <= 20 else "m"}">{sup_sub(p)}</span>' for k, p in enumerate(parts))


MARK = re.compile(r"\s*\{(lean|ai)([^}]*)\}")


def marks(text, rd, note=None, label=""):
    """(clean text, html of the marks at the end of a line)."""
    out = []
    for kind, arg in MARK.findall(text):
        arg = arg.strip()
        pid = f"p{len(panels)}"
        if kind == "lean":
            m = re.fullmatch(r"lines (\d+)-(\d+)", arg)
            if m:
                rel, a, b = rd["file"], int(m.group(1)), int(m.group(2))
            else:
                rel, a, b, how = RESOLVER.resolve(arg)
                CITED.append({"card": rd["decl"], "name": arg, "panel": pid, "how": how})
            panels.append((pid, "lean", "The Lean text", lean_block(rel, a, b)))
            out.append(f'<button class="mk lean" data-p="{pid}" aria-label="Show the Lean text{E(label)}">Lean</button>')
        else:
            assert note, text
            panels.append((pid, "ai", "An AI agent's comment", "".join(f"<p>{inline(p)}</p>" for p in note)))
            out.append(f'<button class="mk ai" data-p="{pid}" aria-label="Show an AI agent\'s comment{E(label)}">AI</button>')
    return MARK.sub("", text).strip(), "".join(out)


def parse(path):
    sec, cur = {}, None
    for ln in open(path, encoding="utf-8").read().split("\n"):
        if ln.startswith("## "):
            cur = ln[3:].strip(); cur = {"What this proof uses": "Uses"}.get(cur, cur); sec[cur] = []   # the repository format names the first section in words
        elif cur is not None:
            sec[cur].append(ln)
    return sec


def steps(lines):
    """[(depth, number, text, [note paragraphs])] from the Proof section."""
    out = []
    for ln in lines:
        if not ln.strip():
            continue
        m = re.match(r"^( *)(\d+)\. (.*)$", ln)
        if m:
            out.append([len(m.group(1)) // 3, m.group(2), m.group(3), []])
        else:
            assert out, ln
            out[-1][3].append(ln.strip())
    return out


def render_steps(st, rd, i=0, depth=0, pre="", cid=""):
    h = ['<ol class="steps">']
    while i < len(st) and st[i][0] >= depth:
        d, num, text, note = st[i]
        assert d == depth, st[i]
        clean, mk = marks(text, rd, note, f" for step {num}")
        place = pre + num
        j = i + 1
        inner = ""
        if j < len(st) and st[j][0] > depth:
            sub, j = render_steps(st, rd, j, depth + 1, place + ".", cid)
            k = sub.count('<li class="step"')
            inner = f'<details class="sub"><summary>{k} step{"s" if k != 1 else ""} inside</summary>{sub}</details>'
        tx = f'<span class="tx opens" role="button" tabindex="0" aria-expanded="false">{inline(clean)}</span>' if inner else f'<span class="tx">{inline(clean)}</span>'
        # the reader's mark, a Note control and its slot; the step is keyed by its place and by the hash of its source text
        hx = hashlib.sha256(clean.encode("utf-8")).hexdigest()
        STEPLOG.setdefault(cid, []).append([place, hx])
        h.append(f'<li class="step" id="{cid}-{place}" data-k="{place}" data-h="{hx}"><div class="line"><button class="rm" type="button" data-m="none"></button>{tx}<span class="mks">{mk}<button class="mk nt" type="button" aria-expanded="false">Note</button></span></div><div class="noteslot" hidden></div>{inner}</li>')
        i = j
    h.append("</ol>")
    return "".join(h), i


def byline(rd):
    return f'<p class="prov">Reading by {E(rd["by"])}, an AI agent. Each step compared with the Lean text by {E(rd["read_by"])}, an AI agent, on {E(rd["read_on"])}.</p>'


def statement_html(statement, pid, lean_html):
    """The statement under the title. Without plain words it says so and shows the Lean statement itself."""
    button = f'<span class="mks"><button class="mk lean" data-p="{pid}" aria-label="Show the Lean statement">Lean</button></span>'
    if statement is None:
        return f'<div class="stmt"><div class="line"><span class="none">{NO_STATEMENT}</span>{button}</div>{lean_html}</div>'
    return f'<div class="stmt"><div class="line"><span class="tx">{inline(statement)}</span>{button}</div></div>'


def card(rd):
    """One reading's card. Its id is rd["cid"], the statement's entry in cids.json; its place is the caller's."""
    sec = parse(rd["text"])
    shown = _SKY["display"][STAR_IDX[rd["decl"]]]      # the star's display name leads every heading that names it (one source: the star file)
    title = rd["title"] or None      # an empty title counts as none
    lean_name = is_lean_name(rd["decl"], shown)      # a Lean name, not a number: the heading is the title alone
    if lean_name:
        name = title if title is not None else "Unnamed result"
    else:
        name = shown if title is None else shown + " \u00b7 " + title
    pid = f"p{len(panels)}"
    stmt_lean = lean_block(rd["file"], *rd["stmt"])
    if lean_name:      # the name the heading dropped opens the Lean panel
        stmt_lean = f'<p class="leanname">{E(shown)}</p>' + stmt_lean
    panels.append((pid, "lean", "The Lean text", stmt_lean))
    cid = rd["cid"]
    body, _ = render_steps(steps(sec["Proof"]), rd, cid=cid)
    uses = []
    for ln in sec["Uses"]:
        if ln.startswith("- "):
            clean, mk = marks(ln[2:], rd, None, "")
            head, _, rest = clean.partition(": ")
            ref = ""
            for kind, arg in MARK.findall(ln):      # a used result that is a star gets its number and a link to its own page
                si = STAR_IDX.get(arg.strip()) if kind == "lean" else None
                if si is not None:
                    ref = f' <a class="useref" href="#s{si}">{E(_SKY["display"][si])}</a>'
                    USEREF[0] += 1; break
            else:
                USEREF[1] += 1
            uses.append(f'<li><div class="line"><span class="tx"><b>{E(head)}</b>{ref}: {inline(rest)}</span><span class="mks">{mk}</span></div></li>')
    about = "".join(f"<p>{inline(p)}</p>" for p in sec["About this proof"] if p.strip())
    apid = f"p{len(panels)}"
    about += byline(rd)
    panels.append((apid, "ai", "About this proof, by an AI agent", about))
    notop = "".join(f"<li>{inline(l[2:])}</li>" for l in sec["Not opened"] if l.startswith("- "))
    si = STAR_IDX[rd["decl"]]
    art = f'<article class="card" id="{cid}" data-s="{E(rd["decl"])}" data-i="{si}" data-f="{E(rd["file"])}" data-a="{rd["stmt"][0]}" data-b="{rd["stmt"][1]}">'
    ATLAS_CARDS.append(dict(s=rd["decl"], name=name, cid=cid, i=si, statement=NO_STATEMENT if rd["statement"] is None else rd["statement"], steps=STEPLOG.get(cid, [])))
    agg = '<p class="agg" role="status"></p>\n'
    mine = '<p class="whole"><button class="mk nt wide" type="button" aria-expanded="false">Note</button> <span>Your note on this statement</span></p><div class="noteslot" hidden></div>\n'
    mine += f'<p class="whole tools"><button class="mk bm" type="button" aria-pressed="false">Bookmark</button> <button class="mk dis" type="button">Discuss with your agent</button> <a class="skylink" href="sky.html#s{si}">Show in the sky</a></p><p class="said small" role="status"></p>\n'
    return f"""{art}
<h2>{E(name)}</h2>
{BACK}
{agg}{statement_html(rd["statement"], pid, stmt_lean)}
<h3>Proof</h3>
{body}
<p class="whole"><button class="mk ai wide" data-p="{apid}" aria-label="About this proof, by an AI agent">AI</button> <span>About this proof</span></p>
{mine}<details class="foot"><summary>What this proof uses ({len(uses)})</summary><ul class="uses">{"".join(uses)}</ul></details>
<details class="foot"><summary>What this reading did not open</summary><ul class="notop">{notop}</ul></details>
<p class="whole fbrow"><a class="fb" data-fb="reading" data-cid="{E(cid)}" target="_blank" rel="noopener noreferrer">This reading is wrong or unclear</a> (GitHub account required) <a class="fb" data-fbmail="reading" data-cid="{E(cid)}" aria-label="Say this reading is wrong or unclear, by email">(email)</a> <span data-fbline hidden>Or write to <span data-fbaddr></span></span></p>
</article>"""


def contents_label(rd):
    """A contents row's words. The rule is make_list.row_words, which also orders the rows of the readings with no number."""
    return row_words(rd["decl"], _SKY["display"][STAR_IDX[rd["decl"]]], rd["title"])


def contents(readings):
    """The list at the top of the reading page: one row per reading, in the page's order (the list's: make_list.build_list),
    in two lists, each under one sentence: first the readings at the top and the numbered ones, then those with no number.
    The status words, the filter buttons and their counts are the page script's (desk/desk.js)."""
    last = [rd for rd in readings if rd["group"] == "unnumbered"]
    first = [rd for rd in readings if rd["group"] != "unnumbered"]
    assert first + last == list(readings), "the readings with no number come last"

    def rows(some):
        return '<ul class="toc-list">' + "".join(f'<li><a href="#{rd["cid"]}">{E(contents_label(rd))}</a> <span class="toc-st"></span></li>' for rd in some) + "</ul>"
    head = f'<p class="toc-order">{ORDER_SENTENCE}</p>\n' if first else ""
    tail = f'\n<p class="toc-nonum">{NO_NUMBER}</p>\n{rows(last)}' if last else ""
    return f'<div id="contents" class="toc onlylist">\n<p class="toc-filters"></p>\n<p class="toc-empty" hidden>{NO_ROWS}</p>\n{head}{rows(first)}{tail}\n<p class="toc-more" hidden><button type="button" class="mk tf">Show all</button></p>\n</div>\n'


def mathlib_head(mathlib_dir):
    """The checkout's HEAD. The folder may belong to another user: git is told it is safe in this one process only."""
    return subprocess.run(["git", "-C", mathlib_dir, "rev-parse", "HEAD"], capture_output=True, text=True,
                          env=git_env(os.path.realpath(mathlib_dir))).stdout.strip()


def script(source=None):
    """The text of the reading page's one module script. source: (commit, folder) of the riemann-readings checkout the readings were read from;
    the stand-in pages of the tests give none, and then the two placeholders stay as they are (build() refuses a page that still has one)."""
    here = os.path.dirname(os.path.abspath(__file__))
    shared = os.path.join(os.path.dirname(here), "shared")      # the files the reading page and the Home page both use
    rd_ = lambda f: open(here + "/desk/" + f, encoding="utf-8").read()
    sh_ = lambda f: open(os.path.join(shared, f), encoding="utf-8").read()
    atlas = rd_("atlas.js")
    if source is not None:
        commit, folder = source
        assert re.fullmatch(r"[0-9a-f]{40}", commit) and re.fullmatch(r"readings/[A-Za-z0-9_-][A-Za-z0-9._-]*(/[A-Za-z0-9_-][A-Za-z0-9._-]*)*", folder), source
        for mark, val in (("__RCOMMIT__", commit), ("__RFOLDER__", folder)):
            assert atlas.count(mark) == 1, mark
            atlas = atlas.replace(mark, val)
    js = sh_("feedback.js") + sh_("modules.js") + sh_("orphans.js") + sh_("status.js") + sh_("marksview.js") + rd_("desk.js").replace("__PIN__", PIN) + atlas + rd_("navigate.js")
    assert "</script" not in js
    return js


def build(readings, sky, records, hand, grh_dir, mathlib_dir, out, source):
    """Write the page to `out` and readings.json beside it; returns the log of cited names. One call per process."""
    global _SKY, RESOLVER
    assert not panels, "build() runs once per process"
    _SKY = sky
    STAR_IDX.update({key(n): i for i, n in enumerate(sky["names"])})
    NAME_IDX.update(name_index(sky["names"]))
    RESOLVER = Resolver(grh_dir + "/src", mathlib_dir, records, hand)
    head = mathlib_head(mathlib_dir)
    rev = [p["rev"] for p in json.load(open(grh_dir + "/lake-manifest.json"))["packages"] if p["name"] == "mathlib"]
    assert rev == [head] and head.startswith(MATHLIB_PIN), ("the Mathlib folder, the manifest and the pin disagree", head, rev, MATHLIB_PIN)
    cards = "".join(card(rd) for rd in readings)      # the list's order is the page's order
    tpl = "".join(f'<template id="{pid}" data-kind="{kind}" data-title="{E(title)}">{body}</template>' for pid, kind, title, body in panels)
    notice = E(open(grh_dir + "/NOTICE", encoding="utf-8").read())
    here = os.path.dirname(os.path.abspath(__file__))
    page = open(here + "/shell.html", encoding="utf-8").read()
    # no third-party font request; the fallback stack stands
    page = re.sub(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^>]*>\n?', "", page)
    assert page.count("<!--COUNT-->") == 1
    page = page.replace("<!--COUNT-->", str(len(readings)))
    assert page.count("<!--CONTENTS-->") == 1 and page.count("<!--CARDS-->") == 1
    page = page.replace("<!--CONTENTS-->", contents(readings)).replace("<!--CARDS-->", cards).replace("<!--PANELS-->", tpl).replace("<!--NOTICE-->", notice).replace("<!--PIN-->", PIN[:8])
    rd_ = lambda f: open(here + "/desk/" + f, encoding="utf-8").read()
    css = rd_("desk.css") + rd_("atlas.css")
    top = rd_("atlas-top.html") + rd_("top.html")
    js = '<script type="module">\n' + script(source) + "</script>\n"
    for mark, val in (("<!--DESKCSS-->", css), ("<!--DESKTOP-->", top), ("<!--DESKJS-->", js)):
        assert page.count(mark) == 1, mark
        page = page.replace(mark, val)
    # a page of its own beside the others: it carries its own document head; and the list of readings for the home page
    assert "__RCOMMIT__" not in page and "__RFOLDER__" not in page, "the readings' source was not put into the page"
    page = '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' + page + "\n</html>\n"
    json.dump(ATLAS_CARDS, open(os.path.dirname(os.path.abspath(out)) + "/readings.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    open(out, "w", encoding="utf-8").write(page)
    print("cards", len(readings), "panels", len(panels), "lean", sum(p[1] == "lean" for p in panels), "ai", sum(p[1] == "ai" for p in panels), "bytes", len(page.encode()))
    return list(CITED)
