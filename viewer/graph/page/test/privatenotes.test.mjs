/* privatenotes.js: the contract of the reader's private notes, written BEFORE the module.
   Sources of the contract: Kepler's brief (Square 41554, items a-h) and Ariadne's design note v1 (sections A-E, "Reader's Desk design v1", sha256 bced5c47...);
   where they differ, Ariadne's note rules (Kepler: "a difference between hers and this list is hers to rule"). Cell names A/B/C/D/E follow her sections; P = placement (her A3-A5).
   Run: node --test viewer/graph/page/test/privatenotes.test.mjs
   Nothing here touches a real browser, a network or a clock: storage is a fake Storage, the clock and the id source are injected, every network door is trapped.
   Made-up statement ids, pins and text throughout. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  MAX_NOTE_CHARS, MAX_IMPORT_BYTES, FORMAT, FORMAT_VERSION, NOTE_PREFIX, RECENT_KEY, RECENT_MAX, NotesError,
  createDesk, placeNotes, stepTextHash, stepAnchor, firstWords, browserStorage,
} from "../privatenotes.js";

/* ---- helpers ---- */
class FakeStorage {
  constructor(seed = {}) { this.m = new Map(Object.entries(seed)); this.writes = 0; this.failWriteAfter = Infinity; this.failWith = null; this.setKeys = []; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) {
    if (this.writes >= this.failWriteAfter) throw this.failWith || quota();
    this.writes += 1; this.setKeys.push(k); this.m.set(k, String(v));
  }
  removeItem(k) { this.m.delete(k); }
  snapshot() { return JSON.stringify([...this.m.entries()]); }
}
function quota() { const e = new Error("quota"); e.name = "QuotaExceededError"; return e; }
function clock(...times) { let i = 0; return () => times[Math.min(i++, times.length - 1)]; }
function ids(...list) { let i = 0; return () => list[i++] ?? list[list.length - 1]; }
const T1 = "2026-11-29T10:00:00.000Z", T2 = "2026-11-29T11:00:00.000Z", T3 = "2026-11-29T12:00:00.000Z", T4 = "2026-11-29T13:00:00.000Z";
const ID = (n) => String(n).padStart(32, "0");           /* a made-up 128-bit id: 32 hex characters */
const H = (c) => String(c).repeat(64).slice(0, 64);       /* a made-up sha256 hex: 64 characters */
const stepOf = (key, hash, lang = "en", words = "first words of step") => ({ lang, key, text_sha256: hash, first_words: words });
const A = (statement, step = null, pin = "pin1") => ({ statement, pin, step });
const mk = (opts = {}) => {
  const storage = opts.storage || new FakeStorage();
  const desk = createDesk({ storage, now: opts.now || clock(T1, T2, T3, T4), randomId: opts.randomId || ids(ID(1), ID(2), ID(3), ID(4), ID(5), ID(6), ID(7), ID(8)) });
  return { storage, desk };
};
const NOTE = (storage, id) => JSON.parse(storage.getItem(NOTE_PREFIX + id));
function codeSync(f) { try { f(); } catch (e) { assert.ok(e instanceof NotesError, "not a NotesError: " + e); assert.equal(typeof e.message, "string"); assert.ok(e.message.length > 0); return e.code; } return "no error"; }
async function code(p) { try { await p; } catch (e) { assert.ok(e instanceof NotesError, "not a NotesError: " + e); assert.ok(e.message.length > 0); return e.code; } return "no error"; }

/* ---- the constants the page and the tests share ---- */
test("K1 the contract's named values", () => {
  assert.equal(NOTE_PREFIX, "rdesk.v1.note.");
  assert.equal(RECENT_KEY, "rdesk.v1.recent");
  assert.equal(RECENT_MAX, 20);
  assert.equal(MAX_NOTE_CHARS, 20000);
  assert.equal(MAX_IMPORT_BYTES, 5 * 1024 * 1024);
  assert.equal(FORMAT, "rdesk-export");
  assert.equal(FORMAT_VERSION, 1);
});

