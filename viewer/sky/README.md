# The sky (`sky`)

The map of about 24,000 stars, one for each result of the proof, in nine clouds. It is one single-file page, `explorer.html`, kept byte for byte and never edited by
hand except through a reviewed change that also changes the pin below.

| File | What it is |
|---|---|
| `explorer.html` | The page. `const PUBLISHED = false;` is its one build switch. |
| `DESIGN.md` | The design notes that were the page's top comment (the look, the address options), moved out of the page in issue 377 so they do not ship to readers. |
| `make_sky.py` | Pins the page's sha256 (`PAGE_SHA256`), refuses another file, and makes the published form of it: nine edits, each refused unless its target is in the page exactly once, then the site's navigation pill (`data/galaxy/pill.html`, a pinned input) appended. |
| `add_depth.py`, `add_read.py` | Set the star file's `depth`, and its `read` flag and first-visit `start` star, with their own refusals. They write a data file the page reads. |
| `test_sky.py`, `test_add_depth.py`, `test_add_read.py` | Cells that need only `python3`: `python3 -I -B viewer/sky/test_sky.py -v`. They include the move's acceptance cell: the built sky page is byte for byte what the website builds today (sha256 and size printed). |
| `test/test_explorer.py` | The page's cells: real Chrome through Playwright, made-up sample data only. Run by hand (see its header); the PR states the count. |
| `test/mutants.py` | One-edit mutants of the page, each run against the cells named for it. A mutant counts as killed only when its run prints a FAIL line. |
| `test/fixtures/` | `key-layout.txt` (the three sentences of the Key about layout, written by Sol) and `registry-unknown.json`, both read by the cells. |

Build: `python3 -I -B -c "import sys; sys.path.insert(0, 'viewer/sky'); import make_sky; print(len(make_sky.page()))"` gives the page the Galaxy build takes as the
input folder's `sky.html`. The build that places it in the site is `tools/galaxy/` (not here yet).

The page's words, its data fields (`display`, `numbers`, `start`, `download`, `stars.read`, `stars.depth`, `names`, `parts`) and its tests' fixtures are described in the
header of `test/test_explorer.py` and in `explorer.html`'s own `CONFIG`. Nothing here writes inside the repository: the cells and the mutants use a temporary folder.
