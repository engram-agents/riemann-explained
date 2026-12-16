"""Cells for add_read.py (no browser). Run: python3 test_add_read.py"""
import json, os, subprocess, sys, tempfile, copy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import add_read
fails = []
def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail and not ok else "")); (None if ok else fails.append(name))
def raw(names): return {"parts": [], "stars": {"x": [0] * len(names), "y": [0] * len(names), "read": [1] + [0] * (len(names) - 1)}, "names": names, "keys": []}
def refuses(r, rd, word):
    try: add_read.build(r, rd); return False
    except ValueError as e: return word in str(e)
N = ["A.final", "B.one", "B.two", "C.three", "C.four", "D.five"]
rd = [{"s": "B.two", "cid": "c2", "i": 2}, {"s": "B.one", "cid": "c1", "i": 1}, {"s": "D.five", "cid": "c3", "i": 5}]
out, info = add_read.build(raw(N), rd)
check("the flag is set by name: the three named stars are 1, every other 0 (the old flag is replaced)", out["stars"]["read"] == [0, 1, 1, 0, 0, 1], str(out["stars"]["read"]))
check("start is the star of the first reading in page order, not of the smallest cid number nor the smallest star index", out["start"] == 2 and info["start"] == 2, str(out["start"]))
starts = [add_read.build(raw(N), list(o))[0]["start"] for o in (rd, rd[::-1], rd[1:] + rd[:1])]
check("start follows the list's order, whatever the cid numbers say", starts == [2, 5, 1], str(starts))
out2, _ = add_read.build(raw(N), [{"s": "C.four"}, {"s": "B.one"}]); check("without cids, start is the first reading in the list", out2["start"] == 4, str(out2["start"]))
check("a rebuilt star file with the same names in another order: the flag follows the names (an index would not)", add_read.build(raw(list(reversed(N))), rd)[0]["stars"]["read"] == [1, 0, 0, 1, 1, 0] and add_read.build(raw(list(reversed(N))), rd)[1]["index-drift"] == 3, str(add_read.build(raw(list(reversed(N))), rd)[1]))
check("index-drift is 0 when every reading's own i is right", info["index-drift"] == 0, str(info))
check("refuses a reading that names no star", refuses(raw(N), [{"s": "Nope.x"}], "names no star"))
check("refuses two readings with the same name", refuses(raw(N), [{"s": "B.one"}, {"s": "B.one"}], "share the name"))
check("refuses a name carried by two stars", refuses(raw(["a", "x", "x"]), [{"s": "x"}], "belongs to 2 stars"))
check("refuses a reading without s", refuses(raw(N), [{"cid": "c1"}], "has no s"))
check("refuses cids on some readings only", refuses(raw(N), [{"s": "B.one", "cid": "c1"}, {"s": "B.two"}], "some readings only"))
check("refuses two readings with one cid number", refuses(raw(N), [{"s": "B.one", "cid": "c1"}, {"s": "B.two", "cid": "c1"}], "share a cid"))
check("refuses an empty readings list and a star file without names", refuses(raw(N), [], "empty") and refuses({"stars": {"x": [0]}}, [{"s": "a"}], "no list of names"))
check("refuses names of the wrong length", refuses({"stars": {"x": [0, 0]}, "names": ["a"]}, [{"s": "a"}], "entries"))
PN = ["A.final", "_private.New.Mod.0.hidden", "B.two", "_private.Other.0.helper", "C.three"]
po, pinfo = add_read.build(raw(PN), [{"s": "hidden", "cid": "c1"}, {"s": "B.two", "cid": "c2"}])
check("a reading's name matches a star listed as _private.<module>.0.<name> (the real file's form)", po["stars"]["read"] == [0, 1, 1, 0, 0] and po["start"] == 1, str(po["stars"]["read"]))
check("a reading that already carries the private prefix matches the same star", add_read.build(raw(PN), [{"s": "_private.New.Mod.0.hidden"}])[0]["stars"]["read"] == [0, 1, 0, 0, 0])
check("two stars that become one name once the prefix is removed are refused", refuses(raw(["x", "_private.M.0.x"]), [{"s": "x"}], "belongs to 2 stars"))
check("two stars that strip to one name are refused even when NO reading names either of them, and the message names both", refuses(raw(["x", "_private.M.0.x", "y"]), [{"s": "y"}], "x and _private.M.0.x"))
check("a doubled plain name is refused the same way", refuses(raw(["a", "a", "b"]), [{"s": "b"}], "belongs to 2 stars"))
check("only the first private prefix goes: a name with a later '.0.' is not cut further", add_read.build(raw(["_private.M.0.a.0.b"]), [{"s": "a.0.b"}])[0]["stars"]["read"] == [1])
check("a private-looking name without the '.0.' part is left alone and does not match", refuses(raw(["_private.M.x"]), [{"s": "x"}], "names no star"))
r0 = raw(N); r0c = copy.deepcopy(r0); add_read.build(r0, rd); check("the input is not changed", r0 == r0c)
_td = tempfile.TemporaryDirectory(); d = _td.name; sp, rp, op = (os.path.join(d, f) for f in ("s.json", "r.json", "o.json")); json.dump(raw(N), open(sp, "w")); json.dump(rd, open(rp, "w"))
cp = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "add_read.py"), sp, rp, "-o", op], capture_output=True, text=True)
check("the command writes the file and prints the summary line", cp.returncode == 0 and json.load(open(op))["stars"]["read"] == [0, 1, 1, 0, 0, 1] and "readings 3" in cp.stdout and "start 2" in cp.stdout, cp.stdout + cp.stderr)
json.dump([{"s": "Nope"}], open(rp, "w")); os.remove(op)
cp = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "add_read.py"), sp, rp, "-o", op], capture_output=True, text=True)
check("on a refusal the command exits 2 and writes nothing", cp.returncode == 2 and not os.path.exists(op) and "REFUSED" in cp.stderr, cp.stdout + cp.stderr)
_td.cleanup(); print(f"\n{len(fails)} failed" if fails else "\nall passed"); sys.exit(1 if fails else 0)
