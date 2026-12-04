#!/usr/bin/env python3
"""Check a reading's free code-span letters against notation and pinned Lean source.

Usage: reserved_scan.py READING.md --lean-repo GRH_LEAN [--notation FILE]
                         [--pin SHA] [--allow SYMBOL ...] [--notation-only]

Normal mode reads regular Lean source blobs directly from the requested
Git commit of a lsernau/grh-lean checkout.  It is deliberately a bounded text scan: it recognises declaration
names, simple declaration binders and structure fields, plus code spans and
non-ASCII mathematical letters in cited declaration docstrings.  It is not a
Lean parser. It collects simple grouped binders `(x : T)`, `{x : T}`, `⦃x : T⦄`, `∀ x`, `fun x`,
`∃ x`, `∃! x`, `∑ x ∈`, and `∏ x ∈`; it does not parse arbitrary Lean syntax.
An unresolved or ambiguous `New.*` citation is an error, never a pass. Non-`New` citations are reported
as partial coverage without changing the exit status.  Existential binders may be a simple whitespace-separated
sequence before `,`, `:` or `∈`; arbitrary Lean syntax remains outside this scanner's grammar. Structure-field
collection masks comments plus ordinary/raw strings and character literals while preserving physical line numbers.
It does not collect binders introduced by tactic `obtain`, `rcases`, or `rintro` angle-bracket patterns; `set`,
`let`, or `have`; big ∑/∏ binders without `∈` (for example `∏ τ,`); or relation existentials other than `∈`
(for example `∃ C₀ ≠ …`). Generated anonymous instance names are not resolved by the text index.
"""
import sys
if sys.version_info[:2] < (3, 12):
    raise SystemExit("reserved_scan.py: needs Python 3.12 or newer (tested with 3.12); this is %d.%d.%d at %s" % (sys.version_info[0], sys.version_info[1], sys.version_info[2], sys.executable))

import argparse
import json
import os
import re
import subprocess
from pathlib import Path
from lean_decls import parse_decls
from scan_graph import mask_comments
from check_layered_readings import _mask

DEFAULT_PIN = "72fead102f663d5c7a407964a13dc0cf9d977207"
HERE = Path(__file__).resolve().parent
NAME = r"(?:[A-Za-z_][\w'′]*|[\u0370-\u03ff][\w'′]*)"
MARK = re.compile(r"\{lean\s+([^}]*)\}")
CODE = re.compile(r"`([^`]*)`")
SHORT = re.compile(r"^[^\W\d_](?:[₀-₉]*['′]*)$", re.UNICODE)

class Refusal(Exception): pass

def die(message):
    raise Refusal(message)

def git(lean, *args):
    env = {k:v for k,v in os.environ.items() if k not in {"GIT_DIR","GIT_WORK_TREE","GIT_INDEX_FILE"}}
    try:
        return subprocess.run(["git", "-C", str(lean), *args], text=True,
                              capture_output=True, timeout=30, stdin=subprocess.DEVNULL, env=env)
    except (OSError, subprocess.SubprocessError) as e:
        die("cannot inspect Lean checkout: %s" % type(e).__name__)

def read(path, label):
    try:
        if path.is_symlink() or not path.is_file(): die("missing %s: %s" % (label, path))
        return path.read_text(encoding="utf-8")
    except OSError as e: die("cannot read %s: %s" % (label, e))
    except UnicodeError: die("cannot read %s: not UTF-8" % label)

def nested_strings(value):
    if isinstance(value, str): yield value
    elif isinstance(value, list):
        for x in value: yield from nested_strings(x)
    elif isinstance(value, dict):
        for x in value.values(): yield from nested_strings(x)

