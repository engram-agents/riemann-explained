#!/usr/bin/env python3
"""The statement/proof cut of a Lean declaration: the one rule of record, as a library. Read-only, no command.

This file has a second copy in `engram-agents/riemann-readings` (where the layered build loads it); change both in one pass.

A declaration is given as text and the range the compiled index records for it. The cut says where its STATEMENT ends and its
PROOF (or body) begins, by a text rule over the source, never by Lean's own parse. The host build of layered readings
(`tools/build_layered_readings.py` in engram-agents/riemann-readings) hashes the statement part of a declaration, not the proof, so this rule decides what a second reader
is said to have compared with.

CONTRACT (cases are named by these tags; the self-test plants small made-up Lean text)
 S   The cut of record, `find_split(code, name_off, kind)` -> `(offset or None, cut kind)`; `code` is the text with comments and
     string literals blanked (`strip_noise`), `name_off` the offset of the declared name.
     S1  kind `structure`, `class` or `inductive`: no proof part, `(None, "nostruct")`: the whole declaration is statement.
         Otherwise the cut is the FIRST of, at bracket depth 0 after the name (brackets are `( [ { ⟨` and their closers): the token
         `:=` (cut kind `assign`); the word `where` (`where`; a whole word, by the edge rule of S2 and also not followed by `.`: `foo_where`, `Foo.where`, `where_x`, `where.x`, `where'`, `where!` and `where?` are names); a `|` that is the first non-blank character of its line AND has `=>`
         later on the same line (`match`). A line-start `|` with no `=>` on its line is an absolute value opening a continuation line
         and is skipped. No such token: `(None, "none")`, the whole declaration is statement.
     S2  A depth-0 word `let` or `have` (a whole word: not part of a longer name, not after `_` `.` or `'`, not before `_` `'` `!` or `?`) OWNS the next depth-0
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


# ---------------------------------------------------------------- the library

KEYWORDS = ("theorem", "lemma", "def", "abbrev", "instance", "structure", "inductive", "class", "axiom", "opaque", "example", "noncomputable",
            "irreducible_def", "macro", "syntax", "notation", "initialize")
KW = re.compile(r"\b(" + "|".join(KEYWORDS) + r")\b")
NO_PROOF_KINDS = ("structure", "class", "inductive")
OPENERS, CLOSERS = "([{\u27e8", ")]}\u27e9"


def strip_noise(text):
    """`text` with comments (line and nested block) and string literals blanked to spaces, newlines kept: same length, same offsets."""
    out = []
    i, n, depth = 0, len(text), 0
    while i < n:
        two = text[i:i + 2]
        if depth == 0 and two == "--":
            j = text.find("\n", i)
            j = n if j < 0 else j
            out.append(" " * (j - i))
            i = j
        elif two == "/-":
            depth += 1
            out.append("  ")
            i += 2
        elif depth > 0 and two == "-/":
            depth -= 1
            out.append("  ")
            i += 2
        elif depth > 0:
            out.append("\n" if text[i] == "\n" else " ")
            i += 1
        elif text[i] == '"':
            j = i + 1
            while j < n and text[j] != '"':
                j += 2 if text[j] == "\\" else 1
            out.append("".join("\n" if c == "\n" else " " for c in text[i:j + 1]))
            i = j + 1
        else:
            out.append(text[i])
            i += 1
    return "".join(out)


def decl_kind(text, name_off):
    """The last declaration keyword on the name's own line before the name (`noncomputable` alone is `def`), else `other`."""
    found = KW.findall(text[text.rfind("\n", 0, name_off) + 1:name_off])
    kind = found[-1] if found else "other"
    return "def" if kind == "noncomputable" else kind


def _word_edge(code, i, width, extra_before, extra_after):
    """True when code[i:i+width] is a whole word: the character before is not a letter, digit or one of `extra_before`, the one after not a letter, digit or one of `extra_after`."""
    n = len(code)
    before_ok = i == 0 or not (code[i - 1].isalnum() or code[i - 1] in extra_before)
    after_ok = i + width >= n or not (code[i + width].isalnum() or code[i + width] in extra_after)
    return before_ok and after_ok


