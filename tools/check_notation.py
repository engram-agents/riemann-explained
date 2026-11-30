#!/usr/bin/env python3
"""Repo check of readings/en/notation.json (schema riemann-notation/1): the index of symbols the layered readings use. Read-only.

The file has one row per concept: the Lean line where it is defined, its synonyms and collisions (in the Lean source or in our
readings), and two lists: source inconsistencies (report-only) and reading fixes. Every locator is `path:line`; a locator that starts
`readings/` is read under --repo, any other under --src (the Lean source root, `.../grh-lean/grh/src`). The file's own `rules` array
states the conventions; this tool makes the mechanical ones executable. It writes nothing anywhere.

CONTRACT (cases are named by these tags; the self-test plants small fixtures, one or more cases per tag)
 NOT-SCHEMA  The top level is an object with exactly the keys `schema` (the string `riemann-notation/1`), `source` (an object with
             exactly `repo`, a string, and `commit`, 40 lower-case hex digits), `rules` (a list of strings), `concepts`, `source_inconsistencies`
             and `reading_fixes` (lists). Anything else, a missing key, an unknown key or another schema string: `NOTATION-SCHEMA`, and
             nothing else is checked. A list of rows (the site build's `--maths-notation` draft table) is refused here, never misread.
 NOT-ROW     Closed key sets. Concept: `id`, `symbol`, `meaning` (non-empty strings), `defined_at`, `synonyms` (list), `collisions` (list),
             optional `symbol_status` (string). `defined_at`: `lean` (string), `site` (string or null), `where` (string), optional `note`
             (string), optional `text` (string, NOT-DEF). Synonym: `text`, `where`, optional `note`. Collision: `text`, `meaning`, `where`,
             optional `note`, optional `status`. An unknown or missing key, or a wrong type (a bool is not an int, a number is not a string),
             is `NOTATION-ROW`. A `text` is non-empty (an empty text is found on every line, so it checks nothing). A concept with a
             NOTATION-ROW refusal is checked no further.
 NOT-UNIQUE  No two concepts share `id`; no two share `symbol` (rule 2): `NOTATION-UNIQUE`, one line per repeat.
 NOT-ID      `id` is a dotted Lean name (`New.Data.t`; one or more parts, a part starts with a letter or `_` and goes on with word characters,
             `'` and `′`) or `<dotted name>#<binder>` (rule 7; the binder is one such part): else `NOTATION-ID`.
 NOT-WHERE   Every locator (`defined_at.where`, each synonym and collision `where`, each item of every `source_inconsistencies[].where`)
             matches `[^\\s:]+:[1-9][0-9]*` as a whole; the file exists under the root its prefix picks (a locator whose FIRST path
             component is `readings`, and has more than one, is read under --repo; `readingsX/...` and a file named `readings` are under --src); the
             line number is at most the file's line count (lines are split on LF, a final LF adds none). A path with a `..` part or a leading `/`
             fails the format. Every component under the root is looked at with lstat and a symlink (a file or a folder, dangling or not) is
             refused, never followed; only a regular file is read. Else `NOTATION-WHERE` naming the locator and which of `format`, `no file`,
             `is a symlink: not read`, `no line` failed. A file that is not UTF-8 is `no file`.
 NOT-TEXT    A synonym or a collision WITHOUT `status`: its `text` occurs on the cited line AS A TOKEN (the exact code points, no
             normalisation; the token rule of NOT-DEF: the occurrence is not preceded or followed by a word character, that is a Unicode letter
             or digit (subscript digits ₀-₉ included), `_`, a combining mark U+0300-U+036F, `!`, `?` or `″` U+2033, nor by `'`, `′` or `.`), else `NOTATION-TEXT`. So `t` is not found in `t_D`, `t′` or `x.t`,
             `e` not in `e′`, and `t'` is found in `t' ≤ D.t`. A collision WITH a `status` that starts `fixed` records a clash already fixed:
             its `text` must NOT occur on the cited line as a token (the same rule), else `NOTATION-REGRESSED`; a text that is only part of a
             longer token there is no regression. Any other `status` is `NOTATION-ROW`.
 NOT-DEF     The `defined_at.where` line holds the defining text: `defined_at.text` when present (a substring), else the id's last part (after
             the last `#` if there is one, else after the last `.`) as a TOKEN: not preceded or followed by a word character (a Unicode letter or
             digit, `_`, a combining mark U+0300-U+036F, `!`, `?`, `″`), `'`, `′` or `.`. Else `NOTATION-DEF`.
 NOT-SITE    With the stars loaded: if `defined_at.lean` is in `names`, `defined_at.site` equals the parallel `numbers` entry as a string (a
             star with no number, null there, has no site); if it is not in `names`, `site` is null. Else `NOTATION-SITE`.
 NOT-PIN     Unless `--no-pin-check`: `git -c safe.directory=* -C SRC rev-parse HEAD` equals `source.commit`, else `NOTATION-PIN`. If git cannot
             answer (not a work tree, no git) the run is exit 2 with one stderr line that names `--no-pin-check`, and nothing on stdout.
             With `--no-pin-check` git is not run.
 NOT-INC     Each source inconsistency has exactly `id` (`inc-` and 3 digits, unique), `kind`, `concepts` (a non-empty list of ids of existing
             concepts), `where` (a list; NOT-WHERE applies to each item), `what`, `status`, `found_by` and `date` (a real day, `YYYY-MM-DD`);
             the rest are strings. Else `NOTATION-INC`.
 NOT-FIX     Each reading fix has exactly `what`, `where`, `status` (strings) and optional `to` and `note` (strings; `note` as in
             `defined_at`, synonyms and collisions). Its `where` is free prose (it may name several readings, lines or a pattern) and is not
             resolved. Else `NOTATION-FIX`.
 NOT-USED    `--used-in` is a report, never a gate, and is never written into the file (rule 5). It prints to stdout one JSON object,
             `{concept id: [reading file names, sorted]}` (every concept, an empty list for a symbol no reading uses), over
             `readings/en/layered/*.md` under --repo. A reading uses a symbol when the symbol occurs inside a backtick code span as a TOKEN,
             with the boundaries of NOT-DEF: so `t` is not found in `t_D` or `t₀`, `e′` not in `e′_ℓ`, `e` not in `e′`. A symbol outside a code span
             does not count. It needs only --repo, runs no check and exits 0. A symlinked
             reading, or a symlinked folder on its way, is not followed: it is skipped and one stderr line `<name> is a symlink: not read` says so.
 NOT-NOTHING Zero concepts (and a valid table): `CHECKED NOTHING` on stdout, exit 1.
 NOT-CLI     The report is one line per refusal, `NOTATION-<CODE> <row or entry id> <field>: <why>`, then a last line
             `notation: <n> concepts, <m> locators checked, <k> refusals`. Exit codes: 0 no refusal; 1 a refusal (`REFUSED: nothing written`
             on stderr) or CHECKED NOTHING; 2 usage error or an input that cannot be read (the table, the stars, a duplicate key in either, a JSON nested too deeply to parse,
             a pin git cannot read), nothing on stdout; 4 the self-test failed (`REFUSED: selftest failed; no result reported` on stderr,
             nothing on stdout). A run changes nothing under any folder it reads.
 NOT-SF      A normal run runs the self-test first (`main` has `selftest_first=True` by default, the `__main__` entry does not override it).

DECISIONS the contract above makes where the table's own rules are silent (each is pinned by a case):
 1. An unknown top-level key is NOTATION-SCHEMA; after a schema refusal nothing else is checked and `CHECKED NOTHING` is not printed.
 2. `source.commit` must be lower-case hex (what git prints).
 3. An empty `text` or an empty `symbol` is NOTATION-ROW (an empty text is found on every line, so it checks nothing).
 4. An unknown key in a source inconsistency or a reading fix is refused (NOTATION-INC, NOTATION-FIX).
 5. An inconsistency's `date` must be a real calendar day.
 6. A locator with a `..` part or a leading `/` fails the format; a cited file that is not UTF-8 is `no file`.
 7. A star whose number is null (the stars file has many) has no site: `site` must be null.
 8. A word character, in NOT-TEXT, NOT-DEF and NOT-USED alike, is a Unicode letter or digit (subscript digits included), `_`, a combining mark
    U+0300-U+036F, `!`, `?` or `″` U+2033; `'`, `′` and `.` also block a token. There is no separate test for subscript digits: they are digits.
 9. `--used-in` needs only --repo, runs no check, exits 0 and lists every concept (an empty list for a symbol no reading uses). A code span
    follows Markdown: a run of N backticks is closed by the next run of exactly N, within one paragraph.
10. A repeated JSON key in the table or the stars, a JSON nested too deeply to parse (RecursionError), or a JSON file over 64 MiB, is exit 2 (an input that cannot be read).
11. A refusal is one line: a locator is written with `%r`, and an id with a blank or a control character is replaced by its position
    (`concepts[3]`). A refused run prints `REFUSED: nothing written` on stderr.
12. "Locators checked" counts every locator examined, the failed ones too.
13. The self-test runs real `git init` and `git commit` in temporary folders (NOT-PIN-1, NOT-PIN-3), so it needs git installed, and so does every
    normal run and every `--used-in` run, because the self-test gates them. A failing self-test says which cases failed on its REFUSED line.
14. A symlink is refused, not followed (NOT-WHERE; `--used-in` skips and reports it). The root prefix is the path component `readings`.

LIMIT. A token is refused next to a trailing `.`: `t` is not found in `t.`, so a line that ends a sentence with the symbol is refused, loudly
(a NOTATION-TEXT or NOTATION-DEF the author then reads), never accepted silently.
The tool cannot know that a line is the RIGHT line for a concept, only that the line holds the text the row says it holds. A short
name (a single letter) is a token of many lines, so NOT-DEF passes some lines that are not the definition; the check is a tripwire for a
moved line, not a proof of the row.

usage: check_notation.py NOTATION_JSON --repo DIR --src DIR --stars FILE [--no-pin-check] [--used-in]
       check_notation.py NOTATION_JSON --repo DIR --used-in
       check_notation.py --selftest
"""

