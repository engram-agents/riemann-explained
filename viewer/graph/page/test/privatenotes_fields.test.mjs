/* The error FIELDS the import and export UI needs (Ariadne's "needs from the code" 1, 2, 4, in her My notes strings v1.2): the page fills its own injected sentences, so every refusal and the import stop
   must carry its values as fields of the NotesError, not only inside the English .message (which stays as it is; privatenotes.test.mjs pins it). Written BEFORE the code (contract-first).
   CONTRACT (all on the thrown NotesError; strings are always strings, numbers are 1-based integers):
     bad-file     reason "not-text" | "not-json" | "not-object" | "format" | "unreadable-file"; reason "format" also carries found (the format as the file wrote it: "missing" when absent, else JSON text cut to 60 code points + an ellipsis when longer);
                  a file whose format is exactly "rdesk-unreadable" (UNREADABLE_FORMAT) has reason "unreadable-file" and NO found.
     wrong-version found: "missing" when absent, else the JSON text of v cut the same way.
     bad-shape    reason "no-list" | "field" | "repeat" | "recent"; "field" carries n (the note's place in the file) and field (the first bad field name, cut the same way); "repeat" carries n.
     empty, too-long   carry n.
     too-big      no new field.
     import-stopped    keeps fault, saved, notSaved; adds total = saved.length + notSaved.length, and recentOnly: true exactly when every note was saved and only the recent list failed (otherwise false).
   Nothing a file wrote is ever put in a field longer than 61 code points. */
import test from "node:test";
import assert from "node:assert/strict";
import { createDesk, NotesError, UNREADABLE_FORMAT } from "../privatenotes.js";