def notation(path):
    try: raw = json.loads(read(path, "notation"))
    except json.JSONDecodeError as e: die("cannot read notation: %s" % e)
    rows = raw.get("rows") or raw.get("concepts") if isinstance(raw, dict) else raw
    if not isinstance(rows, list): die("cannot read notation: expected rows")
    out = {}
    for pos, row in enumerate(rows):
        if not isinstance(row, dict): die("cannot read notation: row %d is not an object" % (pos+1))
        for key in ("symbol", "synonyms"):
            for value in nested_strings(row.get(key, [])):
                value = value.strip()
                if value and len(value) <= 12: out.setdefault(value, "notation row %s" % row.get("id", pos+1))
    return out

def blocked(ch):
    return bool(ch) and (ch.isalnum() or ch == "_" or "\u0300" <= ch <= "\u036f" or ch in "'′")

def occurrences(text, token):
    start = 0
    while True:
        i = text.find(token, start)
        if i < 0: return
        j = i + len(token)
        if not blocked(text[i-1] if i else "") and not blocked(text[j] if j < len(text) else ""):
            yield i
        start = i + 1

def citations(reading):
    all_, rests, in_rests = [], [], False
    for no, line in enumerate(reading.splitlines(), 1):
        if line.startswith("## "):
            in_rests = line.strip() == "## What this proof uses"
        # A marker shown as literal code is prose, not a citation.  Reuse the
        # reading checker mask so multi-backtick spans behave the same here.
        inside = _mask(line)
        for m in MARK.finditer(line):
            if any(inside[m.start():m.end()]): continue
            body = m.group(1).strip()
            if body.startswith("lines "): continue
            if not body: die("malformed citation at reading line %d" % no)
            parts = body.split(" in ")
            if len(parts) > 2 or not re.fullmatch(NAME + r"(?:\." + NAME + r")*", parts[0]):
                die("malformed citation at reading line %d: %s" % (no, body))
            hint = None
            if len(parts) == 2:
                hint = parts[1]
                if not re.fullmatch(r"New(?:/(?:[A-Za-z0-9_.'′-]+|" + NAME + r"))*\.lean", hint): die("malformed cited file at reading line %d: %s" % (no, hint))
            item = (parts[0], hint, no)
            all_.append(item)
            if in_rests: rests.append(item)
    if not rests: die("missing rests-on named citation in ## What this proof uses")
    return all_

def pinned_declaration_index(lean, pin):
    """Declaration index read only from regular Lean blobs in PIN, never the checkout tree."""
    env = {k:v for k,v in os.environ.items() if k not in {"GIT_DIR","GIT_WORK_TREE","GIT_INDEX_FILE"}}
    try:
        listing = subprocess.run(["git", "-C", str(lean), "ls-tree", "-r", "-z", pin, "--", "grh/src"],
                                 capture_output=True, timeout=30, stdin=subprocess.DEVNULL, env=env)
    except (OSError, subprocess.SubprocessError) as e: die("cannot read pinned Lean tree: %s" % type(e).__name__)
    if listing.returncode: die("cannot read pinned Lean tree")
    index, raws = {}, {}
    for entry in listing.stdout.split(b"\0"):
        if not entry: continue
        try:
            left, raw_path = entry.split(b"\t", 1)
            mode, typ, sha = left.split()
            path = raw_path.decode("utf-8")
        except (ValueError, UnicodeError): die("cannot read pinned Lean tree entry")
        if typ != b"blob" or mode not in {b"100644", b"100755"} or not path.startswith("grh/src/") or not path.endswith(".lean"): continue
        try:
            blob = subprocess.run(["git", "-C", str(lean), "cat-file", "blob", sha.decode("ascii")],
                                  capture_output=True, timeout=30, stdin=subprocess.DEVNULL, env=env)
            raw = blob.stdout.decode("utf-8")
        except (OSError, subprocess.SubprocessError, UnicodeError): die("cannot read pinned Lean blob %s" % path)
        if blob.returncode: die("cannot read pinned Lean blob %s" % path)
        rel = path[len("grh/src/"):]
        raws[rel] = raw
        for line, kind, name, end, namespaces in parse_decls(raw, mask_comments(raw)):
            index.setdefault(name, []).append((rel, line, kind, end))
    # A structure field is addressable as its exact parent.field name, even
    # when parse_decls (intentionally) does not treat fields as declarations.
    # Do not add unqualified aliases here: citations must resolve exactly.
    for rel, raw in raws.items():
        declarations = parse_decls(raw, mask_comments(raw))
        for token, line, parent in fields_in_structures(raw, declarations):
            index.setdefault(parent + "." + token, []).append((rel, line, "field", line))
    if not raws: die("missing Lean source files in pinned tree")
    return index, raws

