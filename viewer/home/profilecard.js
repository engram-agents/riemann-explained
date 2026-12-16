/* ---- the Home card "Your marks and notes": its words, the page's own maps for the profile store, the digest behind "Changes since then", and what a save says it left out ----
   Pure functions: no storage is written, no page is touched. Built into Home between desk/marksview.js and home/home.js, so every name here is
   a name of Home's one script; home.js wires them to the page. */
const LAST_KEY = "rdesk.v1.lastsave";      // device bookkeeping (when a copy was last downloaded, and a digest of what it held), NOT a profile section

/* The three places a reader can be. Words ruled with the design; the privacy line under the buttons is the same in all three (it is in the template). */
const WHERE_WORDS = {
  hosted: "Your marks, notes and bookmarks are saved in this browser only. If its site data is cleared, you can lose them. Save a copy to a file so you can load it here or on another computer.",
  memory: "This browser can't keep your marks, notes and bookmarks. They last until you close this page. Save a copy to a file to keep them.",
  copy: "This copy keeps your marks, notes and bookmarks in this browser, for this copy only. Save a copy to a file so you can load it on the website or on another computer.",
};
const CHANGED_WORDS = " · Changes since then aren't in that file.";
/* Said at every save while the sky page keeps its own marks (sky.marks) and does not read the profile store. The sky-to-store change removes it. */
const SKY_LINE = "Marks you change on the sky map are not in this file yet.";

/* ---- the maps createProfileStore asks the page for (profilestore.js: nameOf, idOf, hashOf, refOf, anchorOf), built from the page's real data ----
   names are the star names in the PAGE spelling (the private prefix stripped), readings the page's list of readings ({ s, steps: [[key, hash64], ...] }),
   pin the proof commit the notes' anchors carry. The store's desk (recent, stopped) keys its entries by the page's statement id, and that is the page
   name of the star, so a name and an id are the same text; what the maps add is "is this a star of THIS page": anything else is unknown, and the store
   counts it instead of guessing. */
function pageMaps({ readings, names, pin, held }) {
  const known = new Set(Array.isArray(names) ? names : []), reading = new Map();
  for (const c of Array.isArray(readings) ? readings : []) { known.add(c.s); reading.set(c.s, c); }
  const isStar = (x) => typeof x === "string" && known.has(x);
  /* The file's stopped place has no pin: the pin is this device's own bookkeeping. When a load keeps the stored place (the file's is not newer: the merge gives the stored
     place back at its own time), the anchor asked for is the stored one, pin included, so the store sees the same record and writes nothing. held() answers the stored
     place and the time the load is about to write, or null. Anything else gets the page's own anchor. */
  const sameTime = (a, b) => typeof a === "string" && typeof b === "string" && Number.isFinite(Date.parse(a)) && Date.parse(a) === Date.parse(b);
  const heldAnchor = (star, anchor) => {
    const h = typeof held === "function" ? held() : null;
    if (!h || h.place === null || typeof h.place !== "object" || h.place.statement !== star || !sameTime(h.place.at, h.at)) return null;
    const a = h.place.step, b = anchor.step;
    /* the same step is the same first 12 characters of the text's hash (what the merge and the model carry), whatever key and language the stored place spells it with */
    const same = a === null || a === undefined ? b === null : b !== null && a && typeof a === "object" && typeof a.text_sha256 === "string" && a.text_sha256.slice(0, 12) === b.text_sha256.slice(0, 12);
    return same ? { statement: h.place.statement, pin: h.place.pin, step: a === undefined ? null : a } : null;
  };
  return {
    nameOf: (id) => (isStar(id) ? id : null),
    idOf: (name) => (isStar(name) ? name : null),
    /* a step reference is {lang, key}, with no statement to say whose step: nothing here can tell its hash, and the store never asks; unknown is the honest answer */
    hashOf: () => null,
    refOf: (step) => (step !== null && typeof step === "object" ? { lang: step.lang, key: step.key } : null),
    /* the anchor of a saved place (a star and, when there is one, the first 12 characters of a step's hash). A step that this page's reading does not
       hold, or a step of a result with no reading, has no anchor: null, and the store counts it. first_words is empty: the page's list holds hashes, not text. */
    anchorOf: (star, step) => {
      if (!isStar(star)) return null;
      if (step === null || step === undefined) { const whole = { statement: star, pin, step: null }; return heldAnchor(star, whole) || whole; }
      const c = reading.get(star);
      if (typeof step !== "string" || !c) return null;
      const found = c.steps.find(([, hash]) => typeof hash === "string" && hash.slice(0, 12) === step);
      if (!found) return null;
      const anchor = { statement: star, pin, step: { lang: "en", key: String(found[0]), text_sha256: found[1], first_words: "" } };
      return heldAnchor(star, anchor) || anchor;
    },
  };
}