/* ---- A1/A2: the record ---- */
test("A1 a statement note is one record of exactly Ariadne's shape, stored whole under rdesk.v1.note.<id>", () => {
  const { storage, desk } = mk();
  const r = desk.addNote(A("st-a"), "hello");
  assert.deepEqual(Object.keys(r).sort(), ["anchor", "created", "id", "text", "updated", "v"]);
  assert.deepEqual(r, { v: 1, id: ID(1), created: T1, updated: T1, anchor: { statement: "st-a", pin: "pin1", step: null }, text: "hello" });
  assert.deepEqual(NOTE(storage, ID(1)), r);
  assert.equal(storage.length, 1);
});
test("A2 a step note carries the step anchor (lang, key, text_sha256, first_words) exactly as given", () => {
  const { desk } = mk();
  const step = stepOf("2.1", H("a"), "en", "let x be a zero");
  const r = desk.addNote(A("st-a", step), "on the step");
  assert.deepEqual(r.anchor.step, { lang: "en", key: "2.1", text_sha256: H("a"), first_words: "let x be a zero" });
  assert.deepEqual(Object.keys(r.anchor.step).sort(), ["first_words", "key", "lang", "text_sha256"]);
});
test("A3 a bad anchor is refused as bad-anchor and nothing is written", () => {
  const { storage, desk } = mk();
  const bad = [
    null, undefined, {}, A("", null), A(5, null), { statement: "s", step: null }, A("s", null, ""), A("s", null, 7),
    A("s", {}), A("s", "2.1"), A("s", stepOf("", H("a"))), A("s", stepOf("1", "abc")), A("s", stepOf("1", H("A").toUpperCase())), A("s", stepOf("1", H("a") + "0")),
    A("s", stepOf("1", H("a"), "")), A("s", stepOf("1", H("a"), "en", "x".repeat(41))), A("s", stepOf("1", H("a"), "en", 5)), A("s", { lang: "en", key: "1", text_sha256: H("a") }),
    A("s", { ...stepOf("1", H("a")), extra: 1 }), { ...A("s"), extra: 1 },
  ];
  for (const a of bad) assert.equal(codeSync(() => desk.addNote(a, "t")), "bad-anchor", JSON.stringify(a));
  assert.equal(storage.length, 0);
});
test("A4 the id is 32 hex characters from the injected source, tried again if it is already taken; the default source gives distinct ones", () => {
  const { desk } = mk({ randomId: ids(ID(1), ID(1), ID(2)) });
  desk.addNote(A("s"), "one"); desk.addNote(A("s"), "two");
  assert.deepEqual(desk.listNotes().notes.map((n) => n.id), [ID(1), ID(2)]);
  const real = createDesk({ storage: new FakeStorage() });
  const a = real.addNote(A("s"), "x"), b = real.addNote(A("s"), "y");
  assert.match(a.id, /^[0-9a-f]{32}$/); assert.notEqual(a.id, b.id);
  assert.match(a.created, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/);
});
test("A5 a randomId that returns something that is not 32 lowercase hex is refused, never stored", () => {
  for (const badId of ["", "xyz", "A".repeat(32), "0".repeat(31), undefined, 5]) {
    const { storage, desk } = mk({ randomId: () => badId });
    assert.equal(codeSync(() => desk.addNote(A("s"), "t")), "bad-id");
    assert.equal(storage.length, 0);
  }
});

/* ---- (b) save, read, list, delete; first-written time kept (the same record, edited) ---- */
test("A6 updateNote replaces the text, keeps the first-written time and the anchor; updated moves", () => {
  const { desk } = mk();
  const a = desk.addNote(A("st", stepOf("1", H("a"))), "first");
  const b = desk.updateNote(a.id, "second");
  assert.deepEqual([b.text, b.created, b.updated, b.id], ["second", T1, T2, a.id]);
  assert.deepEqual(b.anchor, a.anchor);
  assert.deepEqual(desk.getNote(a.id), b);
  assert.equal(desk.listNotes().notes.length, 1);
});
test("A7 updateNote on an id that is not there is no-such-note", () => {
  const { desk } = mk();
  assert.equal(codeSync(() => desk.updateNote(ID(9), "t")), "no-such-note");
  assert.equal(codeSync(() => desk.updateNote("zz", "t")), "no-such-note");
});
test("A8 getNote of a missing id is null; deleteNote says whether there was one; the others stay", () => {
  const { desk } = mk();
  const a = desk.addNote(A("s"), "x"), b = desk.addNote(A("s"), "y");
  assert.equal(desk.getNote(ID(9)), null);
  assert.equal(desk.deleteNote(a.id), true);
  assert.equal(desk.deleteNote(a.id), false);
  assert.equal(desk.getNote(a.id), null);
  assert.equal(desk.getNote(b.id).text, "y");
});
test("A9 several notes may be on one slot (D3): a second addNote with the same anchor is a second note, never a replace", () => {
  const { desk } = mk();
  desk.addNote(A("s", stepOf("1", H("a"))), "one"); desk.addNote(A("s", stepOf("1", H("a"))), "two");
  assert.deepEqual(desk.listNotes().notes.map((n) => n.text), ["one", "two"]);
});
test("A10 listNotes is {notes, unreadable}: notes oldest first (created, then id), whatever the save order", () => {
  const { desk } = mk({ now: clock(T3, T1, T2, T1) });
  desk.addNote(A("s"), "c"); desk.addNote(A("s"), "a"); desk.addNote(A("s"), "b"); desk.addNote(A("s"), "a2");
  assert.deepEqual(desk.listNotes().notes.map((n) => n.text), ["a", "a2", "b", "c"]);
  assert.equal(desk.listNotes().unreadable, 0);
});
test("A11 notes survive a new desk on the same storage; what read and list return is a copy", () => {
  const storage = new FakeStorage();
  const a = createDesk({ storage, now: clock(T1), randomId: ids(ID(1)) }).addNote(A("s"), "kept");
  const d2 = createDesk({ storage });
  const r = d2.getNote(a.id); r.text = "changed"; r.anchor.statement = "changed";
  d2.listNotes().notes[0].text = "changed";
  assert.deepEqual(d2.getNote(a.id), a);
});
test("A12 (A6 of the design) a record that fails the shape is not listed, not deleted, and counted; foreign keys are never touched", () => {
  const ok = { v: 1, id: ID(1), created: T1, updated: T1, anchor: { statement: "s", pin: "p", step: null }, text: "fine" };
  const rec = (o) => JSON.stringify({ ...ok, ...o });
  const raw = {
    [NOTE_PREFIX + ID(1)]: rec({}),
    [NOTE_PREFIX + ID(2)]: rec({ id: ID(2), v: 2 }), [NOTE_PREFIX + ID(3)]: rec({ id: ID(3), text: 5 }), [NOTE_PREFIX + ID(4)]: "{not json",
    [NOTE_PREFIX + ID(5)]: rec({ id: ID(5), anchor: { statement: "s" } }), [NOTE_PREFIX + ID(6)]: rec({ id: ID(7) }) /* id differs from its key */,
    [NOTE_PREFIX + ID(8)]: rec({ id: ID(8), created: "yesterday" }), [NOTE_PREFIX + "short"]: rec({ id: "short" }), [NOTE_PREFIX + ID(9)]: "null",
    other: "x", "rdesk.v1.recent": "[]", "lean-store": "1", ["rdesk.v2.note." + ID(1)]: "future",
  };
  const storage = new FakeStorage(raw);
  const before = storage.snapshot();
  const { desk } = mk({ storage });
  const l = desk.listNotes();
  assert.deepEqual(l.notes.map((n) => n.id), [ID(1)]);
  assert.equal(l.unreadable, 8);
  assert.equal(desk.getNote(ID(2)), null);
  assert.equal(storage.snapshot(), before, "listing and reading change nothing");
});

