/* profilestore.js, PART D2: the bridge between the browser store (marks, bookmarks, notes, recent, stopped) and the profile model of profile.js.
   A plain ES module: no page, no network, no clock. It touches only the storage object it is GIVEN, and only the keys of the marks, bookmarks, notes, recent, stopped, one kept-sections key, one unplaced-sky-marks key and one scratch probe key.
   The unplaced-sky-marks record (rdesk.v1.unplaced_sky_marks) is judged by the profile reader's own rules and written only when the store holds no record with marks (an empty record carries nothing to protect and is replaced): the STORE WINS, and a record that cannot be read is never overwritten.
   createProfileStore({ storage, maps }) -> { toModel(), apply(model) }. The page's own maps (nameOf, idOf, hashOf, refOf, anchorOf) are passed in; this module never builds them.
   A call to a map that throws, or answers something unusable, means "unknown": the item is counted in notPlaced, never thrown and never dropped from the store.
   THE MAPS (star maps v1.3, section 5): one key per map, rdesk.v1.map.<id>, read into the model's maps section (present only when there is a map). A key that holds no valid map, as the profile reader judges it, is counted in report.unreadableMaps and never changed. apply writes the model's maps back as those keys, one verified write each, and judges each against the stored one like merge does (the later updated stays; at the same instant the lower canonical text of [stars, name]); the answers are result.mapsWritten, result.mapsSkipped (a stored key it cannot read, left as it is) and result.mapsKeptNewer, apart from written, skipped and keptNewer, whose keys are fixed. Cells: test/maps_store.test.mjs.
   apply plans first, then probes for room with one scratch key (always removed), then writes through the put-APIs. The plan removes no key (recent and stopped are replaced whole; recent is cut to 20). A write of the kept or the unplaced-sky-marks record that does not stick is undone: the old bytes are put back, and the key is removed when it had none or when they will not go back. The contract and its cells live in test/profilestore.test.mjs.
   APPLY NEVER REPLACES A STORED VALUE THIS BUILD CAN READ WITH AN OLDER ONE. A stored stopped place or recent list that privatenotes.js cannot read is "unreadable", not absent, here and in the pages' own writes (the rule for a note): apply plans nothing for that part, leaves its bytes as they are and counts it in result.skipped.opened / result.skipped.stopped (when the model carries something for it); toModel counts it in report.unreadable.opened / .stopped and returns the rest. Cells: test/profilestore_unreadable.test.mjs. A load is previewed for a person, so another tab may write after toModel; apply judges each item against the store as it reads it while planning, with the times compared as merge compares them (compareTimes). Left as it is stored: a mark with a strictly later time, or at the same instant a more doubtful word; a note whose text or anchor differs and whose time is the same or later (with the same text and anchor, a later one); a bookmark added earlier; a stopped place with a strictly later time; an opened entry, with its step, that is strictly later than the model's for that statement. result.keptNewer = { marks, bookmarks, notes, opened, stopped } counts them; nothing is planned for them. NOT COVERED: what another tab REMOVED is written back (there are no removal records). The unplaced-sky-marks record and the kept record keep their own rules, both told in this comment; this build has no setting to store. Cells: test/profilestore_newer.test.mjs.
   THE KEPT RECORD: NOTHING IN IT IS DELETED BY A LOAD (a later build may have left what this one cannot use). Cells: test/profilestore_kept.test.mjs.
   toModel judges the stored entries one by one, in stored order: an entry is carried when the writer accepts the rest of the store, the proof if it was carried, the entries carried so far and this one; otherwise it is held back. (When the writer accepts everything together, everything is carried without that pass.) The proof is judged first, beside the rest of the store alone. What is held stays in storage and is left out of the model (so out of a file saved from it); report.unreadable.kept counts it and report.held = { sections: [names], proof } says which. When the rest of the store cannot be written by itself, toModel refuses.
   apply only ADDS to a stored record that parses, and judges nothing about it: the stored text stays as it is, except that model entries whose name is not stored are put at the end of its list, and the model's proof goes in when none is stored (a proof with an empty text is never written). Under a stored name the stored entry wins; result.keptNotWritten names the model entries left unwritten whose text differs. With nothing to add the key is not rewritten.
   A record that does not parse, or has the wrong shape, is never overwritten: a plan that would write the kept part is refused with "unreadable-kept" before anything is written, and any other plan goes on and answers keptUnreadable.
   When this build's version of a section it reads moves up (or it starts to read a new name; local_readings, which is never read, aside), a stored entry of that name that the build now understands will be held back, so the first version bump needs code that moves it into the live section. */
