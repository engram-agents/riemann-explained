/* privatenotes.js: a stored recent list or stopped place that the reader rejects is UNREADABLE, not absent, and no write replaces it (issue 400). Written BEFORE the code (contract-first).
   It is the rule putNote already keeps for a stored note ("left as it was", code "unreadable") and listNotes counts.
   CONTRACT
     S1  recentState() / stoppedState() -> { state: "none" } | { state: "unreadable" } | { state: "ok", recent | stopped }. none: no stored value. unreadable: a value is stored and the reader rejects it
         (not JSON, wrong type, a time that is not spelled with Z, a step of another shape, ONE bad entry among good ones: the whole list is then unreadable, as recent() already treated it as empty). ok: what recent() / stopped() answer.
         The result never carries the stored text. Storage that cannot be read throws storage-unavailable. They never write. They are on the desk object.
     S2  recent() and stopped() answer exactly as before: [] / null for an absent value AND for an unreadable one; the stored list / place for a readable one.
     S3  Every writer that would replace or remove such a stored value throws a NotesError with code "unreadable" and leaves EVERY stored byte as it was (nothing else is written either):
         markOpened, putRecent, setStopped, putStopped(value), putStopped(null). importFile: the notes are imported and the recent list is not merged: it stops with import-stopped, fault "unreadable", recentOnly true,
         only when the file carries entries to merge (with none, nothing would be written, and nothing is refused).
     S4  A writer's other refusals keep their order: a bad argument is still bad-anchor / bad-recent / bad-stopped, whatever is stored.
     S5  exportAll does not write the recent list as empty when it could not read it: the file has no "recent" member then (an import reads that as none), and the result says recentUnreadable: true. Else recentUnreadable: false.
     S6  Controls: a readable value and an absent key behave exactly as before (the write works). After the stored value is repaired by hand the writes work again. */
import test from "node:test";
import assert from "node:assert/strict";
import { createDesk, NotesError, RECENT_KEY, STOPPED_KEY, NOTE_PREFIX } from "../privatenotes.js";