/* ---- (d) exactly as typed, never interpreted ---- */
const TRICKY = [
  `<script>alert("x")</script> & <b>bold</b> 'single' "double" &amp; &lt;`,
  "line one\nline two\r\nline three\n\n\ttabbed   spaces   ",
  "  leading and trailing  ",
  "emoji 😀 and astral 𝔸 and combining é (e + U+0301) and CJK 中文 and RTL עברית",
  "back\\slash and ${template} and `ticks` and {{braces}} and %s %d and $x^2$",
  "</textarea></div><img src=x onerror=alert(1)>",
  "a\u0000b\u2028c\u2029d\ufeffe",
];
test("C1 the text comes back exactly as saved, character for character, through add, update, get, list", () => {
  const { desk } = mk({ randomId: ids(...TRICKY.map((_, i) => ID(i + 1))) });
  TRICKY.forEach((t) => desk.addNote(A("s"), "seed"));
  TRICKY.forEach((t, i) => desk.updateNote(ID(i + 1), t));
  TRICKY.forEach((t, i) => { assert.equal(desk.getNote(ID(i + 1)).text, t); assert.equal(desk.listNotes().notes[i].text, t); });
  const fresh = mk({ randomId: ids(...TRICKY.map((_, i) => ID(i + 1))) });
  TRICKY.forEach((t) => assert.equal(fresh.desk.addNote(A("s"), t).text, t));
});
test("C2 the tricky strings survive export then import into empty storage, byte for byte", async () => {
  const a = mk({ randomId: ids(...TRICKY.map((_, i) => ID(i + 1))) });
  TRICKY.forEach((t) => a.desk.addNote(A("s"), t));
  const b = mk();
  await b.desk.importFile(a.desk.exportAll().file, { confirm: () => true });
  TRICKY.forEach((t, i) => assert.equal(b.desk.getNote(ID(i + 1)).text, t));
});

/* ---- (e) the size limit: refused with a message, never cut ---- */
test("B3a a note of exactly 20,000 characters is kept whole; one more is refused as too-long, naming the limit; nothing is written or cut", () => {
  const { storage, desk } = mk();
  const ok = "x".repeat(MAX_NOTE_CHARS);
  assert.equal(desk.addNote(A("s"), ok).text.length, MAX_NOTE_CHARS);
  const n = storage.length;
  let err; try { desk.addNote(A("s"), ok + "y"); } catch (e) { err = e; }
  assert.ok(err instanceof NotesError); assert.equal(err.code, "too-long");
  assert.ok(err.message.includes("20000") || err.message.includes("20,000"), err.message);
  assert.equal(storage.length, n);
});
test("B3b the limit counts code points: 20,000 astral characters fit, 20,001 do not; a refused update leaves the old note exactly as it was", () => {
  const { desk } = mk();
  const r = desk.addNote(A("s"), "😀".repeat(20000));
  assert.equal(Array.from(r.text).length, 20000);
  const small = desk.addNote(A("s"), "old"); const before = desk.getNote(small.id);
  assert.equal(codeSync(() => desk.updateNote(small.id, "😀".repeat(20001))), "too-long");
  assert.deepEqual(desk.getNote(small.id), before);
});
test("B3c an empty note (or only spaces and line breaks) is refused as empty, a non-string as bad-text; the way to remove a note is deleteNote", () => {
  const { storage, desk } = mk();
  for (const t of ["", " ", "\n\n", " \t\r\n "]) assert.equal(codeSync(() => desk.addNote(A("s"), t)), "empty");
  for (const t of [undefined, null, 5, {}, []]) assert.equal(codeSync(() => desk.addNote(A("s"), t)), "bad-text");
  const r = desk.addNote(A("s"), "x");
  assert.equal(codeSync(() => desk.updateNote(r.id, "  ")), "empty");
  assert.equal(codeSync(() => desk.updateNote(r.id, 5)), "bad-text");
  assert.equal(storage.length, 1);
});