def immediate_doc(lines, declaration_line):
    i=declaration_line-2
    while i >= 0 and (not lines[i].strip() or lines[i].lstrip().startswith("@[") or lines[i].strip()=="]"):
        i-=1
    if i < 0 or "-/" not in lines[i]: return []
    end=i
    while i >= 0:
        if "/--" in lines[i]: return [(n+1, lines[n]) for n in range(i,end+1)]
        if "-/" in lines[i] and i != end: return []
        i-=1
    return []

def doc_letters(doc):
    got=[]
    token_re=re.compile(r"(?<![\w'′])([^\W\d_](?:[₀-₉]*['′]*)?)(?![\w'′])", re.UNICODE)
    for line, text in doc:
        # Code/math spans are tokenized, not iterated character-by-character.
        for span in CODE.findall(text):
            for m in token_re.finditer(span):
                if SHORT.fullmatch(m.group(1)): got.append((m.group(1),line))
        # Outside code, only a standalone non-ASCII mathematical letter counts.
        for m in token_re.finditer(text):
            token=m.group(1)
            if ord(token[0]) > 127 and SHORT.fullmatch(token): got.append((token,line))
    return got

def decl_short(name):
    return name.rsplit(".",1)[-1]

def add(origin, token, rel, line, priority, label, all_names=False):
    if not (all_names or SHORT.fullmatch(token)): return
    old=origin.get(token)
    item=(priority, rel, line, label)
    if old is None or item < old: origin[token]=item

def data_origins(index, raws, origin):
    key="New.Data"
    matches=index.get(key, [])
    # Data is a structure declaration and fields are inside its own source block.
    if len(matches) != 1: die("missing declaration New.Data" if not matches else "ambiguous declaration New.Data")
    rel, line, kind, end=matches[0]
    for token,no,parent in fields_in_structures(raws[rel], [(line, kind, key, end, ())]):
        add(origin, token, rel, no, 0, "New.Data field", all_names=True)
    for name, rows in index.items():
        if name.startswith("New.Data."):
            for rrel,rline,rkind,rend in rows:
                if rkind in {"def","abbrev"}: add(origin, decl_short(name), rrel, rline, 0, "New.Data %s" % rkind)

def binder_tokens(line):
    # Bounded text grammar: group binders, ∀/fun, existential and finite sum/product binders.
    for group in re.findall(r"[({⦃]([^)}⦄]*)[:→]", line):
        left=group.split(":",1)[0]
        for name in re.findall(NAME, left): yield name
    for group in re.findall(r"(?:∀|fun)\s+([^,=>]+)", line):
        for name in re.findall(NAME, group.split(":",1)[0]): yield name
    for mark in ("∃!", "∃"):
        # Lean permits adjacent existential binders, e.g. `∃ x y, ...`,
        # as well as typed binders such as `∃ x : T, ...`.
        for m in re.finditer(re.escape(mark) + r"\s+(" + NAME + r"(?:\s+" + NAME + r")*)\s*(?=[:,∈])", line):
            yield from re.findall(NAME, m.group(1))
    for mark in ("∑", "∏"):
        for m in re.finditer(re.escape(mark) + r"\s*(" + NAME + r")(?=\s*∈)", line): yield m.group(1)

