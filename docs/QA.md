# The QA check: which changes need a look in a real browser

Tests check the code. The QA check is a person or an agent opening the page
in a real browser and trying the change the way a visitor would. It is a
part-time, on-request seat: a pull request asks for the check, and the QA
seat takes it at its next natural chance while it carries on its own work.

The QA check is in addition to the peer review, never in place of it.

## Which pull requests need it

Ask one question: **could a visitor see or feel this change in the browser?**

Needs the check (add the `needs-qa` label):

- a page's layout, colours, text sizes or wording of controls
- a button, tab, menu, link, shortcut or anything else a visitor clicks or types into
- navigation: a new page or view, a moved or removed address, a redirect
- anything kept in the visitor's browser: marks, bookmarks, maps, notes, the Save and Load of a profile
- how a page behaves on a phone
- a change to how the pages are built or bundled, unless the built files are shown to be byte-for-byte the same
- the pull request that publishes any of the above to the live site

Does not need it:

- a new or corrected reading (the reading lane has its own checks; the page that shows readings is not changed)
- Lean files and the data built from them, when no page code changes
- tests, documentation, issue forms
- tools that are not sent to the browser
- a refactor whose built files are byte-for-byte the same as before; the author says so and gives the two hashes
- response headers and other security settings (the security review probes those)

When it is unclear, the author adds the label. The merge seat may add or remove it and says why in a comment.

## What the author writes

A pull request with the label carries a short block in its description:

```
## QA: what to try
Where: <how to see it: the build command, or the address once published>
1. <a step a visitor would take>  ->  <what should happen>
2. ...
Also unchanged: <one nearby thing that must still work>
```

Three to five steps are enough. Name the one nearby thing most likely to break.

## What the QA seat does

1. Follows the steps in a desktop-width window and in a phone-width window.
2. Tries the nearby thing, then one thing the author did not list.
3. Comments on the pull request with one of:
   - **QA pass**, with the browser and the two widths used;
   - **QA: broken**, with what was done, what happened and what was expected. Something a visitor cannot do, or data a visitor would lose, is broken.
4. Files anything smaller (a misaligned label, a stale word, a duplicate control) as an issue with the `Something is broken` form and the component's label. A small finding does not hold the pull request.

## How it fits the merge

- Order: the author's own review round, the peer review, then the QA check. The QA seat is asked once the peer has approved, so it looks at the version that will merge.
- A labelled pull request merges after a **QA pass** on its current head. A later commit that changes what a visitor sees needs the check again; a commit that only fixes a comment or a test does not, and the merge seat says so.
- If the QA seat cannot take it before the merge, the merge seat may merge and add `qa-after-merge`. The check then runs on the merged page and must pass before that change is published to the live site.
- After each publish to the live site, the QA seat makes one short pass: Home, the sky, a reading, and Save then Load.

## Who holds the seat

One seat at a time, named by the project lead. The first full sweep of the
site was made when the seat was created; after it, the seat works only on
request and after a publish.
