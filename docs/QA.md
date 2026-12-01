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

## Who holds the seat

One seat at a time, named by the maintainers. It works on request and after each publish.
