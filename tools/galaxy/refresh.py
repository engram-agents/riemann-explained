"""Make a new reader input folder with the readings refreshed from the readings folder.

    python3 -I tools/galaxy/refresh.py <pub in> <pub out> [--cited-log FILE]
    python3 -I tools/galaxy/build_beta.py <pub out> public/riemann-galaxy

Each listed reading needs a card id in cids.json (beside this file); one without is refused with the command that
adds it (cids.py).
<pub out> must not exist yet. It is a copy of <pub in> in which read.html and readings.json are rebuilt from the
readings, lean/ (the Lean text of every star) is written again from the extractor's records, the stars' `read` flags
and `start` are set from the list and their `depth` from meta.json (viewer/sky/add_depth.py), and two pages are made from
this repository: the home page (index.html), with the count of readings (viewer/home/make_home.py), and the sky (sky.html,
viewer/sky/make_sky.py). An index.html or sky.html in <pub in> is neither read nor copied, and none is needed.
The star file must keep the `numbers` contract (make_sky.check_numbers).
Everything else (the other star data, meta.json, edges/) is carried over unchanged.

READINGS_DIR is a folder of a riemann-readings checkout, and the build reads the readings at one edition of it. Beyond
the readings folder itself being exactly what HEAD holds, the build is refused, before the out folder exists, unless:
    PROOF-PIN        the HEAD commit holds this file at its top (read from the commit, never from the work tree), in the
                     grammar that riemann-readings' tools/proof_pin.py enforces: a regular file of at most 4096 bytes of
                     UTF-8, exactly the lines `repo:`, `commit:`, `toolchain:` (parse_pin);
    its repo         is make.PROOF_REPO, the proof repository the pages link to, letter case included;
    its commit       is make.PIN, and is HEAD of the git checkout that holds GRH_DIR;
    its toolchain    is the content of GRH_DIR/lean-toolchain, stripped;
    one edition tag  exactly one tag of the form YYYY.MM.DD or YYYY.MM.DD.N (a real date; N positive, no leading zero),
                     lightweight or annotated, points at HEAD. Other tags are ignored.
Of the proof's work tree these checks read lean-toolchain only; the tags are those of the local checkout.
Local replace refs (refs/replace/) are not honoured: what is read is what the named commit holds.

The folders come from the environment:
    GRH_DIR          the proof's `grh` folder (src/, lake-manifest.json, NOTICE, lean-toolchain), in a git checkout
    RIEMANN_EXPLAINED_DIR  a checkout of riemann-explained; its data/galaxy/decls.json (the proof's declarations) must be
                     the file decls.pin.json names, and the pin's proof the commit of PROOF-PIN (build_lean.load_decls)
    MATHLIB_DIR      the Mathlib checkout the proof builds against
    READINGS_DIR     the folder of <name>.md readings with their .second-read.json files, in a riemann-readings checkout
riemann-source.json, written beside the data, records that checkout's commit, the readings folder in it and the edition tag.
"""
import datetime
import json
import os
import re
import shutil
import stat
import subprocess
import sys

HERE = os.path.dirname(os.path.realpath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))      # this repository's top folder (HERE is tools/galaxy)
DATA = os.path.join(ROOT, "data", "galaxy")
sys.path.insert(0, HERE)      # -I leaves the script's folder off the path
sys.path.insert(0, os.path.join(ROOT, "viewer", "sky"))      # add_depth, add_read, make_sky
sys.path.insert(0, os.path.join(ROOT, "viewer", "home"))      # make_home
sys.path.insert(0, os.path.join(ROOT, "viewer", "read"))      # make, make_list
sys.dont_write_bytecode = True

import add_depth
import add_read
import build_lean
import cids
import make
import make_home
import make_list
import make_sky

INPUTS = {"GRH_DIR": "the proof's grh folder (src/, lake-manifest.json, NOTICE, lean-toolchain), in a git checkout",
          "RIEMANN_EXPLAINED_DIR": "a checkout of riemann-explained holding the pinned data/galaxy/decls.json",
          "MATHLIB_DIR": "the Mathlib checkout the proof builds against",
          "READINGS_DIR": "the folder of readings (<name>.md with <name>.second-read.json) in a riemann-readings checkout"}


