/* profilestore.js, PART D2: the bridge between the browser store (marks, bookmarks, notes, recent, stopped) and the profile model of profile.js.
   A plain ES module: no page, no network, no clock. It touches only the storage object it is GIVEN, and only the keys of the marks, bookmarks, notes, recent, stopped, one kept-sections key, one unplaced-sky-marks key and one scratch probe key.
   The unplaced-sky-marks record (rdesk.v1.unplaced_sky_marks) is judged by the profile reader's own rules and written only when the store holds no record with marks (an empty record carries nothing to protect and is replaced): the STORE WINS, and a record that cannot be read is never overwritten.
   createProfileStore({ storage, maps }) -> { toModel(), apply(model) }. The page's own maps (nameOf, idOf, hashOf, refOf, anchorOf) are passed in; this module never builds them.
   A call to a map that throws, or answers something unusable, means "unknown": the item is counted in notPlaced, never thrown and never dropped from the store.
   apply plans first, then probes for room with one scratch key (always removed), then writes through the put-APIs. No key is ever removed (recent and stopped are replaced whole; recent is cut to 20). The contract and its cells live in test/profilestore.test.mjs.
   A KEPT RECORD THIS BUILD CANNOT CARRY IS NEVER DESTROYED (a later build may have left it). toModel and apply share one judgement, judgeKept. A stored record cannot be carried when it does not parse; or the writer refuses the record and its proof ON THEIR OWN (beside empty sections); or it is fine on its own, and the rest of the store can be written without it but not with it (it holds a newer form of a section the store also has, or the two together pass the size limit). When the rest of the store cannot be written by itself, that is not held against the record. toModel leaves such a record out of the model and counts it in report.unreadable.kept; apply never writes over it: a plan that would write the kept part is refused with "unreadable-kept" before anything is written, and any other plan goes on and answers keptUnreadable. Cells: test/profilestore_kept.test.mjs. */
import { createMarks, isAddress, MARK_PREFIX, BM_PREFIX } from "./marks.js";
import { createDesk, checkAnchor, NOTE_PREFIX, RECENT_KEY, STOPPED_KEY, RECENT_MAX } from "./privatenotes.js";
import { writeProfile, readProfile, MESSAGES } from "./profile.js";