def find_split(code, name_off, kind, limit=None):
    """(offset, cut kind) of the cut of record in `code` (comments and strings blanked), scanning from `name_off`, or (None, `nostruct` | `none`).
    `limit` ends the scan (the end of the declaration); a cut is never found at or after it."""
    if kind in NO_PROOF_KINDS:
        return None, "nostruct"
    depth, pending = 0, 0           # `pending`: the depth-0 `let` / `have` words whose `:=` has not come yet
    n = len(code) if limit is None else min(limit, len(code))
    i = name_off
    while i < n:
        c = code[i]
        if c in OPENERS:
            depth += 1
        elif c in CLOSERS:
            depth -= 1
        elif depth == 0:
            for word in ("let", "have"):
                if code.startswith(word, i) and _word_edge(code, i, len(word), "_.'", "_'!?"):
                    pending += 1
            if code.startswith(":=", i):
                if pending > 0:
                    pending -= 1
                else:
                    return i, "assign"
            if code.startswith("where", i) and _word_edge(code, i, 5, "_.'", "_.'!?"):
                return i, "where"
            if c == "|" and code[code.rfind("\n", 0, i) + 1:i].strip() == "":
                eol = code.find("\n", i)
                if "=>" in code[i:len(code) if eol < 0 else eol]:
                    return i, "match"
        i += 1
    return None, "none"


def doc_comment_end(text, start):
    """The offset just after the `-/` that closes the doc comment `/-- ... -/` beginning at `start` (nested comments counted), or None."""
    if not text.startswith("/--", start):
        return None
    depth, i, n = 0, start, len(text)
    while i < n:
        two = text[i:i + 2]
        if two == "/-":
            depth += 1
            i += 2
        elif two == "-/":
            depth -= 1
            i += 2
            if depth == 0:
                return i
        else:
            i += 1
    return None