/* ---- B: storage ---- */
test("B1 two desks on one storage (two tabs) never clobber each other: each keeps its own notes, an update writes only its own key", () => {
  const storage = new FakeStorage();
  const d1 = createDesk({ storage, now: clock(T1), randomId: ids(ID(1)) }), d2 = createDesk({ storage, now: clock(T2), randomId: ids(ID(2)) });
  const a = d1.addNote(A("s"), "tab one"), b = d2.addNote(A("s"), "tab two");
  assert.deepEqual(d1.listNotes().notes.map((n) => n.text), ["tab one", "tab two"]);
  assert.deepEqual(d2.listNotes().notes.map((n) => n.text), ["tab one", "tab two"]);
  storage.setKeys.length = 0;
  d1.updateNote(a.id, "tab one, edited");
  assert.deepEqual(storage.setKeys, [NOTE_PREFIX + a.id]);
  assert.equal(d2.getNote(b.id).text, "tab two");
});
test("B2 no storage at all (null, a private window) is storage-unavailable on EVERY operation, reads and lists included", async () => {
  const d = createDesk({ storage: null });
  const ops = [() => d.addNote(A("s"), "t"), () => d.updateNote(ID(1), "t"), () => d.getNote(ID(1)), () => d.deleteNote(ID(1)), () => d.listNotes(),
    () => d.markOpened({ statement: "s", step: null }), () => d.recent(), () => d.exportAll(), () => d.previewImport("{}")];
  for (const op of ops) assert.equal(codeSync(op), "storage-unavailable");
  assert.equal(await code(d.importFile("{}", { confirm: () => true })), "storage-unavailable");
});
test("B4 a storage whose calls throw (SecurityError) is storage-unavailable, not an empty list", () => {
  const boom = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("denied"); }, removeItem() { throw new Error("denied"); }, key() { throw new Error("denied"); }, get length() { throw new Error("denied"); } };
  const d = createDesk({ storage: boom });
  assert.equal(codeSync(() => d.addNote(A("s"), "t")), "storage-unavailable");
  assert.equal(codeSync(() => d.getNote(ID(1))), "storage-unavailable");
  assert.equal(codeSync(() => d.listNotes()), "storage-unavailable");
});
test("B5 browserStorage(win): the window's localStorage, or null when asking for it throws or it is missing; never throws itself", () => {
  const s = new FakeStorage();
  assert.equal(browserStorage({ localStorage: s }), s);
  assert.equal(browserStorage({ get localStorage() { throw new Error("SecurityError"); } }), null);
  for (const w of [{}, null, undefined]) assert.equal(browserStorage(w), null);
});
test("B6 storage full on add or update is storage-full; storage is exactly as it was (the old note kept, no half-written key)", () => {
  const storage = new FakeStorage();
  const { desk } = mk({ storage });
  const a = desk.addNote(A("s"), "old");
  const before = storage.snapshot();
  storage.failWriteAfter = storage.writes;
  assert.equal(codeSync(() => desk.updateNote(a.id, "new")), "storage-full");
  assert.equal(codeSync(() => desk.addNote(A("s"), "another")), "storage-full");
  assert.equal(storage.snapshot(), before);
});
test("B7 any other refusal to write is storage-unavailable, with nothing left; the quota error is recognised by name or by legacy code 22 / 1014", () => {
  const s1 = new FakeStorage(); s1.failWriteAfter = 0; s1.failWith = new Error("weird");
  assert.equal(codeSync(() => mk({ storage: s1 }).desk.addNote(A("s"), "t")), "storage-unavailable"); assert.equal(s1.length, 0);
  for (const e of [Object.assign(new Error("q"), { name: "QuotaExceededError" }), Object.assign(new Error("q"), { code: 22 }), Object.assign(new Error("q"), { name: "NS_ERROR_DOM_QUOTA_REACHED", code: 1014 })]) {
    const s = new FakeStorage(); s.failWriteAfter = 0; s.failWith = e;
    assert.equal(codeSync(() => mk({ storage: s }).desk.addNote(A("s"), "t")), "storage-full");
  }
});

/* ---- (c) no network ---- */
test("N1 no network door is opened by any operation (fetch, XMLHttpRequest, sendBeacon, WebSocket, EventSource, Image, Worker, Request are trapped)", async () => {
  const hit = [];
  const names = ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "Image", "Worker", "SharedWorker", "Request"];
  const saved = new Map(names.map((n) => [n, Object.getOwnPropertyDescriptor(globalThis, n)]));
  const nav = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  try {
    for (const n of names) Object.defineProperty(globalThis, n, { configurable: true, writable: true, value: function () { hit.push(n); throw new Error("network: " + n); } });
    Object.defineProperty(globalThis, "navigator", { configurable: true, value: { sendBeacon() { hit.push("sendBeacon"); return false; } } });
    const { desk } = mk();
    const step = await stepAnchor("en", "1", "maths text");
    const r = desk.addNote(A("s", step), "t"); desk.updateNote(r.id, "t2"); desk.getNote(r.id); desk.listNotes();
    desk.markOpened({ statement: "s", step: null }); desk.recent();
    placeNotes(desk.listNotes().notes, { statements: ["s"], steps: () => [] });
    const file = desk.exportAll().file;
    desk.previewImport(file);
    await desk.importFile(file, { confirm: () => true });
    desk.deleteNote(r.id);
    browserStorage({ localStorage: new FakeStorage() });
  } finally {
    for (const [n, d] of saved) { if (d) Object.defineProperty(globalThis, n, d); else delete globalThis[n]; }
    if (nav) Object.defineProperty(globalThis, "navigator", nav);
  }
  assert.deepEqual(hit, []);
});
test("N2 the source names no network door and no page access, and reads no global storage except in browserStorage(win)", () => {
  const src = readFileSync(fileURLToPath(new URL("../privatenotes.js", import.meta.url)), "utf8");
  const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const word of ["fetch", "XMLHttpRequest", "sendBeacon", "WebSocket", "EventSource", "importScripts", "import(", "document.", "indexedDB", "cookie", "postMessage", "BroadcastChannel", "Worker", "innerHTML", "outerHTML", "insertAdjacentHTML", "eval(", "Function("]) {
    assert.ok(!code.includes(word), "the module must not mention " + word);
  }
  assert.ok(!/\b(localStorage|sessionStorage)\b/.test(code.replace(/\bwin(dow)?\.localStorage\b/g, "")), "only browserStorage(win) may read win.localStorage");
});