def _field_name(line):
    """Name of a direct structure field with optional balanced parameter groups, or None."""
    m=re.match(r"\s*(" + NAME + r")", line)
    if not m: return None
    name, pos=m.group(1),m.end()
    pairs={"(":")", "{":"}", "⦃":"⦄"}
    while True:
        while pos < len(line) and line[pos].isspace(): pos += 1
        if pos >= len(line) or line[pos] not in pairs: break
        stack=[pairs[line[pos]]]; pos += 1
        while pos < len(line) and stack:
            char=line[pos]
            if char in pairs: stack.append(pairs[char])
            elif char == stack[-1]: stack.pop()
            pos += 1
        if stack: return None
    while pos < len(line) and line[pos].isspace(): pos += 1
    return name if pos < len(line) and line[pos] == ":" else None

def mask_structure_fields(text):
    """Mask comments, Lean ordinary/raw strings, and character literals for field locations.

    This deliberately recognizes only the string forms needed to keep string contents
    from looking like direct fields; it is not a general Lean lexer.
    """
    out, i, mode, depth = list(text), 0, None, 0
    def blank(pos):
        if out[pos] != "\n": out[pos] = " "
    while i < len(text):
        if mode == "line-comment":
            if text[i] == "\n": mode = None
            else: blank(i)
            i += 1
        elif mode == "block-comment":
            if text.startswith("/-", i):
                blank(i); blank(i + 1); depth += 1; i += 2
            elif text.startswith("-/", i):
                blank(i); blank(i + 1); depth -= 1; i += 2
                if not depth: mode = None
            else:
                blank(i); i += 1
        elif mode == "string":
            blank(i)
            if text[i] == "\\" and i + 1 < len(text):
                i += 1; blank(i)
            elif text[i] == '"': mode = None
            i += 1
        elif mode == "character":
            blank(i)
            if text[i] == "\\" and i + 1 < len(text):
                i += 1; blank(i)
            elif text[i] in {"'", "\n"}: mode = None
            i += 1
        elif isinstance(mode, int):
            suffix = "#" * mode
            if text.startswith('"' + suffix, i):
                for pos in range(i, i + 1 + mode): blank(pos)
                i += 1 + mode; mode = None
            else:
                blank(i); i += 1
        elif text.startswith("--", i):
            blank(i); blank(i + 1); i += 2; mode = "line-comment"
        elif text.startswith("/-", i):
            blank(i); blank(i + 1); i += 2; depth = 1; mode = "block-comment"
        elif text[i] == "'" and not blocked(text[i - 1] if i else ""):
            blank(i); i += 1; mode = "character"
        elif text[i] == '"':
            blank(i); i += 1; mode = "string"
        elif text[i] == "r":
            end = i + 1
            while end < len(text) and text[end] == "#": end += 1
            if end < len(text) and text[end] == '"':
                for pos in range(i, end + 1): blank(pos)
                mode = end - i - 1; i = end + 1
            else: i += 1
        else: i += 1
    return "".join(out)

def fields_in_structures(raw, declarations):
    # This mask preserves line numbers, so diagnostics remain pinned-source
    # locations while comments and string contents stay inert.
    lines=None
    for line, kind, name, end, namespaces in declarations:
        if kind != "structure": continue
        if lines is None:
            lines=mask_structure_fields(raw).splitlines()
        for no in range(line+1, min(end, len(lines))+1):
            field=_field_name(lines[no-1])
            if field: yield field, no, name