def cut_declaration(text, start, end, name_off, code=None):
    """The statement part of the declaration `text[start:end]` (see D in the module text). `code` is `strip_noise(text)` when the caller has it already."""
    if not (start <= name_off < end <= len(text)):
        raise ValueError("the name offset %d is outside the declaration range %d-%d" % (name_off, start, end))
    kind = decl_kind(text, name_off)
    off, cut_kind = find_split(strip_noise(text) if code is None else code, name_off, kind, limit=end)
    if off is not None and off >= end:
        off, cut_kind = None, "none"
    doc_end = doc_comment_end(text, start)
    if doc_end is not None and doc_end > end:
        doc_end = None
    if doc_end is not None and off is not None and off < doc_end:
        raise ValueError("the cut %d is inside the doc comment" % off)
    part = text[start:end if off is None else off]
    doc = "" if doc_end is None else text[start:doc_end]
    hash_text = part if not doc else doc + "\n" + part[len(doc):].lstrip()
    return {"kind": kind, "cut_kind": cut_kind, "cut_off": off, "part": part, "doc": doc, "hash_text": hash_text}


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
        return _eq(_view(cut_declaration(t, 0, len("axiom a : P"), t.index("a :"))), ("axiom", "none", "axiom a : P"))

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

    @case("B4", "[S1] `where` inside an identifier is not the keyword, by the same edge rule as `let`/`have`: `foo_where`, `Foo.where`, `where_x`, `x.where` and `where'` in the NAME do not cut, the cut is the real `:=` and the part is "
                "the whole statement up to it (not a fragment of the name such as `theorem foo_`). Catches: `_`, `.` or `'` counted as a word boundary for `where` (the part is then `theorem foo_`, `theorem Foo.`, ...)")
    def _():
        names = ("foo_where", "Foo.where", "where_x", "x.where", "where'")
        out = [_cut(f"theorem {n} : P := by simp", "theorem", n, "by simp") for n in names]
        return _eq([(d["cut_kind"], d["part"]) for d in out], [("assign", f"theorem {n} : P ") for n in names])

    @case("B5", "[S1] a real `where` still cuts when it follows a space, a newline or a `)`: `def f : C where`, `def f : C` + newline + `where`, `def f (x : Nat)where`; the part ends right at it. "
                "Catches: a boundary rule so strict that `where` after a closer or a newline is missed")
    def _():
        out = [_cut(t, "def f", "f", "a := 1") for t in ("def f : C where\n  a := 1", "def f : C\nwhere\n  a := 1", "def f (x : Nat)where\n  a := 1")]
        return _eq([(d["cut_kind"], d["part"]) for d in out], [("where", "def f : C "), ("where", "def f : C\n"), ("where", "def f (x : Nat)")])

    @case("B6", "[S1] a decision, pinned: a `where` directly followed by a dot is not the keyword (`theorem t : where.x = 1 := by simp` cuts at the `:=`), as one directly preceded by a dot is not; "
                "`where` followed by `_` or `'` is not either. Catches: the dot treated as a boundary after `where`")
    def _():
        out = [_cut(f"theorem t : {w} = 1 := by simp", "theorem t", "t", "by simp") for w in ("where.x", "where_y", "where'")]
        return _eq([(d["cut_kind"], d["part"]) for d in out], [("assign", f"theorem t : {w} = 1 ") for w in ("where.x", "where_y", "where'")])

    @case("B7", "[S1,S2] `!` and `?` can end a Lean identifier, so a `where`, `let` or `have` followed by one is a name, not the keyword (all three share the edge rule): `where!` and `where?` do not cut, `let!` and `have?` own no `:=`; "
                "a real `where` followed by a space still cuts. Catches: `!` or `?` counted as a boundary after the word (a cut at `where!`, a `:=` swallowed by `let!`)")
    def _():
        w = [_cut(f"theorem t : {x} = 1 := by simp", "theorem t", "t", "by simp") for x in ("where!", "where?", "let!", "have?")]
        real = _cut("def f : C where\n  a := 1", "def f", "f", "a := 1")
        return _eq(([(d["cut_kind"], d["part"]) for d in w], real["cut_kind"]), ([("assign", f"theorem t : {x} = 1 ") for x in ("where!", "where?", "let!", "have?")], "where"))

    @case("M1", "[S3] a modifier before the keyword does not change the kind or the cut: `protected lemma`, `protected theorem`, `private lemma`, `protected def` (with a `where` body), `@[simp] protected lemma` and `noncomputable protected def` "
                "each have the kind of the keyword after the modifiers and the cut at the right place (`:=` or `where`), and the part from the keyword on is identical to that of the same declaration without the modifier. "
                "Catches: a kind lookup that takes the first word of the line (`protected`, `private`) or skips `protected`, a regex that treats a modifier as the keyword")
    def _():
        out = []
        for prefix, kw, shape in (("protected lemma", "lemma", "a"), ("protected theorem", "theorem", "a"), ("private lemma", "lemma", "a"), ("protected def", "def", "w"),
                                  ("@[simp] protected lemma", "lemma", "a"), ("noncomputable protected def", "def", "w")):
            body = " foo_x (h : P) : Q := by simp" if shape == "a" else " foo_x : Config where\n  a := 1"
            first = prefix.split(" ")[0]
            m = _cut(prefix + body, first, "foo_x", "by simp" if shape == "a" else "a := 1")
            plain = _cut(kw + body, kw, "foo_x", "by simp" if shape == "a" else "a := 1")
            out.append((m["kind"], m["cut_kind"], m["part"], m["part"][len(prefix) - len(kw):] == plain["part"], plain["kind"]))
        stm = " foo_x (h : P) : Q "
        wh = " foo_x : Config "
        return _eq(out, [("lemma", "assign", "protected lemma" + stm, True, "lemma"), ("theorem", "assign", "protected theorem" + stm, True, "theorem"),
                         ("lemma", "assign", "private lemma" + stm, True, "lemma"), ("def", "where", "protected def" + wh, True, "def"),
                         ("lemma", "assign", "@[simp] protected lemma" + stm, True, "lemma"), ("def", "where", "noncomputable protected def" + wh, True, "def")])

    @case("M2", "[S3,D] a doc comment before `protected lemma` is part of the statement part as for an unmodified lemma: the part starts at the doc comment, `doc` is the comment, `hash_text` is the doc, one LF and `protected lemma ... ` up to the `:=` "
                "(the modifier is statement text). Catches: the doc comment lost or the part cut at the modifier")
    def _():
        t = "/-- Bound. -/\nprotected lemma foo_x : P := by simp"
        d = _cut(t, "/--", "foo_x", "by simp")
        return _eq((d["kind"], d["doc"], d["part"], d["hash_text"]), ("lemma", "/-- Bound. -/", "/-- Bound. -/\nprotected lemma foo_x : P ", "/-- Bound. -/\nprotected lemma foo_x : P "))

    @case("M3", "[S3] a modifier word inside a NAME or a hypothesis does not change the kind: `lemma protected_foo (private : Nat) : P := by simp`, `theorem private_x (protected : P) : Q := by simp`, `def protected_def : Nat := 1` "
                "(the keyword inside a name), `lemma foo (h : private) : P := by simp` have the kind of their own keyword and the cut at the `:=`. Catches: a substring match for the modifier words, a kind taken from the whole declaration text")
    def _():
        out = [_cut(t, first, n, last) for t, first, n, last in (
            ("lemma protected_foo (private : Nat) : P := by simp", "lemma", "protected_foo", "by simp"),
            ("theorem private_x (protected : P) : Q := by simp", "theorem", "private_x", "by simp"),
            ("def protected_def : Nat := 1", "def", "protected_def", ":= 1"),
            ("lemma foo (h : private) : P := by simp", "lemma", "foo", "by simp"))]
        return _eq([(d["kind"], d["cut_kind"]) for d in out], [("lemma", "assign"), ("theorem", "assign"), ("def", "assign"), ("lemma", "assign")])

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
