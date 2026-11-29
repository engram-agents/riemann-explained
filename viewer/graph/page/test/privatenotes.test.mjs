/* privatenotes.js: the contract of the reader's private notes, written BEFORE the module (Kepler's brief, Square 41554, items a-h).
   Run: node --test viewer/graph/page/test/privatenotes.test.mjs
   Nothing here touches a real browser, a network or a clock: storage is a fake Storage, the clock is injected, and every network door is trapped.
   Made-up pins and ids throughout. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { MAX_NOTE_CHARS, FORMAT, FORMAT_VERSION, NotesError, createNotes, browserStorage } from "../privatenotes.js";

/* ---- helpers ---- */
class FakeStorage {
  constructor(seed = {}) { this.m = new Map(Object.entries(seed)); this.writes = 0; this.failWriteAfter = Infinity; this.failWith = null; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) {
    if (this.writes >= this.failWriteAfter) throw this.failWith || quota();
    this.writes += 1; this.m.set(k, String(v));
  }
  removeItem(k) { this.m.delete(k); }
  snapshot() { return JSON.stringify([...this.m.entries()]); }
}
function quota() { const e = new Error("quota"); e.name = "QuotaExceededError"; return e; }
function clock(...times) { let i = 0; return () => times[Math.min(i++, times.length - 1)]; }
const T1 = "2026-11-29T10:00:00.000Z", T2 = "2026-11-29T11:00:00.000Z", T3 = "2026-11-29T12:00:00.000Z";
const K = (pin, id, step) => ({ pin, id, step });
const mk = (storage = new FakeStorage(), now = clock(T1, T2, T3)) => ({ storage, notes: createNotes({ storage, now }) });
async function code(p) {
  try { await p; } catch (e) { assert.ok(e instanceof NotesError, "not a NotesError: " + e); assert.equal(typeof e.message, "string"); assert.ok(e.message.length > 0); return e.code; }
  return "no error";
}
function codeSync(f) { try { f(); } catch (e) { assert.ok(e instanceof NotesError, "not a NotesError: " + e); assert.ok(e.message.length > 0); return e.code; } return "no error"; }

/* ---- (a) the key: edition pin + statement id + step (a number, or none for the statement itself) ---- */
test("N1 a saved note is read back; a missing one reads as null", () => {
  const { notes } = mk();
  notes.save(K("ed1", "s-a", 3), "hello");
  const n = notes.read(K("ed1", "s-a", 3));
  assert.deepEqual([n.pin, n.id, n.step, n.text], ["ed1", "s-a", 3, "hello"]);
  assert.equal(notes.read(K("ed1", "s-a", 4)), null);
});

test("N2 each part of the key separates notes: pin, id, step; and 'none' is not step 0", () => {
  const { notes } = mk(new FakeStorage(), clock(T1));
  const keys = [K("ed1", "s-a", 1), K("ed2", "s-a", 1), K("ed1", "s-b", 1), K("ed1", "s-a", 2), K("ed1", "s-a", null), K("ed1", "s-a", 0)];
  keys.forEach((k, i) => notes.save(k, "note " + i));
  keys.forEach((k, i) => assert.equal(notes.read(k).text, "note " + i));
  assert.equal(notes.list().length, 6);
  assert.equal(notes.read(K("ed1", "s-a", undefined)).text, "note 4", "undefined step is the statement itself, same as null");
  assert.equal(notes.read(K("ed1", "s-a", null)).step, null);
});

test("N3 a pin or id that contains the separators other designs use (colon, slash, hyphen, JSON) cannot collide", () => {
  const { notes } = mk(new FakeStorage(), clock(T1));
  notes.save(K("a:b", "c", 1), "x"); notes.save(K("a", "b:c", 1), "y"); notes.save(K('a","b', "c", 1), "z");
  assert.equal(notes.read(K("a:b", "c", 1)).text, "x");
  assert.equal(notes.read(K("a", "b:c", 1)).text, "y");
  assert.equal(notes.read(K('a","b', "c", 1)).text, "z");
  assert.equal(notes.list().length, 3);
});

