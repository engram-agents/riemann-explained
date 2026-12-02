#!/usr/bin/env python3
"""Issues close at the release, not at the merge into dev (amendment A3, section 1). One file; each repository copies it unchanged.

A PR into `dev` carries no GitHub closing keyword (close/fix/resolve and their forms, followed by an issue number) in its body, its title or
any of its commit messages. It names what it fixes with a trailer line that holds no closing word: `Addresses at release: #N` (several
numbers, or `OWNER/REPO#N`, may follow on the same line). The release PR then carries the closing lines, which this script collects.

    release_issues.py collect PREV_TAG DEV_COMMIT [--repo OWNER/REPO] [--bodies FILE.json]
    release_issues.py check [--title TEXT] [--body-file F] [--commits-file F]
    release_issues.py trailer --body-file F
    release_issues.py --selftest

collect   Lists the PRs merged into dev between the two (read from the `(#N)` suffix of each squash commit's first line in
          PREV_TAG..DEV_COMMIT), reads each PR's body for its `Addresses at release:` lines, and prints two sections:
          `## Issues closed by this release` (one `Closes #N.` line per issue, with the PRs that fixed it) and, beneath it,
          `## Closing keywords in commit messages (reconcile before merging)`: every closing keyword with an issue number found in a
          commit message of the range, each marked as in the first list or NOT in it. The release seat reconciles that second list before
          the release PR merges: each entry is either in the first list or removed. PR bodies come from `gh api` (needs --repo and a
          signed-in gh) or, with --bodies, from a JSON file {"<number>": {"title": "...", "body": "..."}}; a PR number missing from that
          file is an error, never skipped.
check     Exit 1, one line per finding, when the title, the body (code spans and fenced blocks are not read: GitHub fires no keyword there)
          or a commit message (read as written, no stripping) carries a closing keyword followed by an issue number. Commit messages come
          one per record, records separated by a line of `----`.
trailer   Prints the issue numbers a PR body names with `Addresses at release:`, one per line, in order, each once.

Exit status: 0 ok; 1 `check` found a closing keyword; 2 usage error or something could not be read; 4 --selftest failed.

CONTRACT (cases, prefix RI-; --selftest plants a small git repository with two tags and runs them)
 RI-COLLECT   Three PRs between the tags, one naming two issues, one naming none, one repeating an issue another names: each issue is printed
              once as `Closes #N. (fixed by #A, #B)`, PRs in the order merged.
 RI-BEFORE    A PR merged before the previous tag is not listed.
 RI-SECOND    A commit message in the range with a closing keyword and a number is in the second list, marked `in the list above` or `NOT in the list above`.
 RI-TRAILER   The trailer is read case-insensitively, on any line, several numbers and `OWNER/REPO#N` allowed; `Addresses #5`, `Fixes #5`
              and `Addresses at release: none` name nothing.
 RI-KEYWORD   Each of close, closes, closed, fix, fixes, fixed, resolve, resolves, resolved, in any letter case, with an optional colon, followed by
              `#N`, `OWNER/REPO#N` or an issue URL, is found; `disclose #5`, `closes the loop`, `Addresses at release: #5` are not.
 RI-CODE      A keyword inside an inline code span or a fenced block of a body or title is not read; in a commit message it is.
 RI-MISSING   A PR number absent from --bodies is an error (exit 2) that names it.
 RI-CHECK     `check` exits 0 on a clean PR and 1, naming where (title, body, commit N), on a dirty one.
 RI-WORKFLOWS The two workflows of .github/workflows/ exist, run only for pull requests into dev, name scripts that exist, and never put a PR's
              title or body into a shell line directly (only into an `env:` entry).
"""

import sys
if sys.version_info[:2] < (3, 12):
    raise SystemExit("release_issues.py: needs Python 3.12 or newer (tested with 3.12); this is %d.%d.%d at %s" % (sys.version_info[0], sys.version_info[1], sys.version_info[2], sys.executable))

import argparse
import json
import os
import re
import subprocess
import tempfile
from pathlib import Path

REF = r"(?:https://github\.com/[\w.-]+/[\w.-]+/issues/\d+|(?:[\w.-]+/[\w.-]+)?#\d+)"
KEYWORD = re.compile(r"\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\b:?[ \t]+(" + REF + ")", re.IGNORECASE)
TRAILER = re.compile(r"^[ \t]*Addresses at release:[ \t]*(.*)$", re.IGNORECASE | re.MULTILINE)
class Unreadable(Exception):
    """Something could not be read or run: one line on stderr and exit status 2, never a pass and never a finding."""