def cited_origins(cited, index, raws, origin):
    files, outside=set(), []
    for name,hint,reading_line in cited:
        if not name.startswith("New."):
            outside.append((name, reading_line))
            continue
        if hint:
            if hint not in raws: die("missing cited file %s at reading line %d" % (hint,reading_line))
            rows=[row for row in index.get(name,[]) if row[0] == hint]
            if not rows: die("cited file %s at reading line %d does not contain %s" % (hint,reading_line,name))
        else:
            rows=index.get(name, [])
            if not rows: die("missing declaration %s cited at reading line %d" % (name,reading_line))
        if len(rows)!=1: die("ambiguous declaration %s cited at reading line %d" % (name,reading_line))
        rel,line,kind,end=rows[0]
        files.add(rel)
        for token,docline in doc_letters(immediate_doc(raws[rel].splitlines(),line)):
            add(origin,token,rel,docline,1,"cited declaration docstring")
    for rel in sorted(files):
        raw=raws[rel]
        declarations=parse_decls(raw,mask_comments(raw))
        for line,kind,name,end,namespaces in declarations:
            add(origin,decl_short(name),rel,line,2,"cited-file %s" % kind)
        for token,line,parent in fields_in_structures(raw,declarations):
            add(origin,token,rel,line,2,"cited-file structure field")
            add(origin,decl_short(parent) + "." + token,rel,line,2,"cited-file structure field projection",all_names=True)
        for no,line in enumerate(mask_comments(raw).splitlines(),1):
            for token in binder_tokens(line): add(origin,token,rel,no,2,"cited-file binder")
    return outside

def main(argv=None):
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("reading", type=Path)
    p.add_argument("--notation", type=Path, default=HERE.parent/"readings/en/notation.json")
    p.add_argument("--lean-repo", type=Path)
    p.add_argument("--pin", default=DEFAULT_PIN)
    p.add_argument("--allow", action="append", nargs="+", default=[])
    p.add_argument("--notation-only", action="store_true")
    ns=p.parse_args(argv)
    allowed={x for groups in ns.allow for group in groups for x in group.split(",") if x}
    symbols=notation(ns.notation)
    reading=read(ns.reading,"reading")
    spans=[]
    for no,line in enumerate(reading.splitlines(),1):
        for span in CODE.findall(line):
            if span: spans.append((no,span))
    if not spans: die("reading has no code spans, so a scan checks nothing")
    origin={}
    outside=[]
    if ns.notation_only:
        print("reserved_scan: notation-only mode is limited; Lean-side collection was bypassed",file=sys.stderr)
    else:
        if ns.lean_repo is None: die("--lean-repo is required unless --notation-only")
        if not re.fullmatch(r"[0-9a-f]{40}",ns.pin): die("--pin must be a full 40-character lower-case SHA")
        head=git(ns.lean_repo,"rev-parse","HEAD")
        if head.returncode or head.stdout.strip()!=ns.pin: die("Lean checkout HEAD does not match requested pin %s" % ns.pin)
        index,raws=pinned_declaration_index(ns.lean_repo, ns.pin)
        cited=citations(reading)
        data_origins(index,raws,origin)
        outside = cited_origins(cited,index,raws,origin)
    hits=[]
    for no,span in spans:
        for token in sorted(set(symbols)|set(origin), key=lambda x:(len(x),x)):
            if token in allowed: continue
            if token=="e" and re.search(r"(?<![\w])e\s*\^",span):
                # Euler e^ is not a free use, matching the established hand scan.
                masked=re.sub(r"(?<![\w])e\s*\^", "   ^",span)
            else: masked=span
            if next(occurrences(masked,token), None) is not None:
                hits.append((no,token))
    for no,token in sorted(set(hits),key=lambda x:(x[0],x[1])):
        if token in origin:
            _,rel,line,label=origin[token]
            print("CLASH %s:%d %r reserved by %s:%d (%s)" % (ns.reading,no,token,rel,line,label))
        else: print("CLASH %s:%d %r reserved by %s" % (ns.reading,no,token,symbols[token]))
    if not ns.notation_only and outside:
        # stdout may be block-buffered when callers combine streams.  Flush it
        # before the final partial-coverage diagnostic so PARTIAL remains last.
        sys.stdout.flush()
        for name, line in outside:
            print("NOTICE: skipped outside-New citation %s at reading line %d" % (name, line), file=sys.stderr)
        print("PARTIAL: %d outside-New citation(s) skipped" % len(outside), file=sys.stderr)
    return 1 if hits else 0

if __name__ == "__main__":
    try: raise SystemExit(main())
    except Refusal as e:
        print("REFUSED: %s" % e,file=sys.stderr)
        raise SystemExit(2)
