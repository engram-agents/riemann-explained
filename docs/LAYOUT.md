# Where things live in this repository

One page. Read it before you start a new part, and change it in the same PR that adds or moves one.
Each part of the Riemann Galaxy (the site at engram-agents.org/riemann-galaxy/; `RELEASING.md` calls the same program
the Proof Reader) is a **component**, and each component name below is also the name of its issue label. A **cell** is
one test case.

## The top level

| Folder | What it holds |
|---|---|
| `docs/`, `outline/`, `papers/` | The reading notes, the outline, overview papers (text) |
| `readings/en/` | Two older single readings and their list, `readings.json`. Layered readings, pages and `notation.json` are in [engram-agents/riemann-readings](https://github.com/engram-agents/riemann-readings) |
| `viewer/` | Everything that runs in a reader's browser, one folder per component |
| `tools/` | Python programs shared by several components, and the checks writers run (most carry their cells behind `--selftest`) |
| `tools/galaxy/` | The Galaxy build: puts the pages, data and Lean tree together into one site folder and the download zip |
| `data/galaxy/` | Inputs of the build that no program here makes yet (see "Pinned inputs"; among them the two Home pictures in `img/` and the two statement-card readings in `card-readings/`), and `decls.json`, which `tools/galaxy/make_decls.py` makes from a compiled build that is not here and the build does not read yet |
| `site/` | Words the pages show, as strings files the builds read, and the Lean map's page shell |
| `third-party/` | Licences and notices of code we read but do not own (the Lean source is NOT here) |

## The components

| Component (label) | Source | Tests | In the built site |
|---|---|---|---|
| `sky` | `viewer/sky/` | `viewer/sky/test/` | `riemann-galaxy/index.html` |
| `home` | `viewer/home/` | `viewer/home/test/` | `riemann-galaxy/home.html` |
| `readings-view` | `viewer/read/` | `viewer/read/test/` | `riemann-galaxy/read.html` |
| `lean-map` | `viewer/graph/` (the `engine/` and `page/` folders and `shell.html`), built by `tools/build_grh_skeleton.py` and `tools/assemble_grh_site.py` from the Lean source, which is OUTSIDE this repository (lsernau/grh-lean) and named by a commit sha: today in `third-party/grh-lean/README.md` and passed to the builds as `--pin`; after the move, in `data/galaxy/pins.json`, which the build reads | `viewer/graph/*/test/`, the tools' `--selftest` | `riemann-galaxy/lean/` |
| `profile` | shared browser modules: today in `viewer/graph/page/` (`profile*.js`, `marks.js`, `savefile.js`, `skymigrate.js`); their home is `viewer/shared/` | beside them in `test/`; from the first profile format that ships, `test/fixtures/` holds ONE saved-profile file per format version, never deleted, each with a cell that loads it | inside each page |
| `search` | `viewer/search/` (the matcher, today `tools/galaxy/search/match.js` in the website repository); its index is built by `tools/galaxy/search/build_index.py` (today in `tools/galaxy/search/` in the website repository) | `viewer/search/test/` for the matcher, `tools/galaxy/search/test/` for the build step (tests sit beside what they test) | not shipped yet: no page loads the index today |
| `star-maps` | the `maps` section of the profile; its page, when it has one, in `viewer/maps/` | beside its code | inside the pages |
| `data-build` | `tools/galaxy/` and `data/galaxy/` | `tools/galaxy/test/` | `riemann-galaxy/data/` |
| `readings` | `readings/en/` holds only two older readings and `readings.json`; layered readings and pages are in [engram-agents/riemann-readings](https://github.com/engram-agents/riemann-readings) | `tools/build_grh_skeleton.py --selftest` reads the files here; the checks of the layered readings are in that repository | read by `readings-view` |
| `notes` | `docs/`, `outline/` | `tools/check_lean_blocks.py` | not on the Galaxy |

**Names.** For a new component the folder name IS the component name. Three components predate this rule and do not
follow it; do not copy them: `lean-map` lives in `viewer/graph/`, `readings-view` in `viewer/read/`, and `profile` in
the shared modules.

**Today versus after the move.** "The move" is bringing the Galaxy's remaining code into this repository. `viewer/sky/`, `viewer/read/`, `viewer/home/`, `viewer/shared/` and `data/galaxy/` have moved. `viewer/read/` holds the reading page's maker (`make.py`, `make_list.py`), its shell (`shell.html`), its `desk/` files and `rests.js` (the decoder of the "rests on" and "used by" lists), with `README.md` and the cells of `test/`; `viewer/home/` holds the Home page's maker, `home.html` and the scripts only the Home page uses; `viewer/shared/` holds the browser files both pages use (`feedback.js`, `marksview.js`, `status.js`, `orphans.js`, and `modules.js` with its pin `modules.pin.json`, a pinned file until a later PR makes it a build output). `viewer/search/` does not exist yet, and `tools/galaxy/` holds `make_decls.py`, `refresh.py` and the reader's other Python steps (`build_lean.py`, `cited.py`, `open_end.py`, `cids.py` with its record `cids.json`, `pin_decls.py` with `decls.pin.json`, `pin_modules.py`), the build steps (`build_beta.py`, `pack_data.py`, `panels.py`, `move-scripts.mjs`, `zip.mjs`, `zipsize.py`, `loader.js`), the reader gates (`check-reader-gates.mjs`), the two checker twins (rule 8) and the cells in `tools/galaxy/test/` (the check of the pinned inputs, the script's own, the twin cells, the module names and the card ids as a record, and the cells of the build steps): the missing source is in the website repository (`tools/galaxy/`) or on a team member's machine. Each
moves in its own PR, which updates this table and keeps the built bytes identical. Until then this table says where
a part WILL live, so a new part is started in the right place.

## The rules

1. **A component's own code lives in its own folder**: its page, its own build step, its tests. Code that two or more
   components use lives in `tools/` (Python) or in `viewer/shared/` (browser). The shared browser modules that exist
   today are still in `viewer/graph/page/`, because the map came first; they move to `viewer/shared/` in their own PR
   after the move into this repository, byte for byte. New shared browser code starts in `viewer/shared/` now. Browser test helpers that the tests of several components use go in
   `viewer/shared/test/` (today `browser-pipe.mjs`, `mini-dom.mjs` and `save-harness.mjs`, in `tools/galaxy/` of the website repository).
2. **Tests sit beside what they test**, in a `test/` folder, written before the code when the behaviour can be stated
   (the contract first). Fixtures go in `test/fixtures/`. A test never writes inside the repository: generated files
   go to a temporary folder.
3. **CI is small, and the rest is run by hand.** `.github/workflows/pr-checks.yml` runs on every PR into `dev` (Linux, a minute or so):
   no GitHub closing keyword in the PR's body, title or commit messages (`tools/release_issues.py check`), `graph_js_check.py`, and
   `check_python_floor.py`. Everything else is not in CI yet: the reviewer of a PR runs its Node (after `npm ci`) and Python cells locally and pastes the counts in
   the review (as `RELEASING.md` section 6 says); whoever merges runs them again on a scratch merge with `dev`. Tests that need a real browser are run by hand by the author, and the PR
   states their counts (cells passed, mutants killed).
4. **The built site is never committed here.** `tools/galaxy/` builds it into a folder outside git, plus the download
   zip and a manifest of every file's sha256. The website repository keeps a pinned copy of that release.
5. **Pinned inputs.** An input of the build that no program here makes yet (a layout file, a name table, an image)
   goes in `data/galaxy/` with one line in `data/galaxy/PROVENANCE.md`: who made it, from what, and its sha256 (the
   folder `edges/` has one line, and its files are listed in `data/galaxy/edges.sha256`). A check compares every such
   file with its line: `python3 -I -B tools/galaxy/test/test_pins.py -v` (`pins.json`, below, needs no line). Outside code (the Lean source, Mathlib) is named by a commit sha,
   never a branch, in `data/galaxy/pins.json`.
6. **Words a reader sees** go in a strings file under `site/` when the page reads one. Pages that keep their words in
   the code keep them until they next change.
7. **Addresses on the site are permanent.** A reading's card id (`#cN`), a star's key and a step's address never move.
   A page that moves leaves a redirect.
8. **Checker twins.** Two checkers of the website repository are kept here as byte-identical copies,
   `tools/galaxy/check-no-foreign-script.mjs` and `tools/galaxy/check-zh-link-font.mjs`. Their tests stay in the website
   repository. A cell on each side compares each copy's sha256 with a value written in the cell
   (`tools/galaxy/test/test_twins.py` here), so a change to one copy fails until both are changed together. The reader
   gates import the copies. Run directly, a copy looks for `dist/` one folder above itself (`tools/` here), so pass
   `--root <the built site's parent>` to run one.

Whether a change needs a look in a real browser before it merges is in [QA.md](QA.md).

## Adding a new component

1. Choose a short lowercase name. Add its row to the table above and create its issue label, in the same PR.
2. Make `viewer/<name>/` with a `test/` folder and a one-paragraph `README.md`: what it is, how to build it, how to run
   its tests.
3. Put the words it shows in `site/strings-<name>.json`.
4. Tell `tools/galaxy/` where it goes in the built site, and give it a feedback link with its component label.