def refuse(why):
    sys.exit("refresh: refused: " + why)


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def holds(parent, child):
    return os.path.commonpath([os.path.realpath(parent), os.path.realpath(child)]) == os.path.realpath(parent)


SHA40 = re.compile(r"[0-9a-f]{40}")
FOLDER = re.compile(r"readings/[A-Za-z0-9_-][A-Za-z0-9._-]*(/[A-Za-z0-9_-][A-Za-z0-9._-]*)*")
# PROOF-PIN: the grammar of riemann-readings' tools/proof_pin.py (its cases PP-FILE, PP-FORMAT and PP-VALUE), kept the same by hand
PIN_VALUES = {"repo": re.compile(r"[A-Za-z0-9._-]+/[A-Za-z0-9._-]+"),
              "commit": SHA40,
              "toolchain": re.compile(r"leanprover/lean4:v[0-9]+\.[0-9]+\.[0-9]+(?:-rc[0-9]+)?")}
PIN_KEYS = ("repo", "commit", "toolchain")
SMALL_FILE = 4096      # the most bytes of PROOF-PIN, and of lean-toolchain
EDITION = re.compile(r"([0-9]{4})\.([0-9]{2})\.([0-9]{2})(\.[1-9][0-9]*)?")
GIT_LOCATION = make.GIT_LOCATION      # the variables that make.git_env removes


def git(where, *args, raw=False):
    """git run in `where`; raw=True gives the output as bytes. The input checkouts (the readings', the proof's) are team-shared ones, owned by another account, so git is told it is
    safe in this one process only, for every folder (`*`). They are inputs the team made; a hostile repository owned by someone else would not be a safe input to this build
    whatever this setting says. The variables that would point git at another repository are removed, and replace refs are turned off: a local
    refs/replace/ entry would give another object's content under the name of the commit the build records."""
    return subprocess.run(["git", "-C", where] + list(args), capture_output=True, env=make.git_env("*"), **({} if raw else {"text": True, "errors": "surrogateescape"}))


def read_of(top, command, done):
    """The stdout of `done`, a git read of the readings folder. A git that failed is a refusal: what it printed then says nothing about the folder."""
    if done.returncode != 0:
        refuse("`%s` failed (exit %d) in the readings checkout %s: %s" % (command, done.returncode, top, shown(done.stderr.strip())))
    return done.stdout


def checkout_of(readings_dir):
    """(the checkout's top folder, its HEAD commit, the readings folder's path inside it): read from the checkout itself, never typed.
    Refused unless the folder is in a git checkout, HEAD is 40 hex characters, the folder is under readings/, and the folder is exactly what HEAD holds;
    and refused if one of the two git reads that say so fails."""
    here = os.path.realpath(readings_dir)
    top = git(here, "rev-parse", "--show-toplevel")
    if top.returncode != 0:
        refuse("READINGS_DIR (%s) is not inside a git checkout; the build records the riemann-readings commit it read the readings from" % readings_dir)
    top = os.path.realpath(top.stdout.strip())
    head = git(top, "rev-parse", "HEAD").stdout.strip()
    if not SHA40.fullmatch(head):
        refuse("the checkout of READINGS_DIR has no commit of 40 hex characters at HEAD: %r" % head)
    folder = os.path.relpath(here, top).replace(os.sep, "/")
    if not FOLDER.fullmatch(folder):
        refuse("READINGS_DIR must be a folder under readings/ of its checkout, such as readings/en/layered; it is %r" % folder)
    differs = read_of(top, "git status --porcelain --ignored", git(top, "status", "--porcelain", "--ignored", "--", folder)).strip()
    if differs:
        refuse("the readings folder differs from commit %s (the build reads the files, the address names the commit):\n  %s" % (head, "\n  ".join(differs.split("\n")[:8])))
    listed = read_of(top, "git ls-files -v -z", git(top, "ls-files", "-v", "-z", "--", folder))
    hidden = [e for e in listed.split("\0") if e and e[0] != "H"]
    if hidden:
        refuse("the readings folder holds files marked skip-worktree or assume-unchanged, which hide an edit from the check against commit %s:\n  %s" % (head, "\n  ".join(hidden[:8])))
    return top, head, folder