ISSUE = re.compile(r"(?:[\w.-]+/[\w.-]+)?#\d+")
SQUASH = re.compile(r"\(#(\d+)\)\s*$")
FENCE = re.compile(r"^(`{3,}|~{3,}).*?^\1[ \t]*$", re.MULTILINE | re.DOTALL)
SPAN = re.compile(r"(`+)(?:(?!\1).)+?\1", re.DOTALL)


def without_code(text):
    return SPAN.sub(" ", FENCE.sub(" ", text or ""))


def keywords(text):
    """The closing references in text, as written, in order."""
    return [m.group(0).strip() for m in KEYWORD.finditer(text or "")]


def trailer_issues(body):
    seen = []
    for m in TRAILER.finditer(without_code(body)):
        for ref in ISSUE.findall(m.group(1)):
            if ref not in seen:
                seen.append(ref)
    return seen


def git(*args, cwd=None):
    p = subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True)
    if p.returncode:
        raise Unreadable("release_issues.py: git %s failed: %s" % (" ".join(args), p.stderr.strip()))
    return p.stdout


def commits_between(prev, dev, cwd=None):
    out = git("log", "--reverse", "--format=%H%x1f%s%x1f%B%x1e", "%s..%s" % (prev, dev), cwd=cwd)
    rows = []
    for rec in out.split("\x1e"):
        if rec.strip():
            sha, subject, message = rec.strip("\n").split("\x1f", 2)
            rows.append((sha.strip(), subject, message))
    return rows


def fetch_pr(number, repo, bodies):
    if bodies is not None:
        if str(number) not in bodies:
            raise Unreadable("release_issues.py: PR #%s is not in the --bodies file" % number)
        return bodies[str(number)]
    if not repo:
        raise Unreadable("release_issues.py: collecting needs --repo OWNER/REPO (or --bodies FILE)")
    p = subprocess.run(["gh", "api", "repos/%s/pulls/%s" % (repo, number)], capture_output=True, text=True)
    if p.returncode:
        raise Unreadable("release_issues.py: could not read PR #%s of %s: %s" % (number, repo, p.stderr.strip()))
    return json.loads(p.stdout)


def collect(prev, dev, repo=None, bodies=None, cwd=None):
    commits = commits_between(prev, dev, cwd)
    fixed = {}          # issue -> [PR numbers]
    prs = []
    for sha, subject, message in commits:
        m = SQUASH.search(subject)
        if m:
            prs.append(int(m.group(1)))
    for n in prs:
        for ref in trailer_issues(fetch_pr(n, repo, bodies).get("body") or ""):
            fixed.setdefault(ref, []).append(n)      # trailer_issues names each issue once per body, so a PR is listed once per issue
    lines = ["## Issues closed by this release", ""]
    for ref, by in fixed.items():
        lines.append("Closes %s. (fixed by %s)" % (ref, ", ".join("#%d" % n for n in by)))
    if not fixed:
        lines.append("(none: no PR in this range names an issue with `Addresses at release:`)")
    lines += ["", "%d PRs in %s..%s, %d name at least one issue." % (len(prs), prev, dev, len({n for by in fixed.values() for n in by})), "",
              "## Closing keywords in commit messages (reconcile before merging)", ""]
    found = False
    for sha, subject, message in commits:
        for kw in keywords(message):
            found = True
            ref = ISSUE.search(kw).group(0) if ISSUE.search(kw) else kw
            lines.append("- %s \"%s\": `%s` (%s)" % (sha[:8], subject, kw, "in the list above" if ref in fixed else "NOT in the list above"))
    if not found:
        lines.append("(none)")
    return "\n".join(lines) + "\n"


def check(title, body, commits):
    findings = []
    for where, text, strip in [("title", title, True), ("body", body, True)] + [("commit %d" % (i + 1), c, False) for i, c in enumerate(commits)]:
        for kw in keywords(without_code(text) if strip else text):
            findings.append("%s: closing keyword `%s`: a PR into dev names its issue with `Addresses at release: #N`" % (where, kw))
    return findings


def read(path):
    try:
        return Path(path).read_text(encoding="utf-8")
    except OSError as e:
        raise Unreadable("release_issues.py: cannot read %s: %s" % (path, e))


