/* profilemerge.js, PART C: the merge plan of loading a profile file (profile design v1.5, sections 1 and 2). A plain ES module: a leaf, no storage, no page, no clock, no module state.
   mergeProfile(current, incoming) is a pure function of two reader models. It never throws: a refusal is { ok:false, code, message }, a success { ok:true, model, counts }.
   Kept sections: the current one wins over the file's, and the file's others are added while their raw texts fit in KEPT_MAX_TOTAL. The reserved section local_readings (see profile.js) follows the same rule, except that it is outside that total: it takes no room from it and is never counted as over it (its own limit is held by the writer's read-back in the dry write below).
   Nothing is keyed by a star or an id in a plain object: every lookup table is a Map. The contract and its cells live in test/profilemerge.test.mjs, those of local_readings in test/profile_fixtures.test.mjs. */
import { MESSAGES, KEPT_MAX_TOTAL, MARK_WORDS, SECTION_VERSIONS, compareTimes, writeProfile } from "./profile.js";

const OPENED_MAX = 20;
const MAPS_MAX = 50;
const DEPTH_MAX = 64;
const KNOWN = ["marks", "notes", "bookmarks", "opened", "stopped", "settings", "unplaced_sky_marks", "maps"];
const inKeptTotal = (name) => name !== "local_readings";

const isPlain = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const refuse = (code) => ({ ok: false, code, message: MESSAGES[code] });