test("N4 a bad key is refused by name (bad-key) and nothing is written", () => {
  const { storage, notes } = mk();
  const bad = [K("", "s", 1), K("ed", "", 1), K(5, "s", 1), K("ed", 7, 1), K("ed", "s", -1), K("ed", "s", 1.5), K("ed", "s", "1"), K("ed", "s", NaN), K("ed", "s", Infinity), null, undefined, {}];
  for (const k of bad) {
    assert.equal(codeSync(() => notes.save(k, "t")), "bad-key", JSON.stringify(k));
    assert.equal(codeSync(() => notes.read(k)), "bad-key");
    assert.equal(codeSync(() => notes.remove(k)), "bad-key");
  }
  assert.equal(storage.length, 0);
});

/* ---- (b) save, read, list all, delete; a second save replaces and keeps the first-written time ---- */
test("N5 a second save to the same key replaces the text and keeps the first-written time; updated moves", () => {
  const { notes } = mk(new FakeStorage(), clock(T1, T2, T3));
  const a = notes.save(K("ed1", "s", null), "first");
  assert.deepEqual([a.created, a.updated], [T1, T1]);
  const b = notes.save(K("ed1", "s", null), "second");
  assert.deepEqual([b.text, b.created, b.updated], ["second", T1, T2]);
  const r = notes.read(K("ed1", "s", null));
  assert.deepEqual([r.text, r.created, r.updated], ["second", T1, T2]);
  assert.equal(notes.list().length, 1);
});

test("N6 remove deletes one note and says whether there was one; the others stay", () => {
  const { notes } = mk(new FakeStorage(), clock(T1));
  notes.save(K("e", "a", 1), "x"); notes.save(K("e", "b", 1), "y");
  assert.equal(notes.remove(K("e", "a", 1)), true);
  assert.equal(notes.remove(K("e", "a", 1)), false);
  assert.equal(notes.read(K("e", "a", 1)), null);
  assert.equal(notes.read(K("e", "b", 1)).text, "y");
  assert.deepEqual(notes.list().map((n) => n.id), ["b"]);
});

test("N7 list returns every note in one fixed order (pin, id, then the statement itself before its steps by number), whatever the save order", () => {
  const { notes } = mk(new FakeStorage(), clock(T1));
  [K("e2", "a", 1), K("e1", "b", 2), K("e1", "b", null), K("e1", "a", 10), K("e1", "a", 2), K("e1", "b", 1)].forEach((k) => notes.save(k, "t"));
  assert.deepEqual(notes.list().map((n) => [n.pin, n.id, n.step]),
    [["e1", "a", 2], ["e1", "a", 10], ["e1", "b", null], ["e1", "b", 1], ["e1", "b", 2], ["e2", "a", 1]]);
});

test("N8 notes survive a new notes object on the same storage (it is the storage that holds them)", () => {
  const storage = new FakeStorage();
  createNotes({ storage, now: clock(T1) }).save(K("e", "a", 1), "kept");
  assert.equal(createNotes({ storage }).read(K("e", "a", 1)).text, "kept");
});

test("N9 what read and list return is a copy: changing it does not change the stored note", () => {
  const { notes } = mk();
  notes.save(K("e", "a", 1), "orig");
  const r = notes.read(K("e", "a", 1)); r.text = "changed";
  notes.list()[0].text = "changed";
  assert.equal(notes.read(K("e", "a", 1)).text, "orig");
});

test("N10 the module touches only its own records: foreign keys are never listed, changed or removed", () => {
  const storage = new FakeStorage({ other: "x", "lean-store": "1", "rnotes": "bare" });
  const before = storage.snapshot();
  const { notes } = mk(storage);
  assert.deepEqual(notes.list(), []);
  notes.save(K("e", "a", 1), "mine");
  notes.remove(K("e", "a", 1));
  assert.equal(storage.snapshot(), before);
});

