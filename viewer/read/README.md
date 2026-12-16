# The reading page (`read.html`, `readings.json`)

This folder holds the reading page's maker (`make.py`, `make_list.py`), its shell (`shell.html`), its `desk/` files, `rests.js` and its cells (`test/`). The Home page's maker is in `viewer/home/`; the browser files both pages use are in `viewer/shared/`. The steps that run them are in `tools/galaxy/`.

    GRH_DIR=... RIEMANN_EXPLAINED_DIR=... MATHLIB_DIR=... READINGS_DIR=... \
      python3 -I -B tools/galaxy/refresh.py <pub in> <pub out>
    python3 -I -B tools/galaxy/build_beta.py <pub out> public/riemann-galaxy

`refresh.py` copies the reader's input folder and, in the copy, rebuilds `read.html` and `readings.json` from the
readings, writes `lean/` (the Lean text shown for a star with no reading) from the extractor's records (see "The declarations input"), sets the stars' `read` flags and `start` (`viewer/sky/add_read.py`) and their `depth` (`viewer/sky/add_depth.py`), assembles the Home page, with its two counts, from this
repository (`viewer/home/make_home.py`), and makes the sky page (`viewer/sky/make_sky.py`). The input folder's `index.html` and
`sky.html`, if it has them, are neither read nor copied.
`build_beta.py` takes both pages from the folder it is given, so give it `refresh.py`'s output: run directly on an
older input folder, it would publish that folder's old pages. The four
folders are described at the top of `refresh.py`; it stops with the variable's name if one is missing. `MATHLIB_DIR`
may belong to another user: git is told it is safe in the environment of that one process, never in a config file.

(`-I` makes Python ignore `PYTHONDONTWRITEBYTECODE`; `-B` is what stops it writing `__pycache__`.)

`rests.js` is the reading page's decoder of the mechanical "rests on" and "used by" lists. It was written by hand to the EDG1 edge-block contract: it decodes `edges/header.json` and the `edges/edges-NNN.bin.b64.txt` blocks, and no program makes it. It moved here byte for byte from the website's served copy. The build copies it into the package (`tools/galaxy/build_beta.py`), and `tools/galaxy/check-reader-gates.mjs` pins its sha256.

## Where the side panels live

In `refresh.py`'s `read.html` each panel (the Lean text behind a line, an AI agent's comment) is a
`<template id="pN" data-kind data-title>` in the page. In the built folder it is not: `tools/galaxy/panels.py`, run by
`build_beta.py`, moves the templates into `data/panels/` (an index and chunks of bodies, each distinct body once),
so that `read.html` stays well under the host's limit for one file. The page script in `shell.html` shows a template
when the page has one, and otherwise loads the panel on the click; while it loads, and if it cannot be loaded, the
panel says so. The buttons and their `data-p="pN"` are the same in both. The built page and its panel files carry a
digest of the panel set, and a file of another build counts as one that cannot be loaded; a page that holds its
templates needs no digest. A panel body may use only the tags `p`, `pre`, `span`, `sup` and `sub` with a `class`
(`tools/galaxy/README.md`, the gates): a new kind of markup in `make.py`'s panels needs that rule changed. Cells:
`panels.test.mjs`.

## The declarations input

The extractor needs, for each module of the compiled proof, its declarations and their ranges. It reads them from
`data/galaxy/decls.json` of this repository, in a checkout named by
`RIEMANN_EXPLAINED_DIR`. `decls.pin.json` names that file: exactly the keys `repo`, `commit` (the riemann-explained
commit), `sha256` (of `decls.json`) and `proof` (the proof commit the declarations come from). The build stops before
it makes the out folder unless the pin file has that form, `decls.json` is a regular file inside the checkout whose
sha256 is the pin's, and the pin's `proof` is the commit in `PROOF-PIN` of the readings' checkout (below). The build
does not ask which commit the riemann-explained checkout is at: the sha256 decides. `build_lean.py` run by itself
needs `RIEMANN_EXPLAINED_DIR`, `GRH_DIR` and `READINGS_DIR`.

