#!/usr/bin/env python3
"""readkit: everything a reader needs to write a layered reading of one Lean declaration of the `grh-lean` release, and a skeleton in the exact reading format.

For one declaration (a "star" of the atlas sky) the reader needs its doc-string and statement, its proof with line numbers, the
declarations its proof uses DIRECTLY with their doc-strings and full names, and a file in the layered-reading format
(`tools/check_layered_readings.py`). Assembling this by hand took about six rounds of grep per declaration. Pure Python standard
library and the repository's own `tools/`: no Node, no network. Read-only on the atlas folder and on the Lean source.

Data. PUB is the atlas `pub` folder: `stars.json` (`names`: Lean full names, index = star; `display`: display names, same length;
a name may carry a Lean private prefix `_private.<Module path>.0.`, which a lookup by the public name strips), `lean/NNN.json`
(300 records per block, star i in block i // 300 at position i % 300; a record is `[file, first_line, statement_last_line, text, int]`,
`text` = doc-string + statement; `statement_last_line` is the atlas's cut and is NOT trusted: see RK-STMTEND) and the edge store `edges/` (format `EDG1`:
`edges/header.json` and `edges/edges-NNN.bin.b64.txt`; per star a `rests` list and a `usedBy` list of `[star, flag]`, flag a BIT
FIELD: 1 = used in the statement, 2 = used in the proof, 3 = both). SRC is the Lean source (`grh/src`): the files the records name.

usage: readkit.py kit NAME --pub DIR --src DIR [--out DIR] [--repo DIR]
                                                             print the star, its proof window (numbered), the proof steps the
                                                             skeleton will use, the declarations the proof uses with their
                                                             doc-strings, the notation (definitions), who uses it; and write
                                                             DIR/NAME.md (default DIR: drafts) as a skeleton: every free text is TODO
       readkit.py check FILE.md --pub DIR [--repo DIR]       the repository checker on one reading, then refuse any TODO left
       readkit.py doc NAME [NAME ...] --pub DIR [--src DIR]  display name, file:first-last and the whole doc-string of each star
       readkit.py --selftest
       readkit.py --help
NAME is a Lean full name, the public name of a `_private` declaration, or a star index (digits). Exit 0 done; 1 a refusal (an
unknown name, a refused or unfinished reading, an existing skeleton); 2 usage error, data that cannot be read, or a repository checker
that is not found or cannot be loaded; 4 the self-test failed.
--repo DIR (or the environment variable READKIT_REPO; the option wins) names the repository root whose `tools/check_layered_readings.py`
is loaded by `kit` and `check`; the default is the file beside this one.

CONTRACT (cases, prefix RK-; the cases were written before the code and are run by --selftest)
 RK-STMTEND   The atlas's `statement_last_line` can end before the statement's closing `:=` / `:= by` (seen before an in-statement `--` comment,
              and once a line early with no comment, New.eventually_abs_primeRemainder_exp_le), so the statement's last line is read from the
              SOURCE, starting at the atlas's line and scanning forward: it is the first line L >= that line whose text, with a trailing `-- comment`
              removed and trailing whitespace stripped, ends with `:= by`, `:=` or `where`. An atlas line that already ends so is unchanged;
              so is one that holds the declaration's own top-level `:=` (a term-mode statement; a `:=` inside brackets, or of a `let`/`have`
              in the statement, is not it), so a scan never goes into a body. When no line ends it before the next declaration (a column-0
              doc-string `/--`, attribute `@[`, or declaration keyword with its modifiers), the atlas line stays and ONE warning line naming
              the star goes to stderr. `kit` prints the doc-string and the statement from the source, lines first..corrected last line;
              the proof window starts at the corrected last line + 1; its end rule (the last indented line of the unbroken run of indented
              and blank lines) is unchanged; the skeleton's steps are made from lines inside the proof window only, never from a comment of
              the statement.
              The cases run the rule on synthetic statements with `-- (a)` / `-- (b)` comment lines, a `let` line, a binder default, a term-mode
              line and a missing terminator, and `kit` on a synthetic statement and on a statement with no comment (whose range must not change).
 RK-REPO      `--repo DIR` / `READKIT_REPO` name the repository root whose `tools/check_layered_readings.py` `kit` and `check` load (default: the
              file beside this one). A checker that is missing is refused BEFORE anything is read or printed: one line on stderr naming the path
              tried, exit 2, never a traceback; a checker that cannot be loaded is the same one line.
 RK-EDGE      The decoder returns, for a star, exactly the `rests` and `usedBy` lists that the atlas decoder `rests.js` returns, flags
              included; an error is one of `range` (the index is not an integer in [0, star_file_nodes)), `load` (a file is missing or
              unreadable) and `format` (the header or a block does not match the format), never a partial list, never an exception.
              The self-test writes a SMALL edge store by hand from known lists and checks the round trip, each error kind, and a block
              whose decoded length disagrees with the header.
 RK-NAME      Lookup by full name, by the public name of a `_private` declaration, and by star index. An unknown name is reported,
              never guessed (no fuzzy match, no suffix match); a public name shared by two stars is reported as ambiguous.
 RK-USES      `kit` lists as USES only the entries with the proof bit (flag & 2). Among them a DEFINITION (the first keyword after the
              doc-string in the record's text is def, abbrev, structure, class, instance, inductive or opaque, after attributes and
              modifiers) goes to a separate NOTATION list, not to USES. A display name such as `Definition 1.2.3` also marks a definition.
 RK-STEPS     The skeleton's steps cover the proof window [a, b] with contiguous, non-overlapping line ranges. With two or more comment
              lines starting a top-level block at the proof's base indent, a step starts only at such a comment (a first uncommented tactic
              line before the first comment starts step 1); otherwise a step starts at each top-level tactic line, with comment lines
              attached to the line they precede. At most 12 steps: the neighbouring pair with the smallest combined span is merged until 12 remain.
 RK-SKELETON  The written skeleton has the four headings in order, one Uses line `- TODO <label>: TODO {lean <full name>}` per USES entry
              (label = the bold title of the doc-string if any, else the last name component), one step per range with `{lean lines a-b}`,
              TODO in About and Not opened; it passes `check_layered_readings.check_reading` with NO refusal. It is never written over an
              existing file (refuse, exit 1, file untouched).
 RK-CHECK     `check` runs `check_layered_readings.check_reading` on the one file (its refusals keep exit 1), then refuses (exit 1, one line)
              if any line contains TODO. Name resolution is ADVISORY, never a refusal, because the authority is the host build
              (`build_layered_readings.py`, rule N: every `{lean Name}` a full qualified name of the compiled index, which includes names
              outside this development such as Mathlib's): one line per `{lean NAME}` (not `{lean lines ...}`) that is not a star of PUB, in two
              groups, `not a star of the sky` for names starting `New.` and `outside the development (Mathlib or other)` for the rest, each
              with up to 3 `did you mean` star names whose full name ends with `.` + the written name (sorted), and a final line saying the host
              build decides. The statement id (the file stem) not being a star IS a refusal.
 RK-DOC       `doc` prints, per name, the display name, `file:first-last` and the whole doc-string; a name that is not a star prints
              `NOT A STAR` and the exit status is 1. With `--src` the last line is the corrected one (RK-STMTEND); without it, the atlas's.
 RK-READONLY  Nothing is ever written under --pub or --src (an --out folder inside either is refused); the self-test hashes a fixture
              folder before and after.
 RK-FLOOR     The version guard of `check_python_floor.py` is the first statement of this file after the docstring, and
              `check_python_floor.py` passes with this file present.
LIMIT. A reading of the skeleton is the reader's: every line of it must be rewritten. The tool does not know whether a Lean name or a line
range of a reading is right beyond the checks above; the host build decides names, and a human reads the mathematics.
"""

import sys
if sys.version_info[:2] < (3, 12):
    raise SystemExit("readkit.py: needs Python 3.12 or newer (tested with 3.12); this is %d.%d.%d at %s" % (sys.version_info[0], sys.version_info[1], sys.version_info[2], sys.executable))

import base64
import contextlib
import hashlib
import importlib.util
import io
import json
import math
import os
import re
import shutil
import struct
import subprocess
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
MAX_STEPS = 12
BLOCK_STARS = 300          # records per lean/NNN.json
USAGE = ("usage: readkit.py kit NAME --pub DIR --src DIR [--out DIR] [--repo DIR]\n"
         "       readkit.py check FILE.md --pub DIR [--repo DIR]\n"
         "       readkit.py doc NAME [NAME ...] --pub DIR [--src DIR]\n"
         "       readkit.py --selftest")


# ---------------------------------------------------------------- the edge store (EDG1), a port of the atlas decoder rests.js

def _is_int(v):
    """rests.js isInt: a finite number with an integral value (a bool is not a number here)."""
    if isinstance(v, bool):
        return False
    if isinstance(v, int):
        return True
    return isinstance(v, float) and math.isfinite(v) and v == int(v)


class _Bad(Exception):
    """A block or header that does not match the format."""


def _parse_header(h):
    """The header's facts, or None when it does not match the format."""
    if not isinstance(h, dict):
        return None
    block, n, files = h.get("block"), h.get("star_file_nodes"), h.get("files")
    if not _is_int(block) or block < 1 or not _is_int(n) or n < 1 or not isinstance(files, list):
        return None
    sizes = {}                  # 'NNN' -> expected decoded bytes, or None when the entry carries none
    for e in files:
        m = re.fullmatch(r"edges-(\d{3})\.bin", e["file"]) if isinstance(e, dict) and isinstance(e.get("file"), str) else None
        if m:
            sizes[m.group(1)] = int(e["bytes"]) if _is_int(e.get("bytes")) else None
    return {"block": int(block), "n": int(n), "sizes": sizes}


def _read_list(raw, pos, count, n):
    off_end = pos + 4 * (count + 1)
    if off_end > len(raw):
        raise _Bad()
    off = list(struct.unpack_from("<%dI" % (count + 1), raw, pos))
    if off[0] != 0 or any(off[k] < off[k - 1] for k in range(1, count + 1)):
        raise _Bad()
    m = off[count]
    t_end = off_end + 4 * m
    f_end = t_end + m
    end = f_end + ((4 - (f_end % 4)) % 4)          # flags are padded to a multiple of 4
    if end > len(raw):
        raise _Bad()
    tg = struct.unpack_from("<%dI" % m, raw, off_end)
    fl = raw[t_end:f_end]
    if any(t >= n for t in tg) or any(g < 1 or g > 3 for g in fl):
        raise _Bad()
    return {"off": off, "tg": tg, "fl": fl, "end": end}


def _decode_block(text, hdr, bn):
    """The decoded block of the file text `text` (bytes), or _Bad."""
    cleaned = b"".join(text.split())
    if len(cleaned) % 4 == 1:
        raise _Bad()
    pad = b"" if b"=" in cleaned else b"=" * (-len(cleaned) % 4)    # as atob: a text that holds an `=` is never padded further
    try:
        raw = base64.b64decode(cleaned + pad, validate=True)
    except ValueError:
        raise _Bad()
    want = hdr["sizes"].get("%03d" % bn)
    if want is not None and len(raw) != want:
        raise _Bad()
    if len(raw) < 12 or raw[:4] != b"EDG1":
        raise _Bad()
    first, count = struct.unpack_from("<II", raw, 4)
    if first != bn * hdr["block"] or count != min(hdr["block"], hdr["n"] - first):
        raise _Bad()
    out = _read_list(raw, 12, count, hdr["n"])
    inn = _read_list(raw, out["end"], count, hdr["n"])
    if inn["end"] != len(raw):
        raise _Bad()             # trailing bytes beyond the padded length: refused
    return {"first": first, "out": out, "inn": inn}


