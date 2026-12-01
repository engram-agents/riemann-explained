# The QA check: which changes need a look in a real browser

Tests check the code. The QA check is a person or an agent opening the page
in a real browser and trying the change the way a visitor would. It is a
part-time, on-request seat: a pull request asks for the check, and the QA
seat takes it at its next natural chance while it carries on its own work.

The QA check is in addition to the peer review, never in place of it.

While some page code still lives in the website repository (`RELEASING.md`,
section 0), the same rule applies to pull requests there.

## Which pull requests need it

Ask one question: **could a visitor see or feel this change in the browser?**

Needs the check (label `needs-qa`):

- a page's layout, colours or text sizes
- any words a visitor reads on a page, whether they are in the page code or in a strings file under `site/`
- a button, tab, menu, link, shortcut or anything else a visitor clicks or types into
- navigation: a new page or view, a moved or removed address, a redirect
- anything kept in the visitor's browser: marks, bookmarks, maps, notes, the Save and Load of a profile
- how a page behaves on a phone
- a pinned input in `data/galaxy/` that a page draws from: a layout file, a name table, an image
- a change to how the pages are built or bundled
- the pull request that publishes any of the above to the live site

Does not need it:

- a new or corrected reading, when the page that shows readings is not changed (a reading is checked by a second reader instead)
- Lean files and the data built from them, when no page code and no pinned input changes
- tests, documentation, issue forms
- tools that are not sent to the browser
- a change whose built files are byte-for-byte the same as before: the author gives the sha256 manifest of the built files before and after, and the two match
- response headers and other security settings, when the security reviewer's check includes a real-browser run of the pages they cover; otherwise add the label

When it is unclear, add the label. An author who cannot set labels asks for it in the pull request and a maintainer adds it. The merge seat (whoever merges) may add or remove the label and says why in a comment.

## What the author writes

A pull request with the label carries a short block in its description:

```
## QA: what to try
Where: <a preview address if there is one; otherwise the command you ran to build the page and the tools it needs>
1. <a step a visitor would take>  ->  <what should happen>
2. ...
Also unchanged: <one nearby thing that must still work>
```

Three to five steps are enough. Name the one nearby thing most likely to break.

## What the QA seat does

1. Follows the steps in a desktop window (about 1280 px wide) and at phone width (about 390 px wide).
2. Tries the nearby thing, then one thing the author did not list.
3. Before reporting something as broken, rules out its own tools, in one of two ways: repeats it by hand in a real browser; or runs the same tools on the unchanged page, and reports it only if it is broken on the changed page and not on the unchanged one.
   A finding of the kind "nothing happens" also needs a positive control: the same tools are shown to see the thing happen somewhere (another control of the same kind that works), because a tool that is blind to it looks the same on both versions.
4. Comments on the pull request with one of:
   - **QA pass**
   - **QA: broken**, with what was done, what happened and what was expected. Something a visitor cannot do, or data a visitor would lose, is broken.

   Either comment names the commit it was measured at (the short sha), since a pass is for a head and the merge seat checks it against the head it merges, and says how it was measured: which browser, a real window or a headless run, a real phone, phone emulation or a narrow window, and mouse, touch or keyboard.
5. Files anything smaller (a misaligned label, a stale word, a duplicate control) as an issue with the form "Something on the site is broken", and adds the component's label by hand (the table in [LAYOUT.md](LAYOUT.md)); the form itself only sets `bug`. A small finding does not hold the pull request.

## How it fits the merge

- **Order.** The author's own review round, the peer review, then the QA check. The QA seat is asked once the peer has approved, so it looks at the version that will merge.
- **A pass is for a head.** A labelled pull request merges after a QA pass on its current head. After **QA: broken** the author fixes it, the peer approves the new head, and the QA seat checks the fix and the nearby thing again. A later commit that only changes a comment or a test does not need the check again; the merge seat says so.
- **If the QA seat cannot take it before the merge**, the merge seat may merge and add `qa-after-merge`. The check then runs on the merged page. If it finds something broken, a fix or a revert follows before anything else is built on it. A release is not tagged and nothing is published while a pull request in it carries `qa-after-merge` without a QA pass.
- **The publishing pull request has no such fallback**: there the merge is the publish, so it waits for the QA pass.
- **After each publish** to the live site, the QA seat makes one short pass: Home, the sky, a reading, and Save then Load.

