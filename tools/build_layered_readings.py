#!/usr/bin/env python3
"""The host build of layered readings: the authored readings in, the reading data of the page out. Read-only on every input.

It runs ON THE BUILD HOST (it needs the compiled index of the build and the checkout at the pin). It runs the repo check
(`check_layered_readings`) on every reading, resolves every Lean pointer against the index, cuts the Lean windows from the pinned
source, derives each reading's status, and writes one JSON file per reading. Its output holds repository text, so it exists only in
the deployed tree, never in the public repository. A separate command, importable: the database builder calls `build_readings`.

usage: build_layered_readings.py --readings DIR --ilean-dir DIR --src DIR --pin COMMIT --map-index FILE --out DIR [--for-publication]
       build_layered_readings.py --selftest

INPUTS. --readings: one folder per language, `<statement id>.md` and optional `<statement id>.second-read.json` (the check's shapes); in the
repository it is `readings/<lang>/layered/`, one version of a reading, and the statement id is the Lean qualified name of the statement, such as
`New.Foo.bar_le`. The language is the folder's own name (`readings/en` gives `en`), or the name of the folder above when the folder is called
`layered`; `lang=` of the function overrides both. --ilean-dir: the compiled
index, every `*.ilean` under it, JSON `{"decls": {name: [line0, col0, line1, col1, nameline, namecol]}}`, 0-based, the range INCLUDES
the doc comment, a column counts UTF-16 code units (an LSP position: a character outside the Basic Multilingual Plane counts 2; measured on
the real index, where read as code points 803 of 23,833 range ends lie past their line and read as UTF-16 none does); the source file of an index file is `<module path>.lean` under --src, the module being its `module` key when it has
one (`Toy.Alpha` is `Toy/Alpha.lean`), else its own path under --ilean-dir. --src: the readable edition at the pin. --pin: any
non-empty text, written to every Lean place (the tool cannot check it). --map-index FILE: the CONTRACT of this input is JSON
`{"statements": [{"id": <statement id>, "lean": <Lean name>, "file": <path under --src, ending .lean>}, ...]}` (a thin reader adapts the
real `graph/index.json` to it); a repeated id is an unreadable input. --out: required, no default, never inside or around --readings,
--ilean-dir or --src, and the map index file never inside `OUT/<lang>`; the files go to `OUT/<lang>/<statement id>.json`.

CONTRACT (cases are named by these tags; the self-test plants made-up index, source and readings)
 U   Usage. Each option once, with a value that is not itself an option; `--for-publication` once, with none. Anything else (a
     missing, repeated or unknown option, a value missing, an extra word, `--help`) prints the usage and exits 2; nothing is written.
     A normal run runs the self-test first (`main` has `selftest_first` defaulting to True): a failing one exits 4, nothing reported.
 C   The repo check first. `check_layered_readings.run_dir` runs on the folder; every refusal of it (a reading's, a folder's:
     misnamed, orphan sidecar) is printed first, unchanged, and nothing else is checked or written. A reading the check accepts goes on.
 N   `{lean Name}`: the name must be a declaration of the index, else `LREAD-LEAN-NAME <id>#<key> ...`; when it is absent the message
     ends `; did you mean <a>, <b>` with up to 3 index names whose full name ends with `.` and the written name, sorted (none: no
     suffix); a candidate is only a hint and is never taken, the one spelling stays the full qualified name. A name the index lists in
     more than one place (a place is a source file and a range) is `LREAD-LEAN-AMBIGUOUS`, the message listing every file, never
     choosing one; listings of one file and one range are one place. A name listed twice in ONE file (two ranges) is `LREAD-LEAN-AMBIGUOUS`
     `... is listed twice in <file> (lines a-b and c-d): `in FILE` cannot tell them apart`, with or without `in File`. `{lean Name in File}` (File as in the map index, e.g.
     `Toy/Alpha.lean`) is accepted only for an ambiguous name and only when the name is listed in File; a file the name is not in, a
     file for a name that is not ambiguous (`names a file for a name that is not ambiguous`), and a name the index does not know are
     `LREAD-LEAN-NAME`. The range is checked against the source: its lines exist, its columns fit its lines, and the declared name
     stands at the name position; else `LREAD-LEAN-NAME` (the index does not fit the source).
 L   `{lean lines a-b}`: lines of the STATEMENT'S OWN file (the map index: reading id to file), 1-based, a at most b, both inside
     the file (a file ending in LF has no line after it), else `LREAD-LEAN-LINES`. Exactly lines a to b are cut.
 K   `{cite X}`: X must be a statement id of the map index, else `LREAD-CITE` (the reading's own id is the check's refusal). A Uses
     line's map step is DERIVED from its first `{lean Name}` marker: the id of the map statement whose Lean name is Name (null when
     none, and for a line with no `{lean Name}`); a `{cite X}` on that line must equal it, else `LREAD-USES-STEP`. When the Lean name belongs to
     several map statements, the author chooses: exactly one `{cite X}` on the line with X one of them makes X the step; otherwise the
     refusal says `write exactly one {cite <one of these>} on the line`.
     A reading whose id is not a statement of the map index is `LREAD-STATEMENT <id> ...; did you mean <a>, <b>` with up to 3 map ids, sorted,
     by the first of these rules that gives any: (1) the id with a trailing `.s<digits>` or `.d<digits>` removed, if that is a map id; (2) the
     map ids that end with `.` and the id; (3) the map ids with the same last component. None found: no suffix. A candidate is never taken.
 V   Visible text (the maths of a step, its comment, a Uses line, About, a Not-opened line, the markers cut out) names no Lean
     identifier the index knows, `LREAD-VISIBLE-NAME`: rule A, a token equal to a full qualified name of the index (a name with a
     dot); rule B, a token whose last component (after the last dot) is the last component of an index name, when that component
     has 6 or more characters and an underscore. A token is a run of letters, digits, `_`, `'` and `.`, with the dots at its ends cut.
     The text inside a `{lean ...}` marker is not visible text.
 W   The Lean window of a Lean place: the raw lines of the declaration's range (or lines a-b), joined by LF, the first 40 lines and
     the count of the rest (`remainder`), and for a name the repository's doc comment byte for byte (`comment`, null when there is
     none and for a line range). A place carries `kind`, `name` (for a name), `file`, `first_line`, `last_line` (1-based, the range's),
     `pin`, `text`, `remainder`, `comment`. Display only: it decides nothing about what was read.
 H   Sidecar v2. The sidecar may carry `lean`: a list of sha256 hex, the hashes of what the reader compared with. The Lean text of
     a place: for `{lean lines a-b}` exactly lines a to b of the statement's own file; for `{lean Name}` the doc comment, one LF
     and the STATEMENT part of the declaration by the cut of record (`lean_statement_cut`, hash_text), not the proof. An item with
     several places hashes their texts in marker order joined by LF. The hash is sha256 of the UTF-8 text, hex. An item with a Lean
     place is lean-checked iff its hash is in `lean`. The status is the check's, then: no `lean` (also an old v1 sidecar) adds the
     reason `no lean hashes` when at least one item has a Lean place (with none there is nothing to compare); items with a place not lean-checked add `lean lines changed: <keys>` (keys as the check writes them,
     in its item order); either makes the reading `draft`. A `lean` that is not a list of 64 lowercase hex is `LREAD-SIDECAR
     <id>#lean`. KNOWN GAP: `variable` and `include` lines in scope are hypotheses of a statement and are in no hash, so a change of
     one leaves an item checked. Writing a sidecar is never done by this tool.
 P   `--for-publication`: a reading that is `draft` is refused `SKEL-MATHS-DRAFT reading <id>` and nothing is written. Without it a
     draft builds, its status in the JSON.
 O   Output: `OUT/<lang>/<id>.json` for each reading; a JSON object, keys sorted, separators `,` and `:`, non-ASCII written as is,
     UTF-8, one LF at the end; byte-identical on a second run. Keys: statement, lang, pin, status, reasons, by, second_read_by, date,
     uses [{key, name, gives, step, cites, places}], steps [{key, maths, places, cites, ai, comment, children}], about, not_opened.
     All or nothing: with any refusal nothing is written, OUT is untouched and not created; the tool deletes nothing in OUT but a stale `<id>.json.tmp` at a name it is about to write (a link is removed, never what it points
     to). A temporary file is created exclusively and never through a link; a `<out>/<lang>` that is itself a symlink is refused. A fault of the output
     side (`--out` a file or a dangling symlink, a folder that cannot be written, a failed write) is never a refusal: exit 2, `cannot write output:
     <reason>`. Every temporary file is written first and then replaced: a failure while writing them removes them and the folders this run made, so
     OUT is as it was; a failure while replacing names the files already replaced.
 B   Every input is read read-only. A reading or sidecar as the check does (a regular file, no symlink, 1 MiB). An index file, a
     source file and the map index: a regular file, not a symlink, its real path under its folder, at most 8 MiB (8,388,608 bytes; one
     byte more is refused); a fault is an unreadable input, exit 2, not a refusal.
 R   Output of a run: refusals one line each `CODE where msg` on stdout, all listed, then `REFUSED: nothing written` on stderr, exit 1
     (the check's own `CHECKED NOTHING: ...` line when the folder holds no reading); with none, one report block per reading on
     stdout (the check's, with the final status and reasons) and `WROTE n reading(s)`, exit 0.
Exit codes: 0 built; 1 refused; 2 usage error or an input that cannot be read; 4 the self-test failed (a normal run does it quietly
first). `--selftest` prints one `CASE <id> PASS|FAIL` line per case and `SELFTEST PASS|FAIL`; exit 0 or 4.

The module is importable: `build_readings(readings_dir, ilean_dir, src_dir, pin, map_index, out_dir, for_publication=False, lang=None)`
returns `(refusals, report)`, two lists of lines, and writes only when there is no refusal; it raises `InputError` for an input that
cannot be read.

LIMIT. The windows and hashes are of the source at the pin the build was given, which the tool cannot verify. The containment test of `--out`
compares real paths as text, so it is exact-case: it is complete on a case-sensitive file system (the build host's), and on a case-insensitive
one (macOS) an `--out` that differs from an input folder only in letter case is not seen as inside it. A source is read as the file has it:
a CRLF source keeps its `\r` in a place's `text`, in its `comment` and in the hashed Lean text. The visible-name token class includes `'`, so a
possessive such as `Toy.Alpha.sum_le's` is not flagged. The build stands on the check's private helpers: `_read_file`, `_Out`, `_split_sections`,
`_bullets`, `_parse_proof`, `_strip_markers`, `_mask`, `_sidecar`, `HEX64`, and its `run_dir`; a change to the check's parsing must re-run this
self-test (HP1 and the C cells first). A matching hash says the
text is the text the second reader saw, never that the reading is right.
"""

import sys
if sys.version_info[:2] < (3, 12):
    raise SystemExit("build_layered_readings.py: needs Python 3.12 or newer (tested with 3.12); this is %d.%d.%d at %s" % (sys.version_info[0], sys.version_info[1], sys.version_info[2], sys.executable))

import builtins
import contextlib
import hashlib
import importlib.util
import inspect
import io
import json
import os
import re
import stat
import subprocess
import tempfile

USAGE = __doc__.split("usage:")[1].split("INPUTS.")[0].strip()
_HERE = os.path.dirname(os.path.abspath(__file__))


def _load(name):
    key = "_lbuild_" + name
    if key not in sys.modules:
        spec = importlib.util.spec_from_file_location(key, os.path.join(_HERE, name + ".py"))
        mod = importlib.util.module_from_spec(spec)
        sys.modules[key] = mod
        keep, sys.dont_write_bytecode = sys.dont_write_bytecode, True
        try:
            spec.loader.exec_module(mod)
        except BaseException:
            sys.modules.pop(key, None)
            raise
        finally:
            sys.dont_write_bytecode = keep
    return sys.modules[key]


chk = _load("check_layered_readings")
cut = _load("lean_statement_cut")

SOURCE_CAP = 8 * 1024 * 1024      # the most bytes of an index file, a source file or the map index the tool reads (8 MiB)
WINDOW_LINES = 40


# ---------------------------------------------------------------- the tool

class InputError(Exception):
    """An input that cannot be read (exit 2): the message names it."""


class OutputError(InputError):
    """An output that cannot be written (exit 2, `cannot write output: ...`): never a refusal."""


def _sha(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _inside(child, parent):
    c, p = os.path.realpath(child), os.path.realpath(parent)
    return c == p or c.startswith(p if p.endswith(os.sep) else p + os.sep)      # the root is `/`, not `//`


def _read_capped(root, path, what):
    """The bytes of the regular file `path`, which must not be a symlink, must have its real path under `root`, and may hold at most SOURCE_CAP bytes
    (the file is opened without following a link and without blocking, checked again with fstat, and read for at most SOURCE_CAP + 1 bytes).
    Raises InputError naming `what`. The check's own reader (`_read_file`) is for the 1 MiB readings and sidecars and is used for those."""
    try:
        mode = os.lstat(path).st_mode
    except FileNotFoundError:
        raise InputError(f"{what} is missing")
    except OSError:
        raise InputError(f"{what} is unreadable")
    if stat.S_ISLNK(mode):
        raise InputError(f"{what} is a symlink: not read")
    if not stat.S_ISREG(mode):
        raise InputError(f"{what} is not a regular file")
    if not _inside(path, root):
        raise InputError(f"{what} is outside {os.path.basename(os.path.normpath(root))}: not read")
    try:
        fd = os.open(path, os.O_RDONLY | os.O_NONBLOCK | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_CLOEXEC", 0))
    except OSError:
        raise InputError(f"{what} is unreadable")
    try:
        if not stat.S_ISREG(os.fstat(fd).st_mode):
            raise InputError(f"{what} is not a regular file")
        chunks, need = [], SOURCE_CAP + 1
        while need > 0:
            part = os.read(fd, min(need, 65536))
            if not part:
                break
            chunks.append(part)
            need -= len(part)
        data = b"".join(chunks)
    except OSError:
        raise InputError(f"{what} is unreadable")
    finally:
        os.close(fd)
    if len(data) > SOURCE_CAP:
        raise InputError(f"{what} is over 8 MiB")
    return data


def _is_range(r):
    return isinstance(r, list) and len(r) >= 6 and all(isinstance(x, int) and not isinstance(x, bool) and x >= 0 for x in r[:6])


def _load_index(ilean_dir):
    """{name: sorted [(file, range tuple)]} of every declaration of every `*.ilean` under `ilean_dir` (see INPUTS)."""
    paths = []
    for r, ds, fs in os.walk(ilean_dir):
        ds.sort()
        for d in ds:
            if os.path.islink(os.path.join(r, d)):
                raise InputError(f"index folder {d} is a symlink: not read")
        paths += [os.path.join(r, n) for n in sorted(fs) if n.endswith(".ilean")]
    names = {}
    for path in sorted(paths):
        rel = os.path.relpath(path, ilean_dir).replace(os.sep, "/")
        raw = _read_capped(ilean_dir, path, "index file " + rel)
        try:
            obj = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, ValueError, RecursionError):
            raise InputError(f"index file {rel} is not JSON")
        if not (isinstance(obj, dict) and isinstance(obj.get("decls"), dict)):
            raise InputError(f"index file {rel} has no `decls` object")
        module = obj.get("module")
        if module is not None and not (isinstance(module, str) and module and all(module.split("."))):
            raise InputError(f"index file {rel} has a `module` that is not a module name")
        file = (module.replace(".", "/") if module is not None else rel[:-len(".ilean")]) + ".lean"
        for name, rng in obj["decls"].items():
            if not _is_range(rng):
                raise InputError(f"index file {rel} has a range of {name} that is not six non-negative integers")
            names.setdefault(name, set()).add((file, tuple(rng[:6])))
    return {n: sorted(v) for n, v in names.items()}


def _load_map(map_index):
    """({statement id: (Lean name, file)}, {Lean name: [statement ids]}) of the map index (see INPUTS)."""
    raw = _read_capped(os.path.dirname(os.path.abspath(map_index)), map_index, "map index")
    try:
        obj = json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, ValueError, RecursionError):
        raise InputError("map index is not JSON")
    if not (isinstance(obj, dict) and isinstance(obj.get("statements"), list)):
        raise InputError("map index is not an object with a `statements` list")
    by_id, by_lean = {}, {}
    for st in obj["statements"]:
        if not (isinstance(st, dict) and all(isinstance(st.get(k), str) and st.get(k) for k in ("id", "lean", "file"))):
            raise InputError("map index has a statement without a text `id`, `lean` or `file`")
        if st["id"] in by_id:
            raise InputError(f"map index repeats the statement id {st['id']}")
        by_id[st["id"]] = (st["lean"], st["file"])
        by_lean.setdefault(st["lean"], []).append(st["id"])
    return by_id, by_lean


class _Source:
    """The pinned source files, each read once through the contained reader; per file: the text, its lines (a final LF ends the last line),
    the offset of each line, and later the noise-free text."""

    def __init__(self, src_dir):
        self.root, self.cache = src_dir, {}

    def get(self, file):
        if file not in self.cache:
            parts = file.split("/")
            if not all(parts) or any(p in (".", "..") for p in parts):
                raise InputError(f"source path {file} is not a path under the source folder")
            raw = _read_capped(self.root, os.path.join(self.root, *parts), "source file " + file)
            try:
                text = raw.decode("utf-8")
            except UnicodeDecodeError:
                raise InputError(f"source file {file} is not UTF-8")
            lines = text.split("\n")
            if text.endswith("\n") or text == "":
                lines.pop()
            starts, o = [], 0
            for ln in text.split("\n"):
                starts.append(o)
                o += len(ln) + 1
            self.cache[file] = {"text": text, "lines": lines, "starts": starts, "code": None}
        return self.cache[file]


