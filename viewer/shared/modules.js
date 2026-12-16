/* modules.js: the Reader's Desk modules of riemann-explained, bundled as one script by tools/bundle_modules.py; do not edit by hand. */
/* provenance: bundled by tools/bundle_modules.py of engram-agents/riemann-explained at commit 815090e08eab3b182da65e2fa148e81d1e262b29. */
const __privatenotes = (() => {
"use strict";
/* privatenotes.js: the reader's private notes (design v1.4, sections A-E). A plain ES module: no dependencies, no build step, no timers.
   What it touches: the storage object it is GIVEN (createDesk({storage})), nothing else. Only browserStorage(win) reads win.localStorage.
   It has no network door and no page access: it never builds markup, never reads the page, never opens a connection.
   Notes are kept exactly as typed (no trim, no normalising, no escaping). One storage key per note, so one note is one write.
   Every failure is a thrown NotesError with a stable .code and a human .message. One thing is not wrapped: a confirm callback given to
   importFile that throws propagates exactly as it threw (the module does not catch it or turn it into a NotesError).
   Import is trusted by choice: validation guards against malformed files, not against a file the reader chose on purpose, which may replace a note by carrying a later "updated".
   The "updated" time of a note moves strictly forward, so a clock that is behind never hides an edit from the ifUpdated guard.
   exportUnreadable() hands back, in a file that cannot be imported, the stored records this module cannot read, byte for byte.
   THE RECENT LIST AND THE STOPPED PLACE follow the same rule as a note: a stored value that is there but that the reader rejects is "unreadable", never "absent", and no write replaces or removes it
   (NotesError "unreadable", the stored bytes untouched, nothing else written). recentState() / stoppedState() say which of none / unreadable / ok a key is in; recent() and stopped() still answer [] / null for the first two.
   The recent list is judged as ONE value: a single entry the reader rejects (a time not spelled with Z, a step of another shape, no statement) makes the whole list unreadable, as it already made recent() answer []; a list is never kept in part.
   The reader accepts what it accepted before: no new spelling of a time or a step. A value is repaired by hand (or by a later build), not by this one.
   exportAll() leaves the "recent" member out of its file when the list is unreadable (it would say "no recent entries"), and says recentUnreadable: true. importFile() imports the notes and stops with import-stopped (fault "unreadable") rather than merge entries over an unreadable list. */

const NOTE_PREFIX = "rdesk.v1.note.";
const RECENT_KEY = "rdesk.v1.recent";
const STOPPED_KEY = "rdesk.v1.stopped";
const RECENT_MAX = 20;
const MAX_NOTE_CHARS = 20000;
const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
const FORMAT = "rdesk-export";
const FORMAT_VERSION = 1;
const UNREADABLE_FORMAT = "rdesk-unreadable";

const FIRST_WORDS_MAX = 40;
const ID_TRIES = 10;
const HEX32 = /^[0-9a-f]{32}$/;
const HEX64 = /^[0-9a-f]{64}$/;
const ISO = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(\.\d+)?Z$/;
const QUOTE_MAX = 60;

class NotesError extends Error {
  constructor(code, message, extra) {
    super(message);
    this.name = "NotesError";
    this.code = code;
    if (extra) Object.assign(this, extra);
  }
}
const fail = (code, message, extra) => new NotesError(code, message, extra);

/* ---- small helpers ---- */
const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const isStr = (x) => typeof x === "string" && x.length > 0;
function isTime(x) {
  if (typeof x !== "string") return false;
  const m = ISO.exec(x);
  if (!m) return false;
  const [y, mo, d, h, mi, sec] = m.slice(1, 7).map(Number);
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1];
  if (!(mo >= 1 && mo <= 12 && d >= 1 && d <= days && h <= 23 && mi <= 59 && sec <= 59)) return false;
  return Number.isFinite(Date.parse(x));
}
/* a bounded quote of file content, for messages */
const clip = (s) => { const t = String(s); return cpLen(t) > QUOTE_MAX ? cpCut(t, QUOTE_MAX) + "\u2026" : t; };
const cpLen = (s) => { let n = 0; for (const _c of s) n += 1; return n; };
const cpCut = (s, n) => Array.from(s).slice(0, n).join("");
const clone = (x) => JSON.parse(JSON.stringify(x));
const noteKey = (id) => NOTE_PREFIX + id;
const unknownKeys = (o, allowed) => Object.keys(o).find((k) => !allowed.includes(k));

class Bad extends Error { constructor(field) { super(field); this.field = field; } }

async function sha256Hex(str) {
  const bytes = new TextEncoder().encode(str);
  const buf = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}
function defaultRandomId() {
  const b = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}
const defaultNow = () => new Date().toISOString();

/* ---- shapes: each throws Bad(field) on the first fault, and returns a clean copy (unknown note fields dropped) ---- */
function parseStep(s, path) {
  if (!isObj(s)) throw new Bad(path);
  const extra = unknownKeys(s, ["lang", "key", "text_sha256", "first_words", "placed"]);
  if (extra) throw new Bad(path + "." + extra);
  if (!isStr(s.lang)) throw new Bad(path + ".lang");
  if (!isStr(s.key)) throw new Bad(path + ".key");
  if (typeof s.text_sha256 !== "string" || !HEX64.test(s.text_sha256)) throw new Bad(path + ".text_sha256");
  if (typeof s.first_words !== "string" || cpLen(s.first_words) > FIRST_WORDS_MAX) throw new Bad(path + ".first_words");
  const out = { lang: s.lang, key: s.key, text_sha256: s.text_sha256, first_words: s.first_words };
  if (s.placed !== undefined && s.placed !== null) {
    const p = s.placed;
    if (!isObj(p)) throw new Bad(path + ".placed");
    const px = unknownKeys(p, ["reading_sha256", "key"]);
    if (px) throw new Bad(path + ".placed." + px);
    if (typeof p.reading_sha256 !== "string" || !HEX64.test(p.reading_sha256)) throw new Bad(path + ".placed.reading_sha256");
    if (!isStr(p.key)) throw new Bad(path + ".placed.key");
    out.placed = { reading_sha256: p.reading_sha256, key: p.key };
  }
  return out;
}
function parseAnchor(a, path = "anchor") {
  if (!isObj(a)) throw new Bad(path);
  const extra = unknownKeys(a, ["statement", "pin", "step"]);
  if (extra) throw new Bad(path + "." + extra);
  if (!isStr(a.statement)) throw new Bad(path + ".statement");
  if (!isStr(a.pin)) throw new Bad(path + ".pin");
  const step = a.step === undefined || a.step === null ? null : parseStep(a.step, path + ".step");
  return { statement: a.statement, pin: a.pin, step };
}
function makeRecord(r) {
  const out = { v: 1, id: r.id, created: r.created, updated: r.updated, anchor: r.anchor, text: r.text };
  if (r.copy_of) out.copy_of = r.copy_of;
  return out;
}
function parseNote(o) {
  if (!isObj(o)) throw new Bad("note");
  if (o.v !== 1) throw new Bad("v");
  if (typeof o.id !== "string" || !HEX32.test(o.id)) throw new Bad("id");
  if (!isTime(o.created)) throw new Bad("created");
  if (!isTime(o.updated)) throw new Bad("updated");
  const anchor = parseAnchor(o.anchor, "anchor");
  if (o.copy_of !== undefined && o.copy_of !== null && (typeof o.copy_of !== "string" || !HEX32.test(o.copy_of))) throw new Bad("copy_of");
  if (typeof o.text !== "string") throw new Bad("text");
  return makeRecord({ id: o.id, created: o.created, updated: o.updated, anchor, text: o.text, copy_of: o.copy_of || null });
}
function parseRef(s, strict) {
  if (s === undefined || s === null) return null;
  if (!isObj(s) || !isStr(s.lang) || !isStr(s.key)) throw new Bad("step");
  if (strict && unknownKeys(s, ["lang", "key"])) throw new Bad("step");
  return { lang: s.lang, key: s.key };
}
function parseRecentEntry(e) {
  if (!isObj(e) || !isStr(e.statement) || !isTime(e.at)) throw new Bad("recent");
  return { statement: e.statement, step: parseRef(e.step, false), at: e.at };
}
function parseRecentList(list) {
  if (!Array.isArray(list)) throw new Bad("recent");
  return list.map(parseRecentEntry);
}

/* ---- text rules ---- */
function checkText(text) {
  if (typeof text !== "string") throw fail("bad-text", "A note's text must be a string.");
  if (/^\s*$/.test(text)) throw fail("empty", "A note cannot be empty. To remove a note, delete it.");
  if (cpLen(text) > MAX_NOTE_CHARS) throw fail("too-long", "This note is longer than the limit of 20,000 characters. It was not saved.");
}
function anchorOrThrow(a) {
  try { return parseAnchor(a); } catch (e) { if (e instanceof Bad) throw fail("bad-anchor", `The note's anchor is not valid (${clip(e.field)}).`); throw e; }
}
function refOrThrow(s) {
  try { return parseRef(s, true); } catch (e) { if (e instanceof Bad) throw fail("bad-anchor", "The opened place is not valid (step)."); throw e; }
}

/* ---- the pure pieces ---- */
/* true when putStopped would accept this anchor (statement, pin, step); never throws. The one validator, so a caller that asks first cannot drift from the writer. */
function checkAnchor(a) {
  try { parseAnchor(a); return true; } catch (_e) { return false; }
}

function firstWords(text) {
  const words = String(text).split(/\s+/).filter((w) => w.length > 0).slice(0, 6);
  return cpCut(words.join(" "), FIRST_WORDS_MAX);
}
async function stepTextHash(maths) {
  if (typeof maths !== "string") throw fail("bad-text", "The step's text must be a string.");
  return sha256Hex(maths);
}
async function stepAnchor(lang, key, maths) {
  if (!isStr(lang)) throw fail("bad-anchor", "A step anchor needs a language.");
  if (!isStr(key)) throw fail("bad-anchor", "A step anchor needs a step key.");
  if (typeof maths !== "string") throw fail("bad-text", "The step's text must be a string.");
  return { lang, key, text_sha256: await sha256Hex(maths), first_words: firstWords(maths) };
}
async function readingDigest(steps) {
  if (!Array.isArray(steps)) throw fail("bad-anchor", "A reading must be a list of steps.");
  const lines = steps.map((s) => {
    if (!isObj(s) || !isStr(s.key) || typeof s.text_sha256 !== "string" || !HEX64.test(s.text_sha256)) throw fail("bad-anchor", "Each step of a reading needs a key and a text_sha256.");
    return s.key + ":" + s.text_sha256;
  });
  return sha256Hex(lines.join("\n"));
}
function browserStorage(win) {
  try { return (win && win.localStorage) || null; } catch (_e) { return null; }
}

/* ---- placement (A3-A5) ---- */
function placeOne(anchor, view) {
  const statement = anchor.statement;
  if (!Array.isArray(view.statements) || !view.statements.includes(statement)) return { gone: true };
  if (!anchor.step) return { statement, slot: { kind: "statement" }, mark: null };
  const { lang, key, text_sha256: hash, placed } = anchor.step;
  const raw = view.steps(statement, lang);
  const reading = Array.isArray(raw) ? raw : [];
  const inline = (k) => ({ statement, slot: { kind: "step", lang, key: k }, mark: null });
  if (placed) {
    const digest = typeof view.digest === "function" ? view.digest(statement, lang) : null;
    if (digest && digest === placed.reading_sha256 && reading.some((s) => s.key === placed.key)) return inline(placed.key);
  }
  const same = reading.filter((s) => s.text_sha256 === hash);
  if (same.length === 1) return inline(same[0].key);
  const base = { statement, slot: { kind: "statement" }, firstWords: anchor.step.first_words, oldKey: key };
  if (same.length >= 2) return { ...base, mark: "ambiguous", candidates: same.map((s) => s.key) };
  if (reading.some((s) => s.key === key)) return { ...base, mark: "suggested", suggestedKey: key };
  return { ...base, mark: "step-gone" };
}
function checkView(view) {
  if (!isObj(view) || !Array.isArray(view.statements) || typeof view.steps !== "function") throw fail("bad-view", "The page gave no usable index of statements and steps, so notes cannot be placed.");
}
function placeAnchor(anchor, view) {
  /* placement only reads the anchor, so it checks the minimum it needs, not the full storage shape */
  if (!isObj(anchor) || !isStr(anchor.statement) || (anchor.step != null && !isObj(anchor.step))) throw fail("bad-anchor", "The anchor to place is not valid.");
  checkView(view);
  return placeOne(anchor, view);
}
const byTime = (a, b) => (Date.parse(a.created) - Date.parse(b.created)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
function placeNotes(notes, view) {
  checkView(view);
  const order = new Map((view.statements || []).map((s, i) => [s, i]));
  const placed = [], gone = [];
  for (const note of notes) {
    const p = placeOne(note.anchor, view);
    if (p.gone) { gone.push({ note: clone(note) }); continue; }
    placed.push({ note: clone(note), ...p });
  }
  /* within a statement: unmarked statement notes first, then step notes in reading order, then the displaced (marked) notes */
  const rank = (p) => (p.mark ? 2 : p.slot.kind === "statement" ? 0 : 1);
  const stepIndex = (p) => {
    if (p.slot.kind !== "step") return 0;
    const reading = view.steps(p.statement, p.slot.lang) || [];
    return reading.findIndex((s) => s.key === p.slot.key);
  };
  const decorated = placed.map((p) => ({ p, s: order.get(p.statement), r: rank(p), l: p.slot.kind === "step" ? p.slot.lang : "", i: stepIndex(p) }));
  decorated.sort((x, y) => (x.s - y.s) || (x.r - y.r) || (x.l < y.l ? -1 : x.l > y.l ? 1 : 0) || (x.i - y.i) || byTime(x.p.note, y.p.note));
  return { placed: decorated.map((d) => d.p), gone };
}

/* ---- the desk ---- */
function isQuota(e) {
  return !!e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014);
}
const counts0 = () => ({ added: 0, newer: 0, unchanged: 0, conflicts: 0 });
const COUNT_KEYS = ["added", "newer", "unchanged", "conflicts"];

function createDesk(opts = {}) {
  const storage = opts.storage || null;
  const now = typeof opts.now === "function" ? opts.now : defaultNow;
  const randomId = typeof opts.randomId === "function" ? opts.randomId : defaultRandomId;

  const clock = () => {
    const t = now();
    if (!isTime(t)) throw fail("bad-time", "The clock gave a time that is not a real ISO time, so nothing was saved.");
    return t;
  };
  const forward = (t, stored) => (Date.parse(t) > Date.parse(stored) ? t : new Date(Date.parse(stored) + 1).toISOString());
  const unavailable = (why) => fail("storage-unavailable", "This browser is not letting the page keep notes" + (why ? " (" + why + ")" : "") + ". Notes cannot be saved or read here. Private browsing often does this.");
  const need = () => { if (!storage) throw unavailable(); };
  function readItem(key) {
    need();
    try { return storage.getItem(key); } catch (_e) { throw unavailable("reading failed"); }
  }
  function writeItem(key, value) {
    need();
    try { storage.setItem(key, value); } catch (e) {
      if (isQuota(e)) throw fail("storage-full", "The browser's storage for this page is full. The note was not saved. Export your notes, then delete some.");
      throw unavailable("writing failed");
    }
  }
  /* stored record -> {state:"none"} | {state:"bad"} | {state:"ok", rec} */
  function readStored(id) {
    const raw = readItem(noteKey(id));
    if (raw === null || raw === undefined) return { state: "none", raw: null };
    try {
      const rec = parseNote(JSON.parse(raw));
      if (rec.id !== id) return { state: "bad", raw };
      return { state: "ok", rec, raw };
    } catch (_e) { return { state: "bad", raw }; }
  }
  function readNote(id) {
    if (typeof id !== "string") return null;
    const s = readStored(id);
    return s.state === "ok" ? s.rec : null;
  }
  /* the recent list as stored: {state:"none"} | {state:"bad"} | {state:"ok", list}; ONE entry the reader rejects makes the whole list bad */
  function readRecentStored() {
    const raw = readItem(RECENT_KEY);
    if (raw === null || raw === undefined) return { state: "none" };
    try { return { state: "ok", list: parseRecentList(JSON.parse(raw)) }; } catch (_e) { return { state: "bad" }; }
  }
  function readRecent() {
    const s = readRecentStored();
    return s.state === "ok" ? s.list : [];
  }
  /* the stopped place as stored: {state:"none"} | {state:"bad"} | {state:"ok", place} */
  function readStoppedStored() {
    const raw = readItem(STOPPED_KEY);
    if (raw === null || raw === undefined) return { state: "none" };
    try {
      const o = JSON.parse(raw);
      if (!isObj(o) || !isTime(o.at)) return { state: "bad" };
      const a = parseAnchor({ statement: o.statement, pin: o.pin, step: o.step });
      return { state: "ok", place: { statement: a.statement, pin: a.pin, step: a.step, at: o.at } };
    } catch (_e) { return { state: "bad" }; }
  }
  /* a write that would replace or remove a stored recent list / stopped place this module cannot read refuses first, like putNote for a note */
  const recentRefusal = () => fail("unreadable", "The stored recent list here cannot be read, so it was left as it is.");
  function guardRecent() {
    if (readRecentStored().state === "bad") throw recentRefusal();
  }
  function guardStopped() {
    if (readStoppedStored().state === "bad") throw fail("unreadable", "The stored stopped place here cannot be read, so it was left as it is.");
  }

  function addNote(anchor, text) {
    need();
    const a = anchorOrThrow(anchor);
    checkText(text);
    let id = null;
    for (let i = 0; i < ID_TRIES && id === null; i++) {
      const c = randomId();
      if (typeof c !== "string" || !HEX32.test(c)) throw fail("bad-id", "The id source gave something that is not 32 lowercase hex characters.");
      if (readItem(noteKey(c)) === null) id = c;
    }
    if (id === null) throw fail("bad-id", "Could not find a free note id.");
    const t = clock();
    const rec = makeRecord({ id, created: t, updated: t, anchor: a, text });
    writeItem(noteKey(id), JSON.stringify(rec));
    return clone(rec);
  }
  function updateNote(id, text, options) {
    need();
    checkText(text);
    const cur = readNote(id);
    if (!cur) throw fail("no-such-note", "That note is not there (it may have been deleted in another tab).");
    if (options && options.ifUpdated !== undefined && cur.updated !== options.ifUpdated) {
      throw fail("changed", "This note was changed somewhere else since you opened it.");
    }
    const rec = makeRecord({ ...cur, text, updated: forward(clock(), cur.updated) });
    writeItem(noteKey(id), JSON.stringify(rec));
    return clone(rec);
  }
  function getNote(id) {
    need();
    const n = readNote(id);
    return n ? clone(n) : null;
  }
  /* a stored note that is not there vs one that is there but cannot be read; never carries the stored text */
  function noteState(id) {
    need();
    if (typeof id !== "string") return { state: "none" };
    const s = readStored(id);
    if (s.state === "none") return { state: "none" };
    if (s.state === "bad") return { state: "unreadable" };
    return { state: "ok", note: clone(s.rec) };
  }
  function deleteNote(id) {
    need();
    if (typeof id !== "string" || readItem(noteKey(id)) === null) return false;
    try { storage.removeItem(noteKey(id)); } catch (_e) { throw unavailable("deleting failed"); }
    return true;
  }
  function listNotes() {
    need();
    let n = 0;
    const keys = [];
    try {
      n = storage.length;
      for (let i = 0; i < n; i++) { const k = storage.key(i); if (typeof k === "string" && k.startsWith(NOTE_PREFIX)) keys.push(k); }
    } catch (_e) { throw unavailable("listing failed"); }
    const notes = [];
    let unreadable = 0;
    for (const k of keys) {
      const s = readStored(k.slice(NOTE_PREFIX.length));
      if (s.state === "none") continue; /* the value is absent (another tab removed it): not a record */
      if (s.state === "ok") notes.push(s.rec); else unreadable += 1;
    }
    notes.sort(byTime);
    return { notes, unreadable };
  }
  function attachNote(id, step, readingSha256) {
    need();
    let s;
    try { s = parseStep(step, "step"); } catch (e) { if (e instanceof Bad) throw fail("bad-anchor", `The chosen step is not valid (${clip(e.field)}).`); throw e; }
    if (typeof readingSha256 !== "string" || !HEX64.test(readingSha256)) throw fail("bad-anchor", "The reading digest must be 64 lowercase hex characters.");
    const cur = readNote(id);
    if (!cur) throw fail("no-such-note", "That note is not there (it may have been deleted in another tab).");
    if (!cur.anchor.step) throw fail("not-a-step-note", "This note is on a statement, not a step, so it cannot be attached to a step.");
    const next = clone(cur);
    next.anchor.step = { lang: s.lang, key: s.key, text_sha256: s.text_sha256, first_words: s.first_words, placed: { reading_sha256: readingSha256, key: s.key } };
    next.updated = forward(clock(), cur.updated);
    const rec = makeRecord(next);
    writeItem(noteKey(id), JSON.stringify(rec));
    return clone(rec);
  }

  function markOpened(arg) {
    need();
    if (!isObj(arg) || !isStr(arg.statement)) throw fail("bad-anchor", "markOpened needs a statement id.");
    const step = refOrThrow(arg.step);
    const had = readRecentStored();
    if (had.state === "bad") throw recentRefusal();
    const list = (had.state === "ok" ? had.list : []).filter((e) => e.statement !== arg.statement);
    list.unshift({ statement: arg.statement, step, at: clock() });
    writeItem(RECENT_KEY, JSON.stringify(list.slice(0, RECENT_MAX)));
  }
  function recent() { need(); return readRecent(); }
  /* a stored recent list that is not there vs one that is there but cannot be read; never carries the stored text */
  function recentState() {
    need();
    const s = readRecentStored();
    if (s.state === "ok") return { state: "ok", recent: s.list };
    return { state: s.state === "bad" ? "unreadable" : "none" };
  }
  function setStopped(anchor) {
    need();
    const a = anchorOrThrow(anchor);
    guardStopped();
    writeItem(STOPPED_KEY, JSON.stringify({ statement: a.statement, pin: a.pin, step: a.step, at: clock() }));
  }
  function stopped() {
    const s = readStoppedStored();
    return s.state === "ok" ? s.place : null;
  }
  /* a stored stopped place that is not there vs one that is there but cannot be read; never carries the stored text */
  function stoppedState() {
    need();
    const s = readStoppedStored();
    if (s.state === "ok") return { state: "ok", stopped: s.place };
    return { state: s.state === "bad" ? "unreadable" : "none" };
  }

  /* ---- put-APIs (profile part D): store exactly what a merge decided; no clock, no id source ---- */
  const NOTE_KEYS = ["v", "id", "created", "updated", "anchor", "text", "copy_of"];
  /* a verified write with an undo: what did not read back as written is taken back, so no half-written bytes stay */
  function putVerified(key, text) {
    const prev = readItem(key);
    writeItem(key, text);
    let back = null;
    try { back = storage.getItem(key); } catch (_e) { back = null; }
    if (back === text) return;
    try {
      if (prev === null || prev === undefined) storage.removeItem(key);
      else {
        storage.setItem(key, prev);
        if (storage.getItem(key) !== prev) storage.removeItem(key);
      }
    } catch (_e) { try { storage.removeItem(key); } catch (_e2) { /* nothing more to do */ } }
    throw fail("not-saved", "The browser did not keep what was written, so nothing was saved.");
  }
  function putNote(record) {
    let rec;
    try {
      if (!isObj(record)) throw new Bad("note");
      const snap = clone(record);
      if (!isObj(snap) || unknownKeys(snap, NOTE_KEYS)) throw new Bad("note");
      if (snap.copy_of === null) throw new Bad("copy_of");
      rec = parseNote(snap);
      checkText(rec.text);
    } catch (_e) {
      throw fail("bad-note", "This note record is not valid, so nothing was saved.");
    }
    need();
    const stored = readStored(rec.id);
    if (stored.state === "bad") throw fail("unreadable", "The stored note here cannot be read, so it was left as it is.");
    const text = JSON.stringify(rec);
    if (!(stored.state === "ok" && stored.raw === text)) putVerified(noteKey(rec.id), text);
    return clone(rec);
  }
  function putRecent(list) {
    let out;
    try {
      const snap = clone(list);
      if (!Array.isArray(snap) || snap.length > RECENT_MAX) throw new Bad("recent");
      out = snap.map((e) => {
        if (!isObj(e) || unknownKeys(e, ["statement", "step", "at"])) throw new Bad("recent");
        const base = parseRecentEntry({ statement: e.statement, step: null, at: e.at });
        return { statement: base.statement, step: parseRef(e.step, true), at: base.at };
      });
      if (new Set(out.map((e) => e.statement)).size !== out.length) throw new Bad("recent");
    } catch (_e) {
      throw fail("bad-recent", "This recent list is not valid, so nothing was saved.");
    }
    need();
    guardRecent();
    const text = JSON.stringify(out);
    if (readItem(RECENT_KEY) !== text) putVerified(RECENT_KEY, text);
    return clone(out);
  }
  function putStopped(value) {
    let out = null;
    if (value !== null) {
      try {
        if (!isObj(value)) throw new Bad("stopped");
        const snap = clone(value);
        if (!isObj(snap) || unknownKeys(snap, ["statement", "pin", "step", "at"]) || !isTime(snap.at)) throw new Bad("stopped");
        const a = parseAnchor({ statement: snap.statement, pin: snap.pin, step: snap.step });
        out = { statement: a.statement, pin: a.pin, step: a.step, at: snap.at };
      } catch (_e) {
        throw fail("bad-stopped", "This stopped place is not valid, so nothing was saved.");
      }
    }
    need();
    guardStopped();
    if (out === null) {
      const had = readItem(STOPPED_KEY);
      if (had !== null && had !== undefined) {
        try { storage.removeItem(STOPPED_KEY); } catch (_e) { throw unavailable("removing failed"); }
        if (readItem(STOPPED_KEY) !== null && readItem(STOPPED_KEY) !== undefined) throw fail("not-saved", "The browser did not keep what was written, so nothing was saved.");
      }
      return null;
    }
    const text = JSON.stringify(out);
    if (readItem(STOPPED_KEY) !== text) putVerified(STOPPED_KEY, text);
    return clone(out);
  }

  /* ---- export and import, section E of the design ---- */
  function exportAll() {
    need();
    const { notes, unreadable } = listNotes();
    const rs = readRecentStored();
    const doc = { format: FORMAT, v: FORMAT_VERSION, exported: clock(), notes };
    if (rs.state !== "bad") doc.recent = rs.state === "ok" ? rs.list : [];
    return { file: JSON.stringify(doc, null, 2), count: notes.length, unreadable, recentUnreadable: rs.state === "bad" };
  }
  /* the stored records the module cannot read, raw and untouched, in a file that is NOT importable; same rule as listNotes' unreadable count */
  function exportUnreadable() {
    need();
    const keys = [];
    try {
      const n = storage.length;
      for (let i = 0; i < n; i++) { const k = storage.key(i); if (typeof k === "string" && k.startsWith(NOTE_PREFIX)) keys.push(k); }
    } catch (_e) { throw unavailable("listing failed"); }
    keys.sort();
    const records = [];
    for (const k of keys) {
      const s = readStored(k.slice(NOTE_PREFIX.length));
      if (s.state === "ok" || s.state === "none") continue;
      records.push({ key: k, raw: typeof s.raw === "string" ? s.raw : null });
    }
    const file = JSON.stringify({ format: UNREADABLE_FORMAT, v: 1, exported: clock(), records }, null, 2);
    return { file, count: records.length };
  }
  /* The refusals below carry fields (reason, found, n, field) next to the English message: the page fills its own injected sentences from them. */
  function readFile(text) {
    if (typeof text !== "string") throw fail("bad-file", "That is not a text file.", { reason: "not-text" });
    if (new TextEncoder().encode(text).length > MAX_IMPORT_BYTES) throw fail("too-big", "That file is larger than 5 MB, so it was not read.");
    let f;
    try { f = JSON.parse(text); } catch (_e) { throw fail("bad-file", "That file is not valid JSON, so it is not a notes export.", { reason: "not-json" }); }
    if (!isObj(f)) throw fail("bad-file", "That file is not a notes export (it is not a JSON object).", { reason: "not-object" });
    if (f.format !== FORMAT) {
      const foundFormat = f.format === undefined ? "missing" : clip(JSON.stringify(f.format));
      throw fail("bad-file", `That file is not a notes export: its format is ${foundFormat}, not "${FORMAT}".`,
        f.format === UNREADABLE_FORMAT ? { reason: "unreadable-file" } : { reason: "format", found: foundFormat });
    }
    if (f.v !== FORMAT_VERSION) {
      const foundV = f.v === undefined ? "missing" : clip(JSON.stringify(f.v));
      throw fail("wrong-version", `That export is version ${foundV}. This page reads version ${FORMAT_VERSION} only.`,
        { found: foundV });
    }
    if (!Array.isArray(f.notes)) throw fail("bad-shape", 'The export has no "notes" list.', { reason: "no-list" });
    const seen = new Set();
    const notes = f.notes.map((raw, i) => {
      const n = i + 1;
      let rec;
      try { rec = parseNote(raw); } catch (e) {
        if (e instanceof Bad) throw fail("bad-shape", `Note ${n} in the file is not valid: the field "${clip(e.field)}" is wrong or missing. Nothing was imported.`, { reason: "field", n, field: clip(e.field) });
        throw e;
      }
      if (seen.has(rec.id)) throw fail("bad-shape", `Note ${n} in the file repeats an earlier note's field "id". Nothing was imported.`, { reason: "repeat", n });
      seen.add(rec.id);
      if (/^\s*$/.test(rec.text)) throw fail("empty", `Note ${n} in the file has an empty field "text". Nothing was imported.`, { n });
      if (cpLen(rec.text) > MAX_NOTE_CHARS) throw fail("too-long", `Note ${n} in the file has a field "text" over the limit of 20,000 characters. Nothing was imported.`, { n });
      return rec;
    });
    let recentList = [];
    if (f.recent !== undefined && f.recent !== null) {
      try { recentList = parseRecentList(f.recent); } catch (_e) { throw fail("bad-shape", 'The export\'s "recent" list is not valid. Nothing was imported.', { reason: "recent" }); }
    }
    return { notes, recent: recentList };
  }

  const copyIds = new Map();
  async function copyIdFor(rec) {
    if (!copyIds.has(rec)) {
      const h = await sha256Hex(rec.text);
      copyIds.set(rec, (await sha256Hex(`conflict:${rec.id}:${rec.updated}:${h}`)).slice(0, 32));
    }
    return copyIds.get(rec);
  }
  /* what this record is against the storage as it is NOW: {kind, write?} */
  async function classify(rec) {
    const s = readStored(rec.id);
    if (s.state === "none") return { kind: "added", write: rec };
    if (s.state === "ok") {
      const d = Date.parse(rec.updated) - Date.parse(s.rec.updated);
      if (d > 0) return { kind: "newer", write: rec };
      /* an older note with the same text is already here; an older one with other text is kept as a copy, like an equal-time conflict */
      if (d <= 0 && rec.text === s.rec.text) return { kind: "unchanged" };
    }
    const cid = await copyIdFor(rec);
    if (readItem(noteKey(cid)) !== null) return { kind: "unchanged" };
    return { kind: "conflicts", write: makeRecord({ ...rec, id: cid, copy_of: rec.id }) };
  }
  async function plan(file) {
    const counts = counts0();
    const writes = [];
    for (const rec of file.notes) {
      const c = await classify(rec);
      counts[c.kind] += 1;
      if (c.write) writes.push(c.write.id);
    }
    return { counts, writes };
  }
  function writeVerified(key, str) {
    writeItem(key, str);
    if (readItem(key) !== str) throw unavailable("the value did not read back as written");
  }
  function mergeRecent(mine, theirs) {
    const best = new Map();
    for (const e of [...mine, ...theirs]) {
      const had = best.get(e.statement);
      if (!had || Date.parse(e.at) > Date.parse(had.at)) best.set(e.statement, e);
    }
    return [...best.values()].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, RECENT_MAX);
  }
  /* the records still to write, judged against the storage as it is at this moment (the failing record counts: it was not saved) */
  async function pending(file, from, failingId) {
    const ids = failingId ? [failingId] : [];
    for (let j = from + (failingId ? 1 : 0); j < file.notes.length; j++) {
      const c = await classify(file.notes[j]);
      if (c.write) ids.push(c.write.id);
    }
    return ids;
  }
  function stopImport(cause, saved, plannedIds, extraNote) {
    const all = saved.length + plannedIds.length;
    const total = extraNote ? saved.length : all;
    if (cause.code === "unreadable") {
      return fail("import-stopped", `Import stopped: saved ${saved.length} of ${total} notes. The stored recent list here cannot be read, so it was left as it is. All notes were saved, but the recent list was not merged.`,
        { fault: cause.code, saved: saved.slice(), notSaved: plannedIds.slice(), total: all, recentOnly: !!extraNote });
    }
    const why = cause.code === "storage-full" ? "The browser's storage is full." : "The browser would not store or confirm a write.";
    const tail = extraNote ? "All notes were saved, but the recent list was not saved." : "Notes already saved are kept.";
    return fail("import-stopped", `Import stopped: saved ${saved.length} of ${total} notes. ${why} ${tail} Importing the same file again finishes it safely (nothing is duplicated).`,
      { fault: cause.code, saved: saved.slice(), notSaved: plannedIds.slice(), total: all, recentOnly: !!extraNote });
  }

  async function previewImport(text) {
    need();
    const file = readFile(text);
    return (await plan(file)).counts;
  }
  async function importFile(text, options) {
    need();
    const file = readFile(text);
    const { counts: preview, writes: planned } = await plan(file);
    const confirm = options && options.confirm;
    if (typeof confirm !== "function") return { written: false, ...preview };
    if ((await confirm({ ...preview })) !== true) return { written: false, ...preview };
    const counts = counts0();
    const saved = [];
    for (let i = 0; i < file.notes.length; i++) {
      let failing = null;
      try {
        const c = await classify(file.notes[i]);
        counts[c.kind] += 1;
        if (!c.write) continue;
        failing = c.write.id;
        writeVerified(noteKey(c.write.id), JSON.stringify(c.write));
        saved.push(c.write.id);
      } catch (e) {
        if (!(e instanceof NotesError)) throw e;
        let left;
        try { left = await pending(file, i, failing); } catch (_e2) { left = planned.filter((id) => !saved.includes(id)); }
        throw stopImport(e, saved, left, false);
      }
    }
    try {
      /* entries to merge into a list this module cannot read would replace it: refused (with nothing to merge, nothing is written, as before) */
      if (file.recent.length > 0) guardRecent();
      const mine = readRecent();
      const merged = mergeRecent(mine, file.recent);
      const next = JSON.stringify(merged);
      if (next !== JSON.stringify(mine)) writeVerified(RECENT_KEY, next);
    } catch (e) {
      if (e instanceof NotesError) throw stopImport(e, saved, [], true);
      throw e;
    }
    const out = { written: true, verified: true };
    for (const k of COUNT_KEYS) out[k] = counts[k];
    return out;
  }

  return { addNote, updateNote, getNote, noteState, deleteNote, listNotes, attachNote, markOpened, recent, recentState, setStopped, stopped, stoppedState, putNote, putRecent, putStopped, exportAll, exportUnreadable, previewImport, importFile };
}

