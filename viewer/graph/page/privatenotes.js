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

export const NOTE_PREFIX = "rdesk.v1.note.";
export const RECENT_KEY = "rdesk.v1.recent";
export const STOPPED_KEY = "rdesk.v1.stopped";
export const RECENT_MAX = 20;
export const MAX_NOTE_CHARS = 20000;
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const FORMAT = "rdesk-export";
export const FORMAT_VERSION = 1;
export const UNREADABLE_FORMAT = "rdesk-unreadable";

const FIRST_WORDS_MAX = 40;
const ID_TRIES = 10;
const HEX32 = /^[0-9a-f]{32}$/;
const HEX64 = /^[0-9a-f]{64}$/;
const ISO = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(\.\d+)?Z$/;
const QUOTE_MAX = 60;

export class NotesError extends Error {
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
export function checkAnchor(a) {
  try { parseAnchor(a); return true; } catch (_e) { return false; }
}

export function firstWords(text) {
  const words = String(text).split(/\s+/).filter((w) => w.length > 0).slice(0, 6);
  return cpCut(words.join(" "), FIRST_WORDS_MAX);
}
export async function stepTextHash(maths) {
  if (typeof maths !== "string") throw fail("bad-text", "The step's text must be a string.");
  return sha256Hex(maths);
}
export async function stepAnchor(lang, key, maths) {
  if (!isStr(lang)) throw fail("bad-anchor", "A step anchor needs a language.");
  if (!isStr(key)) throw fail("bad-anchor", "A step anchor needs a step key.");
  if (typeof maths !== "string") throw fail("bad-text", "The step's text must be a string.");
  return { lang, key, text_sha256: await sha256Hex(maths), first_words: firstWords(maths) };
}
export async function readingDigest(steps) {
  if (!Array.isArray(steps)) throw fail("bad-anchor", "A reading must be a list of steps.");
  const lines = steps.map((s) => {
    if (!isObj(s) || !isStr(s.key) || typeof s.text_sha256 !== "string" || !HEX64.test(s.text_sha256)) throw fail("bad-anchor", "Each step of a reading needs a key and a text_sha256.");
    return s.key + ":" + s.text_sha256;
  });
  return sha256Hex(lines.join("\n"));
}
export function browserStorage(win) {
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
export function placeAnchor(anchor, view) {
  /* placement only reads the anchor, so it checks the minimum it needs, not the full storage shape */
  if (!isObj(anchor) || !isStr(anchor.statement) || (anchor.step != null && !isObj(anchor.step))) throw fail("bad-anchor", "The anchor to place is not valid.");
  checkView(view);
  return placeOne(anchor, view);
}
const byTime = (a, b) => (Date.parse(a.created) - Date.parse(b.created)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
export function placeNotes(notes, view) {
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

export function createDesk(opts = {}) {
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
export { parseNote as parseNoteRecord };
