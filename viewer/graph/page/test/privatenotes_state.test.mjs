/* desk.noteState(id): the one call that tells a stored note that is NOT THERE from one that is there but CANNOT BE READ (Ariadne's strings v1.2, "needs from the code" 3). getNote returns null for both, so the editor
   showed an unreadable note as an empty slot, and a Save would have written a second note beside it. Written BEFORE the code (contract-first).
   CONTRACT  noteState(id) -> { state: "none" } | { state: "unreadable" } | { state: "ok", note }.
     none: no stored value under that id's key, or id is not a string. unreadable: a value is stored but it is not JSON, is not a valid note record, or holds a different id than its key. ok: note is the same record getNote returns.
     The result NEVER carries the stored raw text (no raw, no value, nothing a file or a hand edit wrote). Storage that cannot be read throws the same NotesError (storage-unavailable) as getNote. noteState never writes. */
import test from "node:test";
import assert from "node:assert/strict";
import { createDesk, NotesError, NOTE_PREFIX } from "../privatenotes.js";

class Store {
  constructor() { this.m = new Map(); this.writes = 0; this.failGet = null; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { if (this.failGet) throw this.failGet; return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.writes += 1; this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}
let t = 0, n = 0;
const now = () => new Date(Date.UTC(2026, 10, 29, 10, 0, 0) + 1000 * ++t).toISOString();
const rid = () => String(++n).padStart(32, "0");
const mk = () => { const st = new Store(); return { st, desk: createDesk({ storage: st, now, randomId: rid }) }; };
const A = { statement: "st-a", pin: "p", step: null };
const ID = "a".repeat(32);

test("U1 a stored readable note is ok and equals getNote; an absent one, and a non-string id, are none", () => {
  const { desk } = mk(); const note = desk.addNote(A, "hello");
  assert.deepEqual(desk.noteState(note.id), { state: "ok", note: desk.getNote(note.id) });
  assert.deepEqual(desk.noteState(ID), { state: "none" });
  for (const bad of [undefined, null, 5, {}, ["x"]]) assert.deepEqual(desk.noteState(bad), { state: "none" }, String(bad));
});

test("U2 a stored value that cannot be read is unreadable: not JSON, wrong shape, or an id that is not its key's", () => {
  const { st, desk } = mk(); const note = desk.addNote(A, "hello"); const good = JSON.parse(st.getItem(NOTE_PREFIX + note.id));
  st.m.set(NOTE_PREFIX + ID, "{not json");
  assert.deepEqual(desk.noteState(ID), { state: "unreadable" });
  st.m.set(NOTE_PREFIX + ID, JSON.stringify({ v: 1, junk: true }));
  assert.deepEqual(desk.noteState(ID), { state: "unreadable" });
  st.m.set(NOTE_PREFIX + ID, JSON.stringify({ ...good, id: "b".repeat(32) }));
  assert.deepEqual(desk.noteState(ID), { state: "unreadable" });
  st.m.set(NOTE_PREFIX + ID, "null"); assert.deepEqual(desk.noteState(ID), { state: "unreadable" });
  st.m.set(NOTE_PREFIX + ID, ""); assert.deepEqual(desk.noteState(ID), { state: "unreadable" });
});

test("U3 the result never carries what was stored", () => {
  const { st, desk } = mk(); const hostile = "<img src=x onerror=alert(1)> SECRET-RAW";
  st.m.set(NOTE_PREFIX + ID, hostile);
  const r = desk.noteState(ID); assert.deepEqual(Object.keys(r), ["state"]); assert.ok(!JSON.stringify(r).includes("SECRET-RAW"));
});

test("U4 storage that cannot be read throws the same NotesError as getNote; no storage at all too; noteState never writes", () => {
  const { st, desk } = mk(); st.failGet = new Error("blocked");
  let e; try { desk.noteState(ID); } catch (x) { e = x; } assert.ok(e instanceof NotesError); assert.equal(e.code, "storage-unavailable");
  const none = createDesk({ storage: null, now, randomId: rid }); try { none.noteState(ID); assert.fail("no throw"); } catch (x) { assert.ok(x instanceof NotesError); assert.equal(x.code, "storage-unavailable"); }
  const w = st.writes; st.failGet = null; st.m.set(NOTE_PREFIX + ID, "junk"); desk.noteState(ID); assert.equal(st.writes, w);
});

test("U5 a non-string id is none even where a value is stored under the key its text would make, and it still needs storage (a desk with none throws)", () => {
  const { st, desk } = mk(); st.m.set(NOTE_PREFIX + "5", "junk"); st.m.set(NOTE_PREFIX + "undefined", "junk");
  assert.deepEqual(desk.noteState(5), { state: "none" }); assert.deepEqual(desk.noteState(undefined), { state: "none" });
  const none = createDesk({ storage: null, now, randomId: rid });
  for (const bad of [5, undefined, null]) { try { none.noteState(bad); assert.fail("no throw"); } catch (x) { assert.ok(x instanceof NotesError, String(bad)); assert.equal(x.code, "storage-unavailable"); } }
});