/* ---- (c) browser storage only: no network call anywhere ---- */
test("N11 no network door is opened by any operation (fetch, XMLHttpRequest, sendBeacon, WebSocket, EventSource, Image, Worker are trapped)", async () => {
  const hit = [];
  const names = ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "Image", "Worker", "SharedWorker", "Request"];
  const saved = new Map(names.map((n) => [n, Object.getOwnPropertyDescriptor(globalThis, n)]));
  const nav = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  try {
    for (const n of names) Object.defineProperty(globalThis, n, { configurable: true, writable: true, value: function () { hit.push(n); throw new Error("network: " + n); } });
    Object.defineProperty(globalThis, "navigator", { configurable: true, value: { sendBeacon() { hit.push("sendBeacon"); return false; } } });
    const { notes } = mk(new FakeStorage(), clock(T1));
    notes.save(K("e", "a", 1), "t"); notes.save(K("e", "a", 1), "t2"); notes.read(K("e", "a", 1)); notes.list({ isKnown: () => false });
    const file = notes.exportAll().file;
    await notes.importFile(file, { confirmReplace: () => true });
    notes.remove(K("e", "a", 1));
    browserStorage({ localStorage: new FakeStorage() });
  } finally {
    for (const [n, d] of saved) { if (d) Object.defineProperty(globalThis, n, d); else delete globalThis[n]; }
    if (nav) Object.defineProperty(globalThis, "navigator", nav);
  }
  assert.deepEqual(hit, []);
});

test("N12 the source names no network door and no global storage: it takes its storage as an argument", () => {
  const src = readFileSync(fileURLToPath(new URL("../privatenotes.js", import.meta.url)), "utf8");
  const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const word of ["fetch", "XMLHttpRequest", "sendBeacon", "WebSocket", "EventSource", "importScripts", "import(", "document.", "indexedDB", "cookie", "postMessage", "BroadcastChannel", "Worker"]) {
    assert.ok(!code.includes(word), "the module must not mention " + word);
  }
  assert.ok(!/\b(localStorage|sessionStorage)\b/.test(code.replace(/\bwin(dow)?\.localStorage\b/g, "")), "only the one browserStorage(win) helper may read win.localStorage");
});

/* ---- (d) exactly as typed, never interpreted as markup ---- */
const TRICKY = [
  `<script>alert("x")</script> & <b>bold</b> 'single' "double" &amp; &lt;`,
  "line one\nline two\r\nline three\n\n\ttabbed   spaces   ",
  "  leading and trailing  ",
  "emoji 😀 and astral 𝔸 and combining é (e + U+0301) and CJK 中文 and RTL עברית",
  "back\\slash and ${template} and `ticks` and {{braces}} and %s %d",
  "</textarea></div><img src=x onerror=1>",
  "a\u0000b c d﻿e",
];
test("N13 the text comes back exactly as saved, character for character, for every tricky string", () => {
  const { notes } = mk(new FakeStorage(), clock(T1));
  TRICKY.forEach((t, i) => { notes.save(K("e", "a", i), t); });
  TRICKY.forEach((t, i) => { assert.equal(notes.read(K("e", "a", i)).text, t); assert.equal(notes.list()[i].text, t); });
});

test("N14 the tricky strings also survive export then import into empty storage, byte for byte", async () => {
  const a = mk(new FakeStorage(), clock(T1));
  TRICKY.forEach((t, i) => a.notes.save(K("e", "a", i), t));
  const b = mk(new FakeStorage(), clock(T2));
  await b.notes.importFile(a.notes.exportAll().file);
  TRICKY.forEach((t, i) => assert.equal(b.notes.read(K("e", "a", i)).text, t));
});

