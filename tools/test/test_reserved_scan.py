#!/usr/bin/env python3
"""Contract tests for tools/reserved_scan.py, using synthetic Lean trees only."""
import sys
if sys.version_info[:2] < (3, 12):
    raise SystemExit("test_reserved_scan.py: needs Python 3.12 or newer")
import argparse
import json, os, shutil, subprocess, tempfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
TOOL = ROOT / "tools" / "reserved_scan.py"
PY = shutil.which("python3.12") or sys.executable

def run(*args): return subprocess.run([PY, str(TOOL), *map(str,args)], text=True, capture_output=True)
def write(p,s): p.parent.mkdir(parents=True,exist_ok=True); p.write_text(s,encoding="utf-8")
def ok(v,m):
    if not v: raise AssertionError(m)
def fixture(td):
    td=Path(td); lean=td/"lean"; src=lean/"grh/src"
    write(lean / ".gitignore", "ignored/\n")
    write(src/"New/Reduction/Data/AdmissibleData.lean", """namespace New
structure Data where
  m : Nat
  r : Nat
  dataLong : Nat
namespace Data
def k : Nat := 0
def longName : Nat := 0
end Data
end New
""")
    write(src/"New/Target.lean", """namespace New.Target
/-- ordinary prose only. -/
def foo (longBinder : Nat) : Nat := longBinder
structure Cited where
  q : Nat
  longField : Nat
/-- uncited doc has `valueAt a μ x`. -/
def uncited : Nat := 0
end New.Target
""")
    write(src/"New/Side.lean", """namespace New.Side
/-- The value uses `valueAt a μ x`. -/
@[inline]
def pointsOver (x : Nat) : Nat := x
end New.Side
""")
    for a in (["git","init","-q"],["git","config","user.email","test@example.invalid"],["git","config","user.name","test"],["git","add","."],["git","commit","-qm","fixture"]): subprocess.run(a,cwd=lean,check=True)
    pin=subprocess.check_output(["git","rev-parse","HEAD"],cwd=lean,text=True).strip()
    note=td/"notation.json"; note.write_text(json.dumps({"rows":[{"id":"row-z","symbol":"z","synonyms":[["zed"]]},{"id":"row-e","symbol":"e","synonyms":[]}]}),encoding="utf-8")
    def reading(n,c,b):
        p=td/n; p.write_text("## What this proof uses\n- {lean "+c+"}\n\n## Proof\n"+b+"\n",encoding="utf-8"); return p
    return lean,pin,note,reading
def real_draft_checks(root, lean):
    root, lean = Path(root), Path(lean)
    cases = (("pettranslate/reading-d3.md", "k", "AdmissibleData.lean", True),
             ("pettranslate/reading-d4.md", "k", "", False),
             ("cupwindows/reading-d2.md", "μ", "SidePoints.lean", True),
             ("cupwindows/reading-d3.md", "μ", "", False))
    for rel, token, origin, want in cases:
        r = run(root / rel, "--lean-repo", lean)
        found = [line for line in r.stdout.splitlines() if repr(token) in line]
        ok(r.returncode == 1 if want else r.returncode in (0, 1), (rel, r.returncode, r.stdout, r.stderr))
        ok(bool(found) == want and (not origin or origin in "\n".join(found)), (rel, r.returncode, r.stdout, r.stderr))
        limited = run(root / rel, "--notation-only")
        limited_found = [line for line in limited.stdout.splitlines() if repr(token) in line]
        ok(not limited_found, (rel, limited.returncode, limited.stdout, limited.stderr))
    print("reserved_scan real-draft target checks: PASS")