/* ---- "Changes since then": a digest of what a file holds (the sections, the kept sections and the proof; never the time of the save) ---- */
function canonText(v) {
  if (v === undefined || v === null) return "null";
  if (typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canonText).join(",") + "]";
  return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canonText(v[k])).join(",") + "}";
}
/* two 32-bit lanes of a multiplicative hash and the length; deterministic, not cryptographic (a notice of change needs nothing more) */
function digestText(s) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0") + "-" + s.length;
}
function modelDigest(model) { return digestText(canonText({ sections: model.sections, kept: model.kept, proof: model.proof })); }

/* the record of the last download: { v: 1, at: an ISO time, digest: text }; anything else is no record */
function readLastSave(storage) {
  let o = null;
  try { o = JSON.parse(storage.getItem(LAST_KEY)); } catch (_e) { return null; }
  if (o === null || typeof o !== "object" || Array.isArray(o) || o.v !== 1) return null;
  if (typeof o.at !== "string" || !Number.isFinite(Date.parse(o.at)) || typeof o.digest !== "string" || o.digest === "") return null;
  return { at: o.at, digest: o.digest };
}

function timeAgo(iso, nowMs) {
  const d = nowMs - Date.parse(iso), n = (x, unit) => x + " " + unit + (x === 1 ? "" : "s") + " ago";
  if (!(d >= 60000)) return "just now";
  if (d < 3600000) return n(Math.floor(d / 60000), "minute");
  if (d < 86400000) return n(Math.floor(d / 3600000), "hour");
  return n(Math.floor(d / 86400000), "day");
}

/* ---- what a save says it left out (the words are ruled, 12-01): one line for each number above 0, nothing for 0 ----
   report is what toModel gives with the model: { unreadable, notPlaced, held }. */
/* "{n} part(s) saved by a newer version of this site": what the reader sees for a section this build does not know (the store calls it a kept section) */
const newerParts = (n) => n + (n === 1 ? " part" : " parts") + " saved by a newer version of this site";
function saveReportLines(report) {
  const r = report || {}, u = r.unreadable || {}, p = r.notPlaced || {}, h = r.held || {};
  const count = (x) => (Number.isInteger(x) && x > 0 ? x : 0);
  const be = (x) => (x === 1 ? "is" : "are");
  const kinds = (x, one) => x + " " + one + (x === 1 ? "" : "s");
  const lines = [];
  const held = Array.isArray(h.sections) ? h.sections.map((s) => String(s).slice(0, 64)) : [];
  if (held.length) lines.push(newerParts(held.length) + " stayed in this browser and " + be(held.length) + " not in this file: " + held.join(", ") + ".");
  if (h.proof === true) lines.push("The version note for the parts saved by a newer version of this site stays in this browser and is not in this file. Nothing you made is missing from it.");
  for (const [key, one] of [["marks", "mark"], ["bookmarks", "bookmark"], ["notes", "note"], ["maps", "map"]]) {
    const n = count(key === "maps" ? r.unreadableMaps : u[key]);
    if (n) lines.push(kinds(n, one) + " in this browser can't be read and " + be(n) + " not in this file.");
  }
  // the kept record counts the held sections and the held proof among its unreadable parts; they are said above, so only the rest is said here
  const rest = count(u.kept) - held.length - (h.proof === true ? 1 : 0);
  if (rest > 0) lines.push(newerParts(rest) + " in this browser can't be read and " + be(rest) + " not in this file.");
  if (count(u.unplacedSkyMarks)) lines.push("The sky marks from an older version that this browser holds can't be read and are not in this file.");
  if (count(u.opened)) lines.push("The list of recently opened results in this browser can't be read and is not in this file.");
  if (count(u.stopped)) lines.push("The place where you stopped reading can't be read and is not in this file.");
  const lostOpened = count(p.opened);
  if (lostOpened) lines.push(lostOpened + " recently opened " + (lostOpened === 1 ? "result" : "results") + " could not be matched to a star and " + be(lostOpened) + " not in this file.");
  if (count(p.stopped)) lines.push("The place where you stopped reading could not be matched to a star and is not in this file.");
  return lines;
}

