"""The list of readings, generated from the readings folder: every <name>.md that has a <name>.second-read.json.

The declaration's name is the file name. Its place in the Lean source is the extractor's record for that NAME (the
private prefix removed). The order of this list is the order of the page and of its contents list, in three groups:
"lead", the readings at the top, in the entry order of beta0_titles.json (entries marked "ordered": false excepted);
"numbered", the others whose star's display name carries a number, by that number compared part by part (4.6.9 before
4.6.16); and "unnumbered", the rest, by the words their contents row shows (row_words) without case (word_order), the
full Lean name deciding a tie between rows with the same words. A card's id does not come from its place here: it is the statement's entry in
cids.json (cids.py), since a saved link may use it. Nothing is skipped silently: a reading that cannot be placed is a
refusal that names it. A reading that is no longer in the folder, beta 0 or later, is simply not listed (its id stays
retired in cids.json; refresh.py prints the retired ids).
"""
import json
import os
import re

from add_read import key

MD, SIDE = ".md", ".second-read.json"
NUMBERED = re.compile(r"[A-Z][a-z]+ ([0-9]+(?:\.[0-9]+)*)")      # a star's display name that is a number: "Lemma 4.6.16"


class Refused(Exception):
    pass


def by_name(names, recs):
    """{name without the private prefix: record or None}. Two stars that become one name are refused."""
    if len(names) != len(recs):
        raise Refused("%d star names and %d records" % (len(names), len(recs)))
    full, out = {}, {}
    for name, rec in zip(names, recs):
        k = key(name)
        if k in full:
            raise Refused("two stars strip to one name %s: %s and %s" % (k, full[k], name))
        full[k], out[k] = name, rec
    return out


def number_of(shown):
    """The number in a star's display name as a tuple of integers, or None when the name carries none."""
    m = NUMBERED.fullmatch(shown)
    return tuple(int(p) for p in m.group(1).split(".")) if m else None


def is_lean_name(decl, shown):
    """True when a star's display name carries no designation: it is the last part of the Lean name."""
    return shown == decl.split(".")[-1]


def row_words(decl, shown, title):
    """A contents row's words (shown: the star's display name; title: the short title, or None or empty): the designation
    and the title; for a star with no designation the title, and the Lean short name only when it has none."""
    title = title or None
    if is_lean_name(decl, shown):
        return title or shown
    return shown if title is None else shown + " \u00b7 " + title


def utf16_units(s):
    """A sort key that compares strings by UTF-16 code units, as JavaScript's < does (Python's compares code points)."""
    return s.encode("utf-16-be")


def word_order(words, decl):
    """The sort key of a row with no number: its words without case (casefold), then the words as they stand and the full
    Lean name, both by UTF-16 code units, so the order is fully determined."""
    return words.casefold(), utf16_units(words), utf16_units(decl)


def listed(readings_dir):
    """(the names with both files, the names with a reading and no sidecar). A sidecar without a reading is refused."""
    files = os.listdir(readings_dir)
    mds = {f[:-len(MD)] for f in files if f.endswith(MD)}
    sides = {f[:-len(SIDE)] for f in files if f.endswith(SIDE)}
    if sides - mds:
        raise Refused("a sidecar without a reading: " + ", ".join(sorted(sides - mds)))
    return mds & sides, mds - sides


def build_list(readings_dir, names, recs, beta0, display):
    """(entries, report). names, recs: the star names and the extractor's records in the same order, as
    build_lean.records returns them; display: the star file's display names, in that order too. beta0: [{"decl", "title"}]
    in the order of the readings at the top; an entry with "ordered": false only gives its title. Each entry's "group" is
    "lead", "numbered" or "unnumbered"."""
    records = by_name(names, recs)
    if len(display) != len(names):
        raise Refused("%d star names and %d display names" % (len(names), len(display)))
    shown = {key(n): d for n, d in zip(names, display)}
    numbers = {k: number_of(d) for k, d in shown.items()}
    have, no_sidecar = listed(readings_dir)
    titles = {e["decl"]: e["title"] for e in beta0}
    entries, bad = [], []
    ordered = [e["decl"] for e in beta0 if e.get("ordered", True)]      # "ordered": false gives a title but no place in the old order
    lead = [d for d in ordered if d in have]
    rest = sorted(have - set(ordered))
    numbered = sorted((d for d in rest if numbers.get(d)), key=lambda d: (numbers[d], d))
    # a name with no star has no row; it stands under its own name here and is refused below
    unnumbered = sorted((d for d in rest if not numbers.get(d)),
                        key=lambda d: word_order(row_words(d, shown.get(d, d), titles.get(d)), d))
    for group, decl in [(g, d) for g, ds in (("lead", lead), ("numbered", numbered), ("unnumbered", unnumbered)) for d in ds]:
        if decl not in records:
            bad.append(decl + ": no star has this name")
            continue
        rec = records[decl]
        if not rec:
            bad.append(decl + ": the extractor has no Lean record for it")
            continue
        if rec[4]:
            bad.append(decl + ": its Lean record is cut at the extractor's line cap")
            continue
        with open(os.path.join(readings_dir, decl + SIDE), encoding="utf-8") as f:
            side = json.load(f)
        lacking = [k for k in ("by", "second_read_by", "date") if not (isinstance(side.get(k), str) and side[k].strip())]
        if lacking:
            bad.append(decl + ": the sidecar has no " + ", ".join(lacking))
            continue
        statement = side.get("statement")
        if not (isinstance(statement, str) and statement.strip()):
            statement = None
        entries.append({"decl": decl, "group": group, "file": rec[0], "stmt": [rec[1], rec[2]], "title": titles.get(decl), "statement": statement,
                        "text": os.path.join(readings_dir, decl + MD), "by": side["by"], "read_by": side["second_read_by"],
                        "read_on": side["date"]})
    if bad:
        raise Refused("readings that cannot be listed:\n  " + "\n  ".join(bad))
    report = {"missing_statement": [e["decl"] for e in entries if e["statement"] is None], "no_sidecar": sorted(no_sidecar)}
    return entries, report
