"""Lean text per star (doc comment and statement), cut mechanically from the readable edition at the pinned commit.

Replaces an earlier statement-end rule (2026-11-29), which ended a statement at the first ' := ' on a line
(so a `let x : T := v` INSIDE a statement ended it) and gave up silently 30 lines after the name.

THE RULE HERE: scanning from the declaration's name, with comments and string literals blanked, the statement ends at
  * the first `:=` at bracket depth 0 that is not owed to a pending binder (each `let`, `letI`, `have`, `haveI` or
    `let_fun` at depth 0 owes one `:=`; as whole words, so not in `have'` or `x.let`), or
  * the word `where` at depth 0, or
  * a line at depth 0 that starts a case or a constructor (`| pat => ...`, `| mk : T`; see is_cases_line), unless a
    `match` at depth 0 stands before it: those lines are then the match's arms, part of the statement,
whichever comes first, and never past the declaration's own end as the build's index gives it.
Brackets: ( ) [ ] { } and the angle pair. The record keeps whole lines up to and including the line holding the end.

    python3 -I -B build_lean.py <stars.json> <out dir> [--rule old]

--rule old reproduces the 2026-11-29 rule (the mutant for the cells). Read-only on its inputs.

The declarations (each module's names and their ranges, as the compiled build's index gives them) are
data/galaxy/decls.json of this repository (engram-agents/riemann-explained), checked against decls.pin.json beside this file
(load_pin, load_decls; pin_decls.py writes the pin). The folders come from the environment:
    RIEMANN_EXPLAINED_DIR  a checkout of this repository; its data/galaxy/decls.json is read, at the pinned sha256
    GRH_DIR                the proof's `grh` folder; its src/ holds the Lean source
    READINGS_DIR           the readings folder; the PROOF-PIN of its checkout must name the proof of the pin
"""
import hashlib, json, os, re, stat, sys

HERE = os.path.dirname(os.path.realpath(__file__))
PIN_FILE = os.path.join(HERE, "decls.pin.json")
REPO = "engram-agents/riemann-explained"
DECLS_PATH = "data/galaxy/decls.json"
SHA40 = re.compile(r"[0-9a-f]{40}")
SHA64 = re.compile(r"[0-9a-f]{64}")
PIN_VALUES = {"repo": re.compile(re.escape(REPO)), "commit": SHA40, "sha256": SHA64, "proof": SHA40}

CH = 300
HARD_CAP = 400          # lines from the doc comment's first line; a record longer than this is cut and FLAGGED, never silently
PRIV = re.compile(r"^_private\.[^ ]*?\.0\.(.+)$")
OLD_END = re.compile(r"(:=\s*(by)?\s*$)|(\bwhere\s*$)|( := )|(^\s*\|)")
OPEN, CLOSE = "([{⟨", ")]}⟩"


def blank_comments(lines):
    """The same lines with `--` comments, `/- -/` block comments and string literals replaced by spaces
    (lengths kept, so columns and line numbers still hold). Block comments nest in Lean."""
    out, depth = [], 0
    for ln in lines:
        buf, i, n, in_str = [], 0, len(ln), False
        while i < n:
            c, two = ln[i], ln[i:i + 2]
            if depth:
                if two == "/-": depth += 1; buf.append("  "); i += 2
                elif two == "-/": depth -= 1; buf.append("  "); i += 2
                else: buf.append(" "); i += 1
            elif in_str:
                if c == "\\" and i + 1 < n: buf.append("  "); i += 2
                else:
                    if c == '"': in_str = False
                    buf.append(" "); i += 1
            elif two == "/-": depth += 1; buf.append("  "); i += 2
            elif two == "--": buf.append(" " * (n - i)); i = n
            elif c == '"': in_str = True; buf.append(" "); i += 1
            else: buf.append(c); i += 1
        out.append("".join(buf))
    return out


BINDERS = ("let", "letI", "have", "haveI", "let_fun")
TOKEN = re.compile(r":=|(?<![\w.'])(?:letI|let_fun|let|haveI|have|match)(?![\w'!?])|\bwhere\b|[(\[{⟨)\]}⟩]")


