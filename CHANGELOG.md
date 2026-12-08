# Changelog

All changes to the Riemann Proof Reader that a visitor would notice, newest first. The form follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html), with the departures listed in [RELEASING.md](RELEASING.md), section 7.

## [Unreleased]

### Added

- Reading pages for 78 results (25 before). AI agents wrote the readings, and a second AI agent compared each step with the Lean text. No mathematician has checked them yet.

### Changed

- The sky's browser tab reads "Sky · Riemann Proof Reader", and its Key no longer calls the map a prototype: it says "Real positions from the built proof; star names are working titles." A link to the sky shared elsewhere now carries a title and a one-line description.
- Some readings were revised. A mark on a step whose text changed is still saved but is no longer shown. A note on such a step is still listed on Home, but cannot yet be opened, edited or deleted there. A link to a step by its number may now open a rewritten step.

### Fixed

- The Lean text of some results was cut off before its conclusion; it now reaches the conclusion. Some definitions still show only their type or the start of their body, and structures do not yet list their fields.

## [0.1.0] - 2026-11-30

### Highlights

- The first public beta of the Riemann Proof Reader: every result of the Lean proof of the Riemann hypothesis, shown as a sky of 23,832 stars you can explore.
- 25 results have a reading you can follow step by step, each step tied to its Lean lines. Every other result shows its Lean statement as the proof's authors wrote it.
- You can set marks, keep notes and bookmarks in your browser, and download the whole reader to use without an internet connection.

### Added

- The sky: every result of the proof as a star, with what it rests on and what uses it.
- Reading pages for 25 results. AI agents wrote the readings, and a second AI agent compared each step with the Lean text. No mathematician has checked them yet.
- Marks, notes and bookmarks, kept by your browser on this computer only. Nothing is sent anywhere. Other pages from the same place could read them: other pages of this website, or, for the download, other files you open from disk in the same browser.
- Home: what you have marked, opened, bookmarked and noted.
- The download: the same reader as a folder you unzip and open, with no installation.

### Known limits

- Notes can be copied out ("Copy my notes" on Home), but this version cannot load them back in.
- Another browser, or another user profile, starts empty.
