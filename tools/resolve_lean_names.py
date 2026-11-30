#!/usr/bin/env python3
"""Resolve every `{lean Name}` marker of layered readings against a compiled Lean index (read-only).

usage: resolve_lean_names.py --index DIR [--index DIR ...] READING.md [READING.md ...]
       resolve_lean_names.py --selftest

Each DIR is a build's lib/lean folder; every `*.ilean` under it is read as JSON {"decls": {name: [...]}}. Give the
project's folder, Mathlib's for Mathlib names (in a Lake checkout: .lake/packages/mathlib/.lake/build/lib/lean),
and the toolchain's lib/lean for core Lean names.
Nothing is written, and no process runs inside any DIR. For each reading the tool prints one summary line, then one
line per cited name that the index does not declare, with up to 3 index names ending in `.<last part>` as hints (a hint
is never taken). A private declaration is keyed `_private.<Module>.0.<Name>` in the index; a marker that spells it
`<Name>` resolves when exactly one private key has that source name, and the summary counts it.
`{lean lines a-b}` markers are skipped; `{lean Name in File}` is checked by its name only.

Exit 0: every name resolves. 1: some name is unresolved. 2: usage error, no declarations under the DIRs, or a reading that cannot be read (one line, no report).
4: the self-test failed.

An index file that cannot be read is counted on the last line, and its names then count as unresolved.
Run it after check_layered_readings.py: markers that check refuses are skipped here, not reported.
Limits: a name declared in two files counts as resolved here (the host build calls that ambiguous); a structure field
is not among an index file's `decls`, so a field cited by its full name reports as unresolved. The repo check
(check_layered_readings.py) cannot know whether a name exists; this tool is the step that does, given an index.
"""
import sys
if sys.version_info[:2] < (3, 12):
    raise SystemExit("resolve_lean_names.py: needs Python 3.12 or newer (tested with 3.12); this is %d.%d.%d at %s" % (sys.version_info[0], sys.version_info[1], sys.version_info[2], sys.executable))
import json
import os
import re
import tempfile

MARK = re.compile(r"\{lean ([^}]+)\}")
PRIV = re.compile(r"^_private\.[^ ]*?\.0\.(.+)$")


def load(ilean_dir, names):
    """Add the declarations under `ilean_dir` to `names`; return the number of index files that could not be read."""
    unreadable = 0
    for dp, _, fns in os.walk(ilean_dir):
        for fn in fns:
            if fn.endswith(".ilean"):
                try:
                    with open(os.path.join(dp, fn), encoding="utf-8") as f:
                        data = json.load(f)
                except (OSError, ValueError):
                    unreadable += 1
                    continue
                decls = data.get("decls") if isinstance(data, dict) else None
                if not isinstance(decls, dict):
                    unreadable += 1
                    continue
                names.update(decls.keys())
    return unreadable


def source_names(names):
    """Map the source spelling <Name> of each private key `_private.<Module>.0.<Name>` to its keys."""
    out = {}
    for n in names:
        m = PRIV.match(n)
        if m:
            out.setdefault(m.group(1), []).append(n)
    return out


BODY = re.compile(r"lean (\S+)(?: in \S+)?")


def cited_names(text):
    """The names of `{lean Name}` and `{lean Name in File}` markers, by the repo check's grammar; `{lean lines a-b}` and
    anything that grammar refuses are skipped (the repo check reports those)."""
    out = []
    for m in MARK.finditer(text):
        body = "lean " + m.group(1)
        if re.fullmatch(r"lean lines \d+-\d+", body):
            continue
        b = BODY.fullmatch(body)
        if b and b.group(1) != "lines":
            out.append(b.group(1))
    return out


def check(names, priv, path, out):
    """Write the report for one reading to `out`; return the number of unresolved names."""
    with open(path, encoding="utf-8") as f:
        cited = cited_names(f.read())
    absent = {c for c in cited if c not in names}
    missing = sorted(c for c in absent if len(priv.get(c, [])) != 1)
    n_priv = len(absent) - len(missing)
    out.write(f"{os.path.basename(path)}: {len(cited)} name markers, {len(set(cited))} distinct, {len(missing)} "
              f"unresolved ({n_priv} private, resolved by source name)\n")
    for c in missing:
        last = c.rsplit(".", 1)[-1]
        found = sorted(n for n in names if n.endswith("." + last) or n == last)
        hints = sorted({(PRIV.match(n).group(1) if PRIV.match(n) else n) for n in found})[:3]
        out.write(f"  UNRESOLVED {c}" + (f"; did you mean {', '.join(hints)}" if hints else "") + "\n")
    return len(missing)