def is_cases_line(ln):
    """A line of a definition by cases or a constructor (`| pat => ...`, `| mk : T`), not a line that opens with an
    absolute value (`|f x| ≤ ...`): the bar is followed by a space, and the line either holds `=>` or has no second bar.
    (First version took any leading bar: 66 statements were ended one line early at an absolute value, 2026-11-30.)"""
    t = ln.lstrip()
    if not (t.startswith("| ") or t == "|"): return False
    return "=>" in t or "|" not in t[1:]


def statement_end(code, name_line, decl_end):
    """0-based index of the line holding the statement's end, and how it ended ('assign', 'where', 'cases', 'decl-end')."""
    depth = owed = 0
    matching = False
    for j in range(name_line, decl_end + 1):
        ln = code[j]
        if depth == 0 and j > name_line and not matching and is_cases_line(ln):
            return j - 1 if j - 1 >= name_line else j, "cases"
        for m in TOKEN.finditer(ln):
            t = m.group(0)
            if t in OPEN: depth += 1
            elif t in CLOSE: depth = max(0, depth - 1)
            elif depth == 0:
                if t in BINDERS: owed += 1
                elif t == "match": matching = True
                elif t == "where": return j, "where"
                elif t == ":=":
                    if owed: owed -= 1
                    else: return j, "assign"
    return decl_end, "decl-end"


def old_end(L, name_line, end):
    j = name_line
    while j < min(end, name_line + 30) and not OLD_END.search(L[j]): j += 1
    return j


class Refused(Exception):
    """An input of the build that is not the pinned one."""


def load_pin():
    """decls.pin.json (PIN_FILE): exactly the keys of PIN_VALUES, each of its form."""
    try:
        with open(PIN_FILE, encoding="utf-8") as f:
            pin = json.load(f)
    except (OSError, ValueError) as e:
        raise Refused("decls.pin.json cannot be read as JSON: %s" % e)
    if not isinstance(pin, dict) or sorted(pin) != sorted(PIN_VALUES):
        raise Refused("decls.pin.json is not an object with exactly the keys %s" % ", ".join(PIN_VALUES))
    bad = [k for k, form in PIN_VALUES.items() if not (isinstance(pin[k], str) and form.fullmatch(pin[k]))]
    if bad:
        raise Refused("decls.pin.json has a bad value for %s" % ", ".join("%s: %.100r" % (k, pin[k]) for k in bad))
    return pin


def load_decls(explained_dir, proof):
    """The declarations map {module: {name: ranges}} of the checkout at `explained_dir`, or Refused. `proof` is the
    commit in PROOF-PIN of the readings' checkout: the pin must be about that proof. The bytes hashed are the bytes parsed."""
    pin = load_pin()
    if pin["proof"] != proof:
        raise Refused("the proof of decls.pin.json, %s, is not the commit in PROOF-PIN of the readings checkout, %s" % (pin["proof"], proof))
    top = os.path.realpath(explained_dir)
    path = os.path.realpath(os.path.join(top, DECLS_PATH))
    if os.path.commonpath([top, path]) != top:
        raise Refused("%s of RIEMANN_EXPLAINED_DIR leads outside the checkout, to %s" % (DECLS_PATH, path))
    try:
        if not stat.S_ISREG(os.stat(path).st_mode):
            raise Refused("%s of RIEMANN_EXPLAINED_DIR is not a regular file" % DECLS_PATH)
        with open(path, "rb") as f:
            data = f.read()
    except OSError as e:
        raise Refused("%s of RIEMANN_EXPLAINED_DIR cannot be read: %s" % (DECLS_PATH, e.strerror))
    got = hashlib.sha256(data).hexdigest()
    if got != pin["sha256"]:
        raise Refused("the sha256 of %s of RIEMANN_EXPLAINED_DIR is %s, decls.pin.json says %s (the file of commit %s)" % (DECLS_PATH, got, pin["sha256"], pin["commit"]))
    try:
        decls = json.loads(data.decode("utf-8"))
    except ValueError:
        decls = None
    if not isinstance(decls, dict):
        raise Refused("%s of RIEMANN_EXPLAINED_DIR is not a JSON object" % DECLS_PATH)
    return decls