/* ---- Load: the largest file read (the profile reader's own limit), the preview's words, and when two previews are the same ----
   The words are the design's; where a count of one needs the singular, the singular is ruled (12-01). */
const MAX_FILE = 10 * 1024 * 1024;
const NOT_TEXT = "That file is not a saved profile: it is not text.";
/* a file that reads as JSON but is not a profile: the profile reader's refusal codes for a JSON value that is not an object, an object with no "sections" and an object whose format marker is not ours say it in this one sentence. Not JSON, a byte-order mark, a newer format and the rest keep the reader's own words. */
const NOT_A_PROFILE = "That file is not a saved profile.";
const NOT_A_PROFILE_CODES = ["not-object", "no-sections", "wrong-format"];
const LOADED_WORDS = "Loaded. Nothing in this browser was deleted.";
const STALE_WORDS = "This browser changed since the first preview, so these numbers are new.";
/* the sentence about maps a load leaves out because the reader would have more than 50: the preview and the report after a load both say it with this one function
   (a count that is not a whole number above 0 says nothing) */
function overCapWords(count) {
  const k = Number.isInteger(count) && count > 0 ? count : 0;
  return k ? k + (k === 1 ? " map from the file was" : " maps from the file were") + " not loaded: you would have more than 50. Delete some maps here, then load again." : "";
}
/* counts is what mergeProfile gives with the model: the numbers the preview shows are add, update, unchanged, noteConflicts and markValueChanges */
function previewWords(counts, again) {
  const c = counts || {}, n = (x) => (Number.isInteger(x) && x > 0 ? x : 0);
  let s = "This will add " + n(c.add) + ", update " + n(c.update) + ", and leave " + n(c.unchanged) + " unchanged.";
  if (n(c.noteConflicts)) s += " For " + n(c.noteConflicts) + (n(c.noteConflicts) === 1 ? " note" : " notes") + " in conflict, both copies will be kept.";
  if (n(c.markValueChanges)) s += " " + n(c.markValueChanges) + (n(c.markValueChanges) === 1 ? " mark" : " marks") + " will take the newer value.";
  if (n(c.mapsAdded)) s += " Loading adds maps from the file. A map you deleted on this computer comes back if the file still has it.";
  if (n(c.mapsOverCap)) s += " " + overCapWords(c.mapsOverCap);
  if (again) s += " " + STALE_WORDS;
  return s + " Nothing has changed yet.";
}
/* Said after a load that added at least one mark. The sky page keeps its marks in sky.marks and does not read the profile store yet, so its map
   does not show what a load brought until the sky moves to the store; the line must go with that change (a cell ties it to the served sky script). */
const LOAD_AFTER_WORDS = "Marks from the file show on the reading pages now. The sky map will show them after its next update.";

/* ---- what a load says it left as it was (the words are ruled, 12-01): one line for each number above 0, nothing for 0 ----
   result is what store.apply gives when it succeeds. Most of these can only happen when the store holds something the merge could not see
   (a record that cannot be read, or something another tab wrote after the merge), so a clean load says none of them. */