/* ---- A3: the anchor's text hash and first words (the page computes them with these) ---- */
test("H1 stepTextHash is sha256 of the UTF-8 bytes, lowercase hex, with no normalisation", async () => {
  assert.equal(await stepTextHash("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.equal(await stepTextHash(""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  for (const s of ["é", "e\u0301", "𝔸 中文 <b>&", "line\r\nbreak ", " lead", "a\u0000b"]) assert.equal(await stepTextHash(s), createHash("sha256").update(s, "utf8").digest("hex"), JSON.stringify(s));
  assert.notEqual(await stepTextHash("é"), await stepTextHash("e\u0301"), "composed and decomposed are different text: no normalisation");
  assert.notEqual(await stepTextHash("a b"), await stepTextHash("a  b"));
});
test("H2 stepAnchor(lang, key, maths) is the step object a note stores: lang, key, the hash of the maths, its first six words", async () => {
  const s = await stepAnchor("en", "2.1", "Let  x be\na nontrivial zero of the function");
  assert.deepEqual(s, { lang: "en", key: "2.1", text_sha256: await stepTextHash("Let  x be\na nontrivial zero of the function"), first_words: "Let x be a nontrivial zero" });
  assert.equal(await code(stepAnchor("", "1", "m")), "bad-anchor");
  assert.equal(await code(stepAnchor("en", "", "m")), "bad-anchor");
  assert.equal(await code(stepAnchor("en", "1", 5)), "bad-text");
});
test("H3 firstWords: the first six words, single-spaced, cut at 40 characters (code points); fewer words are all kept", () => {
  assert.equal(firstWords("one two three four five six seven"), "one two three four five six");
  assert.equal(firstWords("  one\ttwo\nthree  "), "one two three");
  assert.equal(firstWords(""), "");
  assert.equal(firstWords("x".repeat(100)), "x".repeat(40));
  assert.equal(Array.from(firstWords("😀".repeat(60))).length, 40);
  assert.ok(Array.from(firstWords("alpha beta gamma delta epsilon zeta")).length <= 40);
});

/* ---- P: placement (design A3-A5) ---- */
const view = (statements, readings) => ({ statements, steps: (st, lang) => readings[st + "|" + lang] ?? null });
const R = (...pairs) => pairs.map(([key, hash]) => ({ key, text_sha256: H(hash) }));
const placed = (storageNotes, v) => placeNotes(storageNotes, v);
const noteWith = (desk, statement, step, text = "n", pin = "pin1") => desk.addNote(A(statement, step, pin), text);
test("P1 a statement note sits on its statement card, no mark", () => {
  const { desk } = mk(); noteWith(desk, "s1", null);
  const out = placed(desk.listNotes().notes, view(["s1"], {}));
  assert.equal(out.placed.length, 1); assert.deepEqual(out.gone, []);
  assert.deepEqual([out.placed[0].statement, out.placed[0].slot, out.placed[0].mark], ["s1", { kind: "statement" }, null]);
});
test("P2 (A3.1) same text, new key (the reading was renumbered): the note sits at the new key, no mark", () => {
  const { desk } = mk(); noteWith(desk, "s1", stepOf("2", H("a")));
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["1", "z"], ["3", "a"]) }));
  assert.deepEqual([out.placed[0].slot, out.placed[0].mark], [{ kind: "step", lang: "en", key: "3" }, null]);
});
test("P3 (A3.2) same key, text changed: it sits at that key, marked 'changed', carrying its first words", () => {
  const { desk } = mk(); noteWith(desk, "s1", stepOf("2", H("a"), "en", "the words I wrote against"));
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["1", "z"], ["2", "b"]) }));
  assert.deepEqual([out.placed[0].slot, out.placed[0].mark, out.placed[0].firstWords], [{ kind: "step", lang: "en", key: "2" }, "changed", "the words I wrote against"]);
});
test("P4 (A3.3) neither text nor key: the note goes to its statement card, marked 'step-gone', with its first words", () => {
  const { desk } = mk(); noteWith(desk, "s1", stepOf("9", H("a"), "en", "gone words"));
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["1", "z"], ["2", "b"]) }));
  assert.deepEqual([out.placed[0].slot, out.placed[0].mark, out.placed[0].firstWords], [{ kind: "statement" }, "step-gone", "gone words"]);
});
test("P5 the text wins over the key: the hash matches step 3 while step 2 has the note's key but other text -> step 3, no mark", () => {
  const { desk } = mk(); noteWith(desk, "s1", stepOf("2", H("a")));
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["2", "b"], ["3", "a"]) }));
  assert.deepEqual([out.placed[0].slot.key, out.placed[0].mark], ["3", null]);
});
test("P6 (A3.4) two steps with identical text: the one with the note's key if it is among them, else the first in reading order", () => {
  const { desk } = mk(); noteWith(desk, "s1", stepOf("5", H("a"))); noteWith(desk, "s1", stepOf("7", H("a")));
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["4", "a"], ["5", "a"], ["6", "q"]) }));
  assert.deepEqual(out.placed.map((p) => p.slot.key).sort(), ["4", "5"], "key 5 is among them -> 5; key 7 is not -> first in reading order, 4");
  assert.equal(out.placed.find((p) => p.note.anchor.step.key === "5").slot.key, "5");
  assert.equal(out.placed.find((p) => p.note.anchor.step.key === "7").slot.key, "4");
});
test("P7 (A4) a statement that is not in the map is listed under gone with its record unchanged, never in placed", () => {
  const { storage, desk } = mk(); const r = noteWith(desk, "s-old", stepOf("1", H("a")), "orphan", "pin-old");
  const before = storage.snapshot();
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["1", "a"]) }));
  assert.deepEqual(out.placed, []); assert.deepEqual(out.gone.map((g) => g.note), [r]);
  assert.equal(out.gone[0].note.anchor.pin, "pin-old");
  assert.equal(storage.snapshot(), before);
});
test("P8 (A5) the pin is recorded, never matched: a different pin with the same text shows no mark; a different pin with changed text is 'changed' as for any pin", () => {
  const { desk } = mk(); noteWith(desk, "s1", stepOf("2", H("a")), "n", "old-pin"); noteWith(desk, "s1", stepOf("2", H("b")), "m", "old-pin");
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["2", "a"]) }));
  assert.deepEqual(out.placed.map((p) => p.mark), [null, "changed"]);
});
test("P9 a reading that is missing (null, empty, or another language) sends a step note to its card as 'step-gone'", () => {
  const { desk } = mk(); noteWith(desk, "s1", stepOf("1", H("a"), "zh"));
  for (const v of [view(["s1"], {}), view(["s1"], { "s1|zh": [] }), view(["s1"], { "s1|en": R(["1", "a"]) })]) {
    const out = placed(desk.listNotes().notes, v);
    assert.deepEqual([out.placed[0].slot, out.placed[0].mark], [{ kind: "statement" }, "step-gone"]);
  }
});
test("P10 order: statements in map order; on a statement, its card before its steps in reading order; notes on one slot oldest first and together", () => {
  const { desk } = mk({ now: clock(T1, T2, T3, T4, T4, T4, T4, T4) });
  noteWith(desk, "s2", null, "s2 card"); noteWith(desk, "s1", stepOf("2", H("b")), "s1 step2 first"); noteWith(desk, "s1", null, "s1 card"); noteWith(desk, "s1", stepOf("2", H("b")), "s1 step2 second");
  const out = placed(desk.listNotes().notes, view(["s1", "s2"], { "s1|en": R(["1", "a"], ["2", "b"]) }));
  assert.deepEqual(out.placed.map((p) => p.note.text), ["s1 card", "s1 step2 first", "s1 step2 second", "s2 card"]);
});
test("P11 placement changes nothing: not the notes it is given, not the storage", () => {
  const { storage, desk } = mk(); noteWith(desk, "s1", stepOf("2", H("a")));
  const notes = desk.listNotes().notes; const copy = JSON.stringify(notes); const before = storage.snapshot();
  placed(notes, view(["s1"], { "s1|en": R(["3", "a"]) }));
  assert.equal(JSON.stringify(notes), copy); assert.equal(storage.snapshot(), before);
});