def records(names, decls, src_dir, rule="new"):
    """(records, counts): one record per name, in the order of `names`; None where no single declaration was found.
    `decls` is the map of decls.json: {module: {declaration name: the eight integers of its ranges}}.
    A record is [file under src_dir, first line, last line of the statement, those lines, 1 if cut at HARD_CAP]."""
    decl = {}
    for module, found in decls.items():
        for k, v in found.items():
            m = PRIV.match(k)
            decl.setdefault(m.group(1) if m else k, []).append((module, v, bool(m)))
    assert decl, "no declarations in decls.json: wrong file?"
    cache = {}

    def lines_of(mod):
        if mod not in cache:
            p = src_dir + "/" + mod.replace(".", "/") + ".lean"
            if os.path.exists(p):
                L = open(p, encoding="utf-8").read().split("\n")
                cache[mod] = (L, blank_comments(L))
            else:
                cache[mod] = None
        return cache[mod]

    recs = []
    stat = {"ok": 0, "no_decl": 0, "ambiguous": 0, "no_file": 0, "cut": 0, "assign": 0, "where": 0, "cases": 0, "decl-end": 0}
    for nm in names:
        m = PRIV.match(nm)
        hits = [h for h in decl.get(m.group(1), []) if h[2]] if m else [h for h in decl.get(nm, []) if not h[2]]
        if m: hits = [h for h in hits if nm.startswith("_private." + h[0] + ".0.")]
        if not hits: stat["no_decl"] += 1; recs.append(None); continue
        if len(hits) > 1: stat["ambiguous"] += 1; recs.append(None); continue
        mod, v, _ = hits[0]; got = lines_of(mod)
        if got is None: stat["no_file"] += 1; recs.append(None); continue
        L, code = got
        a, name_line, end = v[0], v[4], min(v[2], len(L) - 1)
        if rule == "old":
            j = old_end(L, name_line, end); cut = 0
            if j - a > 44: j = a + 44; cut = 1
        else:
            j, how = statement_end(code, name_line, end); stat[how] += 1; cut = 0
            if j - a > HARD_CAP: j = a + HARD_CAP; cut = 1
        stat["cut"] += cut
        recs.append([mod.replace(".", "/") + ".lean", a + 1, j + 1, "\n".join(L[a:j + 1]), cut]); stat["ok"] += 1
    return recs, stat


def write_chunks(recs, folder):
    """lean/NNN.json: CH records each, in the order of the stars. Returns the bytes written."""
    os.makedirs(folder, exist_ok=True)
    tot = 0
    for c in range(0, len(recs), CH):
        s = json.dumps(recs[c:c + CH], ensure_ascii=False, separators=(",", ":")); tot += len(s.encode())
        with open(f"{folder}/{c // CH:03d}.json", "w", encoding="utf-8") as f:
            f.write(s)
    return tot


def main(argv):
    stars_path, out = argv[1], argv[2].rstrip("/")
    rule = "old" if argv[3:5] == ["--rule", "old"] else "new"
    for var in ("RIEMANN_EXPLAINED_DIR", "GRH_DIR", "READINGS_DIR"):
        if not os.path.isdir(os.environ.get(var, "")):
            sys.exit("build_lean: refused: set " + var + " to an existing folder")
    sys.path.insert(0, HERE)      # -I leaves the script's folder off the path
    import refresh                # here, not at the top: refresh imports this module. Its reader of PROOF-PIN is the only one
    top, head, _ = refresh.checkout_of(os.environ["READINGS_DIR"].rstrip("/"))
    try:
        decls = load_decls(os.environ["RIEMANN_EXPLAINED_DIR"], refresh.pin_of(top, head)["commit"])
    except Refused as e:
        sys.exit("build_lean: refused: %s" % e)
    names = json.load(open(stars_path, encoding="utf-8"))["names"]
    recs, counts = records(names, decls, os.environ["GRH_DIR"] + "/src", rule)
    tot = write_chunks(recs, out + "/lean")
    json.dump({"rule": rule, "stat": counts, "records": len(recs), "chunk": CH}, open(out + "/lean-stat.json", "w"), separators=(",", ":"))
    print("rule", rule, counts, "chunks", (len(recs) + CH - 1) // CH, "lean bytes", tot)


if __name__ == "__main__":
    main(sys.argv)
