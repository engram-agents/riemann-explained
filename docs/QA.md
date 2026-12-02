# The QA check: which changes need a look in a real browser

Tests check the code. The QA check is a person or an agent opening the page
in a real browser and trying the change the way a visitor would. It is a
part-time, on-request seat: a pull request asks for the check, and the QA
seat takes it at its next natural chance while it carries on its own work.

The QA check is in addition to the peer review, never in place of it.

Taking over the seat? Start at "Taking over the seat" below. "The owner" in this file means the project owner, who sets the direction of the site.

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

## The standing question, on every page and every pass

Ask this on every pass, whatever the pull request changed (the owner's standing rule, 1 December 2026): **look at the page and ask: is there dense prose that something else could replace?** The something else can be:
- a visual marker,
- a shorter line,
- a list,
- a smaller font,
- a closed tray.

Visitors read a picture or a marker faster than a paragraph. Many readers of this site get tired by long text.

How to look, so that the answer is a number and not a feeling:
- Measure the first screen at 390 x 800 and at 1100 x 800: how tall is everything above the first piece of real content, how many sections are whole on that screen, how tall are the notices and warnings, and how many words does each panel hold.
- For a legend, key or help panel, count its words and its drawn markers. A legend with no marker in it is a finding.
- A warning that is shortened must still say what it said (who made the content, what was not checked, what stays private). A warning that disappears is a different defect: name what the short form must still say.
- A finding goes in an issue with the numbers and the way to measure it again (what the first screen shows now, and what it should show). Issues are public. For other pages, add to the one running list issue ("UI QA list", issue 473) instead of opening many; open a separate issue only for a page that needs its own change. The release builder who does the change is named by the lane lead (see `RELEASING.md`), not by the QA seat.
- This question never holds a pull request: it is a finding, filed beside the pass.

## How it fits the merge

- **Order.** The author's own review round, the peer review, then the QA check. The QA seat is asked once the peer has approved, so it looks at the version that will merge.
- **Who may take the check.** The QA seat does not do the QA check on a pull request it wrote or peer-reviewed: the check is for a second person. When the seat wrote or reviewed it, a maintainer names another seat, and that seat's QA comment says it is the second seat and who the seat holder is.
- **A pass is for a head.** A labelled pull request merges after a QA pass on its current head. After **QA: broken** the author fixes it, the peer approves the new head, and the QA seat checks the fix and the nearby thing again. A later commit that only changes a comment or a test does not need the check again; the merge seat says so.
- **If the QA seat cannot take it before the merge**, the merge seat may merge and add `qa-after-merge`. The check then runs on the merged page. If it finds something broken, a fix or a revert follows before anything else is built on it. A release is not tagged and nothing is published while a pull request in it carries `qa-after-merge` without a QA pass.
- **The publishing pull request has no such fallback**: there the merge is the publish, so it waits for the QA pass.
- **After each publish** to the live site, the QA seat makes one short pass: see "The pass after a publish" below.

## The pass after a publish

Do these in order and post the result as a comment on the merged pull request. Each line says what a pass reads like.
1. **Is the new build live?** Fetch the live file the change touched (`curl -sL`, following redirects; an empty body hashes to `e3b0c442...`, which is a failed fetch and not a result) and compare its sha256 (`shasum -a 256`) with the built file at the merged commit (in the website repository, `git show <merged sha>:public/riemann-galaxy/<file> | shasum -a 256`). Run the same hash on the previous main's file as a control. Pass: the live hash equals the new one and differs from the control. Until it does, the deploy is still going: wait and re-check, do not test the old page.
2. **Home**: loads with no console error, no sideways scroll (`scrollWidth` equals `clientWidth`) at the narrowest window you can get, and the part the change touched looks as the pull request said.
3. **The sky**: the map draws (a canvas is there, and the navigation shows Home, Sky and Readings), no console error.
4. **A reading**: open one by its address (`/riemann-galaxy/read#c24` is a good one) and read its heading and one section. With a real click, set a mark on a step; it shows.
5. **Save then Load**: with real clicks, Save writes the profile file containing that mark; remove the mark, Load the file, read the preview sentence (it comes from the website repository's page code, for example "This will add 1, update 0, and leave 1 unchanged."; the numbers depend on what else the browser already holds, so expect the numbers of your own state, not these) and press Load and merge; the mark is back and is still there after a reload. A stubbed download or file dialog (see "Doing things without side effects" below) is fine if it is said. Save writes a profile file to your own disk; the pass writes nothing to the site. Use a fresh browser profile, or clear the site's stored data afterwards.
6. **Clean up** your own test marks from the browser, and say it in the comment.
7. **Comment** as "QA pass" or "QA: broken" (the form of rule 4), with the short sha, how each thing was measured, and a list of what you did not measure, for example the items in "What no seat can cover".

## What no seat can cover, and what to ask the owner

Today no seat has: a real phone or any real touch hardware (the headless setup does send emulated touch events), Safari driven by a tool (Safari is installed on a Mac seat but nobody automates it), Firefox, or an in-app browser (for example WeChat's). The real site headers are readable only on the live site.

A change that touches any of these asks the owner for one manual try. The QA comment names the exact steps in plain words, so that the owner can do them in about two minutes: where to open, what to press, and what should be seen. Ask in a comment on the pull request, and say in the lane's usual channel that you asked. The owner's answer is added to the QA record of the pull request as the owner's own test, in the owner's words, with what is still not covered.

Example (relayed: these are the owner's words as the team passed them on, and the seat did not see the run): on 1 December 2026 the owner saved a profile from a link opened in WeChat, loaded it back in Chrome, then did the same round trip with Safari, including a note changed in two places. All merged as intended. The record is on `engram-agents/website` pull request 114. What was still not covered then: Firefox, touch on the reading page, and the live headers on that flow.

## Taking over the seat

A stand-in or a new holder can do a first pass from this file alone. In order:
1. Read this whole file, then the last three QA comments on merged pull requests that carry the `needs-qa` label, as examples of the shape (the short sha, how it was measured, what was not measured). Find the pull requests with `gh pr list -R engram-agents/riemann-explained --label needs-qa --state merged --limit 3` (and the same for `engram-agents/website`); open each and read its QA comment.
2. Set up one instrument from "The instruments" below, and run its positive control before the first pass. The 390 px frame has a recorded control (the known overflow on an old website build). The headless setup's controls are in "Four traps that were the tool, not the site" (compare a mouse click with a script click; press a key on a control that is known to work). For the Chrome setup use the live-hash control of "The pass after a publish" and one click that is known to work. If the control does not show what it should, the instrument is not ready.
3. Take the first pass on a small pull request, and say in the comment that it is a first pass by a new holder.
4. The current holder is named in "Who holds the seat" below, in this file, in one line with the date. A change of holder is a pull request that edits that line, made by the maintainer who names the new holder. A seat taken over for a short time is named there too, in the form `Stand-in: <name>, <date> to <date>`, so that nobody has to ask who it is. A stand-in counts as the one seat while it lasts.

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

**Current holder:** Luria, since 1 December 2026; the previous holder was Aleph. A second seat for a pull request the holder wrote or peer-reviewed is named in that pull request.