function loadReportLines(result) {
  const r = result !== null && typeof result === "object" ? result : {};
  const newer = { ...(r.keptNewer && typeof r.keptNewer === "object" ? r.keptNewer : {}), maps: r.mapsKeptNewer }, skipped = { ...(r.skipped && typeof r.skipped === "object" ? r.skipped : {}), maps: r.mapsSkipped }, p = r.notPlaced && typeof r.notPlaced === "object" ? r.notPlaced : {};
  const count = (x) => (Number.isInteger(x) && x > 0 ? x : 0);
  const kinds = (n, one, many) => n + " " + (n === 1 ? one : many);
  const lines = [];
  const NOUNS = [["marks", "mark", "marks"], ["bookmarks", "bookmark", "bookmarks"], ["notes", "note", "notes"], ["maps", "map", "maps"], ["opened", "recently opened result", "recently opened results"]];
  for (const [key, one, many] of NOUNS) {
    const n = count(newer[key]);
    if (n) lines.push(kinds(n, one, many) + " in the file " + (n === 1 ? "was" : "were") + " not loaded because this browser already holds something newer.");
  }
  if (count(newer.stopped)) lines.push("The place where you stopped reading in the file was not loaded because this browser already holds a newer one.");
  for (const [key, one, many] of NOUNS.filter((k) => k[0] !== "opened")) {      // a stored list of opened results has its own sentence below
    const n = count(skipped[key]);
    if (n) lines.push(kinds(n, one, many) + " in this browser can't be read, so " + (n === 1 ? "it was left as it is" : "they were left as they are") + " and the file's copy was not loaded.");
  }
  if (count(skipped.opened)) lines.push("The list of recently opened results in this browser can't be read, so it was left as it is and the file's list was not loaded.");
  if (count(skipped.stopped)) lines.push("The place where you stopped reading can't be read in this browser, so it was left as it is and the file's place was not loaded.");
  if (r.keptUnreadable === true) lines.push("The parts saved by a newer version of this site that this browser holds can't be read, so they were left as they are.");
  const names = Array.isArray(r.keptNotWritten) ? r.keptNotWritten.map((s) => String(s).slice(0, 64)) : [];
  if (names.length) lines.push(newerParts(names.length) + " in the file " + (names.length === 1 ? "was" : "were") + " not added because this browser holds a different one under the same name: " + names.join(", ") + ".");
  const sky = count(r.unplacedSkyMarksSkipped);
  if (sky) lines.push(kinds(sky, "sky mark", "sky marks") + " from an older version in the file " + (sky === 1 ? "was" : "were") + " not loaded because this browser holds its own.");
  if (r.unplacedUnreadable === true) lines.push("The sky marks from an older version stored in this browser can't be read, so they were left as they are.");
  const lost = count(p.opened), twice = count(p.openedDuplicates), past = count(p.openedPastLimit);
  if (lost) lines.push(kinds(lost, "recently opened result", "recently opened results") + " in the file could not be matched to a star and " + (lost === 1 ? "was" : "were") + " not loaded.");
  if (twice) lines.push(kinds(twice, "recently opened result", "recently opened results") + " in the file repeated " + (twice === 1 ? "another and was" : "others and were") + " left out.");
  if (past) lines.push(kinds(past, "recently opened result", "recently opened results") + " in the file did not fit the list and " + (past === 1 ? "was" : "were") + " left out.");
  if (count(p.stopped)) lines.push("The place where you stopped reading, in the file, could not be matched to a star and was not loaded.");
  return lines;
}
/* ---- what the migrations of the older marks said (the words are ruled, 12-01; "could not" says what happened during this run, "can't" says the state of the browser): one line for each number above 0, nothing for 0 ----
   opens is { pageMigration, skyMigration }: the reports openMarks gave when this page opened the store. Said after every save and every load. */