/* ---- D4: where I stopped, recently opened ---- */
test("D1 markOpened keeps the last 20 statements, newest first; opening one again moves it to the top; only ids, steps and times are stored", () => {
  const { storage, desk } = mk({ now: clock(...Array.from({ length: 30 }, (_, i) => `2026-11-29T10:${String(i).padStart(2, "0")}:00.000Z`)) });
  for (let i = 0; i < 22; i++) desk.markOpened({ statement: "st" + i, step: null });
  const r = desk.recent();
  assert.equal(r.length, RECENT_MAX);
  assert.equal(r[0].statement, "st21"); assert.equal(r[19].statement, "st2");
  desk.markOpened({ statement: "st5", step: { lang: "en", key: "2.1" } });
  assert.deepEqual(desk.recent().map((x) => x.statement).slice(0, 2), ["st5", "st21"]);
  assert.deepEqual(desk.recent()[0].step, { lang: "en", key: "2.1" });
  assert.equal(desk.recent().filter((x) => x.statement === "st5").length, 1);
  assert.deepEqual(Object.keys(desk.recent()[0]).sort(), ["at", "statement", "step"]);
  assert.deepEqual(JSON.parse(storage.getItem(RECENT_KEY)), desk.recent());
});
test("D2 recent is [] when nothing is stored or the stored value cannot be read (no throw, the notes are not touched)", () => {
  const { storage, desk } = mk(); desk.addNote(A("s"), "n");
  assert.deepEqual(desk.recent(), []);
  storage.m.set(RECENT_KEY, "{not json"); assert.deepEqual(desk.recent(), []);
  storage.m.set(RECENT_KEY, '[{"statement":5}]'); assert.deepEqual(desk.recent(), []);
  assert.equal(desk.listNotes().notes.length, 1);
});
test("D3 a bad markOpened argument is bad-anchor and writes nothing", () => {
  const { storage, desk } = mk();
  for (const a of [null, {}, { statement: "" }, { statement: 5 }, { statement: "s", step: { lang: "en" } }, { statement: "s", step: "2" }]) assert.equal(codeSync(() => desk.markOpened(a)), "bad-anchor");
  assert.equal(storage.length, 0);
});

