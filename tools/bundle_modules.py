#!/usr/bin/env python3
"""Bundle ES modules of viewer/graph/page into one plain script, `modules.js`, or refuse.

The website carries a modules.js whose first line says it is a bundle of these modules. This tool writes that layout,
but NO commit of this repository gives the website's older copy byte for byte. The closest source is CLOSEST_COMMIT (a
draft on a branch, not on main). There the tool's output differs from that copy in two comment lines only: in the
source each holds a short parenthetical reference that the copy does not have. The tool does not remove it. The first
line of what this tool writes names this tool, `tools/bundle_modules.py`. The older copy's first line (HIST_HEADER)
named `build_bundle.py`, a script that is in no commit's tree here; HIST puts that line back to compare.

TWO STEPS. The ASSEMBLY (assemble, join) is what is compared with the website's copy. What the command WRITES (bundle)
is the assembly plus one line, `"use strict";`, as the first statement of each section's function, and nothing else:
an ES module runs in strict mode, so a write it would refuse with an error must not pass unseen in the bundle. The line
is never at the top of the file, where it would also govern a script that a page puts after this one. Without those
lines the written bytes are the assembly.

THE ASSEMBLY. The header line (HEADER), then for each module, in the order of the list:
    const __NAME = (() => {
    <the module's text, with its import and export statements rewritten>
    <one empty line>
    return { <every export, in the order it appears in the module> };
    })();
Rewrites, and no other byte of a module changes (a missing final newline is added):
    import { a, b as c } from "./dep.js";   ->  const { a, b: c } = __dep;      (a list over several lines becomes one line)
    export const|function|function*|async function|class NAME ...   ->  the same text without `export `
    export { a, b as c };                   ->  removed (the whole line when it stands alone); returned as `a`, `c: b`
The list of modules and its order are data: DESK_MODULES is the default, --modules gives another.

CONTRACT (each refusal code below has a self-test case). A refusal writes nothing and is ONE line,
`bundle_modules: REFUSED <path>:<line> <CODE>: <what>` (line 0 when the refusal is about a whole file or the list).
Every refusal case has a control: a near-miss text that must be bundled, so a tool that refuses too much fails too.
 Order and names
  UNLISTED-IMPORT   an import from a module that is not in the list.
  LATER-IMPORT      an import from a module listed later than the importer, or from itself (its constant does not exist yet).
  MISSING-MODULE    a listed module with no file.
  MODULE-LIST       an empty list, a name listed twice, or a name that cannot follow `__` in a JavaScript identifier.
  NOT-EXPORTED      an import of a name the other module does not export (the bundle would bind `undefined`).
  COLLISION         two imports, or an import and a top-level declaration, that bind one name in one section. Two modules
                    that export the same name are fine on their own: each export sits behind its own `__NAME`, and the
                    only place the bundle binds a bare exported name is an importer's `const { ... }`.
  BUNDLE-NAME       a module's own code uses the identifier `__NAME` of a listed module (it would shadow the section).
 Import forms refused: DEFAULT-IMPORT, NAMESPACE-IMPORT, SIDE-EFFECT-IMPORT, DYNAMIC-IMPORT, IMPORT-META,
  IMPORT-ATTRIBUTES, SPECIFIER (anything but "./NAME.js"), LATE-IMPORT (after other code: a real import is hoisted, the
  bundle's `const` is not), IMPORT-SYNTAX (empty list, a quoted name, or any other shape).
 Export forms refused: DEFAULT-EXPORT, STAR-EXPORT, REEXPORT-FROM, MUTABLE-EXPORT (`export let`, `export var`, or a
  list naming one: an importer of the bundle would keep the first value, an ES import follows the later ones),
  REMOVAL-JOINS (removing an `export { ... };` would let a line before it that has no `;` run on into a next line that
  starts with ( [ ` + - or /; lists that are removed too count for neither side),
  DESTRUCTURE-EXPORT, MULTI-DECLARATOR, UNDECLARED-EXPORT (a list naming nothing declared at top level with const,
  function or class, and not imported), DUPLICATE-EXPORT, EXPORT-SYNTAX (any other shape), NO-EXPORT (a module with none).
 Statement shape: NO-SEMICOLON, COMMENT-IN-STATEMENT (a comment inside a statement that is rewritten whole would be
  lost), NOT-AT-TOP-LEVEL (inside brackets, or not at the start of a statement).
 `this`: THIS-OUTSIDE-METHOD. A `this` is accepted only inside a class body, or inside a method written `name(...) {`
  with the `{` on the line of the `)` (arrow functions inside those included). Everywhere else it is refused: at the
  module's top level and in arrows there (a module's is `undefined`; in a section of the bundle it is the page's global
  object, strict or not), and in a plain `function`, also where that one would behave the same in both (a constructor).
 Output: NAME-IN-OUTPUT: the bundle would hold the one string NOT_IN_OUTPUT, a team member's name. The refusal names
  the module's file and the first line there that holds it. It is checked last, on what would be written; no option
  turns it off. The exact string only: other names, references and other spellings pass.
 Text: ENCODING (not UTF-8, a byte order mark, a carriage return, a `#!` line), LEX (a string, comment, template,
  regular expression or bracket that does not close, or a backslash outside them).

 Reading the code: comments, strings, template text and regular expressions are skipped, so `import` or `export` inside
 one is left alone, and so is a property named so (`a.export`, `{ import: 1 }`).
 LIMIT: this is a scanner, not a JavaScript parser, and it does not check that the modules are valid JavaScript.
 - Whether `/` starts a regular expression is decided from the token before it; after `)` it is always division. A
   misread `/` can silently rewrite text inside a string (an `export ` there is taken off and its name returned), or
   hide a second declarator of an `export const`, which is then not returned and MULTI-DECLARATOR does not fire.
 - `of` used as an identifier does the same: the `/` after it is read as a regular expression, which can hide a
   declarator.
 - A top-level `await` is not seen: the output is written and does not parse.
 - An exported function or class that is assigned again later is not seen: the importer keeps the first one.
 - Of a top-level declaration it reads the first name only, so an import that collides with a later declarator or with
   a destructured name is not seen.
 - A `this` in a computed member name of a class (`[this.x]() {}`) is read as inside the class and accepted.

 Command line: bundle_modules.py SRC_DIR OUT_FILE [--modules NAME,NAME,...]     (python3 -I -B)
               bundle_modules.py --selftest
 Exit 0 written; 1 refused, nothing written; 2 usage error, or an input or output that cannot be read or written;
 4 the self-test failed, nothing done. A normal run first runs the planted cases, which need only Python. --selftest
 also runs STRICT-NODE, which runs a planted module with `node` (a dropped write to a frozen array must fail in the
 written bundle and pass in the assembly; without `node` on PATH it prints `SKIP STRICT-NODE`), and HIST, which
 builds DESK_MODULES from `git show` of CLOSEST_COMMIT in the repository this file is in and compares the SHA-256 with
 CLOSEST_SHA256; without that history it prints `SKIP HIST` with the reason. CLOSEST_SHA256 is not read back from the
 tool: it is the SHA-256 of the website's older copy with the two references put back as the source has them. That
 copy's first line is HIST_HEADER, so HIST swaps this tool's first line for it before it compares. Those old
 references hold the refused name, so HIST compares the bytes from before that check (assemble), and also requires
 that bundle() refuses the same modules: the command line cannot write them.
"""

import sys
if sys.version_info[:2] < (3, 12):
    raise SystemExit("bundle_modules.py: needs Python 3.12 or newer (tested with 3.12); this is %d.%d.%d at %s" % (sys.version_info[0], sys.version_info[1], sys.version_info[2], sys.executable))

import hashlib
import os
import re
import shutil
import subprocess
import tempfile

DESK_MODULES = ("privatenotes", "dom", "marks", "savefile", "notesio", "noteeditor", "noteshome")

# The first line of the bundle: it names this tool.
HEADER = "/* modules.js: the Reader's Desk modules of riemann-explained, bundled as one script by tools/bundle_modules.py; do not edit by hand. */"

# The first line the website's older copy has, naming a script that is in no commit's tree. Used only by HIST, to compare
# with CLOSEST_SHA256, which was recorded with this line.
HIST_HEADER = "/* modules.js: the Reader's Desk modules of riemann-explained, bundled as one script by build_bundle.py; do not edit by hand. */"

# HIST. The website's modules.js has SHA-256 e0eaa75e852b7d562dc1b9e683b91cda381112e08163d297c13ba4a984d51622, and no
# commit here gives it. CLOSEST_SHA256 is that file plus the two references the source's comments hold at CLOSEST_COMMIT.
# The commit is on origin/luria/marks only; the next one there, 0bba3aa8e054, changes tests and gives the same bundle.
CLOSEST_COMMIT = "ea000790c626fb35e4ce8244d80bb16850c6389a"
SOURCE_DIR = "viewer/graph/page"
CLOSEST_SHA256 = "6d4fc49f995337024acf7f555bc473f0c89fadc8fbb51efec2ca8cac7139ad95"

