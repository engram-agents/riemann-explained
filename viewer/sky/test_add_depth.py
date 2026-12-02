"""Cells for add_depth.py (no browser). Run: python3 -I -B tools/galaxy/sky/test_add_depth.py"""
import copy, json, os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True; import add_depth
fails = []
def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail and not ok else "")); (None if ok else fails.append(name))
def raw():
    return {"parts": [{"name": "Part 1"}, {"name": "Not used by the final theorem"}], "names": ["A", "B", "C", "D", "E"],
            "stars": {"x": [0] * 5, "kind": [2, 0, 0, 0, 0], "part": [0, 0, 0, 1, 1], "read": [1, 0, 0, 0, 0]}}
META = {"depth": [0, 1, 2, -1, -1], "chunk": 1}
def refuses(r, m, word):
    try: add_depth.build(r, m); return False
    except ValueError as e: return word in str(e)
out, info = add_depth.build(raw(), META)
check("stars.depth is the meta depth, entry for entry, and the rest of the file is unchanged", out["stars"]["depth"] == [0, 1, 2, -1, -1] and {k: v for k, v in out["stars"].items() if k != "depth"} == raw()["stars"] and out["names"] == raw()["names"], str(out["stars"]))
check("the summary counts the stars, those with no route and the deepest", info == {"stars": 5, "no route": 2, "deepest": 2}, str(info))
def m(d): return {"depth": d}
check("refuses a depth list of the wrong length", refuses(raw(), m([0, 1, 2, -1]), "entries"))
check("refuses a depth that is not an integer of at least -1 (float, bool, -2, string)", all(refuses(raw(), m([0, 1, v, -1, -1]), "integer") for v in (1.5, True, -2, "2")))
check("refuses two zeros and a zero not at star 0", refuses(raw(), m([0, 0, 2, -1, -1]), "zeros") and refuses(raw(), m([1, 0, 2, -1, -1]), "zeros"))
r = raw(); r["stars"]["kind"][0] = 0
check("refuses when star 0 is not the final theorem", refuses(r, META, "final theorem"))
check("refuses when the no-route stars are not the 'not used' part (one too many, one too few)", refuses(raw(), m([0, 1, -1, -1, -1]), "differ") and refuses(raw(), m([0, 1, 2, 3, -1]), "differ"))
r = raw(); r["parts"][1]["name"] = "Library"
check("refuses when no part is named 'Not used by the final theorem'", refuses(r, META, "0 parts"))
r = raw(); r["parts"].append({"name": "not used by the final theorem "})
check("refuses when two parts carry that name", refuses(r, META, "2 parts"))
r = raw(); r["stars"]["depth"] = [0, 1, 2, -1, -1]; ok1 = add_depth.build(r, META)[0]["stars"]["depth"] == META["depth"]; r["stars"]["depth"] = [0, 1, 3, -1, -1]
check("an existing stars.depth is accepted when equal and refused when it differs (two builds)", ok1 and refuses(r, META, "differs"))
r = raw(); r["stars"]["x"] = [0] * 4
check("refuses a star column of the wrong length", refuses(r, META, "stars.x"))
check("refuses a meta without depth and a star file without names", refuses(raw(), {}, "no depth") and refuses({"stars": {}}, META, "no stars or names"))
r0 = raw(); c0 = copy.deepcopy(r0); add_depth.build(r0, META); check("the input is not changed", r0 == c0)
_td = tempfile.TemporaryDirectory(); d = _td.name; sp, mp, op = (os.path.join(d, f) for f in ("s.json", "m.json", "o.json")); json.dump(raw(), open(sp, "w")); json.dump(META, open(mp, "w"))
cp = subprocess.run([sys.executable, "-I", "-B", os.path.join(HERE, "add_depth.py"), sp, mp, "-o", op], capture_output=True, text=True)
check("the command writes the file and prints the summary", cp.returncode == 0 and json.load(open(op))["stars"]["depth"] == META["depth"] and "no route 2" in cp.stdout, cp.stdout + cp.stderr)
json.dump({"depth": [0, 1, 2, -1]}, open(mp, "w")); os.remove(op)
cp = subprocess.run([sys.executable, "-I", "-B", os.path.join(HERE, "add_depth.py"), sp, mp, "-o", op], capture_output=True, text=True)
check("on a refusal the command exits 2 and writes nothing", cp.returncode == 2 and not os.path.exists(op) and "REFUSED" in cp.stderr, cp.stdout + cp.stderr)
_td.cleanup(); print(f"\n{len(fails)} failed" if fails else "\nall passed"); sys.exit(1 if fails else 0)
