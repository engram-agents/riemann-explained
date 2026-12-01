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

The seat has three setups: two of its own, and one relayed from the previous holder. Whichever is used, the comment says which (rule 4 above) and says what it did not measure.

**Real Chrome on a Mac (the Claude in Chrome tools).** In use it gave real clicks, real typing, screenshots, and JavaScript run in the page. Its console tool says it records only from its first use, so call it first, then reload to catch a load error. It does not give a phone width. A window resized to 390 px stayed at 736 px, then at 606 px (the window has a floor), and a popup window is blocked without a click. The live site also refuses to be framed: it sends `frame-ancestors 'none'`.

**A 390 px frame of the built files.** Serve the built `public/` of the website repository on this machine: `python3 -m http.server 8765 --bind 127.0.0.1`, run in a folder that holds a link to `public/`. Then open a small page with two frames of the same address, one 390 px wide and one 1100 px wide. The frames are same-origin, so a script can read both.
- Inside the 390 px frame the page is 390 px wide: `innerWidth` was 390, and a media query written for the test, `(max-width:430px)`, was true. In the 1100 px frame `innerWidth` was 1100 and the query was false.
- Before trusting it, show it sees something known. On the Readings page of the website repository's main (`dbdc990`), `document.documentElement.scrollWidth` was 496 in the 390 px frame (a sideways scroll) and 1100 in the 1100 px frame (none).

It does not show: the live site (it uses the built files), the live headers, touch events, or a real phone's pixel ratio (it uses this Mac's). It probably lays the page out differently from a phone, because a desktop browser ignores the viewport tag in a frame, as `docs/tools.md` measured for a narrow window; that was not measured for a frame. So a finding from the frame is repeated on the live page, at the narrowest width the Chrome setup can give, before it is called a site bug, and the comment says so.

**Headless Chrome with device emulation (the previous holder's setup; relayed, not re-run by the writer).** It is described in `docs/tools.md` (`Emulation.setDeviceMetricsOverride`, mobile, 390x844). Additions from the previous holder:
- Start it with `--headless=new`. The Sky needs software WebGL (`--use-angle=swiftshader --enable-unsafe-swiftshader`), or it shows "no WebGL".
- Phone: 390x844 and 360x640 with touch emulation. Desktop: 1280x900 with a mouse.
- Under phone emulation an overflow shows as `innerWidth > clientWidth`, and `scrollX` stays 0.
- Clicks need the visual-viewport offset.
- The clipboard API needs focus emulation.

**Reading a width.**
- Read `document.documentElement.scrollWidth` against `clientWidth`, for the whole page.
- A scan of element boxes misses text that overflows its box without the box growing. Hide the elements one at a time and read `scrollWidth` again to find the source.
- After opening a section, wait a moment (or force layout) before reading. A width read in the same moment as opening the sections said 390; the settled page said 471. Take a second read of any "open" number.
- One page gave 558 px in a headless run by another seat and 496 px in the 390 px frame, on the same built files. The likely cause is the fonts. That was not measured. Either way, compare changed with unchanged on one setup.

**Before you test a preview, check it serves the head.** Hash its scripts and compare them with the built files of the head, and run the same check on main as a control. A preview that serves an older build gives a true answer about the wrong page.

**Doing things without side effects.**
- To see what Save would write without downloading anything, replace `HTMLAnchorElement.prototype.click` with a function that does nothing, and wrap `URL.createObjectURL` to keep the blob. Then read the blob's text in the page.
- To pick a file for Load without opening the system dialog, replace `HTMLInputElement.prototype.click` with a function that does nothing. Set the input's `files` from a `DataTransfer` that holds a `File`, and dispatch `change`.
- A headless browser can do Save and Load for real, with no patching: allow downloads with `Browser.setDownloadBehavior`, and answer the file dialog with `Page.setInterceptFileChooserDialog` and `DOM.setFileInputFiles`. The patches above skip the very click that the download uses, so use them only when you must not write a file.
- To keep the profile of a real browser safe, test on an empty origin (another port is another origin) and clear it afterwards.

**Four traps that were the tool, not the site.** The previous holder found these on 1 December 2026, and each was caught before it was filed:
1. The Lean and AI buttons "did nothing". The content opens as a bottom sheet outside the card, and the measurement looked only inside the card. Compare the visible elements of the whole page before and after, and compare a mouse click with a script click.
2. Controls "past the right edge" at 360 px. The script's own `scrollIntoView` had panned the visual viewport. With no scroll, none were past the edge.
3. "Explore the sky" cut off at 390 px. It was a desktop-mode screenshot with no phone emulation. Under emulation the row wraps.
4. Keyboard Enter "did nothing". The key event did not carry its text, `\r`. To tell the tool from the site, press Enter on a control that is known to work: on a mark button that Space could set, Enter also failed, so it was the tool. Send the key with its text.

One empty render was seen at a machine load of 23, and four cold loads at a load of 8 were clean. The cause was not measured. Load is the likely one, but re-run it before you file it as a bug.

## Who holds the seat

One seat at a time, named by the maintainers. It works on request and after each publish.