def readings_source(readings_dir, decls):
    """(commit, folder): where the readings came from, and every reading of `decls` has its <folder>/<name>.md at that commit, or the build is refused by name."""
    top, head, folder = checkout_of(readings_dir)
    held = set(git(top, "ls-tree", "-r", "-z", "--name-only", head, "--", folder).stdout.split("\0"))      # -z: a name with a non-ASCII or quoted character is listed as it is
    missing = [d for d in decls if "/" in d or folder + "/" + d + ".md" not in held]      # a name with a slash would match inside a subfolder
    if missing:
        refuse("%d readings have no file %s/<name>.md at commit %s: %s" % (len(missing), folder, head, ", ".join(missing[:8])))
    return head, folder


def shown(value):
    """The repr of a text taken from a file, cut after 200 characters and marked."""
    text = repr(value)
    return text if len(text) <= 200 else text[:200] + "...(cut)"


def parse_pin(data, where):
    """{repo, commit, toolchain} from the bytes of PROOF-PIN, or the build is refused. `where` names the file in the messages."""
    if len(data) > SMALL_FILE:
        refuse("%s is over %d bytes" % (where, SMALL_FILE))
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError as e:
        refuse("%s is not UTF-8 (byte %d)" % (where, e.start))
    form = "%s is not three lines `key: value` for %s: it " % (where, ", ".join(PIN_KEYS))
    if "\r" in text:
        refuse(form + "holds a CR; lines end with LF only")
    if not text.endswith("\n"):
        refuse(form + "does not end with a newline")
    lines = text[:-1].split("\n")
    if len(lines) != len(PIN_KEYS):
        refuse(form + "has %d lines" % len(lines))
    pin = {}
    for n, (k, line) in enumerate(zip(PIN_KEYS, lines), 1):
        value = line[len(k) + 2:]
        if not line.startswith(k + ": ") or not value or value[0].isspace():
            refuse(form + "line %d is not `%s: value` with one space: %s" % (n, k, shown(line)))
        pin[k] = value
    bad = ["%s: bad value %s" % (k, shown(pin[k])) for k in PIN_KEYS
           if not PIN_VALUES[k].fullmatch(pin[k]) or (k == "repo" and any(part in (".", "..") for part in pin[k].split("/")))]
    if bad:
        refuse("%s %s" % (where, "; ".join(bad)))
    return pin


def pin_of(top, head):
    """PROOF-PIN at the top of commit `head` of the readings checkout: the commit's text, whatever the work tree holds."""
    entry = git(top, "ls-tree", "-z", head, "--", "PROOF-PIN").stdout.split("\0")[0]
    if not entry:
        refuse("the riemann-readings commit %s holds no file PROOF-PIN at its top" % head)
    mode, kind = entry.split()[:2]
    if kind != "blob" or mode not in ("100644", "100755"):      # a link's blob is its target, a folder is a tree
        refuse("PROOF-PIN at commit %s is not a regular file (mode %s)" % (head, mode))
    held = git(top, "show", head + ":PROOF-PIN", raw=True)      # bytes: reading as text would turn CRLF into LF
    if held.returncode != 0:
        refuse("PROOF-PIN at commit %s cannot be read from git" % head)
    return parse_pin(held.stdout, "PROOF-PIN at commit " + head)


