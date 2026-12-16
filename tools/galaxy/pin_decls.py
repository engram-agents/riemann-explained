#!/usr/bin/env python3
"""Re-pin the declarations input: write decls.pin.json from a clean checkout of riemann-explained at ONE commit.

    git -C <riemann-explained clone> worktree add --detach <clean dir> <commit>
    python3 -I -B tools/galaxy/pin_decls.py <clean dir>

The pin names the repository, the commit (the checkout's HEAD, read here, never typed), the sha256 of
data/galaxy/decls.json, and the proof commit the declarations come from. decls.json is in this same repository
(data/galaxy/); the build reads it from a checkout named by RIEMANN_EXPLAINED_DIR, at the pinned sha256, as it reads
every other build input from a folder named in the environment. No second copy is kept beside the pin.

Both files are read from the HEAD commit. The proof commit comes from data/galaxy/PROVENANCE.md: the one table row
whose first cell is `decls.json`. That row also names other 40-hex values (the Mathlib commit), so the proof commit is
the one written after the words "the source at commit", and those words must occur exactly once in the row. The row's
last cell must be the sha256 of the file. Anything else is refused and nothing is written. (A machine-readable record
of the proof commit is asked for in riemann-explained issue 626.)
"""
import hashlib, json, os, re, sys

HERE = os.path.dirname(os.path.realpath(__file__))
sys.path.insert(0, HERE)      # -I leaves the script's folder off the path
sys.dont_write_bytecode = True

import build_lean
import refresh

PROVENANCE_PATH = "data/galaxy/PROVENANCE.md"
ANCHOR = "the source at commit "
ANCHORED = re.compile(ANCHOR + r"`([0-9a-f]{40})`")


def refuse(why):
    sys.exit("pin_decls: refused: " + why)


def held(tree, head, path):
    """The bytes of `path` in commit `head`: the commit's, whatever the work tree holds."""
    got = refresh.git(tree, "show", head + ":" + path, raw=True)
    if got.returncode != 0:
        refuse("commit %s holds no file %s" % (head, path))
    return got.stdout


def proof_of(provenance, sha):
    """The proof commit of the `decls.json` row of PROVENANCE.md (its text), whose sha256 cell must be `sha`."""
    rows = [[c.strip() for c in line.strip().strip("|").split("|")] for line in provenance.split("\n") if line.startswith("|")]
    rows = [cells for cells in rows if cells[0] == "`decls.json`"]
    if len(rows) != 1:
        refuse("%s has %d table rows whose first cell is `decls.json`, not one" % (PROVENANCE_PATH, len(rows)))
    row = " | ".join(rows[0])
    found = ANCHORED.findall(row)
    if row.count(ANCHOR) != 1 or len(found) != 1:
        refuse("the `decls.json` row of %s does not hold the words \"the source at commit `<40 hex>`\" exactly once" % PROVENANCE_PATH)
    if rows[0][-1] != "`%s`" % sha:
        refuse("the sha256 of %s is %s; the last cell of its row in %s says %.100s" % (build_lean.DECLS_PATH, sha, PROVENANCE_PATH, rows[0][-1]))
    return found[0]


def main(argv):
    if len(argv) != 2:
        sys.exit("usage: pin_decls.py <clean riemann-explained checkout>")
    tree = os.path.abspath(argv[1])
    head = refresh.git(tree, "rev-parse", "--verify", "HEAD^{commit}")
    commit = head.stdout.strip()
    if head.returncode != 0 or not build_lean.SHA40.fullmatch(commit):
        refuse("%s has no commit of 40 hex characters at HEAD" % tree)
    status = refresh.git(tree, "status", "--porcelain", "--untracked-files=all")
    if status.returncode != 0 or status.stdout.strip():
        refuse("%s is not a clean checkout" % tree)
    sha = hashlib.sha256(held(tree, commit, build_lean.DECLS_PATH)).hexdigest()
    proof = proof_of(held(tree, commit, PROVENANCE_PATH).decode("utf-8"), sha)
    pin = {"repo": build_lean.REPO, "commit": commit, "sha256": sha, "proof": proof}
    with open(build_lean.PIN_FILE, "w", encoding="utf-8") as f:
        json.dump(pin, f, indent=2)
        f.write("\n")
    print("pinned %s at %s, proof %s, sha256 %s" % (build_lean.REPO, commit, proof, sha))


if __name__ == "__main__":
    main(sys.argv)