def _slice(lst, k):
    return [[lst["tg"][p], lst["fl"][p]] for p in range(lst["off"][k], lst["off"][k + 1])]


class EdgeStore:
    """The edge store of one atlas pub folder. `get(i)` returns `{"ok": True, "rests": [[star, flag], ...], "usedBy": [...]}` or
    `{"ok": False, "why": "range" | "load" | "format"}`; it never raises and never returns a partial list. A format failure is
    reported, never a partial list (rests.js keeps a format failure in its cache, this class keeps no failure at all); a load
    failure is never kept, so a retry can work (the file may be back)."""

    def __init__(self, pub):
        self.pub = pub
        self._hdr = None
        self._blocks = {}

    def _fetch(self, rel):
        try:
            with open(os.path.join(self.pub, rel), "rb") as f:
                return f.read()
        except OSError:
            return None

    def get(self, i):
        try:
            return self._get(i)
        except Exception:                  # nothing escapes: the decoder's answer is a value, as rests.js's
            return {"ok": False, "why": "load"}

    def _get(self, i):
        if not _is_int(i) or i < 0 or i > 9007199254740991:
            return {"ok": False, "why": "range"}
        i = int(i)
        if self._hdr is None:
            raw = self._fetch("edges/header.json")
            if raw is None:
                return {"ok": False, "why": "load"}
            try:
                parsed = json.loads(raw.decode("utf-8"))
            except ValueError:
                return {"ok": False, "why": "load"}      # a header that cannot be parsed did not load
            self._hdr = _parse_header(parsed)
            if self._hdr is None:
                return {"ok": False, "why": "format"}
        hdr = self._hdr
        if i >= hdr["n"]:
            return {"ok": False, "why": "range"}
        bn = i // hdr["block"]
        if bn > 999 or ("%03d" % bn) not in hdr["sizes"]:
            return {"ok": False, "why": "format"}
        if bn not in self._blocks:
            raw = self._fetch("edges/edges-%03d.bin.b64.txt" % bn)
            if raw is None:
                return {"ok": False, "why": "load"}
            try:
                self._blocks[bn] = _decode_block(raw, hdr, bn)
            except (_Bad, struct.error):
                return {"ok": False, "why": "format"}
        b = self._blocks[bn]
        k = i - b["first"]
        return {"ok": True, "rests": _slice(b["out"], k), "usedBy": _slice(b["inn"], k)}


# ---------------------------------------------------------------- the sky: stars, names, records

class SkyError(Exception):
    """Data that cannot be read or does not match its format."""


_PRIVATE = re.compile(r"^_private\.[\w.]*?\.0\.")


def _public(name):
    return _PRIVATE.sub("", name)


class Sky:
    def __init__(self, pub):
        self.pub = pub
        try:
            with open(os.path.join(pub, "stars.json"), encoding="utf-8") as f:
                s = json.load(f)
        except (OSError, ValueError) as e:
            raise SkyError("cannot read %s: %s" % (os.path.join(pub, "stars.json"), e))
        names, disp = (s.get("names"), s.get("display")) if isinstance(s, dict) else (None, None)
        if not (isinstance(names, list) and isinstance(disp, list) and len(names) == len(disp)
                and all(isinstance(x, str) for x in names + disp)):
            raise SkyError("stars.json: `names` and `display` must be two lists of strings of one length")
        self.names, self.display_names = names, disp
        self._full, self._pub = {}, {}
        for i, n in enumerate(names):
            self._full.setdefault(n, []).append(i)
            self._pub.setdefault(_public(n), []).append(i)
        self._blocks = {}

    def __len__(self):
        return len(self.names)

    def public(self, i):
        return _public(self.names[i])

    def display(self, i):
        return self.display_names[i]

    def has_name(self, name):
        """Is `name` a full name or the public name of a star (no index form)."""
        return name in self._full or name in self._pub

    def find(self, name):
        """(star index, None), or (None, why). By full name, by public name, or by star index (digits); an unknown name is
        reported, never guessed; a public name shared by several stars is ambiguous."""
        if not isinstance(name, str) or not name:
            return None, "no name given"
        if re.fullmatch(r"[0-9]+", name):
            i = int(name)
            return (i, None) if i < len(self.names) else (None, "star index %s is out of range (0-%d)" % (name, len(self.names) - 1))
        if name in self._full:
            return self._full[name][0], None
        hits = self._pub.get(name, [])
        if len(hits) == 1:
            return hits[0], None
        if len(hits) > 1:
            return None, "%s is ambiguous: the public name of %d stars (%s); use a full name" % (name, len(hits), ", ".join(self.names[h] for h in hits[:4]))
        return None, "%s is not a star" % name

    def record(self, i):
        """[file, first_line, statement_last_line, text, int] of star i, or None when the record is null (no source record).
        A record of any other wrong shape is a SkyError."""
        b = i // BLOCK_STARS
        if b not in self._blocks:
            p = os.path.join(self.pub, "lean", "%03d.json" % b)
            try:
                with open(p, encoding="utf-8") as f:
                    self._blocks[b] = json.load(f)
            except (OSError, ValueError) as e:
                raise SkyError("cannot read %s: %s" % (p, e))
        try:
            rec = self._blocks[b][i % BLOCK_STARS]
        except (IndexError, TypeError, KeyError):
            raise SkyError("lean/%03d.json has no record for star %d" % (b, i))
        if rec is None:
            return None
        if not (isinstance(rec, list) and len(rec) >= 4 and isinstance(rec[0], str) and _is_int(rec[1]) and _is_int(rec[2]) and isinstance(rec[3], str)):
            raise SkyError("lean/%03d.json: the record of star %d is not [file, first_line, statement_last_line, text, ...]" % (b, i))
        return rec


# ---------------------------------------------------------------- doc-strings, definitions, the proof window, the steps

def doc_of(text):
    """The doc-string of a record's text, whitespace collapsed ('' when there is none)."""
    m = re.search(r"/--(.*?)-/", text, re.S)
    return re.sub(r"\s+", " ", m.group(1)).strip() if m else ""


def first_sentences(d, k=2, cap=330):
    parts = re.split(r"(?<=[.?])\s+(?=[A-Z`*(])", d)
    s = " ".join(parts[:k])
    return s if len(s) <= cap else s[:cap].rsplit(" ", 1)[0] + " ..."


_DEF_KEYWORDS = ("def", "abbrev", "structure", "class", "instance", "inductive", "opaque")
_MODIFIERS = ("private", "protected", "noncomputable", "partial", "unsafe", "nonrec", "scoped", "local")
_DEF_DISPLAY = ("Definition", "Structure", "Abbreviation", "Class", "Instance", "Inductive")


def _first_keyword(text):
    """The first keyword after the doc-string, attributes, comments and modifiers (None when there is none)."""
    s = text.lstrip()
    if s.startswith("/--"):
        k = s.find("-/")
        s = s[k + 2:] if k >= 0 else ""
    i = 0
    while True:
        while i < len(s) and s[i].isspace():
            i += 1
        if s.startswith("--", i):
            j = s.find("\n", i)
            i = len(s) if j < 0 else j
        elif s.startswith("/-", i):
            j = s.find("-/", i + 2)
            i = len(s) if j < 0 else j + 2
        elif s.startswith("@[", i):
            depth, i = 0, i + 1
            while i < len(s):
                depth += {"[": 1, "]": -1}.get(s[i], 0)
                i += 1
                if depth == 0:
                    break
        else:
            m = re.match(r"[A-Za-z_][\w.']*", s[i:])
            if not m:
                return None
            if m.group(0) in _MODIFIERS:
                i += len(m.group(0))
            else:
                return m.group(0)


def is_definition(text, display):
    """A definition: the display name's first word says so, or the first keyword after the doc-string is a definition keyword."""
    if display.split(" ")[0] in _DEF_DISPLAY:
        return True
    return _first_keyword(text) in _DEF_KEYWORDS


_SIG_END = re.compile(r"(?::=\s*by|:=|\bwhere)$")
_DECL_START = re.compile(r"^(?:/--|@\[|(?:(?:private|protected|noncomputable|partial|unsafe|nonrec|scoped|local)\s+)*"
                         r"(?:theorem|lemma|def|structure|class|inductive|opaque|instance|abbrev|example)\b)")


def _code(line):
    """The line with any trailing `-- comment` removed and trailing whitespace stripped."""
    return re.sub(r"--.*$", "", line).rstrip()


def _top_level_assign(code):
    """Does `code` hold the `:=` of a declaration: one outside every bracket (inside parentheses it is a binder's default value) and
    not a `let`/`have`/`set` binding of the statement itself (`let c : T := e`)?"""
    depth = 0
    for k, ch in enumerate(code):
        if ch in "([{\u27e8\u2983":
            depth += 1
        elif ch in ")]}\u27e9\u2984":
            depth -= 1
        elif ch == ":" and depth <= 0 and code.startswith(":=", k):
            return not re.search(r"\b(?:let|have|set|obtain|suffices)\b", code[:k])
    return False


def statement_end(lines, atlas_end):
    """(last line of the statement, found), 1-based. The atlas's last line can end before the statement's closing `:=` (before an
    in-statement `--` comment, or one line early with none), so the statement is re-read from the source: it ends at the first line L >= atlas_end whose text, without a trailing `-- comment` and trailing
    whitespace, ends with `:= by`, `:=` or `where`. An atlas line that already carries the declaration's own `:=` (a term-mode
    statement, a one-line definition; not a `let c : T := e` of the statement) is the end as it is: the scan never goes into a body. When no such line comes before the next declaration
    (a column-0 doc-string, attribute, or declaration keyword), the answer is (atlas_end, False)."""
    if not 1 <= atlas_end <= len(lines):
        return atlas_end, False
    first = _code(lines[atlas_end - 1])
    if _SIG_END.search(first) or _top_level_assign(first):
        return atlas_end, True
    for k in range(atlas_end + 1, len(lines) + 1):
        if _DECL_START.match(lines[k - 1]):
            break
        if _SIG_END.search(_code(lines[k - 1])):
            return k, True
    return atlas_end, False


def proof_window(lines, stmt_end):
    """(a, b), 1-based and inclusive: a = statement_last_line + 1; b = the last indented line of the unbroken run of indented and
    blank lines that follows (blank lines at its end are not part of it). b < a when no indented line follows."""
    a = stmt_end + 1
    b = a - 1
    for k in range(a, len(lines) + 1):
        ln = lines[k - 1]
        if not ln.strip():
            continue
        if ln[0] in " \t":
            b = k
        else:
            break
    return a, b


def _indent(line):
    return len(line) - len(line.lstrip())