def main(argv):
    ap = argparse.ArgumentParser(prog="release_issues.py", description=__doc__.split("\n")[0])
    ap.add_argument("--selftest", action="store_true")
    sub = ap.add_subparsers(dest="cmd")
    c = sub.add_parser("collect"); c.add_argument("prev"); c.add_argument("dev"); c.add_argument("--repo"); c.add_argument("--bodies")
    k = sub.add_parser("check"); k.add_argument("--title", default=""); k.add_argument("--body-file"); k.add_argument("--commits-file")
    t = sub.add_parser("trailer"); t.add_argument("--body-file", required=True)
    a = ap.parse_args(argv)
    if a.selftest:
        return selftest()
    try:
        return run(a, ap)
    except Unreadable as e:
        print(e, file=sys.stderr)
        return 2


def run(a, ap):
    if a.cmd == "collect":
        bodies = json.loads(read(a.bodies)) if a.bodies else None
        sys.stdout.write(collect(a.prev, a.dev, a.repo, bodies))
        return 0
    if a.cmd == "check":
        body = read(a.body_file) if a.body_file else ""
        commits = [x.strip("\n") for x in re.split(r"^----$", read(a.commits_file), flags=re.MULTILINE)] if a.commits_file else []
        found = check(a.title, body, commits)
        for f in found:
            print(f)
        return 1 if found else 0
    if a.cmd == "trailer":
        for ref in trailer_issues(read(a.body_file)):
            print(ref)
        return 0
    ap.print_usage(sys.stderr)
    return 2


# ---------------------------------------------------------------------------------------------------------------- self-test