# A team member's name. A bundle is published, so one that holds this exact string is refused. This is the only such
# string; it is not a pattern for names or references.
NOT_IN_OUTPUT = "Kepler"

# An ES module runs in strict mode and a plain script does not, so each written section says so itself.
STRICT = "\"use strict\";"

USAGE = "usage: bundle_modules.py SRC_DIR OUT_FILE [--modules NAME,NAME,...]\n       bundle_modules.py --selftest"


class Refusal(Exception):
    def __init__(self, code, path, line, what):
        Exception.__init__(self, "bundle_modules: REFUSED %s:%d %s: %s" % (path, line, code, what))
        self.code, self.path, self.line, self.what = code, path, line, what


# --- reading the code ---

class Token:
    def __init__(self, kind, text, start, line, depth, first):
        self.kind, self.text, self.start, self.line, self.depth, self.first = kind, text, start, line, depth, first
        self.end = start + len(text)


_WORD = re.compile(r"(?:[^\W\d]|\$)(?:\w|\$|‌|‍)*")
_NUMBER = re.compile(r"\.?\d(?:\w|\.)*")
_STRING = re.compile(r"\"(?:[^\"\\\n]|\\.)*\"|'(?:[^'\\\n]|\\.)*'", re.S)
_TEMPLATE = re.compile(r"(?:[^`\\$]|\\.|\$(?!\{))*(`|\$\{)", re.S)
_REGEX = re.compile(r"/(?:[^/\\\[\n]|\\[^\n]|\[(?:[^\]\\\n]|\\[^\n])*\])+/(?:\w|\$)*")
_PUNCT = re.compile(r"\.\.\.|\?\.(?!\d)|\+\+|--|[{}()\[\];,.<>+\-*/%&|^!~?:=@#]")
# after one of these words a `/` starts a regular expression
_BEFORE_EXPRESSION = {"return", "typeof", "instanceof", "in", "of", "new", "delete", "void", "throw", "case", "do", "else", "yield", "await"}
_OPENER_OF = {"}": "{", ")": "(", "]": "["}
# a `function` or `class` on the line after one of these words is an expression, not a declaration
_WANTS_EXPRESSION = {"typeof", "new", "void", "delete", "await", "in", "instanceof", "extends"}


def _regex_may_start(tokens):
    if not tokens:
        return True
    last = tokens[-1]
    if last.kind == "word":
        return last.text in _BEFORE_EXPRESSION and not (len(tokens) > 1 and tokens[-2].text in (".", "?."))
    if last.kind == "punct":
        return last.text not in (")", "]", "++", "--")
    return last.kind == "tmplopen"


def scan(text, path):
    """(tokens, comment spans). A token's depth is the number of brackets (and `${`) open around it."""
    tokens, comments, stack = [], [], []   # stack: (opener, line)
    pos, line, first, n = 0, 1, True, len(text)

    def lex_error(what, at=None):
        raise Refusal("LEX", path, line if at is None else at, what)

    def take(kind, s):
        nonlocal pos, line, first
        tokens.append(Token(kind, s, pos, line, len(stack), first))
        pos += len(s)
        line += s.count("\n")
        first = False

    def template(opening):
        """The template text from `pos`; `opening` is the backtick or the `}` that starts this chunk."""
        m = _TEMPLATE.match(text, pos + len(opening))
        if not m:
            lex_error("a template literal that does not close")
        at = line
        take("tmplopen" if m.group(1) == "${" else "tmpl", text[pos:m.end()])
        if m.group(1) == "${":
            stack.append(("${", at))

    while pos < n:
        c = text[pos]
        if c == "\n":
            line += 1
            pos += 1
            first = True
        elif c.isspace():
            pos += 1
        elif text.startswith("//", pos):
            end = text.find("\n", pos)
            end = n if end < 0 else end
            comments.append((pos, end))
            pos = end
        elif text.startswith("/*", pos):
            end = text.find("*/", pos + 2)
            if end < 0:
                lex_error("a comment that does not close")
            end += 2
            comments.append((pos, end))
            if "\n" in text[pos:end]:
                line += text.count("\n", pos, end)
                first = True
            pos = end
        elif c in "\"'":
            m = _STRING.match(text, pos)
            if not m:
                lex_error("a string that does not close")
            take("str", m.group())
        elif c == "`":
            template("`")
        elif c == "}" and stack and stack[-1][0] == "${":
            stack.pop()
            template("}")
        elif c == "/" and _regex_may_start(tokens):
            m = _REGEX.match(text, pos)
            if not m:
                lex_error("a regular expression that does not close")
            take("regex", m.group())
        elif _NUMBER.match(text, pos):
            take("num", _NUMBER.match(text, pos).group())
        elif _WORD.match(text, pos):
            take("word", _WORD.match(text, pos).group())
        else:
            m = _PUNCT.match(text, pos)
            if not m:
                lex_error("the character %r outside a string, comment, template or regular expression" % c)
            s = m.group()
            if s in _OPENER_OF.values():
                take("punct", s)
                stack.append((s, line))
            else:
                if s in _OPENER_OF:
                    if not stack or stack[-1][0] != _OPENER_OF[s]:
                        lex_error("a `%s` that closes nothing" % s)
                    stack.pop()
                take("punct", s)
    if stack:
        lex_error("a `%s` that does not close" % stack[-1][0], stack[-1][1])
    return tokens, comments


# --- one module ---

_SPECIFIER = re.compile(r"([\"'])\./([A-Za-z0-9_$]+)\.js\1")


def read_module(path):
    with open(path, "rb") as f:
        raw = f.read()
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as e:
        raise Refusal("ENCODING", path, raw.count(b"\n", 0, e.start) + 1, "not UTF-8")
    for bad, what in (("﻿", "a byte order mark"), ("\r", "a carriage return")):
        if bad in text:
            raise Refusal("ENCODING", path, text.count("\n", 0, text.index(bad)) + 1, what)
    if text.startswith("#!"):
        raise Refusal("ENCODING", path, 1, "a `#!` line")
    return text


