#!/usr/bin/env python3
"""Re-pin viewer/shared/modules.js: bundle riemann-explained's page modules at ONE commit, and write the pin file beside it.

    git -C <riemann-explained clone> worktree add --detach <clean dir> <commit>
    python3 -I -B tools/galaxy/pin_modules.py <clean dir>

<clean dir> must be a clean checkout (no change, no untracked file under viewer/graph/page and tools). The commit
written to the pin is that checkout's HEAD, read here, never typed. The bundle is made by the tree's own
tools/bundle_modules.py (python3 -I -B), with the module list below. modules.js is never edited by hand.
"""
import hashlib, json, os, subprocess, sys

MODULES = "privatenotes,dom,marks,savefile,notesio,noteeditor,noteshome,profilescan,profile,profilemerge,profilestore,pagemigrate,skymigrate,maps"
REPO = "engram-agents/riemann-explained"
DESK = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "viewer", "shared")      # viewer/shared/ of this repository


def git(tree, *args):
    return subprocess.run(["git", "-C", tree, *args], check=True, capture_output=True, text=True).stdout


def main(argv):
    if len(argv) != 2:
        sys.exit("usage: pin_modules.py <clean riemann-explained checkout>")
    tree = os.path.abspath(argv[1])
    commit = git(tree, "rev-parse", "HEAD").strip()
    if len(commit) != 40 or git(tree, "status", "--porcelain", "--untracked-files=all").strip():
        sys.exit("pin_modules: %s is not a clean checkout" % tree)
    out = os.path.join(DESK, "modules.js")
    r = subprocess.run([sys.executable, "-I", "-B", os.path.join(tree, "tools", "bundle_modules.py"), "viewer/graph/page", out, "--modules", MODULES], cwd=tree, capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit("pin_modules: the bundler refused:\n" + r.stdout + r.stderr)
    # The bundler's first line cannot say which commit this is. ONE deterministic line goes in as line 2 (never by hand);
    # the pin's sha256 covers the file as written here. A bundler older than riemann-explained PR 476 names, in its first
    # line, a script that exists in no commit; the line says so then (and only then).
    with open(out, "rb") as f:
        first, nl, rest = f.read().partition(b"\n")
    if not nl or first.startswith(b"/* provenance:") or rest.startswith(b"/* provenance:"):
        sys.exit("pin_modules: the bundler's output is not the expected shape (a first line, then the sections)")
    historic = "; the script name in the first line is historic" if b"by build_bundle.py;" in first else ""
    line = "/* provenance: bundled by tools/bundle_modules.py of %s at commit %s%s. */" % (REPO, commit, historic)
    with open(out, "wb") as f:
        f.write(first + b"\n" + line.encode("ascii") + b"\n" + rest)
    with open(out, "rb") as f:
        sha = hashlib.sha256(f.read()).hexdigest()
    pin = {"repo": REPO, "commit": commit, "modules": MODULES.split(","), "sha256": sha}
    with open(os.path.join(DESK, "modules.pin.json"), "w") as f:
        json.dump(pin, f, indent=2)
        f.write("\n")
    print("pinned %s at %s, sha256 %s" % (REPO, commit, sha))


main(sys.argv)