class Store {
  constructor() { this.m = new Map(); this.writes = 0; this.removes = 0; this.failGet = null; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { if (this.failGet) throw this.failGet; return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.writes += 1; this.m.set(k, String(v)); }
  removeItem(k) { this.removes += 1; this.m.delete(k); }
  snapshot() { return JSON.stringify([...this.m.entries()]); }
}
const T = "2026-11-02T10:00:00Z", T2 = "2026-11-02T09:00:00Z", NOW = "2026-11-29T10:00:00.000Z";
const H = "a".repeat(64);
const mk = () => { const st = new Store(); return { st, desk: createDesk({ storage: st, now: () => NOW, randomId: () => "c".repeat(32) }) }; };
const entry = (statement, at = T, step = null) => ({ statement, step, at });
const stoppedVal = (extra = {}) => ({ statement: "st-s", pin: "p", step: null, at: T, ...extra });
const STEP_OK = { lang: "en", key: "k1", text_sha256: H, first_words: "the first words" };

/* the rejected shapes, as the stored text */
const RECENT_BAD = {
  "one entry's time has an offset": JSON.stringify([entry("st-a"), entry("st-b", "2026-11-02T10:00:00+00:00")]),
  "the only entry's time has an offset": JSON.stringify([entry("st-a", "2026-11-02T10:00:00+00:00")]),
  "an entry's step is a string": JSON.stringify([entry("st-a"), { statement: "st-b", step: "x", at: T }]),
  "an entry's step has no key": JSON.stringify([entry("st-a"), { statement: "st-b", step: { lang: "en" }, at: T }]),
  "an entry's step is a number": JSON.stringify([{ statement: "st-b", step: 5, at: T }]),
  "one entry without a statement among good ones": JSON.stringify([entry("st-a"), { step: null, at: T }, entry("st-c", T2)]),
  "an entry that is not an object": JSON.stringify([entry("st-a"), 7]),
  "an object, not a list": JSON.stringify({ statement: "st-a", at: T }),
  "a number": "5",
  "a string": '"x"',
  "null": "null",
  "not JSON": "[{not json",
  "an empty text": "",
  "a time that is not a real day": JSON.stringify([entry("st-a", "2026-02-31T10:00:00Z")])
};
const STOPPED_BAD = {
  "the time has an offset": JSON.stringify(stoppedVal({ at: "2026-11-02T10:00:00+00:00" })),
  "the time is missing": JSON.stringify({ statement: "st-s", pin: "p", step: null }),
  "the step has another shape": JSON.stringify(stoppedVal({ step: { lang: "en", key: "k1" } })),
  "the step is a string": JSON.stringify(stoppedVal({ step: "x" })),
  "the pin is missing": JSON.stringify({ statement: "st-s", step: null, at: T }),
  "a list": "[]",
  "a number": "5",
  "null": "null",
  "not JSON": "{nope",
  "an empty text": ""
};
const REFUSED = (fn) => { let e; try { fn(); } catch (x) { e = x; } assert.ok(e instanceof NotesError, "throws a NotesError"); assert.equal(e.code, "unreadable"); return e; };

test("S1 recentState: absent is none, readable is ok with the list, every rejected shape is unreadable, and the result never carries the text", () => {
  const { st, desk } = mk();
  assert.deepEqual(desk.recentState(), { state: "none" });
  st.m.set(RECENT_KEY, JSON.stringify([entry("st-a"), entry("st-b", T2)]));
  assert.deepEqual(desk.recentState(), { state: "ok", recent: desk.recent() }); assert.equal(desk.recent().length, 2);
  st.m.set(RECENT_KEY, "[]"); assert.deepEqual(desk.recentState(), { state: "ok", recent: [] });
  for (const [name, raw] of Object.entries(RECENT_BAD)) { st.m.set(RECENT_KEY, raw); assert.deepEqual(desk.recentState(), { state: "unreadable" }, name); }
  st.m.set(RECENT_KEY, "SECRET-RAW"); assert.deepEqual(Object.keys(desk.recentState()), ["state"]);
});

test("S1 stoppedState: absent is none, readable is ok with the place, every rejected shape is unreadable", () => {
  const { st, desk } = mk();
  assert.deepEqual(desk.stoppedState(), { state: "none" });
  st.m.set(STOPPED_KEY, JSON.stringify(stoppedVal({ step: STEP_OK })));
  assert.deepEqual(desk.stoppedState(), { state: "ok", stopped: desk.stopped() }); assert.equal(desk.stopped().step.key, "k1");
  for (const [name, raw] of Object.entries(STOPPED_BAD)) { st.m.set(STOPPED_KEY, raw); assert.deepEqual(desk.stoppedState(), { state: "unreadable" }, name); }
  st.m.set(STOPPED_KEY, "SECRET-RAW"); assert.deepEqual(Object.keys(desk.stoppedState()), ["state"]);
});

test("S1 both states need storage, throw storage-unavailable when it cannot be read, and never write", () => {
  const { st, desk } = mk(); st.m.set(RECENT_KEY, "junk"); st.m.set(STOPPED_KEY, "junk");
  const w = st.writes, r = st.removes, snap = st.snapshot(); desk.recentState(); desk.stoppedState();
  assert.equal(st.writes, w); assert.equal(st.removes, r); assert.equal(st.snapshot(), snap);
  st.failGet = new Error("blocked");
  for (const f of [() => desk.recentState(), () => desk.stoppedState()]) { let e; try { f(); } catch (x) { e = x; } assert.ok(e instanceof NotesError); assert.equal(e.code, "storage-unavailable"); }
  const none = createDesk({ storage: null });
  for (const f of [() => none.recentState(), () => none.stoppedState()]) { let e; try { f(); } catch (x) { e = x; } assert.ok(e instanceof NotesError); assert.equal(e.code, "storage-unavailable"); }
});

test("S2 recent() and stopped() still answer [] / null for an unreadable value, and the stored list / place for a readable one", () => {
  const { st, desk } = mk();
  for (const raw of Object.values(RECENT_BAD)) { st.m.set(RECENT_KEY, raw); assert.deepEqual(desk.recent(), []); }
  for (const raw of Object.values(STOPPED_BAD)) { st.m.set(STOPPED_KEY, raw); assert.equal(desk.stopped(), null); }
  st.m.set(RECENT_KEY, JSON.stringify([entry("st-a"), entry("st-b", T2)]));
  assert.deepEqual(desk.recent().map((e) => e.statement), ["st-a", "st-b"]);
  st.m.set(STOPPED_KEY, JSON.stringify(stoppedVal())); assert.deepEqual(desk.stopped(), { statement: "st-s", pin: "p", step: null, at: T });
});

const GOOD_LIST = [entry("st-n", NOW)];
const RECENT_WRITERS = {
  markOpened: (d) => d.markOpened({ statement: "st-new", step: null }),
  putRecent: (d) => d.putRecent(GOOD_LIST)
};
const STOPPED_WRITERS = {
  setStopped: (d) => d.setStopped({ statement: "st-new", pin: "p", step: null }),
  putStopped: (d) => d.putStopped(stoppedVal({ statement: "st-new" })),
  "putStopped(null)": (d) => d.putStopped(null)
};

test("S3 recent: every rejected shape is byte-identical after markOpened and putRecent; the refusal is code unreadable; nothing else is written", () => {
  for (const [shape, raw] of Object.entries(RECENT_BAD)) for (const [wname, write] of Object.entries(RECENT_WRITERS)) {
    const { st, desk } = mk(); st.m.set(RECENT_KEY, raw); st.m.set("other.key", "keep");
    const snap = st.snapshot(), w = st.writes, r = st.removes;
    const e = REFUSED(() => write(desk));
    assert.match(e.message, /left as it is/, wname + " / " + shape);
    assert.equal(st.m.get(RECENT_KEY), raw, wname + " / " + shape); assert.equal(st.snapshot(), snap); assert.equal(st.writes, w); assert.equal(st.removes, r);
  }
});

test("S3 stopped: every rejected shape is byte-identical after setStopped, putStopped(value) and putStopped(null); code unreadable; nothing else is written", () => {
  for (const [shape, raw] of Object.entries(STOPPED_BAD)) for (const [wname, write] of Object.entries(STOPPED_WRITERS)) {
    const { st, desk } = mk(); st.m.set(STOPPED_KEY, raw); st.m.set("other.key", "keep");
    const snap = st.snapshot(), w = st.writes, r = st.removes;
    const e = REFUSED(() => write(desk));
    assert.match(e.message, /left as it is/, wname + " / " + shape);
    assert.equal(st.m.get(STOPPED_KEY), raw, wname + " / " + shape); assert.equal(st.snapshot(), snap); assert.equal(st.writes, w); assert.equal(st.removes, r);
  }
});

test("S3 the two keys are separate: an unreadable recent list does not stop a stopped write, and an unreadable stopped place does not stop markOpened", () => {
  const a = mk(); a.st.m.set(RECENT_KEY, RECENT_BAD["one entry's time has an offset"]);
  a.desk.setStopped({ statement: "st-new", pin: "p", step: null }); assert.equal(a.desk.stopped().statement, "st-new");
  const b = mk(); b.st.m.set(STOPPED_KEY, STOPPED_BAD["the time has an offset"]);
  b.desk.markOpened({ statement: "st-new", step: null }); assert.equal(b.desk.recent().length, 1);
});

test("S3 importFile: the notes are imported, the recent list is NOT merged over an unreadable one, and the stop says so (import-stopped, fault unreadable, recentOnly)", async () => {
  const src = mk(); src.desk.addNote({ statement: "st-a", pin: "p", step: null }, "a note"); src.desk.markOpened({ statement: "st-x", step: null });
  const file = src.desk.exportAll().file; assert.equal(JSON.parse(file).recent.length, 1);
  for (const [shape, raw] of Object.entries(RECENT_BAD)) {
    const { st, desk } = mk(); st.m.set(RECENT_KEY, raw);
    let e; try { await desk.importFile(file, { confirm: () => true }); assert.fail("no stop"); } catch (x) { e = x; }
    assert.ok(e instanceof NotesError, shape); assert.equal(e.code, "import-stopped"); assert.equal(e.fault, "unreadable"); assert.equal(e.recentOnly, true); assert.equal(e.saved.length, 1); assert.deepEqual(e.notSaved, []);
    assert.doesNotMatch(e.message, /again finishes it/, "importing again would not finish it, and the message must not say so");
    assert.equal(st.m.get(RECENT_KEY), raw, shape); assert.equal([...st.m.keys()].filter((k) => k.startsWith(NOTE_PREFIX)).length, 1, "the note was imported");
  }
});

test("S3 importFile with nothing to merge into the recent list writes and refuses nothing about it, whatever is stored there", async () => {
  const src = mk(); src.desk.addNote({ statement: "st-a", pin: "p", step: null }, "a note");
  const file = src.desk.exportAll().file; assert.deepEqual(JSON.parse(file).recent, []);
  const { st, desk } = mk(); st.m.set(RECENT_KEY, RECENT_BAD["one entry's time has an offset"]);
  const r = await desk.importFile(file, { confirm: () => true }); assert.equal(r.written, true);
  assert.equal(st.m.get(RECENT_KEY), RECENT_BAD["one entry's time has an offset"]);
});

test("S3 previewImport and a declined import write nothing, and do not throw for an unreadable list", async () => {
  const src = mk(); src.desk.addNote({ statement: "st-a", pin: "p", step: null }, "a note"); src.desk.markOpened({ statement: "st-x", step: null });
  const file = src.desk.exportAll().file;
  const { st, desk } = mk(); st.m.set(RECENT_KEY, RECENT_BAD["null"]); st.m.set(STOPPED_KEY, STOPPED_BAD["null"]);
  const snap = st.snapshot(); const c = await desk.previewImport(file); assert.equal(c.added, 1); await desk.importFile(file, { confirm: () => false });
  assert.equal(st.snapshot(), snap);
});

test("S4 a bad argument is still its own refusal, whatever is stored", () => {
  const { st, desk } = mk(); st.m.set(RECENT_KEY, RECENT_BAD["not JSON"]); st.m.set(STOPPED_KEY, STOPPED_BAD["not JSON"]);
  const code = (f) => { try { f(); } catch (x) { return x.code; } return null; };
  assert.equal(code(() => desk.markOpened({ statement: "" })), "bad-anchor");
  assert.equal(code(() => desk.markOpened({ statement: "s", step: "x" })), "bad-anchor");
  assert.equal(code(() => desk.putRecent("x")), "bad-recent");
  assert.equal(code(() => desk.setStopped({ statement: "" })), "bad-anchor");
  assert.equal(code(() => desk.putStopped({ nope: 1 })), "bad-stopped");
});

test("S5 exportAll: an unreadable recent list is left out of the file (not exported as empty) and the result says so; a readable or absent one is as before", () => {
  const { st, desk } = mk(); desk.addNote({ statement: "st-a", pin: "p", step: null }, "a note");
  let out = desk.exportAll(); assert.equal(out.recentUnreadable, false); assert.deepEqual(JSON.parse(out.file).recent, []); assert.equal(out.count, 1);
  desk.markOpened({ statement: "st-x", step: null }); out = desk.exportAll(); assert.equal(out.recentUnreadable, false); assert.equal(JSON.parse(out.file).recent.length, 1);
  for (const [shape, raw] of Object.entries(RECENT_BAD)) {
    st.m.set(RECENT_KEY, raw); const snap = st.snapshot(); out = desk.exportAll();
    const f = JSON.parse(out.file); assert.equal(out.recentUnreadable, true, shape); assert.equal("recent" in f, false, shape); assert.equal(out.count, 1); assert.equal(st.snapshot(), snap);
  }
});

test("S5 a file without a recent member imports as it always has", async () => {
  const { st, desk } = mk(); desk.addNote({ statement: "st-a", pin: "p", step: null }, "a note"); st.m.set(RECENT_KEY, "junk");
  const file = desk.exportAll().file; const other = mk(); other.desk.markOpened({ statement: "st-keep", step: null });
  const r = await other.desk.importFile(file, { confirm: () => true }); assert.equal(r.written, true); assert.deepEqual(other.desk.recent().map((e) => e.statement), ["st-keep"]);
});

test("S6 controls: a readable list or place and an absent key are written as before; a value repaired by hand lets the writes work again", () => {
  for (const [wname, write] of Object.entries(RECENT_WRITERS)) {
    const absent = mk(); write(absent.desk); assert.ok(absent.st.m.has(RECENT_KEY), wname + " absent");
    const ok = mk(); ok.st.m.set(RECENT_KEY, JSON.stringify([entry("st-a"), entry("st-b", T2)])); write(ok.desk); assert.ok(ok.st.m.get(RECENT_KEY) !== JSON.stringify([entry("st-a"), entry("st-b", T2)]), wname + " readable");
    const fix = mk(); fix.st.m.set(RECENT_KEY, RECENT_BAD["one entry's time has an offset"]); REFUSED(() => write(fix.desk));
    fix.st.m.set(RECENT_KEY, JSON.stringify([entry("st-a"), entry("st-b", T2)])); write(fix.desk); assert.equal(fix.desk.recentState().state, "ok");
  }
  for (const [wname, write] of Object.entries(STOPPED_WRITERS)) {
    const absent = mk(); write(absent.desk); assert.equal(absent.desk.stoppedState().state, wname === "putStopped(null)" ? "none" : "ok", wname + " absent");
    const ok = mk(); ok.st.m.set(STOPPED_KEY, JSON.stringify(stoppedVal())); write(ok.desk); assert.equal(ok.desk.stoppedState().state, wname === "putStopped(null)" ? "none" : "ok", wname + " readable");
    const fix = mk(); fix.st.m.set(STOPPED_KEY, STOPPED_BAD["the time has an offset"]); REFUSED(() => write(fix.desk));
    fix.st.m.set(STOPPED_KEY, JSON.stringify(stoppedVal())); write(fix.desk); assert.notEqual(fix.desk.stoppedState().state, "unreadable");
  }
});

test("S6 a readable recent list keeps all its entries across markOpened, as before (the control of issue 400)", () => {
  const { st, desk } = mk(); st.m.set(RECENT_KEY, JSON.stringify([entry("st-a"), entry("st-b", T2)]));
  desk.markOpened({ statement: "st-c", step: null }); assert.deepEqual(desk.recent().map((e) => e.statement), ["st-c", "st-a", "st-b"]);
});