const KEPT_KEY = "rdesk.v1.profile.kept";
const UNPLACED_KEY = "rdesk.v1.unplaced_sky_marks";
const UNPLACED_MAX_BYTES = 262144;
const PROBE_KEY = "rdesk.v1.profile.probe";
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
  const unplacedText = (sec) => JSON.stringify({ v: sec.v, node_order_sha256: sec.node_order_sha256, marks: sec.marks });

  /* every part of the store EXCEPT the kept record, as model sections, with the counts of what could not be read or placed */
  function readOwn() {
    const unreadable = { marks: 0, bookmarks: 0, notes: 0, kept: 0, unplacedSkyMarks: 0 };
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
    const sections = { marks: { v: 1, items: markItems }, notes: { v: 1, items: ln.notes }, bookmarks: { v: 1, items: bookmarkItems }, opened: { v: 1, items: openedItems }, stopped, settings: { v: 1, values: {} }, unplaced_sky_marks: u.sec };
    return { sections, unreadable, notPlaced };
  }

  const modelOf = (sections, kept, proof) => ({ v: 1, saved: null, written_by: "", proof, sections, kept, order: [], unreadable: [] });
  const emptySections = () => ({ marks: { v: 1, items: [] }, notes: { v: 1, items: [] }, bookmarks: { v: 1, items: [] }, opened: { v: 1, items: [] }, stopped: null, settings: { v: 1, values: {} }, unplaced_sky_marks: null });
  const writable = (model) => writeProfile(model, { saved: DRY_SAVED }).ok;

  /* THE ONE JUDGEMENT of the stored kept record, shared by toModel and apply (see the header). It answers what readKept answers; "bad" also for a record that parses but cannot be carried. ownSections() gives the rest of the store, and is asked for only when there is something to carry. */
  function judgeKept(ownSections) {
    const k = readKept();
    if (k.state !== "ok" || (k.kept.length === 0 && k.proof === null)) return k;
    const cannot = { state: "bad", kept: [], proof: null, raw: k.raw };
    /* the record and its proof on their own */
    if (!writable(modelOf(emptySections(), k.kept, k.proof))) return cannot;
    /* beside the rest of the store: held against the record only when the rest can be written without it */
    const own = ownSections();
    if (!writable(modelOf(own, k.kept, k.proof)) && writable(modelOf(own, [], null))) return cannot;
    return k;
  }

  function toModel() {
    if (!storage) return refuse("storage-unavailable", "This browser is not letting the page keep marks or notes, so nothing could be read.");
    try {
      const { sections, unreadable, notPlaced } = readOwn();
      const k = judgeKept(() => sections);
      if (k.state === "bad") unreadable.kept = 1;
      const model = modelOf(sections, k.kept, k.proof);
      if (!writable(model)) return refuse("bad-model");
      return { ok: true, model, report: { unreadable, notPlaced } };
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
      if (!isObj(model) || !writeProfile(model, { saved: DRY_SAVED, writtenBy: "x".repeat(80) }).ok) return refuse("bad-model");
      const kept0 = judgeKept(() => readOwn().sections);   /* judged on the store as it is before anything is written */
      const sec = model.sections;
      const notPlaced = { opened: 0, openedDuplicates: 0, openedPastLimit: 0, stopped: 0 };
      const skipped = { marks: 0, bookmarks: 0, notes: 0 };   /* stored records that cannot be read: left as they are, counted */

      /* ---- PLAN: for each part the puts that would change storage, in apply order ---- */
      const plan = [];   // { part, key, text, run }
      for (const m of sec.marks.items) {
        const address = m.step === null ? m.star : m.star + "~" + m.step;
        const state = m.mark === "not sure" ? "unsure" : m.mark;
        const rec = { v: 1, at: address, state, updated: m.updated };
        const key = MARK_PREFIX + address;
        if (marks.markState(address) === "unreadable") { skipped.marks += 1; continue; }
        if (!sameData(readRaw(key), rec)) plan.push({ part: "marks", key, text: JSON.stringify(rec), run: () => marks.putMark(address, state, m.updated) });
      }
      for (const b of sec.bookmarks.items) {
        const rec = { v: 1, at: b.star, created: b.added };
        const key = BM_PREFIX + b.star;
        if (marks.bookmarkState(b.star) === "unreadable") { skipped.bookmarks += 1; continue; }
        if (!sameData(readRaw(key), rec)) plan.push({ part: "bookmarks", key, text: JSON.stringify(rec), run: () => marks.putBookmark(b.star, b.added) });
      }
      for (const n of sec.notes.items) {
        const key = NOTE_PREFIX + n.id;
        if (desk.noteState(n.id).state === "unreadable") { skipped.notes += 1; continue; }
        if (!sameData(readRaw(key), n)) plan.push({ part: "notes", key, text: JSON.stringify(n), run: () => desk.putNote(n) });
      }
      /* opened: the model's mapped items, then the stored entries nothing maps to; newest first, cut to the limit */
      {
        const stored = desk.recent();
        const byStatement = new Map(stored.map((e) => [e.statement, e]));
        const entries = [];
        const used = new Set();
        for (const o of sec.opened.items) {
          const id = idOf(o.star);
          if (id === null) { notPlaced.opened += 1; continue; }
          if (used.has(id)) { notPlaced.openedDuplicates += 1; continue; }
          used.add(id);
          const had = byStatement.get(id);
          entries.push({ statement: id, step: had && had.at === o.last && had.step ? { lang: had.step.lang, key: had.step.key } : null, at: o.last });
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
        const anchor = ask("anchorOf", s.star, s.step);
        if (!isObj(anchor) || !checkAnchor({ statement: anchor.statement, pin: anchor.pin, step: anchor.step })) notPlaced.stopped += 1;
        else {
          const value = { statement: anchor.statement, pin: anchor.pin, step: anchor.step === undefined ? null : anchor.step, at: s.at };
          if (!sameData(readRaw(STOPPED_KEY), value)) plan.push({ part: "stopped", key: STOPPED_KEY, text: JSON.stringify(value), run: () => desk.putStopped(value) });
        }
      }
      if (model.kept.length > 0 || model.proof !== null) {
        const rec = { v: 1, proof: model.proof === undefined ? null : model.proof, kept: model.kept.map((k) => ({ name: k.name, reason: k.reason, raw: k.raw })) };
        const text = JSON.stringify(rec);
        if (readRaw(KEPT_KEY) !== text) plan.push({ part: "kept", key: KEPT_KEY, text, run: () => verifiedWrite(KEPT_KEY, text) });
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

      /* a stored kept key that cannot be read or carried is never overwritten: a plan that would write kept refuses; any other plan goes on and says the key was left as it is */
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
      for (let i = 0; i < plan.length; i++) {
        const p = plan[i];
        try {
          const before = readRaw(p.key);
          p.run();
          if (readRaw(p.key) !== before) { written[p.part === "unplaced" ? "unplacedSkyMarks" : p.part] += 1; saved.push(p.key); }
        } catch (e) {
          return { ok: false, code: codeOf(e, "storage-unavailable"), message: messageOf(e) || NOT_SAVED, saved, notSaved: plan.slice(i).map((x) => x.key) };
        }
      }
      return { ok: true, written, notPlaced, skipped, probed, keptUnreadable: kept0.state === "bad", unplacedSkyMarksSkipped: unplacedSkipped, unplacedUnreadable: u0.state === "bad" };
    } catch (e) {
      const c = codeOf(e, "bad-model");
      return refuse(c === "storage-unavailable" ? c : "bad-model", messageOf(e) || undefined);
    }
  }

  return { toModel, apply };
}