def step_ranges(lines, a, b):
    """The skeleton's steps over the proof window [a, b] as contiguous, non-overlapping (first, last) line ranges."""
    body = [n for n in range(a, b + 1) if lines[n - 1].strip()]
    if not body:
        return [(a, b)]
    base = min(_indent(lines[n - 1]) for n in body)
    top = [n for n in body if _indent(lines[n - 1]) == base]
    is_comment = lambda n: lines[n - 1].strip().startswith("--")
    runs, prev = [], False                     # first line of each block of top-level comment lines
    for n in top:
        if is_comment(n) and not prev:
            runs.append(n)
        prev = is_comment(n)
    if len(runs) >= 2:
        starts = list(runs)                    # the author's own outline: a step starts only at a comment
        if starts[0] != body[0]:
            starts.insert(0, body[0])          # the first uncommented tactic line before the first comment starts step 1
    else:
        starts, pending = [], None
        for n in top:
            if is_comment(n):
                pending = pending or n
            else:
                starts.append(pending or n)
                pending = None
    if not starts:
        starts = [a]
    starts[0] = a
    ranges = [(s, (starts[k + 1] - 1) if k + 1 < len(starts) else b) for k, s in enumerate(starts)]
    while len(ranges) > MAX_STEPS:
        k = min(range(len(ranges) - 1), key=lambda k: ranges[k + 1][1] - ranges[k][0])
        ranges[k:k + 2] = [(ranges[k][0], ranges[k + 1][1])]
    return ranges


# ---------------------------------------------------------------- the commands

class CheckerError(Exception):
    """The repository checker cannot be found or loaded."""


def _checker_path(repo=None):
    """The checker file: `REPO/tools/check_layered_readings.py` for a repository root, else the one beside this file."""
    return os.path.join(repo, "tools", "check_layered_readings.py") if repo else os.path.join(HERE, "check_layered_readings.py")


def _load_checker(repo=None):
    path = _checker_path(repo)
    if not os.path.isfile(path):
        raise CheckerError("readkit: the repository checker is not there: %s (name the repository root with --repo DIR or READKIT_REPO)" % path)
    try:
        spec = importlib.util.spec_from_file_location("readkit_check_layered_readings", path)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
    except Exception as e:      # a checker that cannot be loaded is a refusal of one line, never a traceback
        raise CheckerError("readkit: the repository checker %s cannot be loaded: %s: %s" % (path, type(e).__name__, str(e).replace("\n", " ")[:200]))
    return mod


def _inside(path, root):
    p, r = os.path.realpath(path), os.path.realpath(root)
    try:
        return os.path.commonpath([p, r]) == r
    except ValueError:
        return False


def _parse(argv, valued):
    """(positionals, options) or an error string. Every option in `valued` takes the next argument."""
    pos, opts, k = [], {}, 0
    while k < len(argv):
        x = argv[k]
        if x in valued:
            if k + 1 >= len(argv):
                return "option %s needs a value" % x
            opts[x] = argv[k + 1]
            k += 2
        elif x.startswith("--"):
            return "unknown option %s" % x
        else:
            pos.append(x)
            k += 1
    return pos, opts


def _err(msg):
    print(msg, file=sys.stderr)


def _gather_kit(sky, pub, src, name):
    """Step 1 of `kit`: everything the kit shows, as a dict, or an exit status (int) after one message. Nothing is printed or written.
    A null record (no source record) is handled here: for the star itself it is a refusal, for a star its proof uses it is a use
    whose record is None."""
    i, why = sky.find(name)
    if i is None:
        _err("NOT A STAR: " + why)
        return 1
    sid = sky.public(i)
    rec = sky.record(i)
    if rec is None:
        _err("no source record for %s" % sid)
        return 1
    file, first, stmt_end, text = rec[:4]
    if os.path.isabs(file) or ".." in file.replace("\\", "/").split("/"):
        raise SkyError("the record of star %d names a source file outside the source folder: %s" % (i, file))
    try:
        with open(os.path.join(src, file), encoding="utf-8") as f:
            lines = f.read().split("\n")
    except (OSError, UnicodeDecodeError) as e:
        _err("readkit: cannot read the source file %s: %s" % (os.path.join(src, file), e))
        return 2
    stmt_end, found = statement_end(lines, stmt_end)       # the atlas's last line can end before the statement's `:=`: re-read the end from the source
    if not found:
        _err("readkit: warning: no `:= by`, `:=` or `where` line ends the statement of %s before the next declaration; keeping the atlas line %d" % (sid, stmt_end))
    a, b = proof_window(lines, stmt_end)
    if b < a:
        _err("readkit: no proof lines follow line %d of %s (a statement with no indented proof): no kit for %s" % (stmt_end, file, sid))
        return 1
    edges = EdgeStore(pub).get(i)
    if not edges["ok"]:
        _err("readkit: the edge store cannot be read for star %d (%s)" % (i, edges["why"]))
        return 2
    rests, used_by = edges["rests"], edges["usedBy"]
    proof_uses = [(s, f, sky.record(s)) for s, f in rests if f & 2]
    # a definition is decided from the record's text and the display name; with no record, from the display name alone
    defs = [(s, f, r) for s, f, r in proof_uses if is_definition(r[3] if r else "", sky.display(s))]
    return {"i": i, "sid": sid, "file": file, "first": first, "stmt_end": stmt_end, "text": text, "lines": lines, "a": a, "b": b,
            "rests": rests, "used_by": used_by, "defs": defs, "uses": [u for u in proof_uses if u not in defs],
            "steps": step_ranges(lines, a, b)}


def _print_kit(sky, kit):
    """Step 2 of `kit`: print the kit."""
    lines, a, b, steps, uses, defs = kit["lines"], kit["a"], kit["b"], kit["steps"], kit["uses"], kit["defs"]
    print("STAR %d %s [%s]" % (kit["i"], kit["sid"], sky.display(kit["i"])))
    print("FILE %s  statement %d-%d  proof %d-%d\n" % (kit["file"], kit["first"], kit["stmt_end"], a, b))
    first, end = kit["first"], kit["stmt_end"]
    shown = "\n".join(lines[first - 1:end]) if 1 <= first <= end <= len(lines) else kit["text"]     # the doc-string and the whole statement, from the source
    print(shown.strip() + "\n\nPROOF")
    for n in range(a, b + 1):
        print("%5d  %s" % (n, lines[n - 1]))
    print("\nSTEPS (%d; each range starts at a top-level comment or tactic line)" % len(steps))
    for k, (x, y) in enumerate(steps, 1):
        hint = next((lines[n - 1].strip() for n in range(x, y + 1) if lines[n - 1].strip()), "")
        print("%3d. lines %d-%d  %s" % (k, x, y, hint[:90]))
    print("\nUSES (proof bit; %d of %d rests-on; S+P = also in the statement)" % (len(uses), len(kit["rests"])))
    for s, f, rec in uses:
        mark = "S+P" if f == 3 else "P"
        if rec is None:
            print("- %s %s [%s] (no source record)" % (mark, sky.public(s), sky.display(s)))
        else:
            print("- %s %s [%s] (%s:%s)\n    %s" % (mark, sky.public(s), sky.display(s), rec[0], rec[1], first_sentences(doc_of(rec[3])) or "(no doc-string)"))
    print("\nNOTATION (definitions the proof unfolds or names): " + ", ".join("%s [%s]" % (sky.public(s), sky.display(s)) for s, _f, _r in defs))
    print("\nUSED BY: " + ", ".join("%s [%s]" % (sky.public(s), sky.display(s)) for s, _f in kit["used_by"][:12]))


def _build_skeleton(sky, kit, ck):
    """Step 3 of `kit`: (skeleton text, refusals of the repository checker on it). Nothing is written to the output folder."""
    uses_lines = []
    for s, _f, rec in kit["uses"]:
        d = doc_of(rec[3]) if rec else ""
        title = re.match(r"\*\*(.+?)\*\*", d)
        label = title.group(1).rstrip(".").strip() if title else sky.public(s).split(".")[-1]
        uses_lines.append("- TODO %s: TODO {lean %s}" % (label, sky.public(s)))
    md = ["## What this proof uses"] + uses_lines + ["", "## Proof"]
    md += ["%d. TODO {lean lines %d-%d}" % (k, x, y) for k, (x, y) in enumerate(kit["steps"], 1)]
    md += ["", "## About this proof", "TODO", "", "## Not opened", "- TODO", ""]
    skeleton = "\n".join(md)
    with tempfile.TemporaryDirectory(prefix="readkit-") as tmp:      # the skeleton must pass the repository checker before it is written
        probe = os.path.join(tmp, "skeleton.md")
        with open(probe, "w", encoding="utf-8") as f:
            f.write(skeleton)
        refusals, _report = ck.check_reading(probe, statement_id=kit["sid"])
    return skeleton, refusals


def cmd_kit(name, pub, src, out, ck):
    for root, rn in ((pub, "--pub"), (src, "--src")):
        if _inside(out, root):
            _err("readkit: --out must not be inside %s (nothing is ever written there)" % rn)
            return 2
    try:
        sky = Sky(pub)
        kit = _gather_kit(sky, pub, src, name)
        if isinstance(kit, int):
            return kit
        _print_kit(sky, kit)
        skeleton, refusals = _build_skeleton(sky, kit, ck)
    except SkyError as e:
        _err("readkit: " + str(e))
        return 2
    except IndexError:
        _err("readkit: the edge store names a star that stars.json does not have: the two do not belong together")
        return 2
    if refusals:
        _err("\nREFUSED: the skeleton does not pass the repository checker, so it is not written:")
        for r in refusals:
            _err("  " + r)
        return 1
    path = os.path.join(out, kit["sid"] + ".md")
    try:
        os.makedirs(out, exist_ok=True)
        with open(path, "x", encoding="utf-8") as f:       # exclusive: never over an existing file
            f.write(skeleton)
    except FileExistsError:
        _err("\nREFUSED: %s exists; not overwritten" % path)
        return 1
    except OSError as e:
        _err("\nreadkit: cannot write %s: %s" % (path, e))
        return 2
    print("\nSKELETON written: %s" % path)
    return 0


def cmd_check(path, pub, ck):
    base = os.path.basename(path)
    stem = base[:-3] if base.endswith(".md") else base
    try:
        refusals, report = ck.check_reading(path, statement_id=stem)
        with open(path, encoding="utf-8") as f:
            text = f.read()
        sky = Sky(pub)
    except (OSError, UnicodeDecodeError, SkyError) as e:
        _err("readkit: cannot read: %s" % e)
        return 2
    if refusals:
        for r in refusals:
            print(r)
        _err("REFUSED by the repository checker")
        return 1
    for ln in report:
        print(ln)
    if not sky.has_name(stem):
        print("REFUSED by readkit: the statement %s is not a star of the sky, so a reading of it cannot be placed" % stem)
        return 1
    # names are ADVISORY: the host build (rule N, the compiled index) decides, and that index includes names outside this development
    names = sorted(set(re.findall(r"\{lean (?!lines )([^\s}]+)(?: in [^}]*)?\}", text)))
    outside = [n for n in names if not sky.has_name(n)]
    for group, test in (("not a star of the sky", lambda n: n.startswith("New.")), ("outside the development (Mathlib or other)", lambda n: not n.startswith("New."))):
        for n in (x for x in outside if test(x)):
            hints = sorted({sky.public(k) for k in range(len(sky)) if sky.public(k).endswith("." + n)})[:3]
            print("  advisory, %s: %s" % (group, n) + ("; did you mean %s" % ", ".join(hints) if hints else ""))
    print("  names: %d of %d are stars" % (len(names) - len(outside), len(names)) + ("; the host build decides the rest" if outside else ""))
    todo = [k + 1 for k, ln in enumerate(text.split("\n")) if "TODO" in ln]
    if todo:
        print("REFUSED by readkit: TODO left on line%s %s" % ("s" if len(todo) > 1 else "", ", ".join(map(str, todo))))
        return 1
    return 0