`decls.json` is in this same repository (`data/galaxy/`), and the build reads it from a checkout named by
`RIEMANN_EXPLAINED_DIR`, at the pinned sha256, as it reads every other build input from a folder named in the
environment. No second copy is kept beside the pin. (`viewer/shared/modules.js` is different: it is code served to
browsers, kept in the tree as a pinned file; see "Re-pinning the modules".)

## Re-pinning the declarations

    git -C <riemann-explained clone> worktree add --detach <clean dir> <commit>
    python3 -I -B tools/galaxy/pin_decls.py <clean dir>

The script refuses a checkout with any change or untracked file, reads the commit from its HEAD, and reads both
`data/galaxy/decls.json` and `data/galaxy/PROVENANCE.md` from that commit. The proof commit comes from the one table
row of `PROVENANCE.md` whose first cell is `decls.json`: it is the commit written after the words "the source at
commit", which must occur exactly once in the row (the row names the Mathlib commit too). The row's sha256 must be
that of the file. Otherwise nothing is written. A machine-readable record of the proof commit is asked for in
riemann-explained issue 626. Then rebuild the reader and commit the pin with what changed.

## The readings input

`READINGS_DIR` is a folder under `readings/` in a checkout of the public repository `engram-agents/riemann-readings`,
and the folder must be exactly what the checkout's HEAD holds. The build reads one edition of it. It stops before it
makes the out folder unless all of this holds:

- **`PROOF-PIN`** is a file at the top of the HEAD commit. It is read from the commit, never from the work tree, in the
  grammar that riemann-readings' `tools/proof_pin.py` enforces: a regular file of at most 4096 bytes of UTF-8, exactly
  the three lines `repo: <owner>/<name>`, `commit: <40 lower-case hex>` and
  `toolchain: leanprover/lean4:v<X.Y.Z>[-rcN]`, with LF line ends and one final newline. `refresh.py` holds its own copy
  of that grammar; a change to one needs the same change to the other.
- **The pinned repository** is `make.PROOF_REPO`, the proof repository the pages link to, letter case included.
- **The pinned commit** is `make.PIN`, and it is HEAD of the git checkout that holds `GRH_DIR`.
- **The pinned toolchain** is the content of `GRH_DIR/lean-toolchain`, stripped of surrounding whitespace.
- **One edition tag** points at HEAD: `YYYY.MM.DD` or `YYYY.MM.DD.N` (a real date; `N` a positive integer without a
  leading zero), lightweight or annotated. None, or more than one, is refused. Tags of any other form are ignored.

`riemann-source.json`, written beside the data, records the readings' commit, folder and tag, and the build prints
them. The addresses the page puts into the copied question are in riemann-readings at that commit. Local replace refs
(`refs/replace/`) are not honoured: what is read is what the named commit holds. These checks do not
compare the rest of the proof's work tree with its HEAD, and do not ask whether the tag is published on GitHub.