class Module:
    """One module's section: reads its statements, collects the edits and the exports, or refuses."""

    def __init__(self, name, path, text, modules, done):
        self.name, self.path, self.text = name, path, text
        self.modules, self.done = modules, done   # the list, and {name: exported names} of the sections before this one
        self.tokens, self.comments = scan(text, path)
        self.edits = []      # (start, end, replacement), in text order
        self.exports = []    # (exported name, local name, line), in order of appearance
        self.listed = []     # (local name, line) of every `export { ... }` entry, checked once all declarations are known
        self.removed = []    # (first token, token after) of every `export { ... };`
        self.imported = {}   # local name -> the module it comes from
        self.declared = {}   # top-level name -> keyword

    def refuse(self, code, tok, what):
        raise Refusal(code, self.path, tok.line, what)

    def at(self, i):
        """The i-th token, or an empty one past the end."""
        if i < len(self.tokens):
            return self.tokens[i]
        return Token("end", "", len(self.text), self.tokens[-1].line if self.tokens else 1, 0, True)

    def after_dot(self, i):
        return i > 0 and self.tokens[i - 1].text in (".", "?.")

    def declaration_name(self, i):
        """The name token declared by the keyword at token i, or None."""
        j = i + 1
        if self.tokens[i].text == "function" and self.at(j).text == "*":
            j += 1
        t = self.at(j)
        return t if t.kind == "word" else None

    def starts_statement(self, i):
        """Can token i begin a statement? A new line is not enough after a token that wants an expression."""
        if i == 0:
            return True
        prev = self.tokens[i - 1]
        if prev.text in (";", "}", "export"):
            return True
        if not self.tokens[i].first:
            return False
        if prev.kind == "punct":
            return prev.text in (")", "]", "++", "--")
        return not (prev.kind == "word" and prev.text in _WANTS_EXPRESSION)

    def note_declaration(self, i):
        """Remember a name declared at top level (the first declarator only)."""
        t = self.tokens[i]
        if t.depth != 0 or t.kind != "word" or t.text not in ("const", "let", "var", "function", "class") or self.after_dot(i):
            return
        before_async = t.text == "function" and i and self.tokens[i - 1].text == "async" and self.tokens[i - 1].line == t.line
        if not self.starts_statement(i - 1 if before_async else i):
            return
        name = self.declaration_name(i)
        if name is None:
            return
        if name.text in self.imported:
            self.refuse("COLLISION", name, "`%s` is declared here and also imported from __%s" % (name.text, self.imported[name.text]))
        if self.declared.get(name.text) not in ("let", "var"):   # once seen as mutable, a name stays so
            self.declared[name.text] = t.text

    def check_this(self):
        """Refuse a `this` unless the nearest thing around it that gives `this` a meaning is a class body or a method."""
        open_now, opener_of, class_bodies, wanted = [], {}, set(), []   # wanted: depths of `class` words still without a body
        for i, t in enumerate(self.tokens):
            if t.kind in ("tmpl", "tmplopen") and t.text.startswith("}"):
                open_now.pop()
            elif t.kind == "punct" and t.text in _OPENER_OF:
                opener_of[i] = open_now.pop()
            if t.kind == "word" and t.text == "class" and not self.after_dot(i) and not self.is_key(i):
                wanted.append(t.depth)
            elif t.text == "{" and wanted and wanted[-1] == t.depth:
                wanted.pop()
                class_bodies.add(i)
            elif t.kind == "word" and t.text == "this" and not self.after_dot(i) and not self.is_key(i):
                self.this_is_bound(t, open_now, opener_of, class_bodies)
            if t.kind == "tmplopen" or (t.kind == "punct" and t.text in _OPENER_OF.values()):
                open_now.append(i)

    def is_key(self, i):
        return i > 0 and self.tokens[i - 1].text in ("{", ",") and self.at(i + 1).text == ":"

    def this_is_bound(self, tok, open_now, opener_of, class_bodies):
        for k in reversed(open_now):
            if k in class_bodies:
                return
            if self.tokens[k].text == "(" and self.parameters_of_function(k):
                self.refuse("THIS-OUTSIDE-METHOD", tok, "`this` in the parameters of a plain function")
            if self.tokens[k].text != "{" or k == 0 or self.tokens[k - 1].text != ")":
                continue   # an arrow, a template, brackets or an object literal: `this` is the one outside
            paren = opener_of[k - 1]
            if self.parameters_of_function(paren):
                self.refuse("THIS-OUTSIDE-METHOD", tok, "`this` in a plain function")
            if self.parameters_of_method(paren, k):
                return
        self.refuse("THIS-OUTSIDE-METHOD", tok, "`this` at the module's top level (or in an arrow function or a block there)")

    def parameters_of_function(self, paren):
        """Is the `(` at token `paren` the one of `function (`, `function name(` or `function* name(`?"""
        before = [self.tokens[j].text if j >= 0 else "" for j in (paren - 1, paren - 2, paren - 3)]
        return before[0] == "function" or before[:2] == ["*", "function"] or before[1] == "function" or before[1:] == ["*", "function"]

    def parameters_of_method(self, paren, brace):
        """`name(...) {` with the `{` on the line of the `)`: only a method reads so, once functions and the statements
        that take a parenthesis are set aside. With the `{` on a later line it may be a call followed by a block."""
        if paren == 0 or self.tokens[brace].line != self.tokens[brace - 1].line:
            return False
        name = self.tokens[paren - 1]
        if name.text == "]":
            return True
        return name.kind in ("word", "str", "num") and name.text not in ("if", "for", "while", "switch", "catch", "with", "await")

    def check_removals(self):
        """A removed `export { ... };` must not let the statement before it run on into the one after it."""
        gone = {j for first, after in self.removed for j in range(first, after)}
        for first, after in self.removed:
            before = next((self.tokens[j] for j in range(first - 1, -1, -1) if j not in gone), None)
            then = next((self.tokens[j] for j in range(after, len(self.tokens)) if j not in gone), None)
            if before is not None and then is not None and before.text != ";" and then.text[0] in "([`+-/":
                self.refuse("REMOVAL-JOINS", self.tokens[first],
                            "without this `export { ... };` the line before it, with no `;`, runs on into `%s`" % then.text[0])

    def section(self):
        bundle_names = {"__" + m for m in self.modules}
        for i, t in enumerate(self.tokens):
            if t.kind == "word" and t.text in bundle_names and not self.after_dot(i):
                self.refuse("BUNDLE-NAME", t, "the identifier `%s` is what the bundle calls a module's section" % t.text)
        self.check_this()
        i, other_code = 0, False
        while i < len(self.tokens):
            t = self.tokens[i]
            self.note_declaration(i)
            is_statement_word = (t.kind == "word" and t.text in ("import", "export") and not self.after_dot(i)
                                 and not (t.depth > 0 and self.at(i + 1).text == ":"))
            if not is_statement_word:
                other_code = True
                i += 1
                continue
            if t.text == "import" and self.at(i + 1).text == "(":
                self.refuse("DYNAMIC-IMPORT", t, "`import(...)`")
            if t.text == "import" and self.at(i + 1).text == ".":
                self.refuse("IMPORT-META", t, "`import.meta`")
            if t.depth != 0 or not (i == 0 or t.first or self.tokens[i - 1].text in (";", "}")):
                self.refuse("NOT-AT-TOP-LEVEL", t, "`%s` inside brackets or inside a statement" % t.text)
            if t.text == "import":
                if other_code:
                    self.refuse("LATE-IMPORT", t, "an `import` after other code; the bundle's `const` would not be hoisted")
                i = self.import_statement(i)
            else:
                other_code = True
                i = self.export_statement(i)
        self.check_removals()
        self.check_exports()
        body = self.text
        for start, end, new in reversed(self.edits):
            body = body[:start] + new + body[end:]
        if not body.endswith("\n"):
            body += "\n"
        returned = ", ".join(e if e == local else "%s: %s" % (e, local) for e, local, _line in self.exports)
        return "const __%s = (() => {\n%s\nreturn { %s };\n})();\n" % (self.name, body, returned)

    def check_exports(self):
        for local, line in self.listed:
            kind = self.declared.get(local)
            if kind in ("let", "var"):
                raise Refusal("MUTABLE-EXPORT", self.path, line, "`export { %s }` names a `%s`" % (local, kind))
            if kind is None and local not in self.imported:
                raise Refusal("UNDECLARED-EXPORT", self.path, line,
                              "`export { %s }`: no top-level const, function, class or import of that name" % local)
        seen = set()
        for exported, _local, line in self.exports:
            if exported in seen:
                raise Refusal("DUPLICATE-EXPORT", self.path, line, "`%s` is exported twice" % exported)
            seen.add(exported)
        if not self.exports:
            raise Refusal("NO-EXPORT", self.path, 0, "the module exports nothing")

    def name_list(self, i, code, what):
        """`{ a, b as c, }` from the `{` at token i: ([(name token, alias token)], index after the `}`)."""
        pairs, j = [], i + 1
        while self.at(j).text != "}":
            name = self.at(j)
            if name.kind != "word":
                self.refuse(code, name, "%s: expected a name, found `%s`" % (what, name.text))
            alias, j = name, j + 1
            if self.at(j).text == "as":
                alias = self.at(j + 1)
                if alias.kind != "word":
                    self.refuse(code, alias, "%s: expected a name after `as`, found `%s`" % (what, alias.text))
                j += 2
            pairs.append((name, alias))
            if self.at(j).text == ",":
                j += 1
            elif self.at(j).text != "}":
                self.refuse(code, self.at(j), "%s: expected `,` or `}`, found `%s`" % (what, self.at(j).text))
        if not pairs:
            self.refuse(code, self.at(i), "%s: an empty list" % what)
        return pairs, j + 1

    def no_comment_in(self, first, last):
        for start, _end in self.comments:
            if first.start <= start < last.end:
                self.refuse("COMMENT-IN-STATEMENT", first, "a comment inside an `%s` statement that is rewritten whole" % first.text)

    def import_statement(self, i):
        kw, nxt = self.tokens[i], self.at(i + 1)
        if nxt.kind == "str":
            self.refuse("SIDE-EFFECT-IMPORT", kw, "`import %s`" % nxt.text)
        if nxt.text == "*":
            self.refuse("NAMESPACE-IMPORT", kw, "`import * as ...`")
        if nxt.kind == "word":
            self.refuse("DEFAULT-IMPORT", kw, "`import %s ...`" % nxt.text)
        if nxt.text != "{":
            self.refuse("IMPORT-SYNTAX", kw, "`import` followed by `%s`" % nxt.text)
        pairs, j = self.name_list(i + 1, "IMPORT-SYNTAX", "import list")
        spec = self.at(j + 1)
        if self.at(j).text != "from" or spec.kind != "str":
            self.refuse("IMPORT-SYNTAX", kw, "an import list not followed by `from \"...\"`")
        semi = self.at(j + 2)
        if semi.text in ("with", "assert"):
            self.refuse("IMPORT-ATTRIBUTES", kw, "`%s {...}` after the module name" % semi.text)
        if semi.text != ";":
            self.refuse("NO-SEMICOLON", kw, "an `import` that does not end with `;`")
        self.no_comment_in(kw, semi)
        m = _SPECIFIER.fullmatch(spec.text)
        if not m:
            self.refuse("SPECIFIER", kw, "import from %s; only \"./NAME.js\" is supported" % spec.text)
        dep = m.group(2)
        if dep not in self.modules:
            self.refuse("UNLISTED-IMPORT", kw, "import from %s, which is not in the module list" % spec.text)
        if dep not in self.done:
            self.refuse("LATER-IMPORT", kw, "import from %s, which is not listed before %s" % (spec.text, self.name))
        bound = []
        for name, alias in pairs:
            if name.text == "default":
                self.refuse("DEFAULT-IMPORT", name, "`default` in an import list")
            if name.text not in self.done[dep]:
                self.refuse("NOT-EXPORTED", name, "%s does not export `%s`" % (spec.text, name.text))
            if alias.text in self.imported:
                self.refuse("COLLISION", alias, "`%s` is imported from __%s and again from __%s" % (alias.text, self.imported[alias.text], dep))
            self.imported[alias.text] = dep
            bound.append(name.text if name.text == alias.text else "%s: %s" % (name.text, alias.text))
        self.edits.append((kw.start, semi.end, "const { %s } = __%s;" % (", ".join(bound), dep)))
        return j + 3

    def export_statement(self, i):
        kw, nxt = self.tokens[i], self.at(i + 1)
        if nxt.text == "default":
            self.refuse("DEFAULT-EXPORT", kw, "`export default`")
        if nxt.text == "*":
            self.refuse("STAR-EXPORT", kw, "`export * ...`")
        if nxt.text == "{":
            return self.export_list(i)
        gap = self.text[kw.end:nxt.start]
        if not gap or gap.strip(" \t"):
            self.refuse("EXPORT-SYNTAX", kw, "`export` and its declaration must be on one line with only spaces between")
        if nxt.text in ("let", "var"):
            self.refuse("MUTABLE-EXPORT", kw, "`export %s`" % nxt.text)
        j = i + 1
        if nxt.text == "async" and self.at(j + 1).text == "function" and self.at(j + 1).line == nxt.line:
            j += 1
        what = self.at(j).text
        if what == "const" and self.at(j + 1).text in ("{", "["):
            self.refuse("DESTRUCTURE-EXPORT", kw, "`export const` with a destructuring pattern")
        name = self.declaration_name(j) if what in ("const", "function", "class") else None
        if name is None:
            self.refuse("EXPORT-SYNTAX", kw, "unsupported form `export %s ...`" % nxt.text)
        if what == "const":
            self.one_declarator(i, j + 2)
        self.exports.append((name.text, name.text, kw.line))
        self.edits.append((kw.start, nxt.start, ""))
        return i + 1

    def one_declarator(self, i, j):
        """From the token after the name: `= ...;` with no further declarator."""
        kw = self.tokens[i]
        if self.at(j).text != "=":
            self.refuse("EXPORT-SYNTAX", kw, "`export const NAME` not followed by `=`")
        while True:
            t = self.at(j)
            if t.kind == "end" or (t.depth == 0 and t.text in ("import", "export") and not self.after_dot(j)):
                self.refuse("NO-SEMICOLON", kw, "an `export const` that does not end with `;`")
            if t.depth == 0 and t.text == ";":
                return
            if t.depth == 0 and t.text == ",":
                self.refuse("MULTI-DECLARATOR", kw, "`export const` with more than one declarator")
            j += 1

    def export_list(self, i):
        kw = self.tokens[i]
        pairs, j = self.name_list(i + 1, "EXPORT-SYNTAX", "export list")
        semi = self.at(j)
        if semi.text == "from":
            self.refuse("REEXPORT-FROM", kw, "`export { ... } from ...`")
        if semi.text != ";":
            self.refuse("NO-SEMICOLON", kw, "an `export { ... }` that does not end with `;`")
        self.no_comment_in(kw, semi)
        for local, exported in pairs:
            if exported.text == "default":
                self.refuse("DEFAULT-EXPORT", exported, "`export { %s as default }`" % local.text)
            self.exports.append((exported.text, local.text, exported.line))
            self.listed.append((local.text, local.line))
        start, end = kw.start, semi.end
        line_start = self.text.rfind("\n", 0, start) + 1
        line_end = self.text.find("\n", end)
        line_end = len(self.text) if line_end < 0 else line_end
        if not self.text[line_start:start].strip() and not self.text[end:line_end].strip():
            start, end = line_start, min(line_end + 1, len(self.text))   # the statement stands alone: its lines go
        self.edits.append((start, end, ""))
        self.removed.append((i, j + 1))
        return j + 1


