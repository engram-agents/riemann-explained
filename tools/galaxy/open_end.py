"""Does a statement's text end in the middle of something? A check on the extractor that shares nothing with it.

It reads only a record's own text. It imports nothing from build_lean, counts no pending binder and follows no
bracket depth to find an end: it asks whether the text that is shown could be a whole statement.

  binder    A binder word (let, letI, have, haveI, let_fun) uses up one ':='. So a statement that closes with its own
            ':=' has at least TWO after its last binder word: the binder's and its own. One that closes another way
            ('where', or the arms of a definition by cases) has at least one. A ':=' inside brackets is not counted.
            How the own ':=' is told: a record whose last code line holds ':=' is taken to close with it.
  match     The word 'match' stands in the text, and no ':=' or 'where' follows it.
  dangling  The text before the closing ':=' or 'where' ends in a word or sign that needs more after it.
  brackets  Over the text before the closing ':=' or 'where', the brackets do not balance.
"""
import re

BINDER = re.compile(r"(?<![\w.'])(letI|let_fun|let|haveI|have)(?![\w'!?])")
WORD_MATCH = re.compile(r"(?<![\w.'])match(?![\w'!?])")
WORD_WHERE = re.compile(r"(?<![\w.'])where(?![\w.'!?])")
DANGLING_WORD = re.compile(r"(?<![\w.'])(let|letI|let_fun|have|haveI|match|with|fun|λ|then|else|if|in|calc|show|suffices|by)$")
DANGLING_SIGN = ("=>", "↦", "→", "↔", "∧", "∨", "=", "≠", "≤", "<", ">", "≥", "+", "*", "∈", "∀", "∃", ",", ":", "×", "⊗", "∘")
PAIRS = ["()", "[]", "{}", "⟨⟩", "⟪⟫", "⌊⌋", "⌈⌉", "⟦⟧", "⦃⦄", "⁅⁆"]


def code_only(text):
    """The text without comments and string literals (nested block comments counted)."""
    out, depth, i, n = [], 0, 0, len(text)
    while i < n:
        two = text[i:i + 2]
        if two == "/-":
            depth, i = depth + 1, i + 2
        elif depth:
            if two == "-/":
                depth, i = depth - 1, i + 2
            else:
                out.append("\n" if text[i] == "\n" else "")
                i += 1
        elif two == "--":
            j = text.find("\n", i)
            i = n if j < 0 else j
        else:
            m = re.compile(r'"(\\.|[^"\\])*"').match(text, i)
            if m:
                out.append('""')
                i = m.end()
            else:
                out.append(text[i])
                i += 1
    return "".join(out)


def unbalanced(text):
    return [pair for pair in PAIRS if text.count(pair[0]) != text.count(pair[1])]


GROUP = re.compile("|".join(re.escape(a) + "[^" + "".join(re.escape(p) for pair in PAIRS for p in pair) + "]*" + re.escape(b) for a, b in PAIRS))


def without_groups(code):
    """The text with every complete bracketed group taken out, innermost first: a ':=' inside one belongs to a named
    argument, a default or a structure instance, never to a binder or a statement outside it."""
    n = 1
    while n:
        code, n = GROUP.subn(" _ ", code)
    return code


def closing(code):
    """(':=' | 'where' | None, its offset): what closes the shown statement. Only a ':=' or a 'where' on the last
    code line can, and only one whose text before it could be whole (its brackets balance): a ':=' of a default or a
    named argument has an open bracket before it. The last such one counts. With none, the text closes at its end
    if that balances; otherwise the last ':=' is taken, so that the bracket report speaks about it."""
    start = code.rfind("\n") + 1
    spots = [(m.start() + start, ":=") for m in re.finditer(":=", code[start:])]
    spots += [(m.start() + start, "where") for m in WORD_WHERE.finditer(code[start:])]
    for at, what in sorted(spots, reverse=True):
        if not unbalanced(code[:at]):
            return what, at
    if spots and unbalanced(code):
        at, what = max(spots)
        return what, at
    return None, len(code)


def reasons(text):
    """The reasons the record's text looks cut, as a list of strings; an empty list if none."""
    code = code_only(text).rstrip()
    closer, end = closing(code)
    before = code[:end].rstrip()
    found = []
    flat = without_groups(code)
    binders = list(BINDER.finditer(flat))
    if binders:
        word, after = binders[-1].group(1), flat[binders[-1].end():].count(":=")
        need = 2 if closer == ":=" else 1
        if after < need:
            found.append("binder: %d ':=' after the last '%s', %d needed" % (after, word, need))
        elif closer is None:      # no closer: something must still FOLLOW the binder, on a line no deeper than its own
            lines = flat[flat.rfind("\n", 0, binders[-1].start()) + 1:].split("\n")
            depth = len(lines[0]) - len(lines[0].lstrip())
            if all(len(x) - len(x.lstrip()) > depth for x in lines[1:] if x.strip()):
                found.append("binder: nothing follows the last '%s'" % word)
    matches = list(WORD_MATCH.finditer(code))
    if matches and ":=" not in code[matches[-1].end():] and not WORD_WHERE.search(code[matches[-1].end():]):
        found.append("match: nothing closes the statement after 'match'")
    m = DANGLING_WORD.search(before)
    if m:
        found.append("dangling word: " + m.group(1))
    else:
        sign = next((s for s in DANGLING_SIGN if before.endswith(s)), None)
        if sign:
            found.append("dangling sign: " + sign)
    for pair in PAIRS:
        if before.count(pair[0]) != before.count(pair[1]):
            found.append("brackets: %d '%s' and %d '%s'" % (before.count(pair[0]), pair[0], before.count(pair[1]), pair[1]))
    return found