| File | What it is |
|---|---|
| `make_list.py` | The list: every `<name>.md` with a `<name>.second-read.json`. Nothing is listed by hand. A reading with no star or no Lean record stops the build. |
| `data/galaxy/beta0_titles.json` | The 25 readings of beta 0: their order at the top of the page, and their titles. An entry with `"ordered": false` gives a title and no place in that order (the card stays where the sorted list puts it; card ids and order are permanent). A card whose display name is its declaration's last name part (a Lean name) is headed by its title alone, or "Unnamed result" without one; the name opens its Lean panel. |
| `tools/galaxy/cids.json`, `tools/galaxy/cids.py` | The card id of each reading, and the command that adds one. See "Card ids and page order". |
| `tools/galaxy/build_lean.py` | The Lean statement of every star, from the declarations of the compiled proof. Its `statement_end` is the one rule for where a statement ends. |
| `tools/galaxy/decls.pin.json`, `tools/galaxy/pin_decls.py` | The pin of the declarations input (`data/galaxy/decls.json`) and the command that writes it. See "The declarations input". |
| `tools/galaxy/cited.py` | Where a name cited in a reading is: its record, else its hand entry, else a search ended by that same rule. |
| `data/galaxy/hand_decls.json` | The hand entries. |
| `make.py`, `shell.html`, `desk/` | The reading page (the files of `desk/` only it uses; the shared ones are below). |
| `viewer/home/make_home.py`, `viewer/home/home.html`, `viewer/shared/modules.js` | The Home page: `viewer/home/home.html` (the HTML, with the two count places) around one script: `viewer/shared/modules.js`, `viewer/shared/orphans.js`, `viewer/shared/status.js`, `viewer/shared/marksview.js`, `viewer/home/profilecard.js`, `viewer/shared/feedback.js`, then `viewer/home/home.js` (its one placeholder, `__PIN__`, becomes the pinned proof commit `make.PIN`, as in the reading page). The modules have one copy, used by both pages. |
| `viewer/home/profilecard.js` | The Home card "Your marks and notes": its words for the three places a reader can be (the site, a browser that keeps nothing, a downloaded copy), the page's own maps for the profile store built from the page's real data (`pageMaps`), the digest behind "Changes since then", the device key `rdesk.v1.lastsave` (when a copy was last downloaded; not a profile section), and the lines a save says about what it left out. Pure functions; `home/home.js` wires them to the buttons. Save is a download of `riemann-profile.json`; the Load button calls the placeholder `startLoad()`. Cells: `home-card.test.mjs`, `save-card.test.mjs`; the page harness they share is `save-harness.mjs`. |
| `viewer/shared/marksview.js` | Marks and bookmarks, for both pages: the adapter between the pages' in-memory record (`"<statement>|<hash12>"` or `"<statement>|node"`, with follow / question / object) and the profile store (one key per mark and per bookmark, address `<statement>~<hash12>` or `<statement>`, followed / unsure / objected), and `openOptions`, which says when the star names and hash may be given to `openMarks`. Cells: `save-store.test.mjs`. |
| `viewer/shared/status.js` | A reading's status, for both pages: one rule from its step marks (not started, in progress, not sure, objected, followed) and Home's words for them. Home lists by it; the reading page's contents list shows it. A whole-result mark is no part of it: it counts only while a result has no reading. Cells: `contents.test.mjs`. |
| `viewer/shared/orphans.js` | Revised steps, for both pages: how many of a reading's stored marks match none of its current steps, and the words that say so. Such marks are only counted, never changed. Cells: `revised.test.mjs`. |
| `viewer/shared/modules.pin.json`, `tools/galaxy/pin_modules.py` | `viewer/shared/modules.js` is made by riemann-explained's `tools/bundle_modules.py` at one pinned commit, never by hand. The pin file holds the repo, the commit, the module order and the sha256 of `modules.js`. Cells: `modules-pin.test.mjs`. |
| `viewer/sky/add_read.py` | The stars' `read` flags and `start`, joined by name. `start` is the first reading in page order. |

## Card ids and page order

A shared link to a reading is `read.html#cN` (a step is `read.html#cN-2.1`). `cN` is the card's id. `cids.json`
holds one id for each statement name, and it is committed with the build sources. The rules:

- An id given to a statement never moves.
- An id is never given to a second statement.
- A new reading takes the next unused number: the highest number in the whole table, plus 1.
- A reading that is taken out of the build keeps its entry. Its number stays retired, and an old link to it opens
  the list of readings. `refresh.py` prints the retired ids on every run.

The build never gives an id. If a listed reading has no entry, `refresh.py` stops before it makes the out folder.
It names the readings and the command to run:

    python3 -I -B tools/galaxy/cids.py add <READINGS_DIR>

The command adds an entry for each `<name>.md` with a sidecar that has none, in the order of their names. It does
not change or remove an entry. Read what it added, then commit `cids.json`. It does not check that a reading can
be listed (that it has a star and a Lean record); `refresh.py` does. Both refuse a table that gives a number twice,
writes a name twice, has a value that is not `c` and a positive number without a leading zero, or is missing.

A renamed statement is a new statement to the table: it gets a new id, and the old name's id is retired.

`tools/galaxy/cids.json` is a record, not an output: `cids.py` only adds, and a table started again would number from c1 and break shared `#cN` links (`docs/LAYOUT.md`, rule 7). `tools/galaxy/test/test_cids_record.py` holds it to `tools/galaxy/test/fixtures/cids-at-move.json`, the table of the day of the move, which is never regenerated.