/* ---- (e) a size limit: refused with a message, never cut ---- */
test("N15 the limit is 10,000 characters, counted as code points (one emoji is one)", () => {
  assert.equal(MAX_NOTE_CHARS, 10000);
});
test("N16 a note of exactly the limit is kept whole; one more is refused as too-long, by name, with the limit in the message", () => {
  const { notes } = mk(new FakeStorage(), clock(T1));
  const ok = "x".repeat(MAX_NOTE_CHARS);
  assert.equal(notes.save(K("e", "a", 1), ok).text.length, MAX_NOTE_CHARS);
  assert.equal(notes.read(K("e", "a", 1)).text, ok);
  let err;
  try { notes.save(K("e", "a", 2), ok + "y"); } catch (e) { err = e; }
  assert.ok(err instanceof NotesError); assert.equal(err.code, "too-long");
  assert.ok(err.message.includes("10000") || err.message.includes("10,000"), err.message);
  assert.equal(notes.read(K("e", "a", 2)), null, "nothing was written, nothing cut");
});
test("N17 code points, not UTF-16 units: 10,000 astral characters fit; 10,001 do not", () => {
  const { notes } = mk(new FakeStorage(), clock(T1));
  assert.equal(Array.from(notes.save(K("e", "a", 1), "😀".repeat(10000)).text).length, 10000);
  assert.equal(codeSync(() => notes.save(K("e", "a", 2), "😀".repeat(10001))), "too-long");
});
test("N18 a refused replace leaves the old note exactly as it was (text, created, updated)", () => {
  const { notes } = mk(new FakeStorage(), clock(T1, T2));
  notes.save(K("e", "a", 1), "old");
  const before = notes.read(K("e", "a", 1));
  assert.equal(codeSync(() => notes.save(K("e", "a", 1), "z".repeat(MAX_NOTE_CHARS + 1))), "too-long");
  assert.deepEqual(notes.read(K("e", "a", 1)), before);
});
test("N19 an empty note (or one of only spaces and line breaks) is refused as empty; the way to remove a note is remove", () => {
  const { notes } = mk();
  for (const t of ["", " ", "\n\n", " \t\r\n "]) assert.equal(codeSync(() => notes.save(K("e", "a", 1), t)), "empty");
  assert.equal(codeSync(() => notes.save(K("e", "a", 1), undefined)), "bad-text");
  assert.equal(codeSync(() => notes.save(K("e", "a", 1), 5)), "bad-text");
  assert.equal(codeSync(() => notes.save(K("e", "a", 1), null)), "bad-text");
  assert.equal(notes.list().length, 0);
});

/* ---- (f) storage unavailable or full: a stated error, never a silent loss ---- */
test("N20 no storage at all (null, as in a private window) is storage-unavailable on EVERY operation, reads and lists included", async () => {
  const notes = createNotes({ storage: null });
  assert.equal(codeSync(() => notes.save(K("e", "a", 1), "t")), "storage-unavailable");
  assert.equal(codeSync(() => notes.read(K("e", "a", 1))), "storage-unavailable");
  assert.equal(codeSync(() => notes.list()), "storage-unavailable");
  assert.equal(codeSync(() => notes.remove(K("e", "a", 1))), "storage-unavailable");
  assert.equal(codeSync(() => notes.exportAll()), "storage-unavailable");
  assert.equal(await code(notes.importFile("{}")), "storage-unavailable");
});
test("N21 a storage whose calls throw (SecurityError) is storage-unavailable, not an empty list", () => {
  const boom = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("denied"); }, removeItem() { throw new Error("denied"); }, key() { throw new Error("denied"); }, get length() { throw new Error("denied"); } };
  const notes = createNotes({ storage: boom });
  assert.equal(codeSync(() => notes.save(K("e", "a", 1), "t")), "storage-unavailable");
  assert.equal(codeSync(() => notes.read(K("e", "a", 1))), "storage-unavailable");
  assert.equal(codeSync(() => notes.list()), "storage-unavailable");
});
test("N22 browserStorage(win): the window's localStorage, or null when asking for it throws or it is missing; never throws itself", () => {
  const s = new FakeStorage();
  assert.equal(browserStorage({ localStorage: s }), s);
  assert.equal(browserStorage({ get localStorage() { throw new Error("SecurityError"); } }), null);
  assert.equal(browserStorage({}), null);
  assert.equal(browserStorage(null), null);
  assert.equal(browserStorage(undefined), null);
});
test("N23 storage full on save is storage-full, and the old note under that key is exactly as it was", () => {
  const storage = new FakeStorage();
  const { notes } = mk(storage, clock(T1, T2));
  notes.save(K("e", "a", 1), "old");
  const before = storage.snapshot();
  storage.failWriteAfter = storage.writes;
  assert.equal(codeSync(() => notes.save(K("e", "a", 1), "new")), "storage-full");
  assert.equal(storage.snapshot(), before);
  assert.equal(notes.read(K("e", "a", 1)).text, "old");
});
test("N24 a storage that refuses a write with some other error is storage-unavailable (a stated error), and nothing half-written is left", () => {
  const storage = new FakeStorage(); storage.failWriteAfter = 0; storage.failWith = new Error("weird");
  const { notes } = mk(storage);
  assert.equal(codeSync(() => notes.save(K("e", "a", 1), "t")), "storage-unavailable");
  assert.equal(storage.length, 0);
});
test("N25 the quota error is recognised by its name or by the legacy code 22 / 1014 (Safari, Firefox)", () => {
  for (const mkerr of [() => Object.assign(new Error("q"), { name: "QuotaExceededError" }), () => Object.assign(new Error("q"), { code: 22 }), () => Object.assign(new Error("q"), { name: "NS_ERROR_DOM_QUOTA_REACHED", code: 1014 })]) {
    const storage = new FakeStorage(); storage.failWriteAfter = 0; storage.failWith = mkerr();
    assert.equal(codeSync(() => mk(storage).notes.save(K("e", "a", 1), "t")), "storage-full");
  }
});
test("N26 a stored record that cannot be read is listed as unreadable with its raw text: not dropped, not deleted, not turned into an empty note", () => {
  const storage = new FakeStorage();
  const { notes } = mk(storage, clock(T1));
  notes.save(K("e", "a", 1), "good");
  const rawKey = [...storage.m.keys()][0];
  storage.m.set(rawKey + "x", "{not json");
  const items = notes.list();
  assert.equal(items.length, 2);
  const bad = items.find((n) => n.unreadable);
  assert.ok(bad && bad.raw === "{not json");
  assert.equal(storage.getItem(rawKey + "x"), "{not json");
  assert.equal(notes.read(K("e", "a", 1)).text, "good");
});

