#!/usr/bin/env python3
"""Contract tests for tools/reserved_scan.py, using synthetic Lean trees only."""
import sys
if sys.version_info[:2] < (3, 12):
    raise SystemExit("test_reserved_scan.py: needs Python 3.12 or newer")
import argparse
import json, os, shutil, subprocess, tempfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from lean_decls import parse_decls
from scan_graph import mask_comments
TOOL = ROOT / "tools" / "reserved_scan.py"
PY = shutil.which("python3.12") or sys.executable
ROOT_CLASS_SOURCE = """namespace New.Variety
class P where
  plain : Nat
class inductive _root_.New.Variety.HasProjEmbedding (s : X) : Prop
  | mk
end New.Variety
"""
BARE_CLASS_INDUCTIVE_SOURCE = """namespace New.Variety
class inductive
class Q where
  q : Nat
end New.Variety
"""

def run(*args): return subprocess.run([PY, str(TOOL), *map(str,args)], text=True, capture_output=True)
def run_combined(*args): return subprocess.run([PY, str(TOOL), *map(str,args)], text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
def help_text():
    r=subprocess.run([PY,str(TOOL),"--help"],text=True,capture_output=True)
    ok(r.returncode==0,(r.returncode,r.stdout,r.stderr))
    return " ".join(r.stdout.split())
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
  weight_pos (v : Nat) : Nat
  /-
  phantom : Nat
  -/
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
    write(src/"New/Ωmega.lean", """namespace New.Ωmega
/-- Greek declaration. -/
def σ : Nat := 0
end New.Ωmega
""")
    write(src/"New/Forms.lean", """namespace New.Forms
def existsCase : Prop := ∃ α, True
def uniqueCase : Prop := ∃! β, True
def sumCase := ∑ γ ∈ s, γ
def prodCase := ∏ δ ∈ s, δ
def multiCase : Prop := ∃ χ ψ, True
def typedCase : Prop := ∃ ω : Nat, True
end New.Forms
""")
    write(src/"New/Strings.lean", '''namespace New.T
structure C where
  message : String := "
  phantom : Nat
  /- ordinary-string comment marker -/
  "
  rawMessage : String := r#"
  rawPhantom : Nat
  -- raw-string comment marker
  "#
  quote : Char := '"'
  apostrophe : Char := '\\''
  sibling' : Nat
  μ : Nat
end New.T
''')
    write(src/"New/Root.lean", ROOT_CLASS_SOURCE)
    for a in (["git","init","-q"],["git","config","user.email","test@example.invalid"],["git","config","user.name","test"],["git","add","."],["git","commit","-qm","fixture"]): subprocess.run(a,cwd=lean,check=True)
    pin=subprocess.check_output(["git","rev-parse","HEAD"],cwd=lean,text=True).strip()
    note=td/"notation.json"; note.write_text(json.dumps({"rows":[{"id":"row-z","symbol":"z","synonyms":[["zed"]]},{"id":"row-e","symbol":"e","synonyms":[]}]}),encoding="utf-8")
    def reading(n,c,b):
        p=td/n; p.write_text("## What this proof uses\n- {lean "+c+"}\n\n## Proof\n"+b+"\n",encoding="utf-8"); return p
    return lean,pin,note,reading
def public_history_checks(repo, lean):
    repo, lean = Path(repo), Path(lean)
    path542 = "readings/en/layered/New.Exchange.eq_zero_of_petersson_translate_eq_zero.md"
    path544 = "readings/en/layered/New.Lift.KummerChart.PairingSide.SidePairing.isScaledCupCoboundary_of_cut_windows.md"
    cases = (("9baa4ef5ab1e9a0725550c5127b9314ca49e9435", path542, "k", "AdmissibleData.lean:200", True),
             ("dca875efd9eef3bbc04e83eade6e0e6992a319af", path542, "k", "", False),
             ("152f1c99b791603f23b4887c252d1fcefdc8ad59", path544, "μ", "SidePoints.lean:253", True),
             ("ab79b07fedf128ea89aec13503a460575e875d20", path544, "μ", "", False))
    with tempfile.TemporaryDirectory() as td:
        for number, (rev, path, token, origin, want) in enumerate(cases):
            shown = subprocess.run(["git", "-C", str(repo), "show", rev + ":" + path], text=True, capture_output=True)
            ok(shown.returncode == 0, (rev, shown.stderr))
            reading = Path(td) / ("reading-%d.md" % number)
            reading.write_text(shown.stdout, encoding="utf-8")
            r = run(reading, "--lean-repo", lean)
            found = [line for line in r.stdout.splitlines() if repr(token) in line]
            ok(r.returncode == 1 if want else r.returncode in (0, 1), (rev, r.returncode, r.stdout, r.stderr))
            ok(bool(found) == want and (not origin or origin in "\n".join(found)), (rev, r.stdout, r.stderr))
            limited = run(reading, "--notation-only")
            ok(limited.returncode in (0, 1) and not [line for line in limited.stdout.splitlines() if repr(token) in line], (rev, limited.returncode, limited.stdout, limited.stderr))
    print("reserved_scan public-history target checks: PASS")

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

def main(real_root=None, public_repo=None, lean_repo=None):
  help=help_text()
  for term in ("`obtain`", "`rcases`", "`rintro` angle-bracket patterns", "`set`", "`let`", "`have`", "big ∑/∏ binders without `∈`", "`∏ τ,`", "relation existentials other than `∈`", "`∃ C₀ ≠ …`", "Generated anonymous instance names are not resolved by the text index"):
    ok(term in help,(term,help))
  root_rows=parse_decls(ROOT_CLASS_SOURCE,mask_comments(ROOT_CLASS_SOURCE))
  ok(root_rows == [(2,"class","New.Variety.P",3,("New","Variety")),(4,"inductive","New.Variety.HasProjEmbedding",5,("New","Variety"))],root_rows)
  bare_rows=parse_decls(BARE_CLASS_INDUCTIVE_SOURCE,mask_comments(BARE_CLASS_INDUCTIVE_SOURCE))
  ok(bare_rows == [(3,"class","New.Variety.Q",4,("New","Variety"))],bare_rows)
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
    r=run(mu,"--notation",note,"--notation-only"); ok(r.returncode==0 and "'μ'" not in r.stdout,(r.returncode,r.stdout,r.stderr))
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
    greek=reading("greek.md","New.Ωmega.σ in New/Ωmega.lean","`σ`"); r=run(greek,*args); ok(r.returncode==1 and "New/Ωmega.lean" in r.stdout,(r.returncode,r.stdout,r.stderr))
    binders=reading("binders.md","New.Forms.existsCase","`α` `β` `γ` `δ`"); r=run(binders,*args); ok(r.returncode==1 and all("Forms.lean:%d" % n in r.stdout for n in (2,3,4,5)),(r.returncode,r.stdout,r.stderr))
    exists_more=reading("exists-more.md","New.Forms.existsCase","`χ` `ψ` `ω`"); r=run(exists_more,*args); ok(r.returncode==1 and all(("'%s'" % token) in r.stdout and ("Forms.lean:%d" % line) in r.stdout for token,line in (("χ",6),("ψ",6),("ω",7))),(r.returncode,r.stdout,r.stderr))
    fake_binders=reading("fake-binders.md","New.Forms.existsCase","`αβ` `ε`"); r=run(fake_binders,*args); ok(r.returncode==0,(r.returncode,r.stdout,r.stderr))
    projection=reading("projection.md","New.Target.foo","`Cited.q` `Cited.weight_pos`"); r=run(projection,*args); ok(r.returncode==1 and "New/Target.lean:5" in r.stdout and "New/Target.lean:7" in r.stdout,(r.returncode,r.stdout,r.stderr))
    field_citation=reading("field-citation.md","New.Target.Cited.weight_pos","`q`"); r=run(field_citation,*args); ok(r.returncode==1 and "New/Target.lean:5" in r.stdout,(r.returncode,r.stdout,r.stderr))
    data_field_citation=reading("data-field-citation.md","New.Data.dataLong","`k`"); r=run(data_field_citation,*args); ok(r.returncode==1 and "AdmissibleData.lean" in r.stdout,(r.returncode,r.stdout,r.stderr))
    phantom=reading("phantom.md","New.Target.foo","`phantom`"); r=run(phantom,*args); ok(r.returncode==0,(r.returncode,r.stdout,r.stderr))
    string_fields=reading("string-fields.md","New.T.C.message","`C.message` `C.rawMessage` `C.quote` `C.apostrophe` `C.sibling'` `C.μ`"); r=run(string_fields,*args); ok(r.returncode==1 and all(repr(token) in r.stdout and ("Strings.lean:%d" % line) in r.stdout for token,line in (("C.message",3),("C.rawMessage",7),("C.quote",11),("C.apostrophe",12),("C.sibling'",13),("C.μ",14))),(r.returncode,r.stdout,r.stderr))
    string_phantom=reading("string-phantom.md","New.T.C.phantom","`q`"); r=run(string_phantom,*args); ok(r.returncode==2 and "missing declaration New.T.C.phantom" in r.stderr,(r.returncode,r.stdout,r.stderr))
    raw_string_phantom=reading("raw-string-phantom.md","New.T.C.rawPhantom","`q`"); r=run(raw_string_phantom,*args); ok(r.returncode==2 and "missing declaration New.T.C.rawPhantom" in r.stderr,(r.returncode,r.stdout,r.stderr))
    plain_class=reading("plain-class.md","New.Variety.P","`P`"); r=run(plain_class,*args); ok(r.returncode==1 and "New/Root.lean:2" in r.stdout and "cited-file class" in r.stdout,(r.returncode,r.stdout,r.stderr))
    class_inductive=reading("class-inductive.md","New.Variety.HasProjEmbedding","`q`"); r=run(class_inductive,*args); ok(r.returncode==0,(r.returncode,r.stdout,r.stderr))
    phantom_inductive=reading("phantom-inductive.md","New.Variety.inductive","`q`"); r=run(phantom_inductive,*args); ok(r.returncode==2 and "missing declaration New.Variety.inductive" in r.stderr,(r.returncode,r.stdout,r.stderr))
    partial_only=reading("partial-only.md","Mathlib.Foo.bar","`w`"); r=run_combined(partial_only,*args); ok(r.returncode==0 and r.stdout.splitlines()[-1].startswith("PARTIAL"),(r.returncode,r.stdout))
    partial_hit=Path(td)/"partial-hit.md"; partial_hit.write_text("## What this proof uses\n- {lean Mathlib.Foo.bar} {lean New.Target.foo}\n\n## Proof\n`q`\n",encoding="utf-8"); r=run_combined(partial_hit,*args); ok(r.returncode==1 and r.stdout.splitlines()[-1].startswith("PARTIAL") and "New/Target.lean" in r.stdout,(r.returncode,r.stdout))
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
  if public_repo is not None: public_history_checks(public_repo, lean_repo)
if __name__=="__main__":
  parser=argparse.ArgumentParser()
  parser.add_argument("--real-drafts-root", type=Path)
  parser.add_argument("--lean-repo", type=Path)
  parser.add_argument("--public-history-repo", type=Path)
  args=parser.parse_args()
  if args.lean_repo is None and (args.real_drafts_root is not None or args.public_history_repo is not None): parser.error("history checks require --lean-repo")
  main(args.real_drafts_root,args.public_history_repo,args.lean_repo)