/* a deep copy of plain data, depth-limited; anything else is an error (caught in mergeProfile as bad-model) */
function copy(v, depth = 0) {
  if (depth > DEPTH_MAX) throw new Error("too deep");
  if (v === null || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.map((x) => copy(x, depth + 1));
  const out = {};
  for (const k of Object.keys(v)) Object.defineProperty(out, k, { value: copy(v[k], depth + 1), enumerable: true, writable: true, configurable: true });
  return out;
}
/* equality of two plain data values, key order ignored, depth-limited */
function same(a, b, depth = 0) {
  if (depth > DEPTH_MAX) throw new Error("too deep");
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return Object.is(a, b);
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  for (const k of ka) if (!Object.prototype.hasOwnProperty.call(b, k) || !same(a[k], b[k], depth + 1)) return false;
  return true;
}

async function sha256Hex(s) {
  const buf = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}
/* the id the notes import gives the copy of a conflicting note */
async function copyIdFor(rec) {
  return (await sha256Hex(`conflict:${rec.id}:${rec.updated}:${await sha256Hex(rec.text)}`)).slice(0, 32);
}

/* a section's item list; anything else is a bad model */
function itemsOf(model, name) {
  const sec = model.sections[name];
  if (!isPlain(sec) || !Array.isArray(sec.items)) throw new Error("bad section " + name);
  return sec.items;
}
/* the maps of a model; the section is absent when there are none */
const mapsOf = (model) => {
  const sec = model.sections.maps;
  if (sec === undefined || sec === null) return [];
  if (!isPlain(sec) || !Array.isArray(sec.maps)) throw new Error("bad section maps");
  return sec.maps;
};
const hasContent = (model, name) => {
  if (name === "maps") return mapsOf(model).length > 0;
  const sec = model.sections[name];
  if (name === "stopped") return sec !== null && sec !== undefined;
  if (name === "unplaced_sky_marks") return sec !== null && sec !== undefined;
  if (name === "settings") return false;
  return itemsOf(model, name).length > 0;
};

const bucket = () => ({ add: 0, update: 0, unchanged: 0 });

/* a merge of one keyed list: absent keys are added, present ones go through decide(slot, incomingItem) which returns "update", "unchanged" or null (counted by the caller) */
function mergeKeyed(curItems, incItems, keyOf, decide, by, log) {
  const slots = [];
  const table = new Map();
  for (const rec of curItems) { const slot = { rec: copy(rec) }; slots.push(slot); table.set(keyOf(rec), slot); }
  for (const it of incItems) {
    const k = keyOf(it);
    const slot = table.get(k);
    if (slot === undefined) { const s = { rec: copy(it) }; slots.push(s); table.set(k, s); by.add += 1; if (log) log.push({ key: k, kind: "add" }); continue; }
    const verdict = decide(slot, it);
    if (verdict === "update" || verdict === "unchanged") { by[verdict] += 1; if (log) log.push({ key: k, kind: verdict }); }
  }
  return slots.map((s) => s.rec);
}

async function merge(current, incoming, storedUnreadableMaps = 0) {
  const counts = { add: 0, update: 0, unchanged: 0, noteConflicts: 0, marksSameTime: 0, markValueChanges: 0, openedCut: 0, keptAdded: 0, keptSkipped: 0, unreadableLeft: 0, keptOverCap: 0, unplacedSkyMarksSkipped: 0, mapsAdded: 0, mapsOverCap: 0, maps: bucket(), bySection: { marks: bucket(), notes: bucket(), bookmarks: bucket(), opened: bucket(), stopped: bucket(), unplaced_sky_marks: bucket() } };
  const sections = {};

  /* kept sections first: they decide which incoming known sections are loaded at all */
  const keptNames = new Set();
  const kept = [];
  const keptBytes = (k) => new TextEncoder().encode(k.raw).length;
  let keptTotal = 0;
  for (const k of current.kept) { kept.push(copy(k)); keptNames.add(k.name); if (inKeptTotal(k.name)) keptTotal += keptBytes(k); }
  const blocked = new Set();
  for (const n of KNOWN) if (keptNames.has(n) && hasContent(incoming, n)) { blocked.add(n); counts.keptSkipped += 1; }
  for (const k of incoming.kept) {
    if (keptNames.has(k.name) || (KNOWN.includes(k.name) && hasContent(current, k.name))) { counts.keptSkipped += 1; continue; }
    if (inKeptTotal(k.name)) {
      const b = keptBytes(k);
      if (keptTotal + b > KEPT_MAX_TOTAL) { counts.keptOverCap += 1; continue; }
      keptTotal += b;
    }
    kept.push(copy(k)); keptNames.add(k.name); counts.keptAdded += 1;
  }
  const incItems = (n) => (blocked.has(n) ? [] : itemsOf(incoming, n));
  const v = (n) => current.sections[n].v;

  /* marks: key = star + step */
  const markKey = (m) => m.star + "\u0000" + (m.step === null ? "" : m.step);
  sections.marks = { v: v("marks"), items: mergeKeyed(itemsOf(current, "marks"), incItems("marks"), markKey, (slot, it) => {
    /* the newer time wins whatever the word; at equal time the more doubtful word wins */
    const c = compareTimes(it.updated, slot.rec.updated);
    const same = slot.rec.mark === it.mark;
    if (c > 0) { slot.rec = copy(it); if (same) return "unchanged"; counts.markValueChanges += 1; return "update"; }
    if (c === 0 && !same) {
      counts.marksSameTime += 1;
      if (MARK_WORDS.indexOf(it.mark) > MARK_WORDS.indexOf(slot.rec.mark)) slot.rec = copy(it);
      return null;
    }
    return "unchanged";
  }, counts.bySection.marks) };

  /* bookmarks: the earlier added stays */
  sections.bookmarks = { v: v("bookmarks"), items: mergeKeyed(itemsOf(current, "bookmarks"), incItems("bookmarks"), (b) => b.star, (slot, it) => {
    if (compareTimes(it.added, slot.rec.added) < 0) { slot.rec = copy(it); return "update"; }
    return "unchanged";
  }, counts.bySection.bookmarks) };

  /* maps: key = id; the newer updated wins whole, and at the same instant the lower canonical text [stars, name] wins, so the load order never decides. Nothing here removes a map. If the maps new to this computer would take the total (the maps held, plus the stored keys that hold no valid map, plus the new ones) over MAPS_MAX, none of them is loaded (none chosen silently) and the number left out is counted; the maps already held still update. */
  {
    const by = counts.maps;
    const held = mapsOf(current);
    const fileMaps = blocked.has("maps") ? [] : mapsOf(incoming);
    const heldIds = new Set(held.map((m) => m.id));
    const fresh = new Set();
    for (const m of fileMaps) if (!heldIds.has(m.id)) fresh.add(m.id);
    const over = held.length + storedUnreadableMaps + fresh.size > MAPS_MAX;
    if (over) counts.mapsOverCap = fresh.size;
    const canonical = (m) => JSON.stringify([m.stars, m.name]);
    const list = mergeKeyed(held, over ? fileMaps.filter((m) => heldIds.has(m.id)) : fileMaps, (m) => m.id, (slot, it) => {
      const c = compareTimes(it.updated, slot.rec.updated);
      if (c > 0 || (c === 0 && canonical(it) < canonical(slot.rec))) { slot.rec = copy(it); return "update"; }
      return "unchanged";
    }, by);
    counts.mapsAdded = by.add;
    list.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    if (list.length > 0) sections.maps = { v: current.sections.maps ? current.sections.maps.v : SECTION_VERSIONS.maps, maps: list };
  }

  /* notes: key = id; a different text or anchor is a conflict and nothing is dropped */
  {
    const by = counts.bySection.notes;
    const slots = [];
    const table = new Map();
    const copies = [];
    for (const rec of itemsOf(current, "notes")) { const slot = { rec: copy(rec) }; slots.push(slot); table.set(rec.id, slot); }
    for (const it of incItems("notes")) {
      const slot = table.get(it.id);
      if (slot === undefined) { const s = { rec: copy(it) }; slots.push(s); table.set(it.id, s); by.add += 1; continue; }
      const cur = slot.rec;
      if (cur.text === it.text && same(cur.anchor, it.anchor)) {
        if (compareTimes(it.updated, cur.updated) > 0) { slot.rec = { ...cur, updated: it.updated }; by.update += 1; } else by.unchanged += 1;
        continue;
      }
      const incomingWins = compareTimes(it.updated, cur.updated) > 0;
      const other = incomingWins ? cur : it;
      const copyId = await copyIdFor(other);
      if (incomingWins) slot.rec = copy(it);
      if (table.has(copyId)) { by[incomingWins ? "update" : "unchanged"] += 1; continue; }
      const c = { ...copy(other), id: copyId, copy_of: other.id };
      const s = { rec: c };
      copies.push(s); table.set(copyId, s); counts.noteConflicts += 1;
    }
    sections.notes = { v: v("notes"), items: slots.concat(copies).map((s) => s.rec) };
  }

  /* opened: the newer last wins, newest first, cut to 20 */
  {
    const log = [];
    const by = counts.bySection.opened;
    const list = mergeKeyed(itemsOf(current, "opened"), incItems("opened"), (o) => o.star, (slot, it) => {
      if (compareTimes(it.last, slot.rec.last) > 0) { slot.rec = copy(it); return "update"; }
      return "unchanged";
    }, { add: 0, update: 0, unchanged: 0 }, log);
    list.sort((a, b) => compareTimes(b.last, a.last) || (a.star < b.star ? -1 : a.star > b.star ? 1 : 0));
    if (list.length > OPENED_MAX) { counts.openedCut = list.length - OPENED_MAX; list.length = OPENED_MAX; }
    /* only an incoming item whose star survived the cut is counted */
    const left = new Set(list.map((o) => o.star));
    for (const e of log) if (left.has(e.key)) by[e.kind] += 1;
    sections.opened = { v: v("opened"), items: list };
  }

  /* stopped: the newer at wins; settings: current's */
  {
    const cs = current.sections.stopped === undefined ? null : current.sections.stopped;
    const is = blocked.has("stopped") || incoming.sections.stopped === undefined ? null : incoming.sections.stopped;
    const by = counts.bySection.stopped;
    if (is === null) sections.stopped = cs === null ? null : copy(cs);
    else if (cs === null) { sections.stopped = copy(is); by.add += 1; }
    else if (compareTimes(is.at, cs.at) > 0) { sections.stopped = copy(is); by.update += 1; }
    else { sections.stopped = copy(cs); by.unchanged += 1; }
  }
  sections.settings = copy(current.sections.settings);

  /* unplaced_sky_marks: the current section wins when it has one, else the incoming one; never merged key by key. (A section with no marks reads as null, so "has one" needs no special case.) */
  {
    const cu = current.sections.unplaced_sky_marks === undefined ? null : current.sections.unplaced_sky_marks;
    const iu = blocked.has("unplaced_sky_marks") || incoming.sections.unplaced_sky_marks === undefined ? null : incoming.sections.unplaced_sky_marks;
    const by = counts.bySection.unplaced_sky_marks;
    if (iu === null) sections.unplaced_sky_marks = cu === null ? null : copy(cu);
    else if (cu !== null) { sections.unplaced_sky_marks = copy(cu); by.unchanged += 1; counts.unplacedSkyMarksSkipped += 1; }
    else { sections.unplaced_sky_marks = copy(iu); by.add += 1; }
  }

  for (const n of ["marks", "notes", "bookmarks", "opened", "stopped", "unplaced_sky_marks"]) for (const k of ["add", "update", "unchanged"]) counts[k] += counts.bySection[n][k];
  counts.unreadableLeft = Array.isArray(incoming.unreadable) ? incoming.unreadable.length : 0;
  const model = { sections, kept, proof: current.proof === undefined ? null : copy(current.proof), unreadable: Array.isArray(current.unreadable) ? copy(current.unreadable) : [] };
  return { ok: true, model, counts };
}

const isKeptEntry = (k) => isPlain(k) && typeof k.name === "string" && typeof k.raw === "string";
const isModel = (m) => isPlain(m) && isPlain(m.sections) && Array.isArray(m.kept) && m.kept.every(isKeptEntry) && isPlain(m.sections.settings);

/* options is optional: { storedUnreadableMaps } is how many stored rdesk.v1.map.* keys hold no valid map (the store's report.unreadableMaps); the 50-map cap counts them as startMap does. Anything that is not a non-negative safe integer (a missing or non-object options, a negative, a fraction, a string, null, NaN, Infinity) is treated as 0, so a call with two arguments behaves as it always did. Known, on the safe side: a map in the file whose id is also a stored key that holds no valid map is counted twice (in the new maps and in storedUnreadableMaps), so at the edge the cap refuses one map early; it can never let the total pass 50, and the store's apply leaves that key as it is anyway. */
const unreadableMapsOf = (options) => (isPlain(options) && Number.isSafeInteger(options.storedUnreadableMaps) && options.storedUnreadableMaps >= 0 ? options.storedUnreadableMaps : 0);

export async function mergeProfile(current, incoming, options) {
  try {
    if (!isModel(current) || !isModel(incoming)) return refuse("bad-input");
    const r = await merge(current, incoming, unreadableMapsOf(options));
    /* a dry write with the real writer and the longest header Save can write: the same limit as Save, no separate estimate; the text is thrown away */
    const w = writeProfile(r.model, { saved: "2026-01-01T00:00:00.000Z", writtenBy: "x".repeat(80) });
    if (!w.ok) return refuse(w.code === "too-big-to-save" ? "too-big-to-save" : "bad-model");
    return r;
  } catch (_e) {
    return refuse("bad-model");
  }
}