def cmd_doc(names, pub, src=None):
    """With `src`, the printed range ends at the statement's last line as read from the source; without it, at the atlas's."""
    sky = Sky(pub)
    status = 0
    for name in names:
        i, why = sky.find(name)
        if i is None:
            print("== %s: NOT A STAR (%s)" % (name, why))
            status = 1
            continue
        rec = sky.record(i)
        if rec is None:
            print("== %s: no source record" % sky.public(i))
            status = 1
            continue
        file, first, stmt_end, text = rec[:4]
        if src is not None:
            if os.path.isabs(file) or ".." in file.replace("\\", "/").split("/"):
                raise SkyError("the record of %s names a source file outside the source folder: %s" % (sky.public(i), file))
            try:
                with open(os.path.join(src, file), encoding="utf-8") as f:
                    stmt_end, found = statement_end(f.read().split("\n"), stmt_end)
                if not found:
                    _err("readkit: warning: no `:= by`, `:=` or `where` line ends the statement of %s before the next declaration; keeping the atlas line %d" % (sky.public(i), stmt_end))
            except (OSError, UnicodeDecodeError) as e:
                _err("readkit: warning: cannot read the source file %s (%s); the range of %s is the atlas's" % (os.path.join(src, file), e, sky.public(i)))
        print("== %s [%s] %s:%s-%s\n%s\n" % (sky.public(i), sky.display(i), file, first, stmt_end, doc_of(text) or "(no doc-string)"))
    return status


def main(argv):
    if argv in (["--help"], ["-h"]):
        print(USAGE)
        return 0
    if not argv or argv[0] not in ("kit", "check", "doc"):
        _err(USAGE)
        return 2
    cmd = argv[0]
    parsed = _parse(argv[1:], ("--pub", "--src", "--out", "--repo"))
    if isinstance(parsed, str):
        _err("readkit: " + parsed + "\n" + USAGE)
        return 2
    pos, opts = parsed
    try:
        if cmd == "kit":
            if len(pos) != 1 or "--pub" not in opts or "--src" not in opts:
                _err(USAGE)
                return 2
        elif "--pub" not in opts or "--out" in opts or (cmd == "check" and ("--src" in opts or len(pos) != 1)) \
                or (cmd == "doc" and (not pos or "--repo" in opts)):
            _err(USAGE)
            return 2
        ck = None
        if cmd in ("kit", "check"):         # the checker is found, or refused in one line, before anything is read or printed
            try:
                ck = _load_checker(opts.get("--repo") or os.environ.get("READKIT_REPO") or None)
            except CheckerError as e:
                _err(str(e))
                return 2
        if cmd == "kit":
            return cmd_kit(pos[0], opts["--pub"], opts["--src"], opts.get("--out", "drafts"), ck)
        return cmd_check(pos[0], opts["--pub"], ck) if cmd == "check" else cmd_doc(pos, opts["--pub"], opts.get("--src"))
    except SkyError as e:
        _err("readkit: " + str(e))
        return 2


# ---------------------------------------------------------------- self-test
# Fixtures are written by the cases from known lists, never by the code under test; the edge blocks are encoded HERE.

_CASES = []


def _case(cid):
    def deco(fn):
        _CASES.append((cid, fn))
        return fn
    return deco


def _eq(actual, expected, what=""):
    if actual != expected:
        raise AssertionError("%s: got %r, expected %r" % (what, actual, expected))


def _true(cond, what):
    if not cond:
        raise AssertionError(what)


def _run(argv):
    """(exit status, stdout, stderr) of main(argv), never raising."""
    out, err = io.StringIO(), io.StringIO()
    code = 0
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        try:
            code = main(argv)
        except SystemExit as e:
            code = e.code if isinstance(e.code, int) else (0 if e.code is None else 1)
    return code, out.getvalue(), err.getvalue()


