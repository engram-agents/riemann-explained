#!/usr/bin/env python3
"""The statement/proof cut of a Lean declaration: the one rule of record, as a library. Read-only, no command.

A declaration is given as text and the range the compiled index records for it. The cut says where its STATEMENT ends and its
PROOF (or body) begins, by a text rule over the source, never by Lean's own parse. The host build of layered readings
(`build_layered_readings.py`) hashes the statement part of a declaration, not the proof, so this rule decides what a second reader
is said to have compared with.

CONTRACT (cases are named by these tags; the self-test plants small made-up Lean text)
 S   The cut of record, `find_split(code, name_off, kind)` -> `(offset or None, cut kind)`; `code` is the text with comments and
     string literals blanked (`strip_noise`), `name_off` the offset of the declared name.
     S1  kind `structure`, `class` or `inductive`: no proof part, `(None, "nostruct")`: the whole declaration is statement.
         Otherwise the cut is the FIRST of, at bracket depth 0 after the name (brackets are `( [ { ⟨` and their closers): the token
         `:=` (cut kind `assign`); the word `where` (`where`); a `|` that is the first non-blank character of its line AND has `=>`
         later on the same line (`match`). A line-start `|` with no `=>` on its line is an absolute value opening a continuation line
         and is skipped. No such token: `(None, "none")`, the whole declaration is statement.
     S2  A depth-0 word `let` or `have` (a whole word: not part of a longer name, not after `_` `.` or `'`) OWNS the next depth-0
         `:=`: that `:=` is not the cut (`let y : T := v` inside a statement).
     S3  The kind of a declaration is the last declaration keyword on the name's own line before the name (`instance instFoo : ...`,
         `noncomputable def`, `@[simp] theorem`); `noncomputable` alone counts as `def`; none found: `other`, which is cut like
         any non-structure kind. The scan stops at the end of the declaration, so a later declaration's `:=` is never a cut.
 D   `cut_declaration(text, start, end, name_off)`: `text[start:end]` is the declaration as the index ranges it (it begins at the
     doc comment when there is one). Returns a dict: `kind`, `cut_kind`, `cut_off` (offset of the cut in `text`, or None), `part`
     (`text[start:cut]`, or to `end` with no cut: the doc comment, if any, and the statement, exactly as in the file), `doc` (the doc
     comment `/-- ... -/` with nested comments inside it counted, or ""), `hash_text` (the text a reader is said to have compared with:
     the doc comment, one LF, then the statement after the doc comment with its leading blanks removed; with no doc comment the
     part itself). Raises ValueError for a name offset outside the range or a cut inside the doc comment.
 N   `strip_noise(text)`: a `--` comment to the end of its line, a block comment (nested) and a string literal are blanked to spaces of
     the same length, newlines kept, so every offset of the result is an offset of the text.

Offsets and columns are code points (Python `str` indexes), as the index's columns are.

usage: lean_statement_cut.py --selftest      (a library: the functions are imported by file path)
"""

import sys
if sys.version_info[:2] < (3, 12):
    raise SystemExit("lean_statement_cut.py: needs Python 3.12 or newer (tested with 3.12); this is %d.%d.%d at %s" % (sys.version_info[0], sys.version_info[1], sys.version_info[2], sys.executable))

import contextlib
import io
import re

USAGE = __doc__.split("usage:")[1].strip()


# ---------------------------------------------------------------- the library (a stub until the cells are red)

KW = re.compile(r"\b(theorem|lemma|def|abbrev|instance|structure|inductive|class|axiom|opaque|example|noncomputable|irreducible_def|macro|syntax|notation|initialize)\b")
NO_PROOF_KINDS = ("structure", "class", "inductive")


def strip_noise(text):
    raise NotImplementedError("strip_noise")


def decl_kind(text, name_off):
    raise NotImplementedError("decl_kind")


def find_split(code, name_off, kind, limit=None):
    raise NotImplementedError("find_split")


def doc_comment_end(text, start):
    raise NotImplementedError("doc_comment_end")


def cut_declaration(text, start, end, name_off, code=None):
    raise NotImplementedError("cut_declaration")


# ---------------------------------------------------------------- self-test
# Every expected value below is a literal written by hand; none is read back from the library.

SRC = """/-- The sum of the first `n` terms is at most `n²`.
  Second line. -/
theorem sum_le (h : 0 < n) :
    sumTo n ≤ n * n := by
  induction n with
  | zero => simp

/-- A toy configuration. -/
def cfg : Config where
  width := 3

instance instOneToy : One Toy := ⟨toy_one⟩

def classify : Nat → Nat
  | 0 => 1
  | _ => 2

structure Point where
  x : Nat := 0
  y : Nat := 0

class Shape (α : Type) where
  area : α → Nat

inductive Color
  | red
  | green
"""