const NOTE_WORDS = { stop: "The record of which earlier marks were already moved can't be read, so no earlier marks or sky marks were moved." };
function migrationLines(opens) {
  const o = opens !== null && typeof opens === "object" ? opens : {};
  const obj = (x) => (x !== null && typeof x === "object" ? x : {});
  const page = obj(o.pageMigration), sky = obj(o.skyMigration), count = (x) => (Number.isInteger(x) && x > 0 ? x : 0);
  const kinds = (n, one, many) => n + " " + (n === 1 ? one : many);
  const lines = [];
  // a failed run: an unreadable seen set stops BOTH migrations and is said once; any other failure says its own message, once
  if (page.code === "unreadable-seen" || sky.code === "unreadable-seen") lines.push(NOTE_WORDS.stop);
  for (const m of [page, sky]) if (m.ok === false && m.code !== "unreadable-seen" && typeof m.message === "string" && m.message !== "" && !lines.includes(m.message)) lines.push(m.message);
  const rec = (x) => obj(page[x]);
  if (rec("marks").recordUnreadable === true) lines.push("The marks record that an earlier version of this page kept can't be read, so none of its marks were moved.");
  if (rec("bookmarks").recordUnreadable === true) lines.push("The bookmarks record that an earlier version of this page kept can't be read, so none of its bookmarks were moved.");
  for (const [key, one, many] of [["marks", "mark", "marks"], ["bookmarks", "bookmark", "bookmarks"]]) {
    const n = count(rec(key).skipped);
    if (n) lines.push(kinds(n, one, many) + " from an earlier version of this page could not be moved because this version cannot keep " + (n === 1 ? "it." : "them."));
  }
  for (const [key, one, many] of [["marks", "mark", "marks"], ["bookmarks", "bookmark", "bookmarks"]]) {
    const n = count(rec(key).unreadableStored);
    if (n) lines.push(kinds(n, one, many) + " already stored in this browser can't be read, so the earlier " + (n === 1 ? one + " for it was" : many + " for them were") + " not moved.");
  }
  const kept = count(sky.notKept);
  if (kept) lines.push(kinds(kept, "sky mark", "sky marks") + " from an older version could not be kept and " + (kept === 1 ? "stays" : "stay") + " only in the sky map's own record.");
  if (sky.skyUnreadable === true) lines.push("The sky map's own record of marks can't be read, so its marks were not moved.");
  if (sky.waiting === true) lines.push("The sky marks from an older version have not been moved yet, because this page did not get the star list.");
  const put = count(sky.deferred);
  if (put) lines.push(kinds(put, "sky mark", "sky marks") + " from an older version " + (put === 1 ? "has" : "have") + " not been moved yet. This page tries again the next time it opens.");
  if (sky.mismatch === true) lines.push("The sky marks from an older version belong to a different version of the star list, so they were not moved.");
  const lost = count(page.notRecorded) + count(sky.notRecorded);
  if (lost) lines.push(kinds(lost, "change", "changes") + " could not be recorded in this browser, so marks or bookmarks you remove may come back the next time this page opens.");
  return lines;
}
/* ---- Home's own lines (words as given; the singular is ruled, 12-01) ---- */
const UNREADABLE_OPENED = "The list of recently opened results in this browser can't be read, so it was left as it is.";
const UNREADABLE_STOPPED = "The place where you stopped reading can't be read in this browser, so it was left as it is.";
/* the sky marks of an older version that the store holds but could not place: the unplaced record's entries whose star holds no mark now. An entry the sky never
   made a mark of ("in progress") is not a loss. A record of another build, or none named, cannot say which star an index was, so its entries count.
   section is the model's unplaced_sky_marks ({ node_order_sha256, marks: { index: word } }) or null; held is the set of stars that hold a mark. */
function unplacedCount(section, names, hash, held) {
  if (section === null || typeof section !== "object" || section.marks === null || typeof section.marks !== "object") return 0;
  const known = section.node_order_sha256 === hash && Array.isArray(names);
  let n = 0;
  for (const [index, word] of Object.entries(section.marks)) {
    if (word === "in progress") continue;
    if (known && held.has(names[Number(index)])) continue;
    n += 1;
  }
  return n;
}
const unplacedWords = (n) => n + " sky mark" + (n === 1 ? "" : "s") + " from an older version could not be placed.";
const shownCounts = (counts) => ["add", "update", "unchanged", "noteConflicts", "markValueChanges"].map((k) => (Number.isInteger(counts[k]) ? counts[k] : 0));
const sameCounts = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