def assemble(src_dir, modules):
    """[(module file, its section)] in list order, or Refusal. NOT what may be written: see bundle(). Only HIST calls
    this besides bundle()."""
    if not modules:
        raise Refusal("MODULE-LIST", src_dir, 0, "the module list is empty")
    paths = {}
    for m in modules:
        path = os.path.join(src_dir, m + ".js")
        if not re.fullmatch(r"[A-Za-z0-9_$]+", m):
            raise Refusal("MODULE-LIST", path, 0, "the module name %r cannot follow `__` in an identifier" % m)
        if m in paths:
            raise Refusal("MODULE-LIST", path, 0, "the module `%s` is listed twice" % m)
        paths[m] = path
    for m in modules:
        if not os.path.isfile(paths[m]):
            raise Refusal("MISSING-MODULE", paths[m], 0, "the module `%s` is listed but its file is missing" % m)
    sections, done = [], {}
    for m in modules:
        module = Module(m, paths[m], read_module(paths[m]), modules, done)
        sections.append((paths[m], module.section()))
        done[m] = {exported for exported, _local, _line in module.exports}
    return sections


def join(sections):
    return (HEADER + "\n" + "".join(section for _path, section in sections)).encode("utf-8")


def make_strict(section):
    """The section with STRICT as the first statement of its function. Never at the top of the file: there it would
    also govern whatever script a page puts after this one."""
    opening, rest = section.split("\n", 1)
    return "%s\n%s\n%s" % (opening, STRICT, rest)


def bundle(src_dir, modules):
    """The bundle as bytes, as it may be written, or Refusal. The command line writes nothing but what this returns."""
    sections = assemble(src_dir, modules)
    for path, section in sections:
        if NOT_IN_OUTPUT in section:
            # the line in the module's file, which a rewritten statement above it can make differ from the output's
            lines = enumerate(read_module(path).split("\n"), 1)
            line = next((number for number, text in lines if NOT_IN_OUTPUT in text), 0)
            raise Refusal("NAME-IN-OUTPUT", path, line, "the bundle would hold the name `%s`" % NOT_IN_OUTPUT)
    return join([(path, make_strict(section)) for path, section in sections])


# --- the self-test. Expected values are literals, never computed by the code under test. ---

def _plant(base, files):
    d = tempfile.mkdtemp(prefix="p-", dir=base)
    for name, text in files.items():
        with open(os.path.join(d, name + ".js"), "wb") as f:
            f.write(text if isinstance(text, bytes) else text.encode("utf-8"))
    return d


_H = "/* modules.js: the Reader's Desk modules of riemann-explained, bundled as one script by tools/bundle_modules.py; do not edit by hand. */\n"
_DEP = "export const A = 1;\nexport const B = 2;\n"

# Exact output cases: id -> (files, module list, the whole expected bundle)
EXACT = {
    "OUT-BASIC": (
        {"one": "/* one */\nexport const A = 1;\n\nconst hidden = 2;\nexport function f() {\n  return hidden;\n}\n",
         "two": "/* two */\nimport { A, f } from \"./one.js\";\n\nexport class C {}\nexport async function g() { await f(); return A; }\n"},
        ["one", "two"],
        _H + "const __one = (() => {\n/* one */\nconst A = 1;\n\nconst hidden = 2;\nfunction f() {\n  return hidden;\n}\n\nreturn { A, f };\n})();\n"
        "const __two = (() => {\n/* two */\nconst { A, f } = __one;\n\nclass C {}\nasync function g() { await f(); return A; }\n\nreturn { C, g };\n})();\n"),
    "OUT-ORDER-IS-DATA": (
        {"y": "export const Y = 1;\n", "x": "export const X = 1;\n"},
        ["y", "x"],
        _H + "const __y = (() => {\nconst Y = 1;\n\nreturn { Y };\n})();\nconst __x = (() => {\nconst X = 1;\n\nreturn { X };\n})();\n"),
    "OUT-ALIAS-MULTILINE": (
        {"dep": _DEP, "use": "import {\n  A as first,\n  B,\n} from './dep.js'; // why\nexport const C = first + B;\n"},
        ["dep", "use"],
        _H + "const __dep = (() => {\nconst A = 1;\nconst B = 2;\n\nreturn { A, B };\n})();\n"
        "const __use = (() => {\nconst { A: first, B } = __dep; // why\nconst C = first + B;\n\nreturn { C };\n})();\n"),
    "OUT-EXPORT-LIST": (
        {"m": "export const Z = 0;\nfunction parse() {}\nconst K = 1;\nexport { parse as parseRecord, K };\nexport function* last() {}\n"},
        ["m"],
        _H + "const __m = (() => {\nconst Z = 0;\nfunction parse() {}\nconst K = 1;\nfunction* last() {}\n\nreturn { Z, parseRecord: parse, K, last };\n})();\n"),
    "OUT-FINAL-NEWLINE": (
        {"m": "export const A = 1; // no newline after this"},
        ["m"],
        _H + "const __m = (() => {\nconst A = 1; // no newline after this\n\nreturn { A };\n})();\n"),
}