import sys
if sys.version_info[:2] < (3, 12):
    raise SystemExit("check_notation.py: needs Python 3.12 or newer (tested with 3.12); this is %d.%d.%d at %s" % (sys.version_info[0], sys.version_info[1], sys.version_info[2], sys.executable))

import contextlib
import datetime
import inspect
import io
import json
import os
import re
import stat
import subprocess
import tempfile

USAGE = ("usage: check_notation.py NOTATION_JSON --repo DIR --src DIR --stars FILE [--no-pin-check] [--used-in]\n"
         "       check_notation.py NOTATION_JSON --repo DIR --used-in\n"
         "       check_notation.py --selftest")
SCHEMA = "riemann-notation/1"
MAX_JSON = 64 * 1024 * 1024
WHERE_RE = re.compile(r"(?P<path>[^\s:]+):(?P<line>[1-9][0-9]*)")
INC_ID_RE = re.compile(r"inc-[0-9]{3}")
DATE_RE = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")
COMMIT_RE = re.compile(r"[0-9a-f]{40}")
_PART = r"[^\W\d][\w'′]*"
ID_RE = re.compile(_PART + r"(\." + _PART + r")*(#" + _PART + r")?")
EDGE_EXTRA = "'′."


class Exit2(Exception):
    """An input that cannot be read, or a usage error: exit 2 with the message on stderr."""


def wordch(c):
    """A word character: a Unicode letter or digit (the subscript digits ₀-₉ are digits, so no separate test for them), `_`, a combining
    mark U+0300-U+036F (it belongs to the letter before it), and `!`, `?` and `″` (U+2033), which Lean writes as part of a name."""
    return c.isalnum() or c == "_" or "\u0300" <= c <= "\u036f" or c in "!?\u2033"


def blocked(c):
    return wordch(c) or c in EDGE_EXTRA


def has_token(line, tok):
    """tok occurs in line with no word character, `'`, `′` or `.` just before or just after it."""
    if not tok:
        return False
    i = line.find(tok)
    while i != -1:
        j = i + len(tok)
        before = line[i - 1] if i > 0 else ""
        after = line[j] if j < len(line) else ""
        if not (before and blocked(before)) and not (after and blocked(after)):
            return True
        i = line.find(tok, i + 1)
    return False


def load_json(path, what):
    """The parsed JSON of a regular file, or Exit2. A repeated key in one object is refused, not silently overridden."""
    def pairs(items):
        d = {}
        for k, v in items:
            if k in d:
                raise ValueError("duplicate key %r" % k)
            d[k] = v
        return d

    def bad_const(x):
        raise ValueError("constant %s is not JSON" % x)
    try:
        if not os.path.isfile(path):
            raise ValueError("not a regular file")
        if os.path.getsize(path) > MAX_JSON:
            raise ValueError("over %d MiB" % (MAX_JSON >> 20))
        with open(path, encoding="utf-8") as f:
            return json.loads(f.read(), object_pairs_hook=pairs, parse_constant=bad_const)
    except RecursionError:
        raise Exit2("cannot read input: %s %s: nested too deeply" % (what, path))
    except (OSError, ValueError) as e:
        raise Exit2("cannot read input: %s %s: %s" % (what, path, e))


