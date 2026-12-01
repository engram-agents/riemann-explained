/* privatenotes.js: the contract of the reader's private notes, written BEFORE the module.
   Sources of the contract: Kepler's brief (Square 41554, items a-h) and Ariadne's design note v1.4 (sections A-E, "Reader's Desk design v1.4", sha256 0bba63ff...; v1.5 adds the three additions built here); Mira's reads and Zephyr's security read folded;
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
  MAX_NOTE_CHARS, MAX_IMPORT_BYTES, FORMAT, FORMAT_VERSION, UNREADABLE_FORMAT, NOTE_PREFIX, RECENT_KEY, STOPPED_KEY, RECENT_MAX, NotesError,
  createDesk, placeNotes, placeAnchor, readingDigest, stepTextHash, stepAnchor, firstWords, browserStorage,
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
  assert.equal(STOPPED_KEY, "rdesk.v1.stopped");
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
test("A2b (v1.3) a step may carry placed = {reading_sha256, key} (or null, or absent): kept exactly when given, absent when not; copy_of is absent on an ordinary note", () => {
  const { desk } = mk();
  const withPlaced = { ...stepOf("2", H("a")), placed: { reading_sha256: H("b"), key: "2" } };
  assert.deepEqual(desk.addNote(A("s", withPlaced), "t").anchor.step, withPlaced);
  assert.ok(!("placed" in desk.addNote(A("s", stepOf("2", H("a"))), "t").anchor.step));
  assert.ok(!("placed" in desk.addNote(A("s", { ...stepOf("2", H("a")), placed: null }), "t").anchor.step), "null is stored as absent");
  assert.ok(!("copy_of" in desk.listNotes().notes[0]));
});
test("H4 (v1.3) readingDigest(steps) = sha256 of the UTF-8 bytes of the lines '<key>:<text_sha256>', one per step in the order given (pre-order), joined by a newline, no trailing newline", async () => {
  const steps = [{ key: "1", text_sha256: H("a") }, { key: "2", text_sha256: H("b") }, { key: "2.1", text_sha256: H("c") }];
  const want = createHash("sha256").update(`1:${H("a")}\n2:${H("b")}\n2.1:${H("c")}`, "utf8").digest("hex");
  assert.equal(await readingDigest(steps), want);
  assert.notEqual(await readingDigest([steps[1], steps[0], steps[2]]), want, "order matters");
  assert.notEqual(await readingDigest([{ ...steps[0], key: "9" }, steps[1], steps[2]]), want, "a renumbered step changes the digest");
  assert.equal(await readingDigest([]), createHash("sha256").update("", "utf8").digest("hex"));
  assert.equal(await code(readingDigest("x")), "bad-anchor");
  assert.equal(await code(readingDigest([{ key: "1" }])), "bad-anchor");
});
const copyId = (origId, updated, text) => createHash("sha256").update(`conflict:${origId}:${updated}:${createHash("sha256").update(text, "utf8").digest("hex")}`, "utf8").digest("hex").slice(0, 32);
test("A3 a bad anchor is refused as bad-anchor and nothing is written", () => {
  const { storage, desk } = mk();
  const bad = [
    null, undefined, {}, A("", null), A(5, null), { statement: "s", step: null }, A("s", null, ""), A("s", null, 7),
    A("s", {}), A("s", "2.1"), A("s", stepOf("", H("a"))), A("s", stepOf("1", "abc")), A("s", stepOf("1", H("A").toUpperCase())), A("s", stepOf("1", H("a") + "0")),
    A("s", stepOf("1", H("a"), "")), A("s", stepOf("1", H("a"), "en", "x".repeat(41))), A("s", stepOf("1", H("a"), "en", 5)), A("s", { lang: "en", key: "1", text_sha256: H("a") }),
    A("s", { ...stepOf("1", H("a")), extra: 1 }), { ...A("s"), extra: 1 },
    A("s", { ...stepOf("1", H("a")), placed: "x" }), A("s", { ...stepOf("1", H("a")), placed: { key: "1" } }), A("s", { ...stepOf("1", H("a")), placed: { reading_sha256: "abc", key: "1" } }),
    A("s", { ...stepOf("1", H("a")), placed: { reading_sha256: H("b"), key: "" } }), A("s", { ...stepOf("1", H("a")), placed: { reading_sha256: H("b"), key: "1", extra: 1 } }),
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
test("B1b (B2, v1.2) updateNote(id, text, {ifUpdated}) re-reads the stored record at write time: if its updated is not the one the editor loaded, it refuses with code 'changed' and writes nothing; with the right value it saves", () => {
  const storage = new FakeStorage();
  const d1 = createDesk({ storage, now: clock(T1, T2, T3, T4), randomId: ids(ID(1)) }), d2 = createDesk({ storage, now: clock(T2, T3, T4) });
  const a = d1.addNote(A("s"), "v1");                       /* updated T1 */
  d2.updateNote(a.id, "other tab's text");                  /* updated T2 */
  const before = storage.snapshot();
  assert.equal(codeSync(() => d1.updateNote(a.id, "my draft", { ifUpdated: T1 })), "changed");
  assert.equal(storage.snapshot(), before);
  const ok = d1.updateNote(a.id, "my draft", { ifUpdated: T2 });
  assert.equal(ok.text, "my draft");
  assert.equal(d1.updateNote(a.id, "no guard given").text, "no guard given", "without the option it is a plain save (Keep mine)");
  assert.equal(codeSync(() => d1.updateNote(ID(77), "t", { ifUpdated: T1 })), "no-such-note");
});
test("B2 no storage at all (null, a private window) is storage-unavailable on EVERY operation, reads and lists included", async () => {
  const d = createDesk({ storage: null });
  const ops = [() => d.addNote(A("s"), "t"), () => d.updateNote(ID(1), "t"), () => d.getNote(ID(1)), () => d.deleteNote(ID(1)), () => d.listNotes(),
    () => d.markOpened({ statement: "s", step: null }), () => d.recent(), () => d.exportAll()];
  for (const op of ops) assert.equal(codeSync(op), "storage-unavailable");
  assert.equal(await code(d.previewImport("{}")), "storage-unavailable");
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
    await desk.previewImport(file);
    await desk.importFile(file, { confirm: () => true });
    desk.deleteNote(r.id);
    browserStorage({ localStorage: new FakeStorage() });
  } finally {
    for (const [n, d] of saved) { if (d) Object.defineProperty(globalThis, n, d); else delete globalThis[n]; }
    if (nav) Object.defineProperty(globalThis, "navigator", nav);
  }
  assert.deepEqual(hit, []);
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
const view = (statements, readings, digests = {}) => ({ statements, steps: (st, lang) => readings[st + "|" + lang] ?? null, digest: (st, lang) => digests[st + "|" + lang] ?? null });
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
test("P3 (A3.3, v1.2) same key, text gone: NOT inline. The note goes to its statement card, marked 'suggested', with the suggested key and its first words; the anchor is unchanged", () => {
  const { desk } = mk(); const r = noteWith(desk, "s1", stepOf("2", H("a"), "en", "the words I wrote against"));
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["1", "z"], ["2", "b"]) }));
  const p = out.placed[0];
  assert.deepEqual([p.slot, p.mark, p.suggestedKey, p.firstWords, p.oldKey], [{ kind: "statement" }, "suggested", "2", "the words I wrote against", "2"]);
  assert.deepEqual(p.note.anchor, r.anchor);
});
test("P3b (A3.3, insert-and-reuse-key) a step was inserted above and a different step now holds the note's old key: still 'suggested', never inline", () => {
  const { desk } = mk(); noteWith(desk, "s1", stepOf("3", H("a")));
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["1", "x"], ["2", "y"], ["3", "q"], ["4", "a"]) }));
  assert.equal(out.placed[0].slot.kind === "step" ? out.placed[0].slot.key : "card", "4", "its text is still there once, at key 4: rule 1 finds it by text");
  const gone = noteWith(desk, "s1", stepOf("3", H("b")));
  const out2 = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["1", "x"], ["2", "y"], ["3", "q"]) }));
  const p = out2.placed.find((x) => x.note.id === gone.id);
  assert.deepEqual([p.slot, p.mark, p.suggestedKey], [{ kind: "statement" }, "suggested", "3"]);
});test("P4 (A3.3) neither text nor key: the note goes to its statement card, marked 'step-gone', with its first words", () => {
  const { desk } = mk(); noteWith(desk, "s1", stepOf("9", H("a"), "en", "gone words"));
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["1", "z"], ["2", "b"]) }));
  assert.deepEqual([out.placed[0].slot, out.placed[0].mark, out.placed[0].firstWords], [{ kind: "statement" }, "step-gone", "gone words"]);
});
test("P5 the text wins over the key: the hash matches step 3 while step 2 has the note's key but other text -> step 3, no mark", () => {
  const { desk } = mk(); noteWith(desk, "s1", stepOf("2", H("a")));
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["2", "b"], ["3", "a"]) }));
  assert.deepEqual([out.placed[0].slot.key, out.placed[0].mark], ["3", null]);
});
test("P6 (A3.2a/b, v1.2) two or more steps with the note's text, in EITHER order: the note goes to the statement card as 'ambiguous' with every candidate key, its old key and first words; never attached to any; anchor unchanged", () => {
  for (const reading of [R(["3", "a"], ["5", "a"], ["6", "q"]), R(["1", "a"], ["3", "a"], ["6", "q"])]) {
    const { desk } = mk(); const r = noteWith(desk, "s1", stepOf("3", H("a"), "en", "dup words"));
    const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": reading }));
    const p = out.placed[0];
    assert.deepEqual([p.slot, p.mark, p.firstWords, p.oldKey], [{ kind: "statement" }, "ambiguous", "dup words", "3"]);
    assert.deepEqual(p.candidates, reading.filter((x) => x.text_sha256 === H("a")).map((x) => x.key));
    assert.deepEqual(p.note.anchor, r.anchor);
  }
  const { desk } = mk(); noteWith(desk, "s1", stepOf("9", H("a")));
  assert.equal(placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["4", "a"], ["5", "a"]) })).placed[0].mark, "ambiguous", "the note's key being absent changes nothing");
});test("P7 (A4) a statement that is not in the map is listed under gone with its record unchanged, never in placed", () => {
  const { storage, desk } = mk(); const r = noteWith(desk, "s-old", stepOf("1", H("a")), "orphan", "pin-old");
  const before = storage.snapshot();
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["1", "a"]) }));
  assert.deepEqual(out.placed, []); assert.deepEqual(out.gone.map((g) => g.note), [r]);
  assert.equal(out.gone[0].note.anchor.pin, "pin-old");
  assert.equal(storage.snapshot(), before);
});
test("P8 (A5) the pin is recorded, never matched: a different pin with the same text shows no mark; a different pin with the text gone is 'suggested' as for any pin", () => {
  const { desk } = mk(); noteWith(desk, "s1", stepOf("2", H("a")), "n", "old-pin"); noteWith(desk, "s1", stepOf("2", H("b")), "m", "old-pin");
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["2", "a"]) }));
  assert.deepEqual(out.placed.map((p) => p.mark), [null, "suggested"]);
});test("P9 a reading that is missing (null, empty, or another language) sends a step note to its card as 'step-gone'", () => {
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
test("P12 (A3.5) attachNote(id, step, readingSha256) rewrites the anchor's step to the chosen step (lang, key, text_sha256, first_words, placed = {reading_sha256, key}) and updated, nothing else", async () => {
  const { storage, desk } = mk({ now: clock(T1, T2) });
  const r = noteWith(desk, "s1", stepOf("2", H("a"), "en", "old words"), "my text");
  const target = await stepAnchor("en", "4", "the new maths text");
  const a = desk.attachNote(r.id, target, H("d"));
  assert.deepEqual(a.anchor.step, { ...target, placed: { reading_sha256: H("d"), key: "4" } });
  assert.deepEqual([a.id, a.text, a.created, a.updated, a.anchor.statement, a.anchor.pin], [r.id, "my text", T1, T2, "s1", "pin1"]);
  assert.deepEqual(NOTE(storage, r.id), a);
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": [{ key: "4", text_sha256: target.text_sha256 }] }));
  assert.deepEqual([out.placed[0].slot, out.placed[0].mark], [{ kind: "step", lang: "en", key: "4" }, null], "unique text: rule 1 finds it too");
});
test("P12b (A3.5, rule 0) duplicate text, the reader attaches to the LATER duplicate: on the same reading digest the note sits inline at that later step, not 'ambiguous'", () => {
  const { desk } = mk(); const r = noteWith(desk, "s1", stepOf("3", H("a")));
  desk.attachNote(r.id, stepOf("5", H("a")), H("d"));
  const reading = R(["3", "a"], ["5", "a"], ["6", "q"]);
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": reading }, { "s1|en": H("d") }));
  assert.deepEqual([out.placed[0].slot, out.placed[0].mark], [{ kind: "step", lang: "en", key: "5" }, null]);
});
test("P12c (A3.6, rule 0 skipped) the reading changed (another digest): placed is ignored; the note goes back through rules 1-4 and does NOT sit at the recycled key", () => {
  const { desk } = mk(); const r = noteWith(desk, "s1", stepOf("5", H("a")));
  desk.attachNote(r.id, stepOf("5", H("a")), H("d"));
  let out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["3", "x"], ["5", "q"]) }, { "s1|en": H("e") }));
  assert.deepEqual([out.placed[0].slot, out.placed[0].mark, out.placed[0].suggestedKey], [{ kind: "statement" }, "suggested", "5"]);
  out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["3", "a"], ["5", "q"], ["6", "a"]) }, { "s1|en": H("e") }));
  assert.deepEqual([out.placed[0].slot, out.placed[0].mark, out.placed[0].candidates], [{ kind: "statement" }, "ambiguous", ["3", "6"]]);
  out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["3", "a"], ["5", "a"]) }));
  assert.equal(out.placed[0].mark, "ambiguous", "a view with no digest at all also ignores placed");
});
test("P12d rule 0 needs the step to exist: the same digest but no step with the placed key falls through to rules 1-4", () => {
  const { desk } = mk(); const r = noteWith(desk, "s1", stepOf("5", H("a"))); desk.attachNote(r.id, stepOf("5", H("a")), H("d"));
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["3", "a"]) }, { "s1|en": H("d") }));
  assert.deepEqual([out.placed[0].slot.key, out.placed[0].mark], ["3", null]);
});
test("P13 attachNote refuses by name: an unknown id (no-such-note), a bad step (bad-anchor), a statement note (not-a-step-note); nothing is written", () => {
  const { storage, desk } = mk(); const stepNote = noteWith(desk, "s1", stepOf("2", H("a"))); const cardNote = noteWith(desk, "s1", null);
  const before = storage.snapshot();
  assert.equal(codeSync(() => desk.attachNote(ID(99), stepOf("1", H("b")), H("d"))), "no-such-note");
  assert.equal(codeSync(() => desk.attachNote(stepNote.id, { key: "1" }, H("d"))), "bad-anchor");
  assert.equal(codeSync(() => desk.attachNote(stepNote.id, null, H("d"))), "bad-anchor");
  assert.equal(codeSync(() => desk.attachNote(cardNote.id, stepOf("1", H("b")), H("d"))), "not-a-step-note");
  assert.equal(codeSync(() => desk.attachNote(stepNote.id, stepOf("1", H("b")), "abc")), "bad-anchor");
  assert.equal(codeSync(() => desk.attachNote(stepNote.id, stepOf("1", H("b")), undefined)), "bad-anchor");
  assert.equal(storage.snapshot(), before);
});
test("P14 placeAnchor(anchor, view) is the same rule for one anchor (the 'Where I stopped' place): same answers as for a note, falling back to the statement; a gone statement is {gone:true}", () => {
  const v = view(["s1"], { "s1|en": R(["1", "a"], ["2", "b"]) });
  const at = (step) => placeAnchor({ statement: "s1", pin: "p", step }, v);
  assert.deepEqual([at(null).slot, at(null).mark], [{ kind: "statement" }, null]);
  assert.deepEqual([at(stepOf("9", H("b"))).slot, at(stepOf("9", H("b"))).mark], [{ kind: "step", lang: "en", key: "2" }, null]);
  assert.deepEqual([at(stepOf("2", H("z"))).slot, at(stepOf("2", H("z"))).mark], [{ kind: "statement" }, "suggested"]);
  assert.equal(at(stepOf("7", H("z"))).mark, "step-gone");
  assert.equal(placeAnchor({ statement: "nope", pin: "p", step: null }, v).gone, true);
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
test("D4 (v1.2) 'Where I stopped' is its own key, rdesk.v1.stopped, with a note's anchor shape; setStopped moves it, stopped() reads it; markOpened (a glance at a card) never moves it", () => {
  const { storage, desk } = mk({ now: clock(T1, T2, T3) });
  assert.equal(desk.stopped(), null);
  const step = stepOf("2", H("a"));
  desk.setStopped(A("st-a", step));
  desk.markOpened({ statement: "st-b", step: null });
  desk.markOpened({ statement: "st-c", step: null });
  assert.deepEqual(desk.stopped(), { statement: "st-a", pin: "pin1", step, at: T1 });
  assert.deepEqual(JSON.parse(storage.getItem(STOPPED_KEY)), desk.stopped());
  assert.equal(desk.recent()[0].statement, "st-c");
  desk.setStopped(A("st-d", null));
  assert.deepEqual([desk.stopped().statement, desk.stopped().step], ["st-d", null]);
});
test("D5 stopped() is null for a value that cannot be read (no throw); a bad setStopped is bad-anchor and writes nothing; no storage is storage-unavailable", () => {
  const { storage, desk } = mk();
  storage.m.set(STOPPED_KEY, "{not json"); assert.equal(desk.stopped(), null);
  storage.m.set(STOPPED_KEY, '{"statement":5}'); assert.equal(desk.stopped(), null);
  storage.m.delete(STOPPED_KEY);
  for (const a of [null, {}, A("", null), A("s", { lang: "en" })]) assert.equal(codeSync(() => desk.setStopped(a)), "bad-anchor");
  assert.equal(storage.length, 0);
  assert.equal(codeSync(() => createDesk({ storage: null }).stopped()), "storage-unavailable");
  assert.equal(codeSync(() => createDesk({ storage: null }).setStopped(A("s", null))), "storage-unavailable");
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
test("E4 previewImport (async) gives the counts the confirm will see and writes nothing: {added, newer, unchanged, conflicts}", async () => {
  const a = seeded(); const file = JSON.parse(a.desk.exportAll().file);
  const b = mk({ now: clock(T1, T1, T1), randomId: ids(ID(1), ID(2), ID(3)) });
  b.desk.addNote(A("st-a"), "same");            /* ID(1): will be LATER in the file -> newer */
  b.desk.addNote(A("st-a"), "same time other");  /* ID(2): same updated, different text -> conflict */
  b.desk.addNote(A("st-b", null, "pin2"), "other statement"); /* ID(3) */
  const f = JSON.parse(JSON.stringify(file));
  f.notes[0].updated = T4; f.notes[0].text = "newer text";           /* ID(1) newer */
  f.notes[1].updated = T1; f.notes[1].text = "a different text";      /* ID(2) conflict */
  f.notes[2].updated = "2020-01-01T00:00:00.000Z"; f.notes[2].text = "an older, different text";  /* ID(3) older, different text: kept as a copy, a conflict (Ariadne 43347) */
  const before = b.storage.snapshot();
  assert.deepEqual(await b.desk.previewImport(JSON.stringify(f)), { added: 0, newer: 1, unchanged: 0, conflicts: 2 });
  assert.equal(b.storage.snapshot(), before);
});test("E5 merge rules (E2): new id added; later updated replaces; earlier updated with the SAME text is unchanged (with a different text it is kept as a copy, E5c); equal updated + same text is unchanged; nothing is deleted", async () => {
  const a = seeded(); const file = JSON.parse(a.desk.exportAll().file);
  const b = mk({ now: clock(T1), randomId: ids(ID(1), ID(2), ID(50)) });
  b.desk.addNote(A("st-a"), "mine one"); b.desk.addNote(A("st-a"), "statement note"); b.desk.addNote(A("st-z"), "only here");
  const f = JSON.parse(JSON.stringify(file));
  f.notes[0].updated = T4; f.notes[0].text = "from file, later";   /* ID(1): later -> replaces */
  f.notes[1].updated = T1; f.notes[1].text = "statement note";      /* ID(2): equal time, same text -> unchanged */
  const asked = [];
  const r = await b.desk.importFile(JSON.stringify(f), { confirm: (counts) => { asked.push(counts); return true; } });
  assert.deepEqual(asked, [{ added: 1, newer: 1, unchanged: 1, conflicts: 0 }]);
  assert.deepEqual([r.written, r.added, r.newer, r.unchanged, r.conflicts], [true, 1, 1, 1, 0]);
  assert.ok(!("older" in r), "there is no older count any more");
  assert.equal(b.desk.getNote(ID(1)).text, "from file, later");
  assert.equal(b.desk.getNote(ID(50)).text, "only here", "nothing is deleted");
  assert.equal(b.desk.listNotes().notes.length, 4);
  const older = JSON.parse(JSON.stringify(file)); older.notes[0].updated = "2020-01-01T00:00:00.000Z";    /* older, SAME text as the stored one: unchanged */
  older.notes[0].text = "from file, later";
  const r2 = await b.desk.importFile(JSON.stringify(older), { confirm: () => true });
  assert.equal(b.desk.getNote(ID(1)).text, "from file, later", "an older copy never overwrites");
  assert.deepEqual([r2.unchanged, r2.conflicts], [2, 0], "ID(1) older with the same text, and ID(3) that the first import added: both unchanged"); assert.equal(b.desk.listNotes().notes.length, 4);
});
test("E5f an older note whose text differs only in case or in a trailing space is NOT the same text: it is kept as a copy", async () => {
  for (const [mine, theirs] of [["Mine", "mine"], ["mine", "mine "], ["a\nb", "a\r\nb"]]) {
    const b = mk({ now: clock(T3), randomId: ids(ID(1)) }); b.desk.addNote(A("s"), mine);
    const a = mk({ now: clock(T1), randomId: ids(ID(1)) }); a.desk.addNote(A("s"), theirs);
    const r = await b.desk.importFile(a.desk.exportAll().file, { confirm: () => true });
    assert.deepEqual([r.unchanged, r.conflicts], [0, 1], JSON.stringify([mine, theirs])); assert.equal(b.desk.listNotes().notes.length, 2);
  }
});
test("E5g (not changed by this PR) a NEWER incoming note with the same text replaces the stored one's time and is counted as newer: no copy is made", async () => {
  const b = mk({ now: clock(T1), randomId: ids(ID(1)) }); b.desk.addNote(A("s"), "same text");
  const a = mk({ now: clock(T3), randomId: ids(ID(1)) }); a.desk.addNote(A("s"), "same text");
  const r = await b.desk.importFile(a.desk.exportAll().file, { confirm: () => true });
  assert.deepEqual([r.newer, r.conflicts, r.unchanged], [1, 0, 0]); assert.equal(b.desk.listNotes().notes.length, 1); assert.equal(b.desk.getNote(ID(1)).updated, T3);
});
test("E5c (Ariadne 43347) an OLDER incoming note with a DIFFERENT text is kept as a copy: stored under the deterministic copy id with copy_of = the original id and its own text and time, counted under conflicts; the stored note is untouched; loading it twice adds ONE copy, not two; the preview counts agree", async () => {
  const b = mk({ now: clock(T3), randomId: ids(ID(1)) }); b.desk.addNote(A("s"), "mine, newer");
  const a = mk({ now: clock(T1), randomId: ids(ID(1)) }); a.desk.addNote(A("s"), "theirs, older\nwith two lines");
  const fileText = a.desk.exportAll().file;
  assert.deepEqual(await b.desk.previewImport(fileText), { added: 0, newer: 0, unchanged: 0, conflicts: 1 });
  const r = await b.desk.importFile(fileText, { confirm: () => true });
  assert.deepEqual([r.written, r.added, r.newer, r.unchanged, r.conflicts], [true, 0, 0, 0, 1]);
  assert.equal(b.desk.getNote(ID(1)).text, "mine, newer", "the stored note is untouched");
  const cid = copyId(ID(1), T1, "theirs, older\nwith two lines");
  const copy = b.desk.getNote(cid); assert.equal(copy.text, "theirs, older\nwith two lines"); assert.equal(copy.copy_of, ID(1)); assert.equal(copy.updated, T1);
  assert.equal(b.desk.listNotes().notes.length, 2);
  assert.deepEqual(await b.desk.previewImport(fileText), { added: 0, newer: 0, unchanged: 1, conflicts: 0 }, "the second preview finds the copy");
  const r2 = await b.desk.importFile(fileText, { confirm: () => true });
  assert.equal(b.desk.listNotes().notes.length, 2, "loading it twice adds one copy, not two"); assert.deepEqual([r2.unchanged, r2.conflicts], [1, 0]);
});
test("E5b (E2c, v1.3) equal updated with DIFFERENT text is a conflict: both kept; the import is stored as a copy with its text unchanged, copy_of = the original id, and the DETERMINISTIC id sha256('conflict:<id>:<updated>:<sha256 of text>') first 32 hex; the stored note is untouched", async () => {
  const a = mk({ now: clock(T1), randomId: ids(ID(1)) }); a.desk.addNote(A("s"), "first line\nsecond line\r\nthird");
  const b = mk({ now: clock(T1), randomId: ids(ID(1)) }); b.desk.addNote(A("s"), "my version\nkept");
  const r = await b.desk.importFile(a.desk.exportAll().file, { confirm: () => true });
  assert.deepEqual([r.written, r.added, r.newer, r.unchanged, r.conflicts], [true, 0, 0, 0, 1]);
  assert.equal(b.desk.getNote(ID(1)).text, "my version\nkept");
  const cid = copyId(ID(1), T1, "first line\nsecond line\r\nthird");
  const copy = b.desk.getNote(cid);
  assert.ok(copy, "the copy is stored under the deterministic id");
  assert.deepEqual([copy.text, copy.copy_of, copy.created, copy.updated, copy.id], ["first line\nsecond line\r\nthird", ID(1), T1, T1, cid]);
  assert.deepEqual(copy.anchor, { statement: "s", pin: "pin1", step: null });
  assert.equal(b.desk.listNotes().notes.length, 2);
});
test("E5e (E2e) the same file with a conflict imported twice successfully makes exactly ONE copy: the second time the copy id exists and the record counts as unchanged", async () => {
  const a = mk({ now: clock(T1), randomId: ids(ID(1)) }); a.desk.addNote(A("s"), "theirs");
  const b = mk({ now: clock(T1), randomId: ids(ID(1)) }); b.desk.addNote(A("s"), "mine");
  const file = a.desk.exportAll().file;
  await b.desk.importFile(file, { confirm: () => true });
  const r = await b.desk.importFile(file, { confirm: () => true });
  assert.deepEqual([r.added, r.newer, r.unchanged, r.conflicts], [0, 0, 1, 0]);
  assert.equal(b.desk.listNotes().notes.length, 2);
  assert.equal((await b.desk.previewImport(file)).unchanged, 1);
});
test("E5d (E2d) a note edited after the preview is never overwritten from the preview: the stored records are re-read at write time and the same rules apply; the counts returned are the ones actually applied", async () => {
  const a = mk({ now: clock(T1, T2), randomId: ids(ID(1)) }); a.desk.addNote(A("s"), "orig"); a.desk.updateNote(ID(1), "file version"); /* file: updated T2 */
  const b = mk({ now: clock(T1, T4), randomId: ids(ID(1)) }); b.desk.addNote(A("s"), "orig"); /* stored: updated T1 -> the file is newer at preview */
  let seen;
  const r = await b.desk.importFile(a.desk.exportAll().file, { confirm: (counts) => { seen = counts; b.desk.updateNote(ID(1), "edited meanwhile"); return true; } });
  assert.deepEqual(seen, { added: 0, newer: 1, unchanged: 0, conflicts: 0 });
  assert.equal(b.desk.getNote(ID(1)).text, "edited meanwhile");
  assert.deepEqual([r.written, r.newer, r.conflicts], [true, 0, 1], "the file's version is older than the edit by write time and its text differs: kept as a copy, not dropped");
  assert.equal(b.desk.getNote(copyId(ID(1), T2, "file version")).text, "file version");
});test("E6 importing the same file again changes nothing", async () => {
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
  assert.equal(await code(desk.previewImport(typeof text === "string" ? text : JSON.stringify(f))), expectCode, "preview refuses the same way");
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
  await refuse((f) => { f.notes[1].copy_of = 5; }, "bad-shape", ["2", "copy_of"]);
  await refuse((f) => { f.notes[1].copy_of = ID(1).toUpperCase().replace(/0/g, "A"); }, "bad-shape", ["2", "copy_of"]);   /* v1.4 E3: exactly 32 lowercase hex */
  await refuse((f) => { f.notes[1].copy_of = "0".repeat(31); }, "bad-shape", ["2", "copy_of"]);
  await refuse((f) => { f.notes[1].copy_of = "0".repeat(33); }, "bad-shape", ["2", "copy_of"]);
  await refuse((f) => { f.notes[1].id = "A".repeat(32); }, "bad-shape", ["2", "id"]);
  await refuse((f) => { f.notes[1].id = "0".repeat(31) + "g"; }, "bad-shape", ["2", "id"]);
  await refuse((f) => { f.notes[1].id = "0".repeat(33); }, "bad-shape", ["2", "id"]);
  await refuse((f) => { f.notes[1].anchor.step.placed = { key: "2" }; }, "bad-shape", ["2"]);
  await refuse((f) => { f.notes[0].anchor.step = { lang: "en", key: "1", text_sha256: H("a"), first_words: "w", placed: "x" }; }, "bad-shape", ["1"]);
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
test("E15 (E2b, v1.3) a write that throws part-way (the second of three): import STOPS with code import-stopped, fault storage-full, message 'Import stopped: saved 1 of 3'; .saved and .notSaved list the ids; the first is saved and verified, NO rollback; a second import of the same file (storage working) finishes with all three and no duplicate", async () => {
  const a = seeded(); const file = a.desk.exportAll().file;
  const storage = new FakeStorage(); const b = mk({ storage });
  storage.failWriteAfter = 1;
  let err; try { await b.desk.importFile(file, { confirm: () => true }); } catch (e) { err = e; }
  assert.ok(err instanceof NotesError); assert.equal(err.code, "import-stopped"); assert.equal(err.fault, "storage-full");
  assert.ok(err.message.includes("Import stopped: saved 1 of 3"), err.message); assert.ok(/again/.test(err.message), err.message);
  assert.deepEqual(err.saved, [ID(1)]); assert.deepEqual(err.notSaved, [ID(2), ID(3)]);
  assert.deepEqual(b.desk.listNotes().notes.map((n) => n.id), [ID(1)], "no rollback: the saved one stays");
  storage.failWriteAfter = Infinity;
  const r = await b.desk.importFile(file, { confirm: () => true });
  assert.deepEqual([r.written, r.added, r.unchanged], [true, 2, 1]);
  assert.deepEqual(b.desk.listNotes().notes, a.desk.listNotes().notes);
});
test("E15b (E2b) a write that does NOT throw but is not there when read back is caught at once: it stops with saved N of M, naming what was not saved; earlier saved records stay", async () => {
  const a = seeded(); const file = a.desk.exportAll().file;
  const storage = new FakeStorage(); const b = mk({ storage });
  const real = storage.setItem.bind(storage); let n = 0;
  storage.setItem = (k, v) => { n += 1; if (n === 2) return; real(k, v); };
  let err; try { await b.desk.importFile(file, { confirm: () => true }); } catch (e) { err = e; }
  assert.ok(err instanceof NotesError); assert.equal(err.code, "import-stopped");
  assert.ok(err.message.includes("saved 1 of 3"), err.message);
  assert.deepEqual(err.saved, [ID(1)]); assert.deepEqual(err.notSaved, [ID(2), ID(3)]);
});
test("E15c (E2b) a read-back that differs (stored altered) stops the same way, and the altered record is reported as not saved", async () => {
  const a = seeded(); const file = a.desk.exportAll().file;
  const storage = new FakeStorage(); const b = mk({ storage });
  const real = storage.setItem.bind(storage); let n = 0;
  storage.setItem = (k, v) => { n += 1; real(k, n === 1 ? v + " " : v); };
  let err; try { await b.desk.importFile(file, { confirm: () => true }); } catch (e) { err = e; }
  assert.ok(err instanceof NotesError); assert.equal(err.code, "import-stopped");
  assert.ok(err.message.includes("saved 0 of 3"), err.message); assert.deepEqual(err.saved, []); assert.deepEqual(err.notSaved, [ID(1), ID(2), ID(3)]);
});
test("E15d (E2f) a failure right after the conflict copy was written, then a retry: still exactly one copy, and the rest comes in", async () => {
  const a = mk({ now: clock(T1), randomId: ids(ID(1), ID(2)) });
  a.desk.addNote(A("s"), "theirs one"); a.desk.addNote(A("s"), "theirs two");
  const file = a.desk.exportAll().file;
  const storage = new FakeStorage(); const b = mk({ storage, now: clock(T1), randomId: ids(ID(1)) });
  b.desk.addNote(A("s"), "mine");
  storage.failWriteAfter = storage.writes + 1;
  assert.equal(await code(b.desk.importFile(file, { confirm: () => true })), "import-stopped");
  assert.ok(b.desk.getNote(copyId(ID(1), T1, "theirs one")), "the copy was written");
  storage.failWriteAfter = Infinity;
  await b.desk.importFile(file, { confirm: () => true });
  assert.equal(b.desk.listNotes().notes.filter((n) => n.copy_of === ID(1)).length, 1);
  assert.equal(b.desk.getNote(ID(2)).text, "theirs two");
});
test("E15e a good import reports success only after every record was written and read back: result.verified is true and the storage holds exactly the merged records", async () => {
  const a = seeded(); const b = mk();
  const r = await b.desk.importFile(a.desk.exportAll().file, { confirm: () => true });
  assert.equal(r.verified, true);
  for (const n of a.desk.listNotes().notes) assert.deepEqual(NOTE(b.storage, n.id), n);
});
test("E15f import never rewrites a record it does not need to: an unchanged stored record is not written again (another tab's edit cannot be clobbered by a re-import)", async () => {
  const a = seeded(); const file = a.desk.exportAll().file;
  a.storage.setKeys.length = 0;
  await a.desk.importFile(file, { confirm: () => true });
  assert.deepEqual(a.storage.setKeys.filter((k) => k.startsWith(NOTE_PREFIX)), []);
});
test("E16 an import that is refused leaves the export unchanged, and the import never invents a note that is not in the file", async () => {
  const a = seeded(); const before = a.desk.exportAll().file;
  try { await a.desk.importFile("{not json", { confirm: () => true }); } catch (e) { /* named in E10 */ }
  assert.equal(JSON.parse(a.desk.exportAll().file).notes.length, JSON.parse(before).notes.length);
});
test("E17 (v1.4 C3) an imported record is built field by field from the whitelist: a record carrying __proto__, constructor and an unknown key leaves the stored record with only the note's own fields, and Object.prototype is unchanged", async () => {
  const f = goodFile();
  const text = JSON.stringify(f).replace('"id":"' + ID(1) + '"', '"id":"' + ID(1) + '","__proto__":{"polluted":"yes","text":"EVIL"},"constructor":{"prototype":{"polluted":"yes"}},"unknownKey":1');
  assert.ok(text.includes('"__proto__"'), "the planted key is in the file text");
  const b = mk();
  await b.desk.importFile(text, { confirm: () => true });
  const stored = JSON.parse(b.storage.getItem(NOTE_PREFIX + ID(1)));
  assert.deepEqual(Object.keys(stored).sort(), ["anchor", "created", "id", "text", "updated", "v"]);
  assert.ok(!Object.prototype.hasOwnProperty.call(stored, "__proto__"));
  assert.equal(stored.text, f.notes[0].text);
  assert.equal({}.polluted, undefined); assert.equal(Object.prototype.polluted, undefined);
  const got = b.desk.getNote(ID(1)); assert.equal(got.polluted, undefined); assert.equal(Object.getPrototypeOf(got), Object.prototype);
  assert.equal(b.desk.listNotes().notes.every((n) => Object.getPrototypeOf(n) === Object.prototype && Object.keys(n).every((k) => ["v", "id", "created", "updated", "anchor", "text", "copy_of"].includes(k))), true);
});
test("E18 an import that changes nothing does not rewrite the recent list either (the unchanged stored value is left alone)", async () => {
  const a = seeded(); const file = a.desk.exportAll().file;
  a.storage.setKeys.length = 0;
  await a.desk.importFile(file, { confirm: () => true });
  assert.deepEqual(a.storage.setKeys, []);
});

/* ---- round 2: reviewer-fairy round 1 findings (suggestions 1-6 and nits), written before the fixes ---- */
test("R1 (finding 1, peer round) updated moves STRICTLY forward: an edit made while the clock reads earlier than (or equal to) the stored updated stores stored + 1 ms, never the same or an earlier time; an older export of the same note is then kept as a copy, never a silent replace of the newer edit", async () => {
  const { desk } = mk({ now: clock(T3, T1, T1), randomId: ids(ID(1)) });
  const a = desk.addNote(A("s"), "v1");                       /* created = updated = T3 */
  const file = desk.exportAll().file;
  const b = desk.updateNote(a.id, "v2");                       /* the clock now says T1 */
  assert.equal(b.updated, "2026-11-29T12:00:00.001Z", "stored + 1 ms");
  assert.equal(b.created, T3);
  const r = await desk.importFile(file, { confirm: () => true });
  assert.deepEqual([r.newer, r.conflicts], [0, 1]);
  assert.equal(desk.getNote(a.id).text, "v2", "the newer edit is not replaced");
  assert.equal(desk.getNote(copyId(a.id, T3, "v1")).text, "v1", "the older text is kept as a copy");
});test("R1b the same for attachNote: equal or earlier clock gives stored + 1 ms", async () => {
  const { desk } = mk({ now: clock(T3, T1, T3), randomId: ids(ID(1)) });
  const a = desk.addNote(A("s", stepOf("2", H("a"))), "n");
  const b = desk.attachNote(a.id, stepOf("4", H("b")), H("d"));
  assert.equal(b.updated, "2026-11-29T12:00:00.001Z");
  assert.equal(desk.attachNote(a.id, stepOf("5", H("c")), H("d")).updated, "2026-11-29T12:00:00.002Z", "again with a clock equal to the first time: strictly forward again");
});test("R2 (finding 2) the stop report is built from write time: a record that became older after the preview is not 'not saved', and M counts what had to be written", async () => {
  const a = seeded(); const file = a.desk.exportAll().file;      /* ID(1) updated T1, ID(2) T2, ID(3) T3 */
  const storage = new FakeStorage(); const b = mk({ storage });
  let err;
  try {
    await b.desk.importFile(file, { confirm: () => {
      const other = createDesk({ storage, now: clock(T4), randomId: ids(ID(2)) }); other.addNote(A("st-a", stepOf("2", H("a"))), "step note");   /* ID(2) now stored with updated T4 and the SAME text as the file: older + same text is unchanged, not written */
      storage.failWriteAfter = storage.writes + 1;                 /* ID(1) is written, ID(2) is skipped as older, ID(3)'s write fails */
      return true;
    } });
  } catch (e) { err = e; }
  assert.ok(err instanceof NotesError); assert.equal(err.code, "import-stopped");
  assert.deepEqual(err.saved, [ID(1)]); assert.deepEqual(err.notSaved, [ID(3)]);
  assert.ok(err.message.includes("saved 1 of 2"), err.message);
});
test("R2b a record that needed no write at preview but needs one at write time is counted: nothing saved, M = 2", async () => {
  const a = seeded(); const file = a.desk.exportAll().file;
  const storage = new FakeStorage(); const b = mk({ storage });
  await b.desk.importFile(file, { confirm: () => true });          /* everything stored: a re-import is all 'unchanged' */
  let err;
  try {
    await b.desk.importFile(file, { confirm: () => {
      b.desk.deleteNote(ID(1)); b.desk.deleteNote(ID(2));          /* both gone by write time: they must be written again */
      storage.failWriteAfter = storage.writes;                     /* the very next write fails */
      return true;
    } });
  } catch (e) { err = e; }
  assert.ok(err instanceof NotesError); assert.equal(err.code, "import-stopped");
  assert.deepEqual(err.saved, []); assert.deepEqual(err.notSaved, [ID(1), ID(2)]);
  assert.ok(err.message.includes("saved 0 of 2"), err.message);
});
test("R3 (finding 3) the source scan is on the RAW text and a whitelist: no network or page word anywhere (comments and strings included), no bracketed access to a global, and every globalThis use is globalThis.crypto", () => {
  const src = readFileSync(fileURLToPath(new URL("../privatenotes.js", import.meta.url)), "utf8");
  const banned = ["fetch", "XMLHttpRequest", "sendBeacon", "WebSocket", "EventSource", "importScripts", "import(", "document", "indexedDB", "cookie", "postMessage", "BroadcastChannel", "Worker", "innerHTML", "outerHTML",
    "insertAdjacentHTML", "eval(", "Function(", "navigator", "location", "window", "self.", "top.", "parent.", "Image", "open(", "history", "WebTransport", "RTCPeerConnection", "require(", "process."];
  for (const w of banned) assert.ok(!src.includes(w), "the module must not contain " + w + " anywhere (raw text, comments and strings included)");
  assert.ok(!/globalThis\s*\[/.test(src), "no bracketed access to globalThis");
  assert.ok(!/(?:^|[^A-Za-z0-9_$.])(?:this|globalThis)\s*\[/.test(src), "no bracketed access to a global object");
  for (const m of src.matchAll(/globalThis/g)) assert.ok(src.slice(m.index, m.index + 17) === "globalThis.crypto", "every use of globalThis is globalThis.crypto, at " + m.index);
  for (const m of src.matchAll(/\b(?:localStorage|sessionStorage)\b/g)) assert.ok(src.slice(m.index - 4, m.index + m[0].length) === "win." + m[0], "storage is read only as win." + m[0] + ", at " + m.index);
});
test("R3b the scan itself can fail: it rejects each of the bypasses the reviewer found (a string that looks like a comment, a spelled-out global, a new Image)", () => {
  const scan = (src) => {
    for (const w of ["fetch", "navigator", "Image", "window"]) if (src.includes(w)) return "word";
    if (/globalThis\s*\[/.test(src)) return "bracket";
    for (const m of src.matchAll(/globalThis/g)) if (src.slice(m.index, m.index + 17) !== "globalThis.crypto") return "global";
    return "clean";
  };
  assert.equal(scan('const u = "//"; fetch(u);'), "word");
  assert.equal(scan('globalThis["fe"+"tch"]("x")'), "bracket");
  assert.equal(scan("new Image().src = 'x'"), "word");
  assert.equal(scan('globalThis.open("x")'), "global");
  assert.equal(scan("const h = await globalThis.crypto.subtle.digest(a, b);"), "clean");
});
test("R4 (finding 4) placeNotes and placeAnchor refuse a view with no usable index (statements not an array, steps not a function): code bad-view, so the page can tell 'no index' from 'statement absent'", () => {
  const { desk } = mk(); noteWith(desk, "s1", null);
  const notes = desk.listNotes().notes;
  for (const v of [null, undefined, {}, { statements: "s1", steps: () => null }, { statements: ["s1"] }, { statements: ["s1"], steps: "x" }]) {
    assert.equal(codeSync(() => placeNotes(notes, v)), "bad-view", JSON.stringify(v));
  }
  assert.equal(codeSync(() => placeAnchor(A("s1", null), {})), "bad-view");
});
test("R5 (finding 5) a refusal message never quotes more than a bounded part of the file: a 200,000-character key, format or version cannot make the message long", async () => {
  const huge = "k".repeat(200000);
  const lens = [];
  for (const mutate of [(f) => { f.notes[0].anchor[huge] = 1; }, (f) => { f.format = huge; }, (f) => { f.v = huge; }, (f) => { f.notes[0][huge] = 1; f.notes[0].anchor.step = { lang: "en", key: "1", text_sha256: H("a"), first_words: "w", [huge]: 1 }; }]) {
    const f = goodFile(); mutate(f);
    let err; try { await mk().desk.importFile(JSON.stringify(f), { confirm: () => true }); } catch (e) { err = e; }
    assert.ok(err instanceof NotesError, "expected a refusal");
    lens.push(err.message.length);
    assert.ok(err.message.length <= 400, "message length " + err.message.length);
  }
  assert.equal(lens.length, 4);
});
test("R6 (nit) times must be real: 2026-02-31 and T24:00:00 are refused as bad-shape; a real leap day is accepted", async () => {
  await refuse((f) => { f.notes[0].created = "2026-02-31T00:00:00.000Z"; }, "bad-shape", ["1", "created"]);
  await refuse((f) => { f.notes[1].updated = "2026-01-01T24:00:00.000Z"; }, "bad-shape", ["2", "updated"]);
  await refuse((f) => { f.notes[2].created = "2026-13-01T00:00:00.000Z"; }, "bad-shape", ["3", "created"]);
  const f = goodFile(); f.notes[0].created = "2028-02-29T00:00:00.000Z"; f.notes[0].updated = "2028-02-29T00:00:00.000Z";
  const b = mk(); await b.desk.importFile(JSON.stringify(f), { confirm: () => true });
  assert.equal(b.desk.getNote(ID(1)).created, "2028-02-29T00:00:00.000Z");
});
test("R6b (nit) an injected clock that returns something that is not an ISO time is refused as bad-time, and nothing is written", () => {
  for (const bad of ["yesterday", "", undefined, 5, "2026-02-31T00:00:00.000Z"]) {
    const { storage, desk } = mk({ now: () => bad });
    assert.equal(codeSync(() => desk.addNote(A("s"), "t")), "bad-time");
    assert.equal(storage.length, 0);
  }
});
test("R7 (survivor M41) importing over a stored record that cannot be read never overwrites it: the import is stored as a conflict copy beside it, the bad value is intact, and it is counted as a conflict", async () => {
  const a = mk({ now: clock(T1), randomId: ids(ID(1)) }); a.desk.addNote(A("s"), "theirs");
  const storage = new FakeStorage({ [NOTE_PREFIX + ID(1)]: "{not json" });
  const b = mk({ storage });
  const file = a.desk.exportAll().file;
  assert.deepEqual(await b.desk.previewImport(file), { added: 0, newer: 0, unchanged: 0, conflicts: 1 });
  const r = await b.desk.importFile(file, { confirm: () => true });
  assert.equal(r.conflicts, 1);
  assert.equal(storage.getItem(NOTE_PREFIX + ID(1)), "{not json");
  assert.equal(b.desk.getNote(copyId(ID(1), T1, "theirs")).copy_of, ID(1));
  assert.equal(storage.length, 2);
});
test("R8 (survivor M46) the recent list failing to save after every note was saved: import-stopped, .saved lists all notes, .notSaved is empty, and the message says the recent list was not saved", async () => {
  const a = seeded(); const file = a.desk.exportAll().file;      /* 3 notes + a recent list */
  const storage = new FakeStorage(); const b = mk({ storage });
  storage.failWriteAfter = 3;                                    /* three note writes succeed, the recent write fails */
  let err; try { await b.desk.importFile(file, { confirm: () => true }); } catch (e) { err = e; }
  assert.ok(err instanceof NotesError); assert.equal(err.code, "import-stopped");
  assert.deepEqual(err.saved, [ID(1), ID(2), ID(3)]); assert.deepEqual(err.notSaved, []);
  assert.ok(/recent list/.test(err.message), err.message);
  assert.equal(b.desk.listNotes().notes.length, 3);
});
test("R9 (survivor M48) editing an import-conflict copy keeps its copy_of", async () => {
  const a = mk({ now: clock(T1), randomId: ids(ID(1)) }); a.desk.addNote(A("s"), "theirs");
  const b = mk({ now: clock(T1, T2), randomId: ids(ID(1)) }); b.desk.addNote(A("s"), "mine");
  await b.desk.importFile(a.desk.exportAll().file, { confirm: () => true });
  const cid = copyId(ID(1), T1, "theirs");
  const e = b.desk.updateNote(cid, "edited copy");
  assert.equal(e.copy_of, ID(1)); assert.equal(b.desk.getNote(cid).copy_of, ID(1));
});
test("R10 (survivor M52) deleteNote when the storage refuses the removal is a stated error, never a silent true; deleting an unreadable record is the reader's explicit act: it is removed and says true", () => {
  const storage = new FakeStorage(); const { desk } = mk({ storage });
  const r = desk.addNote(A("s"), "t");
  storage.removeItem = () => { throw new Error("denied"); };
  assert.equal(codeSync(() => desk.deleteNote(r.id)), "storage-unavailable");
  const s2 = new FakeStorage({ [NOTE_PREFIX + ID(5)]: "{not json" }); const d2 = createDesk({ storage: s2 });
  assert.equal(d2.deleteNote(ID(5)), true); assert.equal(s2.length, 0);
  assert.equal(d2.deleteNote(ID(5)), false);
});
test("R11 (survivor M16) the merged recent list is capped at 20 on import, newest first", async () => {
  const mkAt = (n) => `2026-11-29T10:${String(n).padStart(2, "0")}:00.000Z`;
  const a = mk({ now: clock(...Array.from({ length: 15 }, (_, i) => mkAt(30 + i))) });
  for (let i = 0; i < 15; i++) a.desk.markOpened({ statement: "a" + i, step: null });
  const b = mk({ now: clock(...Array.from({ length: 15 }, (_, i) => mkAt(i))) });
  for (let i = 0; i < 15; i++) b.desk.markOpened({ statement: "b" + i, step: null });
  await b.desk.importFile(a.desk.exportAll().file, { confirm: () => true });
  const r = b.desk.recent();
  assert.equal(r.length, 20); assert.equal(r[0].statement, "a14"); assert.equal(r[14].statement, "a0"); assert.equal(r[15].statement, "b14"); assert.equal(r[19].statement, "b10");
});
test("R12 (survivor M33) stopped() is null when the stored 'at' is not a real time", () => {
  const { storage, desk } = mk();
  storage.m.set(STOPPED_KEY, JSON.stringify({ statement: "s", pin: "p", step: null, at: "yesterday" })); assert.equal(desk.stopped(), null);
  storage.m.set(STOPPED_KEY, JSON.stringify({ statement: "s", pin: "p", step: null, at: "2026-02-31T00:00:00.000Z" })); assert.equal(desk.stopped(), null);
  storage.m.set(STOPPED_KEY, JSON.stringify({ statement: "s", pin: "p", step: null })); assert.equal(desk.stopped(), null);
});
test("R13 (survivor M44) confirm must answer exactly true: 1, 'yes', {} and a Promise of them write nothing", async () => {
  const file = seeded().desk.exportAll().file;
  for (const answer of [1, "yes", {}, [], "true"]) {
    const b = mk(); const r = await b.desk.importFile(file, { confirm: () => answer });
    assert.equal(r.written, false); assert.equal(b.storage.length, 0);
    const r2 = await b.desk.importFile(file, { confirm: () => Promise.resolve(answer) }); assert.equal(r2.written, false);
  }
});
test("R14 (survivors R2-R4, R9) order of notes on a statement: step notes follow READING order (not key order); the same slot is by created, then by id when created is equal; a card note comes before step notes", () => {
  const { desk } = mk({ now: clock(T1, T1, T1, T1, T1, T1), randomId: ids(ID(9), ID(3), ID(5), ID(4)) });
  noteWith(desk, "s1", stepOf("3", H("a")), "at 3, id 9"); noteWith(desk, "s1", stepOf("1", H("b")), "at 1, id 3");
  noteWith(desk, "s1", stepOf("3", H("a")), "at 3, id 5"); noteWith(desk, "s1", null, "card, id 4");
  const out = placed(desk.listNotes().notes, view(["s1"], { "s1|en": R(["3", "a"], ["1", "b"]) }));    /* reading order: 3 then 1 */
  assert.deepEqual(out.placed.map((p) => p.note.text), ["card, id 4", "at 3, id 5", "at 3, id 9", "at 1, id 3"]);
});
test("R15 (survivor R10) placeAnchor refuses what it cannot read: null, a non-object, no statement, a step that is not null or an object (bad-anchor)", () => {
  const v = view(["s1"], {});
  for (const a of [null, undefined, 5, "s1", {}, { statement: "" }, { statement: "s1", step: "2" }, { statement: 5, step: null }]) assert.equal(codeSync(() => placeAnchor(a, v)), "bad-anchor", JSON.stringify(a));
});
test("R16 (peer finding) every edit strictly increases updated; a clock that is ahead is used as it is (not stored + 1)", () => {
  const { desk } = mk({ now: clock(T3, T3, T3, T4), randomId: ids(ID(1)) });
  const a = desk.addNote(A("s"), "one");
  const u1 = desk.updateNote(a.id, "two").updated, u2 = desk.updateNote(a.id, "three").updated, u3 = desk.updateNote(a.id, "four").updated;
  assert.deepEqual([u1, u2, u3], ["2026-11-29T12:00:00.001Z", "2026-11-29T12:00:00.002Z", T4]);
});
test("R16b (peer finding) the ifUpdated guard sees another tab's save even when that tab's clock is equal to or behind the stored time", () => {
  for (const other of [T1, "2026-11-29T09:00:00.000Z"]) {
    const storage = new FakeStorage();
    const d1 = createDesk({ storage, now: clock(T1), randomId: ids(ID(1)) });
    const loaded = d1.addNote(A("s"), "v1").updated;
    const d2 = createDesk({ storage, now: clock(other) });
    d2.updateNote(ID(1), "other tab");
    assert.equal(codeSync(() => d1.updateNote(ID(1), "mine", { ifUpdated: loaded })), "changed", "clock " + other);
    assert.equal(d1.getNote(ID(1)).text, "other tab");
  }
});
test("R16c (peer finding, device move) a note imported from a device whose clock runs a day ahead keeps moving forward from that time with local edits, so the guard is not blind", async () => {
  const a = mk({ now: clock("2026-11-30T12:00:00.000Z"), randomId: ids(ID(1)) }); a.desk.addNote(A("s"), "from the fast clock");
  const storage = new FakeStorage(); const b = mk({ storage, now: clock(T1, T1, T1) });
  await b.desk.importFile(a.desk.exportAll().file, { confirm: () => true });
  const loaded = b.desk.getNote(ID(1)).updated;
  const edited = b.desk.updateNote(ID(1), "local edit");
  assert.equal(edited.updated, "2026-11-30T12:00:00.001Z");
  assert.equal(codeSync(() => b.desk.updateNote(ID(1), "stale tab", { ifUpdated: loaded })), "changed");
});
test("R17 (security note b) exportAll validates the clock like every other write path: a bad injected clock is bad-time", () => {
  const { desk } = mk({ now: () => "nope" });
  assert.equal(codeSync(() => desk.exportAll()), "bad-time");
});

/* ---- unreadable records: a separate download (Ariadne 41664: a record the export leaves out is a quiet loss) ---- */
test("U1 UNREADABLE_FORMAT is 'rdesk-unreadable' and differs from the export format", () => {
  assert.equal(UNREADABLE_FORMAT, "rdesk-unreadable"); assert.notEqual(UNREADABLE_FORMAT, FORMAT);
});
test("U2 exportUnreadable() gives ONE JSON text {format, v, exported, records:[{key, raw}]} with every stored note record the module cannot read, the raw string BYTE FOR BYTE, sorted by key; readable notes and foreign keys are not in it; count says how many; storage is unchanged", () => {
  const raws = { [NOTE_PREFIX + ID(7)]: "{not json", [NOTE_PREFIX + ID(3)]: JSON.stringify({ v: 2, id: ID(3) }), [NOTE_PREFIX + "short"]: "  <b>tab\tand \u2028 and 😀</b>  ", [NOTE_PREFIX + ID(9)]: "null" };
  const storage = new FakeStorage({ ...raws, other: "x", [RECENT_KEY]: "{bad recent" });
  const { desk } = mk({ storage, now: clock(T1, T2, T3) });
  desk.addNote(A("s"), "a readable note");
  const before = storage.snapshot();
  const out = desk.exportUnreadable();
  assert.equal(out.count, 4);
  const f = JSON.parse(out.file);
  assert.deepEqual(Object.keys(f).sort(), ["exported", "format", "records", "v"]);
  assert.equal(f.format, UNREADABLE_FORMAT); assert.equal(f.v, 1); assert.match(f.exported, /^\d{4}-\d\d-\d\dT/);
  assert.deepEqual(f.records.map((r) => r.key), Object.keys(raws).sort());
  for (const r of f.records) { assert.deepEqual(Object.keys(r).sort(), ["key", "raw"]); assert.equal(r.raw, raws[r.key], "byte for byte: " + r.key); }
  assert.equal(storage.snapshot(), before);
});
test("U3 with nothing unreadable it is a valid file with no records and count 0 (the page offers the download only when count is above 0)", () => {
  const { desk } = mk(); desk.addNote(A("s"), "fine");
  const out = desk.exportUnreadable();
  assert.equal(out.count, 0); assert.deepEqual(JSON.parse(out.file).records, []);
});
test("U4 the unreadable file is NOT importable: import and preview refuse it as bad-file, naming the format, and write nothing", async () => {
  const storage = new FakeStorage({ [NOTE_PREFIX + ID(7)]: "{not json" });
  const { desk } = mk({ storage });
  const file = desk.exportUnreadable().file; const before = storage.snapshot();
  let err; try { await desk.importFile(file, { confirm: () => true }); } catch (e) { err = e; }
  assert.ok(err instanceof NotesError); assert.equal(err.code, "bad-file"); assert.ok(err.message.includes(UNREADABLE_FORMAT), err.message);
  assert.equal(await code(desk.previewImport(file)), "bad-file");
  assert.equal(storage.snapshot(), before);
});
test("U5 the stored raw strings are never changed by exporting them: exportUnreadable twice gives the same records, and a later exportAll still counts them as unreadable", () => {
  const storage = new FakeStorage({ [NOTE_PREFIX + ID(7)]: "{not json" }); const { desk } = mk({ storage });
  assert.deepEqual(JSON.parse(desk.exportUnreadable().file).records, JSON.parse(desk.exportUnreadable().file).records);
  assert.equal(desk.exportAll().unreadable, 1);
});
test("U6 no storage, or a storage that throws, is storage-unavailable (never an empty file)", () => {
  assert.equal(codeSync(() => createDesk({ storage: null }).exportUnreadable()), "storage-unavailable");
  const boom = { getItem() { throw new Error("x"); }, setItem() {}, removeItem() {}, key() { throw new Error("x"); }, get length() { throw new Error("x"); } };
  assert.equal(codeSync(() => createDesk({ storage: boom }).exportUnreadable()), "storage-unavailable");
});
test("U7 (reviewer r1, narrowed after Aleph's nit) a stored value that is present but not a string (a stub or odd storage: 5, an object) is never skipped silently: the key is listed with raw null; a key whose value is ABSENT (null or undefined: another tab deleted it between the key listing and the read) is skipped in both; count equals listNotes().unreadable equals exportAll().unreadable", () => {
  const storage = new FakeStorage({ [NOTE_PREFIX + ID(1)]: 5, [NOTE_PREFIX + ID(2)]: null, [NOTE_PREFIX + ID(3)]: undefined, [NOTE_PREFIX + ID(4)]: { a: 1 } });
  const { desk } = mk({ storage });
  const out = desk.exportUnreadable(); const f = JSON.parse(out.file);
  assert.equal(out.count, 2); assert.deepEqual(f.records.map((r) => r.key), [1, 4].map((n) => NOTE_PREFIX + ID(n)));
  for (const r of f.records) assert.equal(r.raw, null, r.key);
  assert.equal(desk.listNotes().unreadable, 2); assert.equal(desk.exportAll().unreadable, 2);
});
test("U11 (Aleph's nit) a key that is listed and then deleted by another tab before it is read is not a record at all: not counted as unreadable by listNotes, exportAll or exportUnreadable, and not in the rescue file", () => {
  const storage = new FakeStorage(); const { desk } = mk({ storage });
  desk.addNote(A("s"), "kept");
  const phantom = NOTE_PREFIX + ID(9);
  const realKey = storage.key.bind(storage); Object.defineProperty(storage, "length", { get() { return storage.m.size + 1; } });
  storage.key = (i) => (i === storage.m.size ? phantom : realKey(i));      /* listed, but getItem says it is gone */
  assert.equal(desk.listNotes().unreadable, 0); assert.equal(desk.listNotes().notes.length, 1);
  assert.equal(desk.exportAll().unreadable, 0);
  const out = desk.exportUnreadable(); assert.equal(out.count, 0); assert.deepEqual(JSON.parse(out.file).records, []);
});
test("U8 (reviewer r1) each stored record is read ONCE: the readability decision and the raw string come from the same read, even if another tab changes the record between two reads", () => {
  const key = NOTE_PREFIX + ID(5); const good = JSON.stringify({ v: 1, id: ID(5), created: T1, updated: T1, anchor: { statement: "s", pin: "p", step: null }, text: "fixed meanwhile" });
  const calls = new Map();
  const storage = new FakeStorage({ [key]: "{bad" });
  const real = storage.getItem.bind(storage);
  storage.getItem = (k) => { const n = (calls.get(k) || 0) + 1; calls.set(k, n); return n === 1 ? real(k) : good; };   /* from the second read on, the record is good */
  const { desk } = mk({ storage });
  const out = desk.exportUnreadable();
  assert.equal(calls.get(key), 1, "one read per record");
  assert.deepEqual(JSON.parse(out.file).records, [{ key, raw: "{bad" }]);
  assert.equal(out.count, 1);
});
test("U9 (reviewer r1) the readability rule is the one listNotes uses, edge records included: an empty-string raw, an upper-case-hex id, and the bare prefix as a key are each counted and exported byte for byte; the three counts agree", () => {
  const raws = { [NOTE_PREFIX + ID(1)]: "", [NOTE_PREFIX + "ABCDEF" + "0".repeat(26)]: JSON.stringify({ v: 1, id: "ABCDEF" + "0".repeat(26) }), [NOTE_PREFIX]: "bare prefix", [NOTE_PREFIX + "\ud800 lone"]: "lone surrogate key" };
  const storage = new FakeStorage(raws); const { desk } = mk({ storage });
  desk.addNote(A("s"), "readable");
  const out = desk.exportUnreadable(); const f = JSON.parse(out.file);
  assert.equal(out.count, 4); assert.equal(desk.listNotes().unreadable, 4); assert.equal(desk.exportAll().unreadable, 4);
  assert.deepEqual(f.records.map((r) => r.key), Object.keys(raws).sort());
  for (const r of f.records) assert.equal(r.raw, raws[r.key], "byte for byte: " + JSON.stringify(r.key));
});
test("U10 (reviewer r1, decided) exportUnreadable validates the clock like the other export: a bad injected clock is bad-time", () => {
  const { desk } = mk({ now: () => "nope", storage: new FakeStorage({ [NOTE_PREFIX + ID(1)]: "{bad" }) });
  assert.equal(codeSync(() => desk.exportUnreadable()), "bad-time");
});


/* ---- D1 (profile part D): put-APIs, so a merged note, a recent list and a stopped place are stored exactly as the merge decided. Contract, written before the code:
   P1 putNote(record): the record is a whole note record { v:1, id (32 hex), created, updated (ISO times), anchor, text, copy_of? (32 hex) } and NOTHING else (an extra key is refused); the text rules of addNote hold (not blank, at most 20,000 characters).
      A bad record is NotesError "bad-note" before any write. It writes exactly one key NOTE_PREFIX + id with the canonical JSON text (key order v, id, created, updated, anchor, text, copy_of when present), verified (read back; a write that did not stick is storage-unavailable, a quota error storage-full).
      It never asks the clock or the id source, and it does not move `updated` forward. The same record already stored: no write. A DIFFERENT readable record under that id is replaced exactly (the caller decided). A stored record that cannot be read is never changed: NotesError "unreadable", bytes untouched. It returns a copy of the record.
   P2 putRecent(list): a list of at most RECENT_MAX entries { statement, step (null or {lang,key}), at }, no statement twice, in the order given; anything else is NotesError "bad-recent" before any write. It writes the canonical JSON text of the list under RECENT_KEY, verified; the same text already stored: no write. An empty list stores "[]".
   P3 putStopped(value): value is null, or { statement, pin, step, at } as stopped() returns it (a valid anchor and an ISO time at); anything else is NotesError "bad-stopped" before any write. null removes the key (no write when it is not there). Otherwise the canonical JSON text { statement, pin, step, at } is written, verified; the same text already stored: no write; a stored readable value is replaced; one the reader cannot read is NOT (issue 400: NotesError "unreadable", the bytes left, see privatenotes_unreadable.test.mjs).
   P4 only the one key of each put is written or removed; notes, recent, stopped and foreign keys are otherwise untouched. */
const NOTE_REC = (n = 5, extra = {}) => ({ v: 1, id: ID(n), created: T1, updated: T2, anchor: A("st-a"), text: "hello", ...extra });
const noClock = { now: () => { throw new Error("the clock must not be asked"); }, randomId: () => { throw new Error("the id source must not be asked"); } };
test("P1a putNote writes exactly one key with the canonical text and the GIVEN times, asks neither clock nor id source, and returns a copy", () => {
  const { storage, desk } = mk(noClock); const rec = NOTE_REC(5, { copy_of: ID(9) });
  const out = desk.putNote({ text: rec.text, copy_of: rec.copy_of, anchor: rec.anchor, updated: rec.updated, created: rec.created, id: rec.id, v: 1 });   /* key order scrambled on purpose */
  assert.deepEqual(out, rec); out.text = "changed"; assert.equal(desk.getNote(ID(5)).text, "hello", "a copy was returned");
  assert.equal(storage.getItem(NOTE_PREFIX + ID(5)), JSON.stringify({ v: 1, id: ID(5), created: T1, updated: T2, anchor: A("st-a"), text: "hello", copy_of: ID(9) })); assert.equal(storage.m.size, 1);
  const plain = NOTE_REC(6); desk.putNote(plain); assert.ok(!storage.getItem(NOTE_PREFIX + ID(6)).includes("copy_of")); assert.equal(desk.getNote(ID(6)).updated, T2, "updated is not moved forward");
  const step = NOTE_REC(7, { anchor: A("st-a", stepOf("2", H("a"))) }); desk.putNote(step); assert.deepEqual(desk.getNote(ID(7)).anchor, step.anchor);
});
test("P1b a bad record is NotesError bad-note before any write", () => {
  const { storage, desk } = mk(noClock); const before = storage.snapshot();
  const bad = [undefined, null, 5, "x", [], {}, { ...NOTE_REC(), v: 2 }, { ...NOTE_REC(), v: undefined }, { ...NOTE_REC(), id: "short" }, { ...NOTE_REC(), id: ID(1).toUpperCase().replace(/0/g, "A") }, { ...NOTE_REC(), created: "yesterday" }, { ...NOTE_REC(), updated: 5 },
    { ...NOTE_REC(), anchor: null }, { ...NOTE_REC(), anchor: { statement: "s" } }, { ...NOTE_REC(), text: "" }, { ...NOTE_REC(), text: "   \n" }, { ...NOTE_REC(), text: "x".repeat(20001) }, { ...NOTE_REC(), text: 5 }, { ...NOTE_REC(), extra: 1 }, { ...NOTE_REC(), copy_of: "nope" }, { ...NOTE_REC(), copy_of: null }];
  for (const b of bad) assert.equal(codeSync(() => desk.putNote(b)), "bad-note", JSON.stringify(b));
  assert.equal(storage.snapshot(), before); assert.equal(storage.writes, 0);
  assert.equal(desk.putNote(NOTE_REC(5, { text: "x".repeat(20000) })).text.length, 20000, "exactly the limit is fine");
});
test("P1c the same record writes nothing; a different readable record is replaced exactly (even with an earlier time); an unreadable record is never changed", () => {
  const { storage, desk } = mk(noClock); desk.putNote(NOTE_REC(5)); const w = storage.writes;
  desk.putNote(NOTE_REC(5)); assert.equal(storage.writes, w, "same record: no write");
  desk.putNote(NOTE_REC(5, { text: "other", updated: T1 })); assert.equal(storage.writes, w + 1); assert.deepEqual([desk.getNote(ID(5)).text, desk.getNote(ID(5)).updated], ["other", T1]);
  storage.m.set(NOTE_PREFIX + ID(6), "{not json"); assert.equal(codeSync(() => desk.putNote(NOTE_REC(6))), "unreadable"); assert.equal(storage.getItem(NOTE_PREFIX + ID(6)), "{not json");
  storage.m.set(NOTE_PREFIX + ID(7), JSON.stringify({ ...NOTE_REC(8) })); assert.equal(codeSync(() => desk.putNote(NOTE_REC(7))), "unreadable", "a record stored under another id is unreadable here");
});
test("P1d write failures: quota is storage-full, a refusing store is storage-unavailable; a write that does not stick is not-saved and the OLD BYTES come back (or the key is dropped when there were none, or when the undo is damaged too)", () => {
  { const { storage, desk } = mk(noClock); storage.failWith = quota(); storage.failWriteAfter = 0; assert.equal(codeSync(() => desk.putNote(NOTE_REC())), "storage-full"); }
  { const { storage, desk } = mk(noClock); storage.failWith = new Error("denied"); storage.failWriteAfter = 0; assert.equal(codeSync(() => desk.putNote(NOTE_REC())), "storage-unavailable"); }
  { const desk = createDesk({ storage: null, ...noClock }); assert.equal(codeSync(() => desk.putNote(NOTE_REC())), "storage-unavailable"); }
  const KEY5 = NOTE_PREFIX + ID(5);
  { const { storage, desk } = mk(noClock); desk.putNote(NOTE_REC(5)); const keep = storage.getItem(KEY5); const set = storage.setItem.bind(storage); let once = 0; storage.setItem = (k, v) => set(k, once++ === 0 ? String(v).slice(0, 10) : v);   /* only the first write is damaged: the undo works */
    assert.equal(codeSync(() => desk.putNote(NOTE_REC(5, { text: "other" }))), "not-saved"); assert.equal(storage.getItem(KEY5), keep, "the old bytes are back"); }
  { const { storage, desk } = mk(noClock); const set = storage.setItem.bind(storage); storage.setItem = (k, v) => set(k, String(v).slice(0, 10)); assert.equal(codeSync(() => desk.putNote(NOTE_REC(5))), "not-saved"); assert.equal(storage.m.has(KEY5), false, "no bytes nobody can read"); }
  { const { storage, desk } = mk(noClock); desk.putNote(NOTE_REC(5)); const set = storage.setItem.bind(storage); storage.setItem = (k, v) => set(k, String(v).slice(0, 10));    /* the undo is damaged too */
    assert.equal(codeSync(() => desk.putNote(NOTE_REC(5, { text: "other" }))), "not-saved"); assert.equal(storage.m.has(KEY5), false, "a damaged undo ends in no key"); }
  { const { storage, desk } = mk(noClock); desk.putNote(NOTE_REC(5)); const keep = storage.getItem(KEY5); storage.setItem = () => {}; assert.equal(codeSync(() => desk.putNote(NOTE_REC(5, { text: "other" }))), "not-saved"); assert.equal(storage.getItem(KEY5), keep, "a write that was ignored leaves the old record"); }
});
test("P1f putNote takes ONE snapshot of the caller's object: a getter that changes its answer, or a Proxy that throws, cannot make it write another key than the record's own id, and never leaks a non-NotesError", () => {
  const { storage, desk } = mk(noClock);
  let n = 0; const sneaky = { v: 1, get id() { n += 1; return n <= 2 ? ID(5) : "x/evil"; }, created: T1, updated: T2, anchor: A("st-a"), text: "hello" };
  let out = null, err = null; try { out = desk.putNote(sneaky); } catch (e) { err = e; }
  assert.ok(err === null || err instanceof NotesError, "only NotesError may escape");
  for (const k of storage.m.keys()) { assert.ok(k.startsWith(NOTE_PREFIX)); const id = k.slice(NOTE_PREFIX.length); assert.match(id, /^[0-9a-f]{32}$/, k); assert.equal(JSON.parse(storage.m.get(k)).id, id, "the key and the stored id agree"); }
  if (out) assert.equal(out.id, JSON.parse(storage.m.get(NOTE_PREFIX + out.id)).id);
  const boom = new Proxy({}, { ownKeys() { throw new Error("boom"); }, get() { throw new Error("boom"); }, getPrototypeOf() { throw new Error("boom"); } });
  assert.equal(codeSync(() => desk.putNote(boom)), "bad-note"); assert.equal(codeSync(() => desk.putRecent([boom])), "bad-recent"); assert.equal(codeSync(() => desk.putStopped(boom)), "bad-stopped");
  assert.equal(codeSync(() => desk.putRecent(new Proxy([], { get() { throw new Error("boom"); } }))), "bad-recent");
});
test("P2 putRecent: at most 20 distinct statements, exact text, empty list is [], the same text writes nothing, a bad list is bad-recent before any write", () => {
  const { storage, desk } = mk(noClock); const e = (n, extra = {}) => ({ statement: "st-" + n, step: null, at: T1, ...extra });
  const list = [e("a"), e("b", { step: { lang: "en", key: "2" } }), e("c", { at: T2 })];
  assert.deepEqual(desk.putRecent(list), list); assert.equal(storage.getItem(RECENT_KEY), JSON.stringify(list)); assert.deepEqual(desk.recent(), list);
  const w = storage.writes; desk.putRecent(list); assert.equal(storage.writes, w, "same text: no write");
  desk.putRecent([]); assert.equal(storage.getItem(RECENT_KEY), "[]"); assert.deepEqual(desk.recent(), []);
  assert.equal(desk.putRecent(Array.from({ length: 20 }, (_, i) => e("n" + i))).length, 20);
  const before = storage.snapshot(), writes = storage.writes;
  for (const bad of [undefined, null, 5, "x", {}, Array.from({ length: 21 }, (_, i) => e("n" + i)), [e("a"), e("a")], [{ statement: "s" }], [{ statement: 5, step: null, at: T1 }], [e("a", { at: "yesterday" })], [e("a", { step: { lang: "en" } })], [e("a", { extra: 1 })], [5]])
    assert.equal(codeSync(() => desk.putRecent(bad)), "bad-recent", JSON.stringify(bad));
  assert.equal(storage.snapshot(), before); assert.equal(storage.writes, writes);
});
test("P3 putStopped: exact text, null removes (and writes nothing when there is none), a bad value is bad-stopped before any write, garbage already there is refused and left", () => {
  const { storage, desk } = mk(noClock); const v = { statement: "st-a", pin: "pin1", step: null, at: T1 };
  assert.deepEqual(desk.putStopped(v), v); assert.equal(storage.getItem(STOPPED_KEY), JSON.stringify(v)); assert.deepEqual(desk.stopped(), v);
  const w = storage.writes; desk.putStopped(v); assert.equal(storage.writes, w);
  const withStep = { statement: "st-a", pin: "pin1", step: stepOf("2", H("a")), at: T2 }; desk.putStopped(withStep); assert.deepEqual(desk.stopped(), withStep);
  desk.putStopped(null); assert.equal(storage.getItem(STOPPED_KEY), null); assert.equal(desk.stopped(), null); const w2 = storage.writes; desk.putStopped(null); assert.equal(storage.writes, w2);
  storage.m.set(STOPPED_KEY, "{garbage"); assert.equal(codeSync(() => desk.putStopped(v)), "unreadable"); assert.equal(storage.getItem(STOPPED_KEY), "{garbage"); assert.equal(desk.stopped(), null);
  storage.m.set(STOPPED_KEY, JSON.stringify(v)); desk.putStopped(v); assert.deepEqual(desk.stopped(), v);
  const before = storage.snapshot(), writes = storage.writes;
  for (const bad of [undefined, 5, "x", [], {}, { ...v, at: "yesterday" }, { ...v, statement: 5 }, { ...v, pin: undefined }, { ...v, extra: 1 }, { ...v, step: { lang: "en" } }]) assert.equal(codeSync(() => desk.putStopped(bad)), "bad-stopped", JSON.stringify(bad));
  assert.equal(storage.snapshot(), before); assert.equal(storage.writes, writes);
});
test("P4 each put touches only its own key", () => {
  const { storage, desk } = mk(noClock); for (const [k, x] of [["rdesk.v1.mark.x", "m"], ["rdesk.v1.bm.x", "b"], ["foreign", "f"], [NOTE_PREFIX + ID(1), JSON.stringify(NOTE_REC(1))]]) storage.m.set(k, x);
  const before = new Map(storage.m);
  desk.putNote(NOTE_REC(5)); desk.putRecent([{ statement: "s", step: null, at: T1 }]); desk.putStopped({ statement: "s", pin: "p", step: null, at: T1 });
  const added = [...storage.m.keys()].filter((k) => !before.has(k)).sort(); assert.deepEqual(added, [NOTE_PREFIX + ID(5), RECENT_KEY, STOPPED_KEY].sort());
  for (const [k, x] of before) assert.equal(storage.m.get(k), x, k);
});
test("P2b P3b putRecent and putStopped are verified writes with an undo: a refusing store is storage-unavailable, quota is storage-full, a write that does not stick is not-saved and the old bytes come back (no key when there were none); putStopped(null) is verified too", () => {
  const rec = [{ statement: "s", step: null, at: T1 }], rec2 = [{ statement: "t", step: null, at: T2 }], stop = { statement: "s", pin: "p", step: null, at: T1 }, stop2 = { statement: "t", pin: "p", step: null, at: T2 };
  for (const [name, call, call2, key] of [["recent", (d) => d.putRecent(rec), (d) => d.putRecent(rec2), RECENT_KEY], ["stopped", (d) => d.putStopped(stop), (d) => d.putStopped(stop2), STOPPED_KEY]]) {
    { const { storage, desk } = mk(noClock); storage.failWith = quota(); storage.failWriteAfter = 0; assert.equal(codeSync(() => call(desk)), "storage-full", name); }
    { const { storage, desk } = mk(noClock); storage.failWith = new Error("denied"); storage.failWriteAfter = 0; assert.equal(codeSync(() => call(desk)), "storage-unavailable", name); }
    { const desk = createDesk({ storage: null, ...noClock }); assert.equal(codeSync(() => call(desk)), "storage-unavailable", name); }
    { const { storage, desk } = mk(noClock); const set = storage.setItem.bind(storage); storage.setItem = (k, v) => set(k, String(v).slice(0, 5)); assert.equal(codeSync(() => call(desk)), "not-saved", name); assert.equal(storage.m.has(key), false, name + ": no bytes left"); }
    { const { storage, desk } = mk(noClock); call(desk); const keep = storage.getItem(key); const set = storage.setItem.bind(storage); let once = 0; storage.setItem = (k, v) => set(k, once++ === 0 ? String(v).slice(0, 5) : v);
      assert.equal(codeSync(() => call2(desk)), "not-saved", name); assert.equal(storage.getItem(key), keep, name + ": the old bytes are back"); }
    { const { storage, desk } = mk(noClock); call(desk); const keep = storage.getItem(key); storage.setItem = () => {}; assert.equal(codeSync(() => call2(desk)), "not-saved", name); assert.equal(storage.getItem(key), keep, name + ": an ignored write leaves the old value"); }
  }
  { const { storage, desk } = mk(noClock); desk.putStopped(stop); storage.removeItem = () => {}; assert.equal(codeSync(() => desk.putStopped(null)), "not-saved", "a removal that did not happen is reported"); assert.ok(storage.m.has(STOPPED_KEY)); }
  { const { storage, desk } = mk(noClock); desk.putStopped(stop); assert.equal(desk.putStopped(null), null); assert.equal(storage.m.has(STOPPED_KEY), false); }
});