/* ---- (g) export: one file, every note, a format version; import restores, refuses by name, asks before replacing ---- */
const seeded = () => {
  const a = mk(new FakeStorage(), clock(T1, T2, T3));
  a.notes.save(K("ed1", "s-a", null), "statement note");
  a.notes.save(K("ed1", "s-a", 2), "step note");
  a.notes.save(K("ed2", "s-b", 1), "other edition");
  return a;
};
test("N27 export is ONE JSON text carrying the format name, the version, and every note with its times", () => {
  const out = seeded().notes.exportAll();
  assert.equal(out.count, 3); assert.equal(out.unreadable, 0);
  const f = JSON.parse(out.file);
  assert.equal(f.format, FORMAT); assert.equal(f.version, FORMAT_VERSION); assert.equal(FORMAT_VERSION, 1);
  assert.equal(typeof FORMAT, "string"); assert.ok(FORMAT.length > 0);
  assert.equal(f.notes.length, 3);
  assert.deepEqual(Object.keys(f.notes[0]).sort(), ["created", "id", "pin", "step", "text", "updated"]);
  assert.deepEqual(f.notes.map((n) => [n.pin, n.id, n.step]), [["ed1", "s-a", null], ["ed1", "s-a", 2], ["ed2", "s-b", 1]]);
});
test("N28 export of no notes is a valid file with zero notes (and still imports)", async () => {
  const a = mk();
  const out = a.notes.exportAll();
  assert.equal(JSON.parse(out.file).notes.length, 0);
  assert.deepEqual(await mk().notes.importFile(out.file), { added: 0, replaced: 0, kept: 0, unchanged: 0 });
});
test("N29 import into empty storage restores every note, with its created and updated times", async () => {
  const a = seeded();
  const b = mk();
  const r = await b.notes.importFile(a.notes.exportAll().file);
  assert.deepEqual(r, { added: 3, replaced: 0, kept: 0, unchanged: 0 });
  assert.deepEqual(b.notes.list(), a.notes.list());
});
test("N30 importing the same file again changes nothing and asks nothing (every note is unchanged)", async () => {
  const a = seeded();
  const file = a.notes.exportAll().file;
  let asked = 0;
  const r = await a.notes.importFile(file, { confirmReplace: () => { asked += 1; return true; } });
  assert.equal(asked, 0); assert.deepEqual(r, { added: 0, replaced: 0, kept: 0, unchanged: 3 });
});
const conflict = async (answer) => {
  const a = seeded();
  const file = a.notes.exportAll().file;
  const b = mk(new FakeStorage(), clock(T3));
  b.notes.save(K("ed1", "s-a", 2), "my newer text");
  const asked = [];
  const r = await b.notes.importFile(file, { confirmReplace: (existing, incoming) => { asked.push([existing.text, incoming.text, existing.pin, existing.id, existing.step]); return answer; } });
  return { b, asked, r };
};
test("N31 a note that exists with different text is asked about: the page gets the existing and the incoming note; yes replaces it", async () => {
  const { b, asked, r } = await conflict(true);
  assert.deepEqual(asked, [["my newer text", "step note", "ed1", "s-a", 2]]);
  assert.deepEqual(r, { added: 2, replaced: 1, kept: 0, unchanged: 0 });
  assert.equal(b.notes.read(K("ed1", "s-a", 2)).text, "step note");
});
test("N32 no keeps the existing note untouched and the rest of the file still comes in", async () => {
  const { b, r } = await conflict(false);
  assert.deepEqual(r, { added: 2, replaced: 0, kept: 1, unchanged: 0 });
  assert.equal(b.notes.read(K("ed1", "s-a", 2)).text, "my newer text");
  assert.equal(b.notes.read(K("ed2", "s-b", 1)).text, "other edition");
});
test("N33 with no confirm function given, an existing note is never replaced (the safe answer is no)", async () => {
  const a = seeded(); const file = a.notes.exportAll().file;
  const b = mk(new FakeStorage(), clock(T3)); b.notes.save(K("ed1", "s-a", 2), "mine");
  const r = await b.notes.importFile(file);
  assert.equal(r.kept, 1); assert.equal(b.notes.read(K("ed1", "s-a", 2)).text, "mine");
});
test("N34 the confirm function may be async (the page's own dialog)", async () => {
  const a = seeded(); const file = a.notes.exportAll().file;
  const b = mk(new FakeStorage(), clock(T3)); b.notes.save(K("ed1", "s-a", 2), "mine");
  const r = await b.notes.importFile(file, { confirmReplace: () => new Promise((res) => setTimeout(() => res(true), 5)) });
  assert.equal(r.replaced, 1); assert.equal(b.notes.read(K("ed1", "s-a", 2)).text, "step note");
});
test("N35 a replaced note takes the incoming times too (it is that note, as exported)", async () => {
  const { b } = await conflict(true);
  const n = b.notes.read(K("ed1", "s-a", 2));
  assert.deepEqual([n.created, n.updated], [T1, T1]);
});