def git_head(src):
    """(sha, None) of the work tree that holds src, or (None, why git cannot say)."""
    env = {k: v for k, v in os.environ.items() if k not in ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE")}
    # safe.directory=* is acceptable here because the only thing run under it is `rev-parse HEAD`: it reads a ref and executes nothing from the tree.
    try:
        r = subprocess.run(["git", "-c", "safe.directory=*", "-C", src, "rev-parse", "HEAD"], capture_output=True, text=True, timeout=30,
                           env=env, stdin=subprocess.DEVNULL)
    except (OSError, subprocess.SubprocessError) as e:
        return None, "git did not run (%s)" % type(e).__name__
    out = r.stdout.strip()
    if r.returncode != 0 or not COMMIT_RE.fullmatch(out):
        return None, "git cannot read a HEAD there (not a work tree?)"
    return out, None


# ---------------------------------------------------------------- the check


def _is_str(x):
    return isinstance(x, str)


def _is_strlist(x):
    return isinstance(x, list) and all(isinstance(i, str) for i in x)


def _keys(obj, required, optional=()):
    """Problems of the key set of a dict: the unknown and the missing keys."""
    out = ["unknown key %r" % k for k in obj if k not in required and k not in optional]
    out += ["missing key %r" % k for k in required if k not in obj]
    return out


def concept_problems(c):
    """[(field, why)] of the shape of a concept; empty when it is well-formed."""
    if not isinstance(c, dict):
        return [("-", "a concept is an object")]
    out = [("-", w) for w in _keys(c, ("id", "symbol", "meaning", "defined_at", "synonyms", "collisions"), ("symbol_status",))]
    for k in ("id", "symbol", "meaning"):
        if k in c and not (_is_str(c[k]) and c[k] != ""):
            out.append((k, "a non-empty string"))
    if "symbol_status" in c and not _is_str(c["symbol_status"]):
        out.append(("symbol_status", "a string"))
    d = c.get("defined_at")
    if "defined_at" in c:
        if not isinstance(d, dict):
            out.append(("defined_at", "an object"))
        else:
            out += [("defined_at", w) for w in _keys(d, ("lean", "site", "where"), ("note", "text"))]
            for k in ("lean", "where", "note"):
                if k in d and not _is_str(d[k]):
                    out.append(("defined_at.%s" % k, "a string"))
            if "text" in d and not (_is_str(d["text"]) and d["text"] != ""):
                out.append(("defined_at.text", "a non-empty string"))
            if "site" in d and not (d["site"] is None or _is_str(d["site"])):
                out.append(("defined_at.site", "a string or null"))
    for key, req, opt in (("synonyms", ("text", "where"), ("note",)), ("collisions", ("text", "meaning", "where"), ("note", "status"))):
        if key not in c:
            continue
        if not isinstance(c[key], list):
            out.append((key, "a list"))
            continue
        for i, e in enumerate(c[key]):
            f = "%s[%d]" % (key, i)
            if not isinstance(e, dict):
                out.append((f, "an object"))
                continue
            out += [(f, w) for w in _keys(e, req, opt)]
            for k in req + opt:
                if k in e and not _is_str(e[k]):
                    out.append(("%s.%s" % (f, k), "a string"))
            if "text" in e and _is_str(e["text"]) and e["text"] == "":
                out.append(("%s.text" % f, "a non-empty string"))
            if "status" in e and _is_str(e["status"]) and not e["status"].startswith("fixed"):
                out.append(("%s.status" % f, "must start `fixed`"))
    return out


def inc_problems(e, concept_ids, seen_ids):
    """[(field, why)] of a source inconsistency; seen_ids (the ids of the earlier ones) is added to, to find a repeat."""
    if not isinstance(e, dict):
        return [("-", "an inconsistency is an object")]
    probs = [("-", w) for w in _keys(e, ("id", "kind", "concepts", "where", "what", "status", "found_by", "date"))]
    for k in ("id", "kind", "what", "status", "found_by", "date"):
        if k in e and not _is_str(e[k]):
            probs.append((k, "a string"))
    if _is_str(e.get("id")):
        if not INC_ID_RE.fullmatch(e["id"]):
            probs.append(("id", "not inc- and 3 digits"))
        elif e["id"] in seen_ids:
            probs.append(("id", "repeated"))
        seen_ids.add(e["id"])
    if _is_str(e.get("date")):
        try:
            if not DATE_RE.fullmatch(e["date"]):
                raise ValueError(e["date"])
            datetime.date(int(e["date"][:4]), int(e["date"][5:7]), int(e["date"][8:]))
        except ValueError:
            probs.append(("date", "not a real day written YYYY-MM-DD"))
    if "concepts" in e:
        cs = e["concepts"]
        if not (_is_strlist(cs) and cs):
            probs.append(("concepts", "a non-empty list of concept ids"))
        else:
            probs += [("concepts", "%r is not a concept id" % x) for x in cs if x not in concept_ids]
    if "where" in e and not _is_strlist(e["where"]):
        probs.append(("where", "a list of strings"))
    return probs


def fix_problems(e):
    """[(field, why)] of a reading fix."""
    if not isinstance(e, dict):
        return [("-", "a fix is an object")]
    probs = [("-", w) for w in _keys(e, ("what", "where", "status"), ("to", "note"))]
    return probs + [(k, "a string") for k in ("what", "where", "status", "to", "note") if k in e and not _is_str(e[k])]


def schema_problems(data):
    if not isinstance(data, dict):
        return ["the top level is not an object"]
    out = _keys(data, ("schema", "source", "rules", "concepts", "source_inconsistencies", "reading_fixes"))
    if "schema" in data and data["schema"] != SCHEMA:
        out.append("schema is not %r" % SCHEMA)
    s = data.get("source")
    if "source" in data:
        if not isinstance(s, dict):
            out.append("source is not an object")
        else:
            out += ["source: " + w for w in _keys(s, ("repo", "commit"))]
            if "repo" in s and not _is_str(s["repo"]):
                out.append("source.repo is not a string")
            if "commit" in s and not (_is_str(s["commit"]) and COMMIT_RE.fullmatch(s["commit"])):
                out.append("source.commit is not 40 lower-case hex digits")
    if "rules" in data and not _is_strlist(data["rules"]):
        out.append("rules is not a list of strings")
    for k in ("concepts", "source_inconsistencies", "reading_fixes"):
        if k in data and not isinstance(data[k], list):
            out.append("%s is not a list" % k)
    return out


def _rid(row, fallback):
    """A row's id as the first word of a refusal line: the id when it is a string of visible characters with no blank, else the position."""
    v = row.get("id") if isinstance(row, dict) else None
    return v if isinstance(v, str) and v != "" and v.isprintable() and not any(ch.isspace() for ch in v) else fallback


class Roots:
    """Resolves a locator to the lines of its file."""

    def __init__(self, repo, src):
        self.repo, self.src, self.cache, self.n = repo, src, {}, 0

    def lines(self, loc):
        """(line text, None) or (None, the failed part: 'format', 'no file', 'is a symlink: not read' or 'no line (...)')."""
        self.n += 1
        m = WHERE_RE.fullmatch(loc)
        if not m:
            return None, "format"
        path, line = m.group("path"), int(m.group("line"))
        parts = path.split("/")
        if path.startswith("/") or ".." in parts:
            return None, "format"
        root = self.repo if len(parts) > 1 and parts[0] == "readings" else self.src
        key = (root, path)
        if key not in self.cache:
            self.cache[key] = read_lines(root, parts)
        ls, why = self.cache[key]
        if why:
            return None, why
        if line > len(ls):
            return None, "no line (the file has %d)" % len(ls)
        return ls[line - 1], None


def read_lines(root, parts):
    """([lines], None) of the regular file root/parts, or (None, why). Every component under the root is looked at with lstat first: a symlink
    (a file or a folder, dangling or not) is refused and never followed, and only a regular file is opened."""
    cur = root
    for k, part in enumerate(parts):
        cur = os.path.join(cur, part)
        try:
            mode = os.lstat(cur).st_mode
        except OSError:
            return None, "no file"
        if stat.S_ISLNK(mode):
            return None, "is a symlink: not read"
        if not (stat.S_ISREG(mode) if k == len(parts) - 1 else stat.S_ISDIR(mode)):
            return None, "no file"
    try:
        with open(cur, encoding="utf-8", newline="") as f:
            text = f.read()
    except (OSError, UnicodeDecodeError):
        return None, "no file"
    ls = [] if text == "" else text.split("\n")
    if text.endswith("\n"):
        ls.pop()
    return ls, None


def check(data, repo, src, stars, head=None):
    """(lines, n concepts, n locators). stars is (names, numbers) or None; head is the work tree's HEAD or None (no pin check)."""
    bad = schema_problems(data)
    if bad:
        n = len(data["concepts"]) if isinstance(data, dict) and isinstance(data.get("concepts"), list) else 0
        return ["NOTATION-SCHEMA notation.json -: " + w for w in bad], n, 0
    out = []
    roots = Roots(repo, src)
    star_no = {}
    if stars is not None:
        for name, no in zip(*stars):
            star_no.setdefault(name, None if no is None else str(no))

    def refuse(code, rid, field, why):
        out.append("NOTATION-%s %s %s: %s" % (code, rid, field, why))

    def locate(rid, field, loc):
        """The cited line, or None after a NOTATION-WHERE refusal."""
        line, why = roots.lines(loc)
        if why:
            refuse("WHERE", rid, field, "%r: %s" % (loc, why))
        return line

    if head is not None and head != data["source"]["commit"]:
        refuse("PIN", "source", "commit", "the source work tree is at %s, the table pins %s" % (head, data["source"]["commit"]))
    concepts = data["concepts"]
    seen_id, seen_sym = {}, {}
    for i, c in enumerate(concepts):
        rid = _rid(c, "concepts[%d]" % i)
        shape = concept_problems(c)
        for field, why in shape:
            refuse("ROW", rid, field, why)
        if isinstance(c, dict):
            for key, seen in (("id", seen_id), ("symbol", seen_sym)):
                v = c.get(key)
                if isinstance(v, str) and v != "":
                    if v in seen:
                        refuse("UNIQUE", rid, key, "%r is also the %s of concepts[%d]" % (v, key, seen[v]))
                    else:
                        seen[v] = i
        if shape:
            continue
        if not ID_RE.fullmatch(c["id"]):
            refuse("ID", rid, "id", "not a dotted Lean name or <name>#<binder>")
        d = c["defined_at"]
        line = locate(rid, "defined_at.where", d["where"])
        if line is not None:
            if "text" in d:
                found = d["text"] in line
                shown = "the text %r" % d["text"]
            else:
                last = c["id"].rsplit("#", 1)[-1] if "#" in c["id"] else c["id"].rsplit(".", 1)[-1]
                found = has_token(line, last)
                shown = "the name %r as a token" % last
            if not found:
                refuse("DEF", rid, "defined_at.where", "%s does not hold %s" % (d["where"], shown))
        if stars is not None:
            if d["lean"] in star_no:
                if d["site"] != star_no[d["lean"]]:
                    refuse("SITE", rid, "defined_at.site", "%r has site %r in the stars, the row says %r" % (d["lean"], star_no[d["lean"]], d["site"]))
            elif d["site"] is not None:
                refuse("SITE", rid, "defined_at.site", "%r is not a star, the row says site %r (null expected)" % (d["lean"], d["site"]))
        for key in ("synonyms", "collisions"):
            for j, e in enumerate(c[key]):
                field = "%s[%d]" % (key, j)
                line = locate(rid, field + ".where", e["where"])
                if line is None:
                    continue
                on_line = has_token(line, e["text"])
                if "status" in e:
                    if on_line:
                        refuse("REGRESSED", rid, field + ".text", "recorded as %r but %r is still on %s as a token" % (e["status"], e["text"], e["where"]))
                elif not on_line:
                    refuse("TEXT", rid, field + ".text", "%r is not on %s as a token" % (e["text"], e["where"]))
    ids, seen_inc = set(seen_id), set()
    for i, e in enumerate(data["source_inconsistencies"]):
        rid = _rid(e, "source_inconsistencies[%d]" % i)
        for field, why in inc_problems(e, ids, seen_inc):
            refuse("INC", rid, field, why)
        if isinstance(e, dict) and _is_strlist(e.get("where")):
            for j, loc in enumerate(e["where"]):
                locate(rid, "where[%d]" % j, loc)
    for i, e in enumerate(data["reading_fixes"]):
        for field, why in fix_problems(e):
            refuse("FIX", "reading_fixes[%d]" % i, field, why)
    return out, len(concepts), roots.n


def reading_names(repo, notes):
    """The names of the regular `.md` files of readings/en/layered under repo, sorted. A symlink (a reading, or a folder on the way) is not
    followed: it is skipped and one line is added to notes."""
    cur, rel = repo, ""
    for part in ("readings", "en", "layered"):
        cur, rel = os.path.join(cur, part), (rel + "/" + part) if rel else part
        try:
            mode = os.lstat(cur).st_mode
        except OSError:
            return []
        if stat.S_ISLNK(mode):
            notes.append("%s is a symlink: not read" % rel)
            return []
        if not stat.S_ISDIR(mode):
            return []
    out = []
    try:
        names = sorted(os.listdir(cur))
    except OSError:
        return []
    for n in names:
        if not n.endswith(".md"):
            continue
        try:
            mode = os.lstat(os.path.join(cur, n)).st_mode
        except OSError:
            continue
        if stat.S_ISLNK(mode):
            notes.append("%s is a symlink: not read" % n)
        elif stat.S_ISREG(mode):
            out.append(n)
    return out


def code_spans(text):
    """The contents of the backtick code spans of a Markdown text: a run of N backticks opens a span that the next run of exactly N
    closes, within one paragraph; an unclosed run is plain text."""
    out = []
    for para in re.split(r"\n[ \t]*\n", text):
        i = 0
        while i < len(para):
            if para[i] != "`":
                i += 1
                continue
            j = i
            while j < len(para) and para[j] == "`":
                j += 1
            n = j - i
            k, close = j, -1
            while k < len(para):
                if para[k] != "`":
                    k += 1
                    continue
                m = k
                while m < len(para) and para[m] == "`":
                    m += 1
                if m - k == n:
                    close = k
                    break
                k = m
            if close == -1:
                i = j
            else:
                out.append(para[j:close])
                i = close + n
    return out


def used_in(data, repo, notes=None):
    """{concept id: [reading file names]}; a skipped symlink is added to notes."""
    spans = {}
    for name in reading_names(repo, [] if notes is None else notes):
        ls, why = read_lines(repo, ["readings", "en", "layered", name])
        spans[name] = code_spans("\n".join(ls)) if not why else []
    return {c["id"]: sorted(n for n, ss in spans.items() if any(has_token(sp, c["symbol"]) for sp in ss)) for c in data["concepts"]}


# ---------------------------------------------------------------- command line


def parse_args(a):
    """(path, opts) or Exit2. Options with a value take it as the next argument."""
    pos, opts = [], {}
    i = 1
    while i < len(a):
        x = a[i]
        if x in ("--repo", "--src", "--stars"):
            if x in opts or i + 1 >= len(a):
                raise Exit2(USAGE)
            opts[x] = a[i + 1]
            i += 2
            continue
        if x in ("--no-pin-check", "--used-in"):
            if x in opts:
                raise Exit2(USAGE)
            opts[x] = True
        elif x.startswith("--"):
            raise Exit2("unknown option %s\n%s" % (x, USAGE))
        else:
            pos.append(x)
        i += 1
    if len(pos) != 1:
        raise Exit2(USAGE)
    need = ("--repo",) if "--used-in" in opts else ("--repo", "--src", "--stars")
    if any(k not in opts for k in need):
        raise Exit2(USAGE)
    return pos[0], opts


def load_stars(path):
    s = load_json(path, "stars")
    if not (isinstance(s, dict) and isinstance(s.get("names"), list) and isinstance(s.get("numbers"), list)
            and len(s["names"]) == len(s["numbers"]) and all(isinstance(n, str) for n in s["names"])
            and all(n is None or (isinstance(n, (str, int)) and not isinstance(n, bool)) for n in s["numbers"])):
        raise Exit2("cannot read input: stars %s: not an object with parallel lists names and numbers" % path)
    return s["names"], s["numbers"]


def run(a):
    path, opts = parse_args(a)
    data = load_json(path, "notation")
    if "--used-in" in opts:
        if not (isinstance(data, dict) and isinstance(data.get("concepts"), list)
                and all(isinstance(c, dict) and isinstance(c.get("id"), str) and isinstance(c.get("symbol"), str) for c in data["concepts"])):
            raise Exit2("cannot read input: notation %s: no concepts with an id and a symbol to look for" % path)
        notes = []
        result = used_in(data, opts["--repo"], notes)
        for n in notes:
            print(n, file=sys.stderr)
        return 0, json.dumps(result, ensure_ascii=False, indent=1, sort_keys=True) + "\n"
    stars = load_stars(opts["--stars"])
    head = None
    if "--no-pin-check" not in opts:
        head, why = git_head(opts["--src"])
        if head is None:
            raise Exit2("cannot check the pin: %s; give --no-pin-check to skip it" % why)
    lines, n, m = check(data, opts["--repo"], opts["--src"], stars, head)
    out = list(lines)
    nothing = n == 0 and not schema_problems(data)
    if nothing:
        out.append("CHECKED NOTHING")
    out.append("notation: %d concepts, %d locators checked, %d refusals" % (n, m, len(lines)))
    return (1 if lines or nothing else 0), "\n".join(out) + "\n"


def main(a, selftest_first=True):
    if a[1:] == ["--selftest"]:
        return selftest()
    try:
        parse_args(a)
    except Exit2 as e:
        print(e, file=sys.stderr)
        return 2
    failed = selftest_quiet() if selftest_first else []
    if failed:
        print("REFUSED: selftest failed (cases %s); no result reported" % ", ".join(failed), file=sys.stderr)
        return 4
    try:
        rc, text = run(a)
    except Exit2 as e:
        print(e, file=sys.stderr)
        return 2
    sys.stdout.write(text)
    if rc == 1:
        print("REFUSED: nothing written", file=sys.stderr)
    return rc


# ---------------------------------------------------------------- self-test


LEAN_B = "namespace A\ndef foo (t : Nat) : Nat := t + 1\nstructure S where\n  t_D : Nat\ntheorem bar (e : Nat) : e′ = e := rfl\ndef baz := 0\n"
LEAN_C = "x\ny"
READING_1 = "# r1\n\nUses `t` and `f(t, s)` here; `t_D` too.\n"


def _base():
    return {
        "schema": SCHEMA,
        "source": {"repo": "toy", "commit": "0" * 40},
        "rules": ["r"],
        "concepts": [
            {"id": "A.foo", "symbol": "f", "meaning": "m1",
             "defined_at": {"lean": "A.foo", "site": "1.1", "where": "A/B.lean:2"},
             "synonyms": [{"text": "t", "where": "A/B.lean:2"}],
             "collisions": [{"text": "e", "meaning": "m", "where": "A/B.lean:5"}]},
            {"id": "A.S.t_D", "symbol": "t_D", "meaning": "m2",
             "defined_at": {"lean": "A.S.t_D", "site": "1.2", "where": "A/B.lean:4"},
             "synonyms": [], "collisions": []},
        ],
        "source_inconsistencies": [
            {"id": "inc-001", "kind": "collision", "concepts": ["A.foo"], "where": ["A/B.lean:2", "readings/en/layered/r1.md:1"],
             "what": "w", "status": "reported", "found_by": "me", "date": "2026-11-30"}],
        "reading_fixes": [{"what": "w", "where": "readings/en/layered/*.md, and a regex t_.*", "status": "open"}],
    }


def _copy(x):
    return json.loads(json.dumps(x))


def _put(d, rel, text):
    p = os.path.join(d, *rel.split("/"))
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8", newline="") as f:
        f.write(text)
    return p


def _plant(d, table, stars=None, lean=None, readings=None, repo_files=None):
    """repo/ and src/ under d; returns the argv after the program name for a check run (with --no-pin-check)."""
    _put(d, "src/A/B.lean", LEAN_B)
    _put(d, "src/C.lean", LEAN_C)
    for rel, text in (lean or {}).items():
        _put(d, "src/" + rel, text)
    for rel, text in (repo_files or {}).items():
        _put(d, "repo/" + rel, text)
    for rel, text in ({"r1.md": READING_1} if readings is None else readings).items():
        _put(d, "repo/readings/en/layered/" + rel, text)
    _put(d, "stars.json", stars if isinstance(stars, str) else json.dumps(stars or {"names": ["A.foo", "A.S.t_D", "Other"], "numbers": ["1.1", "1.2", None]}))
    _put(d, "notation.json", json.dumps(table, ensure_ascii=False) if not isinstance(table, str) else table)
    return [os.path.join(d, "notation.json"), "--repo", os.path.join(d, "repo"), "--src", os.path.join(d, "src"),
            "--stars", os.path.join(d, "stars.json"), "--no-pin-check"]


def _cli(args, selftest_first=False):
    out, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        rc = main(["check_notation.py"] + list(args), selftest_first=selftest_first)
    return rc, out.getvalue(), err.getvalue()


def _try(table, **kw):
    """(rc, stdout lines, stderr) of a check run on a planted tree."""
    with tempfile.TemporaryDirectory() as d:
        extra, post = kw.pop("extra", []), kw.pop("post", None)
        args = _plant(d, table, **kw)
        if post:
            post(d)
        rc, out, err = _cli(args + extra)
    return rc, out.split("\n")[:-1], err


def _refs(table, **kw):
    """[(code, id, field)] of the refusal lines of a check run."""
    rc, lines, err = _try(table, **kw)
    out = []
    for ln in lines:
        if ln.startswith("NOTATION-"):
            head, _, _ = ln.partition(": ")
            p = head.split(" ")
            out.append((p[0][len("NOTATION-"):], p[1], p[2] if len(p) > 2 else ""))
    return out


def _codes(table, **kw):
    return [r[0] for r in _refs(table, **kw)]


def _eq(actual, expected):
    return actual == expected, "expected %r, got %r" % (expected, actual)


def _mut(fn):
    t = _base()
    fn(t)
    return t


def _selftest_cases():
    cases = []

    def case(cid, desc):
        def deco(fn):
            cases.append((cid, desc, fn))
            return fn
        return deco

    def all_codes(tables, **kw):
        return [_codes(t, **kw) for t in tables]

    @case("NOT-CLI-1", "[NOT-CLI] a clean run: exit 0, no refusal line, the last line is exactly the summary (2 concepts, 6 locators: 1+1+1, 1, and the 2 of inc-001)")
    def _():
        rc, lines, err = _try(_base())
        return _eq((rc, lines, err), (0, ["notation: 2 concepts, 6 locators checked, 0 refusals"], ""))

    @case("NOT-CLI-2", "[NOT-CLI] a refusal: exit 1, the line `NOTATION-<CODE> <id> <field>: <why>`, the summary last, `REFUSED: nothing written` on stderr")
    def _():
        t = _mut(lambda t: t["concepts"][0]["synonyms"][0].update(text="zzz"))
        rc, lines, err = _try(t)
        return _eq((rc, lines[0].startswith("NOTATION-TEXT A.foo synonyms[0].text: "), lines[-1], err),
                   (1, True, "notation: 2 concepts, 6 locators checked, 1 refusals", "REFUSED: nothing written\n"))

    @case("NOT-CLI-3", "[NOT-CLI] usage errors, exit 2, nothing on stdout: no arguments, a missing option, an unknown option, a repeated option, an option with no value, two paths, `--selftest` with more")
    def _():
        with tempfile.TemporaryDirectory() as d:
            ok = _plant(d, _base())
            good = ok[:-1]
            n, r, s, st = ok[0], ok[1:3], ok[3:5], ok[5:7]
            bad = [[], [n], [n] + r + s, [n] + r + st, good + ["--bogus"], good + ["--repo", d], good + ["--repo"], good + [n], [n, "--selftest"],
                   good + ["--repo=" + d], ["--selftest", n]]
            res = [_cli(b) for b in bad]
        return _eq([(r[0], r[1], r[2] != "") for r in res], [(2, "", True)] * len(bad))

    @case("NOT-CLI-4", "[NOT-CLI] an input that cannot be read, exit 2, nothing on stdout: a missing table, invalid JSON, a table that is not UTF-8, a repeated key, a missing stars file, a stars file of the wrong shape")
    def _():
        res = []
        for table, kw in [("{not json", {}), (b"\xff\xfe".decode("latin-1"), {}), ('{"a": 1, "a": 2}', {}), (_base(), {"stars": {"names": ["a"], "numbers": []}}),
                          (_base(), {"stars": ["a"]}), (_base(), {"stars": {"names": ["a"], "numbers": [True]}})]:
            res.append(_try(table, **kw)[0:3:2])
        with tempfile.TemporaryDirectory() as d:
            a = _plant(d, _base())
            a[0] = os.path.join(d, "nope.json")
            r1 = _cli(a)
            a[0] = os.path.join(d, "notation.json")
            a[6] = os.path.join(d, "nope-stars.json")
            r2 = _cli(a)
            with open(os.path.join(d, "bad.json"), "wb") as f:
                f.write(b"\xff\xfe\x00")
            a[6] = os.path.join(d, "stars.json")
            a[0] = os.path.join(d, "bad.json")
            r3 = _cli(a)
        return _eq([(x[0], x[1], x[2] != "") for x in (r1, r2, r3)] + [(r[0], r[1] != "") for r in res],
                   [(2, "", True)] * 3 + [(2, True)] * len(res))

    @case("NOT-SF1", "[NOT-SF] a normal run runs the self-test first: a failing one exits 4, nothing on stdout, and the REFUSED line on stderr NAMES the failing case ids; a passing one lets the run go on; with selftest_first False it is not asked")
    def _():
        g, real, calls, res = globals(), globals()["selftest_quiet"], [], []
        with tempfile.TemporaryDirectory() as d:
            args = _plant(d, _base())
            for stub_ids, first in [(["NOT-ID", "NOT-FIX"], True), ([], True), (["NOT-ID"], False)]:
                def stub(ids=stub_ids):
                    calls.append(ids)
                    return ids
                g["selftest_quiet"] = stub
                try:
                    res.append(_cli(args, selftest_first=first))
                finally:
                    g["selftest_quiet"] = real
        ok = "notation: 2 concepts, 6 locators checked, 0 refusals\n"
        return _eq((res, calls), ([(4, "", "REFUSED: selftest failed (cases NOT-ID, NOT-FIX); no result reported\n"), (0, ok, ""), (0, ok, "")], [["NOT-ID", "NOT-FIX"], []]))

    @case("NOT-SF2", "[NOT-SF] the NORMAL run asks for the self-test: `main` has `selftest_first` defaulting to True and the `__main__` entry calls `main(...)` without overriding it")
    def _():
        default = inspect.signature(main).parameters["selftest_first"].default
        with open(__file__, encoding="utf-8") as f:
            src = f.read()
        entries = list(re.finditer(r"if\s+__name__\s*==\s*[\"']__main__[\"']\s*:", src))
        tail = src[entries[-1].end():] if entries else ""
        return _eq((default is True, "main(" in tail, "selftest_first" in tail), (True, True, False))

    @case("NOT-NOTHING", "[NOT-NOTHING] zero concepts: `CHECKED NOTHING` then the summary with 0, exit 1; a refused schema does not say it")
    def _():
        t = _mut(lambda t: t.update(concepts=[], source_inconsistencies=[]))
        rc, lines, err = _try(t)
        rc2, lines2, _e = _try(_mut(lambda t: t.update(schema="x")))
        return _eq((rc, lines, rc2, "CHECKED NOTHING" in lines2),
                   (1, ["CHECKED NOTHING", "notation: 0 concepts, 0 locators checked, 0 refusals"], 1, False))

    @case("NOT-SCHEMA", "[NOT-SCHEMA] a list of rows, another schema string, a missing key, an unknown key, a bad source or commit, rules not strings: each exactly one NOTATION-SCHEMA and nothing else checked (a bad concept beside it is not reported)")
    def _():
        def bad_row(t):
            t["concepts"][0]["bogus"] = 1
        variants = [
            [{"symbol": "x"}],
            _mut(lambda t: t.update(schema="riemann-notation/2")),
            _mut(lambda t: t.pop("reading_fixes")),
            _mut(lambda t: t.update(extra=1)),
            _mut(lambda t: t["source"].update(commit="0" * 39)),
            _mut(lambda t: t["source"].update(commit="A" * 40)),
            _mut(lambda t: t["source"].pop("repo")),
            _mut(lambda t: t["source"].update(extra=1)),
            _mut(lambda t: t.update(source="x")),
            _mut(lambda t: t.update(rules=[1])),
            _mut(lambda t: t.update(concepts={})),
        ]
        both = _mut(lambda t: (t.update(schema="x"), bad_row(t)))
        return _eq([_codes(v) for v in variants + [both]], [["SCHEMA"]] * 12)

    @case("NOT-ROW-1", "[NOT-ROW] an unknown key at each of the four levels, and a missing key at each, is NOTATION-ROW (one line each)")
    def _():
        def conc(k, v=1):
            return lambda t: t["concepts"][0].update({k: v})
        variants = [
            conc("bogus"),
            lambda t: t["concepts"][0]["defined_at"].update(bogus=1),
            lambda t: t["concepts"][0]["synonyms"][0].update(bogus=1),
            lambda t: t["concepts"][0]["collisions"][0].update(bogus=1),
            lambda t: t["concepts"][0].pop("meaning"),
            lambda t: t["concepts"][0]["defined_at"].pop("site"),
            lambda t: t["concepts"][0]["synonyms"][0].pop("where"),
            lambda t: t["concepts"][0]["collisions"][0].pop("meaning"),
            lambda t: t["concepts"][0].pop("collisions"),
            lambda t: t["concepts"][0].pop("defined_at"),
        ]
        return _eq([_codes(_mut(v)) for v in variants], [["ROW"]] * len(variants))

    @case("NOT-ROW-2", "[NOT-ROW] wrong types: a site that is a number, a non-list synonyms, an empty meaning, an empty text, a bool symbol, a non-string note or symbol_status, a collision status that is not a string: each NOTATION-ROW; optional keys of the right type are accepted")
    def _():
        variants = [
            lambda t: t["concepts"][0]["defined_at"].update(site=1.1),
            lambda t: t["concepts"][0].update(synonyms={}),
            lambda t: t["concepts"][0].update(meaning=""),
            lambda t: t["concepts"][0]["synonyms"][0].update(text=""),
            lambda t: t["concepts"][0].update(symbol=True),
            lambda t: t["concepts"][0]["defined_at"].update(note=3),
            lambda t: t["concepts"][0].update(symbol_status=3),
            lambda t: t["concepts"][0]["collisions"][0].update(status=3),
            lambda t: t["concepts"][0]["defined_at"].update(text=""),
            lambda t: t["concepts"][0].update(defined_at=[]),
            lambda t: t["concepts"].append(5),
        ]
        good = _mut(lambda t: (t["concepts"][0].update(symbol_status="draft"), t["concepts"][0]["defined_at"].update(note="n", text="foo"),
                               t["concepts"][0]["synonyms"][0].update(note="n"), t["concepts"][0]["collisions"][0].update(note="n"),
                               t["concepts"][1]["defined_at"].update(site=None)))
        # concept 1 with a null site where the star has a number is a SITE refusal; it is not a ROW one
        return _eq([_codes(_mut(v)) for v in variants] + [[c for c in _codes(good) if c == "ROW"]], [["ROW"]] * len(variants) + [[]])

    @case("NOT-UNIQUE", "[NOT-UNIQUE] a repeated id, a repeated symbol: one NOTATION-UNIQUE each; two different ids and symbols: none")
    def _():
        def dup_id(t):
            t["concepts"][1]["id"] = "A.foo"
        def dup_sym(t):
            t["concepts"][1]["symbol"] = "f"
        return _eq(([c for c in _codes(_mut(dup_id)) if c == "UNIQUE"], [c for c in _codes(_mut(dup_sym)) if c == "UNIQUE"],
                    [c for c in _codes(_base()) if c == "UNIQUE"]), (["UNIQUE"], ["UNIQUE"], []))

    @case("NOT-ID", "[NOT-ID] dotted names and `<name>#<binder>` (with ℓ, ′, β, a digit inside) are accepted; a space, an empty part, a part that starts with a digit, a bare `#`, two `#`, a dotted binder, an empty id are NOTATION-ID")
    def _():
        def codes_for(i):
            t = _mut(lambda t: t["concepts"][1].update(id=i))
            return [c for c in _codes(t) if c == "ID"]
        good = ["New.Data.t", "A.S.t_D", "x", "A.B#β", "A.B#e′", "A.f₂.g", "A.x'", "A.B#t_ℓ", "_a.b2"]
        bad = ["a b", "A..B", "A.B.", ".A", "1A.b", "A.1b", "#x", "A.B#", "A#b#c", "A.B#c.d", "A.B #c", "A.B\n"]
        return _eq(([codes_for(i) for i in good], [codes_for(i) for i in bad]), ([[]] * len(good), [["ID"]] * len(bad)))

    @case("NOT-WHERE-1", "[NOT-WHERE] the format: no colon, line 0, a leading zero, a space, a trailing newline, `..`, a leading slash, an empty path, a negative or a non-digit line: each one NOTATION-WHERE saying `format`")
    def _():
        bad = ["A/B.lean", "A/B.lean:0", "A/B.lean:02", "A/B .lean:2", "A/B.lean:2\n", "../B.lean:2", "A/../A/B.lean:2", "/A/B.lean:2", ":2", "A/B.lean:-1",
               "A/B.lean:x", "A/B.lean:2:3", "A/B.lean:٢"]
        out = []
        for loc in bad:
            t = _mut(lambda t: t["concepts"][1]["synonyms"].append({"text": "t", "where": loc}))
            r = _try(t)[1]
            out.append([x.split(": ", 1)[1].endswith(": format") for x in r if x.startswith("NOTATION-WHERE")])
        return _eq(out, [[True]] * len(bad))

    @case("NOT-WHERE-2", "[NOT-WHERE] no file / no line: a path that does not exist, a line past the end; the last line passes, one more fails; a final LF adds no line (A/B.lean has 6 lines, C.lean 2 without a final LF); an empty file has no line 1")
    def _():
        def msg(loc, **kw):
            t = _mut(lambda t: t["concepts"][1]["synonyms"].append({"text": "x", "where": loc}))
            return [x for x in _try(t, **kw)[1] if x.startswith("NOTATION-WHERE")]
        r1 = msg("A/Nope.lean:1")
        r2 = msg("A/B.lean:7")
        r3 = msg("A/B.lean:6")
        r4 = msg("C.lean:3")
        r5 = msg("C.lean:2")
        r6 = msg("E.lean:1", lean={"E.lean": ""})
        r7 = msg("F.lean:1", lean={"F.lean": "\n"})
        return _eq(([("no file" in x and "A/Nope.lean:1" in x) for x in r1], [("no line" in x and "A/B.lean:7" in x) for x in r2], r3, [("no line" in x) for x in r4],
                    r5, [("no line" in x) for x in r6], r7),
                   ([True], [True], [], [True], [], [True], []))

    @case("NOT-WHERE-3", "[NOT-WHERE] the prefix picks the root: `readings/...` is read under --repo and every other path under --src; the same relative path that exists only under the other root is `no file`")
    def _():
        def msgs(loc, **kw):
            t = _mut(lambda t: t["concepts"][1]["synonyms"].append({"text": "t", "where": loc}))
            return [x for x in _try(t, **kw)[1] if x.startswith("NOTATION-WHERE A.S.t_D synonyms[0]")]
        in_repo = msgs("readings/en/layered/r1.md:3")
        only_under_src = msgs("readings/en/layered/s.md:1", lean={"readings/en/layered/s.md": "x\n"})
        src_path_with_no_readings = msgs("A/B.lean:2", readings={})
        only_under_repo = msgs("Q/in_repo.lean:1", repo_files={"Q/in_repo.lean": "t\n"})
        return _eq((in_repo, [("no file" in x) for x in only_under_src], src_path_with_no_readings, [("no file" in x) for x in only_under_repo]),
                   ([], [True], [], [True]))

    @case("NOT-WHERE-4", "[NOT-WHERE] every locator is checked: defined_at.where, a synonym's, a collision's and each item of an inconsistency's list (item 2 of 3 here), each its own NOTATION-WHERE")
    def _():
        t = _mut(lambda t: (t["concepts"][0]["defined_at"].update(where="A/B.lean:99"), t["concepts"][0]["synonyms"][0].update(where="A/B.lean:99"),
                            t["concepts"][0]["collisions"][0].update(where="A/B.lean:99"),
                            t["source_inconsistencies"][0].update(where=["A/B.lean:2", "A/B.lean:99", "A/B.lean:3"])))
        return _eq(sorted(r for r in _refs(t) if r[0] == "WHERE"),
                   sorted([("WHERE", "A.foo", "defined_at.where"), ("WHERE", "A.foo", "synonyms[0].where"), ("WHERE", "A.foo", "collisions[0].where"),
                           ("WHERE", "inc-001", "where[1]")]))

    @case("NOT-TEXT", "[NOT-TEXT] a synonym or collision without status: the text is a TOKEN of the cited line (`t` is NOT on the `t_D` line); a text not on the line is NOTATION-TEXT; exact code points: é composed is not on a line with e + U+0301")
    def _():
        t_sub = _mut(lambda t: t["concepts"][1]["synonyms"].append({"text": "t", "where": "A/B.lean:4"}))
        t_miss = _mut(lambda t: t["concepts"][0]["synonyms"][0].update(text="u"))
        t_coll = _mut(lambda t: t["concepts"][0]["collisions"][0].update(text="u"))
        t_norm = _mut(lambda t: t["concepts"][0]["synonyms"][0].update(text="é"))
        return _eq(([c for c in _codes(t_sub) if c == "TEXT"], _refs(t_miss), _refs(t_coll), _refs(t_norm, lean={"A/B.lean": LEAN_B.replace("def foo", "é def foo")})),
                   (["TEXT"], [("TEXT", "A.foo", "synonyms[0].text")], [("TEXT", "A.foo", "collisions[0].text")], [("TEXT", "A.foo", "synonyms[0].text")]))

    @case("NOT-TEXT-EDGE", "[NOT-TEXT] the token edge: `t` is NOT on a line holding only `t_D` or `t′`, nor `t₀`, `xt`, `x.t`; `e` is NOT on `e′`; `t'` (ASCII apostrophe) IS on `t' ≤ D.t`; `t` IS on `(t, s)`, at the start and at the end of a line; the same text on the same line without the longer token passes")
    def _():
        def on(text, line):
            t = _mut(lambda t: t["concepts"][0]["synonyms"].__setitem__(0, {"text": text, "where": "D.lean:1"}))
            return [c for c in _codes(t, lean={"D.lean": line + "\n"}) if c == "TEXT"]
        no = [("t", "t_D"), ("t", "t′"), ("t", "t₀"), ("t", "xt"), ("t", "x.t"), ("t", "t.x"), ("t", "t'"), ("e", "e′"), ("e", "e′_ℓ"), ("t'", "t'_ℓ"), ("t'", "t''")]
        yes = [("t'", "t' ≤ D.t"), ("t", "(t, s)"), ("t", "t"), ("t", "a t"), ("t", "t + 1"), ("e", "e = e′"), ("t", "t_D and t"), ("e′", "e′ = 1")]
        return _eq(([on(a, b) for a, b in no], [on(a, b) for a, b in yes]), ([["TEXT"]] * len(no), [[]] * len(yes)))

    @case("NOT-REGRESSED-EDGE", "[NOT-REGRESSED] a fixed collision whose text is only part of a longer token on the cited line is not a regression (`t` on `t_D`, `e` on `e′`, `t` on `t₀`); the same text as a token there is one")
    def _():
        def fixed(text, line):
            t = _mut(lambda t: t["concepts"][0]["collisions"][0].update(text=text, where="D.lean:1", status="fixed on main by PR 1"))
            return [c for c in _codes(t, lean={"D.lean": line + "\n"}) if c in ("REGRESSED", "TEXT")]
        return _eq(([fixed("t", "t_D"), fixed("e", "e′"), fixed("t", "t₀"), fixed("t", "x.t")], [fixed("t", "(t, s)"), fixed("e", "e′ = e")]),
                   ([[]] * 4, [["REGRESSED"]] * 2))

    @case("NOT-REGRESSED", "[NOT-REGRESSED] a collision with a `fixed...` status: its text must NOT be on the cited line; absent is clean (no TEXT either), present is NOTATION-REGRESSED; a status that starts otherwise is NOTATION-ROW; a status does not make a synonym's text optional (a synonym has no status key)")
    def _():
        def fixed(text, status="fixed on main by PR 1"):
            return _mut(lambda t: t["concepts"][0]["collisions"][0].update(text=text, status=status))
        absent, present = fixed("zzz"), fixed("e")
        other = fixed("zzz", "reported")
        syn = _mut(lambda t: t["concepts"][0]["synonyms"][0].update(status="fixed"))
        return _eq((_refs(absent), _refs(present), _codes(other), _codes(syn)),
                   ([], [("REGRESSED", "A.foo", "collisions[0].text")], ["ROW"], ["ROW"]))

    @case("NOT-DEF-1", "[NOT-DEF] with no defined_at.text, the id's last part is a TOKEN on the line: `foo` in `def foo (t ...` passes; `foo'`, `foo′`, `foo_x`, `foo₂`, `xfoo`, `x.foo`, `foo.x` and `fooé` do not; a part after `#` is used (`A.B#t` looks for t)")
    def _():
        def defs(line, id_="A.foo"):
            t = _mut(lambda t: (t["concepts"][0].update(id=id_), t["concepts"][0]["defined_at"].update(where="D.lean:1"), t["concepts"][0]["synonyms"].clear(),
                                t["concepts"][0]["collisions"].clear(), t["source_inconsistencies"].clear()))
            return [c for c in _codes(t, lean={"D.lean": line + "\n"}) if c == "DEF"]
        ok = ["def foo (t", "foo", "  foo : Nat", "(foo)", "a foo b", "foo:=1", "foo,"]
        no = ["def foo' (t", "foo′", "foo_x", "foo₂", "xfoo", "x.foo", "foo.x", "fooé", "_foo", "nothing here", "FOO", "foo1"]
        return _eq(([defs(x) for x in ok], [defs(x) for x in no], defs("theorem t : Nat", "A.B#t"), defs("theorem tt : Nat", "A.B#t"), defs("(β : Nat)", "A.B#β")),
                   ([[]] * len(ok), [["DEF"]] * len(no), [], ["DEF"], []))

    @case("NOT-DEF-2", "[NOT-DEF] `defined_at.text` replaces the token rule: a substring is enough (even inside a longer word, and when the name itself is absent); text absent from the line is NOTATION-DEF though the name is a token there")
    def _():
        def defs(text, line="def foo (t : Nat) := (Icc 1 r).lcm fun i ↦ p"):
            t = _mut(lambda t: (t["concepts"][0]["defined_at"].update(where="D.lean:1", text=text), t["concepts"][0]["synonyms"].clear(),
                                t["concepts"][0]["collisions"].clear(), t["source_inconsistencies"].clear()))
            return [c for c in _codes(t, lean={"D.lean": line + "\n"}) if c == "DEF"]
        return _eq((defs("(Icc 1 r).lcm fun i ↦ p"), defs("fo"), defs("(Icc 1 r).lcm fun i ↦ q"), defs("foo (t : Nat) := (Icc"), defs("Foo")),
                   ([], [], ["DEF"], [], ["DEF"]))

    @case("NOT-SITE", "[NOT-SITE] a name in `names`: the site equals the parallel number as a string (an int number 5 is \"5\"); a null site, or a different one, is NOTATION-SITE; a name not in `names` must have a null site; a star whose number is null has no site")
    def _():
        def sites(stars=None, lean="A.foo", site="1.1"):
            t = _mut(lambda t: (t["concepts"][0]["defined_at"].update(lean=lean, site=site)))
            return [c for c in _codes(t, stars=stars) if c == "SITE"]
        st = {"names": ["A.foo", "A.S.t_D", "Other"], "numbers": ["1.1", "1.2", None]}
        return _eq((sites(), sites(site="9.9"), sites(site=None), sites(lean="Nowhere", site=None), sites(lean="Nowhere", site="1.1"),
                    sites(lean="Other", site=None), sites(lean="Other", site="1.1"),
                    sites(stars={"names": ["A.foo", "A.S.t_D"], "numbers": [5, "1.2"]}, site="5"), sites(stars={"names": ["A.foo", "A.S.t_D"], "numbers": [5, "1.2"]})),
                   ([], ["SITE"], ["SITE"], [], ["SITE"], [], ["SITE"], [], ["SITE"]))

    def git_repo(d, name):
        p = os.path.join(d, name)
        os.makedirs(p)
        env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
        env.update(GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_SYSTEM=os.devnull)
        for cmd in (["init", "-q"], ["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "x"]):
            subprocess.run(["git"] + cmd, cwd=p, env=env, check=True, capture_output=True, stdin=subprocess.DEVNULL)
        return p, subprocess.run(["git", "rev-parse", "HEAD"], cwd=p, env=env, check=True, capture_output=True, text=True).stdout.strip()

    @case("NOT-PIN-1", "[NOT-PIN] real git: a work tree whose HEAD equals source.commit is clean; a different commit is one NOTATION-PIN naming both; the pin is read from SRC (a subfolder of the work tree counts)")
    def _():
        with tempfile.TemporaryDirectory() as d:
            wt, head = git_repo(d, "wt")
            sub = os.path.join(wt, "grh", "src")
            _put(wt, "grh/src/A/B.lean", LEAN_B)
            _put(wt, "grh/src/C.lean", LEAN_C)
            res = []
            for commit in (head, "1" * 40):
                t = _mut(lambda t: t["source"].update(commit=commit))
                args = _plant(d, t)[:-1]
                args[4] = sub  # the value of --src
                rc, out, err = _cli(args)
                res.append((rc, [ln for ln in out.split("\n") if ln.startswith("NOTATION-PIN")]))
        return _eq((res[0], res[1][0], len(res[1][1]), head in res[1][1][0] and "1" * 40 in res[1][1][0]), ((0, []), 1, 1, True))

    @case("NOT-PIN-2", "[NOT-PIN] git cannot answer (the folder is not a work tree): exit 2, nothing on stdout, ONE stderr line naming `--no-pin-check`; with the flag the pin is not asked at all (git_head is replaced by one that raises)")
    def _():
        g, real = globals(), globals()["git_head"]
        with tempfile.TemporaryDirectory() as d:
            args = _plant(d, _base())
            no_flag = args[:-1]
            rc, out, err = _cli(no_flag)
            def boom(src):
                raise AssertionError("git was asked")
            g["git_head"] = boom
            try:
                rc2, out2, err2 = _cli(args)
            finally:
                g["git_head"] = real
        return _eq((rc, out, len(err.strip().split("\n")), "--no-pin-check" in err, rc2, out2, err2),
                   (2, "", 1, True, 0, "notation: 2 concepts, 6 locators checked, 0 refusals\n", ""))

    @case("NOT-INC", "[NOT-INC] a bad id (`inc-1`, `inc-0001`, `x`), a repeated id, a missing or unknown key, a kind that is not a string, an unknown or an empty `concepts`, `where` not a list, a bad date (`2026-13-01`, `2026-1-1`, `20261130`, `2026-02-30`), a non-string in `concepts` or `where`: each one NOTATION-INC; a where item that is a bad locator is NOTATION-WHERE")
    def _():
        def inc(**kw):
            def f(t):
                t["source_inconsistencies"][0].update(kw)
            return [c for c in _codes(_mut(f)) if c in ("INC", "WHERE")]
        def dup(t):
            t["source_inconsistencies"].append(_copy(t["source_inconsistencies"][0]))
        def drop(t):
            t["source_inconsistencies"][0].pop("found_by")
        def extra(t):
            t["source_inconsistencies"][0]["bogus"] = "x"
        bad = [inc(id="inc-1"), inc(id="inc-0001"), inc(id="x"), inc(kind=3), inc(concepts=["Nope"]), inc(concepts=[]), inc(concepts=[3]), inc(where="A/B.lean:2"),
               inc(date="2026-13-01"), inc(date="2026-1-1"), inc(date="20261130"), inc(date="2026-02-30"), inc(what=None), inc(status=1), inc(where=[3]),
               [c for c in _codes(_mut(dup)) if c == "INC"], [c for c in _codes(_mut(drop)) if c == "INC"], [c for c in _codes(_mut(extra)) if c == "INC"]]
        return _eq((bad, inc(where=["A/B.lean:99"]), inc(where=[]), inc(date="2024-02-29")), ([["INC"]] * len(bad), ["WHERE"], [], []))

    @case("NOT-FIX", "[NOT-FIX] a reading fix with a missing `what`, `where` or `status`, an unknown key, a non-string value or `to`: NOTATION-FIX; `where` is free prose and is not resolved (a regex, several files, nothing like a locator: clean); `to` is optional")
    def _():
        def fix(**kw):
            def f(t):
                t["reading_fixes"][0].update(kw)
            return [c for c in _codes(_mut(f)) if c == "FIX"]
        def drop(k):
            def f(t):
                t["reading_fixes"][0].pop(k)
            return [c for c in _codes(_mut(f)) if c == "FIX"]
        bad = [drop("what"), drop("where"), drop("status"), fix(bogus="x"), fix(what=1), fix(where=["a"]), fix(status=None), fix(to=1), [c for c in _codes(_mut(lambda t: t["reading_fixes"].append("x"))) if c == "FIX"]]
        return _eq((bad, fix(where="nothing:like a locator; readings/en/layered/nope.md:99 and a.*b"), fix(to="x")), ([["FIX"]] * len(bad), [], []))

    @case("NOT-FIX-NOTE", "[NOT-FIX] a reading fix may carry an optional `note`: a string is accepted (with and without `to`), a non-string (a number, null, a list) is NOTATION-FIX")
    def _():
        def fix(**kw):
            def f(t):
                t["reading_fixes"][0].update(kw)
            return [c for c in _codes(_mut(f)) if c == "FIX"]
        return _eq((fix(note="a note"), fix(note="a note", to="x"), fix(note=1), fix(note=None), fix(note=["a"])), ([], [], ["FIX"], ["FIX"], ["FIX"]))

    def used(symbols, readings, extra_ids=None):
        t = _base()
        t["concepts"] = [{"id": "X.c%d" % i, "symbol": s, "meaning": "m", "defined_at": {"lean": "x", "site": None, "where": "A/B.lean:1"}, "synonyms": [], "collisions": []}
                         for i, s in enumerate(symbols)]
        with tempfile.TemporaryDirectory() as d:
            a = _plant(d, t, readings=readings)[:5]
            rc, out, err = _cli(a + ["--used-in"])
        return rc, err, (json.loads(out) if out else None), out

    @case("NOT-USED-1", "[NOT-USED] the three boundary examples, both directions: `t` is in `f(t, s)` and `t` but not in `t_D` or `t₀`; `t_D` is in `t_D`; `e′` is not in `e′_ℓ` but is in `e′`; `e′_ℓ` is in `e′_ℓ`; `e` is not in `e′` but is in `e`")
    def _():
        rd = {"a.md": "`t` and `f(t, s)`\n", "b.md": "`t_D`\n", "c.md": "`t₀`\n", "d.md": "`e′_ℓ`\n", "e.md": "`e′`\n", "f.md": "`e`\n", "g.md": "`x.t` `t.x` `t'` `t′`\n"}
        rc, err, res, _o = used(["t", "t_D", "t₀", "e′", "e′_ℓ", "e"], rd)
        return _eq((rc, err, res), (0, "", {"X.c0": ["a.md"], "X.c1": ["b.md"], "X.c2": ["c.md"], "X.c3": ["e.md"], "X.c4": ["d.md"], "X.c5": ["f.md"]}))

    @case("NOT-USED-2", "[NOT-USED] only inside a code span: a symbol in prose does not count; a double-backtick span, several spans in a line and a span with other text count; an unclosed backtick is no span; a span does not cross a blank line; names are sorted; only readings/en/layered/*.md count; every concept is in the object, [] for none; stdout is exactly the JSON")
    def _():
        rd = {"z.md": "`q`\n", "m.md": "a ``q`` b\n", "a.md": "`x` and `q`\n", "prose.md": "q is here\n", "open.md": "`q is open\n", "cross.md": "`x\n\nq`\n", "multi.md": "`x`\nq\n",
              "n.txt": "`q`\n", "n.md.bak": "`q`\n"}
        rc, err, res, out = used(["q", "w"], rd)
        with tempfile.TemporaryDirectory() as d:
            t = _base()
            a = _plant(d, t)[:5]
            _put(d, "repo/readings/en/other/o.md", "`f`\n")
            _put(d, "repo/readings/en/layered/sub/s.md", "`f`\n")
            rc2, out2, err2 = _cli(a + ["--used-in"])
        return _eq((rc, err, res, out.endswith("\n"), json.loads(out2)), (0, "", {"X.c0": ["a.md", "m.md", "z.md"], "X.c1": []}, True, {"A.foo": ["r1.md"], "A.S.t_D": ["r1.md"]}))

    @case("NOT-USED-3", "[NOT-USED] a report, never a gate or a write: a table with a refusable row still exits 0 and prints the JSON; no file under --repo or --src changes (names, sizes, mtimes); it needs only --repo (no --src, no --stars; the run itself asks git nothing, the self-test that gates a normal run does)")
    def _():
        t = _mut(lambda t: t["concepts"][0]["collisions"][0].update(text="zzz", where="A/B.lean:99"))
        with tempfile.TemporaryDirectory() as d:
            a = _plant(d, t)
            snap = lambda: sorted((r, f, os.stat(os.path.join(r, f)).st_mtime_ns, os.path.getsize(os.path.join(r, f))) for r, _d, fs in os.walk(d) for f in fs)
            before = snap()
            rc, out, err = _cli(a[:3] + ["--used-in"])
            rc2, out2, err2 = _cli(a)
            after = snap()
        return _eq((rc, sorted(json.loads(out)), err, rc2, before == after), (0, ["A.S.t_D", "A.foo"], "", 1, True))

    @case("NOT-CLI-4B", "[NOT-CLI] a deeply nested JSON (200000 nested lists) in the table, and again in the stars file, is exit 2 with nothing on stdout and ONE stderr line, not a traceback")
    def _():
        deep = "[" * 200000 + "]" * 200000
        r1 = _try(deep)
        r2 = _try(_base(), stars=deep)
        return _eq([(r[0], r[1], r[2].count("\n"), r[2].startswith("cannot read input: ")) for r in (r1, r2)], [(2, [], 1, True)] * 2)

    def sym(d, target, link):
        os.symlink(os.path.join(d, *target.split("/")), os.path.join(d, *link.split("/")))

    def where_lines(locs, post):
        t = _mut(lambda t: t["concepts"][1]["synonyms"].extend({"text": "t", "where": x} for x in locs))
        rc, lines, err = _try(t, post=post)
        return rc, [ln for ln in lines if ln.startswith("NOTATION-")]

    @case("NOT-WHERE-5", "[NOT-WHERE] a symlinked FILE is refused, never read: one under --src pointing inside it, one pointing outside it, a dangling one, and one under --repo (`readings/...`): each one NOTATION-WHERE saying `is a symlink: not read`; the real file next to them is still read")
    def _():
        def post(d):
            sym(d, "src/A/B.lean", "src/A/L.lean")
            sym(d, "stars.json", "src/O.lean")
            sym(d, "src/nothing.lean", "src/dang.lean")
            sym(d, "repo/readings/en/layered/r1.md", "repo/readings/en/layered/lnk.md")
        locs = ["A/L.lean:2", "O.lean:1", "dang.lean:1", "readings/en/layered/lnk.md:1", "A/B.lean:2"]
        rc, lines = where_lines(locs, post)
        return _eq((rc, [(ln.split(" ")[0], ln.split(" ")[2].rstrip(":"), ln.endswith(": is a symlink: not read")) for ln in lines]),
                   (1, [("NOTATION-WHERE", "synonyms[%d].where" % i, True) for i in range(4)]))

    @case("NOT-WHERE-6", "[NOT-WHERE] a symlinked DIRECTORY on the locator's path is refused, whichever component it is (`LD/B.lean` under --src, `readings/en2/layered/...` under --repo, and the first component), saying `is a symlink: not read`")
    def _():
        def post(d):
            sym(d, "src/A", "src/LD")
            sym(d, "repo/readings/en", "repo/readings/en2")
            sym(d, "repo/readings", "repo/rd2")
        locs = ["LD/B.lean:2", "readings/en2/layered/r1.md:1", "A/B.lean:2"]
        rc, lines = where_lines(locs, post)
        return _eq((rc, [(ln.split(" ")[2].rstrip(":"), ln.endswith(": is a symlink: not read")) for ln in lines]), (1, [("synonyms[0].where", True), ("synonyms[1].where", True)]))

    @case("NOT-WHERE-7", "[NOT-WHERE] the root prefix is the path component `readings`, not a string prefix: `readingsX/f.lean` and a file named `readings` resolve under --src (they pass there), and `readingsX/g.lean` that exists only under --repo is `no file`")
    def _():
        t = _mut(lambda t: t["concepts"][1]["synonyms"].extend({"text": "t", "where": x} for x in ("readingsX/f.lean:1", "readings:1", "readingsX/g.lean:1")))
        rc, lines, err = _try(t, lean={"readingsX/f.lean": "t\n", "readings": "t\n"}, repo_files={"readingsX/g.lean": "t\n"})
        return _eq((rc, [(ln.split(" ")[2].rstrip(":"), ln.endswith(": no file")) for ln in lines if ln.startswith("NOTATION-")]), (1, [("synonyms[2].where", True)]))

    @case("NOT-PIN-3", "[NOT-PIN] the pin compares all 40 hex characters: a commit that differs from HEAD only in its LAST character is one NOTATION-PIN")
    def _():
        with tempfile.TemporaryDirectory() as d:
            wt, head = git_repo(d, "wt")
            sub = os.path.join(wt, "grh", "src")
            _put(wt, "grh/src/A/B.lean", LEAN_B)
            _put(wt, "grh/src/C.lean", LEAN_C)
            commit = head[:-1] + ("0" if head[-1] != "0" else "1")
            args = _plant(d, _mut(lambda t: t["source"].update(commit=commit)))[:-1]
            args[4] = sub
            rc, out, err = _cli(args)
        return _eq((rc, [ln.split(" ")[0] for ln in out.split("\n") if ln.startswith("NOTATION-")]), (1, ["NOTATION-PIN"]))

    @case("NOT-USED-5", "[NOT-USED] a code span closes only on a backtick run of exactly the length that opened it: a double-backtick span that holds a single backtick (``q`z``) holds z; a single-backtick span that holds a double run (`a``z`) holds z; z after a closed span is prose")
    def _():
        rc, err, res, _o = used(["z"], {"a.md": "``q`z``\n", "b.md": "`a``z`\n", "c.md": "``q`` z`\n", "d.md": "`a````q``z`\n"})
        return _eq((rc, err, res), (0, "", {"X.c0": ["a.md", "b.md", "d.md"]}))

    TOKEN_NO = [("x", "x̄"), ("e", "é"), ("foo", "foo!"), ("foo", "foo?"), ("t", "t″"), ("t", "!t"), ("t", "a?t"), ("t", "t̀")]
    TOKEN_YES = [("foo", "foo ! bar"), ("foo", "(foo)"), ("x", "x ̄"), ("foo!", "foo! = 1"), ("t", "t + 1")]

    @case("NOT-TOKEN-EDGE", "[NOT-TEXT,NOT-DEF,NOT-USED] a combining mark (U+0300-U+036F), `!`, `?` and `″` (U+2033) are word characters, in every use of the token rule: x is not in `x̄` (x + U+0304), e not in `é` (e + U+0301), foo not in `foo!` or `foo?`, t not in `t″`; a text, a name and a symbol, each")
    def _():
        def text_on(text, line):
            t = _mut(lambda t: t["concepts"][0]["synonyms"].__setitem__(0, {"text": text, "where": "D.lean:1"}))
            return [c for c in _codes(t, lean={"D.lean": line + "\n"}) if c == "TEXT"]
        def def_on(name, line):
            t = _mut(lambda t: (t["concepts"][0].update(id="A." + name), t["concepts"][0]["defined_at"].update(where="D.lean:1"), t["concepts"][0]["synonyms"].clear(),
                                t["concepts"][0]["collisions"].clear(), t["source_inconsistencies"].clear()))
            return [c for c in _codes(t, lean={"D.lean": line + "\n"}) if c == "DEF"]
        rc, err, res, _o = used(["x", "e", "foo", "t"], {"a.md": "`x̄` `é` `foo!` `foo?` `t″`\n", "b.md": "`x` `e` `foo` `t`\n"})
        return _eq(([text_on(a, b) for a, b in TOKEN_NO], [text_on(a, b) for a, b in TOKEN_YES], [def_on(a, b) for a, b in TOKEN_NO],
                    [def_on(a, b) for a, b in TOKEN_YES if a != "foo!"], res),
                   ([["TEXT"]] * len(TOKEN_NO), [[]] * len(TOKEN_YES), [["DEF"]] * len(TOKEN_NO), [[]] * 4, {"X.c0": ["b.md"], "X.c1": ["b.md"], "X.c2": ["b.md"], "X.c3": ["b.md"]}))

    @case("NOT-USED-4", "[NOT-USED] a symlinked reading under readings/en/layered is skipped and reported (one stderr line `lnk.md is a symlink: not read`, exit 0, the real reading still counted); a symlinked folder on the way (`readings` itself) gives no readings and one stderr line `readings is a symlink: not read`")
    def _():
        with tempfile.TemporaryDirectory() as d:
            a = _plant(d, _base())[:5]
            sym(d, "repo/readings/en/layered/r1.md", "repo/readings/en/layered/lnk.md")
            rc, out, err = _cli(a + ["--used-in"])
            os.makedirs(os.path.join(d, "repo2"))
            sym(d, "repo/readings", "repo2/readings")
            rc2, out2, err2 = _cli(a[:1] + ["--repo", os.path.join(d, "repo2"), "--used-in"])
        return _eq((rc, json.loads(out)["A.S.t_D"], err, rc2, json.loads(out2)["A.S.t_D"], err2),
                   (0, ["r1.md"], "lnk.md is a symlink: not read\n", 0, [], "readings is a symlink: not read\n"))

    return cases


def run_cases(verbose):
    """The ids of the cases that failed (a crash is a failure), in order; prints a line per case when verbose."""
    failed, n = [], 0
    for cid, desc, fn in _selftest_cases():
        n += 1
        try:
            good, detail = fn()
        except Exception as e:  # a crash is a failed case, not a skipped one
            good, detail = False, "%s: %s" % (type(e).__name__, e)
        if not good:
            failed.append(cid)
        if verbose:
            print("CASE %s %s %s" % (cid, "PASS" if good else "FAIL", desc))
            if not good:
                print("  detail: %s" % detail)
    if verbose:
        print("SELFTEST " + ("FAIL" if failed else "PASS") + " (%d cases)" % n)
    return failed


def selftest():
    return 4 if run_cases(True) else 0


def selftest_quiet():
    """The ids of the failing cases, none printed; an empty list means the self-test passed."""
    with contextlib.redirect_stdout(io.StringIO()):
        return run_cases(False)


if __name__ == "__main__":
    sys.exit(main(sys.argv))