def _cut(text, first, name, last):
    """cut_declaration over the declaration that begins at `first`, has the name `name` and ends right after `last`."""
    start = text.index(first)
    m = re.compile(r"(?<![\w.'])" + re.escape(name) + r"(?![\w.'])").search(text, start)     # the name as a word, not a piece of the keyword
    return cut_declaration(text, start, text.index(last, start) + len(last), m.start())


def _eq(actual, expected):
    return actual == expected, f"expected {expected!r}, got {actual!r}"


def _view(d):
    return (d["kind"], d["cut_kind"], d["part"])


def _selftest_cases():
    cases = []

    def case(cid, desc):
        def deco(fn):
            cases.append((cid, desc, fn))
            return fn
        return deco

    DOC1 = "/-- The sum of the first `n` terms is at most `n²`.\n  Second line. -/"
    STM1 = "theorem sum_le (h : 0 < n) :\n    sumTo n ≤ n * n "

    @case("S1a", "[S1] a theorem with a doc comment: the part is the doc comment and the text up to the `:=`, cut kind `assign`; the "
                 "proof body (`by`, the `|` clauses of the tactic block) is not in it. Catches: a cut after the `:=`, or at the first `|`")
    def _():
        d = _cut(SRC, "/-- The sum", "sum_le", "| zero => simp")
        return _eq((_view(d), d["doc"], d["hash_text"]), (("theorem", "assign", DOC1 + "\n" + STM1), DOC1, DOC1 + "\n" + STM1))

    @case("S1b", "[S1] a `def ... where`: the part ends at the word `where`, cut kind `where` (the fields after it are the body here). "
                 "Catches: a cut at the first `:=` after `where`")
    def _():
        d = _cut(SRC, "/-- A toy configuration", "cfg", "width := 3")
        return _eq(_view(d), ("def", "where", "/-- A toy configuration. -/\ndef cfg : Config "))

    @case("S1c", "[S1] a pattern-matching def: the part ends at the first line-start `|` that has `=>` on its line, cut kind `match`. "
                 "Catches: no cut at all, or a cut after the first clause")
    def _():
        d = _cut(SRC, "def classify", "classify", "| _ => 2")
        return _eq(_view(d), ("def", "match", "def classify : Nat → Nat\n  "))

    @case("S1d", "[S1] structure, class and inductive have no proof part: the whole declaration is the part, cut kind `nostruct`, no cut offset "
                 "(the `:=` of a field and the `where` and `|` of the declaration do not cut). Catches: the rule applied to them")
    def _():
        s = _cut(SRC, "structure Point", "Point", "y : Nat := 0")
        c = _cut(SRC, "class Shape", "Shape", "area : α → Nat")
        i = _cut(SRC, "inductive Color", "Color", "| green")
        return _eq(([_view(x) for x in (s, c, i)], [x["cut_off"] for x in (s, c, i)]),
                   ([("structure", "nostruct", "structure Point where\n  x : Nat := 0\n  y : Nat := 0"),
                     ("class", "nostruct", "class Shape (α : Type) where\n  area : α → Nat"),
                     ("inductive", "nostruct", "inductive Color\n  | red\n  | green")], [None, None, None]))

    @case("S1e", "[S1] no `:=`, no `where`, no line-start `|` clause (an `axiom`): cut kind `none`, the whole declaration is the part. Catches: an empty part")
    def _():
        return _eq(_view(_cut("axiom ax_one : P 1", "axiom", "ax_one", "P 1")), ("axiom", "none", "axiom ax_one : P 1"))

    @case("S1f", "[S1] the first of the three tokens wins, whatever order they come in: `where` before a `:=`; `:=` before a `where`; "
                 "a match clause before either. Catches: a fixed priority between the three")
    def _():
        a = _cut("def f : C where\n  a := 1", "def f", "f", "a := 1")
        b = _cut("def f : Nat := fun x => x where\n  g := 1", "def f", "f", "g := 1")
        c = _cut("def f : Nat → Nat\n  | 0 => g where\n  g := 1", "def f", "f", "g := 1")
        return _eq([x["cut_kind"] for x in (a, b, c)], ["where", "assign", "match"])

    @case("S1g", "[S1] a `|` that is not the first non-blank character of its line is never a cut: `def f : Nat → Nat | 0 => 1` has cut kind `none`. "
                 "Catches: a cut at any `|`")
    def _():
        return _eq(_view(_cut("def f : Nat → Nat | 0 => 1", "def f", "f", "=> 1")), ("def", "none", "def f : Nat → Nat | 0 => 1"))

    @case("S1h", "[S1] a line-start `|` with no `=>` on its line is an absolute value opening a continuation line and is skipped; the next `:=` cuts. "
                 "Catches: every line-start `|` is a match clause")
    def _():
        d = _cut("theorem t : ∀ x : Int,\n    |x| ≤ y := by simp", "theorem t", "t", "by simp")
        return _eq(_view(d), ("theorem", "assign", "theorem t : ∀ x : Int,\n    |x| ≤ y "))

    @case("S2a", "[S2] a depth-0 `let` owns the next depth-0 `:=`, a `have` too: `theorem t : let y : Nat := 3; y = 3 := by simp` is cut at the SECOND `:=`; "
                 "two `let`s own two; a `have` owns one. Catches: a cut at the first `:=` of a statement, or a `let` that swallows every later `:=`")
    def _():
        a = _cut("theorem t : let y : Nat := 3; y = 3 := by simp", "theorem t", "t", "by simp")
        b = _cut("theorem t : let a := 1; let b := 2; a + b = 3 := by simp", "theorem t", "t", "by simp")
        c = _cut("theorem t : have h : P := p; Q := by simp", "theorem t", "t", "by simp")
        return _eq([x["part"] for x in (a, b, c)],
                   ["theorem t : let y : Nat := 3; y = 3 ", "theorem t : let a := 1; let b := 2; a + b = 3 ", "theorem t : have h : P := p; Q "])

    @case("S2b", "[S2] `let` and `have` are whole words only: `letter`, `haven`, `a_let` and `x.have` do not own a `:=`, so the first `:=` cuts. "
                 "Catches: a substring match for the two words")
    def _():
        out = [_cut(f"theorem t : {w} = 1 := by simp", "theorem t", "t", "by simp")["part"] for w in ("letter", "haven", "a_let", "x.have")]
        return _eq(out, [f"theorem t : {w} = 1 " for w in ("letter", "haven", "a_let", "x.have")])

    @case("S2c", "[S2] a `let` or `have` inside brackets is at depth > 0 and owns nothing at depth 0: `theorem t : (let y := 3; y) = 3 := by` cuts at the `:=` after the `)`. "
                 "Catches: counting a `let` at any depth")
    def _():
        d = _cut("theorem t : (let y := 3; y) = 3 := by simp", "theorem t", "t", "by simp")
        return _eq(d["part"], "theorem t : (let y := 3; y) = 3 ")

    @case("S3a", "[S3] an `instance` with its name on the keyword: kind `instance`, the part ends at the `:=` (`instance instOneToy : One Toy `). "
                 "Catches: the kind taken from the first word of the declaration text instead of the name's line, or no cut for an instance")
    def _():
        return _eq(_view(_cut(SRC, "instance instOneToy", "instOneToy", "⟨toy_one⟩")), ("instance", "assign", "instance instOneToy : One Toy "))

    @case("S3b", "[S3] an anonymous instance (the name offset is the keyword's): kind `other`, cut like any non-structure kind. "
                 "Catches: refusing or whole-text for a kind that is not recognised")
    def _():
        t = "instance : One Toy := ⟨1⟩"
        d = cut_declaration(t, 0, len(t), 0)
        return _eq(_view(d), ("other", "assign", "instance : One Toy "))

    @case("S3c", "[S3] the kind is the LAST keyword on the name's line before the name: `noncomputable def` is `def`, `@[simp] theorem` is `theorem`, "
                 "`private structure` is `structure` (no cut), a keyword inside a doc comment on the same line does not decide. Catches: the first keyword, or the doc text")
    def _():
        k = [_cut(t, f, n, l)["kind"] for t, f, n, l in (
            ("noncomputable def f : Nat := 1", "noncomputable", "f", ":= 1"),
            ("@[simp] theorem g : P := by simp", "@[simp]", "g", "by simp"),
            ("private structure S where\n  a : Nat", "private", "S", "a : Nat"),
            ("/-- a structure -/ theorem h : P := by simp", "/--", "h", "by simp"))]
        return _eq(k, ["def", "theorem", "structure", "theorem"])

    @case("S3d", "[S3] the scan stops at the end of the declaration: an `axiom` with no cut, followed in the file by a theorem with a `:=`, is cut kind `none` "
                 "and its part does not run into the next declaration. Catches: a scan past the range end")
    def _():
        t = "axiom a : P\n\ntheorem b : Q := by simp"
        return _eq(_view(cut_declaration(t, 0, len("axiom a : P"), t.index("a"))), ("axiom", "none", "axiom a : P"))

    @case("B1", "[S1] a `:=` at depth > 0 does not cut: a default argument `(x : Nat := 3)`, an anonymous-constructor `⟨a := 1⟩`, a `[inst := _]`, a `{y := 2}`. "
                "Catches: bracket depth not tracked, or only `(`")
    def _():
        out = [_cut(f"def f {b} : Nat := x", "def f", "f", ":= x")["part"] for b in ("(x : Nat := 3)", "⟨a := 1⟩", "[i := _]", "{y := 2}")]
        return _eq(out, [f"def f {b} : Nat " for b in ("(x : Nat := 3)", "⟨a := 1⟩", "[i := _]", "{y := 2}")])

    @case("B2", "[N,S1] a `:=`, a `where` and a line-start `|` inside a `--` comment, a block comment (nested) or a string do not cut. Catches: a scan over the raw text")
    def _():
        t = 'theorem t : P -- a := b where\n  /- c := d /- | e => f -/ where -/ "g := h where" := by simp'
        d = _cut(t, "theorem t", "t", "by simp")
        return _eq(d["part"], t[:t.index(":= by simp")])

    @case("B3", "[S1] `where` is a whole word: `anywhere` and `wherever` do not cut. Catches: a substring match for `where`")
    def _():
        out = [_cut(f"def {w} : Nat := 1", "def", w, ":= 1")["cut_kind"] for w in ("anywhere", "wherever")]
        return _eq(out, ["assign", "assign"])

    @case("D1", "[D] a nested block comment inside the doc comment stays inside it: `doc` runs to the `-/` that closes the outer comment, and the statement "
                "begins after it. Catches: a doc comment cut at the first `-/`")
    def _():
        t = "/-- uses /- inner -/ text -/\ntheorem t : P := by simp"
        d = _cut(t, "/--", "t", "by simp")
        return _eq((d["doc"], d["part"], d["hash_text"]), ("/-- uses /- inner -/ text -/", "/-- uses /- inner -/ text -/\ntheorem t : P ",
                                                          "/-- uses /- inner -/ text -/\ntheorem t : P "))

    @case("D2", "[D] with no doc comment `doc` is empty and `hash_text` is the part itself (no leading LF). Catches: a LF added when there is no doc comment")
    def _():
        d = _cut("theorem t : P := by simp", "theorem", "t", "by simp")
        return _eq((d["doc"], d["hash_text"]), ("", "theorem t : P "))

    @case("D3", "[D] between the doc comment and the declaration the blanks are replaced by exactly one LF: a doc comment followed by a blank line and an indent "
                "gives `doc LF statement`; the statement keeps its own inner spacing and its trailing blank before the cut. Catches: the file's separator kept, or the statement stripped at the end")
    def _():
        t = "/-- d -/\n\n   theorem  t : P   := by simp"
        d = _cut(t, "/--", "t", "by simp")
        return _eq((d["part"], d["hash_text"]), ("/-- d -/\n\n   theorem  t : P   ", "/-- d -/\ntheorem  t : P   "))

    @case("D4", "[D] a name offset before the range or at or past its end is ValueError, not a guess. Catches: silent acceptance")
    def _():
        t = "/-- d -/\ntheorem t : P := by simp"
        out = []
        for args in ((t, 0, 8, 20), (t, 10, len(t), 2)):
            try:
                cut_declaration(*args)
                out.append("no error")
            except ValueError:
                out.append("ValueError")
        return _eq(out, ["ValueError", "ValueError"])

    @case("D5", "[D] offsets are code points: a declaration after non-ASCII text cuts at the right place (`α`, `²`, `≤` before the cut). Catches: byte offsets")
    def _():
        t = "-- ααα\ntheorem t (α : Type) : α ≤ α² := by simp"
        d = _cut(t, "theorem t", "t", "by simp")
        return _eq(d["part"], "theorem t (α : Type) : α ≤ α² ")

    @case("N1", "[N] strip_noise: comments (line, block, nested block) and strings (with an escaped quote) become spaces of the same length, newlines kept, "
                "code stays. Catches: a changed length, a lost newline, a nested comment closing early")
    def _():
        t = 'a -- c := 1\nb /- x /- n -/ y := 3 -/ c "s\\"t := 2" d'
        got = strip_noise(t)
        want = "a " + " " * 9 + "\nb " + " " * 22 + " c " + " " * 11 + " d"
        return _eq((got, len(got) == len(t)), (want, True))

    @case("API1", "[D] with the range of the whole file the doc comment of the first declaration is found, and `decl_kind`, `find_split`, `doc_comment_end` agree with "
                  "`cut_declaration`. Catches: helpers that disagree with the composed function")
    def _():
        start, name = SRC.index("theorem sum_le"), SRC.index("sum_le")
        code = strip_noise(SRC)
        off, ck = find_split(code, name, decl_kind(SRC, name))
        end = doc_comment_end(SRC, 0)
        return _eq((SRC[off:off + 2], ck, SRC[end - 3:end], end == SRC.index("\ntheorem")), (":=", "assign", " -/", True))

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


def main(a):
    if a[1:] == ["--selftest"]:
        return selftest()
    print(USAGE, file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