class Store {
  constructor() { this.m = new Map(); this.writes = 0; this.failAfter = Infinity; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { if (this.writes >= this.failAfter) { const e = new Error("quota"); e.name = "QuotaExceededError"; throw e; } this.writes += 1; this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}
let t = 0, n = 0;
const now = () => new Date(Date.UTC(2026, 10, 29, 10, 0, 0) + 1000 * ++t).toISOString();
const rid = () => String(++n).padStart(32, "0");
const mkDesk = (storage = new Store()) => createDesk({ storage, now, randomId: rid });
const A = (s) => ({ statement: s, pin: "p", step: null });
function exportOf(count = 3, recent = false) {
  const st = new Store(); const d = mkDesk(st);
  for (let i = 0; i < count; i++) d.addNote(A("st-" + i), "note " + i);
  if (recent) d.markOpened({ statement: "st-0", step: null });
  return JSON.parse(d.exportAll().file);
}
async function err(text, desk = mkDesk()) { try { await desk.previewImport(text); } catch (e) { assert.ok(e instanceof NotesError, String(e)); return e; } assert.fail("no refusal"); }
const j = JSON.stringify;
const tooLong = (v) => assert.ok(Array.from(String(v)).length <= 61, "field too long: " + String(v).length);

test("D1 bad-file carries a reason for each branch: not text, not JSON, not an object", async () => {
  const a = await err(123); assert.deepEqual([a.code, a.reason], ["bad-file", "not-text"]);
  const b = await err("{nope"); assert.deepEqual([b.code, b.reason], ["bad-file", "not-json"]);
  for (const x of ["[1,2]", "3", "null", '"s"']) { const c = await err(x); assert.deepEqual([c.code, c.reason], ["bad-file", "not-object"], x); }
});

test("D2 a wrong format carries reason format and found: the format as written, or missing; long ones are cut", async () => {
  const f = exportOf();
  const a = await err(j({ ...f, format: "other" })); assert.deepEqual([a.code, a.reason, a.found], ["bad-file", "format", '"other"']);
  const { format: _gone, ...noFormat } = f; const b = await err(j(noFormat)); assert.deepEqual([b.reason, b.found], ["format", "missing"]);
  const c = await err(j({ ...f, format: "x".repeat(5000) })); assert.equal(c.reason, "format"); tooLong(c.found); assert.ok(c.found.endsWith("…"));
  const d = await err(j({ ...f, format: 7 })); assert.equal(d.found, "7");
});

test("D3 a file of the unreadable-records format gets its own reason and no found", async () => {
  const e = await err(j({ format: UNREADABLE_FORMAT, v: 1, records: [] }));
  assert.deepEqual([e.code, e.reason], ["bad-file", "unreadable-file"]); assert.ok(!("found" in e));
});

test("D4 wrong-version carries found: the version as written, or missing", async () => {
  const f = exportOf();
  const a = await err(j({ ...f, v: 2 })); assert.deepEqual([a.code, a.found], ["wrong-version", "2"]);
  const { v: _v, ...noV } = f; const b = await err(j(noV)); assert.deepEqual([b.code, b.found], ["wrong-version", "missing"]);
  const c = await err(j({ ...f, v: "9".repeat(900) })); tooLong(c.found);
});

test("D5 bad-shape carries a reason; a bad field and a repeat carry the note's place n, the field its name", async () => {
  const f = exportOf(3);
  const a = await err(j({ ...f, notes: "nope" })); assert.deepEqual([a.code, a.reason], ["bad-shape", "no-list"]);
  const bad = structuredClone(f); delete bad.notes[1].created;
  const b = await err(j(bad)); assert.deepEqual([b.code, b.reason, b.n, typeof b.field], ["bad-shape", "field", 2, "string"]); assert.ok(b.field.includes("created"), b.field);
  const rep = structuredClone(f); rep.notes[2].id = rep.notes[0].id;
  const c = await err(j(rep)); assert.deepEqual([c.code, c.reason, c.n], ["bad-shape", "repeat", 3]);
  const e = await err(j({ ...f, recent: "nope" })); assert.deepEqual([e.code, e.reason], ["bad-shape", "recent"]);
});

test("D6 a hostile field name is cut, never carried whole", async () => {
  const f = exportOf(1); f.notes[0].anchor.step = { lang: "en", key: "k", text_sha256: "0".repeat(64), first_words: "w", ["<img src=x onerror=1>".repeat(50)]: 1 };
  const e = await err(j(f)); assert.equal(e.reason, "field"); tooLong(e.field);
});

test("D7 empty and too-long carry n", async () => {
  const f = exportOf(3); f.notes[1].text = "   "; const a = await err(j(f)); assert.deepEqual([a.code, a.n], ["empty", 2]);
  const g = exportOf(3); g.notes[2].text = "x".repeat(20001); const b = await err(j(g)); assert.deepEqual([b.code, b.n], ["too-long", 3]);
});

test("D8 import-stopped carries total = saved + notSaved, and recentOnly false when a note failed", async () => {
  const file = j(exportOf(3)); const st = new Store(); const d = mkDesk(st); st.failAfter = 1;
  let e; try { await d.importFile(file, { confirm: () => true }); } catch (x) { e = x; }
  assert.equal(e.code, "import-stopped"); assert.deepEqual([e.saved.length, e.notSaved.length, e.total, e.recentOnly], [1, 2, 3, false]);
});

test("D9 import-stopped is recentOnly exactly when every note was saved and only the recent list failed", async () => {
  const file = j(exportOf(2, true)); const st = new Store(); const d = mkDesk(st); st.failAfter = 2;
  let e; try { await d.importFile(file, { confirm: () => true }); } catch (x) { e = x; }
  assert.equal(e.code, "import-stopped"); assert.deepEqual([e.saved.length, e.notSaved.length, e.total, e.recentOnly], [2, 0, 2, true]);
});

test("D10 the English messages are unchanged (privatenotes.test.mjs pins them); the fields are additions, and a refusal that has no field has none", async () => {
  const a = await err(j({ ...exportOf(), format: "other" })); assert.ok(a.message.includes("not a notes export"), a.message);
  const big = await err("x".repeat(6 * 1024 * 1024)); assert.equal(big.code, "too-big"); assert.ok(!("reason" in big) && !("found" in big) && !("n" in big));
});