const goodFile = () => JSON.parse(seeded().notes.exportAll().file);
const refuse = async (mutate, expectCode, expectInMessage) => {
  const f = goodFile(); const text = mutate(f);
  const storage = new FakeStorage({ keep: "me" });
  const { notes } = mk(storage, clock(T3));
  notes.save(K("zz", "zz", 1), "pre-existing");
  const before = storage.snapshot();
  let err;
  try { await notes.importFile(typeof text === "string" ? text : JSON.stringify(f), { confirmReplace: () => true }); } catch (e) { err = e; }
  assert.ok(err instanceof NotesError, "no NotesError: " + err);
  assert.equal(err.code, expectCode);
  if (expectInMessage) assert.ok(err.message.includes(expectInMessage), err.message);
  assert.equal(storage.snapshot(), before, "a refused file writes nothing");
};
test("N36 a file of another version is refused as wrong-version, naming the version it found", async () => {
  await refuse((f) => { f.version = 2; }, "wrong-version", "2");
  await refuse((f) => { f.version = "1"; }, "wrong-version");
  await refuse((f) => { delete f.version; }, "wrong-version");
});
test("N37 a file that is not JSON, or not this format, is refused as bad-file", async () => {
  await refuse(() => "{not json", "bad-file");
  await refuse(() => "", "bad-file");
  await refuse(() => "[1,2]", "bad-file");
  await refuse(() => "null", "bad-file");
  await refuse((f) => { f.format = "something-else"; }, "bad-file");
  await refuse((f) => { delete f.format; }, "bad-file");
});
test("N38 a file of the right version with a wrong shape is refused as bad-shape, naming the note's position; nothing is imported (all or none)", async () => {
  await refuse((f) => { f.notes = {}; }, "bad-shape");
  await refuse((f) => { delete f.notes; }, "bad-shape");
  await refuse((f) => { delete f.notes[1].text; }, "bad-shape", "2");
  await refuse((f) => { f.notes[2].text = 5; }, "bad-shape", "3");
  await refuse((f) => { f.notes[0].step = "1"; }, "bad-shape", "1");
  await refuse((f) => { f.notes[0].step = -2; }, "bad-shape");
  await refuse((f) => { f.notes[1].pin = ""; }, "bad-shape");
  await refuse((f) => { f.notes[1].created = 12; }, "bad-shape");
  await refuse((f) => { f.notes[1].updated = "not a time"; }, "bad-shape");
  await refuse((f) => { f.notes[2] = null; }, "bad-shape", "3");
  await refuse((f) => { f.notes.push({ ...f.notes[0] }); }, "bad-shape", "4");
});
test("N39 a note in the file that is empty or over the limit is refused by name (empty / too-long), and the whole file is not imported", async () => {
  await refuse((f) => { f.notes[1].text = ""; }, "empty", "2");
  await refuse((f) => { f.notes[2].text = "q".repeat(MAX_NOTE_CHARS + 1); }, "too-long", "3");
});
test("N40 unknown extra fields in a note are ignored, not stored and not an error", async () => {
  const f = goodFile(); f.notes[0].extra = "x"; f.generator = "someone";
  const b = mk();
  await b.notes.importFile(JSON.stringify(f));
  assert.deepEqual(Object.keys(b.notes.list()[0]).filter((k) => k === "extra"), []);
});
test("N41 storage full in the middle of an import: storage-full, and storage is exactly as it was before the import began", async () => {
  const a = seeded(); const file = a.notes.exportAll().file;
  const storage = new FakeStorage();
  const { notes } = mk(storage, clock(T3));
  notes.save(K("ed1", "s-a", 2), "mine");
  const before = storage.snapshot();
  storage.failWriteAfter = storage.writes + 1;
  assert.equal(await code(notes.importFile(file, { confirmReplace: () => true })), "storage-full");
  assert.equal(storage.snapshot(), before);
});
test("N42 an export is not changed by an import that is refused, and import never invents a note not in the file", async () => {
  const a = seeded(); const before = a.notes.exportAll().file;
  try { await a.notes.importFile("{not json"); } catch (e) { /* named in N37 */ }
  assert.equal(a.notes.exportAll().file, before);
});
test("N43 export counts notes it could not read: those are not in the file, and the count is stated (never silently left out)", () => {
  const a = seeded();
  const rawKey = [...a.storage.m.keys()][0];
  a.storage.m.set(rawKey + "x", "{not json");
  const out = a.notes.exportAll();
  assert.equal(out.count, 3); assert.equal(out.unreadable, 1);
});