/* ---- E: export and import ---- */
const seeded = () => {
  const a = mk({ now: clock(T1, T2, T3, T4, T4, T4) });
  a.desk.addNote(A("st-a"), "statement note"); a.desk.addNote(A("st-a", stepOf("2", H("a"))), "step note"); a.desk.addNote(A("st-b", null, "pin2"), "other statement");
  a.desk.markOpened({ statement: "st-a", step: null });
  return a;
};
test("E1 export is ONE JSON text: format, v, exported, the notes (list order, whole records), the recent list; count and unreadable are stated; storage is not changed", () => {
  const a = seeded(); const before = a.storage.snapshot();
  const out = a.desk.exportAll();
  assert.equal(out.count, 3); assert.equal(out.unreadable, 0);
  const f = JSON.parse(out.file);
  assert.deepEqual(Object.keys(f).sort(), ["exported", "format", "notes", "recent", "v"]);
  assert.equal(f.format, FORMAT); assert.equal(f.v, 1); assert.match(f.exported, /^\d{4}-\d\d-\d\dT/);
  assert.deepEqual(f.notes, a.desk.listNotes().notes); assert.deepEqual(f.recent, a.desk.recent());
  assert.equal(a.storage.snapshot(), before);
});
test("E2 an unreadable stored record is not in the file, and the export says how many (never silently left out)", () => {
  const a = seeded(); a.storage.m.set(NOTE_PREFIX + ID(99), "{not json");
  const out = a.desk.exportAll();
  assert.equal(out.count, 3); assert.equal(out.unreadable, 1);
});
test("E3 round trip: export, clear, import into empty storage gives back every note (with its times and anchors) and the recent list", async () => {
  const a = seeded(); const file = a.desk.exportAll().file;
  const b = mk();
  const r = await b.desk.importFile(file, { confirm: () => true });
  assert.deepEqual([r.written, r.added, r.newer, r.unchanged], [true, 3, 0, 0]);
  assert.deepEqual(b.desk.listNotes().notes, a.desk.listNotes().notes);
  assert.deepEqual(b.desk.recent(), a.desk.recent());
});
test("E4 previewImport gives the counts the confirm will see and writes nothing: N new, M newer, K unchanged", () => {
  const a = seeded(); const file = JSON.parse(a.desk.exportAll().file);
  const b = mk({ now: clock(T1) });
  b.desk.addNote(A("st-a"), "will be older"); /* id ID(1): same id as a's first note */
  const f = JSON.parse(JSON.stringify(file)); f.notes[0].updated = T4; f.notes[0].text = "newer text";
  const before = b.storage.snapshot();
  assert.deepEqual(b.desk.previewImport(JSON.stringify(f)), { added: 2, newer: 1, unchanged: 0 });
  assert.equal(b.storage.snapshot(), before);
});
test("E5 merge rules: a new id is added; a known id is replaced only if the incoming updated is LATER; an older or equal one is unchanged; nothing is deleted", async () => {
  const a = seeded(); const file = JSON.parse(a.desk.exportAll().file);
  const b = mk({ now: clock(T1), randomId: ids(ID(1), ID(2), ID(50)) });
  b.desk.addNote(A("st-a"), "mine one"); b.desk.addNote(A("st-a"), "mine two"); b.desk.addNote(A("st-z"), "only here");
  const mine = b.desk.listNotes().notes.map((n) => ({ ...n }));
  const f = JSON.parse(JSON.stringify(file));
  f.notes[0].updated = T4; f.notes[0].text = "from file, later";   /* ID(1): later -> replaces */
  f.notes[1].updated = T1; f.notes[1].text = "from file, equal time"; /* ID(2): equal -> unchanged */
  const asked = [];
  const r = await b.desk.importFile(JSON.stringify(f), { confirm: (counts) => { asked.push(counts); return true; } });
  assert.deepEqual(asked, [{ added: 1, newer: 1, unchanged: 1 }]);
  assert.deepEqual([r.written, r.added, r.newer, r.unchanged], [true, 1, 1, 1]);
  assert.equal(b.desk.getNote(ID(1)).text, "from file, later");
  assert.equal(b.desk.getNote(ID(2)).text, mine[1].text);
  assert.equal(b.desk.getNote(ID(50)).text, "only here", "nothing is deleted");
  assert.equal(b.desk.listNotes().notes.length, 4);
  const older = JSON.parse(JSON.stringify(file)); older.notes[0].updated = "2020-01-01T00:00:00.000Z"; older.notes[0].text = "ancient";
  await b.desk.importFile(JSON.stringify(older), { confirm: () => true });
  assert.equal(b.desk.getNote(ID(1)).text, "from file, later", "an older copy never overwrites");
});
test("E6 importing the same file again changes nothing", async () => {
  const a = seeded(); const file = a.desk.exportAll().file; const before = a.storage.snapshot();
  const r = await a.desk.importFile(file, { confirm: () => true });
  assert.deepEqual([r.added, r.newer, r.unchanged], [0, 0, 3]);
  assert.equal(a.storage.snapshot(), before);
});
test("E7 it writes only on confirm: no confirm function, or an answer of false, writes nothing and says written:false; the confirm may be async and is asked once", async () => {
  const file = seeded().desk.exportAll().file;
  const b = mk(); const before = b.storage.snapshot();
  assert.equal((await b.desk.importFile(file)).written, false);
  assert.equal((await b.desk.importFile(file, { confirm: () => false })).written, false);
  assert.equal((await b.desk.importFile(file, { confirm: () => undefined })).written, false);
  assert.equal(b.storage.snapshot(), before);
  let asked = 0;
  const r = await b.desk.importFile(file, { confirm: () => { asked += 1; return new Promise((res) => setTimeout(() => res(true), 5)); } });
  assert.equal(asked, 1); assert.equal(r.written, true); assert.equal(b.desk.listNotes().notes.length, 3);
});
test("E8 the recent lists merge: a statement keeps its later time, newest first, at most 20", async () => {
  const a = mk({ now: clock(T1, T3) }); a.desk.markOpened({ statement: "x", step: null }); a.desk.markOpened({ statement: "y", step: null });
  const b = mk({ now: clock(T2) }); b.desk.markOpened({ statement: "x", step: null });
  await b.desk.importFile(a.desk.exportAll().file, { confirm: () => true });
  assert.deepEqual(b.desk.recent().map((r) => [r.statement, r.at]), [["y", T3], ["x", T2]]);
});

