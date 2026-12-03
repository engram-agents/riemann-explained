# Contributing

Before you start a new part of the code, read [docs/LAYOUT.md](docs/LAYOUT.md): where each component lives, its tests, and the rules for adding one.

Corrections are the most useful contribution: open an issue that names the note and the sentence (see the README).

## Before pushing a note (for writers)

Every note is read whole by the other writer before it is pushed, and a correction to a published note is a dated paragraph in that note, never a silent edit.

Run the code-block checker on every note you change, with the path to the release's `lean/src/` as the first argument:

```
python3 tools/check_lean_blocks.py <path-to-release>/lean/src docs/*.md
```

It tests every fenced `lean` block against the files listed in that note's "Files this note was written from" table. It prints, per note, how many blocks were checked, found verbatim, found only up to whitespace, not found, and acknowledged. A block that is not verbatim counts as acknowledged only if a line directly above it reads `*Not verbatim; see the correction dated YYYY-MM-DD below for the exact text.*` and the note has a `### Correction, YYYY-MM-DD` section with the same date. The checker runs its own self-test first and refuses to report if that fails.

**What exit 0 does not mean.** It means only that every fenced `lean` block is an exact quotation of a listed file, or is marked as not exact. It does not check paraphrases of statements in prose, inline code, the quoted text of the author's note, whether a block's file is the right one to cite, or whether any interpretation is correct. Those need a reader.

## Writing a layered reading (for writers)

`tools/readkit.py` gathers what a reader needs to write a layered reading of one Lean declaration, and checks the result. It uses only Python 3.12 and the files of this repository; it reads the atlas `pub` folder and the Lean source and never writes there.

```
python3 tools/readkit.py kit NAME --pub PUB --src SRC [--out DIR]
python3 tools/readkit.py check FILE.md --pub PUB
python3 tools/readkit.py doc NAME [NAME ...] --pub PUB
python3 tools/readkit.py --selftest
```

`kit` prints the statement, the proof with line numbers, the declarations the proof uses directly (with their doc-strings and full names) and the definitions it names, and writes a skeleton in the reading format to `DIR/NAME.md` (default `drafts/`; it never overwrites a file). Every free text of the skeleton is `TODO`. `check` runs `tools/check_layered_readings.py` on one reading and refuses while any `TODO` is left; a name that is not a star of the sky is only an advisory line, because the host build decides names. `doc` prints the doc-string of each name. The tool does not write the mathematics; every reading is still read whole by the other writer.

**Reserved letters.** Before opening a reading PR, run `python3 tools/reserved_scan.py READING.md --lean-repo /path/to/grh-lean` against a checkout containing the pinned Lean Git source. It scans code spans against `notation.json`, `New.Data`, and cited Lean files; an unresolved citation refuses rather than passing. `--allow` is a deliberate same-meaning review decision, never an inferred free use. `--notation-only` is an explicitly limited compatibility control, not the normal check. The tool is hand-run; it is not wired into CI. The three-place hand check remains required until separate per-letter output work lands.

**Scanner history control.** The private draft integration is optional. For the reproducible public-history control, first explicitly fetch the needed objects (for example, `git fetch origin refs/pull/542/head refs/pull/544/head 9baa4ef5ab1e9a0725550c5127b9314ca49e9435 dca875efd9eef3bbc04e83eade6e0e6992a319af 152f1c99b791603f23b4887c252d1fcefdc8ad59 ab79b07fedf128ea89aec13503a460575e875d20`), then run `python3 tools/test/test_reserved_scan.py --public-history-repo . --lean-repo /path/to/grh-lean`. It writes historical readings only to a temporary directory and makes no network request itself.

**Pull requests.** A pull request into `dev` names the issue it addresses with a line `Addresses at release: #N`. It never uses a closing word (close, fix, resolve and their forms) followed by an issue number, in its body, its title or its commit messages (a body may show an example inside backticks; a title and a commit message may not, because GitHub fires on those): `pr-checks` flags it, and refuses the PR once it is a required check. The release pull request closes the issue (`RELEASING.md` section 5).