/* ---- (h) a note whose statement no longer exists is listed as orphaned, not dropped ---- */
test("N44 list with isKnown(pin, id) marks a note orphaned when its statement is not known, and keeps it", () => {
  const { notes } = mk(new FakeStorage(), clock(T1));
  notes.save(K("ed1", "s-a", 1), "live"); notes.save(K("ed1", "s-gone", 1), "orphan"); notes.save(K("ed-old", "s-a", null), "old edition");
  const known = (pin, id) => pin === "ed1" && id === "s-a";
  const items = notes.list({ isKnown: known });
  assert.equal(items.length, 3);
  assert.deepEqual(items.map((n) => [n.id, n.orphaned]).sort(), [["s-a", false], ["s-a", true], ["s-gone", true]].sort());
  assert.equal(items.find((n) => n.pin === "ed-old").orphaned, true, "a whole old edition is orphaned, not dropped");
});
test("N45 without isKnown nothing is called orphaned (the page has not said what exists)", () => {
  const { notes } = mk(new FakeStorage(), clock(T1));
  notes.save(K("e", "a", 1), "t");
  assert.equal(notes.list()[0].orphaned, false);
});
test("N46 an orphaned note can still be read, replaced, removed and exported; isKnown is asked once per note and may not change a note", () => {
  const { notes } = mk(new FakeStorage(), clock(T1, T2));
  notes.save(K("e", "gone", 1), "orphan");
  let calls = 0;
  notes.list({ isKnown: () => { calls += 1; return false; } });
  assert.equal(calls, 1);
  assert.equal(notes.read(K("e", "gone", 1)).text, "orphan");
  assert.equal(notes.exportAll().count, 1);
  notes.save(K("e", "gone", 1), "edited");
  assert.equal(notes.remove(K("e", "gone", 1)), true);
});
test("N47 a throwing isKnown does not lose notes: the list still returns every note (orphaned unknown is false)", () => {
  const { notes } = mk(new FakeStorage(), clock(T1));
  notes.save(K("e", "a", 1), "t");
  const items = notes.list({ isKnown: () => { throw new Error("page bug"); } });
  assert.equal(items.length, 1); assert.equal(items[0].orphaned, false);
});
