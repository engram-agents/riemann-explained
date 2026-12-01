#!/usr/bin/env python3
"""Writes stars.depth (steps to the final theorem; -1 = no route) into the star file from the reader's meta.json.

  add_depth.py STARS.json META.json -o OUT.json

The join is POSITIONAL (2026-11-30): meta.depth has one entry per star, in the order of stars.names. It REFUSES (exit 2, nothing written) unless ALL hold:
  - meta.depth, names and every stars column have the same length, and every depth is an integer >= -1;
  - exactly one depth is 0, it is star 0, and star 0 is the final theorem (stars.kind[0] == 2);
  - the stars with depth -1 are exactly the stars of the part named 'Not used by the final theorem' (one such part must exist);
  - when the star file already has stars.depth, it equals meta.depth entry for entry (one build, two copies).
meta carries no node_order hash, so these checks are the only guard against a meta.json from another build."""
import json, sys
OUTSIDE = "not used by the final theorem"

def build(raw, meta):
    st = raw.get("stars") if isinstance(raw, dict) else None
    names = raw.get("names") if isinstance(raw, dict) else None
    depth = meta.get("depth") if isinstance(meta, dict) else None
    if not isinstance(st, dict) or not isinstance(names, list): raise ValueError("the star file has no stars or names")
    if not isinstance(depth, list): raise ValueError("meta.json has no depth list")
    n = len(names)
    for k, col in st.items():
        if isinstance(col, list) and len(col) != n: raise ValueError(f"stars.{k} has {len(col)} entries and names {n}")
    if len(depth) != n: raise ValueError(f"meta.depth has {len(depth)} entries and the star file {n} stars")
    if any(type(d) is not int or d < -1 for d in depth): raise ValueError("a depth is not an integer of at least -1")
    zeros = [i for i, d in enumerate(depth) if d == 0]
    if zeros != [0]: raise ValueError(f"the zeros are at {zeros[:5]}; exactly one 0 is expected, at star 0")
    if not isinstance(st.get("kind"), list) or st["kind"][0] != 2: raise ValueError("star 0 is not the final theorem (kind 2)")
    parts = [i for i, p in enumerate(raw.get("parts", [])) if isinstance(p, dict) and str(p.get("name", "")).strip().lower() == OUTSIDE]
    if len(parts) != 1: raise ValueError(f"{len(parts)} parts are named 'Not used by the final theorem'; exactly one is expected")
    if not isinstance(st.get("part"), list): raise ValueError("the star file has no part column")
    minus = {i for i, d in enumerate(depth) if d == -1}; outside = {i for i, p in enumerate(st["part"]) if p == parts[0]}
    if minus != outside: raise ValueError(f"the stars with no route ({len(minus)}) are not the stars of the 'not used' part ({len(outside)}); {len(minus ^ outside)} differ")
    if "depth" in st and st["depth"] != depth: raise ValueError("stars.depth already exists and differs from meta.depth")
    out = json.loads(json.dumps(raw)); out["stars"]["depth"] = depth
    return out, {"stars": n, "no route": len(minus), "deepest": max(depth)}

def main(argv):
    if len(argv) != 5 or argv[3] != "-o":
        print(__doc__.split("\n\n")[0], file=sys.stderr); return 2
    try:
        out, info = build(json.load(open(argv[1], encoding="utf-8")), json.load(open(argv[2], encoding="utf-8")))
    except (ValueError, OSError, json.JSONDecodeError) as e:
        print("REFUSED:", e, file=sys.stderr); return 2
    json.dump(out, open(argv[4], "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
    print("add_depth:", ", ".join(f"{k} {v}" for k, v in info.items())); return 0

if __name__ == "__main__": sys.exit(main(sys.argv))