def _window(lines, first, last):
    """(the first WINDOW_LINES of lines first..last (1-based, inclusive) joined by LF, the number of lines left out)."""
    chosen = lines[first - 1:last]
    return "\n".join(chosen[:WINDOW_LINES]), max(0, len(chosen) - WINDOW_LINES)


class _Ctx:
    """What a build needs besides the readings: the index, the map, the source, the pin, and the two sets the visible-name rule asks."""

    def __init__(self, ilean_dir, src_dir, pin, map_index):
        self.index = _load_index(ilean_dir)
        self.by_id, self.by_lean = _load_map(map_index)
        self.src, self.pin = _Source(src_dir), pin
        self.qualified = {n for n in self.index if "." in n}
        lasts = {n.rsplit(".", 1)[-1] for n in self.index}
        self.last_names = {x for x in lasts if len(x) >= 6 and "_" in x}


GUILLEMETS = str.maketrans("", "", "«»")


def _cp_col(line, col):
    """The code point index in `line` of the position `col`, which the index counts in UTF-16 code units (an LSP position: a character
    outside the Basic Multilingual Plane counts 2); None when `col` is past the end of the line or inside such a pair."""
    if line.isascii():
        return col if col <= len(line) else None
    n = 0
    for i, ch in enumerate(line):
        if n >= col:
            return i if n == col else None
        n += 2 if ord(ch) > 0xFFFF else 1
    return len(line) if n == col else None


def _name_place(ctx, out, key, name, in_file):
    """(place, Lean text) of `{lean name}` (or `{lean name in in_file}`), or None with a refusal added to `out`."""
    listed = ctx.index.get(name)
    if not listed:
        near = sorted(n for n in ctx.index if n.endswith("." + name))[:3]      # a hint only: a candidate is never taken
        out.add("LREAD-LEAN-NAME", key, f"{{lean {name}}} is not a declaration of the index" + ("; did you mean " + ", ".join(near) if near else ""))
        return None
    if in_file is not None:
        if len(listed) == 1:
            out.add("LREAD-LEAN-NAME", key, f"{{lean {name} in {in_file}}} names a file for a name that is not ambiguous")
            return None
        listed = [x for x in listed if x[0] == in_file]
        if not listed:
            out.add("LREAD-LEAN-NAME", key, f"{{lean {name} in {in_file}}}: the name is not listed in that file")
            return None
    if len(listed) > 1 and len({f for f, _r in listed}) == 1:
        spans = [f"{r[0] + 1}-{r[2] + 1}" for _f, r in listed]
        out.add("LREAD-LEAN-AMBIGUOUS", key, f"{{lean {name}}} is listed twice in {listed[0][0]} (lines " + (", ".join(spans[:-1]) + " and " if len(spans) > 1 else "") + spans[-1]
                + "): `in FILE` cannot tell them apart")
        return None
    if len(listed) > 1:
        out.add("LREAD-LEAN-AMBIGUOUS", key, f"{{lean {name}}} is listed in more than one place: "
                + ", ".join(f"{f} (lines {r[0] + 1}-{r[2] + 1})" for f, r in listed) + "; write {lean " + name + " in FILE}")
        return None
    file, (l0, c0, l1, c1, nl, nc) = listed[0]
    src = ctx.src.get(file)
    lines, starts, text = src["lines"], src["starts"], src["text"]
    misfit = None
    if not (l0 <= nl <= l1 < len(lines)):
        misfit = "its range is not inside the file"
    else:
        cols = (_cp_col(lines[l0], c0), _cp_col(lines[l1], c1), _cp_col(lines[nl], nc))
        if None in cols or (nl, cols[2]) < (l0, cols[0]) or (nl, cols[2]) >= (l1, cols[1]):
            misfit = "its range is not inside the file"
        else:
            start, end, name_off = starts[l0] + cols[0], starts[l1] + cols[1], starts[nl] + cols[2]
            token = re.match(r"[^\s()\[\]{}⟨⟩:,]+", text[name_off:name_off + 300])
            word = token.group(0).rstrip(".").translate(GUILLEMETS) if token else ""
            # an unnamed declaration (an anonymous instance) has its keyword at the name position
            if word.rsplit(".", 1)[-1] != name.rsplit(".", 1)[-1].translate(GUILLEMETS) and word not in cut.KEYWORDS:
                misfit = "the declared name is not at its name position"
    if misfit:
        out.add("LREAD-LEAN-NAME", key, f"the index range of {name} does not fit the source ({misfit}): is the index built from the checkout at the pin?")
        return None
    if src["code"] is None:
        src["code"] = cut.strip_noise(text)
    try:
        c = cut.cut_declaration(text, start, end, name_off, code=src["code"])
    except ValueError as e:
        out.add("LREAD-LEAN-NAME", key, f"the index range of {name} does not fit the source ({e})")
        return None
    shown, rest = _window(lines, l0 + 1, l1 + 1)
    place = {"kind": "name", "name": name, "file": file, "first_line": l0 + 1, "last_line": l1 + 1, "pin": ctx.pin, "text": shown, "remainder": rest,
             "comment": c["doc"] or None}
    return place, c["hash_text"]


def _lines_place(ctx, out, key, file, a, b):
    lines = ctx.src.get(file)["lines"]
    if a < 1 or a > b or b > len(lines):
        out.add("LREAD-LEAN-LINES", key, f"{{lean lines {a}-{b}}} is not a range of lines 1 to {len(lines)} of {file}")
        return None
    shown, rest = _window(lines, a, b)
    return {"kind": "lines", "file": file, "first_line": a, "last_line": b, "pin": ctx.pin, "text": shown, "remainder": rest, "comment": None}, "\n".join(lines[a - 1:b])


TOKEN = re.compile(r"[\w'.]+")


def _visible_names(ctx, out, key, text):
    seen = set()
    for m in TOKEN.finditer(text):
        tok = m.group(0).strip(".")
        if not tok or tok in seen:
            continue
        rule = "A" if tok in ctx.qualified else ("B" if tok.rsplit(".", 1)[-1] in ctx.last_names else None)
        if rule:
            seen.add(tok)
            out.add("LREAD-VISIBLE-NAME", key, f"visible text names the Lean identifier `{tok}` (rule {rule}): write it in a {{lean ...}} marker")


def _parse(md_path, sid):
    """The items of a reading the check accepted, by the check's own parser: (steps, uses, about lines, not-opened [(key, text)])."""
    raw, problem = chk._read_file(md_path)
    if problem:
        raise InputError(f"{os.path.basename(md_path)} {problem}")
    try:
        text = raw.decode("utf-8").replace("\r\n", "\n")
    except UnicodeDecodeError:
        raise InputError(f"{os.path.basename(md_path)} is not UTF-8")
    if text.startswith("﻿"):
        text = text[1:]
    junk = chk._Out(sid)
    body = chk._split_sections(text.split("\n"), junk)
    uses = chk._bullets(junk, body.get(0, []), "u", "Uses")
    steps = chk._parse_proof(junk, body.get(1, []))
    about = [ln.rstrip(" \t") for ln in body.get(2, [])]
    while about and not about[0].strip():
        about.pop(0)
    while about and not about[-1].strip():
        about.pop()
    nots = chk._bullets(junk, body.get(3, []), "n", "Not-opened")
    return steps, uses, about, nots


def _use_name_gives(vis):
    """(label, gives) of a Uses line's visible text, split at the first `: ` outside a span (the check's rule); no colon: (None, the text)."""
    mask, colon = chk._mask(vis), None
    for i, ch in enumerate(vis):
        if ch == ":" and not mask[i] and (i + 1 == len(vis) or vis[i + 1].isspace()):
            colon = i
            break
    return (None, vis) if colon is None else (vis[:colon].strip(), vis[colon + 1:].strip())


def _places_of(ctx, out, key, marks, own_file):
    """([places], [Lean texts], [cited ids]) of the markers of one item, refusals added to `out`."""
    places, texts, cites = [], [], []
    for mk in marks:
        got = None
        if mk[0] == "lean":
            got = _name_place(ctx, out, key, mk[1], mk[2] if len(mk) > 2 else None)
        elif mk[0] == "lines":
            got = _lines_place(ctx, out, key, own_file, mk[1], mk[2])
        elif mk[0] == "cite":
            if mk[1] in ctx.by_id:
                cites.append(mk[1])
            else:
                out.add("LREAD-CITE", key, f"{{cite {mk[1]}}} is not a statement of the map index")
        if got:
            places.append(got[0])
            texts.append(got[1])
    return places, texts, cites


def _near_ids(ctx, sid):
    """Up to 3 map ids, sorted, that a reading id which is not a statement may have meant: the first of these rules that gives any. (1) the id with a trailing
    `.s<digits>` or `.d<digits>` removed, when that is a map id; (2) the map ids that end with `.` and the id; (3) the map ids with the same last component."""
    m = re.fullmatch(r"(.+)\.[sd][0-9]+", sid)
    if m and m.group(1) in ctx.by_id:
        return [m.group(1)]
    ids = sorted(ctx.by_id)
    ends = [i for i in ids if i.endswith("." + sid)]
    if ends:
        return ends[:3]
    last = sid.rsplit(".", 1)[-1]
    return [i for i in ids if i.rsplit(".", 1)[-1] == last][:3]


def _build_one(ctx, sid, md_path, side_path, check_lines):
    """(refusal lines, JSON object, report lines, status) of one reading the check accepted; `check_lines` is the check's report block."""
    out = chk._Out(sid)
    if sid not in ctx.by_id:
        near = _near_ids(ctx, sid)      # a hint only: a candidate is never taken
        out.add("LREAD-STATEMENT", None, "is not a statement of the map index" + ("; did you mean " + ", ".join(near) if near else ""))
        return out.lines, None, [], None
    own_file = ctx.by_id[sid][1]
    ctx.src.get(own_file)       # the statement's own file must be readable even when no line range names it
    steps, uses, about, nots = _parse(md_path, sid)
    steps_lean, uses_lean = [], []     # (key, Lean texts) of the items with a Lean place, in the check's item order

    jsuses = []
    for key, t in uses:
        vis, marks, _p = chk._strip_markers(t)
        places, texts, cites = _places_of(ctx, out, key, marks, own_file)
        name, gives = _use_name_gives(vis)
        step = None
        first = next((mk for mk in marks if mk[0] == "lean"), None)
        if first is not None:
            ids = sorted(ctx.by_lean.get(first[1], []))
            refused = False
            if len(ids) > 1:       # the author chooses with a `{cite X}` on the line, X one of them
                chosen = sorted({c for c in cites if c in ids})
                if len(chosen) == 1:
                    step = chosen[0]
                else:
                    refused = True
                    out.add("LREAD-USES-STEP", key, f"{{lean {first[1]}}} belongs to several statements of the map index: {', '.join(ids)}; write exactly one {{cite <one of these>}} on the line")
            elif ids:
                step = ids[0]
            if not refused:
                for c in cites:
                    if c != step:
                        out.add("LREAD-USES-STEP", key, f"{{cite {c}}} is not the map step of {{lean {first[1]}}}: "
                                + (f"it is {step}" if step else "the name is no statement of the map index"))
        _visible_names(ctx, out, key, vis)
        if texts:
            uses_lean.append((key, texts))
        jsuses.append({"key": key, "name": name, "gives": gives, "step": step, "cites": cites, "places": places})

    roots, stack = [], []
    for s in steps:
        vis, marks, _p = chk._strip_markers(s["first"])
        places, texts, cites = _places_of(ctx, out, s["key"], marks, own_file)
        _visible_names(ctx, out, s["key"], vis)
        if s["comment"]:
            _visible_names(ctx, out, s["key"], s["comment"])
        if texts:
            steps_lean.append((s["key"], texts))
        node = {"key": s["key"], "maths": vis, "places": places, "cites": cites, "ai": any(mk[0] == "ai" for mk in marks), "comment": s["comment"], "children": []}
        while stack and stack[-1][0] >= s["depth"]:
            stack.pop()
        (stack[-1][1]["children"] if stack else roots).append(node)
        stack.append((s["depth"], node))
    _visible_names(ctx, out, "about", " ".join(x.strip() for x in about if x.strip()))
    for key, t in nots:
        _visible_names(ctx, out, key, t.strip())

    side = chk._sidecar(chk._Out(sid), side_path) if os.path.lexists(side_path) else None
    lean = None
    if side is not None and "lean" in side:
        lean = side["lean"]
        if not (isinstance(lean, list) and all(isinstance(e, str) and chk.HEX64.fullmatch(e) for e in lean)):
            out.add("LREAD-SIDECAR", "lean", "`lean` must be a list of sha256 hex (64 lowercase hex digits each), one for each Lean text read")
            lean = None
    if out.lines:
        return out.lines, None, [], None

    reasons = []
    if side is not None and "lean" not in side:
        if steps_lean or uses_lean:         # with no Lean place there is nothing to compare
            reasons.append("no lean hashes")
    elif lean is not None:
        known = set(lean)
        changed = [k for k, texts in steps_lean + uses_lean if _sha("\n".join(texts)) not in known]
        if changed:
            reasons.append("lean lines changed: " + ", ".join(changed))
    rest = check_lines[1:]
    all_reasons = [x[len("  reason: "):] for x in rest if x.startswith("  reason: ")] + reasons
    status = "draft" if all_reasons else "read"
    report = [f"READING {sid}: {status}"] + [f"  reason: {r}" for r in all_reasons] + [x for x in rest if not x.startswith("  reason: ")]
    obj = {"statement": sid, "lang": None, "pin": ctx.pin, "status": status, "reasons": all_reasons,
           "by": side["by"] if side else None, "second_read_by": side["second_read_by"] if side else None, "date": side["date"] if side else None,
           "uses": jsuses, "steps": roots, "about": "\n".join(about), "not_opened": [t.strip() for _k, t in nots]}
    return [], obj, report, status


def _lang_of(readings_dir, lang):
    if lang is None:
        folder = os.path.abspath(readings_dir)
        lang = os.path.basename(os.path.dirname(folder) if os.path.basename(folder) == "layered" else folder)      # readings/<lang>/layered/ is the repository layout
    if not re.fullmatch(r"[A-Za-z0-9_-]+", lang or ""):
        raise InputError(f"the language {lang!r} is not a plain name (letters, digits, `-`, `_`)")
    return lang


def _write_all(target, files):
    """Write `files` [(name, bytes)] into `target`: EVERY temporary file first, then the replaces. A failure while writing the temporary files removes them and
    the folders this call made, so OUT is as it was; a failure while replacing removes the temporary files left and names the files already replaced.
    Raises OutputError."""
    target = os.path.abspath(target)
    if os.path.islink(target):
        raise OutputError(f"{target} is a symlink: not written through")
    made, d = [], target
    while d not in ("", os.sep) and not os.path.lexists(d):
        made.append(d)
        up = os.path.dirname(d)
        if up == d:
            break
        d = up
    temps = []

    def undo_temps(skip=0):
        for t in temps[skip:]:
            try:
                os.remove(t)
            except OSError:
                pass

    def undo_dirs():
        for m in made:
            try:
                os.rmdir(m)
            except OSError:
                pass

    def undo():
        undo_temps()
        undo_dirs()
    try:
        os.makedirs(target, exist_ok=True)
    except OSError as e:
        undo()
        raise OutputError(f"{target}: {e.strerror or e}")
    for name, data in files:
        tmp = os.path.join(target, name) + ".tmp"
        try:
            try:
                os.unlink(tmp)         # a stale temporary file of a crashed run, or a planted link: the link goes, never what it points to
            except FileNotFoundError:
                pass
            fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_CLOEXEC", 0), 0o644)
            temps.append(tmp)          # ours from here on: only a file this call created is ever removed
            try:
                view = memoryview(data)
                while view:
                    view = view[os.write(fd, view):]
            finally:
                os.close(fd)
        except OSError as e:
            undo()
            raise OutputError(f"{os.path.join(target, name)}: {e.strerror or e}")
    done = []
    for (name, _data), tmp in zip(files, temps):
        try:
            os.replace(tmp, os.path.join(target, name))
        except OSError as e:
            undo_temps(len(done))
            if not done:        # nothing was replaced: OUT is as it was
                undo_dirs()
            raise OutputError(f"{os.path.join(target, name)}: {e.strerror or e}" + ("; already replaced: " + ", ".join(done) if done else "; nothing replaced yet"))
        done.append(name)


def build_readings(readings_dir, ilean_dir, src_dir, pin, map_index, out_dir, for_publication=False, lang=None):
    """(refusals, report): two lists of lines. Writes `out_dir/<lang>/<statement id>.json` only when there is no refusal.
    Raises InputError for an input that cannot be read, OutputError for an `out_dir` inside or around an input folder, around the map index file, or that cannot be written."""
    lang = _lang_of(readings_dir, lang)
    out_dir = os.path.abspath(out_dir)
    target = os.path.join(out_dir, lang)
    for name, folder in (("--readings", readings_dir), ("--ilean-dir", ilean_dir), ("--src", src_dir)):
        if _inside(out_dir, folder):
            raise OutputError(f"--out is inside the input folder {name}")
        if _inside(folder, out_dir):
            raise OutputError(f"--out is around the input folder {name}")
    if _inside(map_index, target):      # the output cannot touch the map index's folder, only a file of it that lies in <out>/<lang>
        raise OutputError("--out is around the input file --map-index")
    buf, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(err):
        rc = chk.run_dir(readings_dir)
    if rc == 2:
        raise InputError(err.getvalue().strip() or "the readings folder cannot be read")
    lines = [x for x in buf.getvalue().split("\n") if x]
    if rc != 0:
        return lines, []
    blocks = []
    for ln in lines:
        if ln.startswith("READING "):
            blocks.append((ln[len("READING "):].rsplit(": ", 1)[0], [ln]))
        else:
            blocks[-1][1].append(ln)
    ctx = _Ctx(ilean_dir, src_dir, pin, map_index)
    refusals, report, objs = [], [], []
    for sid, check_lines in blocks:
        refs, obj, rep, status = _build_one(ctx, sid, os.path.join(readings_dir, sid + ".md"), os.path.join(readings_dir, sid + ".second-read.json"), check_lines)
        refusals += refs
        if obj is not None:
            obj["lang"] = lang
            objs.append((sid, obj))
            report += rep
            if for_publication and status == "draft":
                refusals.append(f"SKEL-MATHS-DRAFT reading {sid}")
    if refusals:
        return refusals, []
    _write_all(target, [(sid + ".json", (json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False) + "\n").encode("utf-8")) for sid, obj in objs])
    return [], report