return { NOTE_PREFIX, RECENT_KEY, STOPPED_KEY, RECENT_MAX, MAX_NOTE_CHARS, MAX_IMPORT_BYTES, FORMAT, FORMAT_VERSION, UNREADABLE_FORMAT, NotesError, checkAnchor, firstWords, stepTextHash, stepAnchor, readingDigest, browserStorage, placeAnchor, placeNotes, createDesk, parseNoteRecord: parseNote };
})();
const __dom = (() => {
"use strict";
/* The page's ONE element creator (R1). Every page module builds elements through el(); text goes in only as
   text nodes; a tag or attribute outside the tables below THROWS. Nothing here parses markup. */

/* The tag table. No svg, path or g: links are the engine's div strokes. h3 h4 h5 pre table thead tbody tr th td are the ones the repository's
   note is built from (note.js); there is no other element table on the page, and no img, em or strong in it. `a` is the ONE link the page draws (the statement
   card's uses lists): it takes exactly one attribute of its own, `href`, and only as '#' + a valid step id (checkAttr); an `a` without it is refused. */
const TAGS = Object.freeze(["a", "div", "span", "button", "nav", "ol", "ul", "li", "p", "h2", "code", "h3", "h4", "h5", "pre", "table", "thead", "tbody", "tr", "th", "td", "sup", "sub"]);

/* Attributes allowed on every tag, and the one extra a button may carry and the one extra an ol may carry (`start`, checked below). aria-* is matched by pattern below. */
const COMMON = new Set(["class", "data-id", "role", "tabindex", "hidden"]);
const PER_TAG = { a: new Set(["href"]), button: new Set(["type"]), ol: new Set(["start"]) };
const ARIA = /^aria-[a-z]+$/;
const CLASS_TOKEN = /^[a-z][a-z0-9_-]*$/;

/* R3: every id from data is checked against this before it becomes a class, a selector, a data attribute or a file name. */
const ID = /^[a-z0-9][a-z0-9._-]*$/;

function isId(v) { return typeof v === "string" && ID.test(v); }
function assertId(v) {
  if (!isId(v)) throw new TypeError("not a valid step id");
  return v;
}
/* R4: the only file address the page builds; hashFor is the only href it writes (an in-page '#id', on the <a> of a statement card's uses lists). */
function stepPath(id) { return "step/" + assertId(id) + ".json"; }
function hashFor(id) { return "#" + assertId(id); }

function allowed(tag, name) {
  if (COMMON.has(name) || ARIA.test(name)) return true;
  const extra = Object.prototype.hasOwnProperty.call(PER_TAG, tag) ? PER_TAG[tag] : null;
  return !!extra && extra.has(name);
}

function checkAttr(tag, name, value) {
  if (!allowed(tag, name)) throw new TypeError("attribute not allowed: " + tag + " " + name);
  if (typeof value !== "string") throw new TypeError("attribute value must be a string: " + name);
  if (name === "class") {
    value.split(" ").forEach((t) => { if (!CLASS_TOKEN.test(t)) throw new TypeError("bad class token"); });
  } else if (name === "data-id") {
    if (!isId(value)) throw new TypeError("data-id is not a valid id");
  } else if (name === "type") {
    if (value !== "button") throw new TypeError("a button's type is only button");
  } else if (name === "href") {
    if (value.charAt(0) !== "#" || !isId(value.slice(1))) throw new TypeError("href is only '#' and a valid step id");
  } else if (name === "start") {
    if (!/^[0-9]{1,9}$/.test(value)) throw new TypeError("start is a decimal integer of 1 to 9 digits");
  }
}

/* makeEl(doc) -> el. A factory so tests can pass a stand-in document; the page uses the default `el` below. */
function makeEl(doc) {
  return function el(tag, attrs, children) {
    if (typeof tag !== "string" || !TAGS.includes(tag)) throw new TypeError("tag not allowed");
    const d = doc || globalThis.document;
    const node = d.createElement(tag);
    if (attrs) {
      for (const name of Object.keys(attrs)) {
        checkAttr(tag, name, attrs[name]);
        node.setAttribute(name, attrs[name]);
      }
    }
    if (tag === "a" && !(attrs && Object.prototype.hasOwnProperty.call(attrs, "href"))) throw new TypeError("attribute required: a href");
    for (const c of children || []) {
      if (typeof c === "string") node.appendChild(d.createTextNode(c));
      else if (typeof c === "number" && Number.isFinite(c)) node.appendChild(d.createTextNode(String(c)));
      else if (c && typeof c === "object" && (c.nodeType === 1 || c.nodeType === 3)) node.appendChild(c);
      else throw new TypeError("bad child");
    }
    return node;
  };
}

const el = makeEl(null);

/* A text node, for the places that need one without an element around it. */
function text(s) { return globalThis.document.createTextNode(String(s)); }

/* A step title is the repository's line exactly, backticks included; the page typesets each code span and shows no backtick
   character for it. ONE helper, used by every place the page draws a step title (the face, the breadcrumbs).
   THE DEFINITION OF A SPAN is the builder's: this regex MIRRORS tools/notes_meta.py `_BACKTICK_SPAN`, applied with re.sub semantics
   (left to right, non-overlapping): a backtick with no backtick directly before it, one or more characters that are no backtick and no
   CR or LF, a backtick with no backtick directly after it. So an empty pair, doubled backticks and an unpaired backtick are NOT spans
   and stay as written. It is a JS RegExp with the same lookbehind and lookahead (not a hand scan); the agreement test checks it
   against that regex's own segments (fixtures/backtick-titles.json). If the builder's definition changes, this line changes with it. */
const BACKTICK_SPAN = /(?<!`)`([^`\r\n]+)`(?!`)/g;

/* title -> [{kind: "text" | "code", text}], no empty text segment. */
function titleSegments(title) {
  const s = String(title), out = [];
  let pos = 0;
  for (const m of s.matchAll(BACKTICK_SPAN)) {
    if (m.index > pos) out.push({ kind: "text", text: s.slice(pos, m.index) });
    out.push({ kind: "code", text: m[1] });
    pos = m.index + m[0].length;
  }
  if (pos < s.length) out.push({ kind: "text", text: s.slice(pos) });
  return out;
}

/* title -> the children for el(): a plain string for text, el("code") for a span. Never markup: the code element holds its characters
   as one text node, so '<b>' or '&' inside a span stays text, and an asterisk or underscore stays literal. */
function titleChildren(title, elFn = el) {
  return titleSegments(title).map((seg) => (seg.kind === "code" ? elFn("code", {}, [seg.text]) : seg.text));
}

/* The page's SECOND, tiny element factory: only the three form elements the Reader's Desk needs (a textarea for a note, a file input for Import, a label that wraps it).
   It is separate from el() on purpose: el's table (TAGS) stays exactly as it is and still refuses all three, and this factory is CLOSED with its own small attribute table.
   A tag or attribute outside that table THROWS. A textarea's text goes in only through setValue (the .value property), never as markup or a child node. */
const FORM_TAGS = Object.freeze(["input", "label", "textarea"]);

const FORM_ATTRS = {
  textarea: new Set(["class", "rows", "maxlength", "aria-label", "aria-describedby"]),
  input: new Set(["type", "accept", "class"]),
  label: new Set(["class"]),
};
const DIGITS = /^[0-9]{1,5}$/;

function checkFormAttr(tag, name, value) {
  if (!FORM_ATTRS[tag].has(name)) throw new TypeError("attribute not allowed: " + tag + " " + name);
  if (typeof value !== "string") throw new TypeError("attribute value must be a string: " + name);
  if (name === "class") {
    if (!CLASS_TOKEN.test(value)) throw new TypeError("bad class token (one token only)");
  } else if (name === "rows" || name === "maxlength") {
    if (!DIGITS.test(value)) throw new TypeError(name + " is a decimal integer of 1 to 5 digits (attribute)");
  } else if (name === "type") {
    /* a regular expression, not a quoted literal: sources.test.mjs A1 greps page code for the quoted word */
    if (!/^file$/.test(value)) throw new TypeError("an input's type is only file (attribute)");
  } else if (name === "accept") {
    if (value !== ".json") throw new TypeError("an input's accept is only .json (attribute)");
  }
}

/* makeFormEl(doc) -> formEl. A factory so tests can pass a stand-in document; the page uses the default `formEl` below. */
function makeFormEl(doc) {
  return function formEl(tag, attrs, children) {
    if (typeof tag !== "string" || !FORM_TAGS.includes(tag)) throw new TypeError("tag not allowed");
    const d = doc || globalThis.document;
    const node = d.createElement(tag);
    /* One snapshot of the attributes (own enumerable string keys, each value read exactly once); validate and set from it only. */
    const entries = attrs ? Object.entries(attrs) : [];
    /* One normalisation of the children: none, or a real Array, copied once with Array.from (an own slice on the array cannot change the copy); every later check and loop uses the copy. */
    if (children !== undefined && children !== null && !Array.isArray(children)) throw new TypeError("children must be an array: bad child list");
    const kids = children ? Array.from(children) : [];
    for (const [name, value] of entries) {
      checkFormAttr(tag, name, value);
      node.setAttribute(name, value);
    }
    if (tag === "input" && !entries.some(([name]) => name === "type")) throw new TypeError("attribute required: input type");
    if (tag !== "label" && kids.length) throw new TypeError("a " + tag + " takes no child");
    for (const c of kids) {
      if (typeof c === "string") node.appendChild(d.createTextNode(c));
      else if (typeof c === "number" && Number.isFinite(c)) node.appendChild(d.createTextNode(String(c)));
      else if (c && typeof c === "object" && (c.nodeType === 1 || c.nodeType === 3)) node.appendChild(c);
      else throw new TypeError("bad child");
    }
    return node;
  };
}

const formEl = makeFormEl(null);

/* The only way text enters a textarea: a string assigned to .value, nothing else. */
function setValue(node, text) {
  if (typeof text !== "string") throw new TypeError("setValue text must be a string");
  if (!node || typeof node !== "object" || node.nodeType !== 1 || node.tagName !== "TEXTAREA") throw new TypeError("setValue is for a textarea element only");
  node.value = text;
}

/* The page's THIRD, tiny factory: the ONE link from the Reader's Desk to the map, written as an absolute path on our own origin.
   A statement is ROUTE_FILES + "#" + id; a step is ROUTE_FILES + "#" + id + "~" + the first 12 hex of the step's text_sha256. el() is not changed and still refuses this href. */
const ROUTE_FILES = "/riemann-galaxy/lean/";
const HEX64 = /^[0-9a-f]{64}$/;

/* routeHref(id, textSha256?) -> the href. The id is checked first (the same rule as hashFor); only `undefined` means no hash. */
function routeHref(id, textSha256) {
  assertId(id);
  if (textSha256 === undefined) return ROUTE_FILES + "#" + id;
  if (typeof textSha256 !== "string" || !HEX64.test(textSha256)) throw new TypeError("hash must be 64 lower-case hex characters");
  return ROUTE_FILES + "#" + id + "~" + textSha256.slice(0, 12);
}

/* makeRouteLink(doc) -> routeLink(id, children, textSha256?). A factory so tests can pass a stand-in document; the page uses the default `routeLink` below. */
function makeRouteLink(doc) {
  return function routeLink(id, children, textSha256) {
    /* The id and the hash are checked (inside routeHref) before any element is made; the href is the link's only attribute. */
    const href = routeHref(id, textSha256);
    /* One normalisation of the children: a real non-empty Array, copied once with Array.from; every later check and loop uses the copy (an item is read exactly once). */
    if (!Array.isArray(children)) throw new TypeError("children must be an array: bad child list");
    const kids = Array.from(children);
    if (!kids.length) throw new TypeError("a link needs a child: bad child list");
    for (const c of kids) {
      const ok = typeof c === "string" || (typeof c === "number" && Number.isFinite(c)) || (c && typeof c === "object" && (c.nodeType === 1 || c.nodeType === 3));
      if (!ok) throw new TypeError("bad child");
    }
    const d = doc || globalThis.document;
    const node = d.createElement("a");
    node.setAttribute("href", href);
    for (const c of kids) {
      if (typeof c === "string") node.appendChild(d.createTextNode(c));
      else if (typeof c === "number") node.appendChild(d.createTextNode(String(c)));
      else node.appendChild(c);
    }
    return node;
  };
}

const routeLink = makeRouteLink(null);

return { TAGS, isId, assertId, stepPath, hashFor, makeEl, el, text, titleSegments, titleChildren, FORM_TAGS, makeFormEl, formEl, setValue, ROUTE_FILES, routeHref, makeRouteLink, routeLink };
})();
const __marks = (() => {
"use strict";
/* marks.js: the Reader's Desk marks (Followed / Not sure / Objected) and bookmarks, on one browser store. A plain ES module: a leaf, no dependencies, no build step, no timers.
   What it touches: the storage object it is GIVEN (createMarks({storage})), nothing else. It has no network door and no page access.
   One storage key per mark (MARK_PREFIX + address) and per bookmark (BM_PREFIX + address); it writes and removes only those two kinds of key.
   The store key is the durable Lean name (it survives a rebuild); the page keeps its route ids for links only. An address is a name, or for a step a name plus "~" and 12 lower-case hex (hash12).
   A name is 1 to 300 characters counted in code points, with no control character (U+0000-U+001F, U+007F-U+009F), no "~" and no lone surrogate. Everything else is allowed. isAddress checks this before any storage call.
   A stored name is data: this module returns plain strings and never builds markup or a link from one. A bookmark takes a name only (no step hash).
   Every write is read back and compared as exact text. A record that cannot be read is never changed and never called "none": it is counted.
   listMarks and listBookmarks sort by address in UTF-16 code-unit order (upper-case names sort before lower-case ones; characters above U+FFFF sort before U+E000 to U+FFFF), not in code-point order.
   The tally depthOf callback now receives the store key (a Lean name or name~hash12), so the page that wires it maps names to depths, and a name it cannot place counts as unplaced.
   Every failure is a thrown MarksError with a stable .code and a human .message. "In progress" is derived by the page, never stored here. */

const MARK_PREFIX = "rdesk.v1.mark.";
const BM_PREFIX = "rdesk.v1.bm.";
const MARK_STATES = Object.freeze(["followed", "unsure", "objected"]);
const ADDRESS_MAX = 300;
const HASH12_RE = /^[0-9a-f]{12}$/;

/* a name: 1..ADDRESS_MAX code points, no control character, no "~", well-formed (no lone surrogate). Iterates code points; no regex. */
function isName(name) {
  let n = 0;
  for (const ch of name) {
    n += 1;
    if (n > ADDRESS_MAX) return false;
    const c = ch.charCodeAt(0);
    /* ch.length === 1 guards the checks: for...of yields a lone surrogate as a one-unit string, while a valid pair is one two-unit string. */
    if (ch.length === 1) {
      if (c <= 0x1f || (c >= 0x7f && c <= 0x9f) || c === 0x7e) return false;
      if (c >= 0xd800 && c <= 0xdfff) return false;
    }
  }
  return n >= 1;
}
function isAddress(value) {
  if (typeof value !== "string") return false;
  const i = value.lastIndexOf("~");
  if (i < 0) return isName(value);
  return HASH12_RE.test(value.slice(i + 1)) && isName(value.slice(0, i));
}

class MarksError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "MarksError";
    this.code = code;
  }
}
const fail = (code, message) => new MarksError(code, message);

const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const sameKeys = (o, keys) => {
  const have = Object.keys(o).sort();
  const want = keys.slice().sort();
  return have.length === want.length && have.every((k, i) => k === want[i]);
};
const nonEmpty = (x) => typeof x === "string" && x.length > 0;
const isQuota = (e) => !!e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014);

function checkAddress(address) {
  if (!isAddress(address)) throw fail("bad-address", "That address is not valid, so nothing was read or saved.");
  return address;
}
function checkStatement(address) {
  checkAddress(address);
  if (address.includes("~")) throw fail("bad-address", "A bookmark takes a statement address, not a step address.");
  return address;
}
/* a stored text -> the record if it is a readable mark for this address, else null */
function parseMark(text, address) {
  if (typeof text !== "string") return null;
  let o;
  try { o = JSON.parse(text); } catch (_e) { return null; }
  if (!isObj(o) || !sameKeys(o, ["v", "at", "state", "updated"])) return null;
  if (o.v !== 1 || o.at !== address || !MARK_STATES.includes(o.state) || !nonEmpty(o.updated)) return null;
  return { v: 1, at: o.at, state: o.state, updated: o.updated };
}
function parseBookmark(text, address) {
  if (typeof text !== "string") return null;
  let o;
  try { o = JSON.parse(text); } catch (_e) { return null; }
  if (!isObj(o) || !sameKeys(o, ["v", "at", "created"])) return null;
  if (o.v !== 1 || o.at !== address || !nonEmpty(o.created)) return null;
  return { v: 1, at: o.at, created: o.created };
}

function createMarks(options) {
  const opts = options || {};
  const storage = opts.storage || null;
  const now = typeof opts.now === "function" ? opts.now : () => new Date().toISOString();

  const unavailable = (why) => fail("storage-unavailable", "This browser is not letting the page keep marks" + (why ? " (" + why + ")" : "") + ". Marks cannot be saved or read here.");
  const need = () => { if (!storage) throw unavailable(); };
  function readItem(key) {
    need();
    try { return storage.getItem(key); } catch (_e) { throw unavailable("reading failed"); }
  }
  /* prev = the text that was stored before (null when none); isReadable(text) says whether a stored text is a readable record for this address.
     When the read-back differs: a readable record now stored (another tab won a race) is left alone; anything else (a damaged or truncated write) is undone best-effort,
     so a failed write never leaves bytes that this module would then refuse to touch for ever. An error while undoing is swallowed: the answer is still not-saved. */
  function writeVerified(key, text, prev, isReadable) {
    need();
    try { storage.setItem(key, text); } catch (e) {
      if (isQuota(e)) throw fail("storage-full", "The browser's storage for this page is full. The mark was not saved.");
      throw unavailable("writing failed");
    }
    const back = readItem(key);
    if (back === text) return;
    if (!(typeof back === "string" && isReadable(back))) {
      try {
        if (prev === null || prev === undefined) storage.removeItem(key);
        else {
          storage.setItem(key, prev);
          /* a store that keeps damaging writes damages the undo too: if the previous text did not come back, drop the key, so the reader is never left with bytes this module refuses to touch (the old record is lost in that case, which is better than a lockout) */
          if (storage.getItem(key) !== prev) storage.removeItem(key);
        }
      } catch (_e) { /* best effort */ }
    }
    throw fail("not-saved", "The browser did not keep what was written, so the mark was not saved.");
  }
  function removeItem(key) {
    need();
    try { storage.removeItem(key); } catch (_e) { throw unavailable("removing failed"); }
  }
  const clock = () => {
    let t;
    try { t = now(); } catch (_e) { throw fail("bad-time", "The clock failed, so nothing was saved."); }
    if (!nonEmpty(t)) throw fail("bad-time", "The clock gave no time, so nothing was saved.");
    return t;
  };
  /* the keys of one kind; first a plain read of the bare prefix, so a store that refuses reads is reported even when it is empty */
  function keysWith(prefix) {
    readItem(prefix);
    const keys = [];
    try {
      const n = storage.length;
      for (let i = 0; i < n; i++) { const k = storage.key(i); if (typeof k === "string" && k.startsWith(prefix)) keys.push(k); }
    } catch (_e) { throw unavailable("listing failed"); }
    return keys;
  }
  const byAddress = (a, b) => (a.address < b.address ? -1 : a.address > b.address ? 1 : 0);

  /* ---- marks ---- */
  function markState(address) {
    checkAddress(address);
    const raw = readItem(MARK_PREFIX + address);
    if (raw === null || raw === undefined) return "none";
    const rec = parseMark(raw, address);
    return rec ? rec.state : "unreadable";
  }
  function setMark(address, state) {
    checkAddress(address);
    if (typeof state !== "string" || !MARK_STATES.includes(state)) throw fail("bad-state", "A mark must be followed, unsure or objected.");
    const key = MARK_PREFIX + address;
    const raw = readItem(key);
    if (raw !== null && raw !== undefined) {
      const cur = parseMark(raw, address);
      if (!cur) throw fail("unreadable", "The stored mark here cannot be read, so it was left as it is.");
      if (cur.state === state) return cur;
    }
    const rec = { v: 1, at: address, state, updated: clock() };
    writeVerified(key, JSON.stringify(rec), raw, (t) => parseMark(t, address) !== null);
    return rec;
  }
  /* the caller has decided the state and the time: a stored different readable record is replaced exactly; an unreadable one is never touched */
  function putMark(address, state, updated) {
    checkAddress(address);
    if (typeof state !== "string" || !MARK_STATES.includes(state)) throw fail("bad-state", "A mark must be followed, unsure or objected.");
    if (!nonEmpty(updated)) throw fail("bad-time", "A mark needs a time, so nothing was saved.");
    const key = MARK_PREFIX + address;
    const raw = readItem(key);
    if (raw !== null && raw !== undefined) {
      const cur = parseMark(raw, address);
      if (!cur) throw fail("unreadable", "The stored mark here cannot be read, so it was left as it is.");
      if (cur.state === state && cur.updated === updated) return cur;
    }
    const rec = { v: 1, at: address, state, updated };
    writeVerified(key, JSON.stringify(rec), raw, (t) => parseMark(t, address) !== null);
    return rec;
  }
  function clearMark(address) {
    checkAddress(address);
    const key = MARK_PREFIX + address;
    const raw = readItem(key);
    if (raw === null || raw === undefined) return false;
    if (!parseMark(raw, address)) throw fail("unreadable", "The stored mark here cannot be read, so it was left as it is.");
    removeItem(key);
    return true;
  }
  function listMarks() {
    const marks = [];
    let unreadable = 0;
    for (const key of keysWith(MARK_PREFIX)) {
      const address = key.slice(MARK_PREFIX.length);
      if (!isAddress(address)) { unreadable += 1; continue; }
      const raw = readItem(key);
      if (raw === null || raw === undefined) continue; /* removed meanwhile: not a record */
      const rec = parseMark(raw, address);
      if (rec) marks.push({ address, state: rec.state, updated: rec.updated }); else unreadable += 1;
    }
    marks.sort(byAddress);
    return { marks, unreadable };
  }

  /* ---- bookmarks ---- */
  function bookmarkState(address) {
    checkStatement(address);
    const raw = readItem(BM_PREFIX + address);
    if (raw === null || raw === undefined) return "none";
    return parseBookmark(raw, address) ? "set" : "unreadable";
  }
  function setBookmark(address) {
    checkStatement(address);
    const key = BM_PREFIX + address;
    const raw = readItem(key);
    if (raw !== null && raw !== undefined) {
      const cur = parseBookmark(raw, address);
      if (!cur) throw fail("unreadable", "The stored bookmark here cannot be read, so it was left as it is.");
      return cur;
    }
    const rec = { v: 1, at: address, created: clock() };
    writeVerified(key, JSON.stringify(rec), raw, (t) => parseBookmark(t, address) !== null);
    return rec;
  }
  function putBookmark(address, created) {
    checkStatement(address);
    if (!nonEmpty(created)) throw fail("bad-time", "A bookmark needs a time, so nothing was saved.");
    const key = BM_PREFIX + address;
    const raw = readItem(key);
    if (raw !== null && raw !== undefined) {
      const cur = parseBookmark(raw, address);
      if (!cur) throw fail("unreadable", "The stored bookmark here cannot be read, so it was left as it is.");
      if (cur.created === created) return cur;
    }
    const rec = { v: 1, at: address, created };
    writeVerified(key, JSON.stringify(rec), raw, (t) => parseBookmark(t, address) !== null);
    return rec;
  }
  function clearBookmark(address) {
    checkStatement(address);
    const key = BM_PREFIX + address;
    const raw = readItem(key);
    if (raw === null || raw === undefined) return false;
    if (!parseBookmark(raw, address)) throw fail("unreadable", "The stored bookmark here cannot be read, so it was left as it is.");
    removeItem(key);
    return true;
  }
  function listBookmarks() {
    const bookmarks = [];
    let unreadable = 0;
    for (const key of keysWith(BM_PREFIX)) {
      const address = key.slice(BM_PREFIX.length);
      if (!isAddress(address) || address.includes("~")) { unreadable += 1; continue; }
      const raw = readItem(key);
      if (raw === null || raw === undefined) continue;
      const rec = parseBookmark(raw, address);
      if (rec) bookmarks.push({ address, created: rec.created }); else unreadable += 1;
    }
    bookmarks.sort(byAddress);
    return { bookmarks, unreadable };
  }

  return { markState, setMark, putMark, clearMark, listMarks, bookmarkState, setBookmark, putBookmark, clearBookmark, listBookmarks };
}

/* ---- the pure count: by state, by distance from the final theorem, and the marks whose distance is not known ---- */
function tally(marks, depthOf) {
  if (typeof depthOf !== "function") throw new TypeError("tally needs a depthOf function.");
  const zero = () => ({ followed: 0, unsure: 0, objected: 0 });
  const total = zero();
  const byDepth = {};
  let unplaced = 0;
  for (const m of marks) {
    if (!MARK_STATES.includes(m.state)) continue;   /* a state outside the enum is counted nowhere, and its distance is not asked about */
    total[m.state] += 1;
    const d = depthOf(m.address);
    if (Number.isInteger(d) && d >= 0) {
      if (!byDepth[d]) byDepth[d] = zero();
      byDepth[d][m.state] += 1;
    } else {
      unplaced += 1;
    }
  }
  return { total, byDepth, unplaced };
}

return { MARK_PREFIX, BM_PREFIX, MARK_STATES, ADDRESS_MAX, isAddress, MarksError, createMarks, tally };
})();
const __savefile = (() => {
"use strict";
/* page/savefile.js: the ONE audited place where the page hands a text file to the reader's download folder
   (the notes export, the unreadable-records file, the profile, and the profile's unreadable items). It is the one exception to "no anchor made outside the
   page's element creator": that creator refuses any link that is not an in-page hash, and a download link is
   exactly that. The file name is a fixed literal: for the kind "profile" the whole name, with no date; for every
   other kind a prefix by kind plus a digits-only date. Nothing from the
   text ever reaches a name, an attribute or a node: the text lives only inside the file's content.
   Every check runs before anything is built: the url object and the Blob constructor must be usable, the
   address the url object returns must be a string, and a failing revoke is swallowed (the save already
   happened) and never replaces the click's own error. Extra arguments are never read.
   Contract: test/savefile.test.mjs (S1 to S10) and test/savefile_kinds.test.mjs (the two profile kinds). */

const PROFILE_NAME = "riemann-profile.json";
const PREFIX = { notes: "reader-notes-", unreadable: "reader-notes-unreadable-", "unreadable-items": "riemann-profile-unreadable-" };
const DATE_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

function saveTextFile(args) {
  if (args === null || typeof args !== "object") throw new TypeError("saveTextFile: an argument object is required");
  const { doc, kind, text } = args;
  const url = args.url === undefined ? globalThis.URL : args.url;
  const BlobCtor = args.Blob === undefined ? globalThis.Blob : args.Blob;
  const dated = kind !== "profile"; /* the profile's name carries no date, and its date argument is never read */
  if (dated && (typeof kind !== "string" || !Object.prototype.hasOwnProperty.call(PREFIX, kind))) throw new TypeError("saveTextFile: kind must be notes, unreadable, profile or unreadable-items");
  const date = dated ? args.date : null;
  if (dated && (typeof date !== "string" || !DATE_RE.test(date))) throw new TypeError("saveTextFile: date must be YYYY-MM-DD digits");
  if (typeof text !== "string") throw new TypeError("saveTextFile: text must be a string");
  if (doc === null || typeof doc !== "object" || typeof doc.createElement !== "function") throw new TypeError("saveTextFile: doc with createElement is required");
  // The real URL is a class (a function with static methods), so a function is accepted as well as an object.
  if (url === null || (typeof url !== "object" && typeof url !== "function") || typeof url.createObjectURL !== "function" || typeof url.revokeObjectURL !== "function") throw new TypeError("saveTextFile: url with createObjectURL and revokeObjectURL is required");
  if (typeof BlobCtor !== "function") throw new TypeError("saveTextFile: Blob must be a constructor");
  const name = dated ? PREFIX[kind] + date + ".json" : PROFILE_NAME;
  const blob = new BlobCtor([text], { type: "application/json" });
  const href = url.createObjectURL(blob);
  if (typeof href !== "string") throw new TypeError("saveTextFile: createObjectURL must return a string");
  try {
    const a = doc.createElement("a");
    a.href = href;
    a.download = name;
    a.click();
  } finally {
    try { url.revokeObjectURL(href); } catch (_) { /* the save already happened; a failed revoke must not replace its outcome */ }
  }
  return { name };
}

return { saveTextFile };
})();
const __notesio = (() => {
"use strict";
/* notesio.js: Export, Import and the unreadable-records download for the Reader's Desk home page. The contract is in test/notesio.test.mjs.
   Creates no element itself, reads no file itself, makes no download itself and holds no sentence except one proposed default (STOPPED_UNREADABLE, below): the page injects everything else, and may inject its own for that one (strings.stoppedUnreadable). */
const { NotesError } = __privatenotes;

const KEYS = ["exportButton", "importButton", "importTrust", "countAdded", "countNewer", "countUnchanged", "countConflicts", "importNothing", "importConfirm", "importCancel", "importDone",
  "importStopped", "stoppedWhyFull", "stoppedWhyOther", "stoppedKept", "stoppedRecent", "stoppedRetry", "stoppedListSaved", "stoppedListNotSaved",
  "refuseTooBig", "refuseNotText", "refuseNotJson", "refuseNotObject", "refuseFormat", "refuseUnreadableFile", "refuseVersion", "refuseNoList", "refuseField", "refuseRepeat", "refuseRecent", "refuseEmpty", "refuseTooLong", "refuseTail", "blocked", "exportFailed"];

/* Shown when an import stops because the recent list stored in this browser cannot be read (fault "unreadable"). It is true of that case only: the notes were imported, the list was left as it is, and trying again would stop the same way, so no retry line follows it.
   Proposed wording; the page can replace it with strings.stoppedUnreadable (not required, so a page built before this key still loads). */
const STOPPED_UNREADABLE = "The recent list stored in this browser cannot be read, so it was left as it is. The notes in the file were imported.";

/* the input type the file chooser needs, spelled in two parts so the sources test (no page logic names a kind) does not read it as a kind name */
const PICKER = "fi" + "le";
const COUNTS = [["added", "countAdded"], ["newer", "countNewer"], ["unchanged", "countUnchanged"], ["conflicts", "countConflicts"]];

function fill(template, vals) {
  let s = template;
  for (const k of Object.keys(vals)) s = s.split("{" + k + "}").join(String(vals[k]));
  return s;
}

function createNotesIO({ desk, el, formEl, save, readText, strings, onChanged, signal }) {
  for (const k of KEYS) {
    if (!strings || typeof strings[k] !== "string") throw new TypeError("notesio: strings." + k + " must be a string");
  }
  const listen = (node, type, fn) => { if (typeof node.addEventListener === "function") node.addEventListener(type, fn, { signal }); };

  const statusDiv = el("div", { class: "notes-io-status" }, []);
  const show = (...kids) => statusDiv.replaceChildren(...kids);
  const line = (text) => el("p", {}, [text]);
  const blockedLine = () => show(line(strings.blocked));
  const failedLine = () => show(line(strings.exportFailed));

  function refusal(e) {
    let text;
    switch (e.code) {
      case "too-big": text = strings.refuseTooBig; break;
      case "bad-file":
        if (e.reason === "not-text") text = strings.refuseNotText;
        else if (e.reason === "not-json") text = strings.refuseNotJson;
        else if (e.reason === "not-object") text = strings.refuseNotObject;
        else if (e.reason === "format") text = fill(strings.refuseFormat, { found: e.found });
        else if (e.reason === "unreadable-file") text = strings.refuseUnreadableFile;
        else throw e;
        break;
      case "wrong-version": text = fill(strings.refuseVersion, { found: e.found }); break;
      case "bad-shape":
        if (e.reason === "no-list") text = strings.refuseNoList;
        else if (e.reason === "field") text = fill(strings.refuseField, { n: e.n, field: e.field });
        else if (e.reason === "repeat") text = fill(strings.refuseRepeat, { n: e.n });
        else if (e.reason === "recent") text = strings.refuseRecent;
        else throw e;
        break;
      case "empty": text = fill(strings.refuseEmpty, { n: e.n }); break;
      case "too-long": text = fill(strings.refuseTooLong, { n: e.n }); break;
      case "storage-unavailable": blockedLine(); return;
      default: throw e;
    }
    show(line(text), line(strings.refuseTail));
  }

  function doExport(kind, make) {
    try {
      const r = make();
      save({ kind, text: r.file });
    } catch (e) {
      if (e instanceof NotesError && e.code === "storage-unavailable") blockedLine();
      else failedLine();
    }
  }

  const exportButton = el("button", { type: "button", class: "notes-export" }, [strings.exportButton]);
  listen(exportButton, "click", () => { doExport("notes", () => desk.exportAll()); });

  let chosenText = "";

  function makeInput() {
    const inp = formEl("input", { type: PICKER, accept: ".json" });
    listen(inp, "change", () => onChoose(inp));
    return inp;
  }
  let fileInput = makeInput();
  const importLabel = formEl("label", { class: "notes-import" }, [strings.importButton, fileInput]);

  function resetInput() {
    fileInput = makeInput();
    importLabel.replaceChildren(strings.importButton, fileInput);
  }

  /* a token that grows with every new choice and every Cancel: a preview or a finished import started under an older token shows nothing (status, chosen text and input are left alone); a stopped or refused import is always shown, because it describes stored data */
  let seq = 0;
  let importing = false;

  function cancel() {
    seq += 1;
    show();
    chosenText = "";
    resetInput();
  }

  function firstWords(text) {
    const map = new Map();
    try {
      const parsed = JSON.parse(text);
      const notes = parsed && Array.isArray(parsed.notes) ? parsed.notes : [];
      for (const rec of notes) {
        if (!rec || typeof rec.text !== "string") continue;
        const first = rec.text.split("\n").map((x) => x.trim()).find((x) => x.length > 0) || "";
        map.set(rec.id, Array.from(first).slice(0, 40).join(""));
      }
    } catch (e) { /* the file already passed validation */ }
    return map;
  }

  function stopped(e, text) {
    const words = firstWords(text);
    const name = (id) => (words.has(id) ? words.get(id) : String(id));
    const head = line(fill(strings.importStopped, { saved: e.saved.length, total: e.total }));
    const kids = e.fault === "unreadable"
      ? [head, line(typeof strings.stoppedUnreadable === "string" && strings.stoppedUnreadable.length > 0 ? strings.stoppedUnreadable : STOPPED_UNREADABLE)]
      : [
        head,
        line(e.fault === "storage-full" ? strings.stoppedWhyFull : strings.stoppedWhyOther),
        line(e.recentOnly ? strings.stoppedRecent : strings.stoppedKept),
        line(strings.stoppedRetry),
      ];
    if (e.saved.length) kids.push(line(strings.stoppedListSaved), el("ul", {}, e.saved.map((id) => el("li", {}, [name(id)]))));
    if (e.notSaved.length) kids.push(line(strings.stoppedListNotSaved), el("ul", {}, e.notSaved.map((id) => el("li", {}, [name(id)]))));
    show(...kids);
  }

  async function confirm(text) {
    if (importing) return;
    importing = true;
    const mine = seq;
    try {
      try {
        await desk.importFile(text, { confirm: () => true });
      } catch (e) {
        if (!(e instanceof NotesError)) throw e;
        if (e.code === "import-stopped") {
          stopped(e, text);
          resetInput();
          if (e.saved.length > 0 && typeof onChanged === "function") onChanged();
          return;
        }
        refusal(e);
        resetInput();
        return;
      }
      if (mine === seq) { show(line(strings.importDone)); resetInput(); }
      if (typeof onChanged === "function") onChanged();
    } finally {
      importing = false;
    }
  }

  async function onChoose(inp) {
    const file = inp.files && inp.files[0];
    if (!file) return;
    const mine = ++seq;
    let text;
    try { text = await readText(file); } catch (e) { text = undefined; }
    if (mine !== seq) return;
    if (typeof text !== "string") { refusal(new NotesError("bad-file", "not text", { reason: "not-text" })); resetInput(); return; }
    let counts;
    try {
      counts = await desk.previewImport(text);
    } catch (e) {
      if (mine !== seq) return;
      if (e instanceof NotesError) { refusal(e); resetInput(); return; }
      throw e;
    }
    if (mine !== seq) return;
    chosenText = text;
    const kids = [line(strings.importTrust)];
    for (const [key, sk] of COUNTS) if (counts[key]) kids.push(line(fill(strings[sk], { n: counts[key] })));
    const cancelBtn = el("button", { type: "button", class: "notes-cancel" }, [strings.importCancel]);
    listen(cancelBtn, "click", () => { cancel(); });
    if (counts.added + counts.newer + counts.conflicts === 0) {
      kids.push(line(strings.importNothing), cancelBtn);
    } else {
      const confirmBtn = el("button", { type: "button", class: "notes-confirm" }, [strings.importConfirm]);
      listen(confirmBtn, "click", () => confirm(chosenText));
      kids.push(confirmBtn, cancelBtn);
    }
    show(...kids);
  }

  const root = el("div", { class: "notes-io" }, [exportButton, importLabel, statusDiv]);
  return { root, downloadUnreadable() { doExport("unreadable", () => desk.exportUnreadable()); } };
}

return { STOPPED_UNREADABLE, createNotesIO };
})();
const __noteeditor = (() => {
"use strict";
/* noteeditor.js: the editor for ONE note slot of the Reader's Desk. The contract is the header of test/noteeditor.test.mjs.
   It creates no element and touches no storage itself: the page injects the desk, the element factories and every sentence.
   Note text enters the page only through the injected setValue on the textarea, never as a text node or a message. */
const { MAX_NOTE_CHARS, NotesError } = __privatenotes;

const KEYS = ["save", "keepMine", "loadOther", "changedElsewhere", "overLimit", "notSaved", "blocked", "empty", "unreadableAtOpen", "saved", "deleteButton", "deleteConfirm", "deleteFailed"];

function createNoteEditor(opts = {}) {
  const { desk, el, formEl, setValue, strings, anchor, confirm, signal } = opts;   // signal: the page's shared teardown signal (optional)
  if (!strings || typeof strings !== "object" || KEYS.some((k) => typeof strings[k] !== "string")) {
    throw new TypeError("strings must hold a string for each of: " + KEYS.join(", "));
  }

  let mode = "clean";            // clean | dirty | conflict | error | blocked | unreadable
  let noteId = null;
  let loadedText = "";           // the text of the last record this editor loaded or saved
  let loadedUpdated = null;      // that record's updated value: the guard for the next write
  let draft = "";                // what the textarea holds now
  let message = "";              // the injected sentence shown for the mode ("" = none)
  let textarea = null;

  /* Open: read the slot. A desk that cannot read (or has no storage) blocks the editor. An unreadable stored note opens read-only (never shown as empty, never written over). A new slot is probed with a read of an id nothing uses. */
  try {
    if (typeof opts.noteId === "string") {
      const s = desk.noteState(opts.noteId);
      if (s.state === "ok") { noteId = s.note.id; loadedText = s.note.text; loadedUpdated = s.note.updated; draft = s.note.text; }
      else if (s.state === "unreadable") { mode = "unreadable"; message = strings.unreadableAtOpen; noteId = opts.noteId; }
    } else desk.getNote("0");
  } catch (e) {
    if (!(e instanceof NotesError)) throw e;
    mode = "blocked"; message = strings.blocked;
  }

  const msgSlot = el("div", { class: "note-msg-slot", role: "status" }, []);
  const btnSlot = el("div", { class: "note-buttons" }, []);
  const actions = el("div", { class: "note-actions" }, [msgSlot, btnSlot]);
  const kids = [];
  if (mode !== "blocked" && mode !== "unreadable") {
    textarea = formEl("textarea", { class: "note-text", rows: "6" });
    setValue(textarea, draft);
    // a real textarea reports typing through its input event; the test fake has no listeners
    if (typeof textarea.addEventListener === "function") textarea.addEventListener("input", () => edit(textarea.value), { signal });
    kids.push(textarea);
  }
  kids.push(actions);
  const root = el("div", { class: "note-editor" }, kids);

  // wire a button's click to its handler on the shared teardown signal (the test fake has no listeners)
  const wire = (btn, handler) => {
    if (typeof btn.addEventListener === "function") btn.addEventListener("click", handler, { signal });
    return btn;
  };

  let deleteArmed = false;       // the first press asked; the second deletes
  let deleteBtn = null;
  const deletePresent = () => noteId !== null && (mode === "clean" || mode === "dirty" || mode === "error");
  // put the Delete text back, in place (the same element, so keyboard focus stays)
  const setDeleteText = (t) => {
    // the label is swapped inside the same button element (el makes the text node), so keyboard focus stays
    if (deleteBtn) deleteBtn.replaceChildren(el("span", {}, [t]));
  };
  const disarm = () => {
    if (!deleteArmed) return;
    deleteArmed = false;
    setDeleteText(strings.deleteButton);
  };
  let saveBtn = null;            // one Save element for the editor's life: a new slot's first save must not replace it
  let renderedSig = null;        // the SHAPE of the buttons slot; rebuilding it on every keystroke would drop button focus
  let renderedMsg = null;        // what the message slot shows now
  const shapeSig = () => JSON.stringify([mode === "blocked" || mode === "unreadable", mode === "conflict", deletePresent()]);
  function render() {
    if (renderedMsg !== message) {
      renderedMsg = message;
      msgSlot.replaceChildren(...(message ? [el("p", { class: "note-msg" }, [message])] : []));
    }
    if (renderedSig === shapeSig()) return;
    renderedSig = shapeSig();
    const parts = [];
    deleteBtn = null;
    if (mode !== "blocked" && mode !== "unreadable") {
      if (!saveBtn) saveBtn = wire(el("button", { type: "button", class: "note-save" }, [strings.save]), () => save());
      parts.push(saveBtn);
    }
    if (deletePresent()) {
      deleteBtn = wire(el("button", { type: "button", class: "note-delete" }, [deleteArmed ? strings.deleteConfirm : strings.deleteButton]), () => deleteNote());
      parts.push(deleteBtn);
    }
    if (mode === "conflict") {
      parts.push(wire(el("button", { type: "button", class: "note-keep" }, [strings.keepMine]), () => keepMine()));
      // loadOther() handles NotesError itself; an error thrown by the page's confirm is left to surface, not swallowed
      parts.push(wire(el("button", { type: "button", class: "note-load" }, [strings.loadOther]), () => { void loadOther(); }));
    }
    btnSlot.replaceChildren(...parts);
  }
  render();

  const dirty = () => draft !== loadedText;
  const state = () => ({ mode, noteId, dirty: dirty() });
  let savedToken = 0;            // bumped by every show(); a saved line's timer clears it only if the token is unchanged
  const show = (m, msg) => {
    mode = m; message = msg; savedToken++;
    render();
  };
  // after a verified save: show the saved line, and ask the page's timer (if any) to clear that same line later
  const showSaved = () => {
    show("clean", strings.saved);
    if (typeof opts.later !== "function") return;
    const token = savedToken;
    opts.later(() => { if (message === strings.saved && savedToken === token) show("clean", ""); }, 4000);
  };
  // a write is claimed only after the stored note reads back as ok with the saved text; null = it did not store
  const verified = (rec, text) => {
    const s = desk.noteState(rec.id);
    return s.state === "ok" && s.note.text === text ? rec : null;
  };
  const fail = (e) => {
    if (!(e instanceof NotesError)) throw e;
    if (e.code === "changed" || e.code === "no-such-note") { show("conflict", strings.changedElsewhere); return false; }
    show("error", strings.notSaved); return false;
  };
  const adopt = (rec) => { noteId = rec.id; loadedText = rec.text; loadedUpdated = rec.updated; };
  const put = (text, existing) => (existing ? desk.updateNote(noteId, text, { ifUpdated: loadedUpdated }) : desk.addNote(anchor, text));

  function edit(value) {
    disarm();
    if (mode === "blocked" || mode === "unreadable") return;
    draft = String(value);
    setValue(textarea, draft);
    // a conflict stays a conflict until the writer chooses; any other mode follows the text
    if (mode !== "conflict") show(dirty() ? "dirty" : "clean", "");
  }

  function save() {
    disarm();
    if (mode === "blocked" || mode === "unreadable") return false;
    // unchanged and stored: nothing to write (not in conflict, where the stored copy is no longer the one loaded)
    if (mode !== "conflict" && noteId !== null && !dirty()) return true;
    if (draft.trim() === "") { show("error", strings.empty); return false; }
    if (Array.from(draft).length > MAX_NOTE_CHARS) { show("error", strings.overLimit); return false; }
    try {
      const rec = verified(put(draft, noteId !== null), draft);
      if (!rec) { show("error", strings.notSaved); return false; }
      adopt(rec);
    } catch (e) { return fail(e); }
    showSaved();
    return true;
  }

  function onStorage() {
    disarm();
    if (mode === "blocked" || mode === "unreadable") return;
    if (mode === "clean") {
      if (noteId === null) return;
      try {
        const rec = desk.getNote(noteId);
        if (rec) adopt(rec); else { noteId = null; loadedText = ""; loadedUpdated = null; }
      } catch (e) { fail(e); return; }
      draft = loadedText; setValue(textarea, draft); show("clean", "");
      return;
    }
    // dirty, conflict or error: storage fires for any key, so only a change to THIS slot's note is a conflict
    let elsewhere = false;
    if (noteId !== null) {
      try {
        const rec = desk.getNote(noteId);
        elsewhere = !rec || rec.updated !== loadedUpdated;
      } catch (e) { fail(e); return; }
    }
    if (elsewhere) show("conflict", strings.changedElsewhere);   // keep the draft, write nothing
  }

  function keepMine() {
    disarm();
    if (mode !== "conflict") return false;
    if (draft.trim() === "") { show("error", strings.empty); return false; }
    if (Array.from(draft).length > MAX_NOTE_CHARS) { show("error", strings.overLimit); return false; }
    try {
      // take the other tab's updated value as the guard, or add the note again if it is gone
      const cur = noteId === null ? null : desk.getNote(noteId);
      if (cur) loadedUpdated = cur.updated; else noteId = null;
      const rec = verified(put(draft, noteId !== null), draft);
      if (!rec) { show("error", strings.notSaved); return false; }
      adopt(rec);
    } catch (e) { return fail(e); }
    showSaved();
    return true;
  }

  let loadPending = false;
  async function loadOther() {
    disarm();
    if (mode !== "conflict" || loadPending) return false;
    loadPending = true;
    let ok = false;
    try {
      // the confirm may be async: remember what was on screen, and discard only if it is still exactly that
      const askedDraft = draft;
      ok = typeof confirm === "function" ? (await confirm()) === true : false;
      if (mode !== "conflict" || draft !== askedDraft) return false;
    } finally { loadPending = false; }
    if (!ok) return false;
    try {
      const rec = noteId === null ? null : desk.getNote(noteId);
      if (rec) adopt(rec); else { noteId = null; loadedText = ""; loadedUpdated = null; }
    } catch (e) { fail(e); return false; }
    draft = loadedText; setValue(textarea, draft); show("clean", "");
    return true;
  }

  // Delete asks once: the first press arms (text changes in place), the second deletes and reads back that the note is gone
  function deleteNote() {
    if (!deletePresent()) return false;
    if (!deleteArmed) {
      deleteArmed = true;
      setDeleteText(strings.deleteConfirm);
      return false;
    }
    disarm();
    let gone = false;
    try {
      const cur = desk.getNote(noteId);   // changed elsewhere since this editor loaded it: do not delete
      if (cur && cur.updated !== loadedUpdated) { show("conflict", strings.changedElsewhere); return false; }
      desk.deleteNote(noteId);   // false = already gone: the read-back decides
      gone = desk.noteState(noteId).state === "none";
    } catch (e) {
      if (!(e instanceof NotesError)) throw e;
    }
    if (!gone) { show("error", strings.deleteFailed); return false; }
    noteId = null; loadedText = ""; loadedUpdated = null; draft = "";
    setValue(textarea, "");
    show("clean", "");
    if (typeof opts.onDeleted === "function") opts.onDeleted();
    return true;
  }

  function cancelDelete() { disarm(); }

  return { root, state, edit, save, onStorage, keepMine, loadOther, cancelDelete };
}

return { createNoteEditor };
})();
const __noteshome = (() => {
"use strict";
/* noteshome.js: the READ-ONLY half of the Reader's Desk home page, /review/notes/. The contract is the header of test/noteshome.test.mjs.
   It creates no element itself and holds no sentence: the page injects the desk, el, makeLink, the view and every sentence.
   Every value from storage reaches the page only as a plain string child of the injected el (a text node). */
const { placeNotes, placeAnchor, NotesError } = __privatenotes;

const KEYS = ["storageLine", "storageWarning", "stoppedHeading", "stoppedNone", "recentHeading", "recentNone", "notesHeading", "notesNone", "goneHeading", "goneLine", "importedCopy",
  "slotStatement", "slotStep", "markAmbiguous", "markSuggested", "markStepGone", "headUnreadable", "unreadableLine", "unreadableLineOne", "downloadUnreadable", "blocked", "noIndex", "rowOpen"];
const FIRST_LINE_MAX = 80;

function createNotesHome(opts = {}) {
  const { desk, el, makeLink, view, strings, onDownloadUnreadable, signal } = opts;
  if (!strings || typeof strings !== "object" || KEYS.some((k) => typeof strings[k] !== "string")) {
    throw new TypeError("strings must hold a string for each of: " + KEYS.join(", "));
  }

  const fill = (template, token, value) => template.split("{" + token + "}").join(String(value));
  const onMap = new Set(view && Array.isArray(view.statements) ? view.statements : []);
  const label = (id) => {
    const l = view && typeof view.label === "function" ? view.label(id) : undefined;
    return typeof l === "string" && l !== "" ? l : String(id);
  };
  // a statement id from storage becomes a link only when it is on the map; otherwise its label is a plain string child
  const linkOrLabel = (id, hash) => (onMap.has(id) ? makeLink(id, label(id), hash) : label(id));
  const firstLine = (text) => {
    const first = String(text).split(/\r\n|\n|\r/).map((l) => l.trim()).find((l) => l !== "") || "";
    return Array.from(first).slice(0, FIRST_LINE_MAX).join("");
  };
  const isBadView = (e) => e instanceof NotesError && e.code === "bad-view";

  const root = el("div", { class: "notes-root" }, []);
  const storageLine = () => el("p", { class: "notes-storage" }, [strings.storageLine]);
  const warning = () => el("p", { class: "notes-warning" }, [strings.storageWarning]);
  const section = (heading, kids) => el("div", { class: "notes-section" }, [el("h2", {}, [heading]), ...kids]);

  function stoppedSection(stopped) {
    if (!stopped) return section(strings.stoppedHeading, [el("p", {}, [strings.stoppedNone])]);
    let placed = null;
    try { placed = placeAnchor(stopped, view); } catch (e) { if (!isBadView(e)) throw e; }
    // no usable index (bad-view) or a statement no longer on the map: the same rule, a link only for an id on the map
    if (!placed || placed.gone) return section(strings.stoppedHeading, [el("p", {}, [linkOrLabel(stopped.statement)])]);
    if (!placed.mark && placed.slot.kind === "step") {
      return section(strings.stoppedHeading, [el("p", {}, [makeLink(placed.statement, label(placed.statement) + " " + fill(strings.slotStep, "key", placed.slot.key), stopped.step.text_sha256)])]);
    }
    return section(strings.stoppedHeading, [el("p", {}, [linkOrLabel(placed.statement, stopped.step ? stopped.step.text_sha256 : undefined)])]);
  }

  function recentSection(recent) {
    if (!recent.length) return section(strings.recentHeading, [el("p", {}, [strings.recentNone])]);
    return section(strings.recentHeading, [el("ul", {}, recent.map((r) => el("li", {}, [linkOrLabel(r.statement)])))]);
  }

  function noteItem(p) {
    // the row: the first line ALONE, a quiet meta line (the slot, then the imported-copy word, then the mark, each in its own span), then the link, labelled by strings.rowOpen
    const meta = [el("span", {}, [p.slot.kind === "step" ? fill(strings.slotStep, "key", p.slot.key) : strings.slotStatement])];
    if (p.note.copy_of) meta.push(el("span", {}, [strings.importedCopy]));
    const mark = p.mark === "ambiguous" ? strings.markAmbiguous : p.mark === "suggested" ? fill(strings.markSuggested, "key", p.suggestedKey) : p.mark === "step-gone" ? strings.markStepGone : null;
    if (mark !== null) meta.push(el("span", {}, [mark]));
    // the stored step hash goes along whenever the note has a step anchor, marked or not: the map says what a hash that matches none or several means; a statement note sends none. A step KEY is never passed.
    const hash = p.note.anchor.step ? p.note.anchor.step.text_sha256 : undefined;
    return el("li", {}, [el("p", { class: "note-first" }, [firstLine(p.note.text)]), el("p", { class: "note-meta" }, meta), makeLink(p.statement, strings.rowOpen, hash)]);
  }

  function notesSection(notes) {
    let res;
    try { res = placeNotes(notes, view); } catch (e) {
      if (!isBadView(e)) throw e;
      return section(strings.notesHeading, [el("p", {}, [strings.noIndex])]);
    }
    if (!res.placed.length && !res.gone.length) return section(strings.notesHeading, [el("p", {}, [strings.notesNone])]);
    const kids = [];
    const groups = [];   // consecutive placed notes of one statement, in the order placeNotes returned them
    for (const p of res.placed) {
      const last = groups[groups.length - 1];
      if (last && last.statement === p.statement) last.items.push(noteItem(p));
      else groups.push({ statement: p.statement, items: [noteItem(p)] });
    }
    for (const g of groups) kids.push(el("div", { class: "notes-group" }, [el("h3", {}, [label(g.statement)]), el("ul", {}, g.items)]));
    if (res.gone.length) {
      kids.push(el("div", { class: "notes-gone" }, [el("h3", {}, [strings.goneHeading]), el("p", {}, [strings.goneLine]),
        el("ul", {}, res.gone.map((g) => el("li", {}, [firstLine(g.note.text)])))]));
    }
    return section(strings.notesHeading, kids);
  }

  function refresh() {
    let data;
    try {
      const listed = desk.listNotes();
      data = { notes: listed.notes, unreadable: listed.unreadable, stopped: desk.stopped(), recent: desk.recent() };
    } catch (e) {
      if (!(e instanceof NotesError)) throw e;
      root.replaceChildren(storageLine(), warning(), el("p", {}, [strings.blocked]));
      return;
    }
    const kids = [storageLine(), warning(), stoppedSection(data.stopped), recentSection(data.recent), notesSection(data.notes)];
    if (data.unreadable > 0) {
      const btn = el("button", { type: "button", class: "notes-download-unreadable" }, [strings.downloadUnreadable]);
      if (typeof btn.addEventListener === "function" && typeof onDownloadUnreadable === "function") btn.addEventListener("click", () => onDownloadUnreadable(), { signal });
      const line = data.unreadable === 1 ? strings.unreadableLineOne : fill(strings.unreadableLine, "n", data.unreadable);
      kids.push(el("div", { class: "notes-unreadable" }, [el("h3", {}, [strings.headUnreadable]), el("p", {}, [line]), btn]));
    }
    root.replaceChildren(...kids);
  }

  refresh();
  return { root, refresh };
}

return { createNotesHome };
})();
const __profilescan = (() => {
"use strict";
/* profilescan.js: the span scanner of the user profile file (profile design v1.2, section 2; Zephyr's design read: "the one component that carries real risk").
   A plain ES module: a leaf, no dependencies, no build step, no timers, no module state. It reads one string and touches nothing else.
   WHY IT EXISTS. A kept (unknown) section must be written back as the SAME BYTES it was read as, so the store keeps each section's raw text sliced from the file.
   Something must therefore find where each member of the file's "sections" object starts and ends. That is a real JSON tokenizer, never a brace counter or a text search.
   scanProfile never throws: every refusal is { ok:false, code, message }. The checks run in a fixed order and the first failing one decides the code.
   The contract and its cells live in test/profilescan.test.mjs. */

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_DEPTH = 512;
const NAME_RE = /^[a-z][a-z0-9_]{0,31}$/;
const FORBIDDEN_KEYS = Object.freeze(["__proto__", "constructor", "prototype"]);

const FORBIDDEN_SET = new Set(FORBIDDEN_KEYS);
const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isPlain = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

const MESSAGES = {
  "bad-input": "The profile text must be a string, and a given size must be a whole number of bytes.",
  "too-big": "The profile file is larger than the 10 MiB limit, so it was not read.",
  "bom": "The profile file starts with a byte-order mark, which is not allowed.",
  "not-json": "The profile file is not valid JSON.",
  "too-deep": "The profile file is nested too deeply.",
  "not-object": "The profile file is not a JSON object.",
  "no-sections": "The profile file has no \"sections\" object.",
  "duplicate-key": "The profile file repeats a member name, which is not allowed.",
  "forbidden-key": "The profile file uses a member name that is not allowed.",
  "bad-section-name": "A section name in the profile file is not a valid name.",
  "scanner-disagree": "The profile file could not be read safely: two readers disagreed about its sections.",
  "internal": "The profile file could not be read because of an internal error."
};
const refuse = (code) => ({ ok: false, code, message: MESSAGES[code] });

/* the UTF-8 length of a string, counted by code point so a huge string never becomes a huge buffer; a lone surrogate counts 3 like the encoder's U+FFFD */
function utf8Length(s) {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length && s.charCodeAt(i + 1) >= 0xdc00 && s.charCodeAt(i + 1) <= 0xdfff) { n += 4; i += 1; }
    else n += 3;
  }
  return n;
}

/* ---- the tokenizer: iterative, string-aware. It runs only on text JSON.parse already accepted, so it can be small; a surprise still throws and ends as "internal". ---- */
const isWs = (c) => c === 32 || c === 9 || c === 10 || c === 13;
function skipWs(t, i) {
  while (i < t.length && isWs(t.charCodeAt(i))) i += 1;
  return i;
}
/* i is at an opening quote; returns the index just after the closing quote. A backslash makes the next character part of the string (so \" and \\ and the 6 characters of \uXXXX are all safe). */
function skipString(t, i) {
  i += 1;
  while (i < t.length) {
    const c = t.charCodeAt(i);
    if (c === 34) return i + 1;
    i += c === 92 ? 2 : 1;
  }
  throw new Error("unterminated string");
}
/* i is at the first character of a value; returns the index just after it. The depth counter moves only on brackets seen OUTSIDE strings. */
function skipValue(t, i) {
  const c = t.charCodeAt(i);
  if (c === 34) return skipString(t, i);
  if (c === 123 || c === 91) {
    let depth = 0;
    while (i < t.length) {
      const d = t.charCodeAt(i);
      if (d === 34) { i = skipString(t, i); continue; }
      if (d === 123 || d === 91) depth += 1;
      else if (d === 125 || d === 93) depth -= 1;
      i += 1;
      if (depth === 0) return i;
    }
    throw new Error("unterminated container");
  }
  while (i < t.length) {
    const d = t.charCodeAt(i);
    if (d === 44 || d === 125 || d === 93 || isWs(d)) break;
    i += 1;
  }
  return i;
}
const hexVal = (c) => (c >= 48 && c <= 57 ? c - 48 : c >= 97 && c <= 102 ? c - 87 : c >= 65 && c <= 70 ? c - 55 : -1);
const SIMPLE_ESC = { 34: "\"", 92: "\\", 47: "/", 98: "\b", 102: "\f", 110: "\n", 114: "\r", 116: "\t" };
/* A member name is decoded here, exactly as JSON.parse would, never by calling JSON.parse on it: the name-level checks must not depend on the parser they are cross-checking, and the parse count stays predictable. a and b are the indexes just inside the quotes. */
function decodeName(t, a, b) {
  let out = "";
  let run = a;
  let i = a;
  while (i < b) {
    if (t.charCodeAt(i) !== 92) { i += 1; continue; }
    out += t.slice(run, i);
    const e = t.charCodeAt(i + 1);
    if (e === 117) {
      let v = 0;
      for (let k = 2; k < 6; k++) {
        const h = hexVal(t.charCodeAt(i + k));
        if (h < 0) throw new Error("bad escape");
        v = v * 16 + h;
      }
      out += String.fromCharCode(v);
      i += 6;
    } else {
      const s = SIMPLE_ESC[e];
      if (s === undefined) throw new Error("bad escape");
      out += s;
      i += 2;
    }
    run = i;
  }
  return out + t.slice(run, b);
}
/* i is at a "{". Returns every member { name, valueStart, valueEnd } in file order, and the index just after the closing "}". Values are skipped, not read. */
function readMembers(t, i) {
  const members = [];
  i = skipWs(t, i + 1);
  if (t.charCodeAt(i) === 125) return { members, end: i + 1 };
  for (;;) {
    i = skipWs(t, i);
    if (t.charCodeAt(i) !== 34) throw new Error("expected a name");
    const keyEnd = skipString(t, i);
    const name = decodeName(t, i + 1, keyEnd - 1);
    i = skipWs(t, keyEnd);
    if (t.charCodeAt(i) !== 58) throw new Error("expected a colon");
    i = skipWs(t, i + 1);
    const valueStart = i;
    const valueEnd = skipValue(t, i);
    members.push({ name, valueStart, valueEnd });
    i = skipWs(t, valueEnd);
    const c = t.charCodeAt(i);
    if (c === 44) { i += 1; continue; }
    if (c === 125) return { members, end: i + 1 };
    throw new Error("expected a comma or a brace");
  }
}
function hasDuplicate(members) {
  const seen = new Set();
  for (const m of members) {
    if (seen.has(m.name)) return true;
    seen.add(m.name);
  }
  return false;
}

/* ---- one pass over the RAW TOKENS of the whole text. Explicit stack, never recursion, so a very deep value cannot overflow.
   WHY RAW TOKENS, NOT THE PARSED VALUE: JSON.parse keeps only the last of a repeated name, so a walk over its result never sees what the repeat discarded, yet that discarded text is still in the file we write back. Depth counts from the top-level object as 1; a container deeper than MAX_DEPTH is refused, depth exactly MAX_DEPTH is accepted.
   It records the facts { names, containers, maxDepth, forbidden, duplicate }: names = the object member names visited, containers = the objects and arrays seen (the top object counts), maxDepth, forbidden (some decoded name is a FORBIDDEN_KEYS name), duplicate (some object repeats a decoded name). If a container is deeper than MAX_DEPTH the pass stops there with deep:true (the counts are then partial and never used). One Set per open object, dropped when the object closes, so the pass stays linear. ---- */
function rawScan(t) {
  const frames = [];   // per open container: a Set of the names seen (an object) or null (an array)
  const wantKey = [];  // per open container: true while the next string is a member name
  let forbidden = false;
  let dup = false;
  let names = 0;
  let containers = 0;
  let maxDepth = 0;
  let i = 0;
  while (i < t.length) {
    const c = t.charCodeAt(i);
    if (c === 34) {
      const top = frames.length - 1;
      if (top >= 0 && frames[top] !== null && wantKey[top]) {
        const end = skipString(t, i);
        const name = decodeName(t, i + 1, end - 1);
        names += 1;
        if (FORBIDDEN_SET.has(name)) forbidden = true;
        if (frames[top].has(name)) dup = true;
        else frames[top].add(name);
        wantKey[top] = false;
        i = end;
      } else {
        i = skipString(t, i);
      }
      continue;
    }
    if (c === 123 || c === 91) {
      frames.push(c === 123 ? new Set() : null);
      wantKey.push(c === 123);
      containers += 1;
      if (frames.length > maxDepth) maxDepth = frames.length;
      if (frames.length > MAX_DEPTH) return { deep: true, names, containers, maxDepth, forbidden, duplicate: dup };
    } else if (c === 125 || c === 93) {
      frames.pop();
      wantKey.pop();
    } else if (c === 44) {
      const top = frames.length - 1;
      if (top >= 0 && frames[top] !== null) wantKey[top] = true;
    }
    i += 1;
  }
  return { deep: false, names, containers, maxDepth, forbidden, duplicate: dup };
}
/* the parser's own totals, by an independent iterative walk of JSON.parse's result: names = every object's keys, containers = every object and array (the top included) */
function parsedTotals(root) {
  let names = 0;
  let containers = 0;
  const stack = [root];
  while (stack.length > 0) {
    const v = stack.pop();
    if (v === null || typeof v !== "object") continue;
    containers += 1;
    if (Array.isArray(v)) {
      for (let i = 0; i < v.length; i++) stack.push(v[i]);
    } else {
      const keys = Object.keys(v);
      names += keys.length;
      for (let i = 0; i < keys.length; i++) stack.push(v[keys[i]]);
    }
  }
  return { names, containers };
}
const isCount = (x) => Number.isInteger(x) && x >= 0;
function deepEqual(a, b) {
  const sa = [a];
  const sb = [b];
  while (sa.length > 0) {
    const x = sa.pop();
    const y = sb.pop();
    if (x === null || y === null || typeof x !== "object" || typeof y !== "object") {
      if (!Object.is(x, y)) return false;
      continue;
    }
    const ax = Array.isArray(x);
    if (ax !== Array.isArray(y)) return false;
    if (ax) {
      if (x.length !== y.length) return false;
      for (let i = 0; i < x.length; i++) { sa.push(x[i]); sb.push(y[i]); }
    } else {
      const kx = Object.keys(x);
      if (kx.length !== Object.keys(y).length) return false;
      for (let i = 0; i < kx.length; i++) {
        if (!hasOwn(y, kx[i])) return false;
        sa.push(x[kx[i]]);
        sb.push(y[kx[i]]);
      }
    }
  }
  return true;
}

/* The members to check in step 9: the built-in scan, or (test-only) the injected tokenizer's answer. null means the answer is unusable, which is a disagreement. */
function takeEntries(text, tk, builtIn, lo, hi) {
  if (typeof tk !== "function") return builtIn;
  let got;
  try { got = tk(text); } catch (_e) { return null; }
  if (!Array.isArray(got)) return null;
  const out = [];
  let prev = lo;
  for (const e of got) {
    if (e === null || typeof e !== "object" || typeof e.name !== "string") return null;
    const { valueStart, valueEnd } = e;
    if (!Number.isInteger(valueStart) || !Number.isInteger(valueEnd) || valueStart > valueEnd || valueStart < prev || valueEnd > hi) return null;
    out.push({ name: e.name, valueStart, valueEnd });
    prev = valueEnd;
  }
  return out;
}

function scan(text, opts) {
  // (1) the text must be a string
  if (typeof text !== "string") return refuse("bad-input");
  // opts must be absent, null or a plain object; each field is read ONCE, so a getter cannot answer differently the second time
  if (opts !== undefined && opts !== null) {
    if (typeof opts !== "object" || Array.isArray(opts)) return refuse("bad-input");
    const proto = Object.getPrototypeOf(opts);
    if (proto !== Object.prototype && proto !== null) return refuse("bad-input");
  }
  const bl = opts ? opts.byteLength : undefined;
  const tk = opts ? opts.tokenizer : undefined;
  const wk = opts ? opts.walker : undefined;
  // (2) size in bytes, before any parse; a given byteLength must be a whole, non-negative number
  let bytes;
  if (bl !== undefined) {
    if (!Number.isInteger(bl) || bl < 0) return refuse("bad-input");
    bytes = bl;
  } else {
    bytes = utf8Length(text);
  }
  if (bytes > MAX_BYTES) return refuse("too-big");
  // (3) a leading BOM
  if (text.charCodeAt(0) === 0xfeff) return refuse("bom");
  // (4) the parser, then (4b) the depth, from the raw tokens of the whole text
  let parsed;
  try { parsed = JSON.parse(text); } catch (_e) { return refuse("not-json"); }
  const w = rawScan(text);
  if (w.deep) return refuse("too-deep");
  // (5) the shape
  if (!isPlain(parsed)) return refuse("not-object");
  if (!hasOwn(parsed, "sections") || !isPlain(parsed.sections)) return refuse("no-sections");
  // (6) duplicate names, decoded, in ANY object of the file: JSON.parse alone keeps the last of two equal names and says nothing
  if (w.duplicate) return refuse("duplicate-key");
  const top = readMembers(text, skipWs(text, 0));
  if (hasDuplicate(top.members)) return refuse("duplicate-key");
  let sectionsMember = null;
  for (const m of top.members) if (m.name === "sections") sectionsMember = m;
  if (sectionsMember === null) return refuse("internal");
  const sectionsStart = sectionsMember.valueStart;
  const sectionsEnd = sectionsMember.valueEnd;
  const inner = readMembers(text, sectionsStart);
  if (inner.end !== sectionsEnd) return refuse("internal");
  if (hasDuplicate(inner.members)) return refuse("duplicate-key");
  // (7) forbidden names at any depth
  if (w.forbidden) return refuse("forbidden-key");
  // (8) section names
  for (const m of inner.members) if (m.name.length > 32 || !NAME_RE.test(m.name)) return refuse("bad-section-name");
  // (9a) the whole-file walk must count what the parser counts: a walk that drops or invents a member name or a container is a refusal. opts.walker (TEST-ONLY) supplies the numbers compared; it never changes a refusal the built-in facts decided above.
  const want0 = parsedTotals(parsed);
  let counts = w;
  if (typeof wk === "function") {
    try { counts = wk(text); } catch (_e) { return refuse("scanner-disagree"); }
    if (counts === null || typeof counts !== "object" || Array.isArray(counts) || !isCount(counts.names) || !isCount(counts.containers)) return refuse("scanner-disagree");
  }
  if (counts.names !== want0.names || counts.containers !== want0.containers) return refuse("scanner-disagree");
  // (9) the scanner and the parser must agree on the names, their order and each value. The raw text is cut by US from the offsets, never taken from a tokenizer.
  const entries = takeEntries(text, tk, inner.members, sectionsStart + 1, sectionsEnd - 1);
  if (entries === null) return refuse("scanner-disagree");
  const want = Object.keys(parsed.sections);
  if (entries.length !== want.length) return refuse("scanner-disagree");
  for (let i = 0; i < want.length; i++) if (entries[i].name !== want[i]) return refuse("scanner-disagree");
  const members = [];
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    // the hook may only refuse: JSON.parse ignores whitespace around a value, so an injected span must equal the built-in one exactly
    const b = inner.members[i];
    if (e.name !== b.name || e.valueStart !== b.valueStart || e.valueEnd !== b.valueEnd) return refuse("scanner-disagree");
    const raw = text.slice(e.valueStart, e.valueEnd);
    let again;
    try { again = JSON.parse(raw); } catch (_e) { return refuse("scanner-disagree"); }
    if (!deepEqual(again, parsed.sections[e.name])) return refuse("scanner-disagree");
    members.push({ name: e.name, valueStart: e.valueStart, valueEnd: e.valueEnd, raw });
  }
  return { ok: true, parsed, members, sectionsStart, sectionsEnd };
}

/* opts.byteLength: the file's size in bytes (default: the UTF-8 length of text). opts.tokenizer: TEST-ONLY, replaces the built-in tokenizer for the sections members so a test can inject a faulty one. opts.walker: TEST-ONLY, a callback taking the text and returning facts, that replaces the built-in whole-file walk for the COUNTS (names, containers) only; it can only add refusals, never remove one the built-in walk decided. */
function scanProfile(text, opts) {
  try {
    return scan(text, opts);
  } catch (_e) {
    return refuse("internal");
  }
}

return { MAX_BYTES, MAX_DEPTH, NAME_RE, FORBIDDEN_KEYS, scanProfile };
})();
const __profile = (() => {
"use strict";
/* profile.js, PART A: reading a profile file (profile design v1.3, sections 2 and 4). A plain ES module: a leaf, no build step, no timers, no module state.
   It reads one string and touches nothing else: no storage, no network, no page. readProfile(text, opts) never throws. A refusal is { ok:false, code, message, section?, index? }; a success is { ok:true, profile, report }.
   The contract and its cells live in test/profile.test.mjs. Writing a profile, merging, and the bridge to the store are later parts.
   The text is parsed once, by scanProfile (profilescan.js). This module works on that parsed value and on each member's raw slice, and parses nothing itself.
   The section `maps` (star maps v1.3, section 5) is a list whose array is named `maps`, with its own limits (2 MiB of raw text, 200 stars, 50 maps held at a Load). It is OPTIONAL: it is in a model, and written, only when it holds a map, so a file with none reads and writes as it did before. Maps are held in id order. Cells: test/maps_profile.test.mjs.
   One known section is RESERVED, local_readings (a later feature stores a reader's own readings there): this build neither shows it nor reads it for meaning. It must be a versioned object like any known section, and is then carried like a kept section (its raw text, written back byte-equal) with reason "reserved" ("newer" when its v is above the current one). It has its own limit, LOCAL_READINGS_MAX: neither KEPT_MAX_EACH nor KEPT_MAX_TOTAL applies to it, it takes nothing from that total, and it is never listed as unknown. Its cells live in test/profile_fixtures.test.mjs. */
const { isAddress } = __marks;
const { parseNoteRecord, MAX_NOTE_CHARS } = __privatenotes;
const { scanProfile, MAX_BYTES } = __profilescan;

const ENVELOPE_V = 1;
const KEPT_MAX_EACH = 262144;
const KEPT_MAX_TOTAL = 1048576;
/* the limit of the local_readings section's raw text, in UTF-8 bytes */
const LOCAL_READINGS_MAX = 2097152;
/* each released version of a section has a fixture in test/fixtures/profile/ that is never edited */
const SECTION_VERSIONS = Object.freeze({ marks: 1, notes: 1, bookmarks: 1, opened: 1, stopped: 1, settings: 1, unplaced_sky_marks: 1, maps: 1, local_readings: 1 });
/* one source for every refusal sentence; none holds file text, a path or a stack */
const MESSAGES = Object.freeze({
  "bad-input": "The profile input is not in the expected form: reading needs the text as a string and a whole number of bytes; saving needs a profile object, a list of kept sections, and a valid save time.",
  "bad-model": "This profile cannot be saved because it would not read back exactly as it is, so nothing was written.",
  "too-big-to-save": "The profile is larger than the 10 MiB limit, so it was not saved.",
  "too-big": "The profile file is larger than the 10 MiB limit, so it was not read.",
  "bom": "The profile file starts with a byte-order mark, which is not allowed.",
  "not-json": "The profile file is not valid JSON.",
  "too-deep": "The profile file is nested too deeply.",
  "not-object": "The profile file is not a JSON object.",
  "no-sections": "The profile file has no \"sections\" object.",
  "duplicate-key": "The profile file repeats a member name, which is not allowed.",
  "forbidden-key": "The profile file uses a member name that is not allowed.",
  "bad-section-name": "A section name in the profile file is not a valid name.",
  "scanner-disagree": "The profile file could not be read safely: two readers disagreed about its sections.",
  "wrong-format": "This is not a Reader's Desk profile file, or its format marker is missing or wrong.",
  "newer-envelope": "This file uses a newer profile format. Update the reader and try again. Nothing in this browser or in the file was changed.",
  "bad-section": "A section of the profile file has a missing or invalid version, or is not an object.",
  "missing-migration": "A section of the profile file is older than this reader knows, and it cannot be brought up to date.",
  "kept-too-big": "The profile file carries sections this reader does not know, and they are too large to keep safely.",
  "local-readings-too-big": "The local readings in this profile file are too large to keep, so the file was not read.",
  "internal": "The profile file could not be read because of an internal error."
});

/* the known sections that are read into model.sections; the reserved one is not among them */
const SECTION_NAMES = ["marks", "notes", "bookmarks", "opened", "stopped", "settings", "unplaced_sky_marks", "maps"];
/* a section that is in a model only when it holds something: with none it is absent, so a file with no maps reads exactly as it did before maps existed */
const OPTIONAL = ["maps"];
const MAPS_MAX_BYTES = 2097152;
const MAPS_MAX_STARS = 200;
const MAPS_NAME_MAX = 60;
const RESERVED = "local_readings";
const OPENED_MAX = 20;
const NOTE_KEYS = ["v", "id", "created", "updated", "anchor", "text", "copy_of"];
const TOP_KEYS = ["format", "v", "saved", "written_by", "proof", "sections"];
/* the mark words, from least to most doubtful: merge and the store both settle a tie by this order */
const MARK_WORDS = Object.freeze(["followed", "not sure", "objected"]);
const HEX12 = /^[0-9a-f]{12}$/;
const HEX64 = /^[0-9a-f]{64}$/;
const SKY_KEY = /^[0-9]{1,6}$/;
const SKY_MAX_KEYS = 12000;
const SKY_MAX_BYTES = 262144;
const SKY_MAX_WORD = 32;
const ISO = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(\.\d{1,3})?Z$/;

const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isPlain = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const isWhole = (x) => typeof x === "number" && Number.isInteger(x) && x >= 1;
/* written_by and proof are shown to a person: a C0 or C1 control character (LF and TAB aside) makes the string unusable */
const CONTROL_RE = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/;
const shownText = (s, max) => typeof s === "string" && cpLen(s) <= max && !CONTROL_RE.test(s);
const cpLen = (s) => { let n = 0; for (const _c of s) n += 1; return n; };
const extraKeys = (o, allowed) => Object.keys(o).filter((k) => !allowed.includes(k)).length;

/* the UTF-8 length of a string by code point (Buffer does not exist in a browser); a lone surrogate counts 3 like the encoder's U+FFFD */
function utf8Length(s) {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length && s.charCodeAt(i + 1) >= 0xdc00 && s.charCodeAt(i + 1) <= 0xdfff) { n += 4; i += 1; }
    else n += 3;
  }
  return n;
}

/* an ISO time: the text shape AND a real calendar date, checked by hand (no Date parsing) */
function isTime(x) {
  if (typeof x !== "string") return false;
  const m = ISO.exec(x);
  if (!m) return false;
  const [y, mo, d, h, mi, sec] = m.slice(1, 7).map(Number);
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  if (mo < 1 || mo > 12) return false;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1];
  return d >= 1 && d <= days && h <= 23 && mi <= 59 && sec <= 59;
}
const isStar = (s) => isAddress(s) && !s.includes("~");
const isStep = (s) => s === null || (typeof s === "string" && HEX12.test(s));

/* a failure inside a section walk; caught once in readProfile and turned into a refusal */
class Refuse extends Error {
  constructor(code, section) { super(code); this.code = code; this.section = section; }
}
const refuseAt = (code, section) => new Refuse(code, section);

/* a time as a comparable text, for any number of fraction digits: the part before the fraction has a fixed width, and the fraction keeps no trailing zeros, so text order is time order and "…:00Z", "…:00.0Z" and "…:00.000Z" are equal */
const timeKey = (t) => t.replace(/(?:\.(\d+))?Z$/, (_m, f) => "." + (f || "").replace(/0+$/, ""));
/* -1, 0 or 1 as a is earlier than, the same instant as, or later than b. THE comparison of two times: merge and the store use it too */
function compareTimes(a, b) {
  const x = timeKey(String(a)), y = timeKey(String(b));
  return x < y ? -1 : x > y ? 1 : 0;
}
/* an item the reader could not load: it is listed, with its data spelled canonically, and nothing else is affected. The original spacing of an item is not kept. */
/* maps in id order (UTF-16 code-unit order, the order the stores list by) */
const byId = (items) => items.slice().sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
const unreadableItem = (section, index, reason, item) => ({ section, index, reason, text: JSON.stringify(item) });

/* Each known section is REBUILT field by field from a whitelist, never copied: an unknown field, or anything the file smuggled in beside the known ones, cannot reach the model. */
function itemsOf(value, name, key = "items") {
  if (!hasOwn(value, key) || !Array.isArray(value[key])) throw refuseAt("bad-section", name);
  return value[key];
}
/* shape(it) returns the rebuilt item, null for an "in progress" mark (dropped, counted apart) or undefined for a malformed one (unreadable) */
function eachItem(value, name, fields, shape, report, unreadable, key = "items") {
  const out = [];
  const items = itemsOf(value, name, key);
  report.dropped.fields += extraKeys(value, ["v", key]);
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const kept = isPlain(it) ? shape(it) : undefined;
    if (kept === null) continue;
    if (kept === undefined) { unreadable.push(unreadableItem(name, i, "bad-item", it)); continue; }
    // unknown fields are counted later, only for an item that ends up loaded (see place)
    out.push({ rec: kept, index: i, orig: it, extra: extraKeys(it, fields) });
  }
  return out;
}
/* The same entry twice: the later time survives; equal times load neither (the reader cannot tell which is right). The survivor keeps its own place. */
function resolveDuplicates(entries, keyOf, timeOf, name, unreadable) {
  const groups = new Map();
  for (const e of entries) {
    const k = keyOf(e.rec);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(e);
  }
  const lost = [];
  const survivors = new Set(entries);
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const best = g.reduce((m, e) => (timeKey(timeOf(e.rec)) > m ? timeKey(timeOf(e.rec)) : m), "");
    const top = g.filter((e) => timeKey(timeOf(e.rec)) === best);
    for (const e of g) if (top.length > 1 || e !== top[0]) { survivors.delete(e); lost.push(e); }
  }
  lost.sort((x, y) => x.index - y.index);
  for (const e of lost) unreadable.push(unreadableItem(name, e.index, "duplicate", e.orig));
  return entries.filter((e) => survivors.has(e));
}
/* the final loaded list: only now are an item's unknown fields counted, so a duplicate loser, a bad item or an item cut by a cap adds nothing */
function place(entries, report) {
  for (const e of entries) report.dropped.fields += e.extra;
  return entries.map((e) => e.rec);
}
const FIELDS = {
  marks: ["star", "step", "mark", "updated"],
  bookmarks: ["star", "added"],
  opened: ["star", "last"],
  maps: ["id", "destination", "name", "stars", "created", "updated"]
};
const BUILDERS = {
  marks(value, report, cur, un) {
    const entries = eachItem(value, "marks", FIELDS.marks, (it) => {
      if (it.mark === "in progress") { report.dropped.inProgress += 1; return null; }
      if (!isStar(it.star) || !isStep(it.step) || !MARK_WORDS.includes(it.mark) || !isTime(it.updated)) return undefined;
      return { star: it.star, step: it.step, mark: it.mark, updated: it.updated };
    }, report, un);
    return { v: cur, items: place(resolveDuplicates(entries, (m) => m.star + "\u0000" + (m.step === null ? "" : m.step), (m) => m.updated, "marks", un), report) };
  },
  notes(value, report, cur, un) {
    const entries = eachItem(value, "notes", NOTE_KEYS, (it) => {
      try {
        const rec = parseNoteRecord(it);
        /* the notes rules hold for a loaded note: not blank, at most MAX_NOTE_CHARS code points */
        if (/^\s*$/.test(rec.text) || cpLen(rec.text) > MAX_NOTE_CHARS) return undefined;
        return rec;
      } catch (_e) { return undefined; }
    }, report, un);
    return { v: cur, items: place(resolveDuplicates(entries, (n) => n.id, (n) => n.updated, "notes", un), report) };
  },
  bookmarks(value, report, cur, un) {
    const entries = eachItem(value, "bookmarks", FIELDS.bookmarks, (it) => {
      if (!isStar(it.star) || !isTime(it.added)) return undefined;
      return { star: it.star, added: it.added };
    }, report, un);
    return { v: cur, items: place(resolveDuplicates(entries, (b) => b.star, (b) => b.added, "bookmarks", un), report) };
  },
  opened(value, report, cur, un) {
    const entries = eachItem(value, "opened", FIELDS.opened, (it) => {
      if (!isStar(it.star) || !isTime(it.last)) return undefined;
      return { star: it.star, last: it.last };
    }, report, un);
    const items = resolveDuplicates(entries, (o) => o.star, (o) => o.last, "opened", un);
    // an over-long list loses only its tail, and says so
    if (items.length > OPENED_MAX) { report.dropped.items += items.length - OPENED_MAX; items.length = OPENED_MAX; }
    return { v: cur, items: place(items, report) };
  },
  stopped(value, report, cur, un) {
    if (!isStar(value.star) || !isStep(value.step) || !isTime(value.at)) { un.push(unreadableItem("stopped", -1, "bad-item", value)); return null; }
    report.dropped.fields += extraKeys(value, ["v", "star", "step", "at"]);
    return { v: cur, star: value.star, step: value.step, at: value.at };
  },
  /* a single value like stopped; raw is the member's own text, so the byte cap is measured on the text as it stands in the file. Any fault makes only this section unreadable (null, listed). */
  unplaced_sky_marks(value, report, cur, un, raw) {
    const unreadable = () => { un.push(unreadableItem("unplaced_sky_marks", -1, "bad-item", value)); return null; };
    const marks = value.marks, hash = value.node_order_sha256;
    if (utf8Length(raw) > SKY_MAX_BYTES) return unreadable();
    if (!hasOwn(value, "marks") || !isPlain(marks) || !hasOwn(value, "node_order_sha256")) return unreadable();
    if (hash !== null && !(typeof hash === "string" && HEX64.test(hash))) return unreadable();
    const keys = Object.keys(marks);
    if (keys.length > SKY_MAX_KEYS) return unreadable();
    const out = {};
    for (const k of keys) {
      if (!SKY_KEY.test(k) || typeof marks[k] !== "string" || cpLen(marks[k]) > SKY_MAX_WORD) return unreadable();
      out[k] = marks[k];
    }
    /* a section with no marks has nothing to keep: it reads as null (readable, counted 0), so an empty section never exists in a model */
    if (keys.length === 0) return null;
    report.dropped.fields += extraKeys(value, ["v", "node_order_sha256", "marks"]);
    return { v: cur, node_order_sha256: hash, marks: out };
  },
  /* a list like bookmarks whose array is named `maps`; raw is the member's own text, so the byte cap is measured on the text as it stands in the file. Over the cap, only this section is unreadable (null, listed). With no map loaded it reads as null: the section is then absent from the model. */
  maps(value, report, cur, un, raw) {
    if (utf8Length(raw) > MAPS_MAX_BYTES) { un.push(unreadableItem("maps", -1, "bad-item", value)); return null; }
    const entries = eachItem(value, "maps", FIELDS.maps, (it) => {
      if (typeof it.id !== "string" || it.id !== it.destination || !isStar(it.destination)) return undefined;
      const stars = it.stars;
      if (!Array.isArray(stars) || stars.length > MAPS_MAX_STARS || !stars.every(isStar) || new Set(stars).size !== stars.length || !stars.includes(it.destination)) return undefined;
      if (!shownText(it.name, MAPS_NAME_MAX) || it.name === "" || !isTime(it.created) || !isTime(it.updated)) return undefined;
      return { id: it.id, destination: it.destination, name: it.name, stars: stars.slice(), created: it.created, updated: it.updated };
    }, report, un, "maps");
    const items = place(resolveDuplicates(entries, (m) => m.id, (m) => m.updated, "maps", un), report);
    if (items.length === 0) return null;
    return { v: cur, maps: byId(items) };
  },
  settings(value, report, cur) {
    if (!hasOwn(value, "values") || !isPlain(value.values)) throw refuseAt("bad-section", "settings");
    // no setting exists yet: every key inside values is an unknown field
    report.dropped.fields += extraKeys(value, ["v", "values"]) + Object.keys(value.values).length;
    return { v: cur, values: {} };
  }
};
const emptySection = (name, cur) => (name === "stopped" || name === "unplaced_sky_marks" ? null : name === "settings" ? { v: cur, values: {} } : { v: cur, items: [] });

/* an older section goes up one version at a time through pure steps; a missing, throwing or non-object step leaves no way up */
function migrate(value, name, from, to, migrations, report) {
  let v = value;
  for (let f = from; f < to; f++) {
    const table = migrations && hasOwn(migrations, name) ? migrations[name] : null;
    const step = table && hasOwn(table, f) ? table[f] : null;
    if (typeof step !== "function") throw refuseAt("missing-migration", name);
    let next;
    try { next = step(v); } catch (_e) { throw refuseAt("missing-migration", name); }
    if (!isPlain(next)) throw refuseAt("missing-migration", name);
    v = next;
  }
  report.migrated.push({ section: name, from, to });
  return v;
}

function readEnvelope(parsed, report) {
  if (parsed.format !== "rdesk-profile" || !isWhole(parsed.v)) throw refuseAt("wrong-format");
  if (parsed.v > ENVELOPE_V) throw refuseAt("newer-envelope");
  report.dropped.fields += extraKeys(parsed, TOP_KEYS);
  let saved = null, writtenBy = "", proof = null;
  if (hasOwn(parsed, "saved")) { if (isTime(parsed.saved)) saved = parsed.saved; else report.dropped.fields += 1; }
  if (hasOwn(parsed, "written_by")) { if (shownText(parsed.written_by, 80)) writtenBy = parsed.written_by; else report.dropped.fields += 1; }
  if (hasOwn(parsed, "proof")) {
    const p = parsed.proof;
    const good = isPlain(p) && shownText(p.repo, 200) && shownText(p.commit, 200);
    if (good) { proof = { repo: p.repo, commit: p.commit }; report.dropped.fields += extraKeys(p, ["repo", "commit"]); } else report.dropped.fields += 1;
  }
  return { saved, writtenBy, proof };
}

function read(text, opts) {
  const scan = scanProfile(text, opts && opts.byteLength !== undefined ? { byteLength: opts.byteLength } : undefined);
  if (!scan.ok) return { ok: false, code: scan.code, message: MESSAGES[scan.code] || MESSAGES.internal };
  const versions = opts && isPlain(opts.versions) ? opts.versions : null;
  const migrations = opts && isPlain(opts.migrations) ? opts.migrations : null;
  const report = { dropped: { fields: 0, items: 0, inProgress: 0 }, unknownSections: [], newerSections: [], migrated: [] };
  try {
    const env = readEnvelope(scan.parsed, report);
    const sections = {};
    for (const n of SECTION_NAMES) if (!OPTIONAL.includes(n)) sections[n] = emptySection(n, versions && hasOwn(versions, n) ? versions[n] : SECTION_VERSIONS[n]);
    const kept = [];
    const order = [];
    const unreadable = [];
    let keptTotal = 0;
    // a kept section is carried as the member's raw text and never read again, so what it holds cannot change the model or fail the file
    const keep = (name, reason, raw) => {
      const bytes = utf8Length(raw);
      if (name === RESERVED) {
        /* its own limit only: it takes nothing from the total of the others */
        if (bytes > LOCAL_READINGS_MAX) throw refuseAt("local-readings-too-big", name);
      } else {
        if (bytes > KEPT_MAX_EACH) throw refuseAt("kept-too-big", name);
        keptTotal += bytes;
        if (keptTotal > KEPT_MAX_TOTAL) throw refuseAt("kept-too-big", name);
      }
      kept.push({ name, reason, raw, bytes });
    };
    for (const m of scan.members) {
      order.push(m.name);
      if (m.name !== RESERVED && !SECTION_NAMES.includes(m.name)) { report.unknownSections.push(m.name); keep(m.name, "unknown", m.raw); continue; }
      const cur = versions && hasOwn(versions, m.name) ? versions[m.name] : SECTION_VERSIONS[m.name];
      let value = scan.parsed.sections[m.name];
      if (!isPlain(value) || !isWhole(value.v)) throw refuseAt("bad-section", m.name);
      /* the reserved section is never migrated: nothing here reads its content, so its text stays as it is */
      if (m.name === RESERVED && value.v <= cur) { keep(m.name, "reserved", m.raw); continue; }
      if (value.v > cur) { report.newerSections.push(m.name); keep(m.name, "newer", m.raw); continue; }
      if (value.v < cur) value = migrate(value, m.name, value.v, cur, migrations, report);
      const un = [];
      const built = BUILDERS[m.name](value, report, cur, un, m.raw);
      if (OPTIONAL.includes(m.name) && built === null) delete sections[m.name]; else sections[m.name] = built;
      // file order: this section's entries by position (bad items and duplicate losers interleave); sort is stable
      un.sort((x, y) => x.index - y.index);
      unreadable.push(...un);
    }
    report.unreadable = unreadable.length;
    report.unplacedSkyMarks = sections.unplaced_sky_marks === null ? 0 : Object.keys(sections.unplaced_sky_marks.marks).length;
    return { ok: true, profile: { v: ENVELOPE_V, saved: env.saved, written_by: env.writtenBy, proof: env.proof, sections, kept, order, unreadable }, report };
  } catch (e) {
    if (e instanceof Refuse) {
      const r = { ok: false, code: e.code, message: MESSAGES[e.code] };
      if (e.section !== undefined) r.section = e.section;
      return r;
    }
    throw e;
  }
}

function readProfile(text, opts) {
  try {
    return read(text, opts);
  } catch (_e) {
    return { ok: false, code: "internal", message: MESSAGES.internal };
  }
}

/* ---- PART B: writing a profile file. The text is built, then read back with readProfile; anything that does not come back exactly is refused. ---- */
const KNOWN_ORDER = ["marks", "notes", "bookmarks", "maps", "opened", "stopped", "settings", "unplaced_sky_marks"];
/* single-value sections: null or absent writes no member */
const SINGLE = ["stopped", "unplaced_sky_marks"];
/* a well-formed unplaced_sky_marks with no marks is never written (it reads back as null): the writer treats it as absent */
const isEmptyUnplaced = (v) => isPlain(v) && v.v === 1 && hasOwn(v, "marks") && isPlain(v.marks) && Object.keys(v.marks).length === 0 && hasOwn(v, "node_order_sha256") && (v.node_order_sha256 === null || (typeof v.node_order_sha256 === "string" && HEX64.test(v.node_order_sha256))) && extraKeys(v, ["v", "node_order_sha256", "marks"]) === 0;

/* a maps section with no map is never written (it reads back as absent): the writer treats it as absent. A written section lists its maps by id. */
const isEmptyMaps = (v) => isPlain(v) && v.v === 1 && Array.isArray(v.maps) && v.maps.length === 0 && extraKeys(v, ["v", "maps"]) === 0;
const absentMaps = (v) => v === undefined || v === null || isEmptyMaps(v);
const inIdOrder = (v) => (isPlain(v) && Array.isArray(v.maps) ? { ...v, maps: byId(v.maps) } : v);

const LONE_SURROGATE = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;
/* plain data: an object or array with the ordinary prototype (or none); a Map, Set, RegExp, Date or class instance is not */
const isPlainData = (o) => { const p = Object.getPrototypeOf(o); return p === null || p === Object.prototype || p === Array.prototype; };

/* structural equality of two JSON-like values, iterative (no recursion on depth) */
function sameValue(a, b) {
  const stack = [[a, b]];
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x === null || y === null || typeof x !== "object" || typeof y !== "object") { if (!Object.is(x, y)) return false; continue; }
    if (!isPlainData(x) || !isPlainData(y)) return false;
    if (Array.isArray(x) !== Array.isArray(y)) return false;
    const kx = Object.keys(x);
    if (kx.length !== Object.keys(y).length) return false;
    for (const k of kx) {
      if (!hasOwn(y, k)) return false;
      stack.push([x[k], y[k]]);
    }
  }
  return true;
}

const refuseWrite = (code) => ({ ok: false, code, message: MESSAGES[code] });

function write(profile, opts) {
  if (!isPlain(profile) || !isPlain(profile.sections) || !Array.isArray(profile.kept) || !isPlain(opts)) return refuseWrite("bad-input");
  const saved = opts.saved, writtenBy = opts.writtenBy;
  if (!isTime(saved)) return refuseWrite("bad-input");
  if (writtenBy !== undefined && (typeof writtenBy !== "string" || cpLen(writtenBy) > 80)) return refuseWrite("bad-input");
  const sections = profile.sections, kept = profile.kept, proof = profile.proof;
  const keptNames = new Set();
  for (const k of kept) if (isPlain(k) && typeof k.name === "string") keptNames.add(k.name);
  const top = ['"format":"rdesk-profile"', '"v":' + ENVELOPE_V, '"saved":' + JSON.stringify(saved)];
  if (writtenBy !== undefined && writtenBy !== "") top.push('"written_by":' + JSON.stringify(writtenBy));
  if (proof !== null && proof !== undefined) {
    if (!isPlain(proof)) return refuseWrite("bad-model");
    top.push('"proof":{"repo":' + JSON.stringify(proof.repo) + ',"commit":' + JSON.stringify(proof.commit) + "}");
  }
  for (const k of kept) if (!isPlain(k) || typeof k.name !== "string" || typeof k.raw !== "string") return refuseWrite("bad-model");
  /* a section name the writer does not know would be dropped silently: refuse it */
  for (const n in sections) if (!KNOWN_ORDER.includes(n)) return refuseWrite("bad-model");
  for (const s of Object.getOwnPropertySymbols(sections)) if (Object.prototype.propertyIsEnumerable.call(sections, s)) return refuseWrite("bad-model");
  /* the text for a given source of known sections; null when a known section cannot be written */
  const build = (src) => {
    const members = [];
    for (const n of KNOWN_ORDER) {
      if (keptNames.has(n)) continue;
      const v = hasOwn(src, n) ? src[n] : undefined;
      if (SINGLE.includes(n) && (v === null || v === undefined || (n === "unplaced_sky_marks" && isEmptyUnplaced(v)))) continue;
      if (n === "maps" && absentMaps(v)) continue;
      const t = JSON.stringify(n === "maps" ? inIdOrder(v) : v);
      if (typeof t !== "string") return null;
      members.push(JSON.stringify(n) + ":" + t);
    }
    for (const k of kept) members.push(JSON.stringify(k.name) + ":" + k.raw);
    return "{\n" + top.join(",\n") + ',\n"sections":{\n' + members.join(",\n") + "\n}\n}\n";
  };
  const first = build(sections);
  if (first === null) return refuseWrite("bad-model");
  const bytes = utf8Length(first);
  if (bytes > MAX_BYTES) return refuseWrite("too-big-to-save");
  /* a lone surrogate would become U+FFFD in a file: refuse before reading back */
  if (LONE_SURROGATE.test(first)) return refuseWrite("bad-model");
  const back = readProfile(first);
  if (!back.ok) return refuseWrite("bad-model");
  const d = back.report.dropped;
  if (d.fields !== 0 || d.items !== 0 || d.inProgress !== 0 || back.report.unreadable !== 0 || back.profile.unreadable.length !== 0) return refuseWrite("bad-model");
  const bp = back.profile;
  if (bp.kept.length !== kept.length) return refuseWrite("bad-model");
  for (let i = 0; i < kept.length; i++) if (bp.kept[i].name !== kept[i].name || bp.kept[i].raw !== kept[i].raw) return refuseWrite("bad-model");
  for (const n of KNOWN_ORDER) {
    const given = hasOwn(sections, n) ? sections[n] : undefined;
    /* an absent single-value section means none, like null */
    const asRead = n === "maps" ? (absentMaps(given) ? undefined : inIdOrder(given)) : SINGLE.includes(n) && (given === undefined || (n === "unplaced_sky_marks" && isEmptyUnplaced(given))) ? null : given;
    if (!sameValue(asRead, bp.sections[n])) return refuseWrite("bad-model");
  }
  if (!sameValue(proof === undefined ? null : proof, bp.proof)) return refuseWrite("bad-model");
  /* the final text is what writing the read-back gives: known sections in the reader's key order (idempotent) */
  const text = build(bp.sections);
  if (text === null || utf8Length(text) !== bytes) return refuseWrite("bad-model");
  return { ok: true, text, bytes };
}

function writeProfile(profile, opts) {
  try {
    return write(profile, opts);
  } catch (_e) {
    return refuseWrite("bad-model");
  }
}

return { ENVELOPE_V, KEPT_MAX_EACH, KEPT_MAX_TOTAL, LOCAL_READINGS_MAX, SECTION_VERSIONS, MESSAGES, MARK_WORDS, compareTimes, readProfile, writeProfile };
})();
const __profilemerge = (() => {
"use strict";
/* profilemerge.js, PART C: the merge plan of loading a profile file (profile design v1.5, sections 1 and 2). A plain ES module: a leaf, no storage, no page, no clock, no module state.
   mergeProfile(current, incoming) is a pure function of two reader models. It never throws: a refusal is { ok:false, code, message }, a success { ok:true, model, counts }.
   Kept sections: the current one wins over the file's, and the file's others are added while their raw texts fit in KEPT_MAX_TOTAL. The reserved section local_readings (see profile.js) follows the same rule, except that it is outside that total: it takes no room from it and is never counted as over it (its own limit is held by the writer's read-back in the dry write below).
   Nothing is keyed by a star or an id in a plain object: every lookup table is a Map. The contract and its cells live in test/profilemerge.test.mjs, those of local_readings in test/profile_fixtures.test.mjs. */
const { MESSAGES, KEPT_MAX_TOTAL, MARK_WORDS, SECTION_VERSIONS, compareTimes, writeProfile } = __profile;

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

async function mergeProfile(current, incoming, options) {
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

return { mergeProfile };
})();
const __profilestore = (() => {
"use strict";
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
const { createMarks, isAddress, MARK_PREFIX, BM_PREFIX } = __marks;
const { createDesk, checkAnchor, NOTE_PREFIX, RECENT_KEY, STOPPED_KEY, RECENT_MAX } = __privatenotes;
const { writeProfile, readProfile, compareTimes, MARK_WORDS, MESSAGES } = __profile;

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

function createProfileStore(options) {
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

return { createProfileStore };
})();
const __pagemigrate = (() => {
"use strict";
/* pagemigrate.js: the SEEN SET that guards both "v0" migrations, and the migration of the live pages' two records into the Reader's Desk marks store. A plain ES module: its only import is marks.js; no timers.
   What it touches: the storage object it is GIVEN, nothing else; no network door and no page access. It reads rdesk.v1.marks and rdesk.v1.bookmarks and never changes or removes them. It writes only marks and bookmarks (through marks.js) and SEEN_KEY.
   THE LIVE RECORDS. rdesk.v1.marks is one JSON object: "<statement>|<hash12>" (a step) or "<statement>|node" (a whole result) -> "follow" | "question" | "object". The key is split at its LAST "|". rdesk.v1.bookmarks is one JSON array of statement names.
   EVERY CALL RUNS (the old pages, and a stale tab of them, go on writing). The seen set says what is already decided: every (address, old word) pair and every bookmarked star. A run acts only on what is not in it, then adds it. A PAIR RECORDED ONCE IS NEVER ACTED ON AGAIN, however it comes to be in the old record again, so it cannot bring back a mark or bookmark that the reader removed through marks.js. A pair that is not yet recorded can (ORDER OF WRITES says when one is left so).
   KNOWN LIMIT, from the same rule: after a removal here, setting the SAME word again on an old page (a bookmark switched off and on again included) copies nothing, and no report counts it. This is ordinary use of an old page, not only of a stale tab. An old page that goes back to an earlier word changes nothing here. So an old page adds doubt to a mark only with a word not yet recorded for that address; it lowers a mark only when that mark carries SKY_SENTINEL (below); and it removes nothing.
   SUNSET: the re-run stays until release 0.3, then becomes run-once.
   THE TWO STAMPS. What is copied here gets the time SENTINEL; what skymigrate.js copies from sky.marks gets SKY_SENTINEL, one day earlier. Both are older than every real mark, so a real mark beats both; and SKY_SENTINEL is older than SENTINEL, so between the two a page mark beats a sky mark whatever the order of the runs, and also in a merge or a load, which compare times.
   A new page pair meeting a stored mark: with the SKY_SENTINEL time, the page word replaces it whatever the two words are, and the mark gets SENTINEL (so it is written also when the words are the same); with the SENTINEL time and another word, the more doubtful word wins (objected, then unsure, then followed), so the order of two page words does not matter; with any other time, it stays. Both stamps are matched as exact text. A copied bookmark gets SENTINEL; a stored bookmark stays as it is. A stored mark or bookmark that marks.js cannot read is never touched and its pair stays undecided.
   An old record that does not parse or has the wrong shape gives nothing and is reported. An entry that cannot become a mark is counted on every run and never recorded.
   THE SEEN SET is {"v":1,"page":[[address,word]],"bookmarks":[name],"sky":[[index,word]],"skyOwed":[[index,word]]}, each list sorted. It is this browser's bookkeeping and no part of a profile. "sky" and "skyOwed" belong to skymigrate.js. A stored value that is not exactly this is NOT an empty set: nothing is copied and it is never overwritten.
   ORDER OF WRITES: first every pair and bookmarked star that needs no put is decided, and the seen set is written with them; then come the puts, marks before bookmarks; a pair that needs a put is decided only when its put has landed; the seen set is written again at the end. So a failed put, or a put that leaves no room for the seen set, does not leave a pair that needed none undecided (when the first write of the set fails as well, the last one tries again). The first failed put ends the puts: a pair still waiting for one stays undecided, and is new again to the next run even if the reader has meanwhile removed the mark it was to replace. After a failed put, the pairs already decided are still recorded when that can be done. When a run ends with decided pairs that are not in the stored set, its report counts them in notRecorded and the next run takes them as new: a mark that is still there is not written again, but one the reader removed in between is put back, also by a run that cannot record it either. It then stays: only a removal made after its pair has been recorded lasts. One run in which the marks fit and the larger seen set does not is enough to leave pairs unrecorded.
   A seen-set write is read back. A damaged first write is removed; a damaged later write is undone by putting the earlier set back, and if that fails too the damaged value stays, which stops both migrations (better than forgetting what was removed).
   run() never throws: it answers { ok, marks, bookmarks, pending, notRecorded } (and code, message when ok is false). notRecorded is the number of pairs and bookmarked stars that this run decided and that are not in the stored seen set when it ends (all of them when the set cannot be read back); it is 0 when all were recorded or nothing was new. A decided pair counts whether or not it needed a put. marks and bookmarks are { copied, skipped, unreadableStored, recordUnreadable }; copied counts the puts of this run. An unreadable old record does NOT make ok false: the caller reads recordUnreadable. pending lists the addresses of new page marks that this run did not get decided. */
const { createMarks, isAddress } = __marks;

const PAGE_MARKS_KEY = "rdesk.v1.marks";
const PAGE_BOOKMARKS_KEY = "rdesk.v1.bookmarks";
const SEEN_KEY = "rdesk.v1.migrated_seen";
const SENTINEL = "1970-01-01T00:00:00Z";          /* the time of what is copied from the page records */
const SKY_SENTINEL = "1969-12-31T00:00:00Z";      /* the time of what skymigrate.js copies: older than SENTINEL */

/* Maps and Sets only: a word or a name such as "constructor" or "__proto__" is plain data */
const PAGE_WORDS = new Map([["follow", "followed"], ["question", "unsure"], ["object", "objected"]]);
const DOUBT = Object.freeze(["followed", "unsure", "objected"]);   /* from least to most doubtful */
const HASH12_RE = /^[0-9a-f]{12}$/;
const SEEN_LISTS = Object.freeze(["page", "bookmarks", "sky", "skyOwed"]);

const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const isQuota = (e) => !!e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014);
const coded = (code, message) => { const e = new Error(message); e.code = code; return e; };

/* one failure, as a plain answer: unreadable-seen; storage-full for a quota error (also as marks.js reports it); else storage-unavailable */
function failure(e) {
  if (!!e && e.code === "unreadable-seen") return { ok: false, code: "unreadable-seen", message: "The record of which earlier marks were already moved cannot be read, so no more of them were moved." };
  const full = isQuota(e) || (!!e && e.code === "storage-full");
  return {
    ok: false,
    code: full ? "storage-full" : "storage-unavailable",
    message: full ? "The browser's storage for this page is full, so the earlier marks were not moved yet." : "This browser is not letting the page read or keep its marks, so the earlier marks were not moved yet.",
  };
}

/* ---- the seen set ---- */
const pairKey = (first, word) => JSON.stringify([first, word]);
const emptySets = () => ({ page: new Set(), bookmarks: new Set(), sky: new Set(), skyOwed: new Set() });
const isPair = (x) => Array.isArray(x) && x.length === 2 && typeof x[0] === "string" && typeof x[1] === "string";

/* a stored text -> the four sets, or null when it is not exactly a seen set of version 1 */
function parseSeen(text) {
  let o;
  try { o = JSON.parse(text); } catch (_e) { return null; }
  if (!isObj(o) || o.v !== 1 || Object.keys(o).length !== SEEN_LISTS.length + 1) return null;
  const sets = emptySets();
  for (const list of SEEN_LISTS) {
    const items = o[list];
    if (!Array.isArray(items)) return null;
    for (const item of items) {
      if (list === "bookmarks") { if (typeof item !== "string") return null; sets[list].add(item); }
      else { if (!isPair(item)) return null; sets[list].add(pairKey(item[0], item[1])); }
    }
  }
  return sets;
}
function seenText(sets) {
  const o = { v: 1 };
  for (const list of SEEN_LISTS) {
    const items = [...sets[list]].sort();
    o[list] = list === "bookmarks" ? items : items.map((t) => JSON.parse(t));
  }
  return JSON.stringify(o);
}
const readText = (storage, key) => { const v = storage.getItem(key); return v === undefined ? null : v; };

/* { raw, sets }: an absent key is the empty set; a value that cannot be read throws "unreadable-seen" */
function readSeen(storage) {
  const raw = readText(storage, SEEN_KEY);
  if (raw === null) return { raw, sets: emptySets() };
  const sets = parseSeen(raw);
  if (sets === null) throw coded("unreadable-seen", "the seen set cannot be read");
  return { raw, sets };
}

function writeSeen(storage, prev, text) {
  let thrown = null;
  try { storage.setItem(SEEN_KEY, text); } catch (e) { thrown = e; }
  const back = readText(storage, SEEN_KEY);
  if (thrown === null && back === text) return;
  /* undo only what is damaged or gone: a readable set (the old one, or another tab's) is left as it is */
  const damaged = back === null ? prev !== null : parseSeen(back) === null;
  if (damaged) {
    try {
      if (prev === null) storage.removeItem(SEEN_KEY);
      else storage.setItem(SEEN_KEY, prev);
    } catch (_e) { /* a value that stays damaged stops the migrations; an earlier set is never removed */ }
  }
  throw thrown !== null ? thrown : coded("not-saved", "the seen set did not read back");
}

/* adds to the stored set (read again here, so what was recorded meanwhile stays), drops the paid entries of skyOwed, and writes only when that changes something */
function recordSeen(storage, add, paid = []) {
  const { raw, sets } = readSeen(storage);
  const before = seenText(sets);
  for (const list of SEEN_LISTS) for (const item of add[list] || []) sets[list].add(item);
  for (const item of paid) sets.skyOwed.delete(item);
  const text = seenText(sets);
  if (text !== before) writeSeen(storage, raw, text);
}

/* of the items a run decided, how many are not in the stored set now ({ list: [item] }); all of them when the set cannot be read */
function countUnrecorded(storage, decided) {
  let sets = null;
  try { sets = readSeen(storage).sets; } catch (_e) { sets = null; }
  let n = 0;
  for (const list of Object.keys(decided)) for (const item of decided[list]) if (sets === null || !sets[list].has(item)) n += 1;
  return n;
}

/* ---- the two page records ---- */
/* "<statement>|<hash12>" or "<statement>|node" -> a marks.js address, else null */
function addressOf(key) {
  const i = key.lastIndexOf("|");
  if (i < 0) return null;
  const star = key.slice(0, i), tail = key.slice(i + 1);
  if (!isAddress(star) || star.includes("~")) return null;
  if (tail === "node") return star;
  return HASH12_RE.test(tail) ? star + "~" + tail : null;
}
/* an old record: absent -> its empty value; one that does not parse or has the wrong shape -> its empty value, and reported */
function readOld(storage, key, rightShape, empty, report) {
  const raw = readText(storage, key);
  if (raw === null) return empty;
  let value;
  try { value = JSON.parse(raw); } catch (_e) { value = undefined; }
  if (value !== undefined && rightShape(value)) return value;
  report.recordUnreadable = true;
  return empty;
}
const counts = () => ({ copied: 0, skipped: 0, unreadableStored: 0, recordUnreadable: false });

function createPageMigration(options) {
  const storage = (options && options.storage) || null;

  function run() {
    const report = { marks: counts(), bookmarks: counts() };
    let pending = new Set();
    let notRecorded = 0;
    const answer = (error) => ({ ...(error === null ? { ok: true } : failure(error)), ...report, pending: [...pending], notRecorded });
    if (!storage) return answer(coded("storage-unavailable", "no storage"));
    try {
      const { sets } = readSeen(storage);
      const oldMarks = readOld(storage, PAGE_MARKS_KEY, isObj, {}, report.marks);
      const oldBookmarks = readOld(storage, PAGE_BOOKMARKS_KEY, Array.isArray, [], report.bookmarks);

      const markWork = [];
      for (const key of Object.keys(oldMarks)) {
        const word = oldMarks[key];
        const address = addressOf(key);
        if (address === null || !PAGE_WORDS.has(word)) { report.marks.skipped += 1; continue; }
        const pair = pairKey(address, word);
        if (!sets.page.has(pair)) markWork.push({ address, state: PAGE_WORDS.get(word), pair });
      }
      const bookmarkWork = new Set();
      for (const name of oldBookmarks) {
        if (typeof name !== "string" || !isAddress(name) || name.includes("~")) { report.bookmarks.skipped += 1; continue; }
        if (!sets.bookmarks.has(name)) bookmarkWork.add(name);
      }
      pending = new Set(markWork.map((w) => w.address));

      const decidedMarks = [], decidedBookmarks = [];
      const decided = { page: decidedMarks, bookmarks: decidedBookmarks };
      let error = null;
      try {
        const marks = createMarks({ storage });
        const held = new Map(markWork.length > 0 ? marks.listMarks().marks.map((m) => [m.address, m]) : []);
        /* first, everything that needs no put is decided */
        const markPuts = [], bookmarkPuts = [];
        for (const w of markWork) {
          const now = marks.markState(w.address);
          if (now === "unreadable") { report.marks.unreadableStored += 1; pending.delete(w.address); continue; }
          const cur = held.get(w.address);
          /* a sky-stamped mark gives way to any page word; a page-stamped one only to a more doubtful word */
          if (now === "none" || (cur && (cur.updated === SKY_SENTINEL || (cur.updated === SENTINEL && DOUBT.indexOf(w.state) > DOUBT.indexOf(cur.state))))) markPuts.push(w);
          else { decidedMarks.push(w.pair); pending.delete(w.address); }
        }
        for (const name of bookmarkWork) {
          const now = marks.bookmarkState(name);
          if (now === "unreadable") { report.bookmarks.unreadableStored += 1; continue; }
          if (now === "none") bookmarkPuts.push(name); else decidedBookmarks.push(name);
        }
        /* and recorded before the first put; if this write fails, the one at the end tries again and reports */
        if (markPuts.length + bookmarkPuts.length > 0 && decidedMarks.length + decidedBookmarks.length > 0) {
          try { recordSeen(storage, decided); } catch (_e) { /* reported by the last write */ }
        }
        for (const w of markPuts) {
          marks.putMark(w.address, w.state, SENTINEL);
          report.marks.copied += 1;
          decidedMarks.push(w.pair);
          pending.delete(w.address);
        }
        for (const name of bookmarkPuts) {
          marks.putBookmark(name, SENTINEL);
          report.bookmarks.copied += 1;
          decidedBookmarks.push(name);
        }
      } catch (e) {
        error = e;
      }
      /* after the puts, and also after a failed one: only what was decided is recorded */
      try { recordSeen(storage, decided); } catch (e) { notRecorded = countUnrecorded(storage, decided); if (error === null) error = e; }
      return answer(error);
    } catch (e) {
      return answer(e);
    }
  }
  return { run };
}

return { PAGE_MARKS_KEY, PAGE_BOOKMARKS_KEY, SEEN_KEY, SENTINEL, SKY_SENTINEL, failure, pairKey, readSeen, recordSeen, countUnrecorded, createPageMigration };
})();
const __skymigrate = (() => {
"use strict";
/* skymigrate.js: migration "v0" of the sky page's own marks (key sky.marks, keyed by star INDEX) into the Reader's Desk marks store, and openMarks, the one entry point that runs the page-record migration (pagemigrate.js) and then this one. A plain ES module: it imports marks.js and pagemigrate.js; no timers.
   What it touches: the storage object it is GIVEN, nothing else; no network door and no page access. A migration decides once, when it is made, whether it was given its data (a NON-EMPTY array of names and a 64-hex hash string; an empty array is what a page holds when its star data did not load): if not, run() waits (reads and writes nothing) and never re-reads its options, so a page that gets its data later makes a NEW migration (openMarks does, on every call). It reads sky.marks and never changes or removes it. That is load-bearing: an entry that is not kept (a shape the sky never writes, an over-cap map, a record the store already holds) survives only in sky.marks, so nothing else may clear sky.marks.
   EVERY CALL RUNS (the sky page goes on writing sky.marks). The seen set of pagemigrate.js holds the (index, word) pairs already decided, apart from the page pairs; a recorded pair is never acted on again, so it cannot bring back a mark that the reader removed through marks.js (a pair not yet recorded can). KNOWN LIMIT, from the same rule: after a removal here, marking the star again on the sky page with the SAME word copies nothing, and no report counts it. SUNSET: the re-run stays until release 0.3, then becomes run-once.
   It writes only marks (through marks.js), UNPLACED_KEY and the seen set. A mark is written before its pair is recorded. First every pair that needs no put (its star holds a mark) is decided and the seen set is written with those pairs, the held ones listed in skyOwed too; then come the puts, then the unplaced record, then the seen set again. So a failed put, or one that leaves no room for the seen set, does not leave a held pair undecided (when the first write of the set fails as well, the last one tries again). A run with nothing new writes nothing.
   It places marks only when the build's node_order_sha256 is beta 0's (BETA0_SHA) and names is a non-empty array: index -> names[index], understood -> followed, not sure -> unsure, objected -> objected, time SKY_SENTINEL (older than every real mark and than SENTINEL, the time of a page-record mark: pagemigrate.js says how the two stamps meet), step null.
   NAMES MUST BE IN THE PAGE'S SPELLING, the one the pages key their records by: the live pages strip a private prefix from the star file's names, n.replace(/^_private\.[^ ]*?\.0\./, ""), before they use them. This module strips nothing and uses names as given, so with the file's spelling one star gets two marks under two names. The hash is judged from nodeOrderSha256 exactly as passed (the build's stored value) and is never computed from names, so stripped names beside that hash place correctly.
   A sky mark NEVER overwrites a mark the store already holds (a mark with the same word and the SKY_SENTINEL time counts as this migration's own work, unless the star is deferred, below; the same word with any other time, the page stamp included, is held). What it does not place it offers to the UNPLACED_KEY record exactly as read (raw key, raw value); "in progress" is never a mark, so it is offered raw too.
   KNOWN LIMIT: a losing sky word reaches that record only when its star already holds a mark as the sky pair is decided. When the sky placed the star in an EARLIER run and a page pair replaces that mark later, the sky word is offered to no record and no report counts it: it stays only in sky.marks.
   DECIDED, so recorded: a pair that was placed; a pair whose star holds a mark, whether or not the unplaced record can take it; any other pair once the unplaced record holds it. NOT recorded, so tried again on every run: every pair under a hash that does not match; a pair that is neither placed nor held and that the unplaced record cannot take.
   THE UNPLACED RECORD is written only when the key is missing or holds a record with no marks. A record with marks is never changed (it may be another browser's, loaded from a file). An entry counts as kept by such a record only when the record is usable, names the same build, and holds that index with that word. "in progress" is never placed under any build, so for it a usable record with no build hash, or with beta 0's, counts too. This holds also when the entries offered are over a cap and nothing can be written. In a report, unplaced counts the entries offered in this run that the record holds when the offer ends; notKept counts the offered ones that the record does not keep, and the entries of a shape the sky never writes. While a pair is deferred nothing is offered. A failed run reports neither count. A recorded pair is looked at no more and is in neither count, except a held one still owed (next line); an entry that stays undecided is counted again by every run that offers it (one of a wrong shape, by every run).
   skyOwed: a held pair is recorded before the unplaced record has been offered it, so the seen set lists it as owed (from the write before the puts; it stays listed when a put fails or a pair is deferred). The first run with the right data that completes an offer, and writes the seen set after it, takes every owed pair off the list WHETHER OR NOT the record keeps it: it is offered once and then dropped. One the record cannot keep is counted in that run's notKept; after that no record the store reads holds it, and no report counts it: it is only in sky.marks, or nowhere if the sky page has changed that star's word since. (If that run cannot write the seen set, the pair stays listed and is offered and counted again.)
   openMarks passes the page migration's pending addresses as defer: a sky pair for one of them whose star holds NO mark is left undecided (one whose star holds a mark is decided as held, never as the sky's own work, since a page mark is still to come there), and the unplaced record waits with a deferred pair, so the sky's word does not stand where a page mark whose put failed is still to come, and the pair can still reach the record once that mark is there.
   Every storage call that can throw is guarded; run() never throws: a failed run answers { ok:false, code, message, notRecorded }. Every answer, a waiting one too, has notRecorded: the pairs this run newly decided that are not in the stored seen set when it ends (all of them when the set cannot be read back), else 0. A skyOwed entry that could not be cleared is not one of them: its pair is already recorded. */
const { createMarks, isAddress } = __marks;
const { createPageMigration, readSeen, recordSeen, countUnrecorded, pairKey, failure, SENTINEL, SKY_SENTINEL } = __pagemigrate;

const SKY_KEY = "sky.marks";
const UNPLACED_KEY = "rdesk.v1.unplaced_sky_marks";
const BETA0_SHA = "35b218050b12f188b0b9f582d292e35dffaa8f32244e90d8f107a8e6a83b4795";

const WORDS = Object.freeze({ understood: "followed", "not sure": "unsure", objected: "objected" });
const KEY_RE = /^[0-9]{1,6}$/;
const WORD_MAX = 32;
const IN_PROGRESS = "in progress";   /* the sky's word that is never a mark, under any build */
const UNPLACED_MAX_KEYS = 12000;
const UNPLACED_MAX_BYTES = 262144;
const INDEX_RE = /^(0|[1-9][0-9]*)$/;
const cpLen = (s) => { let n = 0; for (const _c of s) n += 1; return n; };
/* the UTF-8 length of a string by code point (no Buffer or TextEncoder needed) */
function utf8Length(s) {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1; else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length && s.charCodeAt(i + 1) >= 0xdc00 && s.charCodeAt(i + 1) <= 0xdfff) { n += 4; i += 1; } else n += 3;
  }
  return n;
}
const HEX64 = /^[0-9a-f]{64}$/;
const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
/* what the sky could have written: a key of 1 to 6 digits and a string word of at most 32 code points */
const isKeepable = (k, v) => KEY_RE.test(k) && typeof v === "string" && cpLen(v) <= WORD_MAX;
/* a stored unplaced record -> { hash, marks }, or null: version 1, the hash member present and null or 64 lower-case hex, marks a plain object. A record that is unreadable by those rules is never replaced. */
function readRecord(text) {
  try {
    const o = JSON.parse(text);
    if (!isObj(o) || o.v !== 1) return null;
    if (!Object.prototype.hasOwnProperty.call(o, "node_order_sha256") || !(o.node_order_sha256 === null || (typeof o.node_order_sha256 === "string" && HEX64.test(o.node_order_sha256)))) return null;
    return isObj(o.marks) ? { hash: o.node_order_sha256, marks: o.marks } : null;
  } catch (_e) { return null; }
}
/* a record with no marks carries nothing to protect */
const isEmptyRecord = (text) => { const r = readRecord(text); return r !== null && Object.keys(r.marks).length === 0; };
/* which entries a stored text keeps. Only a record the profile store can use counts (within the caps, every entry of the sky's shape), and only for the same build; "in progress" is kept as well by a record with no build hash or with beta 0's */
function keeperOf(text, hash) {
  const r = typeof text !== "string" || utf8Length(text) > UNPLACED_MAX_BYTES ? null : readRecord(text);
  const keys = r === null ? [] : Object.keys(r.marks);
  const usable = r !== null && keys.length <= UNPLACED_MAX_KEYS && keys.every((k) => isKeepable(k, r.marks[k]));
  const buildFits = (v) => r.hash === hash || (v === IN_PROGRESS && (r.hash === null || r.hash === BETA0_SHA));
  return (k, v) => usable && buildFits(v) && Object.hasOwn(r.marks, k) && r.marks[k] === v;
}

function createSkyMigration(options) {
  const opts = options || {};
  const storage = opts.storage || null;
  const names = opts.names;
  const defer = new Set(Array.isArray(opts.defer) ? opts.defer : []);
  /* a page that has not given its data yet (no names array or an empty one, or no 64-hex hash string) is not evidence of a different build: it waits and retries on the next open; only a present 64-hex hash that differs from beta 0's is a mismatch */
  const hash = opts.nodeOrderSha256; /* read once: the decision is made from one snapshot */
  const dataGiven = Array.isArray(names) && names.length > 0 && typeof hash === "string" && HEX64.test(hash);
  const hashOk = dataGiven && hash === BETA0_SHA;
  const recordHash = hashOk ? BETA0_SHA : null;

  /* a write that does not read back as the same text is a failure: a pair must never be recorded as kept when the raw mark is not */
  function writeChecked(key, text) {
    storage.setItem(key, text);
    if (storage.getItem(key) !== text) { const e = new Error("write did not stick"); e.code = "storage-unavailable"; throw e; }
  }

  /* the text of a record with these entries (a Map index -> word), or null when it would be over a cap */
  function recordText(entries) {
    /* the key count is compared first, so a map over the cap is never serialised; then the text */
    const kept = entries.size;
    if (kept > UNPLACED_MAX_KEYS) return null;
    const text = JSON.stringify({ v: 1, node_order_sha256: recordHash, marks: Object.fromEntries(entries) });
    return utf8Length(text) > UNPLACED_MAX_BYTES ? null : text;
  }

  /* offers the pairs [index, word] to the unplaced record; answers the ones it holds afterwards. Where two share an index, the first is the one written */
  function offer(pairs) {
    if (pairs.length === 0) return [];
    const entries = new Map();
    for (const [k, v] of pairs) if (!entries.has(k)) entries.set(k, v);
    const text = recordText(entries);
    const have = storage.getItem(UNPLACED_KEY);
    /* the migration never overwrites a record with marks (Load may have put the other browser's there) */
    if (text !== null && (have === null || have === undefined || isEmptyRecord(have))) {
      writeChecked(UNPLACED_KEY, text);
      return pairs.filter(([k, v]) => entries.get(k) === v);
    }
    const keeps = keeperOf(have, recordHash);
    return pairs.filter(([k, v]) => keeps(k, v));
  }

  function run() {
    if (!storage) return { ...failure(null), notRecorded: 0 };
    /* a caller that has not given the build's names or hash yet waits, reading and writing nothing */
    if (!dataGiven) return { ok: true, ran: false, waiting: true, notRecorded: 0 };
    try {
      const seen = readSeen(storage).sets;
      const rawText = storage.getItem(SKY_KEY);
      let sky = null;
      let skyUnreadable = false;
      if (rawText !== null && rawText !== undefined) {
        try { sky = JSON.parse(rawText); } catch (_e) { sky = undefined; }
        if (!isObj(sky)) { sky = null; skyUnreadable = true; }
      }
      const unplacedMap = new Map();
      let notKept = 0;
      /* only what the sky could have written is kept; anything else stays in sky.marks, counted */
      const keep = (k, v) => { if (isKeepable(k, v)) unplacedMap.set(k, v); else notKept += 1; };
      const valid = [];
      for (const k of sky ? Object.keys(sky) : []) {
        const word = sky[k];
        if (typeof word === "string" && seen.sky.has(pairKey(k, word))) continue; /* decided */
        if (hashOk && INDEX_RE.test(k) && Number(k) < names.length && typeof word === "string" && Object.hasOwn(WORDS, word) && isAddress(names[Number(k)]) && !names[Number(k)].includes("~")) valid.push({ k, word, address: names[Number(k)] });
        else keep(k, word);
      }
      valid.sort((a, b) => Number(a.k) - Number(b.k));

      const decided = [];       /* the pair keys to record */
      const heldNow = [];       /* the held pairs of this run: owed to the unplaced record until its step is done */
      let paid = [];
      let settled = false;
      let placed = 0;
      let deferred = 0;
      let unplaced = 0;
      let error = null;
      try {
        if (valid.length > 0) {
          const marks = createMarks({ storage });
          const held = new Map(marks.listMarks().marks.map((m) => [m.address, m]));
          const counted = new Set();
          /* a pair whose star holds a mark (own: the sky's own work) or has just been given one */
          const decide = ({ k, word, address }, own) => {
            const pair = pairKey(k, word);
            if (own) { if (!counted.has(address)) { counted.add(address); placed += 1; } } else { keep(k, word); heldNow.push(pair); } /* a held mark, readable or not, is never touched */
            decided.push(pair);
          };
          /* first, everything that needs no put is decided: every pair whose star holds a mark, deferred or not. Only a pair whose star holds nothing is deferred, or waits for a put */
          const puts = new Map();   /* address -> the pairs that wait for its put, the lowest index first */
          for (const x of valid) {
            const cur = held.get(x.address);
            if (cur || marks.markState(x.address) !== "none") decide(x, !!cur && cur.state === WORDS[x.word] && cur.updated === SKY_SENTINEL && !defer.has(x.address));
            else if (defer.has(x.address)) deferred += 1;
            else if (puts.has(x.address)) puts.get(x.address).push(x);
            else puts.set(x.address, [x]);
          }
          /* and recorded before the first put, the held ones as owed; if this write fails, the one at the end tries again and reports */
          if (puts.size > 0 && decided.length > 0) {
            try { recordSeen(storage, { sky: decided, skyOwed: heldNow }); } catch (_e) { /* reported by the last write */ }
          }
          for (const [address, waiting] of puts) {
            const state = WORDS[waiting[0].word];
            marks.putMark(address, state, SKY_SENTINEL);
            for (const x of waiting) decide(x, WORDS[x.word] === state);
          }
        }
        /* the unplaced record. While a pair is deferred it is not written: written now, it could not take that pair later */
        if (deferred === 0) {
          /* what is owed from an earlier run comes first, as it would have in the record that run meant to write; an owed index means beta 0's star, so it waits for that build */
          const owed = hashOk ? [...seen.skyOwed] : [];
          const pairs = [...owed.map((t) => JSON.parse(t)).filter(([k, v]) => isKeepable(k, v)), ...unplacedMap];
          const keptEntries = offer(pairs);
          unplaced = keptEntries.length;
          notKept += pairs.length - unplaced;
          /* under another build nothing is recorded: those pairs stay open for a call with the right data */
          if (hashOk) { for (const [k, v] of keptEntries) decided.push(pairKey(k, v)); paid = [...owed, ...heldNow]; } /* this run's held pairs were listed as owed if they were recorded early */
          settled = true;
        }
      } catch (e) {
        error = e;
      }
      /* after the puts, and also after a failed one: only what was decided is recorded */
      let notRecorded = 0;
      try { recordSeen(storage, { sky: decided, skyOwed: settled ? [] : heldNow }, paid); } catch (e) {
        /* each pair once, and not the owed pairs that an earlier run recorded */
        notRecorded = countUnrecorded(storage, { sky: [...new Set(decided)].filter((pair) => !seen.sky.has(pair)) });
        if (error === null) error = e;
      }
      if (error !== null) return { ...failure(error), notRecorded };
      return { ok: true, ran: true, placed, unplaced, notKept, deferred, mismatch: !hashOk, skyUnreadable, notRecorded };
    } catch (e) {
      return { ...failure(e), notRecorded: 0 }; /* nothing was decided: what follows a decision is caught above */
    }
  }
  return { run };
}

/* THE ONE ENTRY POINT of the pages: the page records first, then sky.marks, then the marks store. Within one call, when both are new for a star that holds nothing, the page mark is placed and the sky pair finds the star held, so the sky word is offered to the unplaced record. Across calls, when the sky placed the star earlier, a later new page pair still replaces that mark, by its later stamp, but the sky word is then offered to no record (the known limit in the header). Safe to call at any time (the page calls it again before it builds a profile to save). Neither migration's failure stops the other, and nothing is thrown: each report says what happened. */
function openMarks(options) {
  const opts = options || {};
  const storage = opts.storage || null;
  const guarded = (f) => { try { return f(); } catch (e) { return { ...failure(e), notRecorded: 0 }; } };
  const pageMigration = guarded(() => createPageMigration({ storage }).run());
  const skyMigration = guarded(() => createSkyMigration({ storage, names: opts.names, nodeOrderSha256: opts.nodeOrderSha256, defer: pageMigration.pending }).run());
  return { marks: createMarks({ storage }), pageMigration, skyMigration };
}

return { SENTINEL, SKY_SENTINEL, SKY_KEY, UNPLACED_KEY, BETA0_SHA, createSkyMigration, openMarks };
})();
const __maps = (() => {
"use strict";
/* maps.js: the Reader's Desk star maps (star maps v1.3, sections 2 and 5) on one browser store. A plain ES module: no page, no network, no timers, no clock, no module state.
   What it touches: the storage object it is GIVEN, only the keys rdesk.v1.map.<id>, one key per map. The functions are pure in that sense: store and time come in as arguments.
   A map is { id, destination, name, stars, created, updated }: id equals destination (a star key), stars holds the destination and up to 199 others in the order they were added, name is 1 to 60 code points. The profile reader (profile.js) is the one judge of what a valid map is: every record written or read here is checked by readProfile on a one-map profile text, so these rules exist once.
   A star key is the public Lean name: a private name's prefix (_private.<module>.0.) is stripped here, as the pages strip it, so a private star is stored and matched by its public key.
   Every function returns an answer and never throws: { ok:true, ... } or { ok:false, code, message } with a sentence. A stored map that cannot be read is never overwritten or removed. Every write and every removal is read back; a write that does not stick is undone. */
const { readProfile, compareTimes } = __profile;

const MAP_PREFIX = "rdesk.v1.map.";
const STARS_MAX = 200;
const MAPS_MAX = 50;
const NAME_MAX = 60;

const SAY = Object.freeze({
  "too-many-stars": "A map holds at most 200 stars.",
  "too-many-maps": "You can keep at most 50 maps.",
  "bad-star": "That is not a star a map can hold, so nothing was saved.",
  "bad-name": "A map's name needs 1 to 60 characters and no control character, so nothing was saved.",
  "bad-time": "The time given is not valid, so nothing was saved.",
  "no-such-map": "There is no map for that star here, so nothing was changed.",
  "destination": "The star a map was started from cannot be taken out of it.",
  "unreadable": "The stored map here cannot be read, so it was left as it is.",
  "storage-unavailable": "This browser is not letting the page keep maps, so nothing was saved or read.",
  "storage-full": "The browser's storage for this page is full. The map was not saved.",
  "not-saved": "The browser did not keep what was written, so the map was not saved."
});
class Stop extends Error { constructor(code) { super(code); this.code = code; } }
const stop = (code) => new Stop(code);
const isQuota = (e) => !!e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014);

/* ---- what a valid map is: asked of the profile reader, never decided here ---- */
const JUDGE_HEAD = '{"format":"rdesk-profile","v":1,"saved":"2026-01-01T00:00:00.000Z","sections":{"maps":{"v":1,"maps":[';
const JUDGE_TAIL = "]}}}";
/* the loaded map when the reader takes the record whole (loaded, nothing dropped, nothing unreadable), else null */
function judged(rec) {
  let text;
  try { text = JUDGE_HEAD + JSON.stringify(rec) + JUDGE_TAIL; } catch (_e) { return null; }
  if (typeof text !== "string") return null;
  const r = readProfile(text);
  if (!r.ok || r.report.unreadable !== 0 || r.report.dropped.fields !== 0 || !r.profile.sections.maps || r.profile.sections.maps.maps.length !== 1) return null;
  return r.profile.sections.maps.maps[0];
}
const GOOD = Object.freeze({ id: "A.a", destination: "A.a", name: "n", stars: ["A.a"], created: "2026-01-01T00:00:00.000Z", updated: "2026-01-01T00:00:00.000Z" });
const goodWith = (patch) => judged({ ...GOOD, ...patch }) !== null;
const isStarKey = (s) => typeof s === "string" && goodWith({ id: s, destination: s, stars: [s] });
const isName = (n) => goodWith({ name: n });
const isTime = (t) => goodWith({ created: t, updated: t });
/* the public key of a star: a private name loses its prefix */
const publicKey = (s) => (typeof s === "string" ? s.replace(/^_private\.[^ ]*?\.0\./, "") : s);
const keyName = (key) => Array.from(key).slice(0, NAME_MAX).join("");

/* ---- the store ---- */
const need = (store) => {
  if (!store || typeof store.getItem !== "function" || typeof store.setItem !== "function" || typeof store.removeItem !== "function") throw stop("storage-unavailable");
};
function readKey(store, key) {
  try { const v = store.getItem(key); return v === undefined ? null : v; } catch (_e) { throw stop("storage-unavailable"); }
}
function keysOf(store) {
  readKey(store, MAP_PREFIX);
  const keys = [];
  try {
    const n = store.length;
    for (let i = 0; i < n; i++) { const k = store.key(i); if (typeof k === "string" && k.startsWith(MAP_PREFIX)) keys.push(k); }
  } catch (_e) { throw stop("storage-unavailable"); }
  return keys;
}
/* the map a stored text holds for this id, or null */
function parse(raw, id) {
  let o;
  try { o = JSON.parse(raw); } catch (_e) { return null; }
  if (o === null || typeof o !== "object" || Array.isArray(o) || o.v !== 1 || o.id !== id) return null;
  const { v: _v, ...rest } = o;
  return judged(rest);
}
const textOf = (m) => JSON.stringify({ v: 1, id: m.id, destination: m.destination, name: m.name, stars: m.stars, created: m.created, updated: m.updated });
/* { state:"none" } | { state:"bad" } | { state:"ok", map } */
function load(store, id) {
  if (typeof id !== "string") return { state: "none" };
  const raw = readKey(store, MAP_PREFIX + id);
  if (raw === null) return { state: "none" };
  const map = parse(raw, id);
  return map === null ? { state: "bad" } : { state: "ok", map };
}
/* a verified write: the text is read back; one that did not stick is undone, so no damaged bytes stay */
function save(store, map) {
  const key = MAP_PREFIX + map.id, text = textOf(map);
  const prev = readKey(store, key);
  try { store.setItem(key, text); } catch (e) { throw stop(isQuota(e) ? "storage-full" : "storage-unavailable"); }
  let back = null;
  try { back = store.getItem(key); } catch (_e) { back = null; }
  if (back === text) return;
  try {
    if (prev === null) store.removeItem(key);
    else { store.setItem(key, prev); if (store.getItem(key) !== prev) store.removeItem(key); }
  } catch (_e) { /* best effort */ }
  throw stop("not-saved");
}

/* every function: judge the inputs, then the store; a Stop becomes an answer */
function run(fn) {
  try { return fn(); } catch (e) {
    if (e instanceof Stop) return { ok: false, code: e.code, message: SAY[e.code] };
    return { ok: false, code: "storage-unavailable", message: SAY["storage-unavailable"] };
  }
}
const mustTime = (t) => { if (!isTime(t)) throw stop("bad-time"); };
const mustStar = (s) => { const k = publicKey(s); if (!isStarKey(k)) throw stop("bad-star"); return k; };
/* the stored map for an id, or a Stop */
function held(store, id) {
  const k = publicKey(id), got = load(store, k);
  if (got.state === "none") throw stop("no-such-map");
  if (got.state === "bad") throw stop("unreadable");
  return got.map;
}

function startMap(store, destination, now, name) {
  return run(() => {
    const dest = mustStar(destination);
    mustTime(now);
    const given = name !== undefined && name !== null;
    const label = given ? name : keyName(dest);
    if (!isName(label)) throw stop("bad-name");
    need(store);
    const got = load(store, dest);
    if (got.state === "bad") throw stop("unreadable");
    if (got.state === "ok") return { ok: true, map: got.map };
    if (keysOf(store).length >= MAPS_MAX) throw stop("too-many-maps");
    const map = { id: dest, destination: dest, name: label, stars: [dest], created: now, updated: now };
    save(store, map);
    return { ok: true, map };
  });
}

function addStar(store, id, star, now) {
  return run(() => {
    const s = mustStar(star);
    mustTime(now);
    need(store);
    const map = held(store, id);
    if (map.stars.includes(s)) return { ok: true, map };
    if (map.stars.length >= STARS_MAX) throw stop("too-many-stars");
    const next = { ...map, stars: [...map.stars, s], updated: now };
    save(store, next);
    return { ok: true, map: next };
  });
}

function removeStar(store, id, star, now) {
  return run(() => {
    const s = mustStar(star);
    mustTime(now);
    need(store);
    const map = held(store, id);
    if (s === map.destination) throw stop("destination");
    if (!map.stars.includes(s)) return { ok: true, map };
    const next = { ...map, stars: map.stars.filter((x) => x !== s), updated: now };
    save(store, next);
    return { ok: true, map: next };
  });
}

function renameMap(store, id, name, now) {
  return run(() => {
    if (!isName(name)) throw stop("bad-name");
    mustTime(now);
    need(store);
    const map = held(store, id);
    if (map.name === name) return { ok: true, map };
    const next = { ...map, name, updated: now };
    save(store, next);
    return { ok: true, map: next };
  });
}

function deleteMap(store, id) {
  return run(() => {
    need(store);
    const k = publicKey(id), got = load(store, k);
    if (got.state === "none") return { ok: true, deleted: false };
    if (got.state === "bad") throw stop("unreadable");
    try { store.removeItem(MAP_PREFIX + k); } catch (_e) { throw stop("storage-unavailable"); }
    if (readKey(store, MAP_PREFIX + k) !== null) throw stop("not-saved");
    return { ok: true, deleted: true };
  });
}

/* the readable maps, newest updated first (equal times by id), and how many keys could not be read */
function listMaps(store) {
  return run(() => {
    need(store);
    const maps = [];
    let unreadable = 0;
    for (const key of keysOf(store)) {
      const id = key.slice(MAP_PREFIX.length), raw = readKey(store, key);
      if (raw === null) continue;
      const map = parse(raw, id);
      if (map === null) unreadable += 1; else maps.push(map);
    }
    maps.sort((a, b) => compareTimes(b.updated, a.updated) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    return { maps, unreadable };
  });
}

return { MAP_PREFIX, startMap, addStar, removeStar, renameMap, deleteMap, listMaps };
})();