# Text that only LOOKS like an import or export: left byte for byte. The one real export is `Q`.
_DECOYS = ("/* export default 1;\nimport x from \"y\"; */\n"
           "// export * from \"./z.js\";\n"
           "const s = \"export let a = 1;\" + 'import(\"q\") \\' export';\n"
           "const t = `\nexport default ${ \"}\" + `inner ${ {a: 1}.a } export var` } import.meta\n`;\n"
           "const r = /[\"'`/{]export\\/ import(/g;\n"
           "const half = (s.length) / 2; const q = s.length / 2; // ' unbalanced in a comment {\n"
           "const o = { import: 1, export: 2 }; o.import = o.export;\n"
           "function k(v) { return /\\}\"/.test(v); }\n"
           "let i = 0; i++ / 2;\n")
EXACT["OUT-DECOYS"] = (
    {"m": _DECOYS + "export const Q = 1;\n"},
    ["m"],
    _H + "const __m = (() => {\n" + _DECOYS + "const Q = 1;\n\nreturn { Q };\n})();\n")


# `/` after a property named like a keyword is division. Read as a regular expression, it would not close.
_PROPERTY_SLASH = "const o = { in: 4, return: 6 };\nconst half = o.in / 2; const s = \"a/b\";\nconst third = o?.return / 3; const u = \"c/d\";\n"
EXACT["OUT-KEYWORD-PROPERTY"] = (
    {"m": _PROPERTY_SLASH + "export const Q = 1;\n"},
    ["m"],
    _H + "const __m = (() => {\n" + _PROPERTY_SLASH + "const Q = 1;\n\nreturn { Q };\n})();\n")


def _use(line, head=""):
    return {"dep": _DEP, "m": head + line + "\nexport const OK = 1;\n"}


def _own(line, head=""):
    return {"m": "export const OK = 1;\n" + head + line + "\n"}


