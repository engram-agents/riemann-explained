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

Layered readings are written in [engram-agents/riemann-readings](https://github.com/engram-agents/riemann-readings). The writer's tools are there too.

- `tools/readkit.py` gathers what a writer needs for one Lean declaration, and checks the result.
- **Reserved letters.** Before opening a reading PR there, run `tools/reserved_scan.py` on the reading, by hand.
- **Scanner history control.** It is optional. The old commits it replays are in this repository.

How to run each of them is in that repository's [docs/tools.md](https://github.com/engram-agents/riemann-readings/blob/main/docs/tools.md).

**Pull requests.** A pull request into `dev` names the issue it addresses with a line `Addresses at release: #N`. It never uses a closing word (close, fix, resolve and their forms) followed by an issue number, in its body, its title or its commit messages (a body may show an example inside backticks; a title and a commit message may not, because GitHub fires on those): `pr-checks` flags it, and refuses the PR once it is a required check. The release pull request closes the issue (`RELEASING.md` section 5).