def check_proof(pin, grh):
    """The pin is about the proof this build reads: make.PROOF_REPO, make.PIN, HEAD of the checkout that holds GRH_DIR, and GRH_DIR/lean-toolchain."""
    if pin["repo"] != make.PROOF_REPO:
        refuse("the repo of PROOF-PIN, %s, is not the proof repository the page links to, %s (make.PROOF_REPO)" % (shown(pin["repo"]), make.PROOF_REPO))
    if pin["commit"] != make.PIN:
        refuse("the commit of PROOF-PIN, %s, is not the proof commit this build pins (make.PIN), %s" % (pin["commit"], make.PIN))
    if git(grh, "rev-parse", "--show-toplevel").returncode != 0:
        refuse("GRH_DIR (%s) is not inside a git checkout; the commit of PROOF-PIN is checked against that checkout's HEAD" % grh)
    got = git(grh, "rev-parse", "--verify", "HEAD^{commit}")
    if got.returncode != 0:
        refuse("the checkout that holds GRH_DIR has no commit at HEAD")
    if got.stdout.strip() != pin["commit"]:
        refuse("the commit of PROOF-PIN, %s, is not HEAD of the git checkout that holds GRH_DIR, %s" % (pin["commit"], got.stdout.strip()))
    path = os.path.join(grh, "lean-toolchain")
    try:
        if not stat.S_ISREG(os.lstat(path).st_mode):
            refuse("GRH_DIR/lean-toolchain is not a regular file")
        with open(path, "rb") as f:
            data = f.read(SMALL_FILE + 1)
    except OSError as e:
        refuse("GRH_DIR/lean-toolchain cannot be read: %s" % e.strerror)
    if len(data) > SMALL_FILE:
        refuse("GRH_DIR/lean-toolchain is over %d bytes" % SMALL_FILE)
    try:
        text = data.decode("utf-8").strip()
    except UnicodeDecodeError:
        refuse("GRH_DIR/lean-toolchain is not UTF-8")
    if text != pin["toolchain"]:
        refuse("GRH_DIR/lean-toolchain says %s, the pin says %r" % (shown(text), pin["toolchain"]))


def is_edition(name):
    m = EDITION.fullmatch(name)
    if not m:
        return False
    try:
        datetime.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    except ValueError:
        return False
    return True


def edition_tag(top, head):
    """The one edition tag that points at commit `head`, lightweight or annotated; none, or more than one, refuses the build."""
    refs = git(top, "for-each-ref", "--format=%(refname)", "refs/tags")
    if refs.returncode != 0:
        refuse("the tags of the riemann-readings checkout cannot be listed")
    found = []
    for ref in refs.stdout.split("\n"):
        name = ref[len("refs/tags/"):]
        if is_edition(name):
            at = git(top, "rev-parse", "--verify", "--quiet", ref + "^{commit}")      # an annotated tag is followed to its commit
            if at.returncode == 0 and at.stdout.strip() == head:
                found.append(name)
    if not found:
        refuse("no edition tag (YYYY.MM.DD or YYYY.MM.DD.N) points at HEAD %s of the riemann-readings checkout" % head)
    if len(found) > 1:
        refuse("more than one edition tag points at HEAD %s of the riemann-readings checkout: %s" % (head, ", ".join(found)))
    return found[0]