import { createMarks, isAddress, MARK_PREFIX, BM_PREFIX } from "./marks.js";
import { createDesk, checkAnchor, NOTE_PREFIX, RECENT_KEY, STOPPED_KEY, RECENT_MAX } from "./privatenotes.js";
import { writeProfile, readProfile, compareTimes, MARK_WORDS, MESSAGES } from "./profile.js";

const KEPT_KEY = "rdesk.v1.profile.kept";
const UNPLACED_KEY = "rdesk.v1.unplaced_sky_marks";
const UNPLACED_MAX_BYTES = 262144;
const PROBE_KEY = "rdesk.v1.profile.probe";
/* one key per map; the same prefix as maps.js (this module may import only marks.js, privatenotes.js and profile.js, so it is written here and a cell holds the two equal) */
const MAP_PREFIX = "rdesk.v1.map.";
const MAP_NAMES = ["nameOf", "idOf", "hashOf", "refOf", "anchorOf"];
const DRY_SAVED = "2026-01-01T00:00:00.000Z";
const TOO_BIG = "This browser does not have room for this profile, so nothing was loaded. Delete some notes here and try again, or load the file in a different browser.";
const NOT_SAVED = "The browser did not keep what was written, so nothing was saved.";

const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const isStr = (x) => typeof x === "string" && x.length > 0;
const isQuota = (e) => !!e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014);
const refuse = (code, message) => ({ ok: false, code, message: message || MESSAGES[code] || code });
const codeOf = (e, fallback) => (e && typeof e.code === "string" ? e.code : fallback);
const messageOf = (e) => (e && typeof e.message === "string" ? e.message : "");
const isStar = (s) => isAddress(s) && !s.includes("~");
const HASH12 = /^[0-9a-f]{12}$/;

function utf8Length(s) { return new TextEncoder().encode(s).length; }
/* a text with the keys of every object in sorted order: two records with the same data compare equal whatever their key order */
function canon(v, depth = 0) {
  if (depth > 32) throw new Error("too deep");
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map((x) => canon(x, depth + 1)).join(",") + "]";
  return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canon(v[k], depth + 1)).join(",") + "}";
}
function sameData(storedText, value) {
  if (storedText === null || storedText === undefined) return false;
  try { return canon(JSON.parse(storedText)) === canon(value); } catch (_e) { return false; }
}

/* ---- growing a stored kept record without respelling it. The text given has passed JSON.parse, so these only find places in valid JSON. ---- */
const JSON_SPACE = " \t\n\r";
const skipSpace = (t, i) => { while (i < t.length && JSON_SPACE.includes(t[i])) i += 1; return i; };
/* i is at an opening quote; the index just after the closing one */
function stringEnd(t, i) {
  for (i += 1; t[i] !== '"'; i += 1) if (t[i] === "\\") i += 1;
  return i + 1;
}
/* i is at the first character of a value; the index just after it */
function valueEnd(t, i) {
  if (t[i] === '"') return stringEnd(t, i);
  if (t[i] !== "{" && t[i] !== "[") { while (i < t.length && !(JSON_SPACE + ",}]").includes(t[i])) i += 1; return i; }
  let depth = 0;
  do {
    if (t[i] === '"') { i = stringEnd(t, i); continue; }
    if (t[i] === "{" || t[i] === "[") depth += 1;
    else if (t[i] === "}" || t[i] === "]") depth -= 1;
    i += 1;
  } while (depth > 0);
  return i;
}
/* the record's own text with the entries put at the end of its "kept" list (which holds `count` now) and, when proof is given, the proof put where "proof" stands, or added as the last member. Of a repeated member the last counts, as for JSON.parse. */
function grownRecord(text, count, entries, proof) {
  const at = new Map();
  let i = skipSpace(text, skipSpace(text, 0) + 1);
  while (text[i] !== "}") {
    const nameEnd = stringEnd(text, i);
    const start = skipSpace(text, skipSpace(text, nameEnd) + 1);
    const end = valueEnd(text, start);
    at.set(JSON.parse(text.slice(i, nameEnd)), { start, end });
    i = skipSpace(text, end);
    if (text[i] === ",") i = skipSpace(text, i + 1);
  }
  const edits = [];   // { start, end, put }
  if (entries.length > 0) {
    const close = at.get("kept").end - 1;
    edits.push({ start: close, end: close, put: (count > 0 ? "," : "") + entries.map((e) => JSON.stringify(e)).join(",") });
  }
  if (proof !== null) {
    const had = at.get("proof");
    edits.push(had ? { start: had.start, end: had.end, put: JSON.stringify(proof) } : { start: i, end: i, put: ',"proof":' + JSON.stringify(proof) });
  }
  /* from the back, so that the earlier places stay where they are */
  edits.sort((a, b) => b.start - a.start);
  let out = text;
  for (const e of edits) out = out.slice(0, e.start) + e.put + out.slice(e.end);
  return out;
}