_DM = ["dep", "m"]
_IMP = "import { A } from \"./dep.js\";"
# Refusals: id -> (code, files, list, refused file, refused line, control files, control list, text the control's bundle holds)
REFUSALS = {
    # The one string a written bundle may not hold: the team member's name "Kepler". It sits below a two-line import,
    # so the module's line (4) is not the output's. The control keeps a numbered parenthesis without the name.
    "NAME-IN-OUTPUT": ("NAME-IN-OUTPUT", {"dep": _DEP, "m": "import {\n  A } from \"./dep.js\";\n\n// why (Kepler 12)\nexport const OK = A;\n"},
                       _DM, "m.js", 4, {"dep": _DEP, "m": "import {\n  A } from \"./dep.js\";\n\n// why (see 12, 34)\nexport const OK = A;\n"},
                       _DM, "// why (see 12, 34)\n"),
    "UNLISTED": ("UNLISTED-IMPORT", _use(_IMP), ["m"], "m.js", 1, _use(_IMP), _DM, "const { A } = __dep;"),
    "LATER": ("LATER-IMPORT", _use(_IMP), ["m", "dep"], "m.js", 1, _use(_IMP), _DM, "const { A } = __dep;"),
    "SELF": ("LATER-IMPORT", _use("import { OK } from \"./m.js\";"), ["m"], "m.js", 1, _use(_IMP), _DM, "const { A } = __dep;"),
    "MISSING": ("MISSING-MODULE", {"dep": _DEP}, ["dep", "gone"], "gone.js", 0, {"dep": _DEP, "gone": _DEP}, ["dep", "gone"], "const __gone"),
    "LIST-TWICE": ("MODULE-LIST", {"dep": _DEP}, ["dep", "dep"], "dep.js", 0, {"dep": _DEP}, ["dep"], "const __dep"),
    "LIST-NAME": ("MODULE-LIST", {"a-b": _DEP}, ["a-b"], "a-b.js", 0, {"a_b": _DEP}, ["a_b"], "const __a_b"),
    "NOT-EXPORTED": ("NOT-EXPORTED", _use("import { A, nope } from \"./dep.js\";"), _DM, "m.js", 1,
                     _use("import { B as nope } from \"./dep.js\";"), _DM, "const { B: nope } = __dep;"),
    "COLLIDE-TWO-DEPS": ("COLLISION", {"d1": _DEP, "d2": _DEP, "m": "import { A } from \"./d1.js\";\nimport { A } from \"./d2.js\";\nexport const OK = 1;\n"},
                         ["d1", "d2", "m"], "m.js", 2,
                         {"d1": _DEP, "d2": _DEP, "m": "import { A } from \"./d1.js\";\nimport { A as A2 } from \"./d2.js\";\nexport const OK = 1;\n"},
                         ["d1", "d2", "m"], "const { A: A2 } = __d2;"),
    "COLLIDE-OWN": ("COLLISION", _use(_IMP, "") | {"m": _IMP + "\nconst A = 3;\nexport const OK = A;\n"}, _DM, "m.js", 2,
                    {"dep": _DEP, "m": _IMP + "\nconst o = { A: 3 };\nexport const OK = A;\n"}, _DM, "const o = { A: 3 };"),
    "BUNDLE-NAME": ("BUNDLE-NAME", _use("const __dep = 1;"), _DM, "m.js", 1, _use("const __depth = 1, s = \"__dep\"; // __dep"), _DM, "__depth"),
    "DEFAULT-IMPORT": ("DEFAULT-IMPORT", _use("import D from \"./dep.js\";"), _DM, "m.js", 1, _use(_IMP), _DM, "const { A } = __dep;"),
    "MIXED-IMPORT": ("DEFAULT-IMPORT", _use("import D, { A } from \"./dep.js\";"), _DM, "m.js", 1, _use(_IMP), _DM, "const { A } = __dep;"),
    "NAMED-DEFAULT": ("DEFAULT-IMPORT", _use("import { default as D } from \"./dep.js\";"), _DM, "m.js", 1, _use(_IMP), _DM, "const { A } = __dep;"),
    "NAMESPACE-IMPORT": ("NAMESPACE-IMPORT", _use("import * as ns from \"./dep.js\";"), _DM, "m.js", 1, _use(_IMP), _DM, "const { A } = __dep;"),
    "SIDE-EFFECT": ("SIDE-EFFECT-IMPORT", _use("import \"./dep.js\";"), _DM, "m.js", 1, _use(_IMP), _DM, "const { A } = __dep;"),
    "DYNAMIC": ("DYNAMIC-IMPORT", _own("function f() {\n  return import(\"./x.js\");\n}"), ["m"], "m.js", 3,
                _own("const f = (o) => o.import(\"./x.js\");"), ["m"], "o.import("),
    "DYNAMIC-IN-TEMPLATE": ("DYNAMIC-IMPORT", _own("const s = `a ${ import(\"./x.js\") }`;"), ["m"], "m.js", 2,
                            _own("const s = `a import(\"./x.js\")`;"), ["m"], "`a import("),
    "IMPORT-META": ("IMPORT-META", _own("const u = import.meta.url;"), ["m"], "m.js", 2, _own("const u = \"import.meta.url\";"), ["m"], "import.meta.url"),
    "ATTRIBUTES": ("IMPORT-ATTRIBUTES", _use("import { A } from \"./dep.js\" with { type: \"json\" };"), _DM, "m.js", 1, _use(_IMP), _DM, "= __dep;"),
    "SPECIFIER-BARE": ("SPECIFIER", _use("import { A } from \"dep\";"), _DM, "m.js", 1, _use(_IMP), _DM, "= __dep;"),
    "SPECIFIER-UP": ("SPECIFIER", _use("import { A } from \"../other/dep.js\";"), _DM, "m.js", 1, _use("import { A } from './dep.js';"), _DM, "= __dep;"),
    "LATE-IMPORT": ("LATE-IMPORT", _use(_IMP, "const early = () => A;\n"), _DM, "m.js", 2, _use(_IMP, "/* a comment first */\n"), _DM, "= __dep;"),
    "IMPORT-EMPTY": ("IMPORT-SYNTAX", _use("import {} from \"./dep.js\";"), _DM, "m.js", 1, _use(_IMP), _DM, "= __dep;"),
    "IMPORT-QUOTED": ("IMPORT-SYNTAX", _use("import { \"A\" as a } from \"./dep.js\";"), _DM, "m.js", 1, _use(_IMP), _DM, "= __dep;"),
    "IMPORT-NO-SEMI": ("NO-SEMICOLON", _use("import { A } from \"./dep.js\""), _DM, "m.js", 1, _use(_IMP), _DM, "= __dep;"),
    "IMPORT-COMMENT": ("COMMENT-IN-STATEMENT", _use("import {\n  A, // the first\n} from \"./dep.js\";"), _DM, "m.js", 1,
                       _use("import {\n  A,\n} from \"./dep.js\"; // the first"), _DM, "const { A } = __dep; // the first"),
    "EXPORT-COMMENT": ("COMMENT-IN-STATEMENT", _own("export {\n  OK as a, // why\n};"), ["m"], "m.js", 2,
                       _own("export {\n  OK as a,\n}; // why"), ["m"], "// why\n\nreturn { OK, a: OK };"),
    "EXPORT-DEFAULT": ("DEFAULT-EXPORT", _own("export default function f() {}"), ["m"], "m.js", 2, _own("export function f() {}"), ["m"], "return { OK, f };"),
    "EXPORT-AS-DEFAULT": ("DEFAULT-EXPORT", _own("export { OK as default };"), ["m"], "m.js", 2, _own("export { OK as other };"), ["m"], "other: OK"),
    "EXPORT-STAR": ("STAR-EXPORT", _own("export * from \"./dep.js\";"), ["m"], "m.js", 2, _own("const x = 2 * 3;"), ["m"], "2 * 3"),
    "EXPORT-STAR-AS": ("STAR-EXPORT", _own("export * as ns from \"./dep.js\";"), ["m"], "m.js", 2, _own("const ns = 1;"), ["m"], "const ns"),
    "REEXPORT-FROM": ("REEXPORT-FROM", {"dep": _DEP, "m": "export { A } from \"./dep.js\";\n"}, _DM, "m.js", 1,
                      {"dep": _DEP, "m": _IMP + "\nexport { A };\n"}, _DM, "return { A };\n})();\n"),
    "EXPORT-LET": ("MUTABLE-EXPORT", _own("export let n = 0;"), ["m"], "m.js", 2, _own("let n = 0;"), ["m"], "let n = 0;"),
    "EXPORT-VAR": ("MUTABLE-EXPORT", _own("export var n = 0;"), ["m"], "m.js", 2, _own("export const n = 0;"), ["m"], "return { OK, n };"),
    "LIST-OF-LET": ("MUTABLE-EXPORT", _own("export { n };", "let n = 0;\n"), ["m"], "m.js", 3, _own("export { n };", "const n = 0;\n"), ["m"], "return { OK, n };"),
    "LIST-OF-VAR": ("MUTABLE-EXPORT", _own("export { n };", "var n = 0;\n"), ["m"], "m.js", 3,
                    _own("export { n };", "function n() {}\n"), ["m"], "return { OK, n };"),
    # a later line that reads like a declaration of the same name must not make the recorded `let` forgotten
    "LET-KEPT": ("MUTABLE-EXPORT", _own("export { n };", "let n = 0;\nif (OK)\nfunction n() {}\n"), ["m"], "m.js", 5,
                 _own("export { n };", "const n = 0;\nfunction f() { f();\n  let n = 2; }\n"), ["m"], "return { OK, n };"),
    "LET-THEN-NAMED-EXPRESSION": ("MUTABLE-EXPORT", _own("export { n };", "let n = 0;\nconst held =\nfunction n() {};\n"), ["m"], "m.js", 5,
                                  _own("export { n };", "const n = 0;\nconst held =\nfunction n() {};\n"), ["m"], "return { OK, n };"),
    # `n` is a later declarator, which is not recorded, so a function EXPRESSION of that name must not count
    "LATER-LET-THEN-EXPRESSION": ("UNDECLARED-EXPORT", _own("export { n };", "let a, n = 0;\nconst held =\nfunction n() {};\n"), ["m"], "m.js", 5,
                                  _own("export { n };", "const a = 0\nfunction n() {}\n"), ["m"], "return { OK, n };"),
    "LATER-LET-THEN-ASYNC-EXPRESSION": ("UNDECLARED-EXPORT", _own("export { n };", "let a, n = 0;\nconst held = async function n() {};\n"),
                                        ["m"], "m.js", 4, _own("export { n };", "const a = 0;\nasync function n() {}\n"), ["m"], "return { OK, n };"),
    # (after a `;`, so that the line reads as a statement and only its depth says it is not the module's)
    "UNDECLARED-NESTED": ("UNDECLARED-EXPORT", _own("export { ghost };", "function f() { f();\n  const ghost = 2; }\n"), ["m"], "m.js", 4,
                          _own("export { ghost };", "function f() {\n}\nconst ghost = 2;\n"), ["m"], "return { OK, ghost };"),
    "UNDECLARED-EXPRESSION": ("UNDECLARED-EXPORT", _own("export { ghost };", "const held = function ghost() {};\n"), ["m"], "m.js", 3,
                              _own("export { ghost };", "const held = 1; function ghost() {}\n"), ["m"], "return { OK, ghost };"),
    "ASYNC-LINEBREAK": ("EXPORT-SYNTAX", _own("export async\nfunction f() {}"), ["m"], "m.js", 2,
                        _own("export async function f() {}"), ["m"], "return { OK, f };"),
    # removing a list must not join the line before it to the line after it
    "JOIN-PAREN": ("REMOVAL-JOINS", _own("export { f };\n(function () {})();", "const f = () => OK\n"), ["m"], "m.js", 3,
                   _own("export { f };\n(function () {})();", "const f = () => OK;\n"), ["m"], "const f = () => OK;\n(function"),
    "JOIN-BRACKET": ("REMOVAL-JOINS", _own("export { f };\n[1].length;", "const f = OK\n"), ["m"], "m.js", 3,
                     _own("export { f };\nuse([1]);", "const f = OK\n"), ["m"], "const f = OK\nuse"),
    "JOIN-TEMPLATE": ("REMOVAL-JOINS", _own("export { f };\n`x`.trim();", "const f = OK\n"), ["m"], "m.js", 3,
                      _own("export { f };\n'x'.trim();", "const f = OK\n"), ["m"], "const f = OK\n'x'"),
    "JOIN-PLUS": ("REMOVAL-JOINS", _own("export { f };\n+f;", "const f = OK\n"), ["m"], "m.js", 3,
                  _own("export { f };\n!f;", "const f = OK\n"), ["m"], "!f;"),
    "JOIN-MINUS": ("REMOVAL-JOINS", _own("export { f };\n-f;", "const f = OK\n"), ["m"], "m.js", 3,
                   _own("export { f };\n-f;", "const f = OK;\n"), ["m"], "const f = OK;\n-f;"),
    "JOIN-SLASH": ("REMOVAL-JOINS", _own("export { f };\n/x/.test(\"x\");", "const f = {}\n"), ["m"], "m.js", 3,
                   _own("export { f };\n// x", "const f = {}\n"), ["m"], "const f = {}\n// x"),
    # the `;` of a list that is itself removed protects nothing
    "JOIN-TWO-LISTS": ("REMOVAL-JOINS", _own("export { f };\nexport { f as g };\n[1].length;", "const f = OK\n"), ["m"], "m.js", 3,
                       _own("export { f };\nexport { f as g };", "function f() {}\n"), ["m"], "return { OK, f, g: f };"),
    # `this` outside a class body or a method
    "THIS-TOP": ("THIS-OUTSIDE-METHOD", _own("const g = this;"), ["m"], "m.js", 2,
                 _own("const o = { this: 1 }; const g = o.this + \"this\"; // this `this`"), ["m"], "o.this"),
    "THIS-ARROW": ("THIS-OUTSIDE-METHOD", _own("const f = () => this;"), ["m"], "m.js", 2,
                   _own("class C { f = () => this; }"), ["m"], "f = () => this;"),
    "THIS-ARROW-BLOCK": ("THIS-OUTSIDE-METHOD", _own("const f = () => {\n  return this;\n};"), ["m"], "m.js", 3,
                         _own("class C {\n  m(a = this.d) {\n    return () => {\n      return this;\n    };\n  }\n}"), ["m"], "return this;"),
    "THIS-FUNCTION": ("THIS-OUTSIDE-METHOD", _own("function f() {\n  return this;\n}"), ["m"], "m.js", 3,
                      _own("const o = {\n  a: 1,\n  f() {\n    return this.a;\n  },\n  get b() { return this.a; },\n};"), ["m"], "return this.a;"),
    "THIS-FUNCTION-IN-METHOD": ("THIS-OUTSIDE-METHOD", _own("class C {\n  m() {\n    return function* named() { return this; };\n  }\n}"),
                                ["m"], "m.js", 4, _own("class C extends mix(Object) {\n  *m() {\n    return [this];\n  }\n  async [Symbol.for(\"k\")]() { return this; }\n}"),
                                ["m"], "*m() {"),
    "THIS-PARAMETER": ("THIS-OUTSIDE-METHOD", _own("function f(a = this) {}"), ["m"], "m.js", 2,
                       _own("class C { constructor(a) { super(a); this.a = `${this.b}`; } }"), ["m"], "`${this.b}`"),
    "THIS-TEMPLATE": ("THIS-OUTSIDE-METHOD", _own("const s = `a ${ this } b`;"), ["m"], "m.js", 2,
                      _own("const s = `a this ${ OK } this`;"), ["m"], "`a this"),
    "THIS-CONTROL-BLOCK": ("THIS-OUTSIDE-METHOD", _own("if (OK) {\n  this.x = 1;\n}"), ["m"], "m.js", 3,
                           _own("class C {\n  m(a) {\n    if (a) {\n      this.x = a ? this : null;\n    }\n  }\n}"), ["m"], "a ? this : null"),
    "THIS-FOR-AWAIT": ("THIS-OUTSIDE-METHOD", _own("async function f(a) {\n  for await (const x of a) {\n    this.x = x;\n  }\n}"),
                       ["m"], "m.js", 4, _own("class C { async f(a) { for await (const x of a) { this.x = x; } } }"), ["m"], "for await"),
    "THIS-BLOCK-AFTER-CALL": ("THIS-OUTSIDE-METHOD", _own("OK.toString()\n{\n  this.x = 1;\n}"), ["m"], "m.js", 4,
                              _own("class C { static { this.x = 1; } }"), ["m"], "static { this.x = 1; }"),
    "DESTRUCTURE": ("DESTRUCTURE-EXPORT", _own("export const { a, b } = OK;"), ["m"], "m.js", 2, _own("const { a, b } = OK;"), ["m"], "const { a, b }"),
    "DESTRUCTURE-ARRAY": ("DESTRUCTURE-EXPORT", _own("export const [a] = [1];"), ["m"], "m.js", 2, _own("export const a = [1];"), ["m"], "return { OK, a };"),
    "MULTI-DECL": ("MULTI-DECLARATOR", _own("export const a = f(1, 2),\n  b = 2;"), ["m"], "m.js", 2,
                   _own("export const a = f(1, 2) + [3, 4].length + /a{1,2}/.source + \",\";"), ["m"], "return { OK, a };"),
    "CONST-NO-SEMI": ("NO-SEMICOLON", _own("export const a = 1\nexport const b = 2;"), ["m"], "m.js", 2,
                      _own("export const a = 1;\nexport const b = 2;"), ["m"], "return { OK, a, b };"),
    "LIST-NO-SEMI": ("NO-SEMICOLON", _own("export { OK as o }"), ["m"], "m.js", 2, _own("export { OK as o };"), ["m"], "o: OK"),
    "UNDECLARED": ("UNDECLARED-EXPORT", _own("export { ghost };", "const o = { ghost: 1 }; function f() { const ghost = 2; }\n"), ["m"], "m.js", 3,
                   _own("export { ghost };", "async function ghost() {}\n"), ["m"], "return { OK, ghost };"),
    "DUPLICATE": ("DUPLICATE-EXPORT", _own("export { OK };"), ["m"], "m.js", 2, _own("export { OK as again };"), ["m"], "again: OK"),
    "EXPORT-OTHER": ("EXPORT-SYNTAX", _own("export enum E {}"), ["m"], "m.js", 2, _own("export class E {}"), ["m"], "return { OK, E };"),
    "EXPORT-LINEBREAK": ("EXPORT-SYNTAX", _own("export\nconst a = 1;"), ["m"], "m.js", 2, _own("export const a = 1;"), ["m"], "return { OK, a };"),
    "NO-EXPORT": ("NO-EXPORT", {"m": "const a = 1;\n"}, ["m"], "m.js", 0, {"m": "export const a = 1;\n"}, ["m"], "return { a };"),
    "NESTED": ("NOT-AT-TOP-LEVEL", _own("if (OK) {\n  export const a = 1;\n}"), ["m"], "m.js", 3, _own("export const a = 1;"), ["m"], "return { OK, a };"),
    "MID-STATEMENT": ("NOT-AT-TOP-LEVEL", _own("const z = export const a = 1;"), ["m"], "m.js", 2,
                      _own("const z = 1; export const a = 1;"), ["m"], "const z = 1; const a = 1;"),
    "LEX-STRING": ("LEX", _own("const s = \"open;"), ["m"], "m.js", 2, _own("const s = \"open\\\nstill\";"), ["m"], "still"),
    "LEX-COMMENT": ("LEX", _own("/* open"), ["m"], "m.js", 2, _own("/* shut */"), ["m"], "shut"),
    "LEX-TEMPLATE": ("LEX", _own("const s = `open ${ OK }"), ["m"], "m.js", 2, _own("const s = `shut ${ OK }`;"), ["m"], "shut"),
    "LEX-BRACKET": ("LEX", _own("function f() {"), ["m"], "m.js", 2, _own("function f() {}"), ["m"], "function f() {}"),
    "LEX-MISMATCH": ("LEX", _own("const a = (1];"), ["m"], "m.js", 2, _own("const a = [(1)];"), ["m"], "[(1)]"),
    "LEX-BACKSLASH": ("LEX", _own("\\u0065xport const a = 1;"), ["m"], "m.js", 2, _own("const a = \"\\u0065\";"), ["m"], "u0065"),
    "ENC-CR": ("ENCODING", {"m": "export const a = 1;\r\n"}, ["m"], "m.js", 1, {"m": "export const a = \"\\r\";\n"}, ["m"], "return { a };"),
    "ENC-BOM": ("ENCODING", {"m": b"\xef\xbb\xbfexport const a = 1;\n"}, ["m"], "m.js", 1, {"m": "export const a = \"\u00e9\";\n"}, ["m"], "\u00e9"),
    "ENC-UTF8": ("ENCODING", {"m": b"export const a = 1;\n// \xff\n"}, ["m"], "m.js", 2, {"m": "export const a = 1;\n"}, ["m"], "return { a };"),
    "ENC-HASHBANG": ("ENCODING", {"m": "#!/usr/bin/env node\nexport const a = 1;\n"}, ["m"], "m.js", 1,
                     {"m": "export class a { #x = 1; }\n"}, ["m"], "#x = 1"),
}