The id does not decide where a card is. The page order is the order of `make_list.build_list`'s list, in three
groups: the readings at the top, in the entry order of `beta0_titles.json` (entries marked `"ordered": false`
excepted); then the other readings whose star's display name carries a number, by that number compared part by part
(4.6.9 before 4.6.16); then the rest, by the words their contents row shows (`make_list.row_words`) without case
(Python's `str.casefold`, the folded words compared by code points); rows equal without case go by the words as they
stand, then by the full Lean name, both compared by UTF-16 code units (`make_list.word_order`). The reading page walks its cards in
that order, the contents list near its top (`make.contents`) has one row per card in the same order, with one sentence
above the first row and one above the last group, `readings.json` (which Home walks) has the same order, and `start` is
its first reading. The star index `i` does not decide the order either. The first sentence (`make.ORDER_SENTENCE`)
speaks of the first 25 cards by count, so taking out or moving one of them means rereading it. The page's column is: the
title, the sentence on who wrote the readings, the links between the views, the closed desk, the contents list, then the
lede and the two keys, then the place of a result without a reading (`section#node`, empty and hidden until the page
script fills it) and the cards, so the keys stand before whichever panel is shown. A link that opens one result's page
(a reading, or a result without a reading) scrolls to the first key, not to the panel, so the keys are on the screen
when the page arrives; a link to a step, and a jump on the full page, go where they name. The contents list's cells and the cell for this column are in
`contents.test.mjs`; `first-screen.test.mjs` measures the page in a browser, where one is found, and is skipped
otherwise (CI has none).

`cids.test.mjs` checks the committed files, without the build's input folders. Each check catches its own
kind of change:

- **A dropped reading, whatever its number:** every table entry is served in `readings.json`, or its statement is
  named in that file's `RETIRED` set. To take a reading out on purpose, name it there.
- **A moved id among the first 78**, the ids that were live before the table existed
  (`fixtures/first-live-cids.json`, which is never regenerated): in the table, or in the served folder. Their ids
  are held; their places on the page are not.
- **A changed table among `c1` to `c134`:** an entry moved, renamed or deleted, by a pinned hash. The hash reads the
  table only, so it says nothing about which readings are served.
- **A served folder that disagrees with the table**, or an id used twice, and a served order that is not the list's.
- **A moved card among the first 25:** `read.html` opens with `c1` to `c25` in that order, which the sentence above
  the contents list relies on.

No check here catches an id after `c134` that is changed in the table and in the served folder together: that needs
a comparison with the table the change is merged into, which CI does not make.

## Tests

    python3 -I -B viewer/read/test/test_card_titles.py -v
    python3 -I -B viewer/read/test/test_phone_overflow.py -v
    python3 -I -B viewer/sky/test_add_read.py
    python3 -I -B tools/galaxy/test/test_module_names.py -v
    python3 -I -B tools/galaxy/test/test_cids_record.py -v

None is run by CI (`docs/LAYOUT.md`, rule 3): the reviewer runs them. The cells that need a browser or the browser helpers
(the `.test.mjs` files named in this file), and the cells over the whole generated build (`test_reader.py`, with the cells of the
cards' headings in the built page), are not in this repository yet; they move in their own PRs. `test_module_names.py` checks that no two folders the
Python steps put on `sys.path` hold a module of the same name, since the steps import each other by bare name.
`test_cids_record.py` checks the table of card ids against the table of the day of the move.

## Re-pinning the modules

    git -C <riemann-explained clone> worktree add --detach <clean dir> <commit>
    python3 -I -B tools/galaxy/pin_modules.py <clean dir>

The script reads the commit from the checkout's HEAD (it refuses a dirty one), runs the tree's own bundler with the module
list in the pin, and rewrites `viewer/shared/modules.js` and `viewer/shared/modules.pin.json`. Then rebuild the reader and commit both.
The bundler's first line names the bundler (`tools/bundle_modules.py`; bundles made before riemann-explained 815090e0 name `build_bundle.py`, which is in no commit) but not the commit, so the script writes one more line as line 2 of `viewer/shared/modules.js` (`/* provenance: ... at commit <40 hex> ... */`); the commit is also in the pin file.