OPTIONS = ("--readings", "--ilean-dir", "--src", "--pin", "--map-index", "--out")


def _parse_args(a):
    """({option: value}, flag) or None when the line is not exactly the usage."""
    opts, flag, i = {}, False, 0
    while i < len(a):
        x = a[i]
        if x in OPTIONS:
            if x in opts or i + 1 >= len(a) or a[i + 1].startswith("--") or not a[i + 1]:
                return None
            opts[x] = a[i + 1]
            i += 2
        elif x == "--for-publication" and not flag:
            flag = True
            i += 1
        else:
            return None
    return (opts, flag) if set(opts) == set(OPTIONS) else None


def main(a, selftest_first=True):
    if a[1:] == ["--selftest"]:
        return selftest()
    parsed = _parse_args(a[1:])
    if parsed is None:
        print(USAGE, file=sys.stderr)
        return 2
    opts, flag = parsed
    opts["--out"] = os.path.abspath(opts["--out"])      # once, before anything looks at it
    if selftest_first and selftest_quiet() != 0:
        print("REFUSED: selftest failed; no result reported", file=sys.stderr)
        return 4
    try:
        refusals, report = build_readings(opts["--readings"], opts["--ilean-dir"], opts["--src"], opts["--pin"], opts["--map-index"], opts["--out"], for_publication=flag)
    except OutputError as e:
        print(f"cannot write output: {e}", file=sys.stderr)
        return 2
    except InputError as e:
        print(f"cannot read input: {e}", file=sys.stderr)
        return 2
    if refusals:
        for r in refusals:
            print(r)
        print("REFUSED: nothing written", file=sys.stderr)
        return 1
    for ln in report:
        print(ln)
    print(f"WROTE {sum(1 for x in report if x.startswith('READING '))} reading(s)")
    return 0


# ---------------------------------------------------------------- self-test
# Every expected value is a literal written by hand, and every hash is computed HERE from text written out by hand, never by the
# tool, so a wrong hash domain in the tool cannot agree with itself. Fixtures are made up: invented names, invented Lean text.

PIN = "0123456789abcdef0123456789abcdef01234567"

ALPHA = """import Toy.Base

namespace Toy.Alpha

variable (n : Nat)

/-- The sum of the first `n` terms is at most `n²`.
  Second line of the comment, kept as written. -/
theorem sum_le (h : 0 < n) :
    sumTo n ≤ n * n := by
  induction n with
  | zero => simp
  | succ k ih => omega

/-- A toy configuration. -/
def cfg : Config where
  width := 3
  height := 4

instance instOneToy : One Toy := ⟨toy_one⟩

def classify : Nat → Nat
  | 0 => 1
  | _ => 2

end Toy.Alpha
"""
BETA = """namespace Toy.Beta

/-- Positivity of the toy quantity. -/
theorem pos (q : Nat) : 0 < q + 1 := Nat.succ_pos q

theorem property_of_isToy (q : Nat) : q = q := rfl

theorem n_pos (q : Nat) : q = q := rfl

theorem shared (q : Nat) : q = q := rfl

end Toy.Beta
"""
GAMMA = """namespace Toy.Beta

theorem shared (q : Nat) : q = q := Eq.refl q

end Toy.Beta
"""
DUP = "theorem twice : P := by simp\n"
BASE_SRC = "def weight : Nat := 1\n\ndef half_sum : Nat := 2\n"
LONG_LINES = ["/-- A long toy proof. -/", "theorem long_one : P := by"] + [f"  tac_{k}" for k in range(1, 44)]      # 45 lines
LONG = "\n".join(LONG_LINES) + "\n"
ANON = "instance : One Toy := \u27e81\u27e9\n"
ASTRAL = "theorem \U0001d538_one : \U0001d538 = \U0001d538 := rfl\n\ndef \U0001d538a : Nat := 1  theorem later : P := rfl\n"


def _pos(text, off):
    """(line, column) of an offset as the index counts them: 0-based, the column in UTF-16 code units."""
    start = text.rfind("\n", 0, off) + 1
    return text.count("\n", 0, off), len(text[start:off].encode("utf-16-le")) // 2


def _rng(text, first, last, name):
    """The index range entry [l0, c0, l1, c1, nameline, namecol] of the declaration from `first` to just after `last`."""
    s = text.index(first)
    e = text.index(last, s) + len(last)
    n = text.index(name, s)
    return list(_pos(text, s)) + list(_pos(text, e)) + list(_pos(text, n))


def _ilean(module, decls):
    return json.dumps({"version": 5, "module": module, "decls": decls, "references": {}})


def _index_files(alpha):
    return {
        "Toy/Alpha.ilean": _ilean("Toy.Alpha", {
            "Toy.Alpha.sum_le": _rng(alpha, "/-- The sum", "omega", "sum_le"),
            "Toy.Alpha.cfg": _rng(alpha, "/-- A toy", "height := 4", "cfg"),
            "Toy.Alpha.instOneToy": _rng(alpha, "instance instOneToy", "⟨toy_one⟩", "instOneToy"),
            "Toy.Alpha.classify": _rng(alpha, "def classify", "| _ => 2", "classify")}),
        "Toy/Beta.ilean": _ilean("Toy.Beta", {
            "Toy.Beta.pos": _rng(BETA, "/-- Positivity", "succ_pos q", "pos"),
            "Toy.Beta.property_of_isToy": _rng(BETA, "theorem property_of_isToy", "rfl", "property_of_isToy"),
            "Toy.Beta.n_pos": _rng(BETA, "theorem n_pos", "rfl", "n_pos"),
            "Toy.Beta.shared": _rng(BETA, "theorem shared", "rfl", "shared")}),
        "Toy/Gamma.ilean": _ilean("Toy.Gamma", {"Toy.Beta.shared": _rng(GAMMA, "theorem shared", "Eq.refl q", "shared")}),
        "Toy/Dup.ilean": _ilean("Toy.Dup", {"Toy.Dup.twice": _rng(DUP, "theorem twice", "by simp", "twice")}),
        "Toy/Dup2.ilean": _ilean("Toy.Dup", {"Toy.Dup.twice": _rng(DUP, "theorem twice", "by simp", "twice")}),
        "Toy/Base.ilean": _ilean("Toy.Base", {"weight": _rng(BASE_SRC, "def weight", ":= 1", "weight"),
                                              "half_sum": _rng(BASE_SRC, "def half_sum", ":= 2", "half_sum")}),
        "Toy/Long.ilean": _ilean("Toy.Long", {"Toy.Long.long_one": _rng(LONG, "/-- A long", "tac_43", "long_one")}),
        "Toy/Anon.ilean": _ilean("Toy.Anon", {"Toy.Anon.instOneToy": _rng(ANON, "instance", "\u27e81\u27e9", "instance")}),
        "Toy/Astral.ilean": _ilean("Toy.Astral", {"Toy.Astral.\U0001d538_one": _rng(ASTRAL, "theorem", ":= rfl", "\U0001d538_one"),
                                                  "Toy.Astral.\U0001d538a": _rng(ASTRAL, "def", ":= 1", "\U0001d538a"),
                                                  "Toy.Astral.later": _rng(ASTRAL, "theorem later", ":= rfl", "later")}),
    }


MAP_OBJ = {"statements": [
    {"id": "Toy.Alpha.classify", "lean": "Toy.Alpha.classify", "file": "Toy/Alpha.lean"},
    {"id": "Toy.Alpha.sum_le", "lean": "Toy.Alpha.sum_le", "file": "Toy/Alpha.lean"},
    {"id": "Toy.Beta.pos", "lean": "Toy.Beta.pos", "file": "Toy/Beta.lean"},
    {"id": "Toy.Long.long_one", "lean": "Toy.Long.long_one", "file": "Toy/Long.lean"}]}