def case_exact(base, cid):
    files, mods, want = EXACT[cid]
    got = join(assemble(_plant(base, files), mods))   # the rewrites; what is written is OUT-STRICT's business
    if got != want.encode("utf-8"):
        return "output differs: %r" % got.decode("utf-8", "replace")
    return None


def case_strict_lines(base):
    """What is written: the assembly plus one directive as the first statement of each section, and nowhere else."""
    d = _plant(base, {"one": "/* one */\nexport const A = 1;\n", "two": "import { A } from \"./one.js\";\nexport const B = A;\n"})
    written = bundle(d, ["one", "two"])
    want = _H + ("const __one = (() => {\n\"use strict\";\n/* one */\nconst A = 1;\n\nreturn { A };\n})();\n"
                 "const __two = (() => {\n\"use strict\";\nconst { A } = __one;\nconst B = A;\n\nreturn { B };\n})();\n")
    if written != want.encode("utf-8"):
        return "the written bytes differ: %r" % written.decode("utf-8", "replace")
    lines = written.split(b"\n")
    at = [i for i, text in enumerate(lines) if text == b"\"use strict\";"]
    if len(at) != 2 or any(not (lines[i - 1].startswith(b"const __") and lines[i - 1].endswith(b" = (() => {")) for i in at):
        return "the directive is not exactly the first statement of each section: lines %r" % at
    if b"\n".join(text for i, text in enumerate(lines) if i not in at) != join(assemble(d, ["one", "two"])):
        return "without those lines the written bytes are not the assembly"
    return None


# A write that a sloppy script drops without a word. (`push` on a frozen array throws in either mode, so it shows nothing.)
_FROZEN = ("const LOG = Object.freeze([\"old\"]);\nexport function save(note) {\n  try { LOG[0] = note; } catch (_e) { return \"failed\"; }\n"
           "  return \"saved\";\n}\n")


def strict_node_case(base):
    """(status, text). Runs the written bundle and, as the control, the assembly without the directive."""
    node = shutil.which("node")
    if node is None:
        return "SKIP", "NOT CHECKED: `node` is not on PATH; run --selftest where it is"
    d = _plant(base, {"m": _FROZEN})
    for what, data, want in (("written", bundle(d, ["m"]), "failed"), ("assembly", join(assemble(d, ["m"])), "saved")):
        try:
            pr = subprocess.run([node, "-"], input=data + b"process.stdout.write(__m.save(\"new\"));\n", capture_output=True,
                                cwd=base, timeout=60)
        except (OSError, subprocess.TimeoutExpired) as e:
            return "FAIL", "node did not run: %s" % e
        if pr.returncode != 0 or pr.stdout.decode("utf-8", "replace") != want:
            return "FAIL", "the %s bundle: exit %d, printed %r, wanted %r; %r" % (what, pr.returncode, pr.stdout, want, pr.stderr[-300:])
    return "ok", "a dropped write fails in the written bundle and passes unseen in the assembly"


def case_refusal(base, cid):
    code, files, mods, fname, line = REFUSALS[cid][:5]
    d = _plant(base, files)
    try:
        bundle(d, mods)
    except Refusal as e:
        got = (e.code, os.path.basename(e.path), e.line)
        if got != (code, fname, line):
            return "refused as %r, wanted %r (%s)" % (got, (code, fname, line), e)
        text = str(e)
        head = "bundle_modules: REFUSED %s:%d %s: " % (os.path.join(d, fname), line, code)
        if not text.startswith(head) or "\n" in text:
            return "the message is not the one line: %r" % text
        return None
    return "bundled, wanted %s" % code


def case_control(base, cid):
    files, mods, holds = REFUSALS[cid][5:]
    try:
        got = bundle(_plant(base, files), mods)
    except Refusal as e:
        return "the control is refused: %s" % e
    if holds.encode("utf-8") not in got:
        return "the control's bundle does not hold %r: %r" % (holds, got.decode("utf-8", "replace"))
    return None