def run(argv, out, err):
    dirs, readings, i = [], [], 0
    while i < len(argv):
        if argv[i] == "--index" and i + 1 < len(argv):
            dirs.append(argv[i + 1])
            i += 2
        elif argv[i].startswith("--"):
            readings = []
            break
        else:
            readings.append(argv[i])
            i += 1
    if not dirs or not readings:
        err.write(__doc__.split("\n\n")[1] + "\n")
        return 2
    names = set()
    unreadable = sum(load(d, names) for d in dirs)
    if not names:
        err.write(f"no declarations under {', '.join(dirs)}\n")
        return 2
    for path in readings:
        try:
            with open(path, encoding="utf-8") as f:
                f.read()
        except (OSError, UnicodeDecodeError):
            err.write(f"cannot read reading: {path}\n")
            return 2
    priv = source_names(names)
    bad = sum(check(names, priv, path, out) for path in readings)
    out.write(f"index: {len(names)} declarations" +
              (f"; {unreadable} index files could not be read, so their names count as unresolved" if unreadable else "")
              + "\n")
    return 1 if bad else 0


def selftest():
    import io

    def run(argv, out, err):
        """`run` for one case: an exception is that case's failure, never a traceback."""
        try:
            return globals()["run"](argv, out, err)
        except Exception as e:  # noqa: BLE001 - the self-test reports every failure as a FAIL line
            err.write(f"exception: {e!r}\n")
            return None
    decls = {"New.A.foo": [], "New.B.bar": [], "_private.New.C.0.New.C.hidden": [],
             "_private.New.D.0.New.D.twice": [], "_private.New.E.0.New.D.twice": [],
             "_private.New.F.0.New.F.x.0.y": [], "baz": []}
    cases = [
        ("resolved", "x {lean New.A.foo} y {lean lines 3-4} {lean New.A.foo}", 0, "2 name markers, 1 distinct, 0 unresolved"),
        ("private_nested", "{lean New.F.x.0.y}", 0, "(1 private"),
        ("bare_hint", "{lean Foo.baz}", 1, "did you mean baz"),
        ("in_file", "{lean New.B.bar in New/B.lean}", 0, "0 unresolved"),
        ("private", "{lean New.C.hidden}", 0, "(1 private"),
        ("private_twice", "{lean New.D.twice}", 1, "UNRESOLVED New.D.twice"),
        ("hint", "{lean New.Z.foo}", 1, "did you mean New.A.foo"),
    ]
    failed = 0
    with tempfile.TemporaryDirectory() as d:
        os.makedirs(os.path.join(d, "lib"))
        with open(os.path.join(d, "lib", "M.ilean"), "w", encoding="utf-8") as f:
            json.dump({"decls": decls}, f)
        for cid, text, want_code, want_text in cases:
            p = os.path.join(d, cid + ".md")
            with open(p, "w", encoding="utf-8") as f:
                f.write(text)
            out, err = io.StringIO(), io.StringIO()
            code = run(["--index", os.path.join(d, "lib"), p], out, err)
            ok = code == want_code and want_text in out.getvalue()
            failed += not ok
            print(f"CASE {cid} {'PASS' if ok else 'FAIL'}")
        with open(os.path.join(d, "lib", "Bad.ilean"), "w", encoding="utf-8") as f:
            f.write("not json")
        out, err = io.StringIO(), io.StringIO()
        code = run(["--index", os.path.join(d, "lib"), os.path.join(d, "resolved.md")], out, err)
        ok = code == 0 and "1 index files could not be read" in out.getvalue()
        failed += not ok
        print(f"CASE unreadable_counted {'PASS' if ok else 'FAIL'}")
        with open(os.path.join(d, "lib", "List.ilean"), "w", encoding="utf-8") as f:
            f.write("[1, 2]")
        out, err = io.StringIO(), io.StringIO()
        code = run(["--index", os.path.join(d, "lib"), os.path.join(d, "resolved.md")], out, err)
        ok = code == 0 and "2 index files could not be read" in out.getvalue()
        failed += not ok
        print(f"CASE non_object_index {'PASS' if ok else 'FAIL'}")
        bad = os.path.join(d, "bad.md")
        with open(bad, "wb") as f:
            f.write(b"\xff\xfe")
        out, err = io.StringIO(), io.StringIO()
        ok = run(["--index", os.path.join(d, "lib"), bad], out, err) == 2 and err.getvalue().startswith("cannot read reading:")
        failed += not ok
        print(f"CASE undecodable_reading {'PASS' if ok else 'FAIL'}")
        empty = os.path.join(d, "empty")
        os.makedirs(empty)
        out, err = io.StringIO(), io.StringIO()
        ok = run(["--index", empty, p], out, err) == 2 and run([p], out, err) == 2
        failed += not ok
        print(f"CASE empty_index {'PASS' if ok else 'FAIL'}")
        out, err = io.StringIO(), io.StringIO()
        code = run(["--index", os.path.join(d, "lib"), os.path.join(d, "missing.md")], out, err)
        ok = code == 2 and err.getvalue().startswith("cannot read reading:") and out.getvalue() == ""
        failed += not ok
        print(f"CASE missing_reading {'PASS' if ok else 'FAIL'}")
    return 4 if failed else 0


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        sys.exit(selftest())
    sys.exit(run(sys.argv[1:], sys.stdout, sys.stderr))