def _h(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _put(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(data if isinstance(data, bytes) else data.encode("utf-8"))


BASE_MD = """## What this proof uses
- Standing assumptions: those of the statement, for the data `D`.
- Lemma Alpha, bounded sums: the sum is at most `n²`. {lean Toy.Alpha.sum_le}

## Proof
1. By Lemma Alpha, the sum `S` is at most `n²`. {lean lines 9-10}
2. Split the range in two parts. {lean Toy.Alpha.cfg} {ai}
   The split point is chosen so both parts have equal weight.
   1. The left part is bounded. {lean lines 12-13}
3. Combine the parts.

## About this proof
The proof adds two bounds and nothing else.

## Not opened
- The proof of Lemma Alpha.
"""
# (key, text that is hashed), steps in pre-order first, then Uses, about, Not-opened (the check's own order).
BASE_ITEMS = [
    ("1", "By Lemma Alpha, the sum `S` is at most `n²`. {lean lines 9-10}"),
    ("2", "Split the range in two parts. {lean Toy.Alpha.cfg} {ai}\n   The split point is chosen so both parts have equal weight."),
    ("2.1", "The left part is bounded. {lean lines 12-13}"),
    ("3", "Combine the parts."),
    ("u1", "Standing assumptions: those of the statement, for the data `D`."),
    ("u2", "Lemma Alpha, bounded sums: the sum is at most `n²`. {lean Toy.Alpha.sum_le}"),
    ("about", "The proof adds two bounds and nothing else."),
    ("n1", "The proof of Lemma Alpha."),
]
DOC_SUM = "/-- The sum of the first `n` terms is at most `n²`.\n  Second line of the comment, kept as written. -/"
T_L910 = "theorem sum_le (h : 0 < n) :\n    sumTo n ≤ n * n := by"
T_SUM = DOC_SUM + "\n" + "theorem sum_le (h : 0 < n) :\n    sumTo n ≤ n * n "
T_CFG = "/-- A toy configuration. -/\n" + "def cfg : Config "
T_L1213 = "  | zero => simp\n  | succ k ih => omega"
LEAN_HASHES = [_h(T_L910), _h(T_CFG), _h(T_L1213), _h(T_SUM)]


def _order_of(items):
    return _h("\n".join("%d:%s" % (k.count("."), _h(t)) for k, t in items if k[0].isdigit()))


def _kind_of(k):
    return "steps" if k[0].isdigit() else ("uses" if k[0] == "u" else ("about" if k == "about" else "not_opened"))


def _sc(items=None, lean=LEAN_HASHES, by="Ada", second="Bo", drop_lean=False):
    """A sidecar text built from hand-written item texts: what was read (hashes), and `lean` (hashes of the Lean texts)."""
    items = BASE_ITEMS if items is None else items
    d = {"by": by, "second_read_by": second, "date": "2026-11-28", "order": _order_of(items),
         "steps": [_h(t) for k, t in items if _kind_of(k) == "steps"], "uses": [_h(t) for k, t in items if _kind_of(k) == "uses"],
         "not_opened": [_h(t) for k, t in items if _kind_of(k) == "not_opened"], "about": next(_h(t) for k, t in items if k == "about")}
    if not drop_lean:
        d["lean"] = lean
    return json.dumps(d)


GOOD_SC = _sc()


def _sub(md, old, new):
    assert old in md, f"fixture bug: {old!r} not in the reading"
    return md.replace(old, new, 1)


class _Fx:
    pass


@contextlib.contextmanager
def _fx(readings=None, sidecars=None, alpha=ALPHA, map_obj=MAP_OBJ, lang="en", index_over=None, files_over=None, sub=None, base=None):
    """A planted build host in a temp folder: index (idx), source (src), the map index (map.json), the readings folder (readings/<lang>), out (not created)."""
    with tempfile.TemporaryDirectory(dir=base) as root:
        f = _Fx()
        f.root = root
        f.idx, f.src, f.map = os.path.join(root, "idx"), os.path.join(root, "src"), os.path.join(root, "map.json")
        f.rd, f.out = os.path.join(root, "readings", lang, *([sub] if sub else [])), os.path.join(root, "out")
        index = _index_files(ALPHA)      # the layout of the source never changes between cells, only its text, so the ranges are those of the base text
        index.update(index_over or {})
        for n, t in index.items():
            if t is not None:
                _put(os.path.join(f.idx, n), t)
        sources = {"Toy/Alpha.lean": alpha, "Toy/Beta.lean": BETA, "Toy/Gamma.lean": GAMMA, "Toy/Dup.lean": DUP, "Toy/Base.lean": BASE_SRC, "Toy/Long.lean": LONG, "Toy/Anon.lean": ANON, "Toy/Astral.lean": ASTRAL}
        sources.update(files_over or {})
        for n, t in sources.items():
            if t is not None:
                _put(os.path.join(f.src, n), t)
        _put(f.map, json.dumps(map_obj))
        os.makedirs(f.rd)
        for sid, md in (readings if readings is not None else {"Toy.Alpha.classify": BASE_MD}).items():
            _put(os.path.join(f.rd, sid + ".md"), md)
        for sid, sc in (sidecars if sidecars is not None else {"Toy.Alpha.classify": GOOD_SC}).items():
            _put(os.path.join(f.rd, sid + ".second-read.json"), sc)
        f.build = lambda **kw: build_readings(f.rd, f.idx, f.src, PIN, f.map, f.out, **kw)
        f.args = lambda *extra: ["--readings", f.rd, "--ilean-dir", f.idx, "--src", f.src, "--pin", PIN, "--map-index", f.map, "--out", f.out] + list(extra)
        yield f


def _cli(f, args=None):
    """(rc, stdout lines, stderr) of the CLI (the self-test not asked for)."""
    buf, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(err):
        rc = main(["build_layered_readings.py"] + (f.args() if args is None else args), selftest_first=False)
    return rc, [x for x in buf.getvalue().split("\n") if x], err.getvalue()


def _jd(f, sid="Toy.Alpha.classify", lang="en"):
    with open(os.path.join(f.out, lang, sid + ".json"), "rb") as fh:
        return json.loads(fh.read().decode("utf-8"))


def _step(d, key):
    todo = list(d["steps"])
    while todo:
        s = todo.pop(0)
        if s["key"] == key:
            return s
        todo += s["children"]
    return None


def _eq(actual, expected):
    return actual == expected, f"expected {expected!r}, got {actual!r}"


def _codes(refs):
    return [r.split(" ", 1)[0] for r in refs]


def _only(refs, code, n=1, where=None, msg=None):
    got = _codes(refs)
    ok = got == [code] * n
    if ok and where is not None:
        ok = any(r.split(" ", 2)[1] == where for r in refs)
    if ok and msg is not None:
        ok = any(msg in r for r in refs)
    return ok, f"expected {n} x {code} (where {where!r}, msg {msg!r}), got {refs!r}"


def _snap_out(root):
    """{relative path: (bytes, mtime_ns) for a file, None for a folder} of everything under `root`: the FILES by bytes and mtime, the folders by NAME only (the tool
    creates and removes temporary files in a folder it writes, which changes that folder's mtime). For OUT; the inputs, which the tool never writes, use `_snap`."""
    out = {}
    for r, ds, fs in os.walk(root):
        for n in fs:
            p = os.path.join(r, n)
            out[os.path.relpath(p, root)] = (open(p, "rb").read(), os.stat(p).st_mtime_ns)
        for n in ds:
            out[os.path.relpath(os.path.join(r, n), root)] = None
    return out


def _snap(root):
    """{relative path: (bytes, mtime_ns)} of every file and folder under root, folder mtimes included: only for folders the tool never writes (its inputs)."""
    out = {}
    for r, ds, fs in os.walk(root):
        for n in fs + ds:
            p = os.path.join(r, n)
            out[os.path.relpath(p, root)] = (open(p, "rb").read() if os.path.isfile(p) else None, os.stat(p).st_mtime_ns)
    return out


def _s3(md, text):
    """The base reading with step 3's text replaced."""
    return _sub(md, "3. Combine the parts.", "3. " + text)


def _place(kind, file, first, last, text, remainder=0, comment=None, name=None):
    p = {"kind": kind, "file": file, "first_line": first, "last_line": last, "pin": PIN, "text": text, "remainder": remainder, "comment": comment}
    if name is not None:
        p["name"] = name
    return p


P_L910 = _place("lines", "Toy/Alpha.lean", 9, 10, T_L910)
P_L1213 = _place("lines", "Toy/Alpha.lean", 12, 13, T_L1213)
P_SUM = _place("name", "Toy/Alpha.lean", 7, 13, DOC_SUM + "\ntheorem sum_le (h : 0 < n) :\n    sumTo n ≤ n * n := by\n  induction n with\n" + T_L1213,
               comment=DOC_SUM, name="Toy.Alpha.sum_le")
P_CFG = _place("name", "Toy/Alpha.lean", 15, 18, "/-- A toy configuration. -/\ndef cfg : Config where\n  width := 3\n  height := 4",
               comment="/-- A toy configuration. -/", name="Toy.Alpha.cfg")

EXPECTED_JSON = {
    "statement": "Toy.Alpha.classify", "lang": "en", "pin": PIN, "status": "read", "reasons": [], "by": "Ada", "second_read_by": "Bo", "date": "2026-11-28",
    "uses": [
        {"key": "u1", "name": "Standing assumptions", "gives": "those of the statement, for the data `D`.", "step": None, "cites": [], "places": []},
        {"key": "u2", "name": "Lemma Alpha, bounded sums", "gives": "the sum is at most `n²`.", "step": "Toy.Alpha.sum_le", "cites": [], "places": [P_SUM]}],
    "steps": [
        {"key": "1", "maths": "By Lemma Alpha, the sum `S` is at most `n²`.", "places": [P_L910], "cites": [], "ai": False, "comment": "", "children": []},
        {"key": "2", "maths": "Split the range in two parts.", "places": [P_CFG], "cites": [], "ai": True,
         "comment": "The split point is chosen so both parts have equal weight.",
         "children": [{"key": "2.1", "maths": "The left part is bounded.", "places": [P_L1213], "cites": [], "ai": False, "comment": "", "children": []}]},
        {"key": "3", "maths": "Combine the parts.", "places": [], "cites": [], "ai": False, "comment": "", "children": []}],
    "about": "The proof adds two bounds and nothing else.", "not_opened": ["The proof of Lemma Alpha."]}


def _selftest_cases():
    cases = []

    def case(cid, desc):
        def deco(fn):
            cases.append((cid, desc, fn))
            return fn
        return deco

    # ---- U: usage
    @case("U1", "[U] usage: each of the six options is required once with a value, `--for-publication` once with none; a missing, repeated or unknown option, a missing value, "
                "a value that is an option, an empty --pin, an extra word, `--for-publication=x`, a flag twice and `--help` are exit 2 with nothing on stdout and nothing written. "
                "Catches: an option with a default, a repeat taking the last, a flag taking a value")
    def _():
        with _fx() as f:
            base = f.args()
            res = {}

            def run(name, args):
                rc, so, _se = _cli(f, args)
                res[name] = (rc, so, os.path.exists(f.out))
            for o in ("--readings", "--ilean-dir", "--src", "--pin", "--map-index", "--out"):
                i = base.index(o)
                run("missing " + o, base[:i] + base[i + 2:])
            run("repeat pin", base + ["--pin", PIN])
            run("repeat flag", base + ["--for-publication", "--for-publication"])
            run("value missing", base[:-1])
            run("value is option", base[:-1] + ["--for-publication"])
            run("empty pin", base[:base.index("--pin") + 1] + [""] + base[base.index("--pin") + 2:])
            run("extra word", base + ["more"])
            run("flag with value", base + ["--for-publication=x"])
            run("flag then word", base + ["--for-publication", "yes"])
            run("unknown", base + ["--force"])
            run("help", ["--help"])
            run("none", [])
            return _eq(res, {k: (2, [], False) for k in res})

    @case("U1b", "[U] a full command line builds (exit 0, one file written); so does the same with `--for-publication` for a reading that is `read`. Catches: a usage parser that refuses the good line")
    def _():
        with _fx() as f:
            a = _cli(f)
            with _fx() as g:
                b = _cli(g, g.args("--for-publication"))
            return _eq((a[0], os.path.exists(os.path.join(f.out, "en", "Toy.Alpha.classify.json")), b[0]), (0, True, 0))

    @case("U2", "[U] a normal run asks for the self-test first: a failing one is exit 4, nothing on stdout, `REFUSED: selftest failed; no result reported`, nothing written; "
                "`main` has `selftest_first` defaulting to True and the `__main__` entry does not override it. Catches: a normal run that skips the self-test")
    def _():
        g, real = globals(), globals()["selftest_quiet"]
        with _fx() as f:
            try:
                g["selftest_quiet"] = lambda: 4
                buf, err = io.StringIO(), io.StringIO()
                with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(err):
                    rc = main(["build_layered_readings.py"] + f.args())
            finally:
                g["selftest_quiet"] = real
            default = inspect.signature(main).parameters["selftest_first"].default
            with open(__file__, encoding="utf-8") as fh:
                src = fh.read()
            entries = list(re.finditer(r"if\s+__name__\s*==\s*[\"']__main__[\"']\s*:", src))
            tail = src[entries[-1].end():] if entries else ""
            return _eq((rc, buf.getvalue(), err.getvalue().strip(), os.path.exists(f.out), default is True, "main(" in tail, "selftest_first" in tail),
                       (4, "", "REFUSED: selftest failed; no result reported", False, True, True, False))

    # ---- C: the repo check first
    @case("C1", "[C] a refusal of the repo check is printed unchanged and alone (the host's own checks are not run beside it), nothing is written: an unknown marker on step 3 is "
                "the check's line verbatim even though another reading has a host-level fault. Catches: skipping the check, reordering or rewording its line, host faults mixed in")
    def _():
        with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Combine the parts. {note here}"), "Toy.Alpha.sum_le": _s3(BASE_MD, "Combine. {lean Toy.Alpha.nope}")}, sidecars={}) as f:
            refs, rep = f.build()
            return _eq((refs, rep, os.path.exists(f.out)), (["LREAD-MARKER Toy.Alpha.classify#3 unknown or malformed marker {note here}"], [], False))

    @case("C1b", "[C] the check's folder-level refusals are the check's too: a misnamed `Toy.X.MD` is its line verbatim. Catches: a folder listing of the host's own that misses it")
    def _():
        with _fx() as f:
            _put(os.path.join(f.rd, "Toy.X.MD"), BASE_MD)
            refs, rep = f.build()
            return _eq((refs, os.path.exists(f.out)), (["LREAD-SHAPE Toy.X.MD misnamed: a reading's file name ends in `.md` in lower case"], False))

    @case("C2", "[C] a reading the check accepts builds: no refusal, the report starts `READING Toy.Alpha.classify: read`, one file `out/en/Toy.Alpha.classify.json`. Catches: a build that refuses a clean reading")
    def _():
        with _fx() as f:
            refs, rep = f.build()
            return _eq((refs, rep[0], os.listdir(os.path.join(f.out, "en"))), ([], "READING Toy.Alpha.classify: read", ["Toy.Alpha.classify.json"]))

    @case("C3", "[C] an empty readings folder is the check's `CHECKED NOTHING: no reading in <folder>`, nothing written. Catches: a clean exit that built nothing")
    def _():
        with _fx(readings={}, sidecars={}) as f:
            refs, rep = f.build()
            rc = _cli(f)[0]
            return _eq((refs, rc, os.path.exists(f.out)), (["CHECKED NOTHING: no reading in " + f.rd], 1, False))

    @case("C4", "[K] a reading whose id is not a statement of the map index is `LREAD-STATEMENT <id>` (no map statement to hang it on; its own file is unknown). Catches: building a reading for no statement")
    def _():
        with _fx(readings={"Toy.Zzz": BASE_MD}, sidecars={}) as f:
            return _only(f.build()[0], "LREAD-STATEMENT", where="Toy.Zzz")

    # ---- C4 again: the nearest candidates for a reading whose id is not a statement
    def with_ids(*ids):
        return {"statements": MAP_OBJ["statements"] + [{"id": i, "lean": i, "file": "Toy/Alpha.lean"} for i in ids]}

    def stray(sid, *ids):
        """(refusal lines, OUT exists) of a reading `sid` over the base map plus statements `ids`."""
        with _fx(readings={sid: BASE_MD}, sidecars={}, map_obj=with_ids(*ids)) as f:
            refs = f.build()[0]
            return refs, os.path.exists(f.out)

    PLAIN = "LREAD-STATEMENT %s is not a statement of the map index"

    @case("C4a", "[K] rule 1: an id with a trailing `.s<digits>` or `.d<digits>` removed that is a map id is named: `Toy.Beta.pos.s2` gives `; did you mean Toy.Beta.pos`, so does `.d12`; the reading is refused, "
                 "not built under the shorter id (nothing written). `.sx` (no digits) and `.t2` are not versions. Catches: auto-resolving the candidate, a suffix rule that takes any suffix")
    def _():
        a, ea = stray("Toy.Beta.pos.s2")
        b, _eb = stray("Toy.Alpha.sum_le.d12")
        c, _ec = stray("Toy.Beta.pos.sx")
        d, _ed = stray("Toy.Beta.pos.t2")
        return _eq((a, ea, b, c, d), ([PLAIN % "Toy.Beta.pos.s2" + "; did you mean Toy.Beta.pos"], False, [PLAIN % "Toy.Alpha.sum_le.d12" + "; did you mean Toy.Alpha.sum_le"],
                                     [PLAIN % "Toy.Beta.pos.sx"], [PLAIN % "Toy.Beta.pos.t2"]))

    @case("C4b", "[K] rule 2: map ids that end with `.` plus the id, sorted: `Beta.pos` gives `Other.Beta.pos, Toy.Beta.pos` (the map lists Toy first). Catches: map order, only one, a substring match (`Beta.po`)")
    def _():
        a = stray("Beta.pos", "Other.Beta.pos")[0]
        b = stray("Beta.po", "Other.Beta.pos")[0]
        return _eq((a, b), ([PLAIN % "Beta.pos" + "; did you mean Other.Beta.pos, Toy.Beta.pos"], [PLAIN % "Beta.po"]))

    @case("C4c", "[K] rule 3: map ids with the same last component, sorted: `Zed.pos` gives `Other.pos, Toy.Beta.pos`. Catches: no rule 3, the last component compared as a suffix of text (`os`)")
    def _():
        a = stray("Zed.pos", "Other.pos", "Other.apos")[0]
        return _eq(a, [PLAIN % "Zed.pos" + "; did you mean Other.pos, Toy.Beta.pos"])

    @case("C4d", "[K] the order of preference: the first rule that gives any wins and the later rules add nothing. Rule 1 over 2 and 3 (`Toy.Beta.pos.s1`, with the map also holding `Q.Toy.Beta.pos.s1`, which rule 2 would give, "
                 "and `Other.s1`, which rule 3 would give) names only `Toy.Beta.pos`; rule 2 over 3 (`Beta.pos`, with `Other.pos` which rule 3 would add) names only `Toy.Beta.pos`. Catches: the three rules merged, a reversed preference")
    def _():
        a = stray("Toy.Beta.pos.s1", "Q.Toy.Beta.pos.s1", "Other.s1")[0]
        b = stray("Beta.pos", "Other.pos")[0]
        return _eq((a, b), ([PLAIN % "Toy.Beta.pos.s1" + "; did you mean Toy.Beta.pos"], [PLAIN % "Beta.pos" + "; did you mean Toy.Beta.pos"]))

    @case("C4e", "[K] the cap of 3: five map ids ending `.cap_x` (listed shuffled) with the id `cap_x` (rule 2) give the first 3 in sorted order; five with the last component `cap_y` and the id `Zed.cap_y` (rule 3) the same. "
                 "Catches: all of them, the last 3, the first 3 in map order")
    def _():
        five = lambda w: ["D.%s" % w, "A.%s" % w, "E.%s" % w, "C.%s" % w, "B.%s" % w]
        a = stray("cap_x", *five("cap_x"))[0]
        b = stray("Zed.cap_y", *five("cap_y"))[0]
        return _eq((a, b), ([PLAIN % "cap_x" + "; did you mean A.cap_x, B.cap_x, C.cap_x"], [PLAIN % "Zed.cap_y" + "; did you mean A.cap_y, B.cap_y, C.cap_y"]))

    @case("C4f", "[K] no candidate by any rule: the plain message exactly, with no suffix: `Toy.Zzz`, and a version-suffixed id whose shorter id is not a map id (`Toy.Nothing.s1`). Catches: a dangling `; did you mean`")
    def _():
        return _eq((stray("Toy.Zzz")[0], stray("Toy.Nothing.s1")[0]), ([PLAIN % "Toy.Zzz"], [PLAIN % "Toy.Nothing.s1"]))

    # ---- N: names
    @case("N1", "[N] `{lean Name}` resolves to its index range: `Toy.Alpha.sum_le` is lines 7 to 13 of `Toy/Alpha.lean` (the range includes the doc comment); an absent name is "
                "`LREAD-LEAN-NAME Toy.Alpha.classify#3` naming it. Catches: a name taken from the first line of the statement, or an absent name passed")
    def _():
        with _fx() as f:
            ok = f.build()[0]
            got = _jd(f)["uses"][1]["places"][0]
        with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Combine. {lean Toy.Alpha.nope}")}, sidecars={}) as g:
            bad = _only(g.build()[0], "LREAD-LEAN-NAME", where="Toy.Alpha.classify#3", msg="Toy.Alpha.nope")
        return (ok == [] and (got["file"], got["first_line"], got["last_line"]) == ("Toy/Alpha.lean", 7, 13) and bad[0]), (ok, got, bad)

    @case("N2", "[N] a name listed in two files is `LREAD-LEAN-AMBIGUOUS Toy.Alpha.classify#3`, the message listing BOTH files and never choosing one. Catches: taking the first listing")
    def _():
        with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Combine. {lean Toy.Beta.shared}")}, sidecars={}) as f:
            refs = f.build()[0]
            ok, d = _only(refs, "LREAD-LEAN-AMBIGUOUS", where="Toy.Alpha.classify#3", msg="Toy/Beta.lean")
            return ok and "Toy/Gamma.lean" in refs[0] and not os.path.exists(f.out), (d, refs)

    @case("N3", "[N] `{lean Name in File}`: for the ambiguous name it resolves to that file (Toy/Gamma.lean, line 3); a file the name is not in (`Toy/Alpha.lean`) is `LREAD-LEAN-NAME`; "
                "a file for a name that is not ambiguous, even the right file, is `LREAD-LEAN-NAME` with `names a file for a name that is not ambiguous`; a name the index lacks, with a file, is `LREAD-LEAN-NAME`. "
                "Catches: a file always accepted, or ignored")
    def _():
        def go(marker):
            with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Combine. " + marker)}, sidecars={}) as f:
                refs = f.build()[0]
                return refs, (_jd(f)["steps"][2]["places"] if not refs else None)
        r1, p1 = go("{lean Toy.Beta.shared in Toy/Gamma.lean}")
        r2, _ = go("{lean Toy.Beta.shared in Toy/Alpha.lean}")
        r3, _ = go("{lean Toy.Alpha.sum_le in Toy/Alpha.lean}")
        r4, _ = go("{lean Toy.Alpha.nope in Toy/Alpha.lean}")
        got = (r1, [(p["file"], p["first_line"], p["last_line"]) for p in p1], _codes(r2), _codes(r3), "names a file for a name that is not ambiguous" in r3[0], _codes(r4))
        return _eq(got, ([], [("Toy/Gamma.lean", 3, 3)], ["LREAD-LEAN-NAME"], ["LREAD-LEAN-NAME"], True, ["LREAD-LEAN-NAME"]))

    @case("N4", "[N] a name listed twice with the identical file and range (two index files of one module) is not ambiguous: it resolves. Catches: any second listing counted as ambiguous")
    def _():
        with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Combine. {lean Toy.Dup.twice}")}, sidecars={}) as f:
            refs = f.build()[0]
            p = _jd(f)["steps"][2]["places"][0] if not refs else None
            return _eq((refs, p and (p["file"], p["first_line"], p["last_line"])), ([], ("Toy/Dup.lean", 1, 1)))

    @case("N5", "[N] the index range is checked against the source: a range whose last line is past the file, a column past its line, and a name position where the declared name is not "
                "are each `LREAD-LEAN-NAME ... does not fit the source`, nothing written. Catches: cutting from a stale index")
    def _():
        out = []
        for label, over in (("line", [14, 0, 90, 2, 15, 4]), ("col", [14, 0, 17, 99, 15, 4]), ("name", [14, 0, 17, 14, 16, 2])):
            with _fx(index_over={"Toy/Alpha.ilean": _ilean("Toy.Alpha", dict(json.loads(_index_files(ALPHA)["Toy/Alpha.ilean"])["decls"], **{"Toy.Alpha.cfg": over}))}) as f:
                refs = f.build()[0]
                out.append((_codes(refs), "does not fit the source" in " ".join(refs), os.path.exists(f.out)))
        return _eq(out, [(["LREAD-LEAN-NAME"], True, False)] * 3)

    @case("N6", "[N] an unnamed declaration (an anonymous instance) has its keyword at the name position and is accepted there: `{lean Toy.Anon.instOneToy}` resolves to line 1 of `Toy/Anon.lean`, "
                "its statement part (up to the `:=`) is hashed as `instance : One Toy ` and a sidecar with that hash is `read`. Catches: the name-position check refusing every anonymous instance, a cut from the wrong offset")
    def _():
        items = [(k, ("Combine the parts. {lean Toy.Anon.instOneToy}" if k == "3" else t)) for k, t in BASE_ITEMS]
        md = _s3(BASE_MD, "Combine the parts. {lean Toy.Anon.instOneToy}")
        with _fx(readings={"Toy.Alpha.classify": md}, sidecars={"Toy.Alpha.classify": _sc(items, LEAN_HASHES + [_h("instance : One Toy ")])}) as f:
            refs, rep = f.build()
            p = _step(_jd(f), "3")["places"][0]
            return _eq((refs, rep[0], (p["file"], p["first_line"], p["last_line"])), ([], "READING Toy.Alpha.classify: read", ("Toy/Anon.lean", 1, 1)))

    @case("N7", "[N] the columns of the index are UTF-16 code units (LSP positions), not code points: on a line with characters outside the Basic Multilingual Plane (`\U0001d538`, U+1D538, which counts 2). "
                "Line 1 of `Toy/Astral.lean` is `theorem \U0001d538_one : \U0001d538 = \U0001d538 := rfl`: THREE of them come before the range end, so the end column is 3 past its code point count and "
                "a code point reading puts the end past the line; line 3 is `def \U0001d538a : Nat := 1  theorem later : P := rfl`: one comes before the name `later`, so its name column is 1 past. "
                "a declaration that follows one (`Toy.Astral.later`, name column 1 past its code point column) and one whose range ends after one (`\U0001d538_one`) both resolve, and the statement "
                "part of `later` is hashed as `theorem later : P `. Catches: columns read as code points (the real index: 803 of 23,833 range ends then lie past their line)")
    def _():
        items = [(k, ("Combine the parts. {lean Toy.Astral.later} {lean Toy.Astral.\U0001d538_one}" if k == "3" else t)) for k, t in BASE_ITEMS]
        md = _s3(BASE_MD, "Combine the parts. {lean Toy.Astral.later} {lean Toy.Astral.\U0001d538_one}")
        both = _h("theorem later : P " + "\n" + "theorem \U0001d538_one : \U0001d538 = \U0001d538 ")
        with _fx(readings={"Toy.Alpha.classify": md}, sidecars={"Toy.Alpha.classify": _sc(items, LEAN_HASHES + [both])}) as f:
            refs, rep = f.build()
            ps = _step(_jd(f), "3")["places"] if not refs else []
            return _eq((refs, rep[0], [(p["file"], p["first_line"], p["last_line"]) for p in ps]), ([], "READING Toy.Alpha.classify: read", [("Toy/Astral.lean", 3, 3), ("Toy/Astral.lean", 1, 1)]))

    # ---- F: candidates for an absent name
    def sug(names):
        """An extra index file `Toy/Sug.ilean` (module `Toy.Sug`) that declares `names`, in the order given (a range of one line, never cut)."""
        return {"Toy/Sug.ilean": _ilean("Toy.Sug", {n: [0, 0, 0, 5, 0, 0] for n in names})}

    def absent(written, names, marker=None):
        """(refusal lines, OUT exists) of step 3 `{lean <written>}` (or `marker`) over the base index plus the extra names."""
        with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Combine. " + (marker or "{lean %s}" % written))}, sidecars={}, index_over=sug(names)) as f:
            return f.build()[0], os.path.exists(f.out)

    OLD = "LREAD-LEAN-NAME Toy.Alpha.classify#3 {lean %s} is not a declaration of the index"

    @case("F1", "[N] an absent name whose full-name candidate is unique gets the suffix `; did you mean <name>`: `cfg` is absent and `Toy.Alpha.cfg` ends with `.cfg`; a written name with a dot (`Alpha.cfg`) works the same; "
                "the build still refuses and writes nothing. Catches: no candidates, a candidate found by a substring or a prefix")
    def _():
        a, ea = absent("cfg", [])
        b, _eb = absent("Alpha.cfg", [])
        c, _ec = absent("fg", [])
        return _eq((a, ea, b, c), ([OLD % "cfg" + "; did you mean Toy.Alpha.cfg"], False, [OLD % "Alpha.cfg" + "; did you mean Toy.Alpha.cfg"], [OLD % "fg"]))

    @case("F2", "[N] two candidates are listed sorted, whatever order the index lists them in: `pair_lemma` with `Toy.B.pair_lemma` listed before `Toy.A.pair_lemma` gives `; did you mean Toy.A.pair_lemma, Toy.B.pair_lemma`. "
                "Catches: index order, or only the first")
    def _():
        return _eq(absent("pair_lemma", ["Toy.B.pair_lemma", "Toy.A.pair_lemma"])[0], [OLD % "pair_lemma" + "; did you mean Toy.A.pair_lemma, Toy.B.pair_lemma"])

    @case("F3", "[N] more than 3 candidates: only the first 3 in sorted order are listed (five `gap_lemma` names, listed shuffled, give A, B, C). Catches: all of them, the last 3, the first 3 in index order")
    def _():
        names = ["Toy.D.gap_lemma", "Toy.A.gap_lemma", "Toy.E.gap_lemma", "Toy.C.gap_lemma", "Toy.B.gap_lemma"]
        return _eq(absent("gap_lemma", names)[0], [OLD % "gap_lemma" + "; did you mean Toy.A.gap_lemma, Toy.B.gap_lemma, Toy.C.gap_lemma"])

    @case("F4", "[N] no candidate: the old message exactly, with no suffix (`Toy.Alpha.nope`). Catches: a trailing `; did you mean` with nothing after it")
    def _():
        return _eq(absent("Toy.Alpha.nope", [])[0], [OLD % "Toy.Alpha.nope"])

    @case("F5", "[N] the same for `{lean Name in File}` whose name is absent: the suffix is added and the build refuses (the candidate is never taken, the file is not looked at). Catches: the suffix only without a file")
    def _():
        refs, exists = absent("cfg", [], marker="{lean cfg in Toy/Alpha.lean}")
        return _eq((refs, exists), (["LREAD-LEAN-NAME Toy.Alpha.classify#3 {lean cfg} is not a declaration of the index; did you mean Toy.Alpha.cfg"], False))

    @case("F6", "[N] a candidate is never AUTO-RESOLVED: with a unique candidate the reading is refused, nothing is written (not even a place built from the candidate), and the report is empty. "
                "Catches: an implementation that resolves the unique suffix match and builds")
    def _():
        with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Combine. {lean cfg}")}, sidecars={}) as f:
            refs, rep = f.build()
            return _eq((_codes(refs), rep, os.path.exists(f.out)), (["LREAD-LEAN-NAME"], [], False))

    @case("F7", "[N] a written name that IS a full name is not touched: `Toy.Alpha.cfg` resolves (no refusal) although another index name (`Other.Toy.Alpha.cfg`) ends with it. Catches: suggesting or refusing when the name exists")
    def _():
        with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Combine. {lean Toy.Alpha.cfg}")}, sidecars={}, index_over=sug(["Other.Toy.Alpha.cfg"])) as f:
            refs = f.build()[0]
            p = _step(_jd(f), "3")["places"][0] if not refs else None
            return _eq((refs, p and (p["name"], p["file"])), ([], ("Toy.Alpha.cfg", "Toy/Alpha.lean")))

    # ---- L: lines
    @case("L1", "[L] `{lean lines a-b}` of the statement's own file (26 lines, ending in LF): a > b, b past the end (27, and 26 is fine), a < 1 are `LREAD-LEAN-LINES Toy.Alpha.classify#3`; "
                "1-26, 26-26 and 20-20 build. Catches: 0-based lines, a phantom line after the final LF, a missing a <= b check")
    def _():
        out = {}
        for rng in ("5-4", "20-27", "0-3", "27-27", "26-26", "1-26", "20-20"):
            with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Combine. {lean lines %s}" % rng)}, sidecars={}) as f:
                out[rng] = _codes(f.build()[0])
        L = ["LREAD-LEAN-LINES"]
        return _eq(out, {"5-4": L, "20-27": L, "0-3": L, "27-27": L, "26-26": [], "1-26": [], "20-20": []})

    @case("L2", "[L] exactly lines a to b are cut, both ends inclusive, joined by LF with no trailing LF: lines 17-18 are `  width := 3` and `  height := 4`; 12-12 is one line; the file is the "
                "STATEMENT's own (a reading `Toy.Beta.pos` has the file `Toy/Beta.lean`, whose line 4 is its theorem). Catches: an off-by-one at either end, the wrong file")
    def _():
        with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Combine. {lean lines 17-18} {lean lines 12-12}"),
                           "Toy.Beta.pos": BASE_MD.replace("{lean lines 9-10}", "{lean lines 4-4}").replace("{lean lines 12-13}", "{lean lines 6-6}")}, sidecars={}) as f:
            refs = f.build()[0]
            a = _step(_jd(f), "3")["places"]
            b = _step(_jd(f, "Toy.Beta.pos"), "1")["places"][0]
            return _eq((refs, [(p["first_line"], p["last_line"], p["text"]) for p in a], (b["file"], b["text"])),
                       ([], [(17, 18, "  width := 3\n  height := 4"), (12, 12, "  | zero => simp")], ("Toy/Beta.lean", "theorem pos (q : Nat) : 0 < q + 1 := Nat.succ_pos q")))

    # ---- K: cites and steps
    @case("K1", "[K] `{cite X}` must be a statement of the map index: `Toy.Nowhere` is `LREAD-CITE Toy.Alpha.classify#3`; `Toy.Beta.pos` passes and is listed in the step's `cites`; the reading's own id is the "
                "check's `LREAD-CITE` line, verbatim. Catches: any id accepted, the own-statement rule dropped")
    def _():
        with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Combine. {cite Toy.Nowhere}")}, sidecars={}) as f:
            bad = _only(f.build()[0], "LREAD-CITE", where="Toy.Alpha.classify#3", msg="Toy.Nowhere")
        with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Combine. {cite Toy.Beta.pos}")}, sidecars={}) as g:
            refs = g.build()[0]
            cites = _step(_jd(g), "3")["cites"]
        with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Combine. {cite Toy.Alpha.classify}")}, sidecars={}) as h:
            own = h.build()[0]
        return (bad[0] and refs == [] and cites == ["Toy.Beta.pos"] and own == ["LREAD-CITE Toy.Alpha.classify#3 a reading may not cite its own statement"]), (bad, refs, cites, own)

    @case("K2", "[K] a Uses line's map step is derived from its `{lean Name}`: `Toy.Beta.pos` gives `Toy.Beta.pos`; a `{cite Toy.Beta.pos}` beside it passes, `{cite Toy.Alpha.sum_le}` is `LREAD-USES-STEP Toy.Alpha.classify#u2`; "
                "a name that is no statement (`Toy.Alpha.cfg`) gives no step, so a cite beside it is `LREAD-USES-STEP`; a Uses line with no `{lean Name}` has step null and its cite is only a cite. "
                "Catches: a cite trusted without comparing, a step taken from the cite")
    def _():
        line = "- Lemma Alpha, bounded sums: the sum is at most `n²`. {lean Toy.Alpha.sum_le}"

        def go(new):
            with _fx(readings={"Toy.Alpha.classify": _sub(BASE_MD, line, new)}, sidecars={}) as f:
                refs = f.build()[0]
                return refs, (_jd(f)["uses"][1] if not refs else None)
        a, ua = go("- Lemma B, sign: the quantity is positive. {lean Toy.Beta.pos} {cite Toy.Beta.pos}")
        b, _ = go("- Lemma B, sign: the quantity is positive. {lean Toy.Beta.pos} {cite Toy.Alpha.sum_le}")
        c, _ = go("- Lemma C, config: the setting is fixed. {lean Toy.Alpha.cfg} {cite Toy.Beta.pos}")
        d, ud = go("- Lemma D, config: the setting is fixed. {lean Toy.Alpha.cfg}")
        e, ue = go("- Lemma E, plain: the lines are read. {lean lines 9-10} {cite Toy.Beta.pos}")
        got = (a, ua["step"], ua["cites"], _codes(b), b and b[0].split(" ")[1], _codes(c), d, ud["step"], e, ue["step"], ue["cites"])
        return _eq(got, ([], "Toy.Beta.pos", ["Toy.Beta.pos"], ["LREAD-USES-STEP"], "Toy.Alpha.classify#u2", ["LREAD-USES-STEP"], [], None, [], None, ["Toy.Beta.pos"]))

    # ---- V: visible names
    @case("V1", "[V] rule A: a visible token equal to a full qualified name of the index is `LREAD-VISIBLE-NAME` (in a step's maths, inside a backtick span, in a step's comment, in a Uses `gives`, "
                "in About and in a Not-opened line, each naming its own item). Catches: a rule over the maths of steps only, a backtick span exempt")
    def _():
        t = "Toy.Alpha.sum_le"
        cases = {"3": _s3(BASE_MD, f"Combine using {t} here."), "3b": _s3(BASE_MD, f"Combine using `{t}` here."),
                 "2": _sub(BASE_MD, "have equal weight.", f"have equal weight by {t}."),
                 "u1": _sub(BASE_MD, "for the data `D`.", f"for the data {t}."),
                 "about": _sub(BASE_MD, "and nothing else.", f"and {t} else."), "n1": _sub(BASE_MD, "The proof of Lemma Alpha.", f"The proof of {t}.")}
        out = {}
        for k, md in cases.items():
            with _fx(readings={"Toy.Alpha.classify": md}, sidecars={}) as f:
                refs = f.build()[0]
                out[k] = (_codes(refs), refs[0].split(" ")[1] if refs else None)
        V = ["LREAD-VISIBLE-NAME"]
        return _eq(out, {"3": (V, "Toy.Alpha.classify#3"), "3b": (V, "Toy.Alpha.classify#3"), "2": (V, "Toy.Alpha.classify#2"), "u1": (V, "Toy.Alpha.classify#u1"), "about": (V, "Toy.Alpha.classify#about"), "n1": (V, "Toy.Alpha.classify#n1")})

    @case("V2", "[V] rule B: the last component `property_of_isToy` of an index name (6 or more characters, an underscore) is refused bare, after a dot of a prefix the index does not hold "
                "(`Other.property_of_isToy`), before a sentence period, and as `sum_le` (6 characters). Catches: rule B only for full names, or only bare")
    def _():
        out = []
        for w in ("the property_of_isToy bound", "the Other.property_of_isToy bound", "see property_of_isToy.", "the sum_le bound"):
            with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, w)}, sidecars={}) as f:
                out.append(_codes(f.build()[0]))
        return _eq(out, [["LREAD-VISIBLE-NAME"]] * 4)

    @case("V3", "[V] never refused: `Z1`, `H0`, `B2` and `n_pos` (an index last component of 5 characters), and `sum_le2` / `Toy.Alpha.sum_le2` (no such name). Catches: rule B without the 6-character floor, a prefix match")
    def _():
        with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Take Z1, H0, B2 and n_pos with sum_le2 and Toy.Alpha.sum_le2.")}, sidecars={}) as f:
            return _eq(f.build()[0], [])

    @case("V4", "[V] a name inside a `{lean ...}` marker is not visible text: `{lean Toy.Beta.property_of_isToy}` and `{lean Toy.Alpha.sum_le}` on a step build. Catches: scanning the raw text, markers included")
    def _():
        with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Combine. {lean Toy.Beta.property_of_isToy} {lean Toy.Alpha.sum_le}")}, sidecars={}) as f:
            return _eq(f.build()[0], [])

    @case("V5", "[V] a single-component index name is not a qualified name: `weight` (6 characters, no underscore) is an ordinary word and builds; `half_sum` (single component, 6+ characters, underscore) "
                "is caught by rule B. Catches: rule A over names with no dot (every English word equal to a root-level name refused)")
    def _():
        out = []
        for w in ("the weight of the parts", "the half_sum of the parts"):
            with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, w)}, sidecars={}) as f:
                out.append(_codes(f.build()[0]))
        return _eq(out, [[], ["LREAD-VISIBLE-NAME"]])

    # ---- W: windows
    @case("W1", "[W] the window is capped at 40 lines with the remainder: `Toy.Long.long_one` is 45 lines (doc comment, theorem, 43 body lines): `text` is the first 40, `remainder` 5, the range is 1 to 45; "
                "a `{lean lines 1-45}` window of the same file is the same; 40 lines exactly has remainder 0. Catches: a cap of 39 or 41, no remainder, a truncated count")
    def _():
        first40 = "\n".join(LONG_LINES[:40])
        md = _sub(BASE_MD, "3. Combine the parts.", "3. Combine. {lean Toy.Long.long_one} {lean lines 1-45} {lean lines 1-40}")
        with _fx(readings={"Toy.Long.long_one": md}, sidecars={}) as f:
            refs = f.build()[0]
            ps = _step(_jd(f, "Toy.Long.long_one"), "3")["places"] if not refs else []
            got = [(p["first_line"], p["last_line"], p["text"], p["remainder"]) for p in ps]
        return _eq((refs, got), ([], [(1, 45, first40, 5), (1, 45, first40, 5), (1, 40, first40, 0)]))

    @case("W2", "[W] the repository's comment is the doc comment byte for byte: `/-- ... -/` with its two-line body, the double space and `²` as written, and no trailing LF; a declaration "
                "with no doc comment (`Toy.Alpha.instOneToy`) and a line range have comment null. Catches: a comment stripped, re-wrapped or escaped; a doc invented for an undocumented declaration")
    def _():
        md = _s3(BASE_MD, "Combine. {lean Toy.Alpha.instOneToy} {lean lines 9-10}")
        with _fx(readings={"Toy.Alpha.classify": md}) as f:
            refs = f.build()[0]
            d = _jd(f)
            return _eq((refs, d["uses"][1]["places"][0]["comment"].encode("utf-8"), [p["comment"] for p in _step(d, "3")["places"]]),
                       ([], DOC_SUM.encode("utf-8"), [None, None]))

    @case("W3", "[W] a declaration shorter than 40 lines has remainder 0 and its text is all of its lines (`Toy.Alpha.cfg`, 4 lines). Catches: a remainder of 40 minus the length, a padded window")
    def _():
        with _fx() as f:
            f.build()
            p = _step(_jd(f), "2")["places"][0]
            return _eq((p["remainder"], p["text"].count("\n") + 1), (0, 4))

    @case("W4", "[W,O] every place carries exactly `kind`, `name` (names only), `file`, `first_line`, `last_line`, `pin`, `text`, `remainder`, `comment`; the pin is the --pin given. "
                "Catches: a place without its pin or lines")
    def _():
        with _fx() as f:
            f.build()
            d = _jd(f)
            a, b = d["uses"][1]["places"][0], d["steps"][0]["places"][0]
            return _eq((sorted(a), sorted(b), a["pin"], b["pin"]),
                       (sorted(["kind", "name", "file", "first_line", "last_line", "pin", "text", "remainder", "comment"]),
                        sorted(["kind", "file", "first_line", "last_line", "pin", "text", "remainder", "comment"]), PIN, PIN))

    # ---- H: sidecar v2, the Lean hashes
    def status(f):
        refs, rep = f.build()
        return refs, rep[0], [x for x in rep if x.startswith("  reason: ")]

    def with_alpha(old, new, **kw):
        assert old in ALPHA, old
        return _fx(alpha=ALPHA.replace(old, new, 1), **kw)

    @case("H1a", "[H] an item whose Lean text hash is in `lean` is checked: the full sidecar makes the reading `read`, with no reason. Catches: a status that never reaches `read`")
    def _():
        with _fx() as f:
            return _eq(status(f), ([], "READING Toy.Alpha.classify: read", []))

    @case("H1b", "[H] a changed STATEMENT part of a `{lean Name}` (line 16 `Config` to `Config2`, before the `where`) sends step 2 to not checked: `draft`, reason `lean lines changed: 2`. "
                 "Catches: a name hash over the whole declaration or none")
    def _():
        with with_alpha("def cfg : Config where", "def cfg : Config2 where") as f:
            return _eq(status(f), ([], "READING Toy.Alpha.classify: draft", ["  reason: lean lines changed: 2"]))

    @case("H1c", "[H] a changed PROOF body of a `{lean Name}` leaves it checked (what is compared is the statement, not the proof): line 11 inside `sum_le`, outside lines 9-10 and 12-13, keeps the reading `read`. "
                 "Catches: a name hash over the whole declaration range")
    def _():
        with with_alpha("  induction n with", "  induction n generalizing h with") as f:
            return _eq(status(f), ([], "READING Toy.Alpha.classify: read", []))

    @case("H1d", "[H] a changed line inside `{lean lines 9-10}` makes step 1 not checked (reason `lean lines changed: 1`); line 10's change after `:=` is in the proof of `sum_le`, so the Uses line u2 stays checked. "
                 "Catches: lines hashed by their numbers only, or the statement cut wrong")
    def _():
        with with_alpha("sumTo n ≤ n * n := by\n", "sumTo n ≤ n * n := by simp\n") as f:
            return _eq(status(f), ([], "READING Toy.Alpha.classify: draft", ["  reason: lean lines changed: 1"]))

    @case("H1e", "[H] an unrelated change outside every window and statement part (line 18, `height := 4` to `5`, in a `where` body) leaves the reading `read`. Catches: any source change unchecking")
    def _():
        with with_alpha("height := 4", "height := 5") as f:
            return _eq(status(f), ([], "READING Toy.Alpha.classify: read", []))

    @case("H1f", "[H] several changed items are listed in the check's item order joined by `, `: a change in line 10 and in the statement of cfg gives `lean lines changed: 1, 2`. Catches: a set order, a missing separator")
    def _():
        with _fx(alpha=ALPHA.replace("n * n := by\n", "n * n := by simp\n", 1).replace("def cfg : Config where", "def cfg : Config2 where", 1)) as f:
            return _eq(status(f), ([], "READING Toy.Alpha.classify: draft", ["  reason: lean lines changed: 1, 2"]))

    @case("H1g", "[H] an item with several Lean places hashes their texts in marker order joined by LF: step 3 `{lean lines 12-12} {lean lines 17-17}` is checked by the hash of the two lines joined by LF "
                 "and not checked by the hash of the reverse order. Catches: places hashed separately, in another order, or joined by another separator")
    def _():
        items = [(k, ("Combine the parts. {lean lines 12-12} {lean lines 17-17}" if k == "3" else t)) for k, t in BASE_ITEMS]
        md = _s3(BASE_MD, "Combine the parts. {lean lines 12-12} {lean lines 17-17}")
        fwd = LEAN_HASHES + [_h("  | zero => simp\n  width := 3")]
        rev = LEAN_HASHES + [_h("  width := 3\n  | zero => simp")]
        out = []
        for lean in (fwd, rev):
            with _fx(readings={"Toy.Alpha.classify": md}, sidecars={"Toy.Alpha.classify": _sc(items, lean)}) as f:
                out.append(status(f))
        return _eq(out, [([], "READING Toy.Alpha.classify: read", []), ([], "READING Toy.Alpha.classify: draft", ["  reason: lean lines changed: 3"])])

    @case("H2", "[H] a sidecar with no `lean` list is `draft` with reason `no lean hashes` (and no other reason), and a v1 sidecar (no `lean`) is the same: not a refusal, no `lean lines changed`. "
                "Catches: a refusal of the old shape, or `read` without Lean hashes")
    def _():
        with _fx(sidecars={"Toy.Alpha.classify": _sc(drop_lean=True)}) as f:
            return _eq(status(f), ([], "READING Toy.Alpha.classify: draft", ["  reason: no lean hashes"]))

    @case("H2b", "[H] `lean` that is not a list, or holds an entry that is not 64 lowercase hex, is `LREAD-SIDECAR Toy.Alpha.classify#lean`, nothing written. Catches: an unvalidated list")
    def _():
        out = []
        for bad in ("nope", {"a": 1}, ["abc"], [LEAN_HASHES[0].upper()], [5]):
            d = json.loads(GOOD_SC)
            d["lean"] = bad
            with _fx(sidecars={"Toy.Alpha.classify": json.dumps(d)}) as f:
                refs = f.build()[0]
                out.append((_codes(refs), refs[0].split(" ")[1] if refs else None, os.path.exists(f.out)))
        return _eq(out, [(["LREAD-SIDECAR"], "Toy.Alpha.classify#lean", False)] * 5)

    @case("H2c", "[H] an extra entry of `lean` that matches no item is accepted (the reading stays `read`), as a stale hash is in the check; with no sidecar at all the only reason is `no second read`. "
                 "Catches: a refusal of a stale Lean hash, `no lean hashes` added when there is no sidecar")
    def _():
        d = json.loads(GOOD_SC)
        d["lean"] = d["lean"] + ["0" * 64]
        with _fx(sidecars={"Toy.Alpha.classify": json.dumps(d)}) as f:
            a = status(f)
        with _fx(sidecars={}) as g:
            b = status(g)
        return _eq((a, b), (([], "READING Toy.Alpha.classify: read", []), ([], "READING Toy.Alpha.classify: draft", ["  reason: no second read"])))

    @case("H3", "[H] KNOWN GAP, pinned as it is: a change of a `variable` line in scope (line 5, `(n : Nat)` to `(n m : Nat)`), a hypothesis of the statement, is in no hash and leaves the reading `read`. "
                "If this cell goes red the gap was closed: change the contract, not the cell")
    def _():
        with with_alpha("variable (n : Nat)", "variable (n m : Nat)") as f:
            return _eq(status(f), ([], "READING Toy.Alpha.classify: read", []))

    @case("HP1", "[C,H] the status is the check's, not a second derivation: with a reworded step 3 the host's report lines equal the check's own `check_reading` lines for the same files, "
                 "and the only difference with a clean sidecar is the Lean reasons. Catches: a status derived a second time in the host")
    def _():
        md = _s3(BASE_MD, "Combine the parts again.")
        with _fx(readings={"Toy.Alpha.classify": md}) as f:
            rep = f.build()[1]
            _refs, want = chk.check_reading(os.path.join(f.rd, "Toy.Alpha.classify.md"), os.path.join(f.rd, "Toy.Alpha.classify.second-read.json"))
            return _eq((rep, rep[0]), (want, "READING Toy.Alpha.classify: draft"))

    # ---- P: publication
    @case("P1", "[P] with `for_publication` a `draft` reading is `SKEL-MATHS-DRAFT reading Toy.Alpha.classify` and nothing is written; with two readings, one `read` and one draft, only the draft is named "
                "and the `read` one is not written either; a `draft` by `no lean hashes` counts. Catches: publishing a draft, a partial write")
    def _():
        with _fx(sidecars={}) as f:
            a = f.build(for_publication=True)[0]
            ea = os.path.exists(f.out)
        with _fx(readings={"Toy.Alpha.classify": BASE_MD, "Toy.Alpha.sum_le": BASE_MD}, sidecars={"Toy.Alpha.classify": GOOD_SC}) as g:
            b = g.build(for_publication=True)[0]
            eb = os.path.exists(g.out)
        with _fx(sidecars={"Toy.Alpha.classify": _sc(drop_lean=True)}) as h:
            c = h.build(for_publication=True)[0]
        return _eq((a, ea, b, eb, c), (["SKEL-MATHS-DRAFT reading Toy.Alpha.classify"], False, ["SKEL-MATHS-DRAFT reading Toy.Alpha.sum_le"], False, ["SKEL-MATHS-DRAFT reading Toy.Alpha.classify"]))

    @case("P2", "[P] without `for_publication` a draft reading builds, its status in the JSON (`draft`, reasons `no second read`, by/second_read_by/date null). Catches: refusing drafts always")
    def _():
        with _fx(sidecars={}) as f:
            refs = f.build()[0]
            d = _jd(f)
            return _eq((refs, d["status"], d["reasons"], d["by"], d["second_read_by"], d["date"]), ([], "draft", ["no second read"], None, None, None))

    # ---- O: output
    @case("J1", "[O] the JSON of the base reading, exactly: statement, lang, pin, status, reasons, by, second_read_by, date, uses (key, name, gives, step, cites, places), steps nested by children "
                "(key, maths, places, cites, ai, comment, children), about, not_opened. Catches: a missing, renamed or flattened field, a comment kept in the maths")
    def _():
        with _fx() as f:
            f.build()
            return _eq(_jd(f), EXPECTED_JSON)

    @case("O1", "[O] the bytes are deterministic: keys sorted, separators `,` and `:`, non-ASCII as is (`²` is two bytes, not an escape), UTF-8, one LF at the end; a second run gives the same bytes. "
                "Catches: default separators, escaped non-ASCII, unsorted keys")
    def _():
        with _fx() as f:
            f.build()
            p = os.path.join(f.out, "en", "Toy.Alpha.classify.json")
            a = open(p, "rb").read()
            f.build()
            b = open(p, "rb").read()
            want = (json.dumps(EXPECTED_JSON, sort_keys=True, separators=(",", ":"), ensure_ascii=False) + "\n").encode("utf-8")
            return _eq((a == b, a == want, "²".encode("utf-8") in a, b"\\u" in a), (True, True, True, False))

    @case("O2", "[O] all or nothing: a refusal leaves OUT untouched (an existing `out/en/old.json` byte- and mtime-identical, no new file) and does not create OUT when it was absent; "
                "a refusing reading beside a good one writes neither. Catches: writing before every reading is checked")
    def _():
        with _fx(readings={"Toy.Alpha.classify": BASE_MD, "Toy.Alpha.sum_le": _s3(BASE_MD, "Combine. {lean Toy.Alpha.nope}")}) as f:
            a = f.build()[0]
            absent = os.path.exists(f.out)
            _put(os.path.join(f.out, "en", "old.json"), '{"old":1}\n')
            before = _snap_out(f.out)
            f.build()
            after = _snap_out(f.out)
        return _eq((_codes(a), absent, before == after), (["LREAD-LEAN-NAME"], False, True))

    @case("O3", "[B] read-only on every input: the readings, the index, the source and the map index are byte- and mtime-identical after a clean run and after a refusing one. Catches: any write beside the inputs")
    def _():
        res = []
        for md in (BASE_MD, _s3(BASE_MD, "Combine. {lean Toy.Alpha.nope}")):
            with _fx(readings={"Toy.Alpha.classify": md}) as f:
                snaps = lambda: [_snap(x) for x in (f.rd, f.idx, f.src)] + [(open(f.map, "rb").read(), os.stat(f.map).st_mtime_ns)]
                before = snaps()
                f.build()
                _cli(f)
                res.append(snaps() == before)
        return _eq(res, [True, True])

    @case("O4", "[B] bounded and contained input: a symlinked reading is the check's `LREAD-SHAPE Toy.Alpha.classify.md is a symlink: not read`; a symlinked source file, a source file that is a FIFO, a source "
                "folder that is a symlink out of --src, a symlinked index file, a symlinked map index are each an unreadable input (InputError, CLI exit 2, nothing written), none opened or followed. "
                "Catches: following a link, opening a FIFO, containment checked on the last component only")
    def _():
        out = {}

        def attempt(name, f):
            try:
                f.build()
                out[name] = "no error"
            except InputError:
                out[name] = ("InputError", _cli(f)[0], os.path.exists(f.out))
        with _fx() as f:
            os.rename(os.path.join(f.rd, "Toy.Alpha.classify.md"), os.path.join(f.root, "real.md"))
            os.symlink(os.path.join(f.root, "real.md"), os.path.join(f.rd, "Toy.Alpha.classify.md"))
            out["reading"] = f.build()[0]
        with _fx() as f:
            os.rename(os.path.join(f.src, "Toy", "Alpha.lean"), os.path.join(f.root, "real.lean"))
            os.symlink(os.path.join(f.root, "real.lean"), os.path.join(f.src, "Toy", "Alpha.lean"))
            attempt("src link", f)
        with _fx() as f:
            os.remove(os.path.join(f.src, "Toy", "Alpha.lean"))
            os.mkfifo(os.path.join(f.src, "Toy", "Alpha.lean"))
            attempt("src fifo", f)
        with _fx() as f:
            os.rename(os.path.join(f.src, "Toy"), os.path.join(f.root, "elsewhere"))
            os.symlink(os.path.join(f.root, "elsewhere"), os.path.join(f.src, "Toy"))
            attempt("src dir link", f)
        with _fx() as f:
            os.rename(os.path.join(f.idx, "Toy", "Beta.ilean"), os.path.join(f.root, "real.ilean"))
            os.symlink(os.path.join(f.root, "real.ilean"), os.path.join(f.idx, "Toy", "Beta.ilean"))
            attempt("idx link", f)
        with _fx() as f:
            os.rename(f.map, os.path.join(f.root, "real.json"))
            os.symlink(os.path.join(f.root, "real.json"), f.map)
            attempt("map link", f)
        want = ("InputError", 2, False)
        return _eq(out, {"reading": ["LREAD-SHAPE Toy.Alpha.classify.md is a symlink: not read"], "src link": want, "src fifo": want, "src dir link": want, "idx link": want, "map link": want})

    @case("O5", "[B] the cap of an index file, a source file and the map index is 8 MiB (8,388,608 bytes): exactly that is read, one byte more is an unreadable input (InputError, exit 2) for each of the three. "
                "Catches: the check's 1 MiB cap applied to sources, no cap, a cap off by one")
    def _():
        cap = 8 * 1024 * 1024
        md = _s3(BASE_MD, "Combine. {lean Toy.Dup.twice}")
        out = {}
        for extra in (0, 1):
            pad_src = DUP + "-- " + "x" * (cap - len(DUP.encode()) - 4 + extra) + "\n"
            assert len(pad_src.encode()) == cap + extra
            with _fx(readings={"Toy.Alpha.classify": md}, sidecars={}, files_over={"Toy/Dup.lean": pad_src}) as f:
                try:
                    out[("src", extra)] = f.build()[0]
                except InputError:
                    out[("src", extra)] = "InputError"
            dj = _index_files(ALPHA)["Toy/Dup.ilean"]
            pad_idx = dj + " " * (cap - len(dj.encode()) + extra)
            with _fx(readings={"Toy.Alpha.classify": md}, sidecars={}, index_over={"Toy/Dup.ilean": pad_idx}) as f:
                try:
                    out[("idx", extra)] = f.build()[0]
                except InputError:
                    out[("idx", extra)] = "InputError"
            with _fx() as f:
                mj = json.dumps(MAP_OBJ)
                _put(f.map, mj + " " * (cap - len(mj.encode()) + extra))
                try:
                    out[("map", extra)] = f.build()[0]
                except InputError:
                    out[("map", extra)] = "InputError"
        return _eq(out, {("src", 0): [], ("src", 1): "InputError", ("idx", 0): [], ("idx", 1): "InputError", ("map", 0): [], ("map", 1): "InputError"})

    @case("E1", "[B,O] `--out` is never inside or around the readings, the index or the source: `--out` under --ilean-dir, --src or --readings is exit 2 `cannot write output: --out is inside the input folder <option>`; "
                "`--out` that is the PARENT of the readings folder (`readings`, with the readings in `readings/en`) is `cannot write output: --out is around the input folder --readings` (around, not inside); nothing is written; "
                "a sibling folder whose name starts the same is fine. Catches: a prefix test on the path text, no test, the wording of the wrong test")
    def _():
        out = []
        for where, opt in (("idx", "--ilean-dir"), ("src", "--src"), ("rd", "--readings")):
            with _fx() as f:
                f.out = os.path.join(getattr(f, where), "sub")
                rc, so, se = _cli(f)
                out.append((rc, se.strip(), os.path.exists(f.out)))
                out[-1] = (rc, se.strip() == "cannot write output: --out is inside the input folder " + opt, os.path.exists(f.out))
        with _fx() as f:
            f.out = os.path.dirname(f.rd)
            rc, so, se = _cli(f)
            out.append((rc, se.strip(), os.path.exists(os.path.join(f.rd, "Toy.Alpha.classify.json"))))
        with _fx() as f:
            f.out = f.idx + "-out"
            out.append(f.build()[0])
        return _eq(out, [(2, True, False)] * 3 + [(2, "cannot write output: --out is around the input folder --readings", False)] + [[]])

    @case("E2", "[O] the language is the readings folder's name (`readings/zh` writes `out/zh/`); `lang=` overrides it; a language that is not a plain name (`..`, `a/b`, empty) is an unreadable input. "
                "Catches: a fixed `en`, a path out of OUT")
    def _():
        with _fx(lang="zh") as f:
            f.build()
            a = os.listdir(f.out)
        with _fx() as g:
            g.build(lang="fr")
            b = os.listdir(g.out)
        bad = []
        for lg in ("..", "a/b", ""):
            with _fx() as h:
                try:
                    h.build(lang=lg)
                    bad.append("no error")
                except InputError:
                    bad.append("InputError")
        return _eq((a, b, bad), (["zh"], ["fr"], ["InputError"] * 3))

    @case("E2b", "[O] a readings folder named `layered` (the repository layout `readings/<lang>/layered/`) takes its language from the folder above: `readings/zh/layered` writes `out/zh/`, not `out/layered/`. "
                 "Catches: the language read as `layered`")
    def _():
        with _fx(lang="zh", sub="layered") as f:
            refs = f.build()[0]
            return _eq((refs, os.listdir(f.out), os.listdir(os.path.join(f.out, "zh"))), ([], ["zh"], ["Toy.Alpha.classify.json"]))

    # ---- IO: a fault of the output side is exit 2, never exit 1
    def two():
        return {"Toy.Alpha.classify": BASE_MD, "Toy.Alpha.sum_le": BASE_MD}

    def leftovers(root):
        return [n for _r, _d, fs in os.walk(root) for n in fs if n.endswith(".tmp")]

    @case("IO1", "[B] `--out` that is a file is an unreadable output: exit 2, `cannot write output: ...` on stderr, nothing on stdout, the file untouched (never exit 1, which means refused). Catches: an uncaught OSError, exit 1")
    def _():
        with _fx() as f:
            _put(f.out, "keep me")
            rc, so, se = _cli(f)
            return _eq((rc, so, se.startswith("cannot write output: "), open(f.out).read()), (2, [], True, "keep me"))

    @case("IO2", "[B] `--out` that is a dangling symlink is exit 2 `cannot write output`, the link as it was. Catches: an uncaught FileExistsError / FileNotFoundError, a link followed and created through")
    def _():
        with _fx() as f:
            os.symlink(os.path.join(f.root, "nowhere", "deeper"), f.out)
            rc, so, se = _cli(f)
            return _eq((rc, so, se.startswith("cannot write output: "), os.readlink(f.out) == os.path.join(f.root, "nowhere", "deeper"), os.path.exists(os.path.join(f.root, "nowhere"))),
                       (2, [], True, True, False))

    @case("IO3", "[B] an `--out` folder without write permission is exit 2 `cannot write output`, and nothing is in it (the permission is restored by the cell; with a user who can write anyway, e.g. root, the cell passes without running). "
                 "Catches: an uncaught PermissionError")
    def _():
        with _fx() as f:
            os.makedirs(f.out)
            os.chmod(f.out, 0o555)
            try:
                if os.access(f.out, os.W_OK):
                    return True, "skipped: the folder is writable although its mode is 555"
                rc, so, se = _cli(f)
            finally:
                os.chmod(f.out, 0o755)
            return _eq((rc, so, se.startswith("cannot write output: "), os.listdir(f.out)), (2, [], True, []))

    @case("IO4", "[H9] a write failure in the middle of the temporary-file phase (the second temporary file fails) leaves OUT as it was: with OUT absent nothing is created at all (no folder, no temporary file), with an existing `out/en/old.json` "
                 "OUT is identical (files by bytes and mtime, folders by name), no `.tmp` is left, and the run is exit 2 `cannot write output`. Catches: writing and replacing one file at a time, a leftover temporary file, a folder left behind")
    def _():
        real = os.open
        n = [0]

        def fake(path, flags, *a, **k):
            if str(path).endswith(".tmp"):
                n[0] += 1
                if n[0] == 2:
                    raise OSError(28, "No space left on device")
            return real(path, flags, *a, **k)
        out = []
        for existing in (False, True):
            n[0] = 0
            with _fx(readings=two(), sidecars={}) as f:
                if existing:
                    _put(os.path.join(f.out, "en", "old.json"), '{"old":1}\n')
                before = _snap_out(f.out) if existing else None
                os.open = fake
                try:
                    rc, so, se = _cli(f)
                finally:
                    os.open = real
                out.append((rc, so, se.startswith("cannot write output: "), (_snap_out(f.out) == before) if existing else os.path.exists(f.out), leftovers(f.root), n[0]))
        return _eq(out, [(2, [], True, False, [], 2), (2, [], True, True, [], 2)])

    @case("IO5", "[H9] a failure during the replace phase (the second `os.replace` fails) is exit 2 `cannot write output` and the message NAMES the file already replaced (`Toy.Alpha.classify.json`); the first file is in OUT, "
                 "the second is not, and no temporary file is left. Catches: an unreported partial result, a temporary file left behind")
    def _():
        real, n = os.replace, [0]

        def fake(a, b):
            n[0] += 1
            if n[0] == 2:
                raise OSError(13, "Permission denied")
            return real(a, b)
        with _fx(readings=two(), sidecars={}) as f:
            os.replace = fake
            try:
                try:
                    f.build()
                    msg = "no error"
                except InputError as e:
                    msg = str(e)
            finally:
                os.replace = real
            names = sorted(os.listdir(os.path.join(f.out, "en")))
            return _eq(("already replaced: Toy.Alpha.classify.json" in msg, "Toy.Alpha.sum_le.json" in msg.split("already replaced")[0], names, leftovers(f.root)),
                       (True, True, ["Toy.Alpha.classify.json"], []))

    # ---- a name listed twice in one file
    @case("DUP2", "[N] a name listed twice in the SAME file (two ranges) is `LREAD-LEAN-AMBIGUOUS` with its own message: `... is listed twice in Toy/Dup.lean (lines 1-1 and 3-4): `in FILE` cannot tell them apart`, "
                  "and never the advice to write `in FILE`; the same for the `in File` form. Catches: the circular advice, the form with a file accepted")
    def _():
        over = {"Toy/Dup3.ilean": _ilean("Toy.Dup", {"Toy.Dup.twice": [2, 0, 3, 5, 2, 8]})}
        out = []
        for marker in ("{lean Toy.Dup.twice}", "{lean Toy.Dup.twice in Toy/Dup.lean}"):
            with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Combine. " + marker)}, sidecars={}, index_over=over) as f:
                refs = f.build()[0]
                out.append((_codes(refs), "is listed twice in Toy/Dup.lean (lines 1-1 and 3-4): `in FILE` cannot tell them apart" in " ".join(refs), "write {lean" in " ".join(refs), os.path.exists(f.out)))
        return _eq(out, [(["LREAD-LEAN-AMBIGUOUS"], True, False, False)] * 2)

    # ---- the sidecar without `lean`
    MINI_MD = "## What this proof uses\n- Standing assumptions: those of the statement.\n\n## Proof\n1. Combine the parts.\n\n## About this proof\nPlain.\n\n## Not opened\n- Nothing.\n"
    MINI_ITEMS = [("1", "Combine the parts."), ("u1", "Standing assumptions: those of the statement."), ("about", "Plain."), ("n1", "Nothing.")]

    @case("NL1", "[H] a reading with NO Lean place at all and a sidecar without `lean` is `read`, not `draft` for `no lean hashes` (nothing to compare); the same reading with a Lean place keeps `no lean hashes` (H2). "
                 "Catches: `no lean hashes` whenever the list is absent")
    def _():
        with _fx(readings={"Toy.Alpha.classify": MINI_MD}, sidecars={"Toy.Alpha.classify": _sc(MINI_ITEMS, drop_lean=True)}) as f:
            refs, rep = f.build()
            a = (refs, rep[0], [x for x in rep if x.startswith("  reason: ")])
        with _fx(sidecars={"Toy.Alpha.classify": _sc(drop_lean=True)}) as g:
            refs, rep = g.build()
            b = (refs, rep[0], [x for x in rep if x.startswith("  reason: ")])
        return _eq((a, b), ((([], "READING Toy.Alpha.classify: read", [])), (([], "READING Toy.Alpha.classify: draft", ["  reason: no lean hashes"]))))

    @case("SC0", "[C] an old path-keyed sidecar (`steps` an object keyed by path) reaches the host as the check's own line, `LREAD-SIDECAR Toy.Alpha.classify#steps ... the old shape`, and nothing is written. Catches: the host reading the sidecar itself")
    def _():
        d = json.loads(GOOD_SC)
        d["steps"] = {"1": _h("x")}
        with _fx(sidecars={"Toy.Alpha.classify": json.dumps(d)}) as f:
            refs, rep = f.build()
            return _eq((refs, rep, os.path.exists(f.out)), (["LREAD-SIDECAR Toy.Alpha.classify#steps `steps` is an object keyed by path, the old shape: it is now a list of sha256 hex, one for each step or sub-step read"], [], False))

    # ---- K2 again: a Lean name that belongs to several map statements
    def shared_map():
        return {"statements": MAP_OBJ["statements"] + [{"id": "Toy.Beta.pos2", "lean": "Toy.Beta.pos", "file": "Toy/Beta.lean"}]}

    def line_with(extra):
        return _sub(BASE_MD, "- Lemma Alpha, bounded sums: the sum is at most `n²`. {lean Toy.Alpha.sum_le}", "- Lemma B, sign: the quantity is positive. {lean Toy.Beta.pos}" + extra)

    @case("K3", "[K] a Lean name that belongs to SEVERAL map statements (`Toy.Beta.pos` is the Lean name of `Toy.Beta.pos` and of `Toy.Beta.pos2`): a `{cite X}` on the line with X one of them chooses the step (`Toy.Beta.pos2`, then `Toy.Beta.pos`); "
                "a cite that is not one of them, no cite, and two cites among them are each `LREAD-USES-STEP` whose message lists the statements and says `write {cite <one of these>} on the line`. Catches: no way out for the author, "
                "any cite accepted, the first statement taken")
    def _():
        def go(extra):
            with _fx(readings={"Toy.Alpha.classify": line_with(extra)}, sidecars={}, map_obj=shared_map()) as f:
                refs = f.build()[0]
                return refs, (_jd(f, "Toy.Alpha.classify")["uses"][1] if not refs else None)
        a, ua = go(" {cite Toy.Beta.pos2}")
        b, ub = go(" {cite Toy.Beta.pos}")
        c, _uc = go(" {cite Toy.Alpha.sum_le}")
        d, _ud = go("")
        e, _ue = go(" {cite Toy.Beta.pos} {cite Toy.Beta.pos2}")
        hint = "write exactly one {cite <one of these>} on the line"
        refused = lambda r: (_codes(r), "Toy.Beta.pos, Toy.Beta.pos2" in r[0], hint in r[0])
        return _eq((a, ua["step"], b, ub["step"], refused(c), refused(d), refused(e)),
                   ([], "Toy.Beta.pos2", [], "Toy.Beta.pos", (["LREAD-USES-STEP"], True, True), (["LREAD-USES-STEP"], True, True), (["LREAD-USES-STEP"], True, True)))

    # ---- the CLI with a RELATIVE --out (a hang is a red: every run has 20 seconds)
    def run_cli(f, out_arg, cwd):
        """(exit code, stderr) of the CLI in a subprocess over the fixture with `--out out_arg`, run in `cwd`; `HANG` when it does not return in 20 seconds. The self-test is not asked for (the cell runs inside it)."""
        code = ("import importlib.util, sys; spec = importlib.util.spec_from_file_location('b', %r); m = importlib.util.module_from_spec(spec); sys.modules['b'] = m; "
                "spec.loader.exec_module(m); sys.exit(m.main(['b'] + sys.argv[1:], selftest_first=False))" % __file__)
        args = ["--readings", f.rd, "--ilean-dir", f.idx, "--src", f.src, "--pin", PIN, "--map-index", f.map, "--out", out_arg]
        try:
            r = subprocess.run([sys.executable, "-I", "-c", code] + args, cwd=cwd, capture_output=True, text=True, timeout=20)
        except subprocess.TimeoutExpired:
            return "HANG", ""
        return r.returncode, r.stderr

    @case("REL1", "[B] a RELATIVE `--out` whose first component does not exist builds under the working folder and does not hang: `out2`, `a/b` and `./out3` (working folder = the fixture root) are each exit 0 with the file under it; "
                  "`.` from an empty working folder (inputs elsewhere) writes `./en/...`. Catches: a loop that walks up a relative path with `dirname` until it finds an existing folder (`dirname('out2')` is empty, which never exists: a hang)")
    def _():
        with _fx() as f:
            os.mkdir(os.path.join(f.root, "work"))
            got = {}
            for arg, cwd, where in (("out2", f.root, "out2"), ("a/b", f.root, "a/b"), ("./out3", f.root, "out3"), (".", os.path.join(f.root, "work"), "work")):
                rc, err = run_cli(f, arg, cwd)
                got[arg] = (rc, os.path.exists(os.path.join(f.root, where, "en", "Toy.Alpha.classify.json")))
            return _eq(got, {"out2": (0, True), "a/b": (0, True), "./out3": (0, True), ".": (0, True)})

    def run_mod(body, argv, cwd):
        """(exit code, stdout) of `body` run in a subprocess in `cwd` with the tool loaded as `m` and `argv` as `sys.argv[1:]`; `HANG` when it does not return in 20 seconds."""
        code = ("import importlib.util, sys; spec = importlib.util.spec_from_file_location('b', %r); m = importlib.util.module_from_spec(spec); sys.modules['b'] = m; "
                "spec.loader.exec_module(m)\n" % __file__) + body
        try:
            r = subprocess.run([sys.executable, "-I", "-c", code] + list(argv), cwd=cwd, capture_output=True, text=True, timeout=20)
        except subprocess.TimeoutExpired:
            return "HANG", ""
        return r.returncode, r.stdout

    @case("REL3", "[B] the innermost layer on its own: `_write_all` called DIRECTLY with a RELATIVE target whose first component does not exist (`o1/o2`, working folder = the fixture root) and two files writes them under the working folder "
                  "and returns, within 20 seconds. It pins the hang of the original loop (all three protections removed: the absolute path, the guard of the loop and `main`'s resolution) and the reachable behaviour of `_write_all` with a relative target; "
                  "the protections are redundant and each alone is not pinned here")
    def _():
        with _fx() as f:
            rc, _out = run_mod("m._write_all('o1/o2', [('a.json', b'1'), ('b.json', b'22')])", [], f.root)
            got = [open(os.path.join(f.root, "o1", "o2", n), "rb").read() if os.path.exists(os.path.join(f.root, "o1", "o2", n)) else None for n in ("a.json", "b.json")]
            return _eq((rc, got, leftovers(f.root)), (0, [b"1", b"22"], []))

    @case("REL4", "[B] the middle layer on its own: `build_readings` called DIRECTLY with a RELATIVE `out_dir` (working folder = the fixture root) writes `<out_dir>/<lang>/...` under the working folder and returns within 20 seconds, "
                  "and hands `_write_all` an ABSOLUTE target (a spy in this process records it; the real call is in a subprocess). Catches: an `out_dir` used as given (a relative target handed on), a hang")
    def _():
        with _fx() as f:
            body = "r = m.build_readings(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5], 'relout')\nsys.exit(0 if r[0] == [] else 3)"
            rc, _out = run_mod(body, [f.rd, f.idx, f.src, PIN, f.map], f.root)
            wrote = os.path.exists(os.path.join(f.root, "relout", "en", "Toy.Alpha.classify.json"))
            g, real, seen, here = globals(), globals()["_write_all"], [], os.getcwd()
            g["_write_all"] = lambda target, files: seen.append(target)
            os.chdir(f.root)
            try:
                f.build_rel = build_readings(f.rd, f.idx, f.src, PIN, f.map, "relout")
            finally:
                os.chdir(here)
                g["_write_all"] = real
            return _eq((rc, wrote, [os.path.isabs(t) for t in seen], seen == [os.path.join(f.root, "relout", "en")] or [os.path.realpath(t) for t in seen] == [os.path.realpath(os.path.join(f.root, "relout", "en"))]),
                       (0, True, [True], True))

    @case("REL2", "[B] `--out .` from the folder that HOLDS the inputs is exit 2 `cannot write output: --out is around the input folder --readings`, nothing written; a relative `--out` is resolved once, before any check. "
                  "Catches: the working folder `.` passing as a sibling of the inputs (today's exit 0)")
    def _():
        with _fx() as f:
            rc, err = run_cli(f, ".", f.root)
            return _eq((rc, err.startswith("cannot write output: --out is around the input folder --readings"), os.path.exists(os.path.join(f.root, "en"))), (2, True, False))

    @case("CONT1", "[B] `--out` may not lie AROUND an input folder (readings, index, source): `--out` equal to the folder holding the inputs, and a parent of it, are each exit 2 "
                   "`cannot write output: --out is around the input folder --readings` with nothing written, while a SIBLING whose name merely starts with the same text (`idx2` beside `idx`) is fine (exit 0). "
                   "Catches: a string-prefix test, only `<out>/<lang>` tested, an input folder allowed inside `--out`")
    def _():
        with tempfile.TemporaryDirectory() as w:
            with _fx(base=w) as f:
                out = []
                for label, o in (("equal", f.root), ("parent", w), ("sibling", f.idx + "2")):
                    f.out = o
                    rc, so, se = _cli(f)
                    out.append((label, rc, se.startswith("cannot write output: --out is around the input folder --readings"), os.path.exists(os.path.join(o, "en")) if label != "sibling" else None))
                return _eq(out, [("equal", 2, True, False), ("parent", 2, True, False), ("sibling", 0, False, None)])

    @case("IN1", "[B] `_inside(child, parent)` with the parent `/`: True for every absolute path (and for `/` itself), and still False for a sibling that starts with the same text (`/tmpx` against `/tmp`) and for a parent against its child. "
                 "Catches: `parent + os.sep` taken as `//` for the root, a string prefix test")
    def _():
        return _eq([_inside("/tmp/a/b", "/"), _inside("/", "/"), _inside("/tmpx", "/tmp"), _inside("/tmp", "/tmp/x"), _inside("/tmp/x", "/tmp"), _inside("/tmp", "/tmp")],
                   [True, True, False, False, True, True])

    @case("ROOT1", "[B] `--out /` is refused as AROUND the inputs, before anything is written: `build_readings` raises OutputError `--out is around the input folder --readings` and `_write_all` is not reached "
                   "(a spy replaces it, so the cell writes nowhere even when the test is wrong). Catches: the root passing as a folder around nothing")
    def _():
        g, real, calls = globals(), globals()["_write_all"], []
        g["_write_all"] = lambda target, files: calls.append(target)
        try:
            with _fx() as f:
                try:
                    f.out = "/"
                    f.build()
                    msg = "no error"
                except OutputError as e:
                    msg = str(e)
        finally:
            g["_write_all"] = real
        return _eq((msg, calls), ("--out is around the input folder --readings", []))

    @case("MAP1", "[B] the hazard of the map index is the FILE inside `<out>/<lang>`: a map index file at `<out>/en/map.json` is exit 2 `cannot write output: --out is around the input file --map-index`, nothing written. "
                  "Catches: the map index file not tested")
    def _():
        with tempfile.TemporaryDirectory() as w:
            with _fx(base=w) as f:
                f.out = os.path.join(w, "o")
                f.map = os.path.join(f.out, "en", "map.json")
                _put(f.map, json.dumps(MAP_OBJ))
                rc, so, se = _cli(f)
                return _eq((rc, se.strip(), os.path.exists(os.path.join(f.out, "en", "Toy.Alpha.classify.json"))), (2, "cannot write output: --out is around the input file --map-index", False))

    @case("MAP2", "[B] the map index's FOLDER is not an input folder: `--out` equal to it (the file at `<folder>/map.json`, output to `<folder>/en/`), a parent of it (the file at `<out>/sub/map.json`) and inside it (`<folder>/o`) "
                  "are each accepted (exit 0, the file written); the output cannot touch the file. Catches: the folder of the map index refused as `around` (the first version)")
    def _():
        out = []
        with tempfile.TemporaryDirectory() as w:
            with _fx(base=w) as f:
                for label, mapfile, o in (("equal", "m1/map.json", "m1"), ("parent", "m2/sub/map.json", "m2"), ("inside", "m3/map.json", "m3/o")):
                    f.map = os.path.join(w, mapfile)
                    _put(f.map, json.dumps(MAP_OBJ))
                    f.out = os.path.join(w, o)
                    rc, so, se = _cli(f)
                    out.append((label, rc, se, os.path.exists(os.path.join(f.out, "en", "Toy.Alpha.classify.json"))))
        return _eq(out, [("equal", 0, "", True), ("parent", 0, "", True), ("inside", 0, "", True)])

    # ---- the temporary files are created, never followed
    def tmp_env(w):
        """(target, outside file holding ORIGINAL) in the temp folder `w`: `target` is `w/out/en`."""
        target = os.path.join(w, "out", "en")
        os.makedirs(target)
        outside = os.path.join(w, "outside.txt")
        _put(outside, "ORIGINAL")
        return target, outside

    def attempt(target, files):
        try:
            _write_all(target, files)
            return "ok"
        except OutputError as e:
            return "OutputError"

    @case("TMP1", "[B] a symlink planted at `<out>/en/X.json.tmp` that points to a file outside `--out` is NOT written through: the outside file is byte-identical afterwards, `X.json` is a REGULAR file holding the new bytes, no `.tmp` is left. "
                  "Catches: `open(tmp, 'wb')` following the link (the outside file ends up holding the JSON and the link itself is moved to `X.json`), the stale tmp not removed first")
    def _():
        with tempfile.TemporaryDirectory() as w:
            target, outside = tmp_env(w)
            os.symlink(outside, os.path.join(target, "X.json.tmp"))
            r = attempt(target, [("X.json", b"NEW\n")])
            x = os.path.join(target, "X.json")
            return _eq((r, open(outside, "rb").read(), os.path.islink(x), open(x, "rb").read(), sorted(os.listdir(target))), ("ok", b"ORIGINAL", False, b"NEW\n", ["X.json"]))

    @case("TMP2", "[B] a symlink planted at the FINAL name `X.json` (to an outside file) is replaced, not followed: the outside file is unchanged and `X.json` is a regular file with the new bytes afterwards (`os.replace` replaces the link itself). "
                  "Catches: a write through the final name, a rename that fails on a link")
    def _():
        with tempfile.TemporaryDirectory() as w:
            target, outside = tmp_env(w)
            x = os.path.join(target, "X.json")
            os.symlink(outside, x)
            r = attempt(target, [("X.json", b"NEW\n")])
            return _eq((r, open(outside, "rb").read(), os.path.islink(x), open(x, "rb").read()), ("ok", b"ORIGINAL", False, b"NEW\n"))

    @case("TMP3", "[B] a DIRECTORY planted at a temporary name is a clean refusal: `_write_all` raises OutputError, the directory and what is in it are intact, and no earlier file of the run is left (`A.json` absent, its temporary file removed); "
                  "through the CLI it is exit 2 `cannot write output` and the first reading's JSON is not in OUT. Catches: an uncaught IsADirectoryError, a directory removed, a partial result")
    def _():
        with tempfile.TemporaryDirectory() as w:
            target, outside = tmp_env(w)
            d = os.path.join(target, "X.json.tmp")
            os.makedirs(d)
            _put(os.path.join(d, "keep"), "KEEP")
            r = attempt(target, [("A.json", b"1"), ("X.json", b"2")])
            a = (r, open(os.path.join(d, "keep")).read(), sorted(os.listdir(target)))
        with _fx(readings=two(), sidecars={}) as f:
            os.makedirs(os.path.join(f.out, "en", "Toy.Alpha.sum_le.json.tmp"))
            rc, so, se = _cli(f)
            b = (rc, so, se.startswith("cannot write output: "), sorted(os.listdir(os.path.join(f.out, "en"))))
        return _eq((a, b), ((("OutputError", "KEEP", ["X.json.tmp"])), (2, [], True, ["Toy.Alpha.sum_le.json.tmp"])))

    @case("TMP4", "[B] `<out>/<lang>` that is itself a symlink to a folder outside `--out` is refused (it is written through today): exit 2 `cannot write output: ... is a symlink`, the outside folder stays empty. "
                  "Catches: a build that writes through the link")
    def _():
        with tempfile.TemporaryDirectory() as w:
            with _fx(base=w) as f:
                outside = os.path.join(w, "outside_dir")
                os.makedirs(outside)
                os.makedirs(f.out)
                os.symlink(outside, os.path.join(f.out, "en"))
                rc, so, se = _cli(f)
                return _eq((rc, so, se.startswith("cannot write output: ") and "is a symlink" in se, os.listdir(outside)), (2, [], True, []))

    @case("TMP5", "[B] a leftover REAL file at a temporary name (a crashed run) is replaced, not refused: `X.json` holds the new bytes and no `.tmp` is left. Catches: the stale temporary file not removed (O_EXCL then fails on it)")
    def _():
        with tempfile.TemporaryDirectory() as w:
            target, _outside = tmp_env(w)
            _put(os.path.join(target, "X.json.tmp"), "STALE")
            r = attempt(target, [("X.json", b"NEW\n")])
            return _eq((r, open(os.path.join(target, "X.json"), "rb").read(), sorted(os.listdir(target))), ("ok", b"NEW\n", ["X.json"]))

    @case("TMP8", "[B] a HARD LINK planted at a temporary name is unlinked, not written through: the victim file (the other name of the same data) still holds `ORIGINAL`, `X.json` is a regular file (not a link) with the new bytes, no `.tmp` is left. "
                  "The unlink removes a name, never the content of the other name; this cell is green on the code of the time and is a pin, not a repair. Catches: a write through the temporary name (the victim would hold the JSON), an in-place overwrite of an existing temporary file")
    def _():
        with tempfile.TemporaryDirectory() as w:
            target, _outside = tmp_env(w)
            victim = os.path.join(w, "victim.txt")
            _put(victim, "ORIGINAL")
            os.link(victim, os.path.join(target, "X.json.tmp"))
            r = attempt(target, [("X.json", b'{"a":1}\n')])
            x = os.path.join(target, "X.json")
            return _eq((r, open(victim).read(), os.path.isfile(x), os.path.islink(x), open(x, "rb").read(), sorted(os.listdir(target))), ("ok", "ORIGINAL", True, False, b'{"a":1}\n', ["X.json"]))

    def no_unlink(fn):
        real = os.unlink
        os.unlink = lambda p, *a, **k: None
        try:
            return fn()
        finally:
            os.unlink = real

    @case("TMP6", "[B] the file is CREATED exclusively: with the removal of a stale temporary file disabled (`os.unlink` does nothing in this cell), a real file at the temporary name is refused (OutputError) and keeps its bytes. "
                  "Catches: O_EXCL removed (the open would overwrite it)")
    def _():
        with tempfile.TemporaryDirectory() as w:
            target, _outside = tmp_env(w)
            t = os.path.join(target, "X.json.tmp")
            _put(t, "OTHER-DATA-LONGER-THAN-NEW")
            r = no_unlink(lambda: attempt(target, [("X.json", b"NEW\n")]))
            return _eq((r, open(t, "rb").read()), ("OutputError", b"OTHER-DATA-LONGER-THAN-NEW"))

    @case("TMP7", "[B] with the removal of a stale temporary file disabled, a symlink at the temporary name is still refused and the outside file it points to is unchanged. The protections O_EXCL and O_NOFOLLOW overlap "
                  "(each refuses a link by itself): this cell pins the refusal, not each flag alone. Catches: a write through the link when the removal does not happen")
    def _():
        with tempfile.TemporaryDirectory() as w:
            target, outside = tmp_env(w)
            os.symlink(outside, os.path.join(target, "X.json.tmp"))
            r = no_unlink(lambda: attempt(target, [("X.json", b"NEW\n")]))
            return _eq((r, open(outside, "rb").read()), ("OutputError", b"ORIGINAL"))

    @case("IO6", "[H9] a failure of the FIRST replace leaves OUT as it was: the message says `nothing replaced yet`, no temporary file is left, and the folders this run made (`out`, `out/en`) are removed; with `out` already there only `out/en` goes. "
                 "Catches: folders left behind when nothing was replaced")
    def _():
        real, n = os.replace, [0]

        def fake(a, b):
            n[0] += 1
            if n[0] == 1:
                raise OSError(13, "Permission denied")
            return real(a, b)
        out = []
        for existing in (False, True):
            n[0] = 0
            with _fx(readings=two(), sidecars={}) as f:
                if existing:
                    os.makedirs(f.out)
                os.replace = fake
                try:
                    try:
                        f.build()
                        msg = "no error"
                    except InputError as e:
                        msg = str(e)
                finally:
                    os.replace = real
                out.append(("nothing replaced yet" in msg, os.path.exists(f.out), sorted(os.listdir(f.out)) if os.path.exists(f.out) else None, leftovers(f.root)))
        return _eq(out, [(True, False, None, []), (True, True, [], [])])

    # ---- the messages of an unreadable source, index file and map index
    @case("O4b", "[B] the texts are pinned, so that removing one check cannot hide behind another: a symlinked source file is `source file Toy/Alpha.lean is a symlink: not read` (a mutant without the lstat check is still refused "
                 "by O_NOFOLLOW, with another text); a FIFO is `... is not a regular file`; a source folder that is a link out of --src is `... is outside src: not read`; a symlinked index file is `index file Toy/Beta.ilean is a symlink: not read`; "
                 "a symlinked map index is `map index is a symlink: not read`. Catches: any one check removed")
    def _():
        out = {}

        def attempt(name, f):
            try:
                f.build()
                out[name] = "no error"
            except InputError as e:
                out[name] = str(e)
        with _fx() as f:
            os.rename(os.path.join(f.src, "Toy", "Alpha.lean"), os.path.join(f.root, "real.lean"))
            os.symlink(os.path.join(f.root, "real.lean"), os.path.join(f.src, "Toy", "Alpha.lean"))
            attempt("src link", f)
        with _fx() as f:
            os.remove(os.path.join(f.src, "Toy", "Alpha.lean"))
            os.mkfifo(os.path.join(f.src, "Toy", "Alpha.lean"))
            attempt("src fifo", f)
        with _fx() as f:
            os.rename(os.path.join(f.src, "Toy"), os.path.join(f.root, "elsewhere"))
            os.symlink(os.path.join(f.root, "elsewhere"), os.path.join(f.src, "Toy"))
            attempt("src dir link", f)
        with _fx() as f:
            os.rename(os.path.join(f.idx, "Toy", "Beta.ilean"), os.path.join(f.root, "real.ilean"))
            os.symlink(os.path.join(f.root, "real.ilean"), os.path.join(f.idx, "Toy", "Beta.ilean"))
            attempt("idx link", f)
        with _fx() as f:
            os.rename(f.map, os.path.join(f.root, "real.json"))
            os.symlink(os.path.join(f.root, "real.json"), f.map)
            attempt("map link", f)
        return _eq(out, {"src link": "source file Toy/Alpha.lean is a symlink: not read", "src fifo": "source file Toy/Alpha.lean is not a regular file",
                         "src dir link": "source file Toy/Alpha.lean is outside src: not read", "idx link": "index file Toy/Beta.ilean is a symlink: not read",
                         "map link": "map index is a symlink: not read"})

    @case("NS1", "[N,H] a declaration written with a SHORT name inside a namespace: the index lists `Toy.NS.mul` (the full name) and the source reads `lemma mul` inside `namespace Toy.NS`. `{lean Toy.NS.mul}` resolves: the window starts at the declaration "
                 "(its doc comment, line 3, to line 5), the name-position check accepts the short name at the name position, and the hash is of the statement part cut at the `:=` (a sidecar with that hash is `read`); "
                 "the same name written short, `{lean mul}`, is refused as a name the index does not know (one spelling, the full name) with the hint `; did you mean Toy.NS.mul` because that name ends with `.mul`, "
                 "and `{lean mu}` has no hint. Catches: a name-position check that wants the full name in the source, a window that starts at the namespace line, a short name resolved by suffix")
    def _():
        ns = "namespace Toy.NS\n\n/-- A product bound. -/\nlemma mul (a b : Nat) : a * b = b * a := by\n  simp\n\nend Toy.NS\n"
        over = {"Toy/NS.ilean": _ilean("Toy.NS", {"Toy.NS.mul": _rng(ns, "/-- A product", "simp", "mul")})}
        items = [(k, ("Combine the parts. {lean Toy.NS.mul}" if k == "3" else t)) for k, t in BASE_ITEMS]
        md = _s3(BASE_MD, "Combine the parts. {lean Toy.NS.mul}")
        stmt = "/-- A product bound. -/\nlemma mul (a b : Nat) : a * b = b * a "
        with _fx(readings={"Toy.Alpha.classify": md}, sidecars={"Toy.Alpha.classify": _sc(items, LEAN_HASHES + [_h(stmt)])}, index_over=over, files_over={"Toy/NS.lean": ns}) as f:
            refs, rep = f.build()
            p = _step(_jd(f), "3")["places"][0] if not refs else {}
            full = (refs, rep[0], (p.get("first_line"), p.get("last_line"), p.get("text", "").split("\n")[0], p.get("comment")))
        bad = []
        for short in ("mul", "mu"):
            with _fx(readings={"Toy.Alpha.classify": _s3(BASE_MD, "Combine. {lean %s}" % short)}, sidecars={}, index_over=over, files_over={"Toy/NS.lean": ns}) as g:
                bad.append((g.build()[0], os.path.exists(g.out)))
        line = "LREAD-LEAN-NAME Toy.Alpha.classify#3 {lean %s} is not a declaration of the index"
        return _eq((full, bad), ((([], "READING Toy.Alpha.classify: read", (3, 5, "/-- A product bound. -/", "/-- A product bound. -/"))),
                                 [([line % "mul" + "; did you mean Toy.NS.mul"], False), ([line % "mu"], False)]))

    @case("E3", "[INPUTS] the map index is the contract of its input: a repeated statement id, a statement without `id`, `lean` or `file`, and a document that is not `{\"statements\": [...]}` are an unreadable input "
                "(InputError). Catches: a map index read without checking its shape")
    def _():
        out = []
        for obj in ({"statements": MAP_OBJ["statements"] + [MAP_OBJ["statements"][0]]}, {"statements": [{"id": "x", "lean": "A.b"}]}, [1, 2], {"nope": []}):
            with _fx(map_obj=obj) as f:
                try:
                    f.build()
                    out.append("no error")
                except InputError:
                    out.append("InputError")
        return _eq(out, ["InputError"] * 4)

    return cases


def selftest(verbose=True):
    ok, n = True, 0
    for cid, desc, fn in _selftest_cases():
        n += 1
        try:
            good, detail = fn()
        except Exception as e:  # a crash is a failed case, not a skipped one
            good, detail = False, f"{type(e).__name__}: {e}"
        ok = ok and bool(good)
        if verbose:
            print(f"CASE {cid} {'PASS' if good else 'FAIL'} {desc}")
            if not good:
                print(f"  detail: {detail}")
    if verbose:
        print("SELFTEST " + ("PASS" if ok else "FAIL") + f" ({n} cases)")
    return 0 if ok else 4


def selftest_quiet():
    with contextlib.redirect_stdout(io.StringIO()):
        return selftest(verbose=False)


if __name__ == "__main__":
    sys.exit(main(sys.argv))