def _write(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb" if isinstance(data, bytes) else "w", **({} if isinstance(data, bytes) else {"encoding": "utf-8"})) as f:
        f.write(data)


def _read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def _tree_hash(root):
    h = hashlib.sha256()
    for d, dirs, files in os.walk(root):
        dirs.sort()
        for n in sorted(files):
            p = os.path.join(d, n)
            h.update(os.path.relpath(p, root).encode() + b"\0")
            with open(p, "rb") as f:
                h.update(f.read())
        for n in dirs:
            h.update(os.path.relpath(os.path.join(d, n), root).encode() + b"/\0")
    return h.hexdigest()


def _enc_list(rows):
    off, tg, fl = [0], [], []
    for r in rows:
        tg += [t for t, _f in r]
        fl += [f for _t, f in r]
        off.append(len(tg))
    b = struct.pack("<%dI" % len(off), *off) + struct.pack("<%dI" % len(tg), *tg) + bytes(fl)
    return b + b"\0" * ((-len(fl)) % 4)


def _enc_block(first, out_rows, in_rows):
    return b"EDG1" + struct.pack("<II", first, len(out_rows)) + _enc_list(out_rows) + _enc_list(in_rows)


def _b64(raw, wrap=76):
    t = base64.b64encode(raw).decode("ascii")
    return "\n".join(t[k:k + wrap] for k in range(0, len(t), wrap)) + "\n"


def _make_edges(pub, block, out_rows, in_rows, overrides=None, header_edit=None):
    """Write pub/edges/ from known per-star lists. `overrides`: block number -> raw bytes replacing that block's encoding.
    Returns the list of raw blocks."""
    n = len(out_rows)
    raws = []
    files = [{"file": "routes.bin", "bytes": 7}]
    for bn in range((n + block - 1) // block):
        first = bn * block
        cnt = min(block, n - first)
        raw = _enc_block(first, out_rows[first:first + cnt], in_rows[first:first + cnt])
        if overrides and bn in overrides:
            raw = overrides[bn]
        raws.append(raw)
        files.append({"file": "edges-%03d.bin" % bn, "bytes": len(raw)})
        _write(os.path.join(pub, "edges", "edges-%03d.bin.b64.txt" % bn), _b64(raw))
    hdr = {"block": block, "edition": "readable", "files": files, "star_file_nodes": n}
    if header_edit:
        header_edit(hdr)
    _write(os.path.join(pub, "edges", "header.json"), json.dumps(hdr))
    return raws


def _small_lists():
    """12 stars, block 5: known lists with flags 1, 2, 3 and empty rows."""
    out_rows = [[(1, 2), (2, 2), (3, 1), (4, 3), (5, 2), (6, 2), (7, 2), (8, 2), (9, 2)], [(9, 2)], [], [], [(9, 1)],
                [(9, 2), (2, 3)], [], [], [], [], [(11, 2)], [(10, 3)]]
    in_rows = [[] for _ in out_rows]
    for s, row in enumerate(out_rows):
        for t, f in row:
            in_rows[t].append((s, f))
    return out_rows, in_rows


_TEXT = {
    0: "/-- **Main result.** The main statement. -/\ntheorem main_thm (x : Nat) : x = x := by",
    1: "/-- **Helper bound.** The helper holds. A second sentence. -/\nlemma helper : True := by",
    2: "/-- **Box.** A box. -/\ndef Box : Type := Nat",
    3: "/-- **Only statement.** Used in the statement. -/\nlemma stmt_only : True := by",
    4: "/-- **Both uses.** Used in both. -/\nlemma both : True := by",
    5: "/-- Wrapper. -/\n@[simp] protected noncomputable def Wrap : Nat := 0",
    6: "lemma hidden : True := by",
    7: "/-- **Shown as a definition.** -/\nlemma shown_def : True := by",
    8: "/-- This lemma talks about a def and a structure. -/\nlemma def_word : True := by",
    9: "lemma lastlemma : True := by",
    10: "/-- First private duplicate. -/\nlemma dup : True := by",
    11: "/-- Second private duplicate. -/\nlemma dup : True := by",
}
_NAMES = ["New.Top.main_thm", "New.L.helper", "New.D.Box", "New.L.stmt_only", "New.L.both", "New.D.Wrap",
          "_private.New.Mod.0.New.L.hidden", "New.L.shown_def", "New.L.def_word", "New.L.lastlemma",
          "_private.New.A.0.New.L.dup", "_private.New.B.0.New.L.dup"]
_DISPLAY = ["Theorem 9.9", "Lemma 1.1", "Definition 2.1", "Lemma 1.2", "Lemma 1.3", "Lemma 2.2", "Lemma 1.4", "Definition 1.2.3",
            "Lemma 1.5", "Lemma 1.6", "Lemma 3.1", "Lemma 3.2"]
_MAIN = ["/-- **Main result.** The main statement. -/",
         "theorem main_thm (x : Nat) : x = x := by",
         "  have h : True := trivial",
         "  -- Step A",
         "  simp",
         "  exact foo",
         "",
         "  -- Step B",
         "  rfl",
         "",
         "theorem next : True := trivial",
         ""]


def _make_world(root):
    """(pub, src, out_rows) of a fixture sky of 12 stars; star 0's USES are stars 1, 4, 6, 8, 9; notation 2, 5, 7."""
    pub, src = os.path.join(root, "pub"), os.path.join(root, "src")
    out_rows, in_rows = _small_lists()
    _write(os.path.join(pub, "stars.json"), json.dumps({"names": _NAMES, "display": _DISPLAY}))
    recs = [["Main.lean", 1, 2, _TEXT[i], 0] for i in range(12)]
    recs[3][0] = "Missing.lean"            # star 3: its source file does not exist
    recs[9][1:3] = [11, 11]                # star 9: the statement ends on the last line with text, so the proof window is empty
    _write(os.path.join(pub, "lean", "000.json"), json.dumps(recs))
    _make_edges(pub, 5, out_rows, in_rows)
    _write(os.path.join(src, "Main.lean"), "\n".join(_MAIN))
    return pub, src, out_rows


@_case("RK-EDGE-ROUND")
def _t_edge_round(tmp):
    pub, _src, out_rows = _make_world(os.path.join(tmp, "w"))
    _o, in_rows = _small_lists()
    store = EdgeStore(pub)
    for i in range(12):
        r = store.get(i)
        _eq(r.get("ok"), True, "star %d ok" % i)
        _eq([list(x) for x in r["rests"]], [list(x) for x in out_rows[i]], "rests of %d" % i)
        _eq([list(x) for x in r["usedBy"]], [list(x) for x in in_rows[i]], "usedBy of %d" % i)
    _true({f for row in out_rows for _t, f in row} == {1, 2, 3}, "fixture has all three flags")
    _eq(EdgeStore(pub).get(0)["ok"], True, "a fresh store reads the same files")


@_case("RK-EDGE-RANGE")
def _t_edge_range(tmp):
    pub, _src, _o = _make_world(os.path.join(tmp, "w"))
    store = EdgeStore(pub)
    for bad in (-1, 12, 13, 10 ** 20, 1.5, "3", None, True, [1], float("nan")):
        r = store.get(bad)
        _eq(r, {"ok": False, "why": "range"}, "index %r" % (bad,))
    _true(store.get(11)["ok"] and store.get(0)["ok"], "the first and the last star are in range")


@_case("RK-EDGE-LOAD")
def _t_edge_load(tmp):
    pub, _src, _o = _make_world(os.path.join(tmp, "w"))
    store = EdgeStore(pub)
    blk1 = os.path.join(pub, "edges", "edges-001.bin.b64.txt")
    saved = _read(blk1)
    os.remove(blk1)
    _eq(store.get(7), {"ok": False, "why": "load"}, "a missing block")
    _true(store.get(0)["ok"], "a star in another block still reads")
    _write(blk1, saved)
    _true(store.get(7)["ok"], "a load failure is not remembered: once the file is back the star reads")
    os.remove(blk1)
    os.makedirs(blk1)
    _eq(EdgeStore(pub).get(7), {"ok": False, "why": "load"}, "an unreadable block (a folder in its place)")
    shutil.rmtree(blk1)
    hdr = os.path.join(pub, "edges", "header.json")
    saved_h = _read(hdr)
    os.remove(hdr)
    _eq(EdgeStore(pub).get(0), {"ok": False, "why": "load"}, "a missing header")
    _write(hdr, "{not json")
    _eq(EdgeStore(pub).get(0), {"ok": False, "why": "load"}, "a header that is not JSON")
    _write(hdr, saved_h)
    _eq(EdgeStore(os.path.join(tmp, "nowhere")).get(0), {"ok": False, "why": "load"}, "no pub folder")
    _eq(EdgeStore(os.path.join(tmp, "nowhere")).get(-1), {"ok": False, "why": "range"}, "range is decided before any file is read")


@_case("RK-EDGE-FORMAT")
def _t_edge_format(tmp):
    out_rows, in_rows = _small_lists()
    good = _enc_block(0, out_rows[0:5], in_rows[0:5])

    def store_with(name, raw=None, header_edit=None, text=None):
        pub = os.path.join(tmp, name)
        _make_edges(pub, 5, out_rows, in_rows, overrides={0: raw} if raw is not None else None, header_edit=header_edit)
        if text is not None:
            _write(os.path.join(pub, "edges", "edges-000.bin.b64.txt"), text)
        return EdgeStore(pub)

    def fmt(store, what, i=0):
        _eq(store.get(i), {"ok": False, "why": "format"}, what)

    _true(store_with("g", good).get(0)["ok"], "the hand-built block itself reads")
    # a block whose decoded length disagrees with the header (header says one length, the file holds another)
    pub = os.path.join(tmp, "len")
    _make_edges(pub, 5, out_rows, in_rows)
    _write(os.path.join(pub, "edges", "edges-000.bin.b64.txt"), _b64(good + b"\0\0\0\0"))
    fmt(EdgeStore(pub), "decoded length disagrees with the header (4 bytes more)")
    pub = os.path.join(tmp, "len2")
    _make_edges(pub, 5, out_rows, in_rows)
    _write(os.path.join(pub, "edges", "edges-000.bin.b64.txt"), _b64(good[:-4]))
    fmt(EdgeStore(pub), "decoded length disagrees with the header (4 bytes fewer)")
    # the same disagreement with a block that is VALID in itself: only the header's length can refuse it
    def wrong_size(h):
        for e in h["files"]:
            if e["file"] == "edges-000.bin":
                e["bytes"] += 4
    fmt(store_with("len3", good, header_edit=wrong_size), "a valid block whose length is not the header's `bytes`")
    # a header entry with no `bytes` carries no expectation: trailing bytes are then caught by the format itself
    def nobytes(h):
        for e in h["files"]:
            e.pop("bytes", None)
    _true(store_with("nb", good, header_edit=nobytes).get(0)["ok"], "no `bytes` in the header: no length expectation")
    fmt(store_with("nb2", good + b"\0\0\0\0", header_edit=nobytes), "trailing bytes beyond the padded length")
    # base64 padding is as strict as rests.js's atob: a text that already holds an `=` is never padded further
    # (`QQ=` is 3 mod 4 with one `=`, which atob refuses); a block of raw length 1 mod 3 encodes to `XX==`, and `XX=` is not that block
    for extra in range(0, 12):
        rows = [list(r) for r in out_rows[0:5]]
        rows[0] = rows[0] + [(t, 2) for t in range(extra % 5 + 1)] * (extra // 5 + 1)
        cand = _enc_block(0, rows, in_rows[0:5])
        if len(cand) % 3 == 1:
            break
    _eq(len(cand) % 3, 1, "the padding fixture: a block of raw length 1 mod 3")
    full = base64.b64encode(cand).decode("ascii")
    _true(full.endswith("==") and not full.endswith("==="), "its text ends in two `=`")
    _true(store_with("pad_ok", cand, text=full + "\n").get(0)["ok"], "the well-padded text reads")
    _true(store_with("pad_none", cand, text=full.rstrip("=") + "\n").get(0)["ok"], "a text with no `=` at all is still padded (as atob does)")
    fmt(store_with("pad_one", cand, text=full[:-1] + "\n"), "one `=` where two are needed: format, as rests.js (atob throws)")
    fmt(store_with("pad_qq", None, text="QQ=\n"), "QQ= is a format error")
    # block-level format errors
    fmt(store_with("magic", b"XDG1" + good[4:]), "bad magic")
    fmt(store_with("first", good[:4] + struct.pack("<I", 5) + good[8:]), "first star does not match the block number")
    fmt(store_with("count", good[:8] + struct.pack("<I", 4) + good[12:]), "count does not match the block")
    fmt(store_with("short", good[:11]), "shorter than 12 bytes")
    fmt(store_with("trunc", good[:-8]), "truncated block")
    fmt(store_with("b64", None, text="@@@ not base64 @@@\n"), "not base64")
    fmt(store_with("empty", None, text=""), "empty block file")
    # offsets: first offset must be 0, offsets must not decrease
    fmt(store_with("off0", good[:12] + struct.pack("<I", 1) + good[16:]), "first offset not 0")
    off = list(struct.unpack("<6I", good[12:36]))
    off[2], off[3] = off[3] + 1, off[2]
    fmt(store_with("offdec", good[:12] + struct.pack("<6I", *off) + good[36:]), "offsets decrease")
    # a target out of range and a flag out of range
    tpos = 12 + 4 * 6
    fmt(store_with("tgt", good[:tpos] + struct.pack("<I", 12) + good[tpos + 4:]), "target >= star_file_nodes")
    m = struct.unpack("<I", good[12 + 4 * 5:12 + 4 * 6])[0]
    fpos = tpos + 4 * m
    for bad_flag in (0, 4):
        fmt(store_with("flag%d" % bad_flag, good[:fpos] + bytes([bad_flag]) + good[fpos + 1:]), "flag %d" % bad_flag)
    # header-level format errors
    def hdr_set(**kw):
        def edit(h):
            h.update(kw)
        return edit
    fmt(store_with("h1", header_edit=hdr_set(block=0)), "block < 1")
    fmt(store_with("h2", header_edit=hdr_set(block="5")), "block not an integer")
    fmt(store_with("h3", header_edit=hdr_set(star_file_nodes=0)), "star_file_nodes < 1")
    fmt(store_with("h4", header_edit=hdr_set(files={"x": 1})), "files not a list")
    fmt(store_with("h5", header_edit=lambda h: h.pop("block")), "block missing")
    def drop_block1(h):
        h["files"] = [e for e in h["files"] if e["file"] != "edges-001.bin"]
    fmt(store_with("h6", header_edit=drop_block1), "block 1 not listed in the header", i=7)
    pub = os.path.join(tmp, "h7")
    _make_edges(pub, 5, out_rows, in_rows)
    _write(os.path.join(pub, "edges", "header.json"), json.dumps([1, 2]))
    fmt(EdgeStore(pub), "header is a JSON list")
    # a different star count in the header than the blocks hold
    fmt(store_with("h8", header_edit=hdr_set(star_file_nodes=11)), "star_file_nodes disagrees with the last block's count", i=10)


@_case("RK-NAME")
def _t_name(tmp):
    pub, _src, _o = _make_world(os.path.join(tmp, "w"))
    sky = Sky(pub)
    _eq(sky.find("New.L.helper"), (1, None), "full name")
    _eq(sky.find("_private.New.Mod.0.New.L.hidden"), (6, None), "full private name")
    _eq(sky.find("New.L.hidden"), (6, None), "public name of a private declaration")
    _eq(sky.find("3"), (3, None), "star index")
    _eq(sky.find("0"), (0, None), "star index 0")
    for bad in ("New.L.hel", "helper", "L.helper", "New.L.helperx", "new.l.helper", "99", "12", "", "New.L"):
        i, why = sky.find(bad)
        _true(i is None and why, "unknown name %r is reported, not guessed (got %r, %r)" % (bad, i, why))
    i, why = sky.find("New.L.dup")
    _true(i is None and "ambiguous" in why, "a public name shared by two stars is ambiguous (got %r, %r)" % (i, why))
    _eq(sky.find("_private.New.A.0.New.L.dup"), (10, None), "the full name of one of two duplicates")
    _eq(sky.find("_private.New.B.0.New.L.dup"), (11, None), "the full name of the other")
    _eq(sky.public(6), "New.L.hidden", "public name")


@_case("RK-USES-DEF")
def _t_uses_def(tmp):
    for kw in ("def", "abbrev", "structure", "class", "instance", "inductive", "opaque"):
        _true(is_definition("/-- A doc. -/\n%s Foo : Type := Nat" % kw, "Lemma 1"), "%s is a definition" % kw)
    _true(is_definition("/-- Doc. -/\n@[simp, inline]\nprivate noncomputable def f := 1", "Lemma 1"), "attributes and modifiers")
    _true(is_definition("/-- Doc. -/\n@[reducible] protected abbrev A := Nat", "Lemma 1"), "attribute then modifier then abbrev")
    _true(is_definition("/-- Doc. -/\nscoped instance : Foo := x", "Lemma 1"), "scoped instance")
    _true(is_definition("def f := 1", "Lemma 1"), "no doc-string")
    _true(is_definition("/-- Doc. -/\n  -- a comment\ndef f := 1", "Lemma 1"), "a comment before the keyword")
    for kw in ("theorem", "lemma", "example"):
        _true(not is_definition("/-- A doc. -/\n%s foo : True := by" % kw, "Lemma 1"), "%s is not a definition" % kw)
    _true(not is_definition("/-- This is about a def and a structure. -/\nlemma class_foo : True := by", "Lemma 1"),
          "the word def inside the doc-string, and class inside the name, do not count")
    _true(not is_definition("/-- Doc. -/\n@[simp, def_like] theorem t : True := by", "Lemma 1"), "a keyword inside an attribute does not count")
    _true(not is_definition("/-- Doc. -/\nlemma l : True := by", "Lemma 1.1"), "an ordinary lemma")
    _true(is_definition("/-- Doc. -/\nlemma l : True := by", "Definition 1.2.3"), "a display name `Definition 1.2.3`")
    for w in ("Definition", "Structure", "Abbreviation", "Class", "Instance", "Inductive"):
        _true(is_definition("lemma l : True := by", "%s 4.5" % w), "display name %s" % w)
    _true(not is_definition("lemma l : True := by", "Lemma Definition"), "only the first word of the display name counts")


def _kit_uses(out):
    """(uses, notation) star names read off the `kit` output."""
    uses, notation, mode = [], None, None
    for ln in out.split("\n"):
        if ln.startswith("USES"):
            mode = "u"
        elif ln.startswith("NOTATION"):
            mode = "n"
            notation = [x.strip().split(" ")[0] for x in ln.split(":", 1)[1].split(", ")] if ":" in ln and ln.split(":", 1)[1].strip() else []
        elif ln.startswith("USED BY"):
            mode = None
        elif mode == "u":
            m = re.match(r"- (P|S\+P) (\S+) ", ln)
            if m:
                uses.append(m.group(2))
    return uses, notation


@_case("RK-USES")
def _t_uses(tmp):
    pub, src, _o = _make_world(os.path.join(tmp, "w"))
    code, out, err = _run(["kit", "New.Top.main_thm", "--pub", pub, "--src", src, "--out", os.path.join(tmp, "o")])
    _eq(code, 0, "kit exits 0 (stderr %r)" % err)
    uses, notation = _kit_uses(out)
    _eq(sorted(uses), sorted(["New.L.helper", "New.L.both", "New.L.hidden", "New.L.def_word", "New.L.lastlemma"]), "USES: proof bit, no definition")
    _eq(sorted(notation), sorted(["New.D.Box", "New.D.Wrap", "New.L.shown_def"]), "NOTATION: the definitions")
    _true("New.L.stmt_only" not in uses and "New.L.stmt_only" not in notation, "a statement-only use (flag 1) is in neither list")
    _true("- S+P New.L.both" in out and "- P New.L.helper" in out, "S+P marks a use in both the statement and the proof")


def _null_world(root, nulls):
    """The fixture sky with the records of the stars `nulls` replaced by null (as star 1323 of the real sky)."""
    pub, src, _o = _make_world(root)
    p = os.path.join(pub, "lean", "000.json")
    recs = json.loads(_read(p))
    for i in nulls:
        recs[i] = None
    _write(p, json.dumps(recs))
    return pub, src


@_case("RK-NULLREC")
def _t_nullrec(tmp):
    # a null record is "no record", not an error; a record of the wrong shape that is not null stays a format error (exit 2)
    pub, src = _null_world(os.path.join(tmp, "n6"), [6])
    _eq(Sky(pub).record(6), None, "a null record reads as no record")
    _true(Sky(pub).record(1) is not None, "the other records read")
    out = os.path.join(tmp, "o6")
    code, so, err = _run(["kit", "New.Top.main_thm", "--pub", pub, "--src", src, "--out", out])
    _eq(code, 0, "kit on a star whose proof uses a no-record star exits 0 (stderr %r)" % err)
    uses, notation = _kit_uses(so)
    _eq(sorted(uses), sorted(["New.L.helper", "New.L.both", "New.L.hidden", "New.L.def_word", "New.L.lastlemma"]), "the no-record use is still a use")
    _true("- P New.L.hidden [Lemma 1.4] (no source record)" in so, "listed with (no source record) in place of file:line (%r)" % so)
    _eq(sorted(notation), sorted(["New.D.Box", "New.D.Wrap", "New.L.shown_def"]), "a no-record lemma is not a definition")
    t = _read(os.path.join(out, "New.Top.main_thm.md"))
    _true("- TODO hidden: TODO {lean New.L.hidden}" in t.split("\n"), "its Uses line is written as for any other use")
    # decided from the display name alone: a no-record star shown as a Definition is notation
    pub7, src7 = _null_world(os.path.join(tmp, "n7"), [7])
    code, so, err = _run(["kit", "New.Top.main_thm", "--pub", pub7, "--src", src7, "--out", os.path.join(tmp, "o7")])
    _eq(code, 0, "kit with a no-record definition exits 0 (stderr %r)" % err)
    uses, notation = _kit_uses(so)
    _eq(sorted(notation), sorted(["New.D.Box", "New.D.Wrap", "New.L.shown_def"]), "the no-record star with display `Definition ...` is in NOTATION")
    _true("New.L.shown_def" not in uses, "and not in USES")
    # kit on the no-record star itself: exit 1, one line, nothing written
    o2 = os.path.join(tmp, "o2")
    code, so, err = _run(["kit", "New.L.hidden", "--pub", pub, "--src", src, "--out", o2])
    _eq((code, so, err.strip()), (1, "", "no source record for New.L.hidden"), "kit on a no-record star")
    _true(not os.path.exists(o2), "nothing written")
    # doc: A, the no-record line, B; exit 1
    code, so, err = _run(["doc", "New.L.helper", "New.L.hidden", "New.L.both", "--pub", pub])
    _eq(code, 1, "doc with a no-record name exits 1")
    _true("New.L.hidden: no source record" in so, "the no-record line is printed (%r)" % so)
    a, mid, b = so.find("New.L.helper"), so.find("New.L.hidden: no source record"), so.find("New.L.both")
    _true(0 <= a < mid < b, "A, then the no-record line, then B (%r)" % so)
    # a record of the wrong SHAPE that is not null stays a format error: exit 2
    p = os.path.join(pub, "lean", "000.json")
    recs = json.loads(_read(p))
    recs[6] = ["Main.lean", 1]
    _write(p, json.dumps(recs))
    code, so, err = _run(["kit", "New.Top.main_thm", "--pub", pub, "--src", src, "--out", os.path.join(tmp, "o3")])
    _eq(code, 2, "a record of the wrong shape: exit 2")
    code, so, err = _run(["doc", "New.L.hidden", "--pub", pub])
    _eq(code, 2, "doc on a record of the wrong shape: exit 2")


@_case("RK-STEPS-WINDOW")
def _t_window(tmp):
    L = ["thm : x := by", "  a", "", "  b", "", "", "next", "  stray"]
    _eq(proof_window(L, 1), (2, 4), "interior blank kept, trailing blanks trimmed, stops at an unindented line")
    L = ["thm := by", "  a", "  b"]       # no trailing newline: the last line is part of the proof
    _eq(proof_window(L, 1), (2, 3), "last line of a file with no final newline")
    L = ["thm := by", "", "  a", "x"]
    _eq(proof_window(L, 1), (2, 3), "the window starts at statement_last_line + 1 even when that line is blank")
    a, b = proof_window(["thm := foo", "next"], 1)
    _true(b < a, "no proof lines: an empty window")


# A statement that holds `-- (a)` / `-- (b)` comment lines, as the real 7.3.404 and the exchange theorem do. The atlas ends it at line 4
# (between the two comments); the statement really ends at line 6, the line ending `:= by`.
_CMT = ["/-- **Main result.** The main statement. -/",     # 1
        "theorem main_thm (x : Nat)",                       # 2
        "    -- (a) the first part",                        # 3
        "    (h : x = x)",                                  # 4  <- the atlas statement_last_line
        "    -- (b) the second part",                       # 5
        "    : x = x := by",                                # 6  <- the real end
        "  have h : True := trivial",                       # 7
        "  -- Step A",                                      # 8
        "  simp",                                           # 9
        "  exact foo",                                      # 10
        "",                                                 # 11
        "  -- Step B",                                      # 12
        "  rfl",                                            # 13
        "",                                                 # 14
        "theorem next : True := trivial",                   # 15
        ""]


def _cmt_world(root, atlas_end=4, lines=None):
    """The fixture sky with star 0's source replaced by `_CMT` (or `lines`) and its atlas statement_last_line set to `atlas_end`."""
    pub, src, _o = _make_world(root)
    p = os.path.join(pub, "lean", "000.json")
    recs = json.loads(_read(p))
    L = _CMT if lines is None else lines
    recs[0][1:3] = [1, atlas_end]
    recs[0][3] = "\n".join(L[:atlas_end])
    _write(p, json.dumps(recs))
    _write(os.path.join(src, "Main.lean"), "\n".join(L))
    return pub, src


@_case("RK-STMTEND")
def _t_stmtend(tmp):
    # the rule: from the atlas line forward, the first line that, with a trailing `-- comment` and trailing blanks removed, ends `:= by`, `:=` or `where`
    _eq(statement_end(_CMT, 4), (6, True), "atlas line inside a statement with comments: scanned forward to the `:= by` line")
    _eq(statement_end(_CMT, 2), (6, True), "from an earlier atlas line too")
    _eq(statement_end(_CMT, 6), (6, True), "an atlas line that already ends `:= by` is unchanged")
    _eq(statement_end(["theorem t (x : Nat) : x = x := by -- why", "  rfl"], 1), (1, True), "a trailing comment after `:= by` is removed")
    _eq(statement_end(["def f (x : Nat) : Nat :=", "  x"], 1), (1, True), "`:=` at the end of the line")
    _eq(statement_end(["structure S where", "  x : Nat"], 1), (1, True), "`where` at the end of the line")
    _eq(statement_end(["instance : Foo", "    -- note", "  Bar where", "  x := 1"], 1), (3, True), "a `where` line ends the signature")
    _eq(statement_end(["theorem t (a : A)", "  -- a note := by", "  : B := by", "  rfl"], 1), (3, True), "a `:= by` inside a comment line does not end it")
    _eq(statement_end(["theorem t (a : A)  -- keep := by here", "  : B := by", "  rfl"], 1), (2, True), "nor does one in a trailing comment")
    # no terminator before the next declaration: the atlas line, and the flag says so
    for nxt in ("/-- doc. -/", "theorem n : True := by", "lemma n : True := by", "def n : Nat := 1", "structure N where", "instance : N := x",
                "abbrev n : Nat := 1"):
        _eq(statement_end(["theorem t (x : Nat)", "  : x = x", "", nxt, "  rfl"], 1), (1, False), "stops at the next declaration: %r" % nxt)
    _eq(statement_end(["theorem t (x : Nat)", "  : x = x"], 1), (1, False), "the end of the file")
    # a term-mode statement whose atlas line already holds its top-level `:=`: no scan into the body
    _eq(statement_end(["theorem t : A := foo", "  (by", "    have h : B := by", "      simp)", ""], 1), (1, True), "a term-mode proof is not scanned into")
    # a `:=` inside a binder is not top level
    _eq(statement_end(["theorem t (n : Nat := 3)", "  : n = n := by", "  rfl"], 1), (2, True), "a `:=` inside parentheses is a default value, not the end")
    _eq(statement_end(["lemma t (x : A) :", "    p x ∧", "    q x ∧", "    r x := by", "  simp"], 3), (4, True), "an atlas line one early, no comment involved")
    # a `let` of the statement itself (as in the exchange theorem) is not the declaration's `:=`
    _eq(statement_end(["theorem t (a : A) :", "  let c : A := a", "  -- (a) note", "  c = a := by", "  rfl"], 2), (4, True), "`let c : T := e` inside the statement")
    # end to end: the printed numbers, the statement block and the steps
    pub, src = _cmt_world(os.path.join(tmp, "c"))
    out = os.path.join(tmp, "d")
    code, so, err = _run(["kit", "New.Top.main_thm", "--pub", pub, "--src", src, "--out", out])
    _eq(code, 0, "kit exits 0 (stderr %r)" % err)
    _true("FILE Main.lean  statement 1-6  proof 7-13\n" in so, "FILE line: statement 1-6, proof from 7 (got %r)" % so.split("\n")[1])
    head, proof = so.split("\nPROOF\n", 1)
    for k in (2, 3, 4, 5, 6):
        _true(_CMT[k - 1] in head, "the whole statement is printed above PROOF: line %d" % k)
    _true("-- (a) the first part" in head and "-- (b) the second part" in head and "**Main result.**" in head, "comment lines and the doc-string are in the STAR block")
    _true(proof.startswith("    7  "), "the proof listing starts at line 7 (got %r)" % proof[:12])
    _true("-- (a)" not in proof.split("\nSTEPS")[0] and "-- (b)" not in proof.split("\nSTEPS")[0], "no statement line is printed under PROOF")
    steps = [ln for ln in so.split("\n") if re.match(r"\s*\d+\. lines ", ln)]
    _eq([re.match(r"\s*\d+\. lines (\d+-\d+)", s).group(1) for s in steps], ["7-7", "8-11", "12-13"], "steps start at the proof's own comments only")
    _true(not any("(a)" in s or "(b)" in s for s in steps), "no step is hinted by a statement comment")
    t = _read(os.path.join(out, "New.Top.main_thm.md"))
    _eq([ln for ln in t.split("\n") if re.match(r"\d+\. ", ln)], ["1. TODO {lean lines 7-7}", "2. TODO {lean lines 8-11}", "3. TODO {lean lines 12-13}"],
        "the skeleton's steps lie inside the proof window")
    # the atlas line on the other side of a comment gives the same answer
    pub2, src2 = _cmt_world(os.path.join(tmp, "c2"), atlas_end=2)
    code, so2, err = _run(["kit", "New.Top.main_thm", "--pub", pub2, "--src", src2, "--out", os.path.join(tmp, "d2")])
    _true(code == 0 and "statement 1-6  proof 7-13\n" in so2, "atlas line 2: the same corrected range (got %r)" % so2.split("\n")[1])
    # doc: the corrected last line with --src; the atlas range without it
    code, so, err = _run(["doc", "New.Top.main_thm", "--pub", pub, "--src", src])
    _true(code == 0 and "Main.lean:1-6\n" in so, "doc with --src prints the corrected range (got %r)" % so)
    code, so, err = _run(["doc", "New.Top.main_thm", "--pub", pub])
    _true(code == 0 and "Main.lean:1-4\n" in so, "doc without --src prints the atlas range (got %r)" % so)
    # no terminator before the next declaration: the atlas line, one warning on stderr naming the star
    pub3, src3 = _cmt_world(os.path.join(tmp, "c3"), atlas_end=2, lines=["/-- **Main result.** x. -/", "theorem main_thm (x : Nat)", "  (h : x = x)", "",
                                                                         "theorem next : True := by", "  rfl", ""])
    code, so3, err3 = _run(["kit", "New.Top.main_thm", "--pub", pub3, "--src", src3, "--out", os.path.join(tmp, "d3")])
    _eq(code, 0, "the fallback still produces a kit (stderr %r)" % err3)
    _true("statement 1-2  proof 3-3\n" in so3, "the fallback keeps the atlas line (got %r)" % so3.split("\n")[1])
    warn = [ln for ln in err3.split("\n") if ln.strip()]
    _true(len(warn) == 1 and "New.Top.main_thm" in warn[0] and "warning" in warn[0].lower(), "one warning line naming the star (got %r)" % err3)
    # control: no comment in the statement, the numbers do not change
    pub4, src4, _o = _make_world(os.path.join(tmp, "c4"))
    code, so4, err4 = _run(["kit", "New.Top.main_thm", "--pub", pub4, "--src", src4, "--out", os.path.join(tmp, "d4")])
    _eq(code, 0, "control kit exits 0")
    _true("FILE Main.lean  statement 1-2  proof 3-9\n" in so4, "control FILE line unchanged (got %r)" % so4.split("\n")[1])
    _eq(err4, "", "and no warning")
    steps4 = [re.match(r"\s*\d+\. lines (\d+-\d+)", ln).group(1) for ln in so4.split("\n") if re.match(r"\s*\d+\. lines ", ln)]
    _eq(steps4, ["3-3", "4-7", "8-9"], "control steps unchanged")
    code, so5, _e = _run(["doc", "New.Top.main_thm", "--pub", pub4, "--src", src4])
    _true(code == 0 and "Main.lean:1-2\n" in so5, "control doc range unchanged (got %r)" % so5)


@_case("RK-REPO")
def _t_repo(tmp):
    pub, src, _o = _make_world(os.path.join(tmp, "w"))
    f = os.path.join(tmp, "r", "New.Top.main_thm.md")
    _write(f, _GOOD_READING)
    nowhere = os.path.join(tmp, "norepo")
    want = os.path.join(nowhere, "tools", "check_layered_readings.py")
    for argv in (["check", f, "--pub", pub, "--repo", nowhere], ["kit", "New.Top.main_thm", "--pub", pub, "--src", src, "--out", os.path.join(tmp, "o"), "--repo", nowhere]):
        code, so, err = _run(argv)
        _eq(code, 2, "a repository with no checker is refused with exit 2 (%s)" % argv[0])
        _eq(so, "", "nothing on stdout (%s)" % argv[0])
        _true(len(err.strip().split("\n")) == 1 and want in err and "Traceback" not in err, "one line naming the path tried (%s, got %r)" % (argv[0], err))
    _true(not os.path.exists(os.path.join(tmp, "o")), "a refused kit wrote nothing")
    # the environment variable names the same thing; --repo wins over it
    old = os.environ.get("READKIT_REPO")
    try:
        os.environ["READKIT_REPO"] = nowhere
        code, so, err = _run(["check", f, "--pub", pub])
        _true(code == 2 and want in err and "Traceback" not in err, "READKIT_REPO is honoured (got %r, %r)" % (code, err))
        good = os.path.join(tmp, "repo")
        _write(os.path.join(good, "tools", "check_layered_readings.py"), _read(os.path.join(HERE, "check_layered_readings.py")))
        code, so, err = _run(["check", f, "--pub", pub, "--repo", good])
        _eq(code, 0, "--repo wins over READKIT_REPO and a copy of the checker there works (stderr %r)" % err)
    finally:
        if old is None:
            os.environ.pop("READKIT_REPO", None)
        else:
            os.environ["READKIT_REPO"] = old
    code, so, err = _run(["check", f, "--pub", pub])
    _eq(code, 0, "the default (the folder of this file) is unchanged (stderr %r)" % err)
    # a checker that cannot be loaded is one line too, never a traceback
    bad = os.path.join(tmp, "bad")
    _write(os.path.join(bad, "tools", "check_layered_readings.py"), "raise RuntimeError('boom')\n")
    code, so, err = _run(["check", f, "--pub", pub, "--repo", bad])
    _true(code == 2 and "Traceback" not in err and len(err.strip().split("\n")) == 1, "an unloadable checker: exit 2, one line (got %r, %r)" % (code, err))


@_case("RK-STEPS")
def _t_steps(tmp):
    # two or more comment blocks: steps start only at comments; the uncommented first tactic is step 1
    L = ["  intro x", "  -- first", "  simp", "  exact foo", "  -- second", "  -- more", "  rfl"]
    _eq(step_ranges(L, 1, 7), [(1, 1), (2, 4), (5, 7)], "two comment blocks")
    # the first tactic is itself commented: no step 1 apart
    L = ["  -- one", "  simp", "  exact g", "  -- two", "  rfl"]
    _eq(step_ranges(L, 1, 5), [(1, 3), (4, 5)], "two comment blocks, the first at the start")
    # exactly one comment block: a step at each top-level tactic line, the comment attached to the line it precedes
    L = ["  intro x", "  -- c", "  simp", "    nested", "  exact foo"]
    _eq(step_ranges(L, 1, 5), [(1, 1), (2, 4), (5, 5)], "one comment block: per tactic line")
    # no comment at all; blank lines belong to the step before them (contiguity)
    L = ["  a", "", "  b", "    c", "  d"]
    _eq(step_ranges(L, 1, 5), [(1, 2), (3, 4), (5, 5)], "no comments")
    # deeper-indented comments are not top-level
    L = ["  a", "    -- deep one", "    -- deep two", "  b"]
    _eq(step_ranges(L, 1, 4), [(1, 3), (4, 4)], "deeper comments do not start steps")
    # a window that starts at a blank line: the first step starts at a
    L = ["", "  a", "  b"]
    _eq(step_ranges(L, 1, 3), [(1, 2), (3, 3)], "the window start is the first step's start")
    # one single line
    _eq(step_ranges(["  rfl"], 1, 1), [(1, 1)], "one line")
    # more than 12 steps: smallest combined neighbouring span merged until 12 remain
    L = []
    for k in range(14):
        L.append("  t%d" % k)
        if k >= 2:
            L += ["    n%d" % k, "    m%d" % k]     # steps of span 1, 1, 3, 3, ...
    got = step_ranges(L, 1, len(L))
    _eq(len(got), 12, "twelve steps")
    _eq(got[0], (1, 5), "the first pair (1 + 1 = 2) then the new first and the next (2 + 3 = 5) are the smallest")
    _eq(got[1], (6, 8), "and the rest are untouched")
    # a different shape: the smallest pair is in the middle, not at the front
    L = []
    for k in range(13):
        L.append("  t%d" % k)
        if k != 6 and k != 7:
            L += ["    n%d" % k, "    m%d" % k]
    got = step_ranges(L, 1, len(L))
    _eq(len(got), 12, "twelve steps (13 given)")
    spans = [e - s + 1 for s, e in got]
    _eq((spans.count(3), spans.count(2), spans[6]), (11, 1, 2), "the two one-line steps t6, t7 merged into one of span 2, in the middle (spans %r)" % spans)
    # generic: contiguous, covering [a, b], at most 12, for a range of shapes
    for n in range(1, 40):
        L = []
        for k in range(n):
            L.append("  t%d" % k)
            L += ["    x"] * (k % 3)
        got = step_ranges(L, 1, len(L))
        _true(len(got) <= MAX_STEPS and got[0][0] == 1 and got[-1][1] == len(L), "bounds for n=%d" % n)
        _true(all(got[k][1] + 1 == got[k + 1][0] and got[k][0] <= got[k][1] for k in range(len(got) - 1)), "contiguous for n=%d" % n)


_GOOD_READING = """## What this proof uses
- Helper bound: the helper holds. {lean New.L.helper}
- Hidden lemma: it is available. {lean New.L.hidden}
- A Mathlib fact: it is cited from outside. {lean Mathlib.Algebra.Foo.bar}
- A missing New name: it is not a star. {lean New.Missing.thing}
- A short name: it has a suffix match. {lean helper}

## Proof
1. The goal is reflexive. {lean lines 3-5}
2. It closes by reflexivity. {lean lines 8-9}

## About this proof
The proof is short and closes by reflexivity.

## Not opened
- The proof of the helper.
"""


@_case("RK-SKELETON")
def _t_skeleton(tmp):
    pub, src, _o = _make_world(os.path.join(tmp, "w"))
    out = os.path.join(tmp, "drafts")
    code, so, err = _run(["kit", "New.Top.main_thm", "--pub", pub, "--src", src, "--out", out])
    _eq(code, 0, "kit exits 0 (stderr %r)" % err)
    p = os.path.join(out, "New.Top.main_thm.md")
    t = _read(p)
    heads = [ln for ln in t.split("\n") if ln.startswith("## ")]
    _eq(heads, ["## What this proof uses", "## Proof", "## About this proof", "## Not opened"], "the four headings in order")
    uses = [ln for ln in t.split("\n") if ln.startswith("- TODO") and "{lean " in ln]
    _eq(uses, ["- TODO Helper bound: TODO {lean New.L.helper}", "- TODO Both uses: TODO {lean New.L.both}",
               "- TODO hidden: TODO {lean New.L.hidden}", "- TODO def_word: TODO {lean New.L.def_word}",
               "- TODO lastlemma: TODO {lean New.L.lastlemma}"], "one Uses line per USES entry, in edge order")
    steps = [ln for ln in t.split("\n") if re.match(r"\d+\. ", ln)]
    _eq(steps, ["1. TODO {lean lines 3-3}", "2. TODO {lean lines 4-7}", "3. TODO {lean lines 8-9}"], "one step per range")
    body = t.split("## About this proof")[1]
    _eq(body.split("## Not opened")[0].strip(), "TODO", "TODO in About")
    _eq(body.split("## Not opened")[1].strip(), "- TODO", "TODO in Not opened")
    ck = _load_checker()
    refusals, _rep = ck.check_reading(p, statement_id="New.Top.main_thm")
    _eq(refusals, [], "the checker refuses nothing")
    # never over an existing file
    before = _read(p)
    _write(p, before + "reader edits\n")
    edited = _read(p)
    code, so, err = _run(["kit", "New.Top.main_thm", "--pub", pub, "--src", src, "--out", out])
    _eq(code, 1, "kit refuses to overwrite")
    _eq(_read(p), edited, "the existing file is untouched")
    # lookup by index writes the same public name
    out2 = os.path.join(tmp, "drafts2")
    code, _so, _e = _run(["kit", "0", "--pub", pub, "--src", src, "--out", out2])
    _eq((code, os.path.exists(os.path.join(out2, "New.Top.main_thm.md"))), (0, True), "by index")
    code, _so, e = _run(["kit", "New.L.nope", "--pub", pub, "--src", src, "--out", out2])
    _true(code == 1 and "NOT A STAR" in e and not os.path.exists(os.path.join(out2, "New.L.nope.md")), "an unknown name: one refusal, no file")
    code, _so, e = _run(["kit", "New.L.lastlemma", "--pub", pub, "--src", src, "--out", out2])
    _true(code == 1 and e.strip() and not os.path.exists(os.path.join(out2, "New.L.lastlemma.md")), "an empty proof window: refused, no file (got %r)" % e)
    code, _so, e = _run(["kit", "New.L.stmt_only", "--pub", pub, "--src", src, "--out", out2])
    _true(code == 2 and e.strip() and not os.path.exists(os.path.join(out2, "New.L.stmt_only.md")), "a source file that cannot be read: exit 2, no file (got %r)" % e)


@_case("RK-CHECK")
def _t_check(tmp):
    pub, _src, _o = _make_world(os.path.join(tmp, "w"))
    d = os.path.join(tmp, "r")
    f = os.path.join(d, "New.Top.main_thm.md")
    _write(f, _GOOD_READING)
    code, out, err = _run(["check", f, "--pub", pub])
    _eq(code, 0, "advisory names never refuse (stdout %r stderr %r)" % (out, err))
    lines = [ln for ln in out.split("\n") if "advisory" in ln]
    _eq(len(lines), 3, "one advisory line per name that is not a star (%r)" % lines)
    _true(any("not a star of the sky" in ln and "New.Missing.thing" in ln and "did you mean" not in ln for ln in lines), "a New. name: group, no suggestion")
    _true(any("outside the development" in ln and "Mathlib.Algebra.Foo.bar" in ln for ln in lines), "an outside name: group")
    _true(any("outside the development" in ln and ": helper" in ln and "did you mean New.L.helper" in ln for ln in lines),
          "a short name: did you mean the star that ends with it")
    _true(out.strip().split("\n")[-1].count("host build") == 1, "the final line says the host build decides")
    _true(not any("lines 3-5" in ln for ln in lines), "{lean lines ...} is not a name")
    # the checker's own refusals keep exit 1
    _write(f, _GOOD_READING.replace("## Not opened\n- The proof of the helper.\n", ""))
    code, out, err = _run(["check", f, "--pub", pub])
    _eq(code, 1, "a reading the repository checker refuses")
    _true("LREAD" in out, "the checker's refusal lines are printed (%r)" % out)
    # TODO: one line, exit 1
    _write(f, _GOOD_READING.replace("The goal is reflexive.", "TODO The goal."))
    code, out, err = _run(["check", f, "--pub", pub])
    _eq(code, 1, "a TODO left")
    todo = [ln for ln in (out + err).split("\n") if "TODO" in ln]
    _eq(len(todo), 1, "one line about it (%r)" % (out + err))
    # the statement id must be a star
    g = os.path.join(d, "New.Not.a_star.md")
    _write(g, _GOOD_READING)
    code, out, err = _run(["check", g, "--pub", pub])
    _eq(code, 1, "a reading of a non-star cannot be placed")
    _true("not a star" in (out + err), "and says why")
    # unreadable file: usage-class error
    code, _o, _e = _run(["check", os.path.join(d, "missing.md"), "--pub", pub])
    _eq(code, 2, "a file that cannot be read")
    # did-you-mean: at most three, sorted
    pub2 = os.path.join(tmp, "w2")
    names = ["New.Z.dupx", "New.A.dupx", "New.M.dupx", "New.B.dupx", "New.Top.main_thm"]
    _write(os.path.join(pub2, "stars.json"), json.dumps({"names": names, "display": ["Lemma %d" % k for k in range(5)]}))
    _write(os.path.join(pub2, "lean", "000.json"), json.dumps([["Main.lean", 1, 2, "x", 0]] * 5))
    h = os.path.join(d, "New.Top.main_thm.md")
    _write(h, _GOOD_READING.replace("{lean helper}", "{lean dupx}").replace("{lean New.L.helper}", "{lean New.A.dupx}")
           .replace("{lean New.L.hidden}", "{lean New.B.dupx}"))
    code, out, err = _run(["check", h, "--pub", pub2])
    _eq(code, 0, "advisory only")
    _true(any("did you mean New.A.dupx, New.B.dupx, New.M.dupx" in ln and "New.Z.dupx" not in ln for ln in out.split("\n")),
          "three suggestions, sorted, the fourth left out (%r)" % out)


@_case("RK-DOC")
def _t_doc(tmp):
    pub, _src, _o = _make_world(os.path.join(tmp, "w"))
    code, out, err = _run(["doc", "New.L.helper", "--pub", pub])
    _eq(code, 0, "a star")
    _true("[Lemma 1.1]" in out and "Main.lean:1-2" in out, "display name and file:first-last (%r)" % out)
    _true("**Helper bound.** The helper holds. A second sentence." in out, "the whole doc-string")
    code, out, err = _run(["doc", "New.L.helper", "New.Nope.x", "New.L.hidden", "--pub", pub])
    _eq(code, 1, "one name that is not a star: exit 1")
    _true("NOT A STAR" in out and "New.Nope.x" in out, "NOT A STAR names it")
    _true(out.count("Main.lean:1-2") == 2, "the other names are still printed")
    code, out, _e = _run(["doc", "7", "--pub", pub])
    _true(code == 0 and "[Definition 1.2.3]" in out, "by index")
    code, out, _e = _run(["doc", "New.L.dup", "--pub", pub])
    _true(code == 1 and "NOT A STAR" in out and "ambiguous" in out, "an ambiguous public name is not guessed")


@_case("RK-READONLY")
def _t_readonly(tmp):
    pub, src, _o = _make_world(os.path.join(tmp, "w"))
    before = (_tree_hash(pub), _tree_hash(src))
    store = EdgeStore(pub)
    for i in list(range(12)) + [-1, 99]:
        store.get(i)
    _run(["kit", "New.Top.main_thm", "--pub", pub, "--src", src, "--out", os.path.join(tmp, "o")])
    _run(["doc", "0", "1", "--pub", pub])
    f = os.path.join(tmp, "r", "New.Top.main_thm.md")
    _write(f, _GOOD_READING)
    _run(["check", f, "--pub", pub])
    _eq((_tree_hash(pub), _tree_hash(src)), before, "pub and src hash the same after every command")
    for inside in (os.path.join(pub, "drafts"), os.path.join(src, "drafts"), pub, os.path.join(pub, "..", "pub", "x")):
        code, _o2, _e2 = _run(["kit", "New.Top.main_thm", "--pub", pub, "--src", src, "--out", inside])
        _true(code != 0, "an --out folder inside pub or src is refused: %s" % inside)
    _eq((_tree_hash(pub), _tree_hash(src)), before, "and nothing was written there")


@_case("RK-FLOOR")
def _t_floor(tmp):
    here = os.path.abspath(__file__)
    floor = os.path.join(os.path.dirname(here), "check_python_floor.py")
    _true(os.path.isfile(floor), "check_python_floor.py is beside this file")
    r = subprocess.run([sys.executable, floor, os.path.dirname(here)], capture_output=True, text=True, timeout=300, cwd=tmp)
    _eq(r.returncode, 0, "check_python_floor.py passes on the folder holding this file (%s%s)" % (r.stdout[-300:], r.stderr[-300:]))
    r = subprocess.run([sys.executable, here, "--help"], capture_output=True, text=True, timeout=60, cwd=tmp)
    _true(r.returncode == 0 and "usage" in r.stdout and r.stderr == "", "--help is harmless")
    _eq(os.listdir(tmp).count("drafts"), 0, "--help wrote nothing")
    src = _read(here)
    body = src.split('"""', 2)[2].lstrip("\n")
    _true(body.startswith('import sys\nif sys.version_info[:2] < (3, 12):\n    raise SystemExit("readkit.py: needs Python 3.12'),
          "the guard is the first statement after the docstring")


def selftest():
    failed = 0
    for cid, fn in _CASES:
        tmp = tempfile.mkdtemp(prefix="readkit-selftest-")
        try:
            fn(tmp)
            print("CASE %s PASS" % cid)
        except Exception as e:      # an AssertionError, or any error of the code under test: the case fails, the run goes on
            failed += 1
            print("CASE %s FAIL %s: %s" % (cid, type(e).__name__, str(e)[:600]))
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    print("SELFTEST %s" % ("FAIL" if failed else "PASS"))
    return 4 if failed else 0


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        sys.exit(selftest())
    sys.exit(main(sys.argv[1:]))
