#!/usr/bin/env python3
"""Repo check of the layered readings: shape, markers, limits, visible-text rule, sidecar, hashes, derived status. Read-only.

A layered reading is an author's Markdown file `<statement id>.md` with four sections in this order:
`## What this proof uses` (bullets `- label: gives {markers}`), `## Proof` (numbered steps, sub-steps indented, an indented
comment paragraph under a step), `## About this proof` (prose), `## Not opened` (bullets). Markers on a step or a Uses
line: `{lean Name}`, `{lean Name in File}` (the file is read by the host build only: for a name the index lists in more than one file), `{lean lines a-b}`, `{ai}`, `{cite STATEMENT_ID}`. Beside it may sit `<statement id>.second-read.json`:
`by`, `second_read_by`, `date`, `order`, and what the second reader READ, not where: `steps`, `uses`, `not_opened`, each a
list of sha256 hex (one per step or sub-step, Uses line, Not-opened line read), and `about`, one sha256 hex string.
This tool needs no index and no Lean source. Resolving names and line ranges, and cutting Lean windows, is the host build's.

ITEMS. The report names items by their CURRENT path keys: top-level steps `1`, `2`, ...; sub-steps `2.1`, ...; Uses lines
`u1`, `u2`, ...; `about`; Not-opened lines `n1`, `n2`, .... The keys come from POSITION (the number written in front of a step
is not read, so renumbering changes nothing) and are never in the sidecar: an item is matched to the sidecar by its hash.

CONTRACT (cases are named by these tags; the self-test plants one small reading per case)
 T   Item text, the hashed text (UTF-8, LF, sha256 hex, no Unicode normalisation): a step: its first line with the indent
     and the number token (`N.` and the blanks after it) removed, then its continuation lines (the indented comment) with the
     step's OWN leading whitespace removed from each and the rest as written, trailing blanks stripped from every line, joined
     with LF; so only a change of the comment's indent relative to its step changes the hash, and a step moved with its comment
     keeps it; its sub-steps are NOT part of it. A Uses or
     Not-opened line: the line with `-` and the blanks after it removed. `about`: the section's lines, blank lines at both
     ends dropped, trailing blanks stripped, joined with LF. The markers are part of the text.
 O   Order hash: the steps in document pre-order, one line each `<depth>:<hash>` (depth 0 for top level), joined with LF,
     sha256 hex. Uses and Not-opened order is not part of it.
 S   Status. A step or sub-step is `checked` iff its hash is in the sidecar's `steps` list; a Uses line iff its hash is in
     `uses`; a Not-opened line iff in `not_opened`; `about` iff it equals the sidecar's `about`. Identical texts share one hash,
     so one entry checks both; a repeated entry in a list is accepted. `read` iff a sidecar is present, `by` differs from
     `second_read_by` (compared after strip and casefold), every item is checked and `order` matches; else `draft`. Reasons, one report line each, in this order:
     `no second read` (an absent sidecar, and only that), `by equals second_read_by`, `not checked: <items>`, `order changed`.
     An absent sidecar, an unchecked item and a stale hash are NOT refusals. The order hash covers the step hashes, so an edit
     to a step brings `order changed` with it; an edit to a Uses line, a Not-opened line or About does not. A reorder, an
     insertion, a move under another parent or a promotion of steps changes only the order hash and the paths: every
     step still in the list stays checked, and the reading is `draft` with `order changed`.
 K   `not checked:` names each unchecked item by its CURRENT path key and its first words, `<key> "<words>"`, items joined
     by `, `, in this order: steps in pre-order, Uses lines, `about`, Not-opened lines. The words are the first 6 words or the
     first 40 code points of the item's visible text, whichever is shorter, with no marker text.
 W   Stale reads. A sidecar hash that matches no current item is not a refusal and does not change the status. When there is
     one, the report says `stale read: <n> hash(es) match nothing (steps: a, uses: b, not_opened: c, about: yes|no)`, <n>
     counting distinct hashes per list and `about` as 1 when it differs from the current About.
 D   The report also says which steps and Uses lines have no Lean place and how many of those are checked:
     `  no Lean place (N): k1, k2` (`  no Lean place (0): none`) and `  checked with no Lean place: C of N`.
 V   Visible text = the item's text with the markers parsed out (a marker and the blanks before it are cut). Refused:
     `.lean`, `line <digits>` (case-insensitive), a code fence, that is ``` anywhere in a line or a line whose first non-blank
     characters are ~~~ (LREAD-VISIBLE); a leftover `{lean`, `{cite` or `{ai`, an unknown or malformed marker, an unclosed brace, a stray `}`
     (LREAD-MARKER); `{lean lines ...}` that is not exactly `lines a-b` in digits is malformed, never the name `lines`.
 N   Counting: code points are Python `len` of the visible text; a text over both limits gets both refusal lines. A SENTENCE ends at `.`, `?` or `!`, outside backticks and outside a `$...$` span, followed
     by any closing characters (`"` `'` `)` `]` `}` and the curly quotes U+201D U+2019) and then whitespace or the end of the
     text; text after the last end counts as one more sentence. A full-width stop (U+3002, U+FF01, U+FF1F) ends one with no
     whitespace needed after it or after the closers that follow it (the closers also include U+300D, U+300F, U+FF09); the
     full-width comma and semicolon do not. `$$ ... $$` is one span. The limits are the same for any language. A period does not end one when it belongs, by the 8 characters
     before it, to: `e.g.` `i.e.` `cf.` (any letter case), `et al.` `vs.` (case-sensitive, whatever follows), or `Prop.` `Thm.`
     `Lemma.` `Fig.` `Eq.` `Cor.` `Def.` `Sec.` `Rem.` `Ex.` `Ch.` `p.` `pp.` `No.` (case-sensitive, only when whitespace and a
     digit follow), each after the start of the text or a non-letter.
 L   Limits (refused, never cut): step or sub-step maths at most 2 sentences and 280 code points (LREAD-STEP-LIMIT); a Uses
     `gives` (the text after the first `: `) at most 2 sentences and 350 (LREAD-GIVES-LIMIT); a Uses label (the visible text before
     that `: `, stripped, in code points) at most 120 (LREAD-LABEL-LIMIT: `the label has N code points (limit 120)`), and a line with no
     `: ` has no label; a label of 81 to 120 code points is accepted and the report of an accepted reading ends with one advisory line per
     such Uses line, in document order, `  label over 80 (advisory): <key> has <n> code points (limit 120)`, which changes neither the status
     nor the exit code and is not printed for a refused reading; a comment at most 600 per step
     or sub-step and About at most 1,500 (LREAD-AI-LIMIT); at most 12 top steps, at most 2 levels below, at least 1 step,
     the four headings exactly (the old `## Uses` and `## Cited results` are refused, naming the new heading), every step
     numbered with ASCII digits, a step's maths not empty once the markers are cut, a step's indent either an open level or one
     unit deeper than the last (the first nesting fixes the unit; anything else is `inconsistent indentation`), no byte order
     mark (LREAD-SHAPE); `{cite X}` with X the reading's own statement id (LREAD-CITE).
 X   LREAD-SIDECAR only for: malformed JSON, a value that is not an object, a missing key among `by`, `second_read_by`,
     `date`, `order`, `steps`, `uses`, `not_opened`, `about`, an empty or non-string `by`, `second_read_by` or `date`, a `by` or `second_read_by` over 80 characters or holding a control
     or format character (Unicode category Cc, U+0000-001F and U+007F-009F, or Cf, such as U+00AD, U+200B-200F, U+202A-202E, U+2060-2064,
     U+FEFF; the message says `holds a control or format character`), a `date` that is not a real day written `YYYY-MM-DD` (ASCII digits, a year of at
     least 100, no other format; `2024-02-29` and `0100-01-01` are real days, `2026-02-30`, `2026-2-3` and `0099-12-31` are not) (each names the key; these are the
     page's own limits), an
     `order` or `about` that is not 64 lowercase hex, `steps`, `uses` or `not_opened` that is not a list (an object keyed by
     path is the old shape and the message says the new one) or that holds an entry that is not 64 lowercase hex, a key
     repeated in any object, JSON nested too deep to read, or a bad value of the OPTIONAL key `statement`, as follows.
     `statement` (reported at `<id>#statement`): absent, nothing changes, for it is not required. Present, it must
     be a JSON string (null, a number, a bool, a list and an object are refused) that is not blank after `str.strip()`, non-ASCII
     white space such as U+3000 included; a value that fails this gets that one line (`must be a non-empty string`) and no other
     `statement` line. The rest is judged on the value as written, never stripped, one line for each rule broken: at most 800
     code points (Python `len`, so a character outside the basic plane counts 1; the message gives the count and the limit); it
     is one paragraph, so it holds no LF, CR, VT, FF, U+0085, U+2028 or U+2029, at the end or anywhere else (`holds a line
     break`); and it holds no OTHER character of Unicode category Cc or Cf, such as TAB, U+001C-001F, U+200B, a bidi control or
     U+FEFF (`holds a control or format character`). There is no other rule on its content.
 I   The id of a reading (its file stem; a Lean qualified name such as `New.Foo.bar'`) must be a safe file name on Linux, macOS and Windows,
     and is refused, never escaped: only ASCII letters, digits, `_`, `.` and `'`, not empty, not starting or ending with `.`, the part
     before its first dot not a Windows device name (CON PRN AUX NUL COM1 to COM9 LPT1 to LPT9, any letter case), at most 200 characters
     (`LREAD-SHAPE <id>.md not a safe file name: letters, digits, underscore, dot and apostrophe only | starts or ends with a dot | a Windows
     device name | longer than 200 characters`);
     the same for a sidecar's stem (`LREAD-SIDECAR <id>.second-read.json ...`); two reading files that are equal up to letter case
     are both refused, each naming the other (`... not a safe file name: equal up to letter case to <other>`); one line per bad name.
 B   Input is bounded and contained: a reading or sidecar is read only if `lstat` says it is a regular file (not a symlink, a FIFO, a
     socket or a device) of at most 1 MiB (1,048,576 bytes; one byte more is refused), and a non-regular file is never opened.
     Refusals, one line each: `<name> is a symlink: not read`, `<name> is not a regular file`, `<name> is over 1 MiB`, under
     LREAD-SHAPE for a reading and LREAD-SIDECAR for a sidecar. A real folder named like either is skipped silently; a symlink
     to a folder is refused as a symlink.
 R   Output: refusals one line each `CODE where msg` on stdout, ALL listed, then `REFUSED: nothing written` on stderr, exit
     1; with no refusal one report block per reading on stdout, exit 0 (a `draft` is not a refusal here). A reading with
     refusals prints refusals only, sidecar or not. Nothing is ever written. In a folder a directory is never a reading or a
     sidecar; a file that differs from `<id>.md` only by the case of the extension, or from `<id>.second-read.json` only by
     case or by `_` for `-`, is one refusal line saying `misnamed`, not skipped; a file named exactly `.md` or `.second-read.json`
     is one refusal line (`no statement id in the file name`). Other near-misses (`.bak`, a trailing `~`, `.markdown`) are neither
     read nor reported.

The module is importable: `check_reading(md_path, sidecar_path=None, statement_id=None)` returns `(refusals, report)`, two lists
of lines; `sidecar_path` None means no sidecar. `statement_id` defaults to the file name without `.md`.
ITEMS MODE. `--items PATH` (the one new option, once, no value; PATH a reading's `.md` file or a folder of readings) prints, for each
reading with no refusal, `READING <statement id>`, then one line per item `<key>` TAB `<sha256 hex>` TAB `<first words>` (steps in
pre-order, Uses lines, `about`, Not-opened lines; the words are the report's, markers cut, a tab written as one space), then
`order` TAB `<order hash>`: the hashes this tool derives, one code path with the status above, for a second reader to sign over. A reading
with a refusal prints its refusal lines only; the file-name refusals of a folder are the check's for `.md` names. It NEVER reads, looks at
or judges a sidecar. Exit 0 all clean; 1 a refusal (`REFUSED: nothing written` on stderr; the clean readings still print) or CHECKED NOTHING;
2 usage error or input that cannot be read (nothing on stdout); 4 the self-test failed. `--items` with `--selftest` is a usage error.

Exit codes: 0 no refusal; 1 a refusal, or CHECKED NOTHING; 2 usage error or an input that cannot be read; 4 the self-test
failed (a normal run does it quietly first and then reports nothing). `--selftest` prints one `CASE <id> PASS|FAIL` line per case and
`SELFTEST PASS|FAIL`; exit 0 or 4.

LIMIT. The repo check cannot know whether a Lean name or a line range exists, whether a `{cite}` names a statement node, or
whether a Lean identifier sits in visible text: those need the index and are the host build's. A matching hash says the text is the
text the second reader saw, never that the reading is right.

usage: check_layered_readings.py DIR      (DIR holds <statement id>.md and optional <statement id>.second-read.json)
       check_layered_readings.py --items PATH      (PATH is a reading's .md file or a folder of them; prints the hashes this tool derives)
       check_layered_readings.py --selftest
"""

import sys
if sys.version_info[:2] < (3, 12):
    raise SystemExit("check_layered_readings.py: needs Python 3.12 or newer (tested with 3.12); this is %d.%d.%d at %s" % (sys.version_info[0], sys.version_info[1], sys.version_info[2], sys.executable))

import contextlib
import datetime
import errno
import hashlib
import inspect
import io
import json
import os
import re
import stat
import sys
import tempfile
import threading
import time
import unicodedata

USAGE = __doc__.split("usage:")[1].strip()


# ---------------------------------------------------------------- the tool

HEAD_USES = "## What this proof uses"
HEADS = [HEAD_USES, "## Proof", "## About this proof", "## Not opened"]
OLD_HEADS = ("## Uses", "## Cited results")
MAX_TOP, MAX_DEPTH = 12, 2
STEP_SENT, STEP_CP, GIVES_SENT, GIVES_CP, AI_STEP, AI_ABOUT = 2, 280, 2, 350, 600, 1500
LABEL_CP, LABEL_ADVISE = 120, 80       # a Uses label: refused above 120, an advisory line above 80 (LREAD-LABEL-LIMIT)
STEP_RE = re.compile(r"^([ \t]*)([0-9]+)\.(?:[ \t]+(.*))?$")
BULLET_RE = re.compile(r"^-(?:[ \t]+(.*))?$")
HEX64 = re.compile(r"[0-9a-f]{64}")
LEFTOVER = re.compile(r"\{(?:lean|cite|ai)")
LINE_N = re.compile(r"\bline\s+\d+", re.I)
# A period does not end a sentence when it belongs to one of these. Each is looked for in the LOOKBACK characters before the
# period only, after a boundary (the start of the text or a non-letter).
CLOSERS = "\"')]}\u201d\u2019\u300d\u300f\uff09"
FULL_STOPS = "\u3002\uff01\uff1f"     # end a sentence with no whitespace needed; the abbreviation rules are for the ASCII period only
LOOKBACK = 8
ABBR_ANY_I = re.compile(r"(?:^|[^A-Za-z])(?:e\.g|i\.e|cf)$", re.I)      # case-insensitive, whatever follows
ABBR_ANY = re.compile(r"(?:^|[^A-Za-z])(?:et al|vs)$")                      # case-sensitive, whatever follows
ABBR_NUM = re.compile(r"(?:^|[^A-Za-z])(?:Prop|Thm|Lemma|Fig|Eq|Cor|Def|Sec|Rem|Ex|Ch|pp|p|No)$")   # case-sensitive, only before a digit
DIGIT_NEXT = re.compile(r"\s+[0-9]")


