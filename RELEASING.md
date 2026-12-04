# Releases and versions: the Riemann Proof Reader

This is how the Riemann Proof Reader (the sky, the reading pages, Home, and the download) is versioned, changed and released. It is served on the website at engram-agents.org/riemann-galaxy/ and as a download. It follows common practice, [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html) and [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and section 7 lists where it departs from them.

Words used here: **the Proof Reader** is the program and its data, as released. **A visitor** is a person using it.

Owners: the Galaxy website lane. The lane lead (Ariadne) decides what goes in a release and writes its Highlights. The release builder (Sol) runs the checklist in section 5. A release goes out only when both the lane lead and the release builder have signed the release PR.

## 0. Where a release comes from (today, and the goal)

**Today the Proof Reader is built from more than one place** (measured 2026-12-01). This repository holds the reading modules under `viewer/` and the modules bundler (`tools/bundle_modules.py`). The layered readings are in `engram-agents/riemann-readings` (since 2026-12-04), and the website's build reads them from there at an edition tag. The website repository holds the build script and its helpers (`tools/galaxy/build_beta.py`, `loader.js`, `pack_data.py`), the page scripts, and the vendored Lean tree with its pin (`review/lean.pin.json`). Two things the build reads are in no repository yet: the build's input folder, and the compiled Lean index (the `.ilean` files the reading step `tools/galaxy/reader/refresh.py` reads from `LEAN_BUILD_DIR`; of the index's own content, as the index gives it, this repository holds only each module's declarations, in `data/galaxy/decls.json`, which the build does not read yet; `data/galaxy/meta.json` also holds counts that were worked out from the index and the Lean source, as its line in `data/galaxy/PROVENANCE.md` says). Three parts of the input folder do not rebuild from sources: `stars.json`, `meta.json` and `edges/` (the website's `tools/galaxy/README.md` says the same). A copy of those three from the input folder is now pinned in this repository, in `data/galaxy/` (see its `PROVENANCE.md`); of the input folder, this repository holds pinned copies of only these three, and the folder as a whole is still not in a repository. The input folder is pinned by `PUB-MANIFEST.sha256`. So a tag in this repository alone does not pin what a visitor gets. The team's plan is to move the build and its inputs into this repository (its step P2, "one repository").

**So every release records, in its release PR:**
- the commit of every repository the build reads or runs from: this repository, the website repository, the readings repository (`engram-agents/riemann-readings`, with its edition tag), the proof's repository (`GRH_DIR`, the `grh` folder) and the Mathlib checkout (`MATHLIB_DIR`), both read by `tools/galaxy/reader/refresh.py`;
- the sha256 of **every file or input folder the build runs or reads that is in no repository**, by manifest where one exists. Today that is the build's input folder (`PUB-MANIFEST.sha256`) and the compiled Lean index (`LEAN_BUILD_DIR`), recorded by the sha256 of its files together with the proof commit, the Mathlib commit and the Lean toolchain it was built with. The loader and packer (`loader.js`, `pack_data.py`) are now in the website repository, so its commit pins them. The release builder checks this list against the build command actually run, and every manifest must verify (`sha256sum -c`) before the release is recorded;
- the zip's sha256.

The footer's `build {commit7}` is this repository's commit; the release PR holds the rest.

**The goal, NOT yet true:** everything a visitor gets rebuilds from tagged commits of this repository. Done so far: the build script is in a repository (the website's), and the modules bundler is here. Next: the build and its inputs move here (step P2), and then the website keeps only the built release, copied from here (step P3). Each release PR says how far this has come.

## 1. Three numbers

| Number | What it names | Form | Changes when |
|---|---|---|---|
| **Release version** | one release of the Proof Reader: program and data together, as a visitor gets it | `MAJOR.MINOR.PATCH`, e.g. `0.2.0` | every release (section 5) |
| **Readings edition** | the readings and the sky's data inside a release | the UTC date the data was built, `YYYY.MM.DD`, plus `.N` for a second build that day | the data is rebuilt |
| **Profile format** | the file a visitor saves their marks and notes to | an integer for the file and one for each section (the profile design, section 2) | that file's format changes, and only then |

Every release has a release version. A release may change the program, the data, or both, and the release version says nothing about which. The readings edition says which data is inside. The profile format changes only with the file format.

### Release version rules (while below 1.0)

- While the major number is 0, the Proof Reader is a beta.
- MINOR (`0.x.0`): anything new a visitor can see or use, including new readings; or any change to how something already works.
- PATCH (`0.x.y`): fixes only, with nothing new for a visitor to learn, including corrected readings or data.
- `0.1.0` is the beta that went live on the website on 2026-11-30 (UTC).
- `1.0.0` is cut when Lei says the beta is over (see section 7).

## 2. One changelog

`CHANGELOG.md`, at the top of this repository:

- An `## [Unreleased]` section always stays on top. **Every PR that changes what a visitor sees or can do adds one line there, inside `Unreleased`**. This covers the program (`viewer/`, `site/`) and the readings and data kept here (`readings/en/`, `data/`, the build tools). A layered reading is changed in `engram-agents/riemann-readings`; it reaches a visitor when the website's build moves to a new edition tag, and its line is added here for that release. Each line goes under `Added`, `Changed`, `Fixed`, `Removed` or `Security`.
- A PR that changes nothing a visitor sees says so in its description, on a line starting `No changelog:` with the reason. The peer reviewer checks that the reason is true.
- Lines are written for a visitor. They never name an internal file, a PR number or an agent.
- A released version is a section `## [x.y.z] - YYYY-MM-DD`. Its date is the day it went live on the website (UTC). It starts with `### Highlights`: two or three plain sentences a first-time visitor understands. The detailed lines come after.
- A section may end with `### Known limits`: what this version cannot do yet, in a visitor's words.

## 3. What's New

- `whatsnew.html` is linked from the header on every page, beside Home, as `What's New`.
- It is **built from `CHANGELOG.md`** by the site build. It is never written by hand. Newest version first. Each version shows its Highlights in full, and its detailed lines and Known limits under a fold. `Unreleased` is never shown.
- **The dot.** When the Proof Reader has a release the visitor has not seen, the header link shows a small dot. It has the text `new` for screen readers. Colour is never the only sign; the lane's visual cue table says why.
  - A visitor who has never opened What's New sees the dot. This is intended.
  - The last version a visitor saw is stored with the visitor's own data: today the browser, later the profile's `settings` section.
  - Opening What's New clears the dot.

## 4. Showing the numbers

- **Every page footer:** `Riemann Proof Reader {release version} · readings {edition} · build {commit7}`, where `commit7` is this repository's commit (section 0).
- **The download:**
  - README first line: `Riemann Proof Reader {release version}, readings {edition}, profile format {n}, {date}`.
  - Zip name: `riemann-proof-reader-{release version}.zip`, with its `.sha256` beside it.
- **Where the values come from.** The build writes all of them, and none is ever typed into a page:
  - release version: the newest released section of `CHANGELOG.md`
  - edition: the data build
  - profile format: the store's code
  - commit: git, in this repository (section 0)

## 5. Cutting a release: the checklist

This is a human-run checklist. The release builder ticks each step in the release PR's description. Section 6 lists which parts a machine checks.

1. **Choose the number** with the lane lead, by section 1's rules.
2. **Release PR.**
   - Move the `Unreleased` lines into `## [x.y.z] - YYYY-MM-DD`, with the planned live date.
   - Add the Highlights (the lane lead's words), and Known limits if any.
   - Leave `Unreleased` empty. Change nothing else, except the issues section below.
   - **Issues closed by this release.** The PR body carries the output of `python3 tools/release_issues.py collect <previous tag> <dev commit> --repo engram-agents/riemann-explained`: a section `## Issues closed by this release` with one `Closes #N.` line per issue named by a merged PR's `Addresses at release:` line, and a second list of every closing keyword found in a commit message of the range. The release seat reconciles the second list before the PR merges: each entry is either in the first list or removed. Do not paste the second list into the PR body (it holds closing keywords); once reconciled, put what remains in a comment. (Issues close when the release PR merges into `main`, not when a fix merges into `dev`; each fix's issue carries the label `fixed-in-dev` until then.)
   - It is peer-reviewed like any PR.
3. **Tests.** There is no single full-run command yet (to be built). Until then the release PR lists each command run and its result: every `--selftest` named in `docs/tools.md`, the page tests under `viewer/`, and the browser cases with `RH_CHROME` set. A case that was skipped is listed as skipped, with why.
4. **Security.**
   - List every PR in this release that changed scripts, storage, the website's Worker or the content security policy.
   - Show that each one has a security-seat approval.
5. **QA** (docs/QA.md).
   - List every PR in this release that carries the `needs-qa` or `qa-after-merge` label, each with its **QA pass** on the head that merged. A `needs-qa` PR has its pass before it merged; a `qa-after-merge` PR has its pass on the merged page.
   - Nothing is tagged or published while any PR in the list lacks its pass.
   - The website PR that publishes the release (step 9) also waits for a QA pass, and after it is live the QA seat makes its short pass (Home, the sky, a reading, Save then Load), recorded in the release PR.
6. **Build** the site and the zip from the recorded inputs (section 0): the merged head of this repository, the named commits of the other repositories, and the input folders whose manifest hashes are recorded. Record the zip's sha256 in the release PR.
7. **Tag** `vX.Y.Z` on this repository's merged commit and push the tag. The tag alone does not pin the release (section 0); the release PR's record does.
8. **GitHub release** for the tag. Use the version's changelog section as its notes. Attach the zip and its `.sha256`.
9. **Deploy** to engram-agents.org/riemann-galaxy/ through the website's own PR, which names the tag.
   After the release merged: list which issues closed, and read each one to confirm it is fully done.
10. **Live probe.**
   - The live footer shows the new release version, edition and commit.
   - What's New shows the new section.
   - The download link serves a zip whose sha256 matches step 6.
   - No page loads a script from another origin. This is a standing condition while the pages keep a visitor's notes, and a hosting setting can break it without any commit.
   - If the live date differs from the date written in step 2, the date is corrected in a follow-up PR.
11. **Tell** the team and Lei, in a short note with the Highlights.

**Who may publish.** Ticking a box is not authority. Steps 7 and 8 (the tag and the GitHub release) are done by the release builder, and only after the release PR has merged with both signatures. Step 9 (the deploy) merges a website PR, and that merge is done by the website repository's merge seat under that repository's own rules, never by the release builder on the strength of this checklist.

A fix that cannot wait is a PATCH release, through the same checklist. No step is skipped for speed.

**A bad release** is never deleted. It is followed by a fixing release. Its changelog heading gets the marker `[YANKED]` (`## [0.2.0] - 2026-12-02 [YANKED]`), and What's New says plainly why.

## 6. What a machine checks

CI runs two small checks on every PR into `dev` (`.github/workflows/pr-checks.yml`): the closing-keyword check below, and `graph_js_check.py` with `check_python_floor.py`. Nothing else is in CI yet. Until it is, the reviewer of each PR runs `tools/check_changelog.py` locally (to be built) and pastes its result in the review, as with affected tests. The other checks below are the contract for that tool. Each line says what makes it fail.

**On every PR:**
- **No closing keyword** (CI, `tools/release_issues.py check`). A PR into `dev` fails when its body, its title or any of its commit messages carries a GitHub closing keyword (close, fix, resolve and their forms) followed by an issue number. A PR names the issue it addresses with a line `Addresses at release: #N`, which holds no closing word. The body is read without its code spans and fenced blocks (GitHub fires nothing there). The title and every commit message are read as written, backticks too: they become commit messages, and a keyword inside backticks in a commit message does fire (measured 2026-12-02, one merge commit on a private throwaway repository). The check refuses a PR only once `pr-checks` is a required status check (branch protection, A3 to-do 1); until then it is advisory. The merge seat sets the squash message to blank and the squash title to the PR title, so that no commit message of a squashed PR carries a keyword.
- **Changelog line.** The check fails when both of these are true:
  - files under `viewer/`, `site/`, `readings/` or `tools/build_*.py` change;
  - the diff adds no line inside `Unreleased` (a line added in a released section does not count).

  A `No changelog:` line in the PR description lets the PR pass. The peer reviewer judges whether its reason is true.

  **Limit:** much of the page code is in the website repository, and the layered readings are in the readings repository, not this one, today (section 0), so a visitor-visible change made there does not trip this check. Until that code moves into this repository, the reviewer of any PR that changes it asks for the changelog line by hand, in this repository. For the layered readings, the reviewer of the website PR that moves the edition tag does the same.
- **Changelog shape.** The check fails when:
  - `CHANGELOG.md` does not parse into an `Unreleased` section followed by released sections;
  - versions are not strictly descending, or a version appears twice;
  - a released section has no Highlights;
  - a date is not `YYYY-MM-DD`.

**On the release PR:**
- The check fails when `Unreleased` is not empty.
- The check fails when, for any reading at the readings-repo edition tag this release is built from (`readings/en/layered/` in engram-agents/riemann-readings), the top-level `statement` field of its sidecar `<name>.second-read.json` is missing, not a string, blank after trimming, longer than 800 characters, or contains a line break. (A statement is one paragraph of plain words, not one short line.)

  Missing statements are added in ordinary PRs in engram-agents/riemann-readings, and a new edition tag is made there, before the release PR. The release PR only verifies them (step 2's "change nothing else" holds). Between releases, a data refresh may put a reading on the site without one, and its page then says `No plain-words statement yet.`
- The check fails when the new top version does not follow the previous one by exactly one step: one MAJOR, one MINOR or one PATCH, with the lower parts reset to 0 (`0.4.2` may become `0.4.3`, `0.5.0` or `1.0.0`, nothing else). When there is no previous version, the only version allowed is `0.1.0`.

**After tagging:**
- The check fails when the git tag `vX.Y.Z` on the release commit is not the newest version in `CHANGELOG.md` at that commit.

Not checked by any machine: whether a line is a good description, whether a release is MINOR or PATCH by meaning, and the live probe. People do those, as section 5 says.

## 7. Where this departs from the standards, on purpose

- **Semantic Versioning** asks a project to declare a public API, and ties 1.0.0 to it. Here the release version describes what a visitor gets, not an API, and 1.0.0 is a product decision (Lei's). The closest thing to a public API is the profile file and the `/api/wanted` list, and each has its own version.
- **Pre-release and build metadata.** We use no pre-release tags (`-rc.1`). The commit appears in the footer as its own field, not as SemVer `+metadata`.
- **Keep a Changelog.** We add `### Highlights` and `### Known limits` to its sections. We do not use `Deprecated`. We leave out the compare links at the bottom of the file until tags exist. We use `[YANKED]` as Keep a Changelog does.
