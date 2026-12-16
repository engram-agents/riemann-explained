#!/usr/bin/env python3
"""Sets the sky's read flag (stars.read) and the first-visit start star (start) from the readings list, joining by the Lean name, never by an index.

  add_read.py STARS.json READINGS.json -o OUT.json

READINGS.json is a JSON list in page order; each entry has `s` (the Lean name, the join key) and may have `cid` ('c1', 'c2', ...) and `i` (the star's index in the star file it was written for; only a cross-check here, because an index is valid for one star file only).
A star file's `names[i]` is the Lean name of star i; a private declaration is listed there as `_private.<module>.0.<name>`, and the join compares names with that prefix removed (on both sides; any two stars that become one name are refused, whether or not a reading names them). The result has stars.read[i] = 1 for each star named by a reading and 0 for every other, and `start` = the star of the first reading in page order, that is, the first entry of the list. A cid names a card in a link and says nothing about its place, so it does not decide `start`.
It REFUSES (exit 2, nothing written) when: a reading has no `s`; two readings share an `s`; a reading's `s` names no star; any two stars carry one name (after the prefix is removed; the join would be a guess); the star file has no names list of the right length; cids are present on some entries only, or two entries share a cid number.
Prints one line per kind of finding and a summary; `index-drift` counts readings whose own `i` differs from the star found by name (the flag would have pointed at the wrong star)."""
import json, re, sys
PRIVATE = re.compile(r"^_private\..*?\.0\.")      # the star file lists a private declaration as _private.<module>.0.<name> (820 of 23,832 on the real file, 2026-11-30); a reading names it without the prefix
def key(name): return PRIVATE.sub("", name, count=1)

def build(raw, readings):
    st = raw.get("stars") if isinstance(raw, dict) else None
    names = raw.get("names") if isinstance(raw, dict) else None
    if not isinstance(st, dict) or not isinstance(names, list) or any(not isinstance(n, str) for n in names):
        raise ValueError("the star file has no list of names")
    n = len(st.get("x", []))
    if len(names) != n: raise ValueError(f"names has {len(names)} entries and the star file {n} stars")
    if not isinstance(readings, list) or not readings: raise ValueError("the readings list is empty or not a list")
    where = {}
    for i, name in enumerate(names): where.setdefault(key(name), []).append(i)
    for k_, hs in where.items():      # ANY two stars that strip to one name are refused, whether or not a reading names them
        if len(hs) > 1: raise ValueError(f"the name {k_} belongs to {len(hs)} stars ({names[hs[0]]} and {names[hs[1]]}): the join would be a guess")
    seen, found, drift = set(), [], 0
    for k, r in enumerate(readings):
        if not isinstance(r, dict) or not isinstance(r.get("s"), str) or not r["s"]: raise ValueError(f"reading {k} has no s")
        s = key(r["s"])
        if s in seen: raise ValueError(f"two readings share the name {s}")
        seen.add(s)
        hits = where.get(s, [])
        if not hits: raise ValueError(f"reading {k} ({s}) names no star in this star file")
        if isinstance(r.get("i"), int) and r["i"] != hits[0]: drift += 1
        found.append((r, hits[0]))
    cids = [re.fullmatch(r"c(\d+)", r.get("cid", "")) if isinstance(r.get("cid"), str) else None for r, _ in found]
    if any(cids) and not all(cids): raise ValueError("cid is present on some readings only")
    if all(cids):
        nums = [int(m.group(1)) for m in cids]
        if len(set(nums)) != len(nums): raise ValueError("two readings share a cid number")
    first = found[0][1]      # page order is the list's order
    read = [0] * n
    for _, i in found: read[i] = 1
    out = json.loads(json.dumps(raw)); out["stars"]["read"] = read; out["start"] = first
    return out, {"readings": len(found), "read stars": sum(read), "start": first, "index-drift": drift}

def main(argv):
    if len(argv) != 5 or argv[3] != "-o":
        print(__doc__.split("\n\n")[0], file=sys.stderr); return 2
    try:
        raw = json.load(open(argv[1], encoding="utf-8")); readings = json.load(open(argv[2], encoding="utf-8"))
        out, info = build(raw, readings)
    except (ValueError, OSError, json.JSONDecodeError) as e:
        print("REFUSED:", e, file=sys.stderr); return 2
    json.dump(out, open(argv[4], "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
    print("add_read:", ", ".join(f"{k} {v}" for k, v in info.items())); return 0

if __name__ == "__main__": sys.exit(main(sys.argv))
