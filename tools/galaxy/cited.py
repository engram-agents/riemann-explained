"""Where the Lean text of a name cited in a reading is.

In this order:
  1. the extractor's record (build_lean.records) for exactly that name;
  2. the hand entry for that name (hand_decls.json);
  3. a search of the proof's source for the declaration, ended by the extractor's own end rule.
A search that cannot place one declaration and its end is refused, never guessed.
"""
import glob
import os
import re

from build_lean import blank_comments, statement_end

# A line, with comments blanked, that starts the next command: a declaration's statement cannot run into it.
NEXT_COMMAND = re.compile(r"^(@\[|(theorem|lemma|def|abbrev|structure|class|instance|inductive|protected|private|noncomputable|"
                          r"namespace|section|end|variable|open|set_option|attribute|example)(\s|$))")
DECL = r"^(protected |private |noncomputable )*(theorem|lemma|def|abbrev|structure)\s+(_root_\.)?"


class Unresolved(Exception):
    pass


class Resolver:
    def __init__(self, src_dir, mathlib_dir, records, hand):
        """records: {name without the private prefix: record or None}; hand: {name: [file, first line, last line]}."""
        self.src, self.mathlib, self.records, self.hand = src_dir.rstrip("/"), mathlib_dir.rstrip("/"), records, hand
        self._lines, self._files = {}, None

    def lines_of(self, rel):
        if rel not in self._lines:
            root = self.mathlib if rel.startswith("Mathlib/") else self.src
            with open(root + "/" + rel, encoding="utf-8") as f:
                self._lines[rel] = f.read().split("\n")
        return self._lines[rel]

    def grep(self, pattern):
        """[(file under src, 1-based line)] over every .lean file of the proof's source."""
        if self._files is None:
            self._files = sorted(os.path.relpath(p, self.src) for p in glob.glob(glob.escape(self.src) + "/**/*.lean", recursive=True))
        rx = re.compile(pattern)
        return [(rel, n) for rel in self._files for n, ln in enumerate(self.lines_of(rel), 1) if rx.search(ln)]

    def comment_start(self, ls, ln):
        """The first line of the comment that ends on the line above line `ln`, else `ln`."""
        a = ln
        if ln > 1 and ls[ln - 2].rstrip().endswith("-/"):
            a = ln - 1
            while not ls[a - 1].lstrip().startswith("/--"):
                a -= 1
        return a

    def resolve(self, name):
        """(file, first line, last line, how) with how in 'record', 'hand', 'search', 'field'."""
        rec = self.records.get(name)
        if rec:
            if rec[4]:
                raise Unresolved(name + ": its record is cut at the extractor's line cap")
            return rec[0], rec[1], rec[2], "record"
        if name in self.hand:
            rel, a, b = self.hand[name]
            return rel, a, b, "hand"
        return self.search(name)

    def search(self, name):
        parts = name.split(".")
        hits = []
        for c in [".".join(parts[i:]) for i in range(len(parts))]:
            hits = self.grep(DECL + re.escape(c) + r"(\s|$)")
            if hits:
                break
        if len(hits) > 1 and len(parts) > 1:      # a short name declared inside a namespace: keep the hit under `namespace ...<parent>`
            under = re.compile(r"^namespace\s+(\S*\.)?" + re.escape(parts[-2]) + r"\s*$")
            hits = [(rel, n) for rel, n in hits if any(under.match(x) for x in self.lines_of(rel)[:n])]
        if not hits:
            return self.field(name)
        if len(hits) != 1:
            raise Unresolved(name + ": %d declarations match" % len(hits))
        rel, ln = hits[0]
        ls = self.lines_of(rel)
        code = blank_comments(ls)
        stop = next((k for k in range(ln, len(code)) if NEXT_COMMAND.match(code[k])), len(code))
        j, how = statement_end(code, ln - 1, stop - 1)
        if how == "decl-end":
            raise Unresolved(name + ": no end of its statement before the next command (%s, line %d)" % (rel, ln))
        return rel, self.comment_start(ls, ln), j + 1, "search"

    def field(self, name):
        """Not a lemma or a definition: a field of a structure. It has no `:=` to end at; its type runs over the
        deeper-indented lines below it."""
        hits = self.grep(r"^\s+" + re.escape(name.split(".")[-1]) + r"\s*:([^=]|$)")      # name : type, not name := value
        if len(hits) != 1:
            raise Unresolved(name + ": %d fields match" % len(hits))
        rel, ln = hits[0]
        ls = self.lines_of(rel)
        b = ln
        while b < len(ls) and ls[b].startswith("    ") and not ls[b].lstrip().startswith("/--"):
            b += 1
        return rel, self.comment_start(ls, ln), b, "field"