const goodFile = () => JSON.parse(seeded().desk.exportAll().file);
const refuse = async (mutate, expectCode, mustName) => {
  const f = goodFile(); const text = mutate(f);
  const storage = new FakeStorage({ keep: "me" });
  const { desk } = mk({ storage, now: clock(T3) });
  desk.addNote(A("zz"), "pre-existing");
  const before = storage.snapshot();
  let err;
  try { await desk.importFile(typeof text === "string" ? text : JSON.stringify(f), { confirm: () => true }); } catch (e) { err = e; }
  assert.ok(err instanceof NotesError, "no NotesError for " + expectCode + ": " + err);
  assert.equal(err.code, expectCode);
  if (mustName) for (const part of [].concat(mustName)) assert.ok(err.message.includes(part), `"${part}" not in: ${err.message}`);
  assert.equal(storage.snapshot(), before, "a refused file writes nothing");
  assert.equal(codeSync(() => desk.previewImport(typeof text === "string" ? text : JSON.stringify(f))), expectCode, "preview refuses the same way");
};
test("E9 a file over 5 MB is refused as too-big, before it is parsed", async () => {
  await refuse(() => " ".repeat(MAX_IMPORT_BYTES + 1), "too-big");
  await refuse(() => "é".repeat(Math.ceil(MAX_IMPORT_BYTES / 2) + 1), "too-big"); /* bytes, not characters */
});
test("E10 not JSON, not an object, or another format is refused as bad-file", async () => {
  await refuse(() => "{not json", "bad-file"); await refuse(() => "", "bad-file"); await refuse(() => "[1,2]", "bad-file"); await refuse(() => "null", "bad-file");
  await refuse((f) => { f.format = "something-else"; }, "bad-file", "something-else"); await refuse((f) => { delete f.format; }, "bad-file");
});
test("E11 a version it does not know is refused as wrong-version, naming the version it found", async () => {
  await refuse((f) => { f.v = 2; }, "wrong-version", "2"); await refuse((f) => { f.v = "1"; }, "wrong-version"); await refuse((f) => { delete f.v; }, "wrong-version");
});
test("E12 any record failing the note shape refuses the whole file as bad-shape, naming the first fault (note number and field); nothing is imported", async () => {
  await refuse((f) => { f.notes = {}; }, "bad-shape", "notes"); await refuse((f) => { delete f.notes; }, "bad-shape", "notes");
  await refuse((f) => { delete f.notes[1].text; }, "bad-shape", ["2", "text"]);
  await refuse((f) => { f.notes[2].text = 5; }, "bad-shape", ["3", "text"]);
  await refuse((f) => { f.notes[0].v = 2; }, "bad-shape", ["1", "v"]);
  await refuse((f) => { f.notes[1].id = "short"; }, "bad-shape", ["2", "id"]);
  await refuse((f) => { f.notes[1].created = "yesterday"; }, "bad-shape", ["2", "created"]);
  await refuse((f) => { f.notes[1].anchor.step.text_sha256 = "abc"; }, "bad-shape", ["2"]);
  await refuse((f) => { delete f.notes[0].anchor; }, "bad-shape", ["1", "anchor"]);
  await refuse((f) => { f.notes[2] = null; }, "bad-shape", ["3"]);
  await refuse((f) => { f.notes.push({ ...f.notes[0] }); }, "bad-shape", ["4", "id"]); /* a duplicate id inside the file */
  await refuse((f) => { f.recent = "x"; }, "bad-shape", "recent"); await refuse((f) => { f.recent = [{ statement: 5 }]; }, "bad-shape", "recent");
});
test("E13 a note in the file that is empty or over 20,000 characters is refused by name (empty / too-long); nothing is imported", async () => {
  await refuse((f) => { f.notes[1].text = ""; }, "empty", "2");
  await refuse((f) => { f.notes[2].text = "q".repeat(MAX_NOTE_CHARS + 1); }, "too-long", "3");
});
test("E14 unknown extra fields at the top of the file or in a note are ignored: not stored, not an error", async () => {
  const f = goodFile(); f.generator = "someone"; f.notes[0].extra = "x";
  const b = mk();
  await b.desk.importFile(JSON.stringify(f), { confirm: () => true });
  assert.ok(!("extra" in b.desk.listNotes().notes[0])); assert.ok(!("extra" in NOTE(b.storage, ID(1))));
});
test("E15 storage full in the middle of an import: storage-full, and storage is exactly as it was before the import began", async () => {
  const file = seeded().desk.exportAll().file;
  const storage = new FakeStorage(); const { desk } = mk({ storage, now: clock(T3) });
  desk.addNote(A("mine"), "mine"); const before = storage.snapshot();
  storage.failWriteAfter = storage.writes + 2;
  assert.equal(await code(desk.importFile(file, { confirm: () => true })), "storage-full");
  assert.equal(storage.snapshot(), before);
});
test("E16 an import that is refused leaves the export unchanged, and the import never invents a note that is not in the file", async () => {
  const a = seeded(); const before = a.desk.exportAll().file;
  try { await a.desk.importFile("{not json", { confirm: () => true }); } catch (e) { /* named in E10 */ }
  assert.equal(JSON.parse(a.desk.exportAll().file).notes.length, JSON.parse(before).notes.length);
});