def selftest():
    failed = []

    def case(name, ok, detail=""):
        print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  " + str(detail)[:300]))
        if not ok:
            failed.append(name)

    with tempfile.TemporaryDirectory(prefix="release-issues-") as d:
        env = {**os.environ, "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@example.org", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@example.org"}

        def run(*args):
            subprocess.run(["git", *args], cwd=d, env=env, check=True, capture_output=True)

        def commit(subject, body=""):
            Path(d, "f.txt").write_text(subject + str(os.urandom(4)))
            run("add", "f.txt")
            run("commit", "-m", subject + ("\n\n" + body if body else ""))

        run("init", "-q", "-b", "dev")
        commit("old change (#9)")                       # before the previous tag
        run("tag", "v0.1.0")
        commit("first (#11)")
        commit("second (#12)", "closes #7")             # a keyword in a commit message that no trailer lists
        commit("third (#13)", "Fixes #5")               # a keyword for an issue the trailer lists
        commit("unnumbered direct commit")
        run("tag", "v0.2.0")
        bodies = {"9": {"title": "old", "body": "Addresses at release: #1"},
                  "11": {"title": "first", "body": "What.\n\nAddresses at release: #5, #6\n"},
                  "12": {"title": "second", "body": "No issue here."},
                  "13": {"title": "third", "body": "addresses at release: #5 and org/repo#8"}}
        out = collect("v0.1.0", "v0.2.0", bodies=bodies, cwd=d)
        lines = out.splitlines()
        case("RI-COLLECT three PRs, one naming two issues, one none, one repeating #5: each issue once, PRs in merge order",
             lines[:6] == ["## Issues closed by this release", "", "Closes #5. (fixed by #11, #13)", "Closes #6. (fixed by #11)", "Closes org/repo#8. (fixed by #13)", ""], lines[:6])
        case("RI-COLLECT the count line says 3 PRs and 2 that name an issue", "3 PRs in v0.1.0..v0.2.0, 2 name at least one issue." in out, out)
        case("RI-BEFORE a PR merged before the previous tag (#9, naming #1) is not listed", "#1." not in out and "#9" not in out.split("## Closing")[0], out)
        sec = out.split("## Closing keywords in commit messages (reconcile before merging)")[1]
        case("RI-SECOND `closes #7` is in the second list and NOT in the list above; `Fixes #5` is in the list above",
             re.search(r"second \(#12\)\": `closes #7` \(NOT in the list above\)", sec) is not None and re.search(r"third \(#13\)\": `Fixes #5` \(in the list above\)", sec) is not None, sec)
        try:
            collect("v0.1.0", "v0.2.0", bodies={"11": bodies["11"], "12": bodies["12"]}, cwd=d); gone = None
        except Unreadable as e:
            gone = str(e)
        case("RI-MISSING a PR number absent from the bodies file is an error that names it", gone is not None and "#13" in gone, gone)
    for body, want in [("Addresses at release: #5, #6", ["#5", "#6"]), ("x\nADDRESSES AT RELEASE: #5\ny\naddresses at release: #5 #7", ["#5", "#7"]),
                       ("Addresses at release: org/repo#5", ["org/repo#5"]), ("Addresses #5", []), ("Fixes #5", []), ("Addresses at release: none", []),
                       ("`Addresses at release: #5`", []), ("", []), ("an example:\n```\nAddresses at release: #5\n```\n", [])]:
        case("RI-TRAILER %r names %s" % (body, want), trailer_issues(body) == want, trailer_issues(body))
    for text in ["close #1", "Closes #1", "CLOSED #1", "fix #1", "Fixes: #1", "fixed #1", "resolve #1", "Resolves #1", "resolved  #1", "Closes org/repo#12", "fixes https://github.com/o/r/issues/3", "see below. Fixes #4"]:
        case("RI-KEYWORD %r is a closing keyword" % text, len(keywords(text)) == 1, keywords(text))
    for text in ["disclose #5", "closes the loop", "Addresses at release: #5", "closed", "fixes", "prefix #5", "resolves it, #5"]:
        case("RI-KEYWORD %r is not" % text, keywords(text) == [], keywords(text))
    case("RI-CODE a keyword in an inline code span or a fenced block of a body is not read", check("", "write `closes #7` like this\n```\nFixes #8\n```\n", []) == [])
    case("RI-CODE a keyword in a code span of a title is not read", check("the `Fixes #3` form", "", []) == [])
    case("RI-CODE in a commit message the same words are read", len(check("", "", ["a\n\n`closes #7`"])) == 1)
    found = check("Fix #1", "Closes #2", ["fine", "Resolves #3"])
    case("RI-CHECK a dirty PR is named by where: title, body, commit 2", [f.split(":")[0] for f in found] == ["title", "body", "commit 2"], found)
    case("RI-CHECK a clean PR finds nothing", check("A title", "Addresses at release: #4", ["a message"]) == [])
    with tempfile.TemporaryDirectory(prefix="release-issues-cli-") as d:
        me = [sys.executable, "-I", str(Path(__file__).resolve())]
        Path(d, "clean.txt").write_text("Addresses at release: #4\n"); Path(d, "dirty.txt").write_text("It closes #4.\n"); Path(d, "c.txt").write_text("fine\n----\nResolves #3\n")
        ok = subprocess.run([*me, "check", "--title", "T", "--body-file", str(Path(d, "clean.txt"))], capture_output=True, text=True)
        bad = subprocess.run([*me, "check", "--title", "T", "--body-file", str(Path(d, "dirty.txt")), "--commits-file", str(Path(d, "c.txt"))], capture_output=True, text=True)
        tr = subprocess.run([*me, "trailer", "--body-file", str(Path(d, "clean.txt"))], capture_output=True, text=True)
        none = subprocess.run([*me, "check", "--body-file", str(Path(d, "no-such-file.txt"))], capture_output=True, text=True)
        case("RI-CHECK from the command line: exit 0 and no output for a clean PR", ok.returncode == 0 and ok.stdout == "", (ok.returncode, ok.stdout))
        case("RI-CHECK from the command line: exit 1 and one line each for the body and commit 2 of a dirty PR", bad.returncode == 1 and [l.split(":")[0] for l in bad.stdout.splitlines()] == ["body", "commit 2"], (bad.returncode, bad.stdout))
        case("RI-TRAILER from the command line: the issue, one per line", tr.returncode == 0 and tr.stdout == "#4\n", (tr.returncode, tr.stdout))
        case("RI-CHECK a file that cannot be read is exit 2 with one line, not a pass", none.returncode == 2 and none.stdout == "" and "cannot read" in none.stderr, (none.returncode, none.stderr))
    here = Path(__file__).resolve().parent.parent / ".github" / "workflows"
    for name, want in [("pr-checks.yml", "tools/release_issues.py"), ("fixed-in-dev.yml", "tools/release_issues.py")]:
        p = here / name
        text = p.read_text(encoding="utf-8") if p.is_file() else ""
        case("RI-WORKFLOWS %s exists, runs for pull requests into dev only, and names an existing script" % name,
             bool(text) and re.search(r"pull_request:\s*\n(?:.*\n)*?\s+branches:\s*\[dev\]", text) is not None and want in text and (here.parent.parent / want).is_file(), name)
        bad = [l for l in text.splitlines() if re.search(r"\$\{\{\s*github\.event\.pull_request\.(title|body)", l) and not re.match(r"\s+[A-Z_]+:\s*\$\{\{", l)]
        case("RI-WORKFLOWS %s never puts a PR's title or body into a shell line, only into an env: entry" % name, bool(text) and not bad, bad)
    print("release_issues.py: %d failed" % len(failed) if failed else "release_issues.py: all cases passed")
    return 4 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