def _sha(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _mask(text):
    """inside[i] is True where text[i] is in a backtick span or a `$...$` span (an opener with no closer is plain text)."""
    n, inside, i = len(text), [False] * len(text), 0
    while i < n:
        c = text[i]
        if c == "`":
            j = i
            while j < n and text[j] == "`":
                j += 1
            run, k, found = j - i, j, -1
            while k < n:
                if text[k] == "`":
                    e = k
                    while e < n and text[e] == "`":
                        e += 1
                    if e - k == run:
                        found = e
                        break
                    k = e
                else:
                    k += 1
            if found > 0:
                for x in range(i, found):
                    inside[x] = True
                i = found
            else:
                i = j
        elif c == "$" and text.startswith("$$", i):          # a displayed equation is one span
            k = text.find("$$", i + 2)
            if k > 0:
                for x in range(i, k + 2):
                    inside[x] = True
                i = k + 2
            else:
                i += 2
        elif c == "$":
            k = text.find("$", i + 1)
            if k > 0:
                for x in range(i, k + 1):
                    inside[x] = True
                i = k + 1
            else:
                i += 1
        else:
            i += 1
    return inside


def _sentences(text):
    """The number of sentences. An ASCII terminator (`.`, `?`, `!`) outside spans ends one when it is followed by closing
    characters (CLOSERS) and then whitespace or the end of the text, and a period that belongs to an abbreviation does not;
    a full-width stop (FULL_STOPS) ends one with no whitespace needed after it or after the closers that follow it."""
    n, inside, count, last_end = len(text), _mask(text), 0, 0
    for i, ch in enumerate(text):
        if inside[i]:
            continue
        ascii_stop = ch in ".?!"
        if not ascii_stop and ch not in FULL_STOPS:
            continue
        j = i + 1
        while j < n and text[j] in CLOSERS:
            j += 1
        if ascii_stop:
            if j < n and not text[j].isspace():
                continue
            if ch == ".":
                tail = text[max(0, i - LOOKBACK):i]
                if ABBR_ANY_I.search(tail) or ABBR_ANY.search(tail):
                    continue
                if ABBR_NUM.search(tail) and DIGIT_NEXT.match(text, i + 1):
                    continue
        count += 1
        last_end = j
    if text[last_end:].strip():
        count += 1
    return count


def _strip_markers(text):
    """(visible text, markers, problems). Markers are parsed outside spans; every marker, good or not, is cut out together
    with the blanks before it. A marker is a tuple: ("lean", name), ("lines", a, b), ("ai",), ("cite", id)."""
    mask, pieces, markers, problems, last, i = _mask(text), [], [], [], 0, 0
    while i < len(text):
        if text[i] == "{" and not mask[i]:
            j = text.find("}", i + 1)
            if j == -1:
                problems.append("unclosed brace")
                end = len(text)
            else:
                body, end = text[i + 1:j], j + 1
                m = re.fullmatch(r"lean lines (\d+)-(\d+)", body)
                if m:
                    markers.append(("lines", int(m.group(1)), int(m.group(2))))
                elif body == "lean lines" or body.startswith("lean lines "):
                    problems.append("malformed marker {" + body + "}: a line range is written {lean lines a-b}")
                elif re.fullmatch(r"lean (\S+) in (\S+)", body):
                    markers.append(("lean",) + tuple(body[5:].split(" in ")))
                elif re.fullmatch(r"lean (\S+)", body):
                    markers.append(("lean", body[5:]))
                elif body == "ai":
                    markers.append(("ai",))
                elif re.fullmatch(r"cite (\S+)", body):
                    markers.append(("cite", body[5:]))
                else:
                    problems.append("unknown or malformed marker {" + body + "}")
            s = i
            while s > last and text[s - 1] in " \t":
                s -= 1
            pieces.append(text[last:s])
            last, i = end, end
        elif text[i] == "}" and not mask[i]:
            problems.append("stray brace `}`")
            i += 1
        else:
            i += 1
    pieces.append(text[last:])
    return "".join(pieces).strip(), markers, problems


class _Out:
    def __init__(self, sid):
        self.sid, self.lines = sid, []

    def add(self, code, key, msg):
        where = self.sid if key is None else f"{self.sid}#{key}"
        self.lines.append(f"{code} {where} {' '.join(msg.split())}")


def _visible_checks(out, key, text, lines=None):
    """`lines` are the raw lines the fence rule looks at (a fence is ``` anywhere in a line, or a line whose first non-blank characters are ~~~);
    by default the text itself is the one line."""
    if re.search(r"\.lean", text, re.I):
        out.add("LREAD-VISIBLE", key, "visible text names a Lean file (`.lean`)")
    if LINE_N.search(text):
        out.add("LREAD-VISIBLE", key, "visible text names a line number (`line N`)")
    if any("```" in ln or ln.lstrip().startswith("~~~") for ln in (lines if lines is not None else [text])):
        out.add("LREAD-VISIBLE", key, "visible text holds a code fence")
    if LEFTOVER.search(text):
        out.add("LREAD-MARKER", key, "a `{lean`, `{cite` or `{ai` is left in the visible text")


def _limit(out, code, key, what, text, max_sent, max_cp):
    n = _sentences(text)
    if n > max_sent:
        out.add(code, key, f"{what} has {n} sentences (limit {max_sent})")
    if len(text) > max_cp:
        out.add(code, key, f"{what} has {len(text)} code points (limit {max_cp})")


def _split_sections(lines, out):
    """{slot index: [lines]} for the four sections; shape refusals for the headings."""
    body, order, cur, pre = {}, [], None, False
    for ln in lines:
        s = ln.rstrip(" \t")
        if s.startswith("## "):
            if s in OLD_HEADS:
                out.add("LREAD-SHAPE", None, f"the heading `{s}` is not accepted any more: write `{HEAD_USES}`")
                slot = 0
            elif s in HEADS:
                slot = HEADS.index(s)
            else:
                out.add("LREAD-SHAPE", None, f"unknown heading `{s}`")
                cur = None
                continue
            if slot in body:
                out.add("LREAD-SHAPE", None, f"heading `{HEADS[slot]}` appears twice")
                cur = None
                continue
            body[slot] = []
            order.append(slot)
            cur = slot
        elif cur is not None:
            body[cur].append(ln)
        elif not order and s.strip():
            pre = True
    if pre:
        out.add("LREAD-SHAPE", None, "text before the first heading")
    for slot, h in enumerate(HEADS):
        if slot not in body:
            out.add("LREAD-SHAPE", None, f"missing heading `{h}`")
    if order != sorted(order):
        out.add("LREAD-SHAPE", None, "the four headings are out of order: " + ", ".join(f"`{h}`" for h in HEADS))
    return body


def _bullets(out, lines, prefix, what):
    items = []
    for ln in lines:
        if not ln.strip():
            continue
        m = BULLET_RE.match(ln.rstrip(" \t"))
        if m is None:
            out.add("LREAD-SHAPE", None, f"a {what} line must be a `- ` bullet: {ln.strip()[:40]}")
            continue
        text = m.group(1) or ""
        if not text.strip():
            out.add("LREAD-SHAPE", f"{prefix}{len(items) + 1}", f"a {what} bullet has no text")
        items.append((f"{prefix}{len(items) + 1}", text.rstrip(" \t")))
    return items


def _parse_proof(out, lines):
    steps, stack, counters, last, unit = [], [], [], None, None
    for ln in lines:
        if not ln.strip():
            if last is not None:
                last["cont"].append("")
            continue
        m = STEP_RE.match(ln)
        ws = re.match(r"[ \t]*", ln).group(0)
        indent = len(ws)
        if m:
            bad = False
            if not stack:
                depth, stack = 0, [ws]
                if ws:
                    out.add("LREAD-SHAPE", None, "the first step is indented")
            elif ws in stack:                       # a step at an open level
                depth = stack.index(ws)
                del stack[depth + 1:]
            elif (unit is None and len(ws) > len(stack[-1]) and ws.startswith(stack[-1])) or (unit is not None and ws == stack[-1] + unit):
                if unit is None:                    # the first nesting fixes the one unit of indentation
                    unit = ws[len(stack[-1]):]
                depth = len(stack)
                stack.append(ws)
            else:
                bad = True
                while stack and len(stack[-1]) > indent:
                    stack.pop()
                if stack and len(stack[-1]) == indent:
                    stack.pop()
                depth = len(stack)
                stack.append(ws)
            counters = counters[:depth + 1]
            if len(counters) == depth + 1:
                counters[depth] += 1
            else:
                counters.append(1)
            key = ".".join(str(c) for c in counters)
            if bad:
                out.add("LREAD-SHAPE", key, "inconsistent indentation: a step is indented at an open level or one unit deeper than the last")
            first = (m.group(3) or "").rstrip(" \t")
            if not first.strip():
                out.add("LREAD-SHAPE", key, "a step has no text")
            if depth > MAX_DEPTH:
                out.add("LREAD-SHAPE", key, f"a step is {depth} levels below the top (limit {MAX_DEPTH})")
            if depth == 0 and counters[0] == MAX_TOP + 1:
                out.add("LREAD-SHAPE", None, f"more than {MAX_TOP} top-level steps")
            last = {"key": key, "depth": depth, "indent": indent, "ws": ws, "first": first, "cont": []}
            steps.append(last)
        elif last is None:
            out.add("LREAD-SHAPE", None, f"a line in Proof before the first step, which is not numbered: {ln.strip()[:40]}")
        elif indent <= last["indent"]:
            out.add("LREAD-SHAPE", None, f"a step not numbered, or a comment not indented below its step: {ln.strip()[:40]}")
        else:
            last["cont"].append(ln.rstrip(" \t"))
    if not steps:
        out.add("LREAD-SHAPE", None, "Proof has no step")
    for s in steps:
        cont = list(s["cont"])
        while cont and not cont[-1].strip():
            cont.pop()
        own = s["ws"]       # the hashed comment lines lose the step's own leading whitespace, so moving a step with its comment keeps its hash
        s["text"] = "\n".join([s["first"]] + [c[len(own):] if c.startswith(own) else c for c in cont])
        s["comment"] = " ".join(c.strip() for c in cont if c.strip())
    return steps


LISTS = (("steps", "step or sub-step"), ("uses", "Uses line"), ("not_opened", "Not-opened line"))


READ_LIMIT = 1048576      # the most bytes of a reading or a sidecar the tool reads (1 MiB)


def _read_file(path):
    """(bytes, None) of a regular file, or (None, problem). The file is looked at with lstat first (a symlink, a FIFO, a device or a
    folder is never opened), opened without following a link and without blocking, checked again with fstat, and read for at most
    READ_LIMIT + 1 bytes. problem is `missing`, `unreadable`, `is a symlink: not read`, `is not a regular file` or `is over 1 MiB`."""
    try:
        mode = os.lstat(path).st_mode
    except FileNotFoundError:
        return None, "missing"
    except OSError:
        return None, "unreadable"
    if stat.S_ISLNK(mode):
        return None, "is a symlink: not read"
    if not stat.S_ISREG(mode):
        return None, "is not a regular file"
    try:
        fd = os.open(path, os.O_RDONLY | os.O_NONBLOCK | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_CLOEXEC", 0))
    except OSError as e:
        return None, ("is a symlink: not read" if e.errno == errno.ELOOP else "unreadable")
    try:
        if not stat.S_ISREG(os.fstat(fd).st_mode):
            return None, "is not a regular file"
        chunks, need = [], READ_LIMIT + 1
        while need > 0:
            part = os.read(fd, min(need, 65536))
            if not part:
                break
            chunks.append(part)
            need -= len(part)
        data = b"".join(chunks)
        return (None, "is over 1 MiB") if len(data) > READ_LIMIT else (data, None)
    except OSError:
        return None, "unreadable"
    finally:
        os.close(fd)


MAX_NAME = 80
MAX_STATEMENT = 800                                        # code points of a sidecar's optional `statement`
LINE_BREAKS = "\n\r\x0b\x0c\x85\u2028\u2029"               # what a `statement`, one paragraph, may not hold


def _real_day(text):
    """True when `text` is a real calendar day written `YYYY-MM-DD` (ASCII digits, a year of at least 100, nothing else): the page's `Date.UTC` maps the years 0 to 99 to 19xx, which the page then rejects."""
    if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", text):
        return False
    if int(text[:4]) < 100:
        return False
    try:
        datetime.date(int(text[:4]), int(text[5:7]), int(text[8:]))
    except ValueError:
        return False
    return True


def _sidecar(out, path):
    """None when absent or not a JSON object (faults are added to `out`); else the parsed dict. The sidecar records what was
    read: `steps`, `uses`, `not_opened` are lists of sha256 hex and `about` is one sha256 hex string."""
    if path is None:
        return None
    raw, problem = _read_file(path)
    if problem == "missing":
        return None
    if problem:
        out.lines.append(f"LREAD-SIDECAR {os.path.basename(path)} " + ("could not be read" if problem == "unreadable" else problem))
        return None
    dups = []

    def hook(pairs):
        seen = set()
        for k, _v in pairs:
            if k in seen and k not in dups:
                dups.append(k)
            seen.add(k)
        return dict(pairs)
    try:
        data = json.loads(raw.decode("utf-8"), object_pairs_hook=hook)
    except RecursionError:
        out.add("LREAD-SIDECAR", "sidecar", "malformed JSON: nested too deep")
        return None
    except (UnicodeDecodeError, ValueError) as e:
        out.add("LREAD-SIDECAR", "sidecar", f"malformed JSON: {e}")
        return None
    for k in dups:
        out.add("LREAD-SIDECAR", "sidecar", f"duplicate key `{k}`")
    if not isinstance(data, dict):
        out.add("LREAD-SIDECAR", "sidecar", "the sidecar must be a JSON object")
        return None
    for k in ("by", "second_read_by", "date", "order", "steps", "uses", "not_opened", "about"):
        if k not in data:
            out.add("LREAD-SIDECAR", "sidecar", f"missing key `{k}`")
    for k in ("by", "second_read_by", "date"):
        if k in data and not (isinstance(data[k], str) and data[k].strip()):
            out.add("LREAD-SIDECAR", "sidecar", f"key `{k}` must be a non-empty string")
        elif k in data and k == "date":
            if not _real_day(data[k]):
                out.add("LREAD-SIDECAR", "sidecar", "key `date` is not a real YYYY-MM-DD day")
        elif k in data:
            if len(data[k]) > MAX_NAME:
                out.add("LREAD-SIDECAR", "sidecar", f"key `{k}` has {len(data[k])} characters (limit {MAX_NAME})")
            if any(unicodedata.category(c) in ("Cc", "Cf") for c in data[k]):
                out.add("LREAD-SIDECAR", "sidecar", f"key `{k}` holds a control or format character")
    if "order" in data and not (isinstance(data["order"], str) and HEX64.fullmatch(data["order"])):
        out.add("LREAD-SIDECAR", "order", "`order` is not 64 lowercase hex digits")
    for k, what in LISTS:
        if k not in data:
            continue
        v = data[k]
        if isinstance(v, dict):
            out.add("LREAD-SIDECAR", k, f"`{k}` is an object keyed by path, the old shape: it is now a list of sha256 hex, one for each {what} read")
        elif not isinstance(v, list):
            out.add("LREAD-SIDECAR", k, f"`{k}` must be a list of sha256 hex, one for each {what} read")
        else:
            for i, e in enumerate(v, 1):
                if not (isinstance(e, str) and HEX64.fullmatch(e)):
                    out.add("LREAD-SIDECAR", k, f"entry {i} of `{k}` is not 64 lowercase hex digits")
    if "about" in data and not (isinstance(data["about"], str) and HEX64.fullmatch(data["about"])):
        out.add("LREAD-SIDECAR", "about", "`about` must be one sha256 hex string (64 lowercase hex digits)")
    if "statement" in data:
        _statement_checks(out, data["statement"])
    return data


def _statement_checks(out, v):
    """The optional `statement`, looked at as written (never after strip, which would hide a break or a tab at either end)."""
    if not (isinstance(v, str) and v.strip()):
        out.add("LREAD-SIDECAR", "statement", "key `statement` must be a non-empty string")
        return
    if len(v) > MAX_STATEMENT:
        out.add("LREAD-SIDECAR", "statement", f"key `statement` has {len(v)} characters (limit {MAX_STATEMENT})")
    if any(c in LINE_BREAKS for c in v):
        out.add("LREAD-SIDECAR", "statement", "key `statement` holds a line break (it is one paragraph)")
    if any(c not in LINE_BREAKS and unicodedata.category(c) in ("Cc", "Cf") for c in v):
        out.add("LREAD-SIDECAR", "statement", "key `statement` holds a control or format character")


SAFE_ID = re.compile(r"[A-Za-z0-9_.']+")
SIDE_TAIL = ".second-read.json"


WINDOWS_DEVICES = {"CON", "PRN", "AUX", "NUL"} | {f"COM{i}" for i in range(1, 10)} | {f"LPT{i}" for i in range(1, 10)}
MAX_ID = 200


def _unsafe_why(stem):
    """None when `stem` is a safe file name on Linux, macOS and Windows, else why not: only ASCII letters, digits, `_`, `.`, `'`; not empty; no dot at either end;
    the part before the first dot is not a Windows device name (CON PRN AUX NUL COM1-COM9 LPT1-LPT9, any letter case); at most MAX_ID characters."""
    if not SAFE_ID.fullmatch(stem):
        return "letters, digits, underscore, dot and apostrophe only"
    if stem.startswith(".") or stem.endswith("."):
        return "starts or ends with a dot"
    if stem.split(".", 1)[0].upper() in WINDOWS_DEVICES:
        return "a Windows device name"
    if len(stem) > MAX_ID:
        return f"longer than {MAX_ID} characters"
    return None


def _case_collisions(code, names):
    """One line for each of the names that is equal up to letter case to another of `names`, naming the first other one in sorted order."""
    groups = {}
    for n in sorted(names):
        groups.setdefault(n.casefold(), []).append(n)
    return [f"{code} {n} not a safe file name: equal up to letter case to {next(x for x in g if x != n)}" for g in groups.values() if len(g) > 1 for n in g]


def _first_words(text):
    """The first 6 words of `text` or its first 40 code points, whichever is shorter."""
    return " ".join(text.split()[:6])[:40].rstrip()


def check_reading(md_path, sidecar_path=None, statement_id=None, items_out=None):
    """(refusals, report): two lists of lines. Refusals are `CODE where msg`; with any refusal the report is empty.
    `items_out`, a list, is filled (only when there is no refusal) with the item rows `(key, sha256, first words)` in the order of the
    `not checked` line, then `("order", order hash, "")`: the same hashes the status below is derived from.
    Raises OSError or UnicodeDecodeError when the reading cannot be read; the caller decides what that means."""
    sid = statement_id
    if sid is None:
        base = os.path.basename(md_path)
        sid = base[:-3] if base.endswith(".md") else base
    unsafe = []
    why = _unsafe_why(sid)
    if why:
        unsafe.append(f"LREAD-SHAPE {sid}.md not a safe file name: {why}")
    if sidecar_path is not None:
        base = os.path.basename(sidecar_path)
        stem = base[:-len(SIDE_TAIL)] if base.endswith(SIDE_TAIL) else base
        why = _unsafe_why(stem)
        if why:
            unsafe.append(f"LREAD-SIDECAR {stem}{SIDE_TAIL} not a safe file name: {why}")
    if unsafe:
        return unsafe, []
    raw, problem = _read_file(md_path)
    if problem == "missing":
        raise FileNotFoundError(md_path)
    if problem == "unreadable":
        raise OSError(f"cannot read {md_path}")
    if problem:
        return [f"LREAD-SHAPE {os.path.basename(md_path)} {problem}"], []
    text = raw.decode("utf-8").replace("\r\n", "\n")
    out = _Out(sid)
    if text.startswith("\ufeff"):
        out.add("LREAD-SHAPE", None, "the file starts with a byte order mark (BOM): save it as UTF-8 without one")
        text = text[1:]
    body = _split_sections(text.split("\n"), out)

    vis_of = {}

    # Uses
    uses_items, label_advice = [], []
    for key, t in _bullets(out, body.get(0, []), "u", "Uses"):
        vis, marks, probs = _strip_markers(t)
        for p in probs:
            out.add("LREAD-MARKER", key, p)
        if any(mk[0] == "cite" and mk[1] == sid for mk in marks):
            out.add("LREAD-CITE", key, "a reading may not cite its own statement")
        mask, colon = _mask(vis), None
        for i, ch in enumerate(vis):
            if ch == ":" and not mask[i] and (i + 1 == len(vis) or vis[i + 1].isspace()):
                colon = i
                break
        gives = vis[colon + 1:].strip() if colon is not None else vis
        _limit(out, "LREAD-GIVES-LIMIT", key, "the `gives` text", gives, GIVES_SENT, GIVES_CP)
        if colon is not None:              # a line with no `: ` has no label (its whole text is the `gives`)
            n_label = len(vis[:colon].strip())
            if n_label > LABEL_CP:
                out.add("LREAD-LABEL-LIMIT", key, f"the label has {n_label} code points (limit {LABEL_CP})")
            elif n_label > LABEL_ADVISE:
                label_advice.append(f"  label over {LABEL_ADVISE} (advisory): {key} has {n_label} code points (limit {LABEL_CP})")
        _visible_checks(out, key, vis)
        vis_of[key] = vis
        uses_items.append((key, t, any(mk[0] in ("lean", "lines") for mk in marks)))

    # Proof
    steps = _parse_proof(out, body.get(1, []))
    step_items = []
    for s in steps:
        key = s["key"]
        vis, marks, probs = _strip_markers(s["first"])
        for p in probs:
            out.add("LREAD-MARKER", key, p)
        if any(mk[0] == "cite" and mk[1] == sid for mk in marks):
            out.add("LREAD-CITE", key, "a reading may not cite its own statement")
        if not vis and s["first"].strip():
            out.add("LREAD-SHAPE", key, "empty step: no maths text once the markers are cut out")
        _limit(out, "LREAD-STEP-LIMIT", key, "the maths", vis, STEP_SENT, STEP_CP)
        _visible_checks(out, key, vis)
        if s["comment"]:
            if len(s["comment"]) > AI_STEP:
                out.add("LREAD-AI-LIMIT", key, f"the comment has {len(s['comment'])} code points (limit {AI_STEP})")
            _visible_checks(out, key, s["comment"], s["cont"])
        vis_of[key] = vis
        step_items.append((key, s["text"], any(mk[0] in ("lean", "lines") for mk in marks), s["depth"]))

    # About
    about_lines = [ln.rstrip(" \t") for ln in body.get(2, [])]
    while about_lines and not about_lines[0].strip():
        about_lines.pop(0)
    while about_lines and not about_lines[-1].strip():
        about_lines.pop()
    about_vis = " ".join(x.strip() for x in about_lines if x.strip())
    if len(about_vis) > AI_ABOUT:
        out.add("LREAD-AI-LIMIT", "about", f"About has {len(about_vis)} code points (limit {AI_ABOUT})")
    _visible_checks(out, "about", about_vis, about_lines)
    vis_of["about"] = about_vis

    # Not opened
    nots = _bullets(out, body.get(3, []), "n", "Not-opened")
    for key, t in nots:
        _visible_checks(out, key, t.strip())
        vis_of[key] = t.strip()

    all_items = ([(k, t, h) for k, t, h, _d in step_items] + uses_items + [("about", "\n".join(about_lines), None)]
                 + [(k, t, None) for k, t in nots])
    side = _sidecar(out, sidecar_path)
    if out.lines:
        return out.lines, []

    hashes = {k: _sha(t) for k, t, _h in all_items}
    order_now = _sha("\n".join(f"{d}:{hashes[k]}" for k, _t, _h, d in step_items))
    if items_out is not None:          # --items: the rows come from the very `hashes` and `order_now` the status below uses
        items_out.extend((k, hashes[k], _first_words(vis_of[k]).replace("\t", " ")) for k, _t, _h in all_items)
        items_out.append(("order", order_now, ""))
    checked, reasons, stale = set(), [], None
    if side is None:
        reasons.append("no second read")
    else:
        read = {"steps": set(side["steps"]), "uses": set(side["uses"]), "not_opened": set(side["not_opened"])}
        kinds = {"steps": [k for k, _t, _h, _d in step_items], "uses": [k for k, _t, _h in uses_items], "not_opened": [k for k, _t in nots]}
        for kind, ks in kinds.items():
            checked |= {k for k in ks if hashes[k] in read[kind]}
        if side["about"] == hashes["about"]:
            checked.add("about")
        if side["by"].strip().casefold() == side["second_read_by"].strip().casefold():
            reasons.append("by equals second_read_by")
        missing = [k for k, _t, _h in all_items if k not in checked]
        if missing:
            reasons.append("not checked: " + ", ".join('%s "%s"' % (k, _first_words(vis_of[k])) for k in missing))
        if side["order"] != order_now:
            reasons.append("order changed")
        unmatched = {kind: len(read[kind] - {hashes[k] for k in ks}) for kind, ks in kinds.items()}
        about_off = side["about"] != hashes["about"]
        total = sum(unmatched.values()) + (1 if about_off else 0)
        if total:
            stale = (f"  stale read: {total} hash(es) match nothing (steps: {unmatched['steps']}, uses: {unmatched['uses']}, "
                     f"not_opened: {unmatched['not_opened']}, about: {'yes' if about_off else 'no'})")
    no_lean = [k for k, _t, h in all_items if h is False]
    report = [f"READING {sid}: {'draft' if reasons else 'read'}"]
    report += [f"  reason: {r}" for r in reasons]
    if stale:
        report.append(stale)
    report.append(f"  no Lean place ({len(no_lean)}): " + (", ".join(no_lean) if no_lean else "none"))
    report.append(f"  checked with no Lean place: {sum(1 for k in no_lean if k in checked)} of {len(no_lean)}")
    report.append(f"  checked: {len(checked)} of {len(all_items)}")
    report += label_advice
    return [], report


def _real_dir(path):
    try:
        return stat.S_ISDIR(os.lstat(path).st_mode)
    except OSError:
        return False


def _name_refusals(names):
    """The `.md` side of the file-name rules, the one place they live (the check and `--items` both use it): `(mds, collisions, by_name)` for
    the file names `names` (no folders). `mds` are the statement ids (names ending in `.md`, not a bare `.md`); `collisions` are the case-collision
    lines; `by_name` maps a bare `.md` and a name whose extension is `.md` in another letter case to its one refusal line."""
    mds = [n[:-3] for n in names if n.endswith(".md") and n != ".md"]
    by_name = {}
    for n in names:
        if n == ".md":
            by_name[n] = f"LREAD-SHAPE {n} no statement id in the file name"
        elif not n.endswith(".md") and n.lower().endswith(".md"):
            by_name[n] = f"LREAD-SHAPE {n} misnamed: a reading's file name ends in `.md` in lower case"
    return mds, _case_collisions("LREAD-SHAPE", [sid + ".md" for sid in mds]), by_name


def run_dir(folder):
    if not os.path.isdir(folder):
        print(f"not a folder: {folder}", file=sys.stderr)
        return 2
    tail = ".second-read.json"
    names = sorted(n for n in os.listdir(folder) if not _real_dir(os.path.join(folder, n)))   # a real folder is never a reading; a symlink to one is refused
    mds, md_collisions, md_lines = _name_refusals(names)
    sides = {n[:-len(tail)] for n in names if n.endswith(tail) and n != tail}
    refusals, reports = [], []
    try:
        for sid in mds:
            sp = os.path.join(folder, sid + tail) if sid in sides else None
            r, rep = check_reading(os.path.join(folder, sid + ".md"), sp, statement_id=sid)
            refusals += r
            reports += rep
    except (OSError, UnicodeDecodeError) as e:
        print(f"cannot read input: {e}", file=sys.stderr)
        return 2
    for sid in sorted(sides - set(mds)):
        refusals.append(f"LREAD-SIDECAR {sid} the sidecar has no reading beside it ({sid}.md)")
        if _unsafe_why(sid):
            refusals.append(f"LREAD-SIDECAR {sid}{tail} not a safe file name: {_unsafe_why(sid)}")
    refusals += md_collisions + _case_collisions("LREAD-SIDECAR", [sid + tail for sid in sorted(sides)])
    for n in names:
        if n in md_lines:
            refusals.append(md_lines[n])
        elif n == tail:
            refusals.append(f"LREAD-SIDECAR {n} no statement id in the file name")
        elif n.endswith(tail) or n.endswith(".md"):
            continue
        elif n.lower().replace("_", "-").endswith(tail):
            refusals.append(f"LREAD-SIDECAR {n} misnamed: a sidecar's file name is `<statement id>{tail}`")
    if not mds and not refusals:
        print(f"CHECKED NOTHING: no reading in {folder}")
        return 1
    if refusals:
        for r in refusals:
            print(r)
        print("REFUSED: nothing written", file=sys.stderr)
        return 1
    for ln in reports:
        print(ln)
    return 0


def run_items(path):
    """`--items PATH`: print, per reading, the hashes the tool derives (never reads a sidecar). Output is buffered, so an input that
    cannot be read prints nothing on stdout."""
    out, refused = [], False
    try:
        if os.path.isdir(path):
            names = sorted(n for n in os.listdir(path) if not _real_dir(os.path.join(path, n)))
        else:
            names = [os.path.basename(path)]
        mds, collisions, by_name = _name_refusals(names)
        tail = collisions + [by_name[n] for n in names if n in by_name]
        if os.path.isdir(path):
            first = {}
            for sid in mds:
                first.setdefault(sid.lower(), []).append(sid)
            targets = [(sid, os.path.join(path, sid + ".md"), len(first[sid.lower()]) > 1) for sid in mds]
            if not mds and not tail:
                print(f"CHECKED NOTHING: no reading in {path}")
                return 1
        elif mds or tail:
            targets = [(sid, path, False) for sid in mds]
        else:
            raise OSError(f"{path} is neither a folder nor a reading (a `.md` file)")
        for sid, md, collided in targets:
            rows = []
            refs, _rep = check_reading(md, None, statement_id=sid, items_out=rows)
            if refs or collided:                  # a name the check refuses is no view to sign: its refusals are in `tail`
                out += refs
                refused = True
            else:
                out.append("READING " + sid)
                out += ["%s\t%s" % row[:2] if row[0] == "order" else "%s\t%s\t%s" % row for row in rows]
    except (OSError, UnicodeDecodeError) as e:
        print(f"cannot read input: {e}", file=sys.stderr)
        return 2
    out += tail
    for ln in out:
        print(ln)
    if refused or tail:
        print("REFUSED: nothing written", file=sys.stderr)
        return 1
    return 0


def main(a, selftest_first=True):
    if a[1:] == ["--selftest"]:
        return selftest()
    pos, items = [], 0
    for x in a[1:]:
        if x == "--items":
            items += 1
        elif x.startswith("--"):
            print(f"unknown option {x}", file=sys.stderr)
            print(USAGE, file=sys.stderr)
            return 2
        else:
            pos.append(x)
    if items > 1 or len(pos) != 1:
        print(USAGE, file=sys.stderr)
        return 2
    if selftest_first and selftest_quiet() != 0:
        print("REFUSED: selftest failed; no result reported", file=sys.stderr)
        return 4
    return run_items(pos[0]) if items else run_dir(pos[0])


# ---------------------------------------------------------------- self-test
# Hashes in the cells are computed HERE from the item text written out by hand, never by the tool, so a wrong hash domain
# in the tool cannot agree with itself.

def _h(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


BASE_MD = """## What this proof uses
- Standing assumptions: those of the statement, for the data `D`.
- Lemma Alpha, bounded sums: the sum of the first `n` terms is at most `n²`. {lean Toy.Alpha.sum_le}
- Lemma Beta, sign: the quantity `q` is positive. {lean Toy.Beta.pos}

## Proof
1. By Lemma Alpha, the sum `S` is at most `n²`. {lean lines 10-12}
2. Split the range in two parts. {lean lines 13-20} {ai}
   The split point is chosen so both parts have equal weight.
   1. The left part is bounded by Lemma Alpha. {lean Toy.Alpha.sum_le}
   2. The right part is positive by Lemma Beta. {lean lines 16-18}
3. Combine the parts; the total is at most `2 n²`.

## About this proof
The proof adds two bounds and nothing else. It opens no proof of the lemmas.

## Not opened
- The proof of Lemma Alpha.
- The proof of Lemma Beta.
"""

# (key, text that is hashed), steps in pre-order first, then Uses, about, Not-opened.
BASE_ITEMS = [
    ("1", "By Lemma Alpha, the sum `S` is at most `n²`. {lean lines 10-12}"),
    ("2", "Split the range in two parts. {lean lines 13-20} {ai}\n   The split point is chosen so both parts have equal weight."),
    ("2.1", "The left part is bounded by Lemma Alpha. {lean Toy.Alpha.sum_le}"),
    ("2.2", "The right part is positive by Lemma Beta. {lean lines 16-18}"),
    ("3", "Combine the parts; the total is at most `2 n²`."),
    ("u1", "Standing assumptions: those of the statement, for the data `D`."),
    ("u2", "Lemma Alpha, bounded sums: the sum of the first `n` terms is at most `n²`. {lean Toy.Alpha.sum_le}"),
    ("u3", "Lemma Beta, sign: the quantity `q` is positive. {lean Toy.Beta.pos}"),
    ("about", "The proof adds two bounds and nothing else. It opens no proof of the lemmas."),
    ("n1", "The proof of Lemma Alpha."),
    ("n2", "The proof of Lemma Beta."),
]
STEP_KEYS = ["1", "2", "2.1", "2.2", "3"]


def _order_of(items):
    lines = ["%d:%s" % (k.count("."), _h(t)) for k, t in items if k in STEP_KEYS or (k[0].isdigit())]
    return _h("\n".join(lines))


def _kind_of(k):
    return "steps" if k[0].isdigit() else ("uses" if k[0] == "u" else ("about" if k == "about" else "not_opened"))


def _sc(items=None, by="Ada", second="Bo", date="2026-11-28", order=None, drop=(), edit=None, top=None):
    """A sidecar as a dict, built from hand-written item texts: it records WHAT WAS READ (lists of hashes, one string for
    About), not where. `drop` leaves the named items' hashes out of their list."""
    items = BASE_ITEMS if items is None else items
    kept = [(k, t) for k, t in items if k not in drop]
    d = {"by": by, "second_read_by": second, "date": date, "order": order if order is not None else _order_of(items),
         "steps": [_h(t) for k, t in kept if _kind_of(k) == "steps"],
         "uses": [_h(t) for k, t in kept if _kind_of(k) == "uses"],
         "not_opened": [_h(t) for k, t in kept if _kind_of(k) == "not_opened"],
         "about": next((_h(t) for k, t in kept if k == "about"), _h("(About not read)"))}
    if edit:
        edit(d)
    if top:
        d.update(top)
    return d


def _js(d):
    return json.dumps(d)


GOOD_SC = _js(_sc())

# The visible first line of each base item (markers cut out): what the report quotes as the item's first words.
BASE_VIS = {
    "1": "By Lemma Alpha, the sum `S` is at most `n²`.", "2": "Split the range in two parts.",
    "2.1": "The left part is bounded by Lemma Alpha.", "2.2": "The right part is positive by Lemma Beta.",
    "3": "Combine the parts; the total is at most `2 n²`.",
    "u1": "Standing assumptions: those of the statement, for the data `D`.",
    "u2": "Lemma Alpha, bounded sums: the sum of the first `n` terms is at most `n²`.",
    "u3": "Lemma Beta, sign: the quantity `q` is positive.",
    "about": "The proof adds two bounds and nothing else. It opens no proof of the lemmas.",
    "n1": "The proof of Lemma Alpha.", "n2": "The proof of Lemma Beta.",
}


def _fw(text):
    """The first 6 words or 40 code points of `text`, whichever is shorter (the test's own copy of the rule)."""
    return " ".join(text.split()[:6])[:40].rstrip()


def _nc(*pairs):
    """The expected `not checked` reason line for (current path key, visible text) pairs."""
    return "  reason: not checked: " + ", ".join('%s "%s"' % (k, _fw(t)) for k, t in pairs)


def _v(k):
    return (k, BASE_VIS[k])


def _stale(steps=0, uses=0, not_opened=0, about=False):
    return "  stale read: %d hash(es) match nothing (steps: %d, uses: %d, not_opened: %d, about: %s)" % (
        steps + uses + not_opened + (1 if about else 0), steps, uses, not_opened, "yes" if about else "no")


def _mini_md(proof, about="Text."):
    return "## What this proof uses\n\n## Proof\n" + proof + "\n## About this proof\n" + about + "\n\n## Not opened\n"


def _mini_sc(step_texts, depths, steps=None, order_depths=None):
    """A sidecar for a reading with no Uses and no Not-opened lines and the About text `Text.`; `steps` overrides the list."""
    od = depths if order_depths is None else order_depths
    return _js({"by": "A", "second_read_by": "B", "date": "2026-11-28", "order": _h("\n".join("%d:%s" % (d, _h(t)) for t, d in zip(step_texts, od))),
                "steps": [_h(t) for t in step_texts] if steps is None else steps, "uses": [], "not_opened": [], "about": _h("Text.")})


def _sub(md, old, new):
    assert old in md, f"fixture bug: {old!r} not in the reading"
    return md.replace(old, new, 1)


def _put(d, name, data):
    with open(os.path.join(d, name), "wb") as f:
        f.write(data if isinstance(data, bytes) else data.encode("utf-8"))


def _rd(md, sc=None, stem="toy"):
    """(refusals, report) of one planted reading; sc is the sidecar text (or bytes), None for no sidecar."""
    with tempfile.TemporaryDirectory() as d:
        _put(d, stem + ".md", md)
        sp = None
        if sc is not None:
            _put(d, stem + ".second-read.json", sc)
            sp = os.path.join(d, stem + ".second-read.json")
        return check_reading(os.path.join(d, stem + ".md"), sp)


def _cli(files, args=None):
    """(rc, stdout lines, stderr) of the CLI over a planted folder; files is {name: text}."""
    with tempfile.TemporaryDirectory() as d:
        for n, t in files.items():
            if t is None:
                os.mkdir(os.path.join(d, n))
            else:
                _put(d, n, t)
        argv = ["check_layered_readings.py"] + (args if args is not None else [d])
        buf, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(err):
            rc = main(argv, selftest_first=False)
        return rc, [x for x in buf.getvalue().split("\n") if x], err.getvalue()


def _eq(actual, expected):
    return actual == expected, f"expected {expected!r}, got {actual!r}"


def _codes(refs):
    return [r.split(" ", 1)[0] for r in refs]


def _only(refs, code, n=1, where=None, msg=None):
    """Exactly n refusal lines, all of `code`; optionally one of them has `where` as its second token and `msg` in its text."""
    got = _codes(refs)
    ok = got == [code] * n
    if ok and where is not None:
        ok = any(r.split(" ", 2)[1] == where for r in refs)
    if ok and msg is not None:
        ok = any(msg in r for r in refs)
    return ok, f"expected {n} x {code} (where {where!r}, msg {msg!r}), got {refs!r}"


def _reasons(rep):
    return [x for x in rep if x.startswith("  reason: ")]


def _rs(rep):
    """The reason lines except `order changed`: a reworded step changes the hash the order is taken over, so that line
    comes with every stale step (case S4 pins it); the cells that name keys look at the key line alone."""
    return [x for x in _reasons(rep) if x != "  reason: order changed"]


def _step1(maths, md=BASE_MD):
    return _sub(md, "By Lemma Alpha, the sum `S` is at most `n²`. {lean lines 10-12}", maths + " {lean lines 10-12}")


def _gives(text, md=BASE_MD):
    return _sub(md, "- Lemma Beta, sign: the quantity `q` is positive. {lean Toy.Beta.pos}", "- Lemma Gamma, long: " + text + " {lean Toy.Gamma.x}")


def _comment1(text, md=BASE_MD):
    return _sub(md, "The split point is chosen so both parts have equal weight.", text)


def _about(text, md=BASE_MD):
    return _sub(md, "The proof adds two bounds and nothing else. It opens no proof of the lemmas.", text)


FULL_READ = ["READING toy: read", "  no Lean place (2): 3, u1", "  checked with no Lean place: 2 of 2", "  checked: 11 of 11"]


def _selftest_cases():
    cases = []

    def case(cid, desc):
        def deco(fn):
            cases.append((cid, desc, fn))
            return fn
        return deco

    # ---- S: status, X: the absent / missing / stale hash are not refusals
    @case("S1", "[S,D,R] a valid reading with a matching sidecar is `read`: no refusal, the exact report block")
    def _():
        return _eq(_rd(BASE_MD, GOOD_SC), ([], FULL_READ))

    @case("S2", "[S,X] an absent sidecar: `draft`, reason `no second read`, no refusal, 0 of 11 checked")
    def _():
        refs, rep = _rd(BASE_MD)
        return _eq((refs, rep[0], _rs(rep), "  checked: 0 of 11" in rep), ([], "READING toy: draft", ["  reason: no second read"], True))

    @case("S2b", "[X] a sidecar path that names no file is an absent sidecar")
    def _():
        with tempfile.TemporaryDirectory() as d:
            _put(d, "toy.md", BASE_MD)
            refs, rep = check_reading(os.path.join(d, "toy.md"), os.path.join(d, "toy.second-read.json"))
        return _eq((refs, rep[0], _rs(rep)), ([], "READING toy: draft", ["  reason: no second read"]))

    @case("S2c", "[X] sidecar_path None means no sidecar even when a file sits beside the reading")
    def _():
        with tempfile.TemporaryDirectory() as d:
            _put(d, "toy.md", BASE_MD)
            _put(d, "toy.second-read.json", GOOD_SC)
            refs, rep = check_reading(os.path.join(d, "toy.md"))
        return _eq((refs, rep[0]), ([], "READING toy: draft"))

    @case("S3", "[S] `by` equal to `second_read_by` is `draft` with reason `by equals second_read_by` and nothing else")
    def _():
        refs, rep = _rd(BASE_MD, _js(_sc(by="Ada", second="Ada")))
        return _eq((refs, rep[0], _rs(rep)), ([], "READING toy: draft", ["  reason: by equals second_read_by"]))

    @case("S4", "[S,X,O] one stale hash (step 2.2 reworded) is `draft`, naming the key, not a refusal; the order hash is over the "
                "current step hashes, so `order changed` comes with it (the literal contract)")
    def _():
        md = _sub(BASE_MD, "positive by Lemma Beta.", "positive by Lemma Gamma.")
        refs, rep = _rd(md, GOOD_SC)
        return _eq((refs, rep[0], _reasons(rep), "  checked: 10 of 11" in rep, _stale(steps=1) in rep),
                   ([], "READING toy: draft", [_nc(("2.2", "The right part is positive by Lemma Gamma.")), "  reason: order changed"], True, True))

    @case("S5", "[S,X] a hash left out of the sidecar for an existing sub-step (2.1): `draft` naming it by path and first words, not a refusal; "
                "the order hash is unchanged, so no `order changed`")
    def _():
        refs, rep = _rd(BASE_MD, _js(_sc(drop=("2.1",))))
        return _eq((refs, rep[0], _reasons(rep)), ([], "READING toy: draft", [_nc(_v("2.1"))]))

    @case("S5b", "[S,X] hashes left out for a step with no Lean place (3) and a Uses line with none (u1): both named, steps before Uses")
    def _():
        refs, rep = _rd(BASE_MD, _js(_sc(drop=("3", "u1"))))
        return _eq((refs, _reasons(rep)), ([], [_nc(_v("3"), _v("u1"))]))

    @case("S6", "[K] `not checked` lists steps in pre-order, then Uses, then about, then Not-opened lines")
    def _():
        md = BASE_MD
        for old, new in [("Combine the parts", "Join the parts"), ("for the data `D`", "for the data `E`"), ("two bounds", "three bounds"),
                         ("proof of Lemma Beta.", "proof of Lemma Gamma."), ("By Lemma Alpha, the sum", "By Lemma Alpha the sum")]:
            md = _sub(md, old, new)
        refs, rep = _rd(md, GOOD_SC)
        return _eq((refs, _reasons(rep), _stale(steps=2, uses=1, not_opened=1, about=True) in rep),
                   ([], [_nc(("1", "By Lemma Alpha the sum `S` is at most `n²`."), ("3", "Join the parts; the total is at most `2 n²`."),
                              ("u1", "Standing assumptions: those of the statement, for the data `E`."),
                              ("about", "The proof adds three bounds and nothing else. It opens no proof of the lemmas."),
                              ("n2", "The proof of Lemma Gamma.")), "  reason: order changed"], True))

    @case("S7", "[S,O] a changed Uses line makes the reading `draft` naming `u2`; a Uses line is not in the order hash, so NO `order changed`")
    def _():
        refs, rep = _rd(_sub(BASE_MD, "first `n` terms", "first `m` terms"), GOOD_SC)
        return _eq((refs, rep[0], _reasons(rep), _stale(uses=1) in rep),
                   ([], "READING toy: draft", [_nc(("u2", "Lemma Alpha, bounded sums: the sum of the first `m` terms is at most `n²`."))], True))

    @case("S8", "[S,O] a changed About makes the reading `draft` naming `about`, with no `order changed`")
    def _():
        refs, rep = _rd(_sub(BASE_MD, "two bounds", "three bounds"), GOOD_SC)
        return _eq((refs, rep[0], _reasons(rep), _stale(about=True) in rep),
                   ([], "READING toy: draft",
                    [_nc(("about", "The proof adds three bounds and nothing else. It opens no proof of the lemmas."))], True))

    @case("S9", "[S,O] a changed Not-opened line makes the reading `draft` naming `n2` (not n1), with no `order changed`")
    def _():
        refs, rep = _rd(_sub(BASE_MD, "proof of Lemma Beta.", "proof of Lemma Beta in full."), GOOD_SC)
        return _eq((refs, rep[0], _reasons(rep), _stale(not_opened=1) in rep),
                   ([], "READING toy: draft", [_nc(("n2", "The proof of Lemma Beta in full."))], True))

    @case("S10", "[T,S] a changed comment under step 2 stales `2` only; its sub-steps stay checked")
    def _():
        refs, rep = _rd(_comment1("The split point is chosen so the parts differ."), GOOD_SC)
        return _eq((refs, _reasons(rep)), ([], [_nc(_v("2")), "  reason: order changed"]))

    @case("S11", "[T] a changed sub-step (2.1) stales `2.1` only; the parent's hash does not include its sub-steps")
    def _():
        refs, rep = _rd(_sub(BASE_MD, "The left part is bounded", "The left part is also bounded"), GOOD_SC)
        return _eq((refs, _reasons(rep)), ([], [_nc(("2.1", "The left part is also bounded by Lemma Alpha.")), "  reason: order changed"]))

    @case("S12", "[T] the markers are part of the hashed text: a changed line range stales `1`")
    def _():
        refs, rep = _rd(_sub(BASE_MD, "lines 10-12", "lines 10-13"), GOOD_SC)
        return _eq((refs, _reasons(rep)), ([], [_nc(_v("1")), "  reason: order changed"]))

    @case("S13", "[S] reasons at once, in the order: by equals second_read_by, then not checked, then order changed")
    def _():
        refs, rep = _rd(_sub(BASE_MD, "Combine the parts", "Join the parts"), _js(_sc(by="Ada", second="Ada")))
        return _eq(_reasons(rep), ["  reason: by equals second_read_by", _nc(("3", "Join the parts; the total is at most `2 n²`.")),
                                   "  reason: order changed"])

    @case("S14", "[O,S] a stale `order` alone, every hash matching: `draft`, the only reason is `order changed`")
    def _():
        refs, rep = _rd(BASE_MD, _js(_sc(order="0" * 64)))
        return _eq((refs, rep[0], _reasons(rep)), ([], "READING toy: draft", ["  reason: order changed"]))

    @case("S15", "[O,S] (a) a reorder of two top steps (1 and 3 swapped, numbers rewritten 1,2,3) leaves EVERY item checked and the reading `draft` "
                 "with exactly one reason line, `order changed`, no `not checked`, no stale line")
    def _():
        md = _sub(BASE_MD, "1. By Lemma Alpha, the sum `S` is at most `n²`. {lean lines 10-12}", "1. Combine the parts; the total is at most `2 n²`.")
        md = _sub(md, "3. Combine the parts; the total is at most `2 n²`.", "3. By Lemma Alpha, the sum `S` is at most `n²`. {lean lines 10-12}")
        refs, rep = _rd(md, GOOD_SC)
        return _eq((refs, rep[0], _reasons(rep), "  checked: 11 of 11" in rep, [x for x in rep if x.startswith("  stale")]),
                   ([], "READING toy: draft", ["  reason: order changed"], True, []))

    @case("INS1", "[O,S] (b) one new step inserted in front: only that step is `not checked` (the others moved path but their hashes are in the "
                  "list), plus `order changed`, and NO refusal")
    def _():
        md = _sub(BASE_MD, "\n1. By Lemma", "\n1. A new opening step.\n1. By Lemma")
        refs, rep = _rd(md, GOOD_SC)
        return _eq((refs, rep[0], _reasons(rep), "  checked: 11 of 12" in rep),
                   ([], "READING toy: draft", [_nc(("1", "A new opening step.")), "  reason: order changed"], True))

    @case("MOVE1", "[O,S] (d) a sub-step moved under another parent, and a sub-step promoted to the top level: every item checked, `order changed` only")
    def _():
        orig = ["Alpha.", "Beta.", "Gamma."]
        sc = _mini_sc(orig, [0, 1, 0])
        under = _rd(_mini_md("1. Alpha.\n2. Gamma.\n   1. Beta.\n"), sc)
        promo = _rd(_mini_md("1. Alpha.\n2. Beta.\n3. Gamma.\n"), sc)
        same = _rd(_mini_md("1. Alpha.\n   1. Beta.\n2. Gamma.\n"), sc)
        return _eq([(r[0], r[1][0], _reasons(r[1]), "  checked: 4 of 4" in r[1]) for r in (under, promo, same)],
                   [([], "READING toy: draft", ["  reason: order changed"], True)] * 2 + [([], "READING toy: read", [], True)])

    @case("DUP1", "[S] (e) identical texts of two steps share one hash: one hash in the list checks both")
    def _():
        t = "Same words here."
        refs, rep = _rd(_mini_md("1. %s\n2. %s\n" % (t, t)), _mini_sc([t, t], [0, 0], steps=[_h(t)]))
        return _eq((refs, rep[0], "  checked: 3 of 3" in rep), ([], "READING toy: read", True))

    @case("DUP2", "[X] (h) a duplicate hash inside one list is accepted: no refusal, the reading stays `read`")
    def _():
        refs, rep = _rd(BASE_MD, _js(_sc(edit=lambda d: d.update({"steps": d["steps"] * 2, "uses": d["uses"] + d["uses"]}))))
        return _eq((refs, rep[0]), ([], "READING toy: read"))

    @case("USW1", "[O] swapping two Uses lines leaves the reading `read`: Uses order is not part of the order hash")
    def _():
        l2 = "- Lemma Alpha, bounded sums: the sum of the first `n` terms is at most `n²`. {lean Toy.Alpha.sum_le}"
        l3 = "- Lemma Beta, sign: the quantity `q` is positive. {lean Toy.Beta.pos}"
        return _eq(_rd(BASE_MD.replace(l2 + "\n" + l3, l3 + "\n" + l2), GOOD_SC), ([], FULL_READ))

    @case("USI1", "[O,S] (c) a new Uses line inserted in front: only it is `not checked`, and there is no `order changed`")
    def _():
        refs, rep = _rd(_sub(BASE_MD, "\n- Standing assumptions", "\n- Extra assumption: nothing more.\n- Standing assumptions"), GOOD_SC)
        return _eq((refs, _reasons(rep)), ([], [_nc(("u1", "Extra assumption: nothing more."))]))

    @case("S16", "[T] renumbering only (numbers rewritten, texts and order the same) stays `read`")
    def _():
        md = BASE_MD
        for old, new in [("\n1. By", "\n7. By"), ("\n2. Split", "\n9. Split"), ("\n3. Combine", "\n40. Combine"),
                         ("   1. The left", "   4. The left"), ("   2. The right", "   5. The right")]:
            md = _sub(md, old, new)
        return _eq(_rd(md, GOOD_SC), ([], FULL_READ))

    @case("S17", "[S,D] a step with no Lean place, checked, keeps the reading `read` and is counted; unchecked it makes `draft`")
    def _():
        good = _rd(BASE_MD, GOOD_SC)[1]
        bad = _rd(BASE_MD, _js(_sc(drop=("3",))))[1]
        return _eq((good[1:3], bad[0], _reasons(bad)), (["  no Lean place (2): 3, u1", "  checked with no Lean place: 2 of 2"], "READING toy: draft", [_nc(_v("3"))]))

    @case("S18", "[D] with an absent sidecar the report still lists the steps with no Lean place, and 0 of them checked")
    def _():
        rep = _rd(BASE_MD)[1]
        return _eq(("  no Lean place (2): 3, u1" in rep, "  checked with no Lean place: 0 of 2" in rep), (True, True))

    @case("S19", "[D] a reading in which every item has a Lean place reports `no Lean place (0): none` and `checked with no Lean place: 0 of 0`")
    def _():
        md = _sub(BASE_MD, "- Standing assumptions: those of the statement, for the data `D`.", "- Standing assumptions: those of the statement. {lean Toy.D}")
        md = _sub(md, "3. Combine the parts; the total is at most `2 n²`.", "3. Combine the parts. {lean lines 21-22}")
        items = [(k, t) for k, t in BASE_ITEMS]
        items = [("u1", "Standing assumptions: those of the statement. {lean Toy.D}") if k == "u1" else (k, t) for k, t in items]
        items = [("3", "Combine the parts. {lean lines 21-22}") if k == "3" else (k, t) for k, t in items]
        refs, rep = _rd(md, _js(_sc(items=items)))
        return _eq((refs, rep), ([], ["READING toy: read", "  no Lean place (0): none", "  checked with no Lean place: 0 of 0", "  checked: 11 of 11"]))

    # ---- T: the hash domain
    @case("T1", "[T] trailing blanks on a step line, a comment line, a Uses line, an About line and a Not-opened line change nothing")
    def _():
        md = BASE_MD
        for old in ["`n²`. {lean lines 10-12}", "have equal weight.", "for the data `D`.", "and nothing else. It opens no proof of the lemmas.", "proof of Lemma Alpha."]:
            md = _sub(md, old, old + " \t ")
        return _eq(_rd(md, GOOD_SC), ([], FULL_READ))

    @case("T2", "[T] a CRLF file hashes like the same file with LF")
    def _():
        return _eq(_rd(BASE_MD.replace("\n", "\r\n").encode("utf-8"), GOOD_SC), ([], FULL_READ))

    @case("T3", "[T] a comment's indent is part of the text as written: 3 spaces to 4 stales `2`")
    def _():
        refs, rep = _rd(_sub(BASE_MD, "   The split point", "    The split point"), GOOD_SC)
        return _eq((refs, _reasons(rep)), ([], [_nc(_v("2")), "  reason: order changed"]))

    @case("T4", "[T] no Unicode normalisation: a composed letter against its decomposed form stales the step")
    def _():
        items = [("1", "By the café lemma. {lean lines 10-12}") if k == "1" else (k, t) for k, t in BASE_ITEMS]
        md = _step1("By the café lemma.")
        ok = _rd(md, _js(_sc(items=items)))
        bad = _rd(_step1("By the café lemma."), _js(_sc(items=items)))
        return _eq((ok[0], ok[1][0], bad[1][0], _reasons(bad[1])),
                   ([], "READING toy: read", "READING toy: draft", [_nc(("1", "By the café lemma.")), "  reason: order changed"]))

    @case("T5", "[T] blank lines at both ends of the About section are dropped")
    def _():
        md = _sub(BASE_MD, "## About this proof\n", "## About this proof\n\n\n")
        md = _sub(md, "lemmas.\n\n## Not opened", "lemmas.\n\n\n\n## Not opened")
        return _eq(_rd(md, GOOD_SC), ([], FULL_READ))

    @case("T6", "[T] extra blank lines between steps and between Uses lines change nothing")
    def _():
        md = _sub(BASE_MD, "\n2. Split", "\n\n\n2. Split")
        md = _sub(md, "\n3. Combine", "\n\n3. Combine")
        md = _sub(md, "\n- Lemma Beta, sign", "\n\n- Lemma Beta, sign")
        return _eq(_rd(md, GOOD_SC), ([], FULL_READ))

    @case("T7", "[T] a blank line inside a comment is kept in the hashed text (as written)")
    def _():
        md = _sub(BASE_MD, "\n2. Split", "\n   First paragraph here.\n\n   Second paragraph here.\n2. Split")
        # step 1 now carries a two-paragraph comment
        t1 = "By Lemma Alpha, the sum `S` is at most `n²`. {lean lines 10-12}\n   First paragraph here.\n\n   Second paragraph here."
        items = [("1", t1) if k == "1" else (k, t) for k, t in BASE_ITEMS]
        items_no_blank = [("1", t1.replace("\n\n", "\n")) if k == "1" else (k, t) for k, t in BASE_ITEMS]
        return _eq((_rd(md, _js(_sc(items=items)))[1][0], _rd(md, _js(_sc(items=items_no_blank)))[1][0]), ("READING toy: read", "READING toy: draft"))

    @case("T8", "[T] the number token takes the blanks after it: `1.   By` hashes like `1. By`")
    def _():
        return _eq(_rd(_sub(BASE_MD, "\n1. By", "\n1.   By"), GOOD_SC), ([], FULL_READ))

    @case("T9", "[T] the bullet takes the blanks after it: `-   Lemma` hashes like `- Lemma`")
    def _():
        return _eq(_rd(_sub(BASE_MD, "- Lemma Beta, sign", "-   Lemma Beta, sign"), GOOD_SC), ([], FULL_READ))

    @case("T10", "[T] a sub-step's own text is hashed after removing its indent and number: sub-step 2.2 matches `The right part ...`")
    def _():
        def edit(d):
            d["steps"][3] = _h("   2. The right part is positive by Lemma Beta. {lean lines 16-18}")   # the 4th step read is 2.2
        refs, rep = _rd(BASE_MD, _js(_sc(edit=edit)))
        return _eq((_reasons(rep), _stale(steps=1) in rep), ([_nc(_v("2.2"))], True))

    @case("O1", "[O] the order hash is over steps only, `<depth>:<hash>` lines joined by LF: a sidecar built by hand from it matches")
    def _():
        lines = ["0:" + _h(BASE_ITEMS[0][1]), "0:" + _h(BASE_ITEMS[1][1]), "1:" + _h(BASE_ITEMS[2][1]), "1:" + _h(BASE_ITEMS[3][1]), "0:" + _h(BASE_ITEMS[4][1])]
        return _eq(_rd(BASE_MD, _js(_sc(order=_h("\n".join(lines)))))[1][0], "READING toy: read")

    @case("O2", "[O] the depth is part of each order line: a sidecar whose order was taken with every depth 0 does not match a reading with a sub-step")
    def _():
        md = _mini_md("1. Alpha.\n   1. Beta.\n2. Gamma.\n")
        texts = ["Alpha.", "Beta.", "Gamma."]
        right = _rd(md, _mini_sc(texts, [0, 1, 0]))[1]
        flat = _rd(md, _mini_sc(texts, [0, 1, 0], order_depths=[0, 0, 0]))[1]
        return _eq((right[0], _reasons(flat)), ("READING toy: read", ["  reason: order changed"]))

    # ---- shape
    def swap(old, new):
        return _rd(_sub(BASE_MD, old, new))[0]

    @case("SH1", "[L] the old heading `## Uses`: exactly one LREAD-SHAPE, the message names `## What this proof uses`")
    def _():
        return _only(swap("## What this proof uses", "## Uses"), "LREAD-SHAPE", msg="## What this proof uses")

    @case("SH1b", "[L] the old heading `## Cited results`: exactly one LREAD-SHAPE naming the new heading")
    def _():
        return _only(swap("## What this proof uses", "## Cited results"), "LREAD-SHAPE", msg="## What this proof uses")

    @case("SH2", "[L] a missing heading is LREAD-SHAPE: exactly one refusal for `## Not opened`; only SHAPE refusals when any of the other three is missing")
    def _():
        one = _only(swap("## Not opened\n", ""), "LREAD-SHAPE")
        rest = [set(_codes(swap(h, ""))) for h in ["## About this proof\n", "## Proof\n", "## What this proof uses\n"]]
        return one[0] and rest == [{"LREAD-SHAPE"}] * 3, repr((one[1], rest))

    @case("SH3", "[L] exactly 12 top steps passes, 13 is one LREAD-SHAPE")
    def _():
        def md(n):
            body = "".join("%d. Step number %d is short.\n" % (i, i) for i in range(1, n + 1))
            return "## What this proof uses\n- Standing: those.\n\n## Proof\n" + body + "\n## About this proof\nText.\n\n## Not opened\n- Nothing.\n"
        return _eq((_rd(md(12))[0], _codes(_rd(md(13))[0])), ([], ["LREAD-SHAPE"]))

    @case("SH4", "[L] two levels below the top (2.1.1) passes, three (2.1.1.1) is one LREAD-SHAPE")
    def _():
        two = _sub(BASE_MD, "   2. The right part", "      1. Deep one.\n   2. The right part")
        three = _sub(two, "      1. Deep one.", "      1. Deep one.\n         1. Too deep.")
        return _eq((_rd(two)[0], _codes(_rd(three)[0])), ([], ["LREAD-SHAPE"]))

    @case("SH5", "[L] a Proof with no step is LREAD-SHAPE (one refusal)")
    def _():
        md = "## What this proof uses\n- Standing: those.\n\n## Proof\n\n## About this proof\nText.\n\n## Not opened\n- Nothing.\n"
        return _only(_rd(md)[0], "LREAD-SHAPE")

    @case("SH6", "[L] a line in Proof that is not numbered (a bullet) is LREAD-SHAPE")
    def _():
        return _only(swap("3. Combine the parts", "- Combine the parts"), "LREAD-SHAPE")

    @case("SH7", "[L] text under a step that is not indented below the step's number is LREAD-SHAPE")
    def _():
        return _only(swap("   The split point is chosen", "The split point is chosen"), "LREAD-SHAPE")

    @case("SH8", "[L] the headings must be exact and in order: an unknown heading, a duplicate and a swapped pair are each LREAD-SHAPE")
    def _():
        unknown = _rd(BASE_MD + "\n## Extra\nText.\n")[0]
        dup = _rd(BASE_MD + "\n## Not opened\n- Again.\n")[0]
        swapped = _rd(_sub(_sub(BASE_MD, "## About this proof", "## @@"), "## Not opened", "## About this proof").replace("## @@", "## Not opened"))[0]
        return _eq((set(_codes(unknown)), set(_codes(dup)), set(_codes(swapped))), ({"LREAD-SHAPE"},) * 3)

    @case("SH9", "[L] text before the first heading is LREAD-SHAPE")
    def _():
        return _only(_rd("A title line.\n\n" + BASE_MD)[0], "LREAD-SHAPE")

    @case("SH10", "[L] a Uses or Not-opened line that is not a `- ` bullet is LREAD-SHAPE")
    def _():
        a = _only(swap("- Lemma Beta, sign", "Lemma Beta, sign"), "LREAD-SHAPE")
        b = _only(swap("- The proof of Lemma Beta.", "The proof of Lemma Beta."), "LREAD-SHAPE")
        return a[0] and b[0], repr((a[1], b[1]))

    @case("SH11", "[L] a step with a number token and no text is LREAD-SHAPE")
    def _():
        return _only(swap("3. Combine the parts; the total is at most `2 n²`.", "3."), "LREAD-SHAPE")

    @case("SH12", "[L] a Uses section with no bullet and a Not-opened section with none are accepted (a reading may use or leave nothing)")
    def _():
        md = _sub(BASE_MD, "- The proof of Lemma Alpha.\n- The proof of Lemma Beta.\n", "")
        md = _sub(md, "- Standing assumptions: those of the statement, for the data `D`.\n- Lemma Alpha, bounded sums: the sum of the first `n` terms is at most `n²`. {lean Toy.Alpha.sum_le}\n- Lemma Beta, sign: the quantity `q` is positive. {lean Toy.Beta.pos}\n", "")
        return _eq(_rd(md)[0], [])

    @case("SH13", "[L] positions, not written numbers, make the keys: steps numbered 5, 5, 5 are three steps `1`, `2`, `3`")
    def _():
        md = _mini_md("5. One.\n5. Two.\n5. Three.\n")
        return _eq(_rd(md, _mini_sc(["One.", "Two.", "Three."], [0, 0, 0])),
                   ([], ["READING toy: read", "  no Lean place (3): 1, 2, 3", "  checked with no Lean place: 3 of 3", "  checked: 4 of 4"]))

    # ---- markers
    @case("M1", "[V] a `{ai}` left in a comment is exactly one LREAD-MARKER (naming the item)")
    def _():
        return _only(swap("have equal weight.", "have equal weight. {ai}"), "LREAD-MARKER", where="toy#2")

    @case("M2", "[V] a leftover `{lean` in About and a leftover `{cite` in a Not-opened line are LREAD-MARKER")
    def _():
        a = _only(_rd(_about("The proof is plain {lean X}."))[0], "LREAD-MARKER", where="toy#about")
        b = _only(swap("- The proof of Lemma Beta.", "- The proof of {cite other}."), "LREAD-MARKER", where="toy#n2")
        return a[0] and b[0], repr((a[1], b[1]))

    @case("M3", "[V] an unknown marker on a step is LREAD-MARKER")
    def _():
        return _only(swap("3. Combine the parts; the total is at most `2 n²`.", "3. Combine the parts. {note here}"), "LREAD-MARKER", where="toy#3")

    @case("M4", "[V] an unclosed brace on a step is LREAD-MARKER")
    def _():
        return _only(swap("3. Combine the parts; the total is at most `2 n²`.", "3. Combine the parts. {lean Toy.X"), "LREAD-MARKER", where="toy#3")

    @case("M5", "[V] malformed markers (`{lean}`, `{cite}`, `{lean lines 9}`, `{ai now}`) are each LREAD-MARKER")
    def _():
        out = [_only(swap("3. Combine the parts; the total is at most `2 n²`.", "3. Combine the parts. " + m), "LREAD-MARKER") for m in ["{lean}", "{cite}", "{lean lines 9}", "{ai now}"]]
        return all(o[0] for o in out), repr([o[1] for o in out if not o[0]])

    @case("M6", "[V] braces inside a backtick span or a `$...$` span are not markers")
    def _():
        md = _sub(BASE_MD, "3. Combine the parts; the total is at most `2 n²`.", "3. The set `{a, b}` and $\\frac{1}{2}$ are used.")
        return _eq(_rd(md)[0], [])

    @case("M7", "[V] a marker in the middle of a line is parsed out; a cite of another statement is fine")
    def _():
        md = _sub(BASE_MD, "3. Combine the parts; the total is at most `2 n²`.", "3. Combine by {cite other_id} the parts.")
        return _eq(_rd(md)[0], [])

    @case("M8", "[V] markers parsed out are not visible text: `{lean lines 10-12}` does not trip `line <digits>`")
    def _():
        return _eq(_rd(BASE_MD)[0], [])

    @case("M9", "[V] a `{lean` inside backticks in a comment is still a leftover (the rule is literal)")
    def _():
        return _only(swap("have equal weight.", "have equal `{lean X}` weight."), "LREAD-MARKER")

    # ---- limits: steps
    def n_dot(n):
        return "a" * (n - 1) + "."

    @case("LS1", "[L,N] step maths of exactly 280 code points passes; 281 is exactly one LREAD-STEP-LIMIT")
    def _():
        return _eq((_rd(_step1(n_dot(280)))[0], _codes(_rd(_step1(n_dot(281)))[0])), ([], ["LREAD-STEP-LIMIT"]))

    @case("LS2", "[L,N] code points are counted, not bytes: 280 two-byte letters pass, 281 refuse; 280 four-byte letters pass")
    def _():
        e = "é"
        return _eq((_rd(_step1(e * 279 + "."))[0], _codes(_rd(_step1(e * 280 + "."))[0]), _rd(_step1("\U0001d52d" * 279 + "."))[0]), ([], ["LREAD-STEP-LIMIT"], []))

    @case("LS3", "[L] two sentences pass, three are exactly one LREAD-STEP-LIMIT (short text, so the count alone triggers it)")
    def _():
        return _eq((_rd(_step1("One. Two."))[0], _codes(_rd(_step1("One. Two. Three."))[0])), ([], ["LREAD-STEP-LIMIT"]))

    @case("LS4", "[L] the limit holds for a sub-step: a three-sentence sub-step 2.1 is LREAD-STEP-LIMIT at `toy#2.1`")
    def _():
        return _only(swap("The left part is bounded by Lemma Alpha.", "One. Two. Three."), "LREAD-STEP-LIMIT", where="toy#2.1")

    @case("LS5", "[L,N] the markers are not counted: 280 visible code points plus markers pass")
    def _():
        return _eq(_rd(_step1(n_dot(280) + " {ai} {cite other_id}"))[0], [])

    @case("LS6", "[L] a long comment does not count against the step maths limit (the maths line alone is limited)")
    def _():
        return _eq(_rd(_comment1("a" * 300 + ". Two. Three. Four."))[0], [])

    # ---- gives
    @case("LG1", "[L,N] a Uses `gives` of exactly 350 code points passes; 351 is exactly one LREAD-GIVES-LIMIT")
    def _():
        return _eq((_rd(_gives(n_dot(350)))[0], _codes(_rd(_gives(n_dot(351)))[0])), ([], ["LREAD-GIVES-LIMIT"]))

    @case("LG2", "[L] a Uses `gives` of three sentences is exactly one LREAD-GIVES-LIMIT; two pass")
    def _():
        return _eq((_rd(_gives("One. Two."))[0], _codes(_rd(_gives("One. Two. Three."))[0])), ([], ["LREAD-GIVES-LIMIT"]))

    @case("LG4", "[L] a Uses line with no `: ` is one gives of its whole visible text")
    def _():
        md = _sub(BASE_MD, "- Lemma Beta, sign: the quantity `q` is positive. {lean Toy.Beta.pos}", "- " + n_dot(351))
        return _only(_rd(md)[0], "LREAD-GIVES-LIMIT", where="toy#u3")

    @case("LG5", "[L] a colon inside backticks does not split the line: the label ends at the first `: ` outside them")
    def _():
        md = _sub(BASE_MD, "- Lemma Beta, sign: the quantity `q` is positive. {lean Toy.Beta.pos}", "- Label `a: b`: " + n_dot(350))
        md2 = _sub(BASE_MD, "- Lemma Beta, sign: the quantity `q` is positive. {lean Toy.Beta.pos}", "- Label `a: b`: " + n_dot(351))
        return _eq((_rd(md)[0], _codes(_rd(md2)[0])), ([], ["LREAD-GIVES-LIMIT"]))

    # ---- label (the text before the first `: ` of a Uses line): hard limit 120, advisory above 80
    U3_LINE = "- Lemma Beta, sign: the quantity `q` is positive. {lean Toy.Beta.pos}"
    U3_TAIL = ": the quantity `q` is positive. {lean Toy.Beta.pos}"

    def lab_md(label, md=BASE_MD):
        return _sub(md, U3_LINE, "- " + label + U3_TAIL)

    def lab_items(label):
        return [(k, label + U3_TAIL) if k == "u3" else (k, t) for k, t in BASE_ITEMS]

    def lab_read(label):
        """(refusals, report) of the base reading with the label of its third Uses line, signed by a full second read (so it is `read`)."""
        return _rd(lab_md(label), _js(_sc(items=lab_items(label))))

    def adv(key, n):
        return f"  label over 80 (advisory): {key} has {n} code points (limit 120)"

    def lab_ref(n):
        return [f"LREAD-LABEL-LIMIT toy#u3 the label has {n} code points (limit 120)"]

    @case("LG3", "[L] the label (the text before the first `: `) is limited too: a 400-code-point label is exactly one LREAD-LABEL-LIMIT, `toy#u3 the label has 400 code points (limit 120)`, and the reading prints only that")
    def _():
        return _eq(_rd(lab_md("L" * 400)), (lab_ref(400), []))

    @case("LL1", "[L,N] a label of exactly 120 code points passes: no refusal, status `read`, the report is the clean block plus its one advisory line (exit 0 is LL4)")
    def _():
        return _eq(lab_read("L" * 120), ([], FULL_READ + [adv("u3", 120)]))

    @case("LL2", "[L,N] a label of 121 code points is exactly one LREAD-LABEL-LIMIT line (same shape as LREAD-GIVES-LIMIT) and the refused reading prints no report")
    def _():
        return _eq(lab_read("L" * 121), (lab_ref(121), []))

    @case("LL3", "[L,N] the advisory starts above 80: a label of 80 code points has none, 81 has one, 100 has one; the report is otherwise the clean block")
    def _():
        got = [lab_read("L" * n) for n in (80, 81, 100)]
        return _eq(got, [([], FULL_READ), ([], FULL_READ + [adv("u3", 81)]), ([], FULL_READ + [adv("u3", 100)])])

    @case("LL4", "[L] an advisory changes neither the status nor the exit code: the unsigned reading with an 81-code-point label is the same `draft` report as with a short label plus the advisory line; "
                 "the signed one is `read`; the CLI exits 0 in both")
    def _():
        short, long_ = _rd(lab_md("Short"))[1], _rd(lab_md("L" * 81))[1]
        rc, lines, _err = _cli({"toy.md": lab_md("L" * 81), "toy.second-read.json": _js(_sc(items=lab_items("L" * 81)))})
        rc2, lines2, _e2 = _cli({"toy.md": lab_md("L" * 81)})
        return _eq((long_, rc, lines, rc2, lines2), (short + [adv("u3", 81)], 0, FULL_READ + [adv("u3", 81)], 0, short + [adv("u3", 81)]))

    @case("LL5", "[L,N] code points are counted as everywhere else: 60 repetitions of `e` + U+0301 (120 code points, 60 graphemes) pass, 61 (122) are one LREAD-LABEL-LIMIT")
    def _():
        e = "é"
        return _eq((lab_read(e * 60), _rd(lab_md(e * 61))), (([], FULL_READ + [adv("u3", 120)]), (lab_ref(122), [])))

    @case("LL12", "[L,N] format characters in a label count as code points (the check refuses no such line for another reason): 60 `L` plus 30 pairs of U+200B U+200D (120) pass, 31 pairs (122) are one LREAD-LABEL-LIMIT")
    def _():
        zw = "​‍"
        return _eq((lab_read("L" * 60 + zw * 30), _rd(lab_md("L" * 60 + zw * 31))), (([], FULL_READ + [adv("u3", 120)]), (lab_ref(122), [])))

    @case("LL6","[ITEMS,L] `--items` is not changed by an advisory: a reading with an 81-code-point label prints exactly its own block (the label is in the hash and the first words) and exit 0; "
                 "against the same reading with a short label only the `u3` row differs")
    def _():
        rc, out, err = icli({"toy.md": lab_md("L" * 81)})
        rc2, out2, err2 = icli({"toy.md": lab_md("Short")})
        vis81 = {**BASE_VIS, "u3": "L" * 81 + ": the quantity `q` is positive."}
        rows = lambda t: [x for x in t.split("\n") if not x.startswith("u3\t")]
        return _eq((rc, out, err, rows(out) == rows(out2), "advisory" in out), (0, blk("toy", lab_items("L" * 81), vis81), "", True, False))

    @case("LL7", "[L] a Uses line with no `: ` has no label: 300 code points with no colon pass with no LABEL line and no advisory (it is `gives`, limited by the gives rule)")
    def _():
        md = _sub(BASE_MD, U3_LINE, "- " + n_dot(300))
        refs, rep = _rd(md)
        return _eq((refs, [x for x in rep if "label" in x.lower()]), ([], []))

    @case("LL8", "[L] two Uses lines, one with a 90-code-point label and one with 121: the reading is exactly one LREAD-LABEL-LIMIT at the 121 line, and the 90 line has no advisory (a refused reading prints only refusals)")
    def _():
        md = _sub(lab_md("L" * 121), "- Lemma Alpha, bounded sums:", "- " + "M" * 90 + ":")
        return _eq(_rd(md), (lab_ref(121), []))

    @case("LL9", "[L] one advisory line per Uses line over 80, in document order, each naming its own key and length; a line at 80 or less gives none")
    def _():
        md = _sub(lab_md("L" * 100), "- Lemma Alpha, bounded sums:", "- " + "M" * 90 + ":")
        md = _sub(md, "- Standing assumptions:", "- " + "S" * 80 + ":")
        items = [("u1", "S" * 80 + ": those of the statement, for the data `D`.") if k == "u1" else
                 ("u2", "M" * 90 + ": the sum of the first `n` terms is at most `n²`. {lean Toy.Alpha.sum_le}") if k == "u2" else
                 ("u3", "L" * 100 + U3_TAIL) if k == "u3" else (k, t) for k, t in BASE_ITEMS]
        return _eq(_rd(md, _js(_sc(items=items))), ([], FULL_READ + [adv("u2", 90), adv("u3", 100)]))

    @case("LL10", "[L,V] the label is counted on the VISIBLE text, as the gives is: a 100-code-point label followed by a marker before the colon is 100 code points (an advisory at 100), not the raw length")
    def _():
        md = _sub(BASE_MD, U3_LINE, "- " + "L" * 100 + " {lean Toy.Beta.pos}: the quantity `q` is positive.")
        refs, rep = _rd(md)
        return _eq((refs, rep[-1]), ([], adv("u3", 100)))

    @case("LL11", "[L] the label is the text before the first colon OUTSIDE backticks, stripped: a label holding a backticked colon passes at 120 and is refused at 121; a 120-code-point label with blanks before the colon passes")
    def _():
        pad = lambda n: "x" + "`a: b`" + "L" * (n - 7)
        return _eq((_rd(lab_md(pad(120)))[0], _rd(lab_md(pad(121)))[0], _rd(lab_md("L" * 120 + "  "))[0]), ([], lab_ref(121), []))

    @case("LL13", "[L,N] the label ends at the FIRST `: ` outside backticks and the `gives` starts after it: `Lemma A: the bound: x is small.` has no refusal; a 100-code-point label, `: `, 30 more characters and a second `: ` is the label of 100 (passes with the advisory at 100; split at the LAST colon it would be 132 and refused); "
                   "a `gives` of exactly 351 code points that holds a later `: ` 9 characters from its end is refused at the gives limit (split at the last colon the gives would be 9 code points and pass). Catches: a colon loop that does not stop at the first colon")
    def _():
        two = lab_read("L" * 100 + ": " + "M" * 30)
        lemma = _rd(_sub(BASE_MD, U3_LINE, "- Lemma A: the bound: x is small."))[0]
        g = _sub(BASE_MD, U3_LINE, "- A: " + "G" * 340 + ": " + "H" * 9)
        return _eq((two, lemma, _codes(_rd(g)[0])), (([], FULL_READ + [adv("u3", 100)]), [], ["LREAD-GIVES-LIMIT"]))

    # ---- AI limits
    @case("LA1", "[L] a step comment of exactly 600 code points passes; 601 is exactly one LREAD-AI-LIMIT")
    def _():
        return _eq((_rd(_comment1("a" * 600))[0], _only(_rd(_comment1("a" * 601))[0], "LREAD-AI-LIMIT", where="toy#2")[0]), ([], True))

    @case("LA2", "[L] a sub-step comment counts against 600 too: 601 under sub-step 2.1 is LREAD-AI-LIMIT at `toy#2.1`")
    def _():
        md = _sub(BASE_MD, "The left part is bounded by Lemma Alpha. {lean Toy.Alpha.sum_le}", "The left part is bounded by Lemma Alpha. {lean Toy.Alpha.sum_le}\n      " + "b" * 601)
        ok = _sub(BASE_MD, "The left part is bounded by Lemma Alpha. {lean Toy.Alpha.sum_le}", "The left part is bounded by Lemma Alpha. {lean Toy.Alpha.sum_le}\n      " + "b" * 600)
        return _eq((_rd(ok)[0], _only(_rd(md)[0], "LREAD-AI-LIMIT", where="toy#2.1")[0]), ([], True))

    @case("LA3", "[L] each step has its own 600: two 600-code-point comments in one reading pass")
    def _():
        md = _sub(_comment1("a" * 600), "The right part is positive by Lemma Beta. {lean lines 16-18}", "The right part is positive by Lemma Beta. {lean lines 16-18}\n      " + "c" * 600)
        return _eq(_rd(md)[0], [])

    @case("LA4", "[L] About of exactly 1,500 code points passes; 1,501 is exactly one LREAD-AI-LIMIT at `toy#about`")
    def _():
        return _eq((_rd(_about("a" * 1500))[0], _only(_rd(_about("a" * 1501))[0], "LREAD-AI-LIMIT", where="toy#about")[0]), ([], True))

    @case("LA5", "[L,N] a multi-line comment counts its lines stripped and joined by one space: 300 + 1 + 299 = 600 passes, 601 refuses")
    def _():
        two = lambda a, b: _sub(BASE_MD, "   The split point is chosen so both parts have equal weight.", "   " + "a" * a + "\n   " + "b" * b)
        return _eq((_rd(two(300, 299))[0], _codes(_rd(two(300, 300))[0])), ([], ["LREAD-AI-LIMIT"]))

    # ---- visible
    @case("V1", "[V] `.lean` in a comment is exactly one LREAD-VISIBLE; so is it in maths, Uses, About and Not-opened text")
    def _():
        outs = [_only(_rd(m)[0], "LREAD-VISIBLE")[0] for m in [
            _comment1("See Foo.lean here."), _step1("By Foo.lean."), _sub(BASE_MD, "is positive. {lean", "is in Foo.lean. {lean"),
            _about("See Foo.lean."), _sub(BASE_MD, "- The proof of Lemma Alpha.", "- The Foo.lean proof.")]]
        return outs == [True] * 5, repr(outs)

    @case("V2", "[V] `.lean` is matched in any letter case")
    def _():
        return _only(_rd(_comment1("See Foo.LEAN here."))[0], "LREAD-VISIBLE")

    @case("V3", "[V] `line 12` in visible text is exactly one LREAD-VISIBLE, in any letter case")
    def _():
        a = _only(_rd(_step1("As in line 12 of the file."))[0], "LREAD-VISIBLE")
        b = _only(_rd(_comment1("As in Line 12 above."))[0], "LREAD-VISIBLE")
        return a[0] and b[0], repr((a[1], b[1]))

    @case("V4", "[V] `line` without digits, and `lines 12-14`, are not refused (the rule says `line <digits>`)")
    def _():
        return _eq((_rd(_comment1("The line below holds."))[0], _rd(_comment1("See lines 12-14."))[0]), ([], []))

    @case("V5", "[V] `line <digits>` inside a longer word (`outline 3`) is not refused")
    def _():
        return _eq(_rd(_comment1("The outline 3 is short."))[0], [])

    @case("V6", "[V] a fence is ``` anywhere in a line, or ~~~ as the first non-blank characters of a line: in a comment it is exactly one LREAD-VISIBLE; a tilde fence too; in About too")
    def _():
        a = _only(_rd(_sub(BASE_MD, "   The split point", "   ```\n   The split point"))[0], "LREAD-VISIBLE")
        b = _only(_rd(_sub(BASE_MD, "   The split point", "   ~~~\n   The split point"))[0], "LREAD-VISIBLE")
        c = _only(_rd(_about("Text.\n```\ncode"))[0], "LREAD-VISIBLE", where="toy#about")
        return a[0] and b[0] and c[0], repr((a[1], b[1], c[1]))

    @case("V7", "[V] one refusal per item and kind: two `.lean` hits in one comment are one LREAD-VISIBLE line")
    def _():
        return _only(_rd(_comment1("See A.lean and B.lean."))[0], "LREAD-VISIBLE")

    # ---- cite
    @case("C1", "[L] `{cite toy}` in the reading `toy` (its own statement id) is exactly one LREAD-CITE; another id is fine")
    def _():
        own = _only(_rd(_sub(BASE_MD, "3. Combine the parts;", "3. Combine {cite toy} the parts;"))[0], "LREAD-CITE", where="toy#3")
        return own[0] and _rd(_sub(BASE_MD, "3. Combine the parts;", "3. Combine {cite toy2} the parts;"))[0] == [], repr(own[1])

    @case("C2", "[L] the own id is the file name without `.md`, dots kept: `{cite A.b.s2}` in `A.b.s2.md` is LREAD-CITE")
    def _():
        refs, _rep = _rd(_sub(BASE_MD, "3. Combine the parts;", "3. Combine {cite A.b.s2} the parts;"), stem="A.b.s2")
        return _only(refs, "LREAD-CITE", where="A.b.s2#3")

    @case("C3", "[L] a self-cite in a Uses line is LREAD-CITE at the Uses key")
    def _():
        return _only(_rd(_sub(BASE_MD, "positive. {lean Toy.Beta.pos}", "positive. {cite toy}"))[0], "LREAD-CITE", where="toy#u3")

    # ---- sidecar
    @case("SC1", "[X] malformed JSON is exactly one LREAD-SIDECAR")
    def _():
        return _only(_rd(BASE_MD, "{not json")[0], "LREAD-SIDECAR")

    @case("SC2", "[X] a JSON value that is not an object, and bytes that are not UTF-8, are LREAD-SIDECAR")
    def _():
        a = _only(_rd(BASE_MD, "[1, 2]")[0], "LREAD-SIDECAR")
        b = _only(_rd(BASE_MD, b"\xff\xfe{}")[0], "LREAD-SIDECAR")
        return a[0] and b[0], repr((a[1], b[1]))

    @case("SC3", "[X] a missing key among by, second_read_by, date, order, steps, uses, not_opened, about is exactly one LREAD-SIDECAR naming the key")
    def _():
        out = []
        for k in ["by", "second_read_by", "date", "order", "steps", "uses", "not_opened", "about"]:
            d = _sc()
            del d[k]
            r = _only(_rd(BASE_MD, _js(d))[0], "LREAD-SIDECAR", msg="`%s`" % k)
            out.append(r[0])
        return out == [True] * 8, repr(out)

    @case("SC4", "[X,g] an entry of `steps`, `uses` or `not_opened` that is not 64 lowercase hex (uppercase, 63 long, non-hex, 65 long, an int, null) "
                 "is exactly one LREAD-SIDECAR at that list")
    def _():
        h = _h("x")
        out = []
        for lst in ("steps", "uses", "not_opened"):
            for bad in [h.upper(), h[:63], "g" * 64, h + "0", 7, None]:
                d = _sc()
                d[lst][0] = bad
                out.append(_only(_rd(BASE_MD, _js(d))[0], "LREAD-SIDECAR", where="toy#" + lst)[0])
        return out == [True] * 18, repr(out)

    @case("SC5", "[X] a bad `order` is LREAD-SIDECAR at `toy#order`")
    def _():
        d = _sc()
        d["order"] = "abc"
        return _only(_rd(BASE_MD, _js(d))[0], "LREAD-SIDECAR", where="toy#order")

    @case("SC7", "[X,R] several sidecar faults are all listed: a missing `date`, a bad entry in `steps` and a non-string `about` are three lines")
    def _():
        d = _sc()
        del d["date"]
        d["steps"][0] = "zz"
        d["about"] = 5
        return _only(_rd(BASE_MD, _js(d))[0], "LREAD-SIDECAR", n=3)

    @case("SC8", "[X] `by`, `second_read_by` and `date` that are empty or not strings are LREAD-SIDECAR naming the key")
    def _():
        b = _only(_rd(BASE_MD, _js(_sc(by="")))[0], "LREAD-SIDECAR", msg="`by`")
        c = _only(_rd(BASE_MD, _js(_sc(second=5)))[0], "LREAD-SIDECAR", msg="`second_read_by`")
        d = _only(_rd(BASE_MD, _js(_sc(date=5)))[0], "LREAD-SIDECAR", msg="`date`")
        return b[0] and c[0] and d[0], repr((b[1], c[1], d[1]))

    @case("OLD1", "[X,f] an old-style path-keyed sidecar (`steps` a JSON object) is LREAD-SIDECAR, the message saying `the old shape` and naming the new one (a list of sha256 hex)")
    def _():
        d = _sc()
        d["steps"] = {"1": _h("x"), "2.1": _h("y")}
        one = _only(_rd(BASE_MD, _js(d))[0], "LREAD-SIDECAR", where="toy#steps", msg="the old shape")
        old = {"by": "A", "second_read_by": "B", "date": "2026-11-28", "order": _h("o"), "steps": {"1": _h("x"), "u1": _h("y"), "about": _h("z")}}
        whole = _rd(BASE_MD, _js(old))[0]
        return one[0] and set(_codes(whole)) == {"LREAD-SIDECAR"} and any("list of sha256" in r for r in whole), repr((one[1], whole))

    @case("TYP1", "[X,g] wrong types are each exactly one LREAD-SIDECAR: a list of non-strings, a string or an object where a list is expected, "
                  "`about` not a string, a list where a string is expected")
    def _():
        h = _h("x")
        variants = [("steps", "abc", "steps"), ("steps", [7], "steps"), ("steps", [None], "steps"), ("steps", ["zz"], "steps"),
                    ("steps", [[h]], "steps"), ("uses", {}, "uses"), ("uses", h, "uses"), ("not_opened", None, "not_opened"),
                    ("not_opened", {"n1": h}, "not_opened"), ("about", 5, "about"), ("about", [h], "about"), ("about", "zz", "about"),
                    ("about", None, "about")]
        out = []
        for k, v, w in variants:
            d = _sc()
            d[k] = v
            r = _only(_rd(BASE_MD, _js(d))[0], "LREAD-SIDECAR", where="toy#" + w)
            out.append(None if r[0] else (k, v, r[1]))
        return out == [None] * len(variants), repr([o for o in out if o])

    @case("SC9", "[X] an extra top-level key in the sidecar is ignored, and `date` is not checked for form")
    def _():
        return _eq(_rd(BASE_MD, _js(_sc(top={"note": "x"}, date="2026-11-27")))[0], [])

    @case("SC10", "[X,R] a reading with refusals and a perfect sidecar prints refusals only (no report block)")
    def _():
        refs, rep = _rd(_sub(BASE_MD, "have equal weight.", "have equal weight. {ai}"), GOOD_SC)
        return _eq((_codes(refs), rep), (["LREAD-MARKER"], []))

    @case("SC11", "[X] a malformed sidecar beside a valid reading is a refusal and no report")
    def _():
        refs, rep = _rd(BASE_MD, "nope")
        return _eq((_codes(refs), rep), (["LREAD-SIDECAR"], []))

    @case("SC12", "[X,S] hashes left out or wrong in the sidecar are not refusals: items 1 and 3 are `not checked`, named by path and first words")
    def _():
        d = _sc(drop=("1",))
        d["steps"][3] = _h("something else")           # the list is now [2, 2.1, 2.2, <wrong>]
        refs, rep = _rd(BASE_MD, _js(d))
        return _eq((refs, _reasons(rep), _stale(steps=1) in rep), ([], [_nc(_v("1"), _v("3"))], True))

    # ---- stale reads (a hash that matches nothing), and the first words of an unchecked item
    @case("ST1", "[S,D] a sidecar hash that matches nothing, with every current item checked and the order matching, stays `read`; the report says so")
    def _():
        extra = lambda d: d["steps"].append(_h("a step nobody wrote"))
        refs, rep = _rd(BASE_MD, _js(_sc(edit=extra)))
        return _eq((refs, rep), ([], [FULL_READ[0], _stale(steps=1)] + FULL_READ[1:]))

    @case("ST2", "[S,D] stale hashes in `uses` (two distinct, one repeated) and `not_opened` are counted per list, distinct hashes; still `read`")
    def _():
        def extra(d):
            d["uses"] += [_h("u-a"), _h("u-b"), _h("u-a")]
            d["not_opened"].append(_h("n-a"))
        refs, rep = _rd(BASE_MD, _js(_sc(edit=extra)))
        return _eq((refs, rep[0], _stale(uses=2, not_opened=1) in rep), ([], "READING toy: read", True))

    @case("ST3", "[S,D] a stale hash after an edit: the edited item is `not checked` (draft) and the stale line counts the old hash with an extra one")
    def _():
        md = _sub(BASE_MD, "positive by Lemma Beta.", "positive by Lemma Gamma.")
        refs, rep = _rd(md, _js(_sc(edit=lambda d: d["steps"].append(_h("a step nobody wrote")))))
        return _eq((refs, rep[0], _reasons(rep), _stale(steps=2) in rep),
                   ([], "READING toy: draft", [_nc(("2.2", "The right part is positive by Lemma Gamma.")), "  reason: order changed"], True))

    @case("ST4", "[S,D] with no sidecar there is no stale line")
    def _():
        return _eq([x for x in _rd(BASE_MD)[1] if x.startswith("  stale")], [])

    @case("ST5", "[S,D] a changed About counts as an unmatched `about` hash: `about: yes`, no `order changed`")
    def _():
        refs, rep = _rd(_about("Different text."), GOOD_SC)
        return _eq((_stale(about=True) in rep, _reasons(rep)), (True, [_nc(("about", "Different text."))]))

    @case("NC1", "[D] the words quoted for an unchecked item are its first 6 words, with the marker text left out")
    def _():
        t = "One two three four five six seven. {lean lines 1-2} {ai}"
        refs, rep = _rd(_mini_md("1. %s\n" % t), _mini_sc([t], [0], steps=[]))
        return _eq((refs, _reasons(rep)), ([], ['  reason: not checked: 1 "One two three four five six"']))

    @case("NC2", "[D] when 6 words are longer than 40 code points the quote is cut at 40 code points")
    def _():
        t = "Internationalization characterization incompatibilities misunderstandings."
        refs, rep = _rd(_mini_md("1. %s\n" % t), _mini_sc([t], [0], steps=[]))
        return _eq((refs, _reasons(rep)), ([], ['  reason: not checked: 1 "Internationalization characterization in"']))

    @case("NC3", "[D] two unchecked items with the same first words but different paths are told apart by the path (1, 2 and 2.1)")
    def _():
        ts = ["Same first six words stay equal here.", "Same first six words stay equal there.", "Same first six words stay equal anew."]
        md = _mini_md("1. %s\n2. %s\n   1. %s\n" % tuple(ts))
        refs, rep = _rd(md, _mini_sc(ts, [0, 0, 1], steps=[]))
        q = '"Same first six words stay equal"'
        return _eq((refs, _reasons(rep)), ([], ["  reason: not checked: 1 %s, 2 %s, 2.1 %s" % (q, q, q)]))

    # ---- R: all listed
    @case("R1", "[R] all refusals are listed, not the first: seven faults in one reading give seven lines, every line `CODE where msg`")
    def _():
        md = _step1("One. Two. Three.")                                        # STEP-LIMIT
        md = _sub(md, "have equal weight.", "have equal weight. {ai}")         # MARKER
        md = _sub(md, "- Lemma Beta, sign: the quantity `q` is positive.", "- Lemma Beta, sign: " + n_dot(351))   # GIVES
        md = _sub(md, "3. Combine the parts; the total is at most `2 n²`.", "3. See line 12.")   # VISIBLE
        md = _about("a" * 1501, md)                                            # AI
        md = _sub(md, "- The proof of Lemma Alpha.", "- The proof of {cite toy}.")    # MARKER leftover + CITE? the cite is a leftover marker too
        md = _sub(md, "## Not opened\n", "## Not opened\n- The Foo.lean proof.\n")    # VISIBLE
        refs, _rep = _rd(md)
        shaped = all(re.fullmatch(r"LREAD-[A-Z-]+ \S+ .+", r) for r in refs)
        got = sorted(set(_codes(refs)))
        return _eq((shaped, got, len(refs) >= 7), (True, ["LREAD-AI-LIMIT", "LREAD-GIVES-LIMIT", "LREAD-MARKER", "LREAD-STEP-LIMIT", "LREAD-VISIBLE"], True))

    # ---- N: the sentence rule
    def sent_ok(text):
        """True when the maths text is within 2 sentences (the tool counted at most 2)."""
        return _rd(_step1(text))[0] == []

    @case("N1", "[N] a decimal (`3.5`) does not end a sentence: `Take 3.5 as the bound. It holds. 2.5 more.` is three, `Take 3.5 as the bound. It holds.` is two")
    def _():
        return _eq((sent_ok("Take 3.5 as the bound. It holds."), sent_ok("Take 3.5 as the bound. It holds. Then 2.5 more.")), (True, False))

    @case("N2", "[N] `e.g.`, `i.e.` and `cf.` do not end a sentence")
    def _():
        t = "Use a case, e.g. the first one, i.e. the small one, cf. Alpha. It holds."
        return _eq((sent_ok(t), sent_ok(t + " More.")), (True, False))

    @case("N2b", "[N] the exclusion is for the abbreviation only: `Use the e. Then g. Then h.` has three sentences")
    def _():
        return _eq(sent_ok("Use the e. Then g. Then h."), False)

    @case("N3", "[N] a period inside backticks does not end a sentence")
    def _():
        return _eq((sent_ok("Apply `x. y` then `a. b. c. d` here. Then stop."), sent_ok("Apply `x. y` here. Then. Stop.")), (True, False))

    @case("N4", "[N] a period inside a `$...$` span does not end a sentence")
    def _():
        return _eq((sent_ok("Let $a. b. c. d$ be given. Then stop."), sent_ok("Let $a. b$ be given. Then. Stop.")), (True, False))

    @case("N5", "[N] `?` and `!` end a sentence")
    def _():
        return _eq((sent_ok("Is it so? Yes."), sent_ok("Is it so? Yes! It is."), sent_ok("Stop! Go! Run.")), (True, False, False))

    @case("N6", "[N] a terminator inside a span does not end a sentence for `?` and `!` either")
    def _():
        return _eq(sent_ok("Is `a? b! c? d!` set? Yes."), True)

    @case("N7", "[N] text after the last terminator counts as one more sentence: `One. Two. Three` is three, `One. Two` is two")
    def _():
        return _eq((sent_ok("One. Two. Three"), sent_ok("One. Two")), (False, True))

    @case("N8", "[N] a terminator must be followed by whitespace or the end of the text: `A.B.C.D.` is one sentence")
    def _():
        return _eq(sent_ok("A.B.C.D."), True)

    @case("N10", "[N] `...` followed by a space ends one sentence")
    def _():
        return _eq(sent_ok("Wait... Then go."), True)

    # ---- output / CLI
    @case("CLI1", "[R] a folder with refusals: one line each `CODE where msg` on stdout, `REFUSED: nothing written` on stderr, exit 1")
    def _():
        rc, out, err = _cli({"toy.md": _sub(BASE_MD, "have equal weight.", "have equal weight. {ai}")})
        return _eq((rc, [o.split(" ", 1)[0] for o in out], err.strip()), (1, ["LREAD-MARKER"], "REFUSED: nothing written"))

    @case("CLI2", "[R] a clean folder: exit 0, nothing on stderr, one report block per reading, sidecars paired by statement id (dots kept)")
    def _():
        rc, out, err = _cli({"toy.md": BASE_MD, "toy.second-read.json": GOOD_SC, "A.b.s2.md": BASE_MD, "other.md": BASE_MD})
        heads = [o for o in out if o.startswith("READING ")]
        return _eq((rc, err, heads), (0, "", ["READING A.b.s2: draft", "READING other: draft", "READING toy: read"]))

    @case("CLI3", "[R] with a refusal in one reading and another reading fine, the run prints refusals only")
    def _():
        rc, out, err = _cli({"a.md": BASE_MD, "b.md": _step1("One. Two. Three."), "a.second-read.json": GOOD_SC})
        return _eq((rc, [o.split(" ", 1)[0] for o in out], any(o.startswith("READING") for o in out)), (1, ["LREAD-STEP-LIMIT"], False))

    @case("CLI4", "[R] the refusal `where` names the reading: `b#1` for step 1 of reading b")
    def _():
        rc, out, err = _cli({"b.md": _step1("One. Two. Three.")})
        return _eq(out[0].split(" ", 2)[1], "b#1")

    @case("CLI5", "[R] a sidecar with no reading beside it is LREAD-SIDECAR (exit 1)")
    def _():
        rc, out, err = _cli({"toy.md": BASE_MD, "ghost.second-read.json": GOOD_SC})
        return _eq((rc, [o.split(" ", 2)[:2] for o in out]), (1, [["LREAD-SIDECAR", "ghost"]]))

    @case("CLI6", "[R] a folder with no reading prints `CHECKED NOTHING` and exits 1")
    def _():
        rc, out, err = _cli({"notes.txt": "x"})
        return _eq((rc, any(o.startswith("CHECKED NOTHING") for o in out)), (1, True))

    @case("CLI7", "[R] usage errors: no argument, two arguments, an unknown option, a folder that does not exist: USAGE on stderr (or a message) and exit 2")
    def _():
        rcs = []
        for args in [[], ["a", "b"], ["--bogus"]]:
            rc, out, err = _cli({}, args)
            rcs.append((rc, out, "usage:" in err or "check_layered_readings.py DIR" in err))
        rc, out, err = _cli({}, ["/nonexistent/folder/for/this/test"])
        return _eq((rcs, rc, out), ([(2, [], True)] * 3, 2, []))

    @case("CLI8", "[R] a reading that cannot be decoded is an input error: exit 2, no refusal line")
    def _():
        rc, out, err = _cli({"toy.md": b"\xff\xfe## x"})
        return _eq((rc, out), (2, []))

    @case("RO1", "[R] read-only: the folder is byte-identical, with identical modification times and no new file, after a run (clean and refusing)")
    def _():
        def snap(d):
            return sorted((n, open(os.path.join(d, n), "rb").read(), os.stat(os.path.join(d, n)).st_mtime_ns) for n in os.listdir(d))
        res = []
        for md in [BASE_MD, _step1("One. Two. Three.")]:
            with tempfile.TemporaryDirectory() as d:
                _put(d, "toy.md", md)
                _put(d, "toy.second-read.json", GOOD_SC)
                before = snap(d)
                with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
                    main(["check_layered_readings.py", d], selftest_first=False)
                check_reading(os.path.join(d, "toy.md"), os.path.join(d, "toy.second-read.json"))
                res.append(snap(d) == before)
        return _eq(res, [True, True])

    @case("API1", "[R] check_reading returns two lists of strings: (refusals, report); a clean draft has an empty refusal list and a non-empty report")
    def _():
        refs, rep = _rd(BASE_MD)
        return _eq((type(refs), type(rep), refs, len(rep) > 0, all(isinstance(x, str) for x in rep)), (list, list, [], True, True))

    @case("API2", "[R] statement_id overrides the file name for the report and the self-cite check")
    def _():
        with tempfile.TemporaryDirectory() as d:
            _put(d, "x.md", _sub(BASE_MD, "3. Combine the parts;", "3. Combine {cite real_id} the parts;"))
            refs, rep = check_reading(os.path.join(d, "x.md"), None, statement_id="real_id")
        return _eq((_codes(refs), rep), (["LREAD-CITE"], []))

    # ---- fold 1 of the independent review
    @case("SC13", "[X] a sidecar nested 100000 deep does not crash the tool: exactly one LREAD-SIDECAR saying it is nested too deep")
    def _():
        return _only(_rd(BASE_MD, "[" * 100000)[0], "LREAD-SIDECAR", msg="nested too deep")

    @case("SC14", "[X] a duplicate key in the sidecar, at the top level or nested, is exactly one LREAD-SIDECAR naming the key")
    def _():
        top = GOOD_SC.replace('{"by": "Ada",', '{"by": "Ada", "by": "Ada",', 1)
        assert top != GOOD_SC
        nested = _js(_sc(top={"note": "x"}))[:-1] + ', "deep": [{"k": 1, "k": 2}]}'
        a = _only(_rd(BASE_MD, top)[0], "LREAD-SIDECAR", msg="`by`")
        b = _only(_rd(BASE_MD, nested)[0], "LREAD-SIDECAR", msg="`k`")
        return a[0] and b[0], repr((a[1], b[1]))

    # indentation: a step's indent must be an open level or the next level of the one unit the file uses
    @case("IN1", "[L] `1. A` / 2-space `1. B` / 3-space `2. C` is exactly one LREAD-SHAPE `inconsistent indentation` (a silent nesting of C under B is the mutant)")
    def _():
        return _only(_rd(_mini_md("1. A.\n  1. B.\n   2. C.\n"))[0], "LREAD-SHAPE", msg="inconsistent indentation")

    @case("IN2", "[L] a tab-indented sub-step followed by a 3-space step is exactly one LREAD-SHAPE `inconsistent indentation`")
    def _():
        return _only(_rd(_mini_md("1. A.\n\t1. B.\n   2. C.\n"))[0], "LREAD-SHAPE", msg="inconsistent indentation")

    @case("IN3", "[L] a 3-space sub-step followed by a tab-indented step is exactly one LREAD-SHAPE `inconsistent indentation`")
    def _():
        return _only(_rd(_mini_md("1. A.\n   1. B.\n\t2. C.\n"))[0], "LREAD-SHAPE", msg="inconsistent indentation")

    @case("IN4", "[L] a dedent to a column that is no open level is `inconsistent indentation` too")
    def _():
        return _only(_rd(_mini_md("1. A.\n   1. B.\n      1. C.\n    2. D.\n"))[0], "LREAD-SHAPE", msg="inconsistent indentation")

    @case("IN5", "[L] consistent indentation still passes: 3 spaces, one tab, 2 spaces, each three levels deep with dedents to open levels")
    def _():
        three = "1. A.\n   1. B.\n      1. C.\n   2. D.\n2. E.\n"
        tabs = "1. A.\n\t1. B.\n\t\t1. C.\n\t2. D.\n2. E.\n"
        two = "1. A.\n  1. B.\n    1. C.\n  2. D.\n2. E.\n"
        return _eq([_rd(_mini_md(p))[0] for p in (three, tabs, two)], [[], [], []])

    # sentences: closing characters, the abbreviations, the look-back, and the speed
    @case("N11", "[N] a terminator followed by a closing character (a quote, a bracket, a curly quote) and then whitespace or the end ends a sentence")
    def _():
        got = [_sentences("One.%s Two.%s Three.%s" % (c, c, c)) for c in ['"', "'", ")", "]", "}", "”", "’"]]
        return _eq(got, [3] * 7)

    @case("N12", "[N] `go.\" She said` and `(a.) Then` end a sentence")
    def _():
        return _eq((_sentences('Say "go." She said so.'), _sentences("Done (a.) Then more."), _sentences("Say “go.” She said so.")), (2, 2, 2))

    @case("N13", "[N] a terminator and a closing character with no whitespace after is no end: `One.)Two.` is one sentence")
    def _():
        return _eq(_sentences("One.)Two.)Three"), 1)

    DIGIT_ABBR = ["Prop", "Thm", "Lemma", "Fig", "Eq", "Cor", "Def", "Sec", "Rem", "Ex", "Ch", "p", "pp", "No"]

    @case("N14", "[N] the digit family (Prop, Thm, Lemma, Fig, Eq, Cor, Def, Sec, Rem, Ex, Ch, p, pp, No) followed by whitespace and a digit does not end a sentence")
    def _():
        return _eq([_sentences("By %s. 3 we get it." % a) for a in DIGIT_ABBR], [1] * len(DIGIT_ABBR))

    @case("N14b", "[N] the same words followed by a letter DO end a sentence (the digit is what keeps them from ending it)")
    def _():
        return _eq([_sentences("Use the %s. Then go." % a) for a in DIGIT_ABBR], [2] * len(DIGIT_ABBR))

    @case("N14c", "[N] the digit family is case-sensitive as written: `prop. 3`, `PROP. 3`, `no. 3`, `thm. 3` DO end a sentence")
    def _():
        return _eq([_sentences("By %s. 3 we get it." % a) for a in ["prop", "PROP", "no", "thm", "ep", "Pp"]], [2] * 6)

    @case("N14d", "[N] the digit rule cannot swallow a true end: `By Prop. 3 the bound holds. It follows.` and `This is Prop. 3. It follows.` are two sentences")
    def _():
        return _eq((_sentences("By Prop. 3 the bound holds. It follows."), _sentences("This is Prop. 3. It follows."),
                    _sentences("Prop. 3 holds. More.")), (2, 2, 2))

    @case("N15", "[N] the anywhere family (`et al.`, `vs.`) does not end a sentence, whatever follows")
    def _():
        return _eq((_sentences("See Smith et al. Then go."), _sentences("Cats vs. dogs matter."), _sentences("Smith et al. 2020 hold. Ok.")), (1, 1, 2))

    @case("N16", "[N] `e.g.`, `i.e.` and `cf.` keep their case-insensitive handling: `E.G.` and `CF.` do not end a sentence")
    def _():
        return _eq((_sentences("Use a case, E.G. the first. Done."), _sentences("See CF. Alpha. Done.")), (2, 2))

    @case("N17", "[N] the look-back: an abbreviation counts only after a boundary, so `Spet al.` and `SubLemma. 3` (a letter before `et al` / `Lemma`) end a sentence")
    def _():
        return _eq((_sentences("Spet al. Next one."), _sentences("By SubLemma. 3 more. Done."), _sentences("A (Lemma. 3 holds. Done.")), (2, 3, 2))

    @case("N18", "[N] a single-backtick span does not close on a double run, and a double run is closed only by a double run")
    def _():
        return _eq((_sentences("Use ``x` y. z`` now. Done."), _sentences("Use `x`` y. z` now. Done.")), (2, 2))

    @case("P1", "[N] speed: a 60000-code-point step line (`a. ` 20000 times) is checked in under 2 seconds and gives exactly TWO LREAD-STEP-LIMIT lines at "
                "`toy#1`, the code-point line and the sentence line (both limits are listed)")
    def _():
        t0 = time.monotonic()
        refs = _rd(_step1("a. " * 20000))[0]
        took = time.monotonic() - t0
        return _eq((sorted(r.split(" ", 2)[0:2] for r in refs), sorted("code points" in r for r in refs), sorted("sentences" in r for r in refs), took < 2.0),
                   ([["LREAD-STEP-LIMIT", "toy#1"]] * 2, [False, True], [False, True], True))

    @case("LS7", "[L] a 300-code-point step of 3 sentences breaks both limits: two LREAD-STEP-LIMIT lines, one saying code points and one sentences")
    def _():
        t = " ".join(["a" * 98 + ".", "a" * 98 + ".", "a" * 99 + "."])
        assert len(t) == 300
        refs = _rd(_step1(t))[0]
        return _eq((_codes(refs), sorted("code points" in r for r in refs), sorted("sentences" in r for r in refs)),
                   (["LREAD-STEP-LIMIT"] * 2, [False, True], [False, True]))

    # run_dir naming
    @case("MIS1", "[R] a sidecar whose name differs by `_` for `-` (`x.second_read.json`) is one LREAD-SIDECAR line `misnamed`, exit 1, not skipped")
    def _():
        rc, out, err = _cli({"x.md": BASE_MD, "x.second_read.json": GOOD_SC})
        return _eq((rc, [o.split(" ", 1)[0] for o in out], "misnamed" in out[0] if out else None), (1, ["LREAD-SIDECAR"], True))

    @case("MIS2", "[R] a sidecar whose name differs by case (`x.second-read.JSON`) is one LREAD-SIDECAR line `misnamed`, exit 1")
    def _():
        rc, out, err = _cli({"x.md": BASE_MD, "x.second-read.JSON": GOOD_SC})
        return _eq((rc, [o.split(" ", 1)[0] for o in out], "misnamed" in out[0] if out else None), (1, ["LREAD-SIDECAR"], True))

    @case("MIS3", "[R] a reading with an upper-case extension (`x.MD`) is one LREAD-SHAPE line `misnamed`, exit 1 (not CHECKED NOTHING)")
    def _():
        rc, out, err = _cli({"x.MD": BASE_MD})
        return _eq((rc, [o.split(" ", 1)[0] for o in out], "misnamed" in out[0] if out else None, err.strip()),
                   (1, ["LREAD-SHAPE"], True, "REFUSED: nothing written"))

    @case("NAME1", "[R] a file named exactly `.md` is one LREAD-SHAPE `no statement id in the file name` (exit 1), not an empty-id reading")
    def _():
        rc, out, err = _cli({".md": BASE_MD})
        return _eq((rc, [o.split(" ", 2)[:2] for o in out], "no statement id in the file name" in out[0] if out else None, err.strip()),
                   (1, [["LREAD-SHAPE", ".md"]], True, "REFUSED: nothing written"))

    @case("NAME2", "[R] a file named exactly `.second-read.json` is one LREAD-SIDECAR `no statement id in the file name` (exit 1), not an orphan of an empty id")
    def _():
        rc, out, err = _cli({"x.md": BASE_MD, ".second-read.json": GOOD_SC})
        return _eq((rc, [o.split(" ", 2)[:2] for o in out], "no statement id in the file name" in out[0] if out else None),
                   (1, [["LREAD-SIDECAR", ".second-read.json"]], True))

    @case("N19", "[N] `Prop.) 3` and `Prop.\" 3` END a sentence: the digit must follow whitespace directly after the period")
    def _():
        return _eq((_sentences("By Prop.) 3 we get it."), _sentences('By Prop." 3 we get it.'), _sentences("By Prop. 3 we get it.")), (2, 2, 1))

    @case("IN6", "[L] the unit is fixed by the first nesting: unit 3, then a second nesting at 5 columns is exactly one `inconsistent indentation`")
    def _():
        return _only(_rd(_mini_md("1. A.\n   1. B.\n2. C.\n     1. D.\n"))[0], "LREAD-SHAPE", msg="inconsistent indentation")

    @case("IN7", "[L] the first nesting must extend the open level: after an indented first step `  1. A` a step at `\\t\\t\\t` (longer, not an extension) "
                 "is `inconsistent indentation` besides `the first step is indented` (the prefix test of the first nesting is not dead)")
    def _():
        refs = _rd(_mini_md("  1. A.\n\t\t\t1. B.\n"))[0]
        return _eq((_codes(refs), sorted("first step is indented" in r for r in refs), sorted("inconsistent indentation" in r for r in refs)),
                   (["LREAD-SHAPE"] * 2, [False, True], [False, True]))

    @case("DIR1", "[R] a directory named like a reading is not a reading: alone it is CHECKED NOTHING (exit 1), and it is skipped silently beside a real one")
    def _():
        alone = _cli({"x.md": None})
        beside = _cli({"x.md": None, "y.md": BASE_MD, "z.second-read.json": None})
        return _eq((alone[0], [o.split(":")[0] for o in alone[1]], beside[0], beside[1][:1], beside[2]),
                   (1, ["CHECKED NOTHING"], 0, ["READING y: draft"], ""))

    # nits
    @case("BOM1", "[L] a leading UTF-8 BOM in a reading is exactly one LREAD-SHAPE line naming the BOM")
    def _():
        return _only(_rd(b"\xef\xbb\xbf" + BASE_MD.encode("utf-8"))[0], "LREAD-SHAPE", msg="BOM")

    @case("EMP1", "[L] a step whose maths is empty once the markers are cut (`3. {ai}`) is exactly one LREAD-SHAPE `empty step`")
    def _():
        return _only(swap("3. Combine the parts; the total is at most `2 n²`.", "3. {ai}"), "LREAD-SHAPE", where="toy#3", msg="empty step")

    @case("ASC1", "[L] a step number is ASCII digits only: `٣.` (Arabic-indic three) is not a step, so it is one LREAD-SHAPE (not a numbered line)")
    def _():
        return _only(swap("3. Combine the parts; the total is at most `2 n²`.", "٣. Combine the parts."), "LREAD-SHAPE")

    @case("BR1", "[V] a stray `}` is exactly one LREAD-MARKER `stray brace`: after `{lean {X}}` and as a plain `}` in the maths")
    def _():
        a = _only(swap("3. Combine the parts; the total is at most `2 n²`.", "3. Combine. {lean {X}}"), "LREAD-MARKER", msg="stray brace")
        b = _only(swap("3. Combine the parts; the total is at most `2 n²`.", "3. Combine} the parts."), "LREAD-MARKER", msg="stray brace")
        return a[0] and b[0], repr((a[1], b[1]))

    @case("V6b", "[V] ``` in the middle of a line is a fence (exactly one LREAD-VISIBLE, in a comment, About and a step), while ~~~ in the middle of a line is not")
    def _():
        a = _only(_rd(_comment1("Use ``` inside the text."))[0], "LREAD-VISIBLE", where="toy#2")
        b = _only(_rd(_about("Text with ``` inside."))[0], "LREAD-VISIBLE", where="toy#about")
        c = _only(_rd(_step1("Use ``` here."))[0], "LREAD-VISIBLE", where="toy#1")
        d = _eq((_rd(_comment1("Use ~~~ inside the text."))[0], _rd(_about("Text with ~~~ inside."))[0], _rd(_step1("Use ~~~ here."))[0]), ([], [], []))
        return a[0] and b[0] and c[0] and d[0], repr((a[1], b[1], c[1], d[1]))

    # the reviewer's missing cells
    POOL_MD = ("## What this proof uses\n- Same words here.\n\n## Proof\n1. Same words here.\n\n## About this proof\nText.\n\n"
               "## Not opened\n- Same words here.\n")

    def pool_sc(steps, uses, nots):
        h = _h("Same words here.")
        return _js({"by": "A", "second_read_by": "B", "date": "2026-11-28", "order": _h("0:" + h), "steps": [h] * steps, "uses": [h] * uses,
                    "not_opened": [h] * nots, "about": _h("Text.")})

    @case("POOL1", "[S] a hash read for one kind does not check an item of another kind with the same text (the mutant: one pooled set of all hashes)")
    def _():
        q = '"Same words here."'
        only_uses = _reasons(_rd(POOL_MD, pool_sc(0, 1, 0))[1])
        only_nots = _reasons(_rd(POOL_MD, pool_sc(0, 0, 1))[1])
        only_steps = _reasons(_rd(POOL_MD, pool_sc(1, 0, 0))[1])
        full = _rd(POOL_MD, pool_sc(1, 1, 1))[1][0]
        return _eq((only_uses, only_nots, only_steps, full),
                   (["  reason: not checked: 1 %s, n1 %s" % (q, q)], ["  reason: not checked: 1 %s, u1 %s" % (q, q)],
                    ["  reason: not checked: u1 %s, n1 %s" % (q, q)], "READING toy: read"))

    @case("LP1", "[D] a Lean place is `{lean Name}` or `{lean lines a-b}` only: `{ai}` and `{cite X}` are not (the mutant: any marker is a place), "
                 "and a Uses line with only one of the two lean forms IS one")
    def _():
        md = ("## What this proof uses\n- Ai only: words here. {ai}\n- Cite only: words here. {cite other}\n- Name only: words here. {lean Toy.Y}\n"
              "- Lines only: words here. {lean lines 3-4}\n\n## Proof\n1. Only ai. {ai}\n2. Only cite. {cite other}\n3. Has name. {lean Toy.X}\n"
              "4. Has lines. {lean lines 3-4}\n\n## About this proof\nText.\n\n## Not opened\n")
        refs, rep = _rd(md)
        return _eq((refs, "  no Lean place (4): 1, 2, u1, u2" in rep), ([], True))

    @case("AB1", "[T] the About hash keeps the leading blanks of its first line and joins its lines with LF (the mutants: strip both ends; join with a space)")
    def _():
        md = _mini_md("1. A.\n", about="  Indented first line.\nSecond line.")

        def sc(about):
            return _js({"by": "A", "second_read_by": "B", "date": "2026-11-28", "order": _h("0:" + _h("A.")), "steps": [_h("A.")], "uses": [],
                        "not_opened": [], "about": _h(about)})
        return _eq([_rd(md, sc(a))[1][0] for a in ("  Indented first line.\nSecond line.", "Indented first line.\nSecond line.",
                                                    "  Indented first line. Second line.")],
                   ["READING toy: read", "READING toy: draft", "READING toy: draft"])

    @case("COL1", "[L] a colon not followed by a space does not split a Uses line: in `Lemma A:B: text` the gives is `text` (the mutant: split at any colon)")
    def _():
        line = "- Lemma Beta, sign: the quantity `q` is positive. {lean Toy.Beta.pos}"
        ok = _rd(_sub(BASE_MD, line, "- Lemma A:B: " + n_dot(350) + " {lean Toy.G}"))[0]
        over = _codes(_rd(_sub(BASE_MD, line, "- Lemma A:B: " + n_dot(351) + " {lean Toy.G}"))[0])
        return _eq((ok, over), ([], ["LREAD-GIVES-LIMIT"]))

    @case("SF1", "[R] a normal run runs the self-test first: a failing one exits 4 with nothing on stdout and `REFUSED: selftest failed`; "
                 "with the self-test passing the run goes on; with selftest_first False it is not asked (the mutant: never asked)")
    def _():
        g, real, calls, res = globals(), globals()["selftest_quiet"], [], []
        with tempfile.TemporaryDirectory() as d:
            _put(d, "toy.md", BASE_MD)
            for stub_rc, first in [(4, True), (0, True), (4, False)]:
                def stub(rc=stub_rc):
                    calls.append(rc)
                    return rc
                g["selftest_quiet"] = stub
                buf, err = io.StringIO(), io.StringIO()
                try:
                    with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(err):
                        rc = main(["check_layered_readings.py", d], selftest_first=first)
                finally:
                    g["selftest_quiet"] = real
                res.append((rc, [x for x in buf.getvalue().split("\n") if x.startswith("READING")], "REFUSED: selftest failed" in err.getvalue()))
        return _eq((res, calls), ([(4, [], True), (0, ["READING toy: draft"], False), (0, ["READING toy: draft"], False)], [4, 0]))

    @case("SF2", "[R] the NORMAL run asks for the self-test: `main` has `selftest_first` defaulting to True, and the module's `__main__` entry calls "
                 "`main(...)` without overriding it (the mutant: the default is False, so a real run skips the self-test)")
    def _():
        default = inspect.signature(main).parameters["selftest_first"].default
        with open(__file__, encoding="utf-8") as f:
            src = f.read()
        entries = list(re.finditer(r"if\s+__name__\s*==\s*[\"']__main__[\"']\s*:", src))
        tail = src[entries[-1].end():] if entries else ""
        return _eq((default is True, "main(" in tail, "selftest_first" in tail), (True, True, False))

    @case("H1","[N] the blanks before a marker are cut with it: 140 + 139 letters around `{ai}` are 280 code points (passes), 140 + 140 are 281 (refused)")
    def _():
        ok = _rd(_step1("x" * 140 + " {ai} " + "y" * 139))[0]
        over = _codes(_rd(_step1("x" * 140 + " {ai} " + "y" * 140))[0])
        return _eq((ok, over), ([], ["LREAD-STEP-LIMIT"]))

    # ---- fold 5: the hash domain of a comment, bounded and contained input, suggestions
    @case("T3b", "[T] only a change of the comment's indent RELATIVE to its own step changes the hash: under sub-step 1.1 a comment 3 columns in "
                 "is checked, 4 columns in stales `1.1`")
    def _():
        sc = _mini_sc(["A.", "B.\n   Note."], [0, 1])
        same = _rd(_mini_md("1. A.\n   1. B.\n      Note.\n"), sc)
        moved = _rd(_mini_md("1. A.\n   1. B.\n       Note.\n"), sc)
        return _eq((same[1][0], _reasons(moved[1])), ("READING toy: read", [_nc(("1.1", "B.")), "  reason: order changed"]))

    @case("MOVE2", "[O,T] a step keeps its hash when it moves with its comment: a sub-step with a comment promoted (the comment goes from 6 columns to 3), "
                   "a top step with a 2-line comment demoted and a sub-step with a 2-line comment promoted: every item checked, `order changed` only")
    def _():
        two = "B.\n   First comment line.\n   Second comment line."
        one = "B.\n   Note here."
        promo_one = _rd(_mini_md("1. A.\n2. B.\n   Note here.\n"), _mini_sc(["A.", one], [0, 1]))
        promo_two = _rd(_mini_md("1. A.\n2. B.\n   First comment line.\n   Second comment line.\n3. C.\n"), _mini_sc(["A.", two, "C."], [0, 1, 0]))
        demote_two = _rd(_mini_md("1. A.\n   1. B.\n      First comment line.\n      Second comment line.\n"), _mini_sc(["A.", two], [0, 0]))
        keep = _rd(_mini_md("1. A.\n   1. B.\n      Note here.\n"), _mini_sc(["A.", one], [0, 1]))
        return _eq([(r[0], r[1][0], _reasons(r[1])) for r in (promo_one, promo_two, demote_two, keep)],
                   [([], "READING toy: draft", ["  reason: order changed"])] * 3 + [([], "READING toy: read", [])])

    @case("S3b", "[S] `by` and `second_read_by` are compared after strip and casefold: `Ada` and `ada` are the same person, so the reading is `draft`")
    def _():
        refs, rep = _rd(BASE_MD, _js(_sc(by="Ada", second="ada")))
        return _eq((refs, rep[0], _reasons(rep)), ([], "READING toy: draft", ["  reason: by equals second_read_by"]))

    @case("CF1", "[S] the comparison strips blanks and casefolds (not lower-cases): `Ada` and ` ada `, and `Straße` and `STRASSE`, are the same person; `Ada` and `Adb` are not")
    def _():
        got = [_reasons(_rd(BASE_MD, _js(_sc(by=a, second=b)))[1]) for a, b in [("Ada", " ada "), ("Straße", "STRASSE"), ("Ada", "Adb")]]
        return _eq(got, [["  reason: by equals second_read_by"]] * 2 + [[]])

    @case("D1", "[N] `$$ ... $$` is ONE span for the sentence rule: a period inside it does not end a sentence")
    def _():
        return _eq((_sentences("Let $$x = 1. y = 2$$ be given. Done."), _sentences("Take $$a. b$$ and $$c. d$$ here. Done.")), (2, 2))

    @case("D2", "[V] `$$ ... $$` is one span for the marker parse: braces inside it are not markers")
    def _():
        return _eq(_rd(_step1("Let $$ {a, b} $$ hold."))[0], [])

    @case("M10", "[V] any `lean lines ...` body that is not exactly `lines a-b` in digits is exactly one LREAD-MARKER (never the Lean name `lines`); `{lean lines.x}` is a name")
    def _():
        bad = ["{lean lines}", "{lean lines 3-}", "{lean lines a-4}", "{lean lines 3 - 4}", "{lean lines 3-4 5}"]
        out = [_only(swap("3. Combine the parts; the total is at most `2 n²`.", "3. Combine. " + m), "LREAD-MARKER", where="toy#3")[0] for m in bad]
        good = _rd(_sub(BASE_MD, "3. Combine the parts; the total is at most `2 n²`.", "3. Combine. {lean lines.x}"))[0]
        return _eq((out, good), ([True] * len(bad), []))

    @case("M11", "[V,D] `{lean Name in File}` (the host build's spelling for a name the index lists in two files) is a marker and a Lean place: no refusal, step 3 leaves the `no Lean place` list; "
                 "`{lean Name in}`, `{lean Name in A B}` and `{lean lines in X}` are each exactly one LREAD-MARKER (the mutant: the form is refused as unknown, or `in` is part of the name)")
    def _():
        step3 = "3. Combine the parts; the total is at most `2 n²`."
        refs, rep = _rd(_sub(BASE_MD, step3, "3. Combine. {lean Toy.Beta.shared in Toy/Gamma.lean}"))
        bad = [_only(swap(step3, "3. Combine. " + m), "LREAD-MARKER", where="toy#3")[0] for m in ("{lean Name in}", "{lean Name in A B}", "{lean lines in X}")]
        return _eq((refs, "  no Lean place (1): u1" in rep, bad), ([], True, [True] * 3))

    # ---- I: the id of a reading is a safe file name
    WHY_CHARS = "letters, digits, underscore, dot and apostrophe only"
    WHY_DOT = "starts or ends with a dot"

    @case("SAFE1", "[I] a Lean qualified name is a safe id: `New.Foo.bar'` (a prime and dots), `A_b.c9` and `a'b` give no refusal. Catches: a rule that refuses `'` or `.` or `_`")
    def _():
        return _eq([_rd(BASE_MD, stem=x)[0] for x in ("New.Foo.bar'", "A_b.c9", "a'b")], [[], [], []])

    @case("SAFE2", "[I] an id that is not a safe file name is REFUSED, not escaped, one line `LREAD-SHAPE <id>.md not a safe file name: <why>`: a space, a non-ASCII letter (`\u00e9`), a slash and an empty id "
                   "(letters, digits, underscore, dot and apostrophe only), a trailing dot and a leading dot (starts or ends with a dot); a name that is bad twice gets the first why only. "
                   "Catches: any one of the characters let through, a dot rule on the inside of a name only, two lines for one name")
    def _():
        out = []
        for stem in ("a b", "\u00e9", "a.", ".a", "a b."):
            refs, rep = _rd(BASE_MD, stem=stem)
            out.append((refs, rep))
        for sid in ("a/b", ""):
            with tempfile.TemporaryDirectory() as d:
                _put(d, "ok.md", BASE_MD)
                out.append(check_reading(os.path.join(d, "ok.md"), None, statement_id=sid))
        line = lambda i, why: ["LREAD-SHAPE %s.md not a safe file name: %s" % (i, why)]
        return _eq(out, [(line("a b", WHY_CHARS), []), (line("\u00e9", WHY_CHARS), []), (line("a.", WHY_DOT), []), (line(".a", WHY_DOT), []),
                         (line("a b.", WHY_CHARS), []), (line("a/b", WHY_CHARS), []), (line("", WHY_CHARS), [])])

    @case("SAFE3", "[I] the same for a sidecar's stem under LREAD-SIDECAR, naming the sidecar file: a good reading with the sidecar `a b.second-read.json` is one `LREAD-SIDECAR a b.second-read.json not a safe file name: ...`; "
                   "a bad reading beside a bad sidecar gives both lines, reading first. Catches: the sidecar stem not looked at")
    def _():
        with tempfile.TemporaryDirectory() as d:
            _put(d, "ok.md", BASE_MD)
            _put(d, "a b.second-read.json", GOOD_SC)
            _put(d, "x y.md", BASE_MD)
            a = check_reading(os.path.join(d, "ok.md"), os.path.join(d, "a b.second-read.json"))
            b = check_reading(os.path.join(d, "x y.md"), os.path.join(d, "a b.second-read.json"))
        side = "LREAD-SIDECAR a b.second-read.json not a safe file name: " + WHY_CHARS
        return _eq((a, b), (([side], []), (["LREAD-SHAPE x y.md not a safe file name: " + WHY_CHARS, side], [])))

    @case("SAFE4", "[I] case collisions, by the pure rule `_case_collisions(code, names)`: names equal up to letter case are refused BOTH, each line naming the other (`equal up to letter case to <other>`), in sorted order; "
                   "names that differ by more than case are not. Catches: only one of the two refused, no other named, a collision on a prefix")
    def _():
        a = _case_collisions("LREAD-SHAPE", ["foo.md", "Foo.md", "bar.md", "foo2.md"])
        b = _case_collisions("LREAD-SIDECAR", ["Ab.second-read.json", "aB.second-read.json"])
        return _eq((a, b), (["LREAD-SHAPE Foo.md not a safe file name: equal up to letter case to foo.md", "LREAD-SHAPE foo.md not a safe file name: equal up to letter case to Foo.md"],
                           ["LREAD-SIDECAR Ab.second-read.json not a safe file name: equal up to letter case to aB.second-read.json",
                            "LREAD-SIDECAR aB.second-read.json not a safe file name: equal up to letter case to Ab.second-read.json"]))

    @case("SAFE5", "[I] in a folder the case collision is refused in `run_dir`: `Foo.md` and `foo.md` are exactly the two lines of SAFE4 (exit 1, no report); on a case-insensitive file system the two files cannot both exist "
                   "and the cell passes without running. The unsafe stem is refused in a folder too (`a b.md`: one line, no report block), and an orphan sidecar with an unsafe stem gets its two lines. "
                   "Catches: the rule only in `check_reading`, a folder that lets a collision through")
    def _():
        with tempfile.TemporaryDirectory() as d:
            _put(d, "q", "")
            insensitive = os.path.exists(os.path.join(d, "Q"))
        why = "not a safe file name: "
        rc, out, _err = _cli({"a b.md": BASE_MD})
        rc2, out2, _e2 = _cli({"a b.second-read.json": GOOD_SC})
        got = [(rc, out), (rc2, out2)]
        want = [(1, ["LREAD-SHAPE a b.md " + why + WHY_CHARS]),
                (1, ["LREAD-SIDECAR a b the sidecar has no reading beside it (a b.md)", "LREAD-SIDECAR a b.second-read.json " + why + WHY_CHARS])]
        if not insensitive:
            rc3, out3, _e3 = _cli({"Foo.md": BASE_MD, "foo.md": BASE_MD})
            got.append((rc3, out3))
            want.append((1, ["LREAD-SHAPE Foo.md " + why + "equal up to letter case to foo.md", "LREAD-SHAPE foo.md " + why + "equal up to letter case to Foo.md"]))
        return _eq(got, want)

    @case("SAFE6", "[I] a Windows device name is not a safe id: the part of the id before its first dot, compared without case, is CON PRN AUX NUL COM1 to COM9 or LPT1 to LPT9: `con`, `NUL`, `aux.x`, `com1`, `LPT9.foo` are each one "
                   "`LREAD-SHAPE <id>.md not a safe file name: a Windows device name`; `console`, `lptx`, `com10`, `com0` and `x.con` are fine; the same for a sidecar. "
                   "Catches: a match on the whole id only (`aux.x` passes), a prefix match (`console` refused), a case-sensitive match, a list that stops at COM1/LPT1")
    def _():
        why = "a Windows device name"
        bad = ["con", "NUL", "aux.x", "com1", "LPT9.foo", "Prn", "com9", "lpt1"]
        got = [_rd(BASE_MD, stem=x)[0] for x in bad]
        good = [_rd(BASE_MD, stem=x)[0] for x in ("console", "lptx", "com10", "com0", "x.con")]
        with tempfile.TemporaryDirectory() as d:
            _put(d, "ok.md", BASE_MD)
            _put(d, "nul.second-read.json", GOOD_SC)
            side = check_reading(os.path.join(d, "ok.md"), os.path.join(d, "nul.second-read.json"))
        return _eq((got, good, side), ([["LREAD-SHAPE %s.md not a safe file name: %s" % (x, why)] for x in bad], [[]] * 5,
                                      (["LREAD-SIDECAR nul.second-read.json not a safe file name: " + why], [])))

    @case("SAFE7", "[I] an id longer than 200 characters is refused (`LREAD-SHAPE <id>.md not a safe file name: longer than 200 characters`), exactly 200 passes; the same for a sidecar's stem. "
                   "Catches: no length rule, a limit of 199 or 201, the length counted with the extension")
    def _():
        ok, bad = "a" * 200, "a" * 201
        with tempfile.TemporaryDirectory() as d:
            _put(d, "ok.md", BASE_MD)
            _put(d, bad + ".second-read.json", GOOD_SC)
            side = check_reading(os.path.join(d, "ok.md"), os.path.join(d, bad + ".second-read.json"))
        return _eq((_rd(BASE_MD, stem=ok)[0], _rd(BASE_MD, stem=bad)[0], side),
                   ([], ["LREAD-SHAPE %s.md not a safe file name: longer than 200 characters" % bad],
                    (["LREAD-SIDECAR %s.second-read.json not a safe file name: longer than 200 characters" % bad], [])))

    # ---- X again: the limits of `by`, `second_read_by` and `date` (the page's)
    def side(**kw):
        return _rd(BASE_MD, _js(_sc(**kw)))[0]

    @case("SCL1", "[X] `by` and `second_read_by` are at most 80 characters: 80 pass, 81 are `LREAD-SIDECAR toy#sidecar key `<key>` has 81 characters (limit 80)`, each key on its own. "
                  "Catches: no limit, a limit of 79 or 81, a limit on `by` only")
    def _():
        a, b = "a" * 80, "b" * 80
        return _eq((side(by=a, second=b), side(by="a" * 81, second=b), side(by=a, second="b" * 81)),
                   ([], ["LREAD-SIDECAR toy#sidecar key `by` has 81 characters (limit 80)"], ["LREAD-SIDECAR toy#sidecar key `second_read_by` has 81 characters (limit 80)"]))

    @case("SCL2", "[X] a control character (any code point below 0x20, and 0x7f) in `by` or `second_read_by` is `LREAD-SIDECAR toy#sidecar key `<key>` holds a control or format character`: a tab, a newline, 0x1f and 0x7f; "
                  "a space and a non-ASCII letter are fine. Catches: a check for the tab only, 0x7f let through, a space refused")
    def _():
        bad = ["a\tb", "a\nb", "a\x1fb", "a\x7fb"]
        got = [side(by=x) for x in bad] + [side(second=bad[0])]
        want = [["LREAD-SIDECAR toy#sidecar key `by` holds a control or format character"]] * 4 + [["LREAD-SIDECAR toy#sidecar key `second_read_by` holds a control or format character"]]
        return _eq((got, side(by="Ada Lovelace", second="Bo \u00e9")), (want, []))

    @case("SCL2b", "[X] the page's rule for a name: NO character of Unicode general category Cc (U+0000-001F, U+007F-009F) or Cf (format characters), by `unicodedata.category`. Each of U+0080, U+009F, U+00AD, U+200B, U+200D (the zero-width joiner), "
                   "U+200E, U+202E, U+2060 and U+FEFF in `by` and in `second_read_by` is `LREAD-SIDECAR toy#sidecar key `<key>` holds a control or format character`; a space, U+00E9, a CJK character, an emoji (astral, So), U+00A0 (Zs), "
                   "U+0301 (a combining mark, Mn), U+FE0F (a variation selector, Mn: the emoji-sequence case) and U+E000 (private use, Co) are NOT refused. Catches: a test for Cc only (the format characters pass), for Cf only (U+0080 passes), "
                   "the range 0x80-0x9f dropped or the old rule (below 0x20 or 0x7f) kept, and a rule that is over-strict (every category C*, Zs, Mn)")
    def _():
        bad = ["\u0080", "\u009f", "\u00ad", "\u200b", "\u200d", "\u200e", "\u202e", "\u2060", "\ufeff"]
        good = ["\u0020", "\u00e9", "\u6f22", "\U0001f600", "\u00a0", "\u0301", "\ufe0f", "\ue000"]
        line = lambda k: ["LREAD-SIDECAR toy#sidecar key `%s` holds a control or format character" % k]
        got_by = [side(by="a" + c + "b") for c in bad]
        got_second = [side(second="a" + c + "b") for c in bad]
        ok = [(side(by="a" + c + "b"), side(second="a" + c + "b")) for c in good]
        return _eq((got_by, got_second, ok), ([line("by")] * len(bad), [line("second_read_by")] * len(bad), [([], [])] * len(good)))

    @case("SCL3b", "[X] the page's `date` takes a year of at least 100 (its `Date.UTC` maps the years 0 to 99 to 19xx, and the page then refuses them, so 0001 to 0099 are refused): `0001-01-01` and `0099-12-31` are each `LREAD-SIDECAR toy#sidecar key `date` is not a real YYYY-MM-DD day`; "
                   "`0100-01-01`, the real leap day `0400-02-29`, `0999-12-31`, `1000-01-01` and `2024-02-29` pass. Catches: no floor (`0001-01-01` and `0099-12-31` pass), a floor of 99 (`0099-12-31` passes), a floor of 101 (`0100-01-01` refused), a floor of 1000 (`0100-01-01`, `0400-02-29` and `0999-12-31` refused: the page accepts them)")
    def _():
        bad = ["0001-01-01", "0099-12-31"]
        good = ["0100-01-01", "0400-02-29", "0999-12-31", "1000-01-01", "2024-02-29"]
        line = ["LREAD-SIDECAR toy#sidecar key `date` is not a real YYYY-MM-DD day"]
        return _eq(([side(date=d) for d in bad], [side(date=d) for d in good]), ([line] * len(bad), [[]] * len(good)))

    @case("SCL2c", "[X] the name rule is Cc and Cf only (the page's `/[\\p{Cc}\\p{Cf}]/u`): an unassigned code point (U+0378, Cn), the line and paragraph separators (U+2028 Zl, U+2029 Zp) and a lone surrogate (U+D800, Cs, which reaches the check as a JSON escape) in `by` and in `second_read_by` are NOT refused. "
                   "Catches: a rule that refuses every category starting with C or Z, or that adds Cn, Cs or Zl/Zp to Cc and Cf (the page accepts them)")
    def _():
        good = ["\u0378", "\u2028", "\u2029", "\ud800"]
        return _eq([(side(by="a" + c + "b"), side(second="a" + c + "b")) for c in good], [([], [])] * len(good))

    @case("SCL3", "[X] `date` is a real `YYYY-MM-DD` day, four-digit year, no other format: `2024-02-29` (a leap day) and `2026-11-28` pass; `2026-02-30`, `2023-02-29`, `2026-2-3`, `2026-02-3`, `20261128`, `2026-11-28T00:00`, "
                  "` 2026-11-28`, `2026-11-28 ` (a trailing space), `2026-11-28` + a newline, `2026-11-28` + a tab, `0000-01-01` and a date written with non-ASCII digits are each `LREAD-SIDECAR toy#sidecar key `date` is not a real YYYY-MM-DD day`. "
                  "Catches: `fromisoformat` accepting `20261128`, a month length of 31, no leap rule, `\\d` matching other digits, `re.match` in place of `re.fullmatch` "
                  "(only the three trailing-whitespace cases catch it: `int()` of the day already refuses the `T` suffix)")
    def _():
        ok = [side(date=d) for d in ("2024-02-29", "2026-11-28")]
        bad = ["2026-02-30", "2023-02-29", "2026-2-3", "2026-02-3", "20261128", "2026-11-28T00:00", " 2026-11-28", "2026-11-28 ", "2026-11-28\n", "2026-11-28\t", "0000-01-01", "\u0662\u0660\u0662\u0666-11-28"]
        line = ["LREAD-SIDECAR toy#sidecar key `date` is not a real YYYY-MM-DD day"]
        return _eq((ok, [side(date=d) for d in bad]), ([[], []], [line] * len(bad)))

    # ---- X again: the optional `statement`
    def said(value):
        return side(top={"statement": value})

    def st_line(what):
        return "LREAD-SIDECAR toy#statement key `statement` " + what

    ST_STRING, ST_BREAK, ST_CTRL = st_line("must be a non-empty string"), st_line("holds a line break (it is one paragraph)"), st_line("holds a control or format character")
    BREAKS = ["\n", "\r", "\x0b", "\x0c", "\u0085", "\u2028", "\u2029"]

    def st_long(n):
        return st_line("has %d characters (limit 800)" % n)

    @case("STM1", "[X] `statement` is optional: with no such key, and with a good one, a sidecar gives no refusal and the same report. Catches: the key required, an absent key judged like an empty one, a status that depends on it")
    def _():
        return _eq((_rd(BASE_MD, GOOD_SC), _rd(BASE_MD, _js(_sc(top={"statement": "Every sum is bounded."})))), (([], FULL_READ), ([], FULL_READ)))

    @case("STM2", "[X] a `statement` that is present and not a string (null, a number, a bool, a list, an object, the falsy ones too) is exactly one LREAD-SIDECAR at `toy#statement`. "
                  "Catches: a truthiness or `.get` test that takes null for absent, a falsy value let through, a value turned into text with `str`")
    def _():
        bad = [None, 0, 5, 1.5, True, False, [], ["Every sum is bounded."], {}, {"en": "Every sum is bounded."}]
        return _eq([said(v) for v in bad], [[ST_STRING]] * len(bad))

    @case("STM3", "[X] a `statement` that is blank after `str.strip()` (empty, spaces, U+3000 and other non-ASCII white space; line breaks and tabs only too) is exactly one LREAD-SIDECAR, the blank one and no other. "
                  "Catches: a test for the empty string only, a strip of ASCII spaces only, an empty string taken for an absent key")
    def _():
        bad = ["", " ", "     ", "\u3000", "\u3000\u3000", "\u00a0\u2003 \u3000", " \t\n ", "\u2028"]
        return _eq([said(v) for v in bad], [[ST_STRING]] * len(bad))

    @case("STM4", "[X] a `statement` is at most 800 code points of the value as written: 800 pass, 801 is `has 801 characters (limit 800)`; 800 of U+1D4AB (1600 UTF-16 units, 3200 UTF-8 bytes) and 800 of U+00E9 pass; "
                  "spaces at the end count. Nothing is normalised and a combining mark counts: 400 of `e` + U+0301 pass, 401 are 802. "
                  "Catches: a limit of 799 or 801, UTF-16 units or UTF-8 bytes counted, a length taken after strip or after NFC, combining marks skipped, a message with no count")
    def _():
        wide = "\U0001d4ab"
        assert len(wide * 800) == 800 and len((wide * 800).encode("utf-16-le")) // 2 == 1600
        decomposed = "e\u0301"
        good = ["a" * 800, wide * 800, "\u00e9" * 800, decomposed * 400]
        bad = ["a" * 801, wide * 801, "a" * 799 + "  ", "a" * 1234, decomposed * 401]
        return _eq(([said(v) for v in good], [said(v) for v in bad]), ([[]] * len(good), [[st_long(n)] for n in (801, 801, 801, 1234, 802)]))

    @case("STM5", "[X] a `statement` is one paragraph: LF, CR, VT, FF, U+0085, U+2028 and U+2029, each inside, at the end and at the start, and CR LF, are exactly one LREAD-SIDECAR saying `holds a line break`, with no second line for the same character. "
                  "Catches: the check made after strip, `splitlines()` giving more than one line as the whole test (one trailing break passes), LF and CR only, a break also reported as a control character")
    def _():
        bad = [v for c in BREAKS for v in ("One" + c + "two.", "One two." + c, c + "One two.")] + ["One\r\ntwo.", "One two.\r\n"]
        return _eq([said(v) for v in bad], [[ST_BREAK]] * len(bad))

    @case("STM6", "[X] any other character of category Cc or Cf in a `statement`, inside, at the end and at the start, is exactly one LREAD-SIDECAR saying `holds a control or format character`: TAB, NUL, ESC, U+001C to U+001F (`splitlines` and `strip` take some of them "
                  "for breaks and space; this rule calls them controls), U+007F, U+0080, U+009F, U+00AD, U+200B, U+200E, U+202E, U+2066, U+2069, U+FEFF. Catches: Cc without Cf, Cf without Cc, TAB allowed, the check made after strip")
    def _():
        chars = ["\t", "\x00", "\x1b", "\x1c", "\x1d", "\x1e", "\x1f", "\x7f", "\u0080", "\u009f", "\u00ad", "\u200b", "\u200e", "\u202e", "\u2066", "\u2069", "\ufeff"]
        bad = [v for c in chars for v in ("One" + c + "two.", "One two." + c, c + "One two.")]
        return _eq([said(v) for v in bad], [[ST_CTRL]] * len(bad))

    @case("STM6b", "[X,R] the faults of one `statement` are all listed: over the limit, a line break and a TAB are three lines; and a bad `date` beside a bad `statement` is both lines. "
                   "Catches: a chain that stops at the first fault, `statement` judged only when the sidecar has no earlier fault")
    def _():
        both = side(date="2026-02-30", top={"statement": "One\ttwo."})
        return _eq((said("a" * 798 + "\n\t!"), both), ([st_long(801), ST_BREAK, ST_CTRL], ["LREAD-SIDECAR toy#sidecar key `date` is not a real YYYY-MM-DD day", ST_CTRL]))

    @case("STM7", "[X] a repeated `statement` key is exactly one LREAD-SIDECAR from the duplicate-key rule, though each value is good. Catches: the last value taken silently")
    def _():
        text = _js(_sc(top={"statement": "Second."})).replace('{"by": "Ada",', '{"statement": "First.", "by": "Ada",', 1)
        assert text.count('"statement"') == 2
        return _eq(_rd(BASE_MD, text)[0], ["LREAD-SIDECAR toy#sidecar duplicate key `statement`"])

    @case("STM8", "[X] ordinary maths text passes as a `statement`: backticks, U+2264, U+2260, U+1D4AB, U+03C7, quotes, backslashes, markdown-looking text, many sentences, no-break and ideographic spaces, a combining mark, a private-use character. "
                  "Catches: a markup, sentence-count, marker or wording rule, an over-strict character rule (Zs, Mn, every category C*)")
    def _():
        good = ["For every `\u03c7` and `\U0001d4ab`: `a \u2264 b` and `b \u2260 0`.", "He said \"bounded\", or 'small' \u201chere\u201d.", r"A backslash: \chi, \\ and a literal \n are text.",
                "# Not a heading **bold** [link](x) <b>tag</b> ```code``` $x$ {lean Toy.x} {ai} - item, line 12 of Toy.lean", "One. Two. Three. Four? Five!",
                "a\u00a0b\u3000c x\u0301 \ue000", "  Spaces at both ends.  "]
        return _eq([said(v) for v in good], [[]] * len(good))

    # bounded, contained input
    MIB = 1048576

    def cli_fs(setup):
        """(hung, rc, stdout lines, stderr) of the CLI over a folder `setup(inside, outside)` fills; the run has 5 seconds."""
        with tempfile.TemporaryDirectory() as root:
            inside, outside = os.path.join(root, "in"), os.path.join(root, "out")
            os.mkdir(inside)
            os.mkdir(outside)
            fifos = setup(inside, outside) or []
            res = {}

            def run():
                buf, err = io.StringIO(), io.StringIO()
                with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(err):
                    res["rc"] = main(["check_layered_readings.py", inside], selftest_first=False)
                res["out"] = [x for x in buf.getvalue().split("\n") if x]
                res["err"] = err.getvalue().strip()
            th = threading.Thread(target=run, daemon=True)
            th.start()
            th.join(5)
            hung = th.is_alive()
            if hung:
                for f in fifos:       # open the write end so a blocked open returns
                    try:
                        os.close(os.open(f, os.O_WRONLY | os.O_NONBLOCK))
                    except OSError:
                        pass
                th.join(2)
            return hung, res.get("rc"), res.get("out"), res.get("err")

    REF = "REFUSED: nothing written"

    @case("SYM1", "[R] a symlink named like a reading, pointing at a reading OUTSIDE the folder, is one `LREAD-SHAPE x.md is a symlink: not read` (exit 1), never read")
    def _():
        def setup(i, o):
            _put(o, "real.md", BASE_MD)
            os.symlink(os.path.join(o, "real.md"), os.path.join(i, "x.md"))
        return _eq(cli_fs(setup), (False, 1, ["LREAD-SHAPE x.md is a symlink: not read"], REF))

    @case("SYM2", "[R] a symlink to a file INSIDE the folder is refused too, and the real file it points at is read as usual")
    def _():
        def setup(i, o):
            _put(i, "y.md", BASE_MD)
            os.symlink(os.path.join(i, "y.md"), os.path.join(i, "x.md"))
        return _eq(cli_fs(setup), (False, 1, ["LREAD-SHAPE x.md is a symlink: not read"], REF))

    @case("SYM3", "[R] a dangling symlink named like a reading is refused as a symlink, not skipped")
    def _():
        def setup(i, o):
            os.symlink(os.path.join(o, "nothing.md"), os.path.join(i, "x.md"))
        return _eq(cli_fs(setup), (False, 1, ["LREAD-SHAPE x.md is a symlink: not read"], REF))

    @case("SYM4", "[R] a symlink named like a sidecar (to a file, and dangling) is one `LREAD-SIDECAR x.second-read.json is a symlink: not read`")
    def _():
        def to_file(i, o):
            _put(i, "x.md", BASE_MD)
            _put(o, "s.json", GOOD_SC)
            os.symlink(os.path.join(o, "s.json"), os.path.join(i, "x.second-read.json"))

        def dangling(i, o):
            _put(i, "x.md", BASE_MD)
            os.symlink(os.path.join(o, "nothing.json"), os.path.join(i, "x.second-read.json"))
        want = (False, 1, ["LREAD-SIDECAR x.second-read.json is a symlink: not read"], REF)
        return _eq((cli_fs(to_file), cli_fs(dangling)), (want, want))

    @case("SYM5", "[R] a symlink to a folder is refused as a symlink, while a real folder named like a reading stays skipped silently")
    def _():
        def setup(i, o):
            os.mkdir(os.path.join(i, "x.md"))
            os.symlink(o, os.path.join(i, "y.md"))
        return _eq(cli_fs(setup), (False, 1, ["LREAD-SHAPE y.md is a symlink: not read"], REF))

    @case("SYM6", "[R] the module function returns the refusal for a symlink reading and does not raise")
    def _():
        with tempfile.TemporaryDirectory() as d:
            _put(d, "real.md", BASE_MD)
            os.symlink(os.path.join(d, "real.md"), os.path.join(d, "x.md"))
            return _eq(check_reading(os.path.join(d, "x.md")), (["LREAD-SHAPE x.md is a symlink: not read"], []))

    @case("FIFO1", "[R] a FIFO named like a reading, and one named like a sidecar, are `... is not a regular file` and are never opened (no hang in 5 seconds)")
    def _():
        def reading(i, o):
            os.mkfifo(os.path.join(i, "x.md"))
            return [os.path.join(i, "x.md")]

        def sidecar(i, o):
            _put(i, "x.md", BASE_MD)
            os.mkfifo(os.path.join(i, "x.second-read.json"))
            return [os.path.join(i, "x.second-read.json")]
        return _eq((cli_fs(reading), cli_fs(sidecar)),
                   ((False, 1, ["LREAD-SHAPE x.md is not a regular file"], REF), (False, 1, ["LREAD-SIDECAR x.second-read.json is not a regular file"], REF)))

    @case("BIG1", "[R] a reading of exactly 1 MiB (1,048,576 bytes) is read; one byte more is `LREAD-SHAPE toy.md is over 1 MiB`")
    def _():
        base = BASE_MD.encode("utf-8")
        ok = _rd(base + b"\n" * (MIB - len(base)))
        over = _rd(base + b"\n" * (MIB - len(base) + 1))
        return _eq((ok[0], ok[1][0], over), ([], "READING toy: draft", (["LREAD-SHAPE toy.md is over 1 MiB"], [])))

    @case("BIG2", "[R] a sidecar of exactly 1 MiB is read; one byte more is `LREAD-SIDECAR toy.second-read.json is over 1 MiB`")
    def _():
        base = GOOD_SC.encode("utf-8")
        ok = _rd(BASE_MD, base + b" " * (MIB - len(base)))
        over = _rd(BASE_MD, base + b" " * (MIB - len(base) + 1))
        return _eq((ok[0], ok[1][0], over), ([], "READING toy: read", (["LREAD-SIDECAR toy.second-read.json is over 1 MiB"], [])))

    # full-width terminators (made-up Chinese text)
    @case("CJ1", "[N,L] a three-sentence Chinese step with no space anywhere is exactly one LREAD-STEP-LIMIT (sentences); two sentences pass")
    def _():
        three = _rd(_step1("第一句话。第二句话。第三句话。"))[0]
        two = _rd(_step1("第一句话。第二句话。"))[0]
        return _eq((_codes(three), "sentences" in three[0] if three else None, two), (["LREAD-STEP-LIMIT"], True, []))

    @case("CJ2", "[N] a Chinese sentence closed by a corner bracket (U+300D, U+300F) or a full-width parenthesis (U+FF09) ends at the closer: "
                 "`他说「好。」` is one sentence, and `他说「好。」下一句。` is two")
    def _():
        got = [_sentences(t) for t in ["他说「好。」", "他说『好。』", "他说（好。）",
                                        "他说「好。」下一句。", "他说（好。）下一句。"]]
        return _eq(got, [1, 1, 1, 2, 2])

    @case("CJ3", "[N] the full-width comma U+FF0C and semicolon U+FF1B do NOT end a sentence: a run of clauses joined by them is one sentence")
    def _():
        run = "甲，乙；丙，丁；戊，己；庚，辛"
        return _eq((_sentences(run), _sentences(run + "。"), _rd(_step1(run))[0]), (1, 1, []))

    @case("CJ4", "[N] a Chinese terminator inside a backtick span or a `$...$` span does not count")
    def _():
        return _eq((_sentences("见`甲。乙。丙。`然后停。"), _sentences("见$甲。乙。$然后停。")), (1, 1))

    @case("CJ5", "[N] mixed text: `A holds. 它成立。` and `它成立。A holds.` are two sentences; the ASCII whitespace rule still holds (`A.B。C` is two)")
    def _():
        return _eq((_sentences("A holds. 它成立。"), _sentences("它成立。A holds."), _sentences("A.B。C")), (2, 2, 2))

    @case("CJ6", "[N] the full-width exclamation U+FF01 and question mark U+FF1F end a sentence with no space after them")
    def _():
        return _eq((_sentences("太好了！真的吗？是的。"), _sentences("太好了！真的吗？")), (3, 2))

    # ---- IT: `--items PATH` prints the hashes the tool derives, so a second reader signs over the tool's own view.
    # (There is no IT13: the number was left free when the cells were first listed and nothing was renumbered; a gap is intended.)
    # The expected hashes below are computed here from item text written out by hand, never by the tool.
    NASTY_MD = ("## What this proof uses\n- Lemma A,\tspaced:   the sum is small.   {lean Toy.A}   \n\n## Proof\n"
                "1. First\tstep with tab here now. {ai}   \n   Comment line.   \n2. Second step.\n\n## About this proof\n"
                "  Indented about line.   \nSecond about line.\n\n\n## Not opened\n- Not opened thing.  \n")
    NASTY_ITEMS = [("1", "First\tstep with tab here now. {ai}\n   Comment line."), ("2", "Second step."),
                   ("u1", "Lemma A,\tspaced:   the sum is small.   {lean Toy.A}"),
                   ("about", "  Indented about line.\nSecond about line."), ("n1", "Not opened thing.")]
    NASTY_VIS = {"1": "First\tstep with tab here now.", "2": "Second step.", "u1": "Lemma A,\tspaced:   the sum is small.",
                 "about": "Indented about line. Second about line.", "n1": "Not opened thing."}

    def blk(sid, items, vis):
        """The exact block the mode prints for a clean reading, built from hand-written item texts."""
        rows = ["READING " + sid] + ["%s\t%s\t%s" % (k, _h(t), _fw(vis[k])) for k, t in items] + ["order\t" + _order_of(items)]
        return "\n".join(rows) + "\n"

    BASE_BLOCK = blk("toy", BASE_ITEMS, BASE_VIS)
    IT_REF = "REFUSED: nothing written"

    def icli(files, args=None, setup=None, relpath=None, observe=None):
        """(rc, stdout text, stderr text) of `--items` over a planted folder. `{d}` in args is the folder; `relpath` names a file in it."""
        with tempfile.TemporaryDirectory() as d:
            for n, t in files.items():
                if t is None:
                    os.mkdir(os.path.join(d, n))
                else:
                    _put(d, n, t)
            if setup:
                setup(d)
            if args is None:
                args = ["--items", "{d}" if relpath is None else os.path.join("{d}", relpath)]
            argv = ["check_layered_readings.py"] + [x.replace("{d}", d) for x in args]
            buf, err = io.StringIO(), io.StringIO()
            with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(err):
                rc = main(argv, selftest_first=False)
            if observe:
                observe(d)
            return rc, buf.getvalue().replace(d, "<D>"), err.getvalue().replace(d, "<D>")

    def parse_block(text):
        """[(key, hash, words)] of the lines under the READING line of a printed block, and the order hash."""
        rows = [ln.split("\t") for ln in text.split("\n")[1:] if ln]
        return [tuple(r) for r in rows if r[0] != "order"], [r[1] for r in rows if r[0] == "order"]

    def sc_from_block(text, by="Ada", second="Bo"):
        """A sidecar built BY HAND from a printed block: lists in printed order, about, order."""
        rows, order = parse_block(text)
        return _js({"by": by, "second_read_by": second, "date": "2026-11-28", "order": order[0],
                    "steps": [r[1] for r in rows if r[0][0].isdigit()], "uses": [r[1] for r in rows if r[0][0] == "u"],
                    "not_opened": [r[1] for r in rows if r[0][0] == "n"], "about": [r[1] for r in rows if r[0] == "about"][0]})

    @case("IT1", "[ITEMS,I4] a clean toy reading in a folder prints exactly `READING toy`, one `<key> TAB <sha256> TAB <first words>` line per item "
                 "(steps in pre-order, Uses, about, Not-opened), then `order TAB <hash>`; exit 0, nothing on stderr. "
                 "Catches: a hash taken from the raw line (number token and `- ` in it), about or the order line left out, Uses before steps (markers in the first words: IT1c)")
    def _():
        return _eq(icli({"toy.md": BASE_MD}), (0, BASE_BLOCK, ""))

    @case("IT1c", "[ITEMS,I4] the first words are cut from the VISIBLE text: a step whose first line starts with a marker, a step with a marker inside its first words and a Uses line with a marker "
                  "inside its first words print them with the markers cut (a step's first words never reach its comment). Only steps and Uses lines can differ: a marker in a Not-opened line or in About is "
                  "refused (LREAD-MARKER), so for those the item text and the visible text give the same words. Catches: first words taken from the item text with its markers or its comment")
    def _():
        md = ("## What this proof uses\n- Lemma X: {cite other} gives a bound. {lean Toy.U}\n\n## Proof\n1. {lean Toy.A} Short step. {ai}\n   Comment words follow here.\n"
              "2. Plain {ai} step.\n\n## About this proof\nText here.\n\n## Not opened\n- Not opened.\n")
        items = [("1", "{lean Toy.A} Short step. {ai}\n   Comment words follow here."), ("2", "Plain {ai} step."),
                 ("u1", "Lemma X: {cite other} gives a bound. {lean Toy.U}"), ("about", "Text here."), ("n1", "Not opened.")]
        vis = {"1": "Short step.", "2": "Plain step.", "u1": "Lemma X: gives a bound.", "about": "Text here.", "n1": "Not opened."}
        got = icli({"toy.md": md})
        return _eq((got, [r.split("\t")[2] for r in got[1].split("\n")[1:6]]),
                   ((0, blk("toy", items, vis), ""), ["Short step.", "Plain step.", "Lemma X: gives a bound.", "Text here.", "Not opened."]))

    @case("IT1b", "[ITEMS,I1] a `.md` file path gives the same block, the id being the file name without `.md`; the same for an id with dots and an apostrophe")
    def _():
        a = icli({"toy.md": BASE_MD, "other.md": "junk"}, relpath="toy.md")
        b = icli({"New.Foo.bar'.md": BASE_MD}, relpath="New.Foo.bar'.md")
        return _eq((a, b), ((0, BASE_BLOCK, ""), (0, BASE_BLOCK.replace("READING toy", "READING New.Foo.bar'"), "")))

    @case("IT2", "[ITEMS,I5] the rows `check_reading(items_out=...)` fills are the hashes the status derivation uses: a sidecar built FROM THE ROWS makes the same reading `read`, "
                 "on a reading whose texts have a tab, trailing blanks, an indented About and a comment; the rows equal the hand-hashed item texts; "
                 "the report is the same with and without `items_out`. Catches: a second hash computation (a strip, a join, a different domain)")
    def _():
        with tempfile.TemporaryDirectory() as d:
            _put(d, "toy.md", NASTY_MD)
            rows = []
            refs, rep = check_reading(os.path.join(d, "toy.md"), None, items_out=rows)
            keys = [r[0] for r in rows]
            by = lambda p: [r[1] for r in rows if p(r[0])]
            sc = _js({"by": "A", "second_read_by": "B", "date": "2026-11-28", "order": by(lambda k: k == "order")[0] if rows else "",
                      "steps": by(lambda k: k[0].isdigit()), "uses": by(lambda k: k[0] == "u"), "not_opened": by(lambda k: k[0] == "n"),
                      "about": (by(lambda k: k == "about") or [""])[0]})
            _put(d, "toy.second-read.json", sc)
            refs2, rep2 = check_reading(os.path.join(d, "toy.md"), os.path.join(d, "toy.second-read.json"))
            plain = check_reading(os.path.join(d, "toy.md"))
            with_rows = check_reading(os.path.join(d, "toy.md"), None, items_out=[])
        want_rows = [(k, _h(t), _fw(NASTY_VIS[k])) for k, t in NASTY_ITEMS] + [("order", _order_of(NASTY_ITEMS), "")]
        return _eq((refs, keys, [tuple(r) for r in rows], (refs2, rep2[0]), plain == with_rows),
                   ([], ["1", "2", "u1", "about", "n1", "order"], want_rows, ([], "READING toy: read"), True))

    @case("IT2b", "[ITEMS,I3] a reading with a refusal leaves `items_out` empty (a hash of text the tool cannot parse is not a view to sign), and the default None is accepted")
    def _():
        rows = ["stale"]
        with tempfile.TemporaryDirectory() as d:
            _put(d, "toy.md", _step1("x" * 300))
            refs, rep = check_reading(os.path.join(d, "toy.md"), None, items_out=rows)
            sig = inspect.signature(check_reading).parameters["items_out"].default
        return _eq((_codes(refs), rep, rows, sig), (["LREAD-STEP-LIMIT"], [], ["stale"], None))

    @case("IT3", "[ITEMS,I6] a sidecar built BY HAND from the printed hashes (steps, uses, not_opened in printed order, about, order), signed by two names, makes `check_reading` say "
                 "`read` for the toy reading and for the tab/blank/indent reading; the same sidecar with one name is `draft` with `by equals second_read_by` only. End to end.")
    def _():
        got = []
        for md, sid in ((BASE_MD, "toy"), (NASTY_MD, "toy")):
            printed = icli({"toy.md": md})[1]
            with tempfile.TemporaryDirectory() as d:
                _put(d, "toy.md", md)
                _put(d, "toy.second-read.json", sc_from_block(printed))
                two = check_reading(os.path.join(d, "toy.md"), os.path.join(d, "toy.second-read.json"))
                _put(d, "toy.second-read.json", sc_from_block(printed, by="Ada", second="ADA"))
                one = check_reading(os.path.join(d, "toy.md"), os.path.join(d, "toy.second-read.json"))
            got.append((two[0], two[1][0], [x for x in one[1] if x.startswith("  reason")]))
        return _eq(got, [([], "READING toy: read", ["  reason: by equals second_read_by"])] * 2)

    @case("IT4", "[ITEMS,I3] a reading the check would refuse prints its refusal lines (ALL of them) and nothing else: no `READING` line, no hash, no order line; exit 1, `REFUSED: nothing written` on stderr. "
                 "Catches: the block printed anyway, a block beside the refusals")
    def _():
        md = _step1("x" * 300, md=_sub(BASE_MD, "3. Combine the parts; the total is at most `2 n²`.", "3. Combine. {lean Toy.Z} {cite toy}"))
        refs = _rd(md)[0]
        got = icli({"toy.md": md})
        return _eq((len(refs) >= 2, got), (True, (1, "".join(r + "\n" for r in refs), IT_REF + "\n")))

    @case("IT5", "[ITEMS,I3] a folder of two readings, one refused: the refusal lines of that one, the block of the other (in sorted name order), exit 1, `REFUSED: nothing written`; "
                 "the refused one sorted first and sorted last give the same two parts")
    def _():
        bad = _step1("x" * 300)
        refs = _rd(bad)[0]
        first = icli({"a.md": bad, "b.md": BASE_MD})
        last = icli({"a.md": BASE_MD, "b.md": bad})
        return _eq((first, last), ((1, "".join(r.replace("toy#", "a#") + "\n" for r in refs) + BASE_BLOCK.replace("READING toy", "READING b"), IT_REF + "\n"),
                                   (1, BASE_BLOCK.replace("READING toy", "READING a") + "".join(r.replace("toy#", "b#") + "\n" for r in refs), IT_REF + "\n")))

    @case("IT6", "[ITEMS,I1] usage errors, each exit 2 with nothing on stdout and the usage text on stderr: `--items` twice, `--items=x` (with and without a path), no path, two paths, `--items --selftest` "
                 "(either order), an unknown option; the usage text names `--items`. Plain `--selftest` is not a usage error. Catches: a second `--items` accepted, a value accepted")
    def _():
        bad = [["--items", "--items", "{d}"], ["--items=x", "{d}"], ["--items=x"], ["--items"], ["--items", "{d}", "{d}"], ["--items", "--selftest"],
               ["--selftest", "--items"], ["--items", "--bogus", "{d}"], ["--items", "{d}", "--items"]]
        got = [icli({"toy.md": BASE_MD}, args=a) for a in bad]
        return _eq(([(r[0], r[1], "check_layered_readings.py --items" in r[2]) for r in got], "--items" in USAGE),
                   ([(2, "", True)] * len(bad), True))

    @case("IT7", "[ITEMS,I2] the same bounded, contained reader as the check: a symlink PATH is `LREAD-SHAPE x.md is a symlink: not read` (a dangling one too), an oversize PATH is "
                 "`LREAD-SHAPE toy.md is over 1 MiB`, exactly 1 MiB is read; each refusal is exit 1 with nothing else on stdout")
    def _():
        def link(d):
            os.symlink(os.path.join(d, "real.md"), os.path.join(d, "x.md"))

        def dangling(d):
            os.symlink(os.path.join(d, "nothing.md"), os.path.join(d, "x.md"))
        base = BASE_MD.encode("utf-8")
        sym = icli({"real.md": BASE_MD}, setup=link, relpath="x.md")
        dang = icli({}, setup=dangling, relpath="x.md")
        over = icli({"toy.md": base + b"\n" * (MIB - len(base) + 1)}, relpath="toy.md")
        exact = icli({"toy.md": base + b"\n" * (MIB - len(base))}, relpath="toy.md")
        return _eq((sym, dang, over, exact[0], exact[1].split("\n")[0]),
                   ((1, "LREAD-SHAPE x.md is a symlink: not read\n", IT_REF + "\n"), (1, "LREAD-SHAPE x.md is a symlink: not read\n", IT_REF + "\n"),
                    (1, "LREAD-SHAPE toy.md is over 1 MiB\n", IT_REF + "\n"), 0, "READING toy"))

    @case("IT8", "[ITEMS,I7] deterministic: two runs give the same bytes; a folder is read in sorted name order whatever order the files were made in (`B.md` before `a.md`, code-point order); "
                 "the same bytes from a folder and from the file path")
    def _():
        files = {"c.md": BASE_MD, "a.md": NASTY_MD, "B.md": BASE_MD}
        one, two = icli(files), icli(files)
        ids = [ln.split()[1] for ln in one[1].split("\n") if ln.startswith("READING ")]
        solo = icli({"a.md": NASTY_MD}, relpath="a.md")[1]
        return _eq((one == two, ids, solo == one[1][one[1].index("READING a"):one[1].index("READING c")]), (True, ["B", "a", "c"], True))

    @case("IT9", "[ITEMS,I9] read-only: every file in the folder keeps its bytes and its mtime, no file is added or removed, for a folder run and a file-path run, a refused reading included. "
                 "Catches: a mode that writes a file (an items file, a sidecar, a touch)")
    def _():
        snaps = {}

        def old(d):
            for n in os.listdir(d):
                os.utime(os.path.join(d, n), ns=(1_000_000_000_000_000_000, 1_000_000_000_000_000_000))
            snaps["before"] = snap(d)

        def snap(d):
            out = {}
            for n in sorted(os.listdir(d)):
                st = os.lstat(os.path.join(d, n))
                with open(os.path.join(d, n), "rb") as f:
                    out[n] = (f.read(), st.st_mtime_ns, st.st_mode)
            return out

        def after(d):
            snaps["after"] = snap(d)
        files = {"a.md": BASE_MD, "b.md": _step1("x" * 300), "a.second-read.json": GOOD_SC}
        icli(files, setup=old, observe=after)
        same_dir = snaps["before"] == snaps["after"]
        icli(files, setup=old, observe=after, relpath="a.md")
        return _eq((same_dir, snaps["before"] == snaps["after"], sorted(snaps["after"])), (True, True, ["a.md", "a.second-read.json", "b.md"]))

    @case("IT10", "[ITEMS,I8] the self-test runs first in this mode too, by the DEFAULT: a failing one exits 4 with nothing on stdout and `REFUSED: selftest failed`; a passing one lets the block print; "
                  "the default is not overridden (the mutant: the items mode skips the self-test)")
    def _():
        g, real, calls, res = globals(), globals()["selftest_quiet"], [], []
        with tempfile.TemporaryDirectory() as d:
            _put(d, "toy.md", BASE_MD)
            for stub_rc in (4, 0):
                def stub(rc=stub_rc):
                    calls.append(rc)
                    return rc
                g["selftest_quiet"] = stub
                buf, err = io.StringIO(), io.StringIO()
                try:
                    with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(err):
                        rc = main(["check_layered_readings.py", "--items", d])
                finally:
                    g["selftest_quiet"] = real
                res.append((rc, buf.getvalue(), "REFUSED: selftest failed" in err.getvalue()))
        return _eq((res, calls), ([(4, "", True), (0, BASE_BLOCK, False)], [4, 0]))

    @case("IT11", "[ITEMS,I2] no sidecar is read, looked at or judged: a clean reading with a malformed sidecar, a sidecar with an unsafe name, a dangling sidecar symlink, an orphan sidecar and a misnamed "
                  "sidecar beside it gives the same bytes and the same exit code as the reading alone, by folder and by file path. Catches: a sidecar read when one is present")
    def _():
        def link(d):
            os.symlink(os.path.join(d, "nothing.json"), os.path.join(d, "dang.second-read.json"))
        alone = icli({"toy.md": BASE_MD})
        extras = {"toy.md": BASE_MD, "toy.second-read.json": "{not json", "a b.second-read.json": GOOD_SC, "orphan.second-read.json": GOOD_SC,
                  "mis.second_read.json": GOOD_SC}
        with_dir = icli(extras, setup=link)
        with_file = icli(extras, setup=link, relpath="toy.md")
        return _eq((alone, with_dir, with_file), ((0, BASE_BLOCK, ""),) * 3)

    @case("IT12", "[ITEMS,I4] a tab inside the first words is written as one space, so every item line (the `order` line has one tab) has exactly two tabs; the hash is still over the text with its tab. "
                  "Catches: first words cut from the raw text, a tab kept")
    def _():
        out = icli({"toy.md": NASTY_MD})
        lines = [ln for ln in out[1].split("\n") if ln and not ln.startswith(("READING", "order\t"))]
        return _eq((out, [ln.count("\t") for ln in lines], [ln.split("\t")[2] for ln in lines if ln[0] in "1u"]),
                   ((0, blk("toy", NASTY_ITEMS, NASTY_VIS), ""), [2] * len(lines), ["First step with tab here now.", "Lemma A, spaced: the sum is"]))

    @case("IT14", "[ITEMS,T] the number token is not in the hash: renumbering `1.` `2.` to `7.` `9.` (sub-steps too) and writing the bullets with more blanks gives the same item lines and the same order hash. "
                  "Catches: a hash over the raw line")
    def _():
        md2 = _sub(_sub(_sub(_sub(BASE_MD, "\n1. By", "\n7. By"), "\n2. Split", "\n9. Split"), "\n   1. The left", "\n   5. The left"), "\n- Lemma Alpha", "\n-   Lemma Alpha")
        return _eq(icli({"toy.md": md2}), (0, BASE_BLOCK, ""))

    @case("IT15", "[ITEMS,I2,I9] a folder gets the same file-name refusals as the check for `.md` names (a bare `.md`, `x.MD`, an unsafe id `a b.md`, a case collision) and NONE about sidecars; "
                  "the clean reading beside them still prints its block; exit 1")
    def _():
        why = "not a safe file name: "
        with tempfile.TemporaryDirectory() as d:
            _put(d, "q", "")
            insensitive = os.path.exists(os.path.join(d, "Q"))
        files = {".md": "x", "x.MD": "x", "a b.md": BASE_MD, "ok.md": BASE_MD, "zz.second-read.json": "junk", "y.second_read.json": "junk"}
        if not insensitive:
            files.update({"Foo.md": BASE_MD, "foo.md": BASE_MD})
        rc, out, err = icli(files)
        want = ["LREAD-SHAPE a b.md " + why + WHY_CHARS]
        if not insensitive:
            want += ["LREAD-SHAPE Foo.md " + why + "equal up to letter case to foo.md", "LREAD-SHAPE foo.md " + why + "equal up to letter case to Foo.md"]
        want += ["LREAD-SHAPE .md no statement id in the file name", "LREAD-SHAPE x.MD misnamed: a reading's file name ends in `.md` in lower case"]
        got = out.split("\n")
        refusal_lines = [ln for ln in got if ln.startswith("LREAD-")]
        return _eq((rc, err, sorted(refusal_lines), blk("ok", BASE_ITEMS, BASE_VIS).rstrip("\n") in out, "LREAD-SIDECAR" in out),
                   (1, IT_REF + "\n", sorted(want), True, False))

    @case("IT15b", "[ITEMS,I9] a case collision refuses BOTH readings even when each is otherwise clean: `Foo.md` and `foo.md` print no `READING` line and no hash, only the two collision lines "
                   "(each naming the other), exit 1, `REFUSED: nothing written`; on a case-insensitive file system the cell passes without running. Catches: a collided reading still printing its block")
    def _():
        with tempfile.TemporaryDirectory() as d:
            _put(d, "q", "")
            if os.path.exists(os.path.join(d, "Q")):
                return True, ""
        why = "not a safe file name: equal up to letter case to "
        return _eq(icli({"Foo.md": BASE_MD, "foo.md": BASE_MD}),
                   (1, "LREAD-SHAPE Foo.md " + why + "foo.md\nLREAD-SHAPE foo.md " + why + "Foo.md\n", IT_REF + "\n"))

    MISNAMED = "LREAD-SHAPE x.MD misnamed: a reading's file name ends in `.md` in lower case"
    NOID = "LREAD-SHAPE .md no statement id in the file name"

    @case("IT18", "[ITEMS,R] a folder with ONE clean reading and a lone `x.MD` (no other refused reading) is exit 1: the clean block, the misnamed line, `REFUSED: nothing written` on stderr. "
                  "Catches: a folder-level refusal that prints but leaves the exit 0 (a refusal turned into a silent success)")
    def _():
        return _eq(icli({"ok.md": BASE_MD, "x.MD": "x"}), (1, blk("ok", BASE_ITEMS, BASE_VIS) + MISNAMED + "\n", IT_REF + "\n"))

    @case("IT19", "[ITEMS,R] where folder-level refusals sit: AFTER the blocks of all readings, whatever the readings' names (a clean `a.md` before and a clean `z.md` after the names `.md` and `m.MD`), "
                  "the two lines in sorted name order. Catches: the folder-level lines printed before the blocks, or between them")
    def _():
        got = icli({"a.md": BASE_MD, "z.md": BASE_MD, "m.MD": "x", ".md": "x"})
        want = blk("a", BASE_ITEMS, BASE_VIS) + blk("z", BASE_ITEMS, BASE_VIS) + NOID + "\n" + MISNAMED.replace("x.MD", "m.MD") + "\n"
        return _eq(got, (1, want, IT_REF + "\n"))

    @case("IT20", "[ITEMS,R] a file path that is a bare `.md` is exit 1 with the single line `LREAD-SHAPE .md no statement id in the file name`, `REFUSED: nothing written` on stderr, no block. "
                  "Catches: the refusal dropped (exit 0, nothing printed), or the file read as a reading with an empty id")
    def _():
        return _eq(icli({".md": BASE_MD}, relpath=".md"), (1, NOID + "\n", IT_REF + "\n"))

    @case("IT21", "[ITEMS,R] a file path `x.MD` is exit 1 with the single misnamed line and `REFUSED: nothing written` on stderr, no block. Catches: the refusal dropped, or the file read as a reading")
    def _():
        return _eq(icli({"x.MD": BASE_MD}, relpath="x.MD"), (1, MISNAMED + "\n", IT_REF + "\n"))

    @case("IT16", "[ITEMS,R] a folder with no reading (only sidecars, a folder named like a reading, or nothing) is `CHECKED NOTHING: no reading in <folder>` on stdout, exit 1, nothing on stderr; "
                  "a sidecar is not judged")
    def _():
        got = [icli(f) for f in ({}, {"s.second-read.json": "junk"}, {"x.md": None})]
        return _eq(got, [(1, "CHECKED NOTHING: no reading in <D>\n", "")] * 3)

    @case("IT17", "[ITEMS,I9] input that cannot be read is exit 2 with `cannot read input: ...` on stderr and NOTHING on stdout, even when a clean reading came first: a reading that is not UTF-8, a path that does not exist, "
                  "a path that is neither a folder nor a `.md` file")
    def _():
        bad = icli({"a.md": BASE_MD, "b.md": b"\xff\xfe junk"})
        missing = icli({}, args=["--items", os.path.join("{d}", "nope.md")])
        other = icli({"x.txt": "words"}, relpath="x.txt")
        return _eq([(r[0], r[1], r[2].startswith("cannot read input: ")) for r in (bad, missing, other)], [(2, "", True)] * 3)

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