def main(argv):
    log = None
    if len(argv) == 5 and argv[3] == "--cited-log":
        log = argv[4]
    elif len(argv) != 3:
        refuse("usage: refresh.py <pub in> <pub out> [--cited-log FILE]")
    pub_in, pub_out = argv[1].rstrip("/"), argv[2].rstrip("/")
    for var, what in INPUTS.items():
        if not os.path.isdir(os.environ.get(var, "")):
            refuse("set %s to %s; it is unset or not a folder" % (var, what))
    grh, explained, mathlib, readings_dir = (os.environ[v].rstrip("/") for v in INPUTS)
    top, head, _ = checkout_of(readings_dir)      # before anything is built: a folder that no commit names is refused here
    proof_pin = pin_of(top, head)
    check_proof(proof_pin, grh)      # and a commit whose pin is not about this proof
    tag = edition_tag(top, head)      # or that is no edition
    if os.path.exists(pub_out):
        refuse("the out folder already exists: " + pub_out)
    if holds(pub_in, pub_out):
        refuse("the out folder is inside the input folder")

    sky = load(pub_in + "/stars.json")
    meta = load(pub_in + "/meta.json")
    chunk = meta.get("chunk")
    if chunk != build_lean.CH:      # the page finds a star's text by this number
        refuse("meta.json says a lean chunk holds %r records; the extractor writes %d" % (chunk, build_lean.CH))
    try:
        decls = build_lean.load_decls(explained, proof_pin["commit"])
    except build_lean.Refused as e:
        refuse(str(e))
    records, counts = build_lean.records(sky["names"], decls, grh + "/src")
    try:
        readings, report = make_list.build_list(readings_dir, sky["names"], records, load(DATA + "/beta0_titles.json"), sky["display"])
        table = cids.load(cids.TABLE)
        readings = cids.assign(readings, table, readings_dir)      # the build gives no id of its own
    except (make_list.Refused, cids.Refused) as e:
        refuse(str(e))
    source = readings_source(readings_dir, [r["decl"] for r in readings])      # every reading has its file at the commit, or the build stops here
    if source[0] != head:
        refuse("HEAD of the riemann-readings checkout moved while the build ran: the pin and the tag were checked at %s, it is now %s" % (head, source[0]))
    try:      # before the out folder exists: a refusal leaves nothing behind
        home = make_home.page(len(readings))
        if sky.get("numbers") is None:
            refuse("stars.json has no `numbers`; the sky's search by number needs it")
        make_sky.check_numbers(sky)
        sky_page = make_sky.page()
    except (make_home.Refused, make_sky.Refused) as e:
        refuse(str(e))

    # no old chunk can survive; the input's home page and sky page, if it has them, are not this build's sources
    shutil.copytree(pub_in, pub_out, ignore=lambda d, names: ["lean", "index.html", "sky.html"] if d == pub_in else [])
    lean_bytes = build_lean.write_chunks(records, pub_out + "/lean")
    cited = make.build(readings, sky, make_list.by_name(sky["names"], records), load(DATA + "/hand_decls.json")["decls"],
                       grh, mathlib, pub_out + "/read.html", source)
    with open(pub_out + "/riemann-source.json", "w", encoding="utf-8") as f:      # beside the data: what the page's reading addresses were made from
        json.dump({"commit": source[0], "folder": source[1], "tag": tag}, f, separators=(",", ":"))
    try:
        flagged, info = add_read.build(sky, load(pub_out + "/readings.json"))
        flagged, depths = add_depth.build(flagged, meta)
    except ValueError as e:
        refuse(str(e))
    with open(pub_out + "/stars.json", "w", encoding="utf-8") as f:
        json.dump(flagged, f, ensure_ascii=False, separators=(",", ":"))
    with open(pub_out + "/index.html", "w", encoding="utf-8") as f:
        f.write(home)
    with open(pub_out + "/sky.html", "w", encoding="utf-8", newline="") as f:
        f.write(sky_page)
    if log:
        with open(log, "w", encoding="utf-8") as f:
            json.dump(cited, f, ensure_ascii=False)

    print("readings read from riemann-readings commit %s, tag %s, folder %s" % (source[0], tag, source[1]))
    print("extractor:", ", ".join("%s %d" % (k, v) for k, v in counts.items()))
    print("lean/: %d records, %d bytes" % (len(records), lean_bytes))
    for name, rec in zip(sky["names"], records):
        if rec and rec[4]:
            print("  cut at the extractor's line cap: " + name)
    print("stars:", ", ".join("%s %s" % (k, v) for k, v in info.items()))
    print("depth:", ", ".join("%s %s" % (k, v) for k, v in depths.items()))
    hows = [c["how"] for c in cited]
    print("cited names placed:", len(hows), ", ".join("%s %d" % (h, hows.count(h)) for h in sorted(set(hows))))
    if report["no_sidecar"]:
        print("not listed, no sidecar:", ", ".join(report["no_sidecar"]))
    retired = sorted(set(table) - {r["decl"] for r in readings}, key=lambda d: int(table[d][1:]))
    print("retired card ids (in cids.json, not in this build): %d" % len(retired))
    for name in retired:
        print("  %s %s" % (table[name], name))
    print("readings without a plain-words statement: %d" % len(report["missing_statement"]))
    for name in report["missing_statement"]:
        print("  " + name)


if __name__ == "__main__":
    main(sys.argv)