def case_cli(base):
    """The command line: what is written, what is left alone, and the exit status."""
    good = _plant(base, {"dep": _DEP})
    bad = _plant(base, {"dep": "export default 1;\n"})
    work = tempfile.mkdtemp(prefix="c-", dir=base)
    out = os.path.join(work, "modules.js")

    def read():
        with open(out, "rb") as f:
            return f.read()

    rc = run([good, out, "--modules", "dep"], selftested=True)
    if rc != 0 or read() != (_H + "const __dep = (() => {\n\"use strict\";\nconst A = 1;\nconst B = 2;\n\nreturn { A, B };\n})();\n").encode("utf-8"):
        return "a good run: exit %r" % rc
    with open(out, "wb") as f:
        f.write(b"before\n")
    for args, want in (([bad, out, "--modules", "dep"], 1), ([good, out], 1), ([good], 2), ([good, out, "--modules"], 2),
                       ([good, out, "--other", "x"], 2), ([os.path.join(good, "no-such"), out], 2),
                       ([good, os.path.join(work, "no-such", "x.js"), "--modules", "dep"], 2),
                       ([good, os.path.join(good, "dep.js"), "--modules", "dep"], 2)):
        rc = run(args, selftested=True)
        if rc != want:
            return "%r: exit %r, wanted %d" % (args[1:], rc, want)
        if read() != b"before\n" or sorted(os.listdir(work)) != ["modules.js"]:
            return "%r: something was written" % (args[1:],)
    named = _plant(base, {"dep": "// Kepler\n" + _DEP})
    rc = run([named, out, "--modules", "dep"], selftested=True)
    if rc != 1 or read() != b"before\n" or sorted(os.listdir(work)) != ["modules.js"]:
        return "a module holding the name RF-NAME-IN-OUTPUT refuses: exit %r, or something was written" % rc
    with open(os.path.join(good, "dep.js"), "rb") as f:
        if f.read() != _DEP.encode("utf-8"):
            return "a source file was changed"
    return None


def case_empty_list(base):
    try:
        bundle(_plant(base, {"dep": _DEP}), [])
    except Refusal as e:
        return None if (e.code, e.line) == ("MODULE-LIST", 0) else "refused as %s" % e
    return "an empty module list was bundled"


def case_header(base):
    """The first line of every bundle names THIS tool, and not the script of the website's old copy that no commit has."""
    want = "/* modules.js: the Reader's Desk modules of riemann-explained, bundled as one script by tools/bundle_modules.py; do not edit by hand. */"
    first = bundle(_plant(base, {"dep": _DEP}), ["dep"]).decode("utf-8").split("\n")[0]
    if first != want:
        return "the first line of a bundle is %r" % first
    if HEADER != want:
        return "HEADER is %r" % HEADER
    if "build_bundle" in first:
        return "the first line still names build_bundle.py"
    return None


def case_default_list(base):
    want = ["privatenotes", "dom", "marks", "savefile", "notesio", "noteeditor", "noteshome"]
    return None if list(DESK_MODULES) == want else "DESK_MODULES is %r" % (DESK_MODULES,)


def planted_cases(base):
    for cid in EXACT:
        yield cid, lambda c=cid: case_exact(base, c)
    for cid in REFUSALS:
        yield "RF-" + cid, lambda c=cid: case_refusal(base, c)
        yield "RF-" + cid + ".control", lambda c=cid: case_control(base, c)
    yield "OUT-STRICT", lambda: case_strict_lines(base)
    yield "RF-LIST-EMPTY", lambda: case_empty_list(base)
    yield "CLI", lambda: case_cli(base)
    yield "DEFAULT-LIST", lambda: case_default_list(base)
    yield "HEADER", lambda: case_header(base)


def history_case(base):
    """(status, text): status is 'ok', 'FAIL' or 'SKIP'."""
    repo = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}

    def git(*args):
        return subprocess.run(["git", "-C", repo] + list(args), env=env, stdin=subprocess.DEVNULL, capture_output=True, timeout=60)

    try:
        if git("cat-file", "-e", CLOSEST_COMMIT + "^{commit}").returncode != 0:
            return "SKIP", "NOT CHECKED: commit %s is not readable from %s (no git history for it here)" % (CLOSEST_COMMIT, repo)
    except (OSError, subprocess.TimeoutExpired) as e:
        return "SKIP", "NOT CHECKED: git did not run (%s)" % e
    files = {}
    for m in DESK_MODULES:
        pr = git("show", "%s:%s/%s.js" % (CLOSEST_COMMIT, SOURCE_DIR, m))
        if pr.returncode != 0:
            return "FAIL", "git show of %s at %s failed" % (m, CLOSEST_COMMIT)
        files[m] = pr.stdout
    d = _plant(base, files)
    assembled = join(assemble(d, list(DESK_MODULES)))
    head = (HEADER + "\n").encode("utf-8")
    if not assembled.startswith(head):
        return "FAIL", "the assembly does not start with HEADER"
    got = hashlib.sha256((HIST_HEADER + "\n").encode("utf-8") + assembled[len(head):]).hexdigest()
    if got != CLOSEST_SHA256:
        return "FAIL", "at %s the assembled SHA-256 is %s, recorded %s" % (CLOSEST_COMMIT, got, CLOSEST_SHA256)
    # these old modules hold the refused name, so what the equality above covers may not be written
    try:
        bundle(d, list(DESK_MODULES))
    except Refusal as e:
        if (e.code, os.path.basename(e.path), e.line) != ("NAME-IN-OUTPUT", "dom.js", 168):
            return "FAIL", "at %s bundle() refused otherwise: %s" % (CLOSEST_COMMIT, e)
    else:
        return "FAIL", "at %s bundle() did not refuse the name" % CLOSEST_COMMIT
    return "ok", ("at %s the assembled SHA-256 is the recorded one (two comment lines from the website's copy); "
                  "writing it is refused (NAME-IN-OUTPUT dom.js:168)" % CLOSEST_COMMIT[:12])


def _quietly(fn):
    """fn() with this process's stdout and stderr captured (the command-line case calls run())."""
    old = sys.stdout, sys.stderr
    with open(os.devnull, "w") as null:
        sys.stdout = sys.stderr = null
        try:
            return fn()
        finally:
            sys.stdout, sys.stderr = old


def selftest(verbose):
    """0 if every case passes, else 4. verbose: every case is listed, and HIST runs."""
    base = tempfile.mkdtemp(prefix="bundle-self-")
    total = failed = skipped = 0
    try:
        cases = list(planted_cases(base))
        outside = {"HIST": history_case, "STRICT-NODE": strict_node_case}   # need git or node; may SKIP
        if verbose:
            cases.extend((cid, None) for cid in outside)
        for cid, fn in cases:
            total += 1
            try:
                if fn is None:
                    status, text = outside[cid](base)
                else:
                    problem = _quietly(fn)
                    status, text = ("ok", "") if problem is None else ("FAIL", problem)
            except Exception as e:  # a case that blows up is a failed case, named
                status, text = "FAIL", "%s: %s" % (type(e).__name__, e)
            failed += status == "FAIL"
            skipped += status == "SKIP"
            if status != "ok" or verbose:
                print("%-4s %s%s" % (status, cid, ": " + text[:600] if text else ""), file=sys.stdout if verbose else sys.stderr)
        if verbose:
            print("%d cases, %d failed, %d skipped" % (total, failed, skipped))
        return 4 if failed else 0
    finally:
        shutil.rmtree(base, ignore_errors=True)


def run(argv, selftested=False):
    """The command line. selftested: no self-test first (the self-test's own command-line case calls this)."""
    args, modules = list(argv), list(DESK_MODULES)
    if len(args) >= 2 and args[-2] == "--modules":
        modules = args[-1].split(",")
        args = args[:-2]
    if len(args) != 2 or any(a.startswith("-") for a in args):
        print(USAGE, file=sys.stderr)
        return 2
    src_dir, out = args
    if not os.path.isdir(src_dir):
        print("bundle_modules: %s is not a folder" % src_dir, file=sys.stderr)
        return 2
    sources = (os.path.join(src_dir, m + ".js") for m in modules)
    if os.path.exists(out) and any(os.path.exists(p) and os.path.samefile(out, p) for p in sources):
        print("bundle_modules: OUT_FILE %s is one of the modules" % out, file=sys.stderr)
        return 2
    if not selftested and selftest(False) != 0:
        print("bundle_modules: the self-test failed, nothing done", file=sys.stderr)
        return 4
    partial = "%s.partial-%d" % (out, os.getpid())
    try:
        data = bundle(src_dir, modules)
        f = open(partial, "xb")
        try:
            with f:
                f.write(data)
            os.replace(partial, out)
        finally:
            if os.path.exists(partial):
                os.remove(partial)
    except Refusal as e:
        print(e, file=sys.stderr)
        return 1
    except OSError as e:
        print("bundle_modules: %s" % e, file=sys.stderr)
        return 2
    print("%s: %d modules, %d bytes, sha256 %s" % (out, len(modules), len(data), hashlib.sha256(data).hexdigest()))
    return 0


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        sys.exit(selftest(True))
    sys.exit(run(sys.argv[1:]))