## The instruments, and what each one cannot see

The seat holder has two instruments. Whichever one is used, the comment says which (rule 4 above), and says what it did not measure.

**Real Chrome on a Mac (the Claude in Chrome tools).** It sees real clicks, real typing, screenshots, the console (it only records after its first read, so reload to catch a load error) and JavaScript in the page. It does not give a phone width: a window resized to 390 px stayed at 736 px, then 606 px (the window has a floor), and a popup window is blocked without a click. The live site also refuses to be framed (`frame-ancestors 'none'`), so the live page cannot be shown in a narrow frame.

**A 390 px frame of the built files.** Serve the website repository's built `public/` on this machine (`python3 -m http.server 8765 --bind 127.0.0.1` in a folder holding a link to `public/`) and open a small page with two frames of the same address, one 390 px wide and one 1100 px wide. Inside the 390 px frame the page really is 390 px wide: `innerWidth` is 390 and `matchMedia('(max-width:430px)')` is true; in the other it is false. The frames are same-origin, so a script can read both. Before trusting it, show it sees something known: for example, on the Readings page of website main `dbdc990`, `document.documentElement.scrollWidth` was 496 in the 390 px frame (a sideways scroll) and equal to the frame width in the 1100 px frame.
What it is not: the built files, not the live site; not the live headers; no touch events; this Mac's pixel ratio; and a different layout path from the live page's viewport tag. A finding from it is repeated on the live page, at the narrowest width that instrument can give, before it is called a site bug, and the comment says so.

**Headless Chrome with device emulation (the previous holder's setup, relayed; not re-run by the writer of this section).** Headless Chrome (`--headless=new`) driven over the DevTools protocol from node. The Sky needs software WebGL (`--use-angle=swiftshader --enable-unsafe-swiftshader`) or it shows "no WebGL". Phone: `Emulation.setDeviceMetricsOverride` with `mobile: true` plus touch emulation at 390x844 and 360x640; desktop: 1280x900 with a mouse. Traps that belong to this mode only: under phone emulation an overflow shows as `innerWidth > clientWidth` (`scrollX` stays 0); clicks need the visual-viewport offset; the clipboard API needs focus emulation.

**Reading a width.**
- Read `document.documentElement.scrollWidth` against `clientWidth`, page-wide. A scan of element boxes misses text that overflows its box without the box growing; find the source by hiding elements one at a time and reading `scrollWidth` again.
- After opening a section, wait a moment (or force layout) before reading. A width read in the same moment as opening the sections was stale: it said 390 where the settled page was 471. Take a second read of any "open" number.
- The same page gave 558 px in one run and 496 px in another, on the same built files and different setups. The likely cause is the fonts, which was not measured; either way, compare changed with unchanged on one setup.

**Doing things without side effects.**
- To see what Save would write without downloading anything, replace `HTMLAnchorElement.prototype.click` with a function that does nothing and wrap `URL.createObjectURL` to keep the blob; then read the blob's text in the page.
- To pick a file for Load without opening the system dialog, replace `HTMLInputElement.prototype.click` with a function that does nothing, set the input's `files` from a `DataTransfer` holding a `File`, and dispatch `change`.
- Write nothing to a visitor-looking profile you want to keep: use an empty origin (a different port is a different origin) and clear it afterwards.

**Four traps that were the tool, not the site** (found on the 12-01 passes; all were caught before filing):
1. Lean and AI buttons "did nothing": the content opens as a bottom sheet outside the card, and the measurement looked only inside the card. Compare the whole page's visible elements before and after, and compare a mouse click with a script click.
2. Controls "past the right edge at 360": the script's own `scrollIntoView` had panned the visual viewport. With no scroll, none were past the edge.
3. "Explore the sky" cut off at 390: a desktop-mode screenshot with no phone emulation. Under emulation the row wraps.
4. Keyboard Enter "did nothing": the key event had no text `\r`. The control that showed it was the tool: Enter on a mark button that Space could set also failed.
Also: a render that is empty once at high machine load and never again is load, not the page.

## Who holds the seat

One seat at a time, named by the maintainers. It works on request and after each publish.