export function createProfileStore(options) {
  if (!isObj(options)) throw new TypeError("createProfileStore needs an options object");
  const storage = options.storage || null;
  const maps = options.maps;
  if (!isObj(maps)) throw new TypeError("createProfileStore needs maps");
  for (const n of MAP_NAMES) if (typeof maps[n] !== "function") throw new TypeError("maps." + n + " must be a function");
  const mapFns = {};
  for (const n of MAP_NAMES) mapFns[n] = maps[n];

  /* every map call is guarded: a throw is "unknown" */
  const ask = (name, ...args) => { try { return mapFns[name](...args); } catch (_e) { return null; } };
  const nameOf = (id) => { const r = ask("nameOf", id); return isStar(r) ? r : null; };
  const idOf = (name) => { const r = ask("idOf", name); return isStr(r) ? r : null; };
  const hashOf = (ref) => { const r = ask("hashOf", ref); return typeof r === "string" && HASH12.test(r) ? r : null; };

  const marks = createMarks({ storage });
  const desk = createDesk({ storage });

  /* the kept-sections record: { state: "none" | "ok" | "bad", kept, proof, raw } */
  function readKept() {
    let raw;
    try { raw = storage.getItem(KEPT_KEY); } catch (_e) { const e = new Error("reading failed"); e.code = "storage-unavailable"; throw e; }
    if (raw === null || raw === undefined) return { state: "none", kept: [], proof: null, raw: null };
    const bad = { state: "bad", kept: [], proof: null, raw };
    try {
      const o = JSON.parse(raw);
      if (!isObj(o) || o.v !== 1 || !Array.isArray(o.kept)) return bad;
      let proof = null;
      if (o.proof !== undefined && o.proof !== null) {
        if (!isObj(o.proof) || !isStr(o.proof.repo) || !isStr(o.proof.commit)) return bad;
        proof = { repo: o.proof.repo, commit: o.proof.commit };
      }
      const kept = [];
      for (const k of o.kept) {
        if (!isObj(k) || typeof k.name !== "string" || typeof k.reason !== "string" || typeof k.raw !== "string") return bad;
        JSON.parse(k.raw);
        kept.push({ name: k.name, reason: k.reason, raw: k.raw, bytes: utf8Length(k.raw) });
      }
      return { state: "ok", kept, proof, raw };
    } catch (_e) { return bad; }
  }

  /* the unplaced-sky-marks record: { state: "none" | "ok" | "bad", sec (the record as read, null when it has no marks), raw }; judged by readProfile as the section of a minimal profile text */
  function readUnplaced() {
    let raw;
    try { raw = storage.getItem(UNPLACED_KEY); } catch (_e) { const e = new Error("reading failed"); e.code = "storage-unavailable"; throw e; }
    if (raw === null || raw === undefined) return { state: "none", sec: null, raw: null };
    const bad = { state: "bad", sec: null, raw };
    try {
      const o = JSON.parse(raw);
      if (!isObj(o) || o.v !== 1) return bad;
      /* the byte cap counts the whole stored text, whitespace around the record included (the reader would measure only the member) */
      if (new TextEncoder().encode(raw).length > UNPLACED_MAX_BYTES) return bad;
      const empty = '{"v":1,"items":[]}';
      const r = readProfile('{"format":"rdesk-profile","v":1,"saved":"2026-01-01T00:00:00.000Z","sections":{"marks":' + empty + ',"notes":' + empty + ',"bookmarks":' + empty + ',"opened":' + empty + ',"settings":{"v":1,"values":{}},"unplaced_sky_marks":' + raw + "}}");
      if (!r.ok || r.profile.unreadable.length > 0) return bad;
      return { state: "ok", sec: r.profile.sections.unplaced_sky_marks || null, raw };
    } catch (_e) { return bad; }
  }
  /* the map a stored text holds for this id, judged by the profile reader as a one-map section; null when it is not a valid map or the reader would drop anything of it */
  function parseMap(raw, id) {
    let o;
    try { o = JSON.parse(raw); } catch (_e) { return null; }
    if (!isObj(o) || o.v !== 1 || o.id !== id) return null;
    const { v: _v, ...rest } = o;
    let text;
    try { text = '{"format":"rdesk-profile","v":1,"saved":"2026-01-01T00:00:00.000Z","sections":{"maps":{"v":1,"maps":[' + JSON.stringify(rest) + "]}}}"; } catch (_e) { return null; }
    const r = readProfile(text);
    if (!r.ok || r.report.unreadable !== 0 || r.report.dropped.fields !== 0 || !r.profile.sections.maps || r.profile.sections.maps.maps.length !== 1) return null;
    return r.profile.sections.maps.maps[0];
  }
  /* every rdesk.v1.map.* key: { items (valid maps, in id order), unreadable (keys that hold no valid map) } */
  function readMaps() {
    const keys = [];
    try {
      const n = storage.length;
      for (let i = 0; i < n; i++) { const k = storage.key(i); if (typeof k === "string" && k.startsWith(MAP_PREFIX)) keys.push(k); }
    } catch (_e) { const e = new Error("listing failed"); e.code = "storage-unavailable"; throw e; }
    const items = [];
    let unreadable = 0;
    for (const key of keys) {
      const raw = storage.getItem(key);
      if (raw === null || raw === undefined) continue;
      const m = parseMap(raw, key.slice(MAP_PREFIX.length));
      if (m === null) unreadable += 1; else items.push(m);
    }
    items.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    return { items, unreadable };
  }
  const unplacedText = (sec) => JSON.stringify({ v: sec.v, node_order_sha256: sec.node_order_sha256, marks: sec.marks });

  /* every part of the store EXCEPT the kept record, as model sections, with the counts of what could not be read or placed */
  function readOwn() {
    const unreadable = { marks: 0, bookmarks: 0, notes: 0, kept: 0, unplacedSkyMarks: 0, opened: 0, stopped: 0 };
    const notPlaced = { opened: 0, openedDuplicates: 0, openedPastLimit: 0, stopped: 0 };
    const lm = marks.listMarks();
    unreadable.marks = lm.unreadable;
    const markItems = [];
    for (const m of lm.marks) {
      const i = m.address.lastIndexOf("~");
      const star = i < 0 ? m.address : m.address.slice(0, i);
      markItems.push({ star, step: i < 0 ? null : m.address.slice(i + 1), mark: m.state === "unsure" ? "not sure" : m.state, updated: m.updated });
    }
    const lb = marks.listBookmarks();
    unreadable.bookmarks = lb.unreadable;
    const bookmarkItems = lb.bookmarks.map((b) => ({ star: b.address, added: b.created }));
    const ln = desk.listNotes();
    unreadable.notes = ln.unreadable;

    if (desk.recentState().state === "unreadable") unreadable.opened = 1;
    if (desk.stoppedState().state === "unreadable") unreadable.stopped = 1;
    const stored = desk.recent().slice().sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    const openedItems = [];
    const seen = new Set();
    for (const e of stored) {
      const name = nameOf(e.statement);
      if (name === null) { notPlaced.opened += 1; continue; }
      if (seen.has(name)) { notPlaced.openedDuplicates += 1; continue; }
      if (openedItems.length >= RECENT_MAX) { notPlaced.openedPastLimit += 1; continue; }
      seen.add(name);
      openedItems.push({ star: name, last: e.at });
    }
    let stopped = null;
    const st = desk.stopped();
    if (st) {
      const name = nameOf(st.statement);
      if (name === null) notPlaced.stopped += 1;
      else stopped = { v: 1, star: name, step: st.step && typeof st.step.text_sha256 === "string" ? st.step.text_sha256.slice(0, 12) : null, at: st.at };
    }
    const u = readUnplaced();
    if (u.state === "bad") unreadable.unplacedSkyMarks = 1;
    const storedMaps = readMaps();
    const sections = { marks: { v: 1, items: markItems }, notes: { v: 1, items: ln.notes }, bookmarks: { v: 1, items: bookmarkItems }, opened: { v: 1, items: openedItems }, stopped, settings: { v: 1, values: {} }, unplaced_sky_marks: u.sec };
    /* the maps section exists in a model only when there is a map */
    if (storedMaps.items.length > 0) sections.maps = { v: 1, maps: storedMaps.items };
    return { sections, unreadable, notPlaced, unreadableMaps: storedMaps.unreadable };
  }

  const modelOf = (sections, kept, proof) => ({ v: 1, saved: null, written_by: "", proof, sections, kept, order: [], unreadable: [] });
  const writable = (model) => writeProfile(model, { saved: DRY_SAVED }).ok;

  /* what of a readable kept record goes into the model beside the rest of the store (own): { kept, proof, held: { sections, proof } } (see the header) */
  function carry(own, k) {
    const held = { sections: [], proof: false };
    /* the usual case, in one trial: when the writer accepts everything together, everything is carried */
    if (writable(modelOf(own, k.kept, k.proof))) return { kept: k.kept, proof: k.proof, held };
    const proof = k.proof !== null && writable(modelOf(own, [], k.proof)) ? k.proof : null;
    held.proof = k.proof !== null && proof === null;
    const kept = [];
    for (const e of k.kept) {
      if (writable(modelOf(own, [...kept, e], proof))) kept.push(e);
      else held.sections.push(e.name);
    }
    return { kept, proof, held };
  }

  function toModel() {
    if (!storage) return refuse("storage-unavailable", "This browser is not letting the page keep marks or notes, so nothing could be read.");
    try {
      const { sections, unreadable, notPlaced, unreadableMaps } = readOwn();
      const k = readKept();
      const c = carry(sections, k);
      /* what is held is never blamed for a rest of the store that cannot be written: then this refuses */
      const model = modelOf(sections, c.kept, c.proof);
      if (!writable(model)) return refuse("bad-model");
      unreadable.kept = k.state === "bad" ? 1 : c.held.sections.length + (c.held.proof ? 1 : 0);
      return { ok: true, model, report: { unreadable, notPlaced, held: c.held, unreadableMaps } };
    } catch (e) {
      const c = codeOf(e, "bad-model");
      return refuse(c === "storage-unavailable" ? c : "bad-model", messageOf(e) || undefined);
    }
  }

  /* a verified write with an undo, for the kept key */
  function verifiedWrite(key, text) {
    let prev = null;
    try { prev = storage.getItem(key); } catch (_e) { const e = new Error("reading failed"); e.code = "storage-unavailable"; throw e; }
    try { storage.setItem(key, text); } catch (err) {
      const e = new Error(isQuota(err) ? "The browser's storage for this page is full." : "This browser is not letting the page keep what was written.");
      e.code = isQuota(err) ? "storage-full" : "storage-unavailable";
      throw e;
    }
    let back = null;
    try { back = storage.getItem(key); } catch (_e) { back = null; }
    if (back === text) return;
    try {
      if (prev === null || prev === undefined) storage.removeItem(key);
      else { storage.setItem(key, prev); if (storage.getItem(key) !== prev) storage.removeItem(key); }
    } catch (_e) { try { storage.removeItem(key); } catch (_e2) { /* nothing more can be done */ } }
    const e = new Error(NOT_SAVED);
    e.code = "not-saved";
    throw e;
  }

  const readRaw = (key) => { const v = storage.getItem(key); return v === undefined ? null : v; };

  function apply(model) {
    if (!storage) return refuse("storage-unavailable", "This browser is not letting the page keep marks or notes, so nothing was loaded.");
    try {
      /* the writer does not look at a kept entry's reason, but a stored entry without one makes the whole record unreadable */
      if (!isObj(model) || !writeProfile(model, { saved: DRY_SAVED, writtenBy: "x".repeat(80) }).ok || !model.kept.every((k) => typeof k.reason === "string")) return refuse("bad-model");
      const kept0 = readKept();
      const sec = model.sections;
      const notPlaced = { opened: 0, openedDuplicates: 0, openedPastLimit: 0, stopped: 0 };
      const skipped = { marks: 0, bookmarks: 0, notes: 0, opened: 0, stopped: 0 };   /* stored records that cannot be read: left as they are, counted */
      const keptNewer = { marks: 0, bookmarks: 0, notes: 0, opened: 0, stopped: 0 };   /* stored items left as they are because the model's would be older */

      /* ---- PLAN: for each part the puts that would change storage, in apply order ---- */
      const plan = [];   // { part, key, text, run }
      for (const m of sec.marks.items) {
        const address = m.step === null ? m.star : m.star + "~" + m.step;
        const state = m.mark === "not sure" ? "unsure" : m.mark;
        const rec = { v: 1, at: address, state, updated: m.updated };
        const key = MARK_PREFIX + address;
        const have = marks.markState(address);
        if (have === "unreadable") { skipped.marks += 1; continue; }
        if (have !== "none") {
          const old = JSON.parse(readRaw(key));
          const c = compareTimes(old.updated, m.updated);
          if (c > 0 || (c === 0 && MARK_WORDS.indexOf(old.state === "unsure" ? "not sure" : old.state) > MARK_WORDS.indexOf(m.mark))) { keptNewer.marks += 1; continue; }
        }
        if (!sameData(readRaw(key), rec)) plan.push({ part: "marks", key, text: JSON.stringify(rec), run: () => marks.putMark(address, state, m.updated) });
      }
      for (const b of sec.bookmarks.items) {
        const rec = { v: 1, at: b.star, created: b.added };
        const key = BM_PREFIX + b.star;
        const have = marks.bookmarkState(b.star);
        if (have === "unreadable") { skipped.bookmarks += 1; continue; }
        if (have === "set" && compareTimes(JSON.parse(readRaw(key)).created, b.added) < 0) { keptNewer.bookmarks += 1; continue; }
        if (!sameData(readRaw(key), rec)) plan.push({ part: "bookmarks", key, text: JSON.stringify(rec), run: () => marks.putBookmark(b.star, b.added) });
      }
      /* maps: one key each; judged like merge judges them (the later updated stays; at the same instant the lower canonical text [stars, name]); a stored key that holds no valid map is left as it is */
      let mapsSkipped = 0, mapsKeptNewer = 0;
      for (const m of sec.maps ? sec.maps.maps : []) {
        const key = MAP_PREFIX + m.id;
        const had = readRaw(key);
        if (had !== null) {
          const old = parseMap(had, m.id);
          if (old === null) { mapsSkipped += 1; continue; }
          const c = compareTimes(old.updated, m.updated);
          if (c > 0) { mapsKeptNewer += 1; continue; }
          if (c === 0 && JSON.stringify([old.stars, old.name]) <= JSON.stringify([m.stars, m.name])) continue;
        }
        const rec = { v: 1, id: m.id, destination: m.destination, name: m.name, stars: m.stars, created: m.created, updated: m.updated };
        if (!sameData(had, rec)) plan.push({ part: "maps", key, text: JSON.stringify(rec), run: () => verifiedWrite(key, JSON.stringify(rec)) });
      }
      for (const n of sec.notes.items) {
        const key = NOTE_PREFIX + n.id;
        const have = desk.noteState(n.id);
        if (have.state === "unreadable") { skipped.notes += 1; continue; }
        if (have.state === "ok") {
          const old = have.note;
          const c = compareTimes(old.updated, n.updated);
          const differs = old.text !== n.text || canon(old.anchor) !== canon(n.anchor);
          if (c > 0 || (c === 0 && differs)) { keptNewer.notes += 1; continue; }
        }
        if (!sameData(readRaw(key), n)) plan.push({ part: "notes", key, text: JSON.stringify(n), run: () => desk.putNote(n) });
      }
      /* opened: the model's mapped items, then the stored entries nothing maps to; newest first, cut to the limit */
      if (desk.recentState().state === "unreadable") {
        if (sec.opened.items.length > 0) skipped.opened += 1;   /* the stored list is left as it is, whole */
      } else {
        const stored = desk.recent();
        const byStatement = new Map();   /* statement -> its newest stored entry */
        for (const e of stored) if (!byStatement.has(e.statement) || compareTimes(e.at, byStatement.get(e.statement).at) > 0) byStatement.set(e.statement, e);
        const refOf = (step) => (step ? { lang: step.lang, key: step.key } : null);
        const entries = [];
        const used = new Set();
        for (const o of sec.opened.items) {
          const id = idOf(o.star);
          if (id === null) { notPlaced.opened += 1; continue; }
          if (used.has(id)) { notPlaced.openedDuplicates += 1; continue; }
          used.add(id);
          const had = byStatement.get(id);
          /* the stored entry's time against the model's: 1, the stored one is newer and stays whole; 0, one instant, and the stored step stays with it */
          const c = had ? compareTimes(had.at, o.last) : -1;
          if (c > 0) keptNewer.opened += 1;
          entries.push({ statement: id, step: c >= 0 ? refOf(had.step) : null, at: c > 0 ? had.at : o.last });
        }
        if (entries.length > 0) {
          for (const e of stored) if (!used.has(e.statement)) entries.push({ statement: e.statement, step: e.step ? { lang: e.step.lang, key: e.step.key } : null, at: e.at });
          entries.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
          const list = entries.slice(0, RECENT_MAX);
          notPlaced.openedPastLimit = entries.length - list.length;
          if (!sameData(readRaw(RECENT_KEY), list)) plan.push({ part: "opened", key: RECENT_KEY, text: JSON.stringify(list), run: () => desk.putRecent(list) });
        }
      }
      if (sec.stopped !== null && sec.stopped !== undefined) {
        const s = sec.stopped;
        const old = desk.stopped();
        if (desk.stoppedState().state === "unreadable") skipped.stopped += 1;   /* the stored place is left as it is */
        else if (old !== null && compareTimes(old.at, s.at) > 0) keptNewer.stopped += 1;
        else {
          const anchor = ask("anchorOf", s.star, s.step);
          if (!isObj(anchor) || !checkAnchor({ statement: anchor.statement, pin: anchor.pin, step: anchor.step })) notPlaced.stopped += 1;
          else {
            const value = { statement: anchor.statement, pin: anchor.pin, step: anchor.step === undefined ? null : anchor.step, at: s.at };
            if (!sameData(readRaw(STOPPED_KEY), value)) plan.push({ part: "stopped", key: STOPPED_KEY, text: JSON.stringify(value), run: () => desk.putStopped(value) });
          }
        }
      }
      /* kept: a stored record that parses only grows; with none stored the model's is written; an unreadable one is planned like that too, and the plan is then refused below */
      const keptNotWritten = [];
      {
        /* a proof with an empty text is not written: readKept would call the whole record unreadable */
        const modelPin = model.proof && isStr(model.proof.repo) && isStr(model.proof.commit) ? model.proof : null;
        const entryOf = (k) => ({ name: k.name, reason: k.reason, raw: k.raw });
        let text = null;
        if (kept0.state === "ok") {
          const there = new Map();   // stored name -> the texts stored under it
          for (const e of kept0.kept) there.set(e.name, (there.get(e.name) || new Set()).add(e.raw));
          const add = [];
          for (const k of model.kept) {
            if (!there.has(k.name)) add.push(entryOf(k));
            else if (!there.get(k.name).has(k.raw)) keptNotWritten.push(k.name);
          }
          const addPin = kept0.proof === null ? modelPin : null;
          if (add.length > 0 || addPin !== null) text = grownRecord(kept0.raw, kept0.kept.length, add, addPin);
        } else if (model.kept.length > 0 || modelPin !== null) {
          text = JSON.stringify({ v: 1, proof: modelPin, kept: model.kept.map(entryOf) });
        }
        if (text !== null && readRaw(KEPT_KEY) !== text) plan.push({ part: "kept", key: KEPT_KEY, text, run: () => verifiedWrite(KEPT_KEY, text) });
      }

      /* the unplaced-sky-marks record: the store wins; written only into an empty key, and last in the plan */
      const u0 = readUnplaced();
      const uSec = sec.unplaced_sky_marks === undefined ? null : sec.unplaced_sky_marks;
      let unplacedSkipped = 0;
      if (uSec !== null) {
        const text = unplacedText(uSec);
        if (u0.state === "none" || (u0.state === "ok" && u0.sec === null)) plan.push({ part: "unplaced", key: UNPLACED_KEY, text, run: () => verifiedWrite(UNPLACED_KEY, text) });
        else if (u0.state === "bad" || unplacedText(u0.sec) !== text) unplacedSkipped = Object.keys(uSec.marks).length; /* the number of the file's marks that were not loaded */
      }

      /* an unreadable stored kept key is never overwritten: a plan that would write kept refuses; any other plan goes on and says the key was left as it is */
      if (kept0.state === "bad" && plan.some((p) => p.part === "kept")) return refuse("unreadable-kept", "The saved profile sections in this browser cannot be read, so nothing was loaded.");

      /* ---- PROBE: one scratch key of the size the plan needs at its PEAK: the puts land one at a time in plan order, so the room is the highest running total, not the net ---- */
      let need = 0, run = 0;
      for (const p of plan) {
        run += p.key.length + p.text.length;
        const had = readRaw(p.key);
        if (had !== null) run -= p.key.length + had.length;
        if (run > need) need = run;
      }
      let probed = 0;
      if (need > 0) {
        try {
          storage.setItem(PROBE_KEY, "x".repeat(need));
          probed = need;
        } catch (e) {
          return isQuota(e) ? refuse("too-big-for-this-browser", TOO_BIG) : refuse("storage-unavailable", "This browser is not letting the page keep what was loaded, so nothing was loaded.");
        } finally {
          try { storage.removeItem(PROBE_KEY); } catch (_e) { /* the probe is only scratch */ }
        }
      }

      /* ---- APPLY ---- */
      const written = { marks: 0, bookmarks: 0, notes: 0, opened: 0, stopped: 0, kept: 0, unplacedSkyMarks: 0 };
      const saved = [];
      let mapsWritten = 0;
      for (let i = 0; i < plan.length; i++) {
        const p = plan[i];
        try {
          const before = readRaw(p.key);
          p.run();
          if (readRaw(p.key) !== before) { if (p.part === "maps") mapsWritten += 1; else written[p.part === "unplaced" ? "unplacedSkyMarks" : p.part] += 1; saved.push(p.key); }
        } catch (e) {
          return { ok: false, code: codeOf(e, "storage-unavailable"), message: messageOf(e) || NOT_SAVED, saved, notSaved: plan.slice(i).map((x) => x.key) };
        }
      }
      return { ok: true, written, notPlaced, skipped, keptNewer, mapsWritten, mapsSkipped, mapsKeptNewer, probed, keptUnreadable: kept0.state === "bad", keptNotWritten, unplacedSkyMarksSkipped: unplacedSkipped, unplacedUnreadable: u0.state === "bad" };
    } catch (e) {
      const c = codeOf(e, "bad-model");
      return refuse(c === "storage-unavailable" ? c : "bad-model", messageOf(e) || undefined);
    }
  }

  return { toModel, apply };
}