def main(real_root=None, lean_repo=None):
  with tempfile.TemporaryDirectory() as td:
    lean,pin,note,reading=fixture(td)
    args=("--notation",note,"--lean-repo",lean,"--pin",pin)
    k=reading("k.md","New.Target.foo","free `2^(−k)`")
    r=run(k,*args); ok(r.returncode==1 and "'k'" in r.stdout and "AdmissibleData.lean" in r.stdout,(r.returncode,r.stdout,r.stderr))
    r=run(k,*args,"--allow","k", "μ"); ok(r.returncode==0,(r.returncode,r.stdout,r.stderr))
    r=run(k,"--notation",note,"--notation-only"); ok(r.returncode==0 and "limited" in r.stderr and "\'k\'" not in r.stdout,(r.returncode,r.stdout,r.stderr))
    legacy=reading("legacy.md","New.Target.foo","notation `zed`"); r=run(legacy,"--notation",note,"--notation-only"); ok(r.returncode==1 and "notation row row-z" in r.stdout,(r.returncode,r.stdout,r.stderr))
    mu=reading("mu.md","New.Side.pointsOver","free `μ`")
    r=run(mu,*args); ok(r.returncode==1 and "'μ'" in r.stdout and "Side.lean" in r.stdout,(r.returncode,r.stdout,r.stderr))
    fixed=reading("fixed.md","New.Side.pointsOver","replacement `q`")
    r=run(fixed,*args); ok(r.returncode==0 and "'k'" not in r.stdout and "'μ'" not in r.stdout,(r.returncode,r.stdout,r.stderr))
    boundary=reading("boundary.md","New.Target.foo","not free `sk` or `value`")
    r=run(boundary,*args); ok(r.returncode==0 and "'k'" not in r.stdout,(r.returncode,r.stdout,r.stderr))
    euler=reading("euler.md","New.Target.foo","Euler `e^x`"); r=run(euler,*args); ok(r.returncode==0 and "'e'" not in r.stdout,(r.returncode,r.stdout,r.stderr))
    fake_doc=reading("fake-doc.md","New.Side.pointsOver","not a free `v`"); r=run(fake_doc,*args); ok(r.returncode==0,(r.returncode,r.stdout,r.stderr))
    data_field=reading("data-field.md","New.Target.foo","field `dataLong`"); r=run(data_field,*args); ok(r.returncode==1 and "dataLong" in r.stdout and "New.Data field" in r.stdout,(r.returncode,r.stdout,r.stderr))
    fields=reading("fields.md","New.Target.foo","fields `longField` and `q`"); r=run(fields,*args); ok(r.returncode==1 and "'q'" in r.stdout and "structure field" in r.stdout and "'longField'" not in r.stdout,(r.returncode,r.stdout,r.stderr))
    fake=reading("fake.md","New.Target.foo","literal ``{lean New.Nope.missing}`` and `q`"); r=run(fake,*args); ok(r.returncode==1 and "missing declaration" not in r.stderr,(r.returncode,r.stdout,r.stderr))
    hinted_ok=reading("hinted-ok.md","New.Target.foo in New/Target.lean","`q`"); r=run(hinted_ok,*args); ok(r.returncode==1 and "New/Target.lean" in r.stdout,(r.returncode,r.stdout,r.stderr))
    no=reading("no.md","New.Target.foo","no span")
    r=run(no,*args); ok(r.returncode==2 and "code spans" in r.stderr,(r.returncode,r.stdout,r.stderr))
    absent=Path(td)/"absent.md"; absent.write_text("## What this proof uses\nnone\n\n`k`\n",encoding="utf-8")
    r=run(absent,*args); ok(r.returncode==2 and "rests-on" in r.stderr,(r.returncode,r.stdout,r.stderr))
    missing=reading("missing.md","New.Nope.missing","`k`"); r=run(missing,*args); ok(r.returncode==2 and "missing declaration" in r.stderr,(r.returncode,r.stdout,r.stderr))
    hinted=reading("hinted.md","New.Target.foo in New/Missing.lean","`k`"); r=run(hinted,*args); ok(r.returncode==2 and "missing cited file" in r.stderr,(r.returncode,r.stdout,r.stderr))
    data_path=lean/"grh/src/New/Reduction/Data/AdmissibleData.lean"
    original=data_path.read_text(encoding="utf-8")
    data_path.write_text(original.replace("def k : Nat := 0", "def changed : Nat := 0"),encoding="utf-8")
    subprocess.run(["git","update-index","--assume-unchanged",str(data_path.relative_to(lean))],cwd=lean,check=True)
    r=run(k,*args); ok(r.returncode==1 and "AdmissibleData.lean" in r.stdout,(r.returncode,r.stdout,r.stderr))
    subprocess.run(["git","update-index","--no-assume-unchanged",str(data_path.relative_to(lean))],cwd=lean,check=True)
    data_path.write_text(original,encoding="utf-8")
    write(lean/"ignored/extra.lean", "namespace New\nend New\n"); r=run(k,*args); ok(r.returncode==1 and "AdmissibleData.lean" in r.stdout,(r.returncode,r.stdout,r.stderr)); shutil.rmtree(lean/"ignored")
    write(lean/"grh/src/New/Another.lean","namespace New.Side\ndef pointsOver : Nat := 0\nend New.Side\n")
    subprocess.run(["git","add","."],cwd=lean,check=True); subprocess.run(["git","commit","-qm","duplicate"],cwd=lean,check=True); pin2=subprocess.check_output(["git","rev-parse","HEAD"],cwd=lean,text=True).strip()
    r=run(mu,"--notation",note,"--lean-repo",lean,"--pin",pin2); ok(r.returncode==2 and "ambiguous" in r.stderr,(r.returncode,r.stdout,r.stderr))
  print("reserved_scan contract tests: PASS")
  if real_root is not None: real_draft_checks(real_root, lean_repo)
if __name__=="__main__":
  parser=argparse.ArgumentParser()
  parser.add_argument("--real-drafts-root", type=Path)
  parser.add_argument("--lean-repo", type=Path)
  args=parser.parse_args()
  if (args.real_drafts_root is None) != (args.lean_repo is None): parser.error("--real-drafts-root and --lean-repo must be given together")
  main(args.real_drafts_root,args.lean_repo)
