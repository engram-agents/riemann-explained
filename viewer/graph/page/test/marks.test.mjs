/* marks.js: the Reader's Desk MARKS (Followed / Not sure / Objected) and BOOKMARKS on one browser store. Written BEFORE the code (contract-first).
   Rulings: Ariadne 42112 (final): the three states are the store enum followed | unsure | objected; ONE key shape from day one for a result and a step, the address of the link:
     rdesk.v1.mark.<statement id>  for a result,  rdesk.v1.mark.<statement id>~<hash12>  for a step (hash12 = the first 12 hex of the step's text_sha256), record {v:1, at:<address>, state, updated};
     bookmarks rdesk.v1.bm.<statement id> = {v:1, at, created}. Same discipline as notes: verified write; an unreadable record is left untouched and counted; text only; no account; nothing sent.
     'In progress' is derived, never stored. Kepler 42103: the home shows counts BY DISTANCE FROM THE FINAL THEOREM, the depth taken from meta.json, never typed.
   CONTRACT
     createMarks({ storage, now }) -> { markState, setMark, clearMark, listMarks, bookmarkState, setBookmark, clearBookmark, listBookmarks }; storage is a Storage-like object (getItem, setItem, removeItem, key, length); now() -> an ISO string.
     K1  ADDRESS RULE (one closed rule, Ariadne's fragment rule): /^[a-z0-9][a-z0-9._-]*(~[0-9a-f]{12})?$/ . Any other address THROWS MarksError code "bad-address" BEFORE any storage call (non-strings, empty, upper case, '/', '#', '?', a second '~', a short or upper-case hash, a space, a newline, non-ASCII). Bookmarks take STATEMENT addresses only (no '~').
     K2  setMark(address, state) writes exactly one key MARK_PREFIX + address with the JSON text of {v:1, at:address, state, updated:now()} (key order v, at, state, updated). state must be followed | unsure | objected, else MarksError "bad-state" before any write.
         It returns the record. Setting the SAME state again writes nothing and returns the stored record (updated unchanged); a different state rewrites with a new updated.
     K3  VERIFIED WRITE: after setItem the record is read back; a write that did not store or stored other text THROWS MarksError "not-saved" and the previous record (if any) is as it was. A quota error is "storage-full"; any other storage failure or a missing storage is "storage-unavailable".
     K4  markState(address) -> "none" | "followed" | "unsure" | "objected" | "unreadable". A record is readable only if it is JSON text of an object with EXACTLY the keys v, at, state, updated, v === 1, at === the address in its key, state in the enum, updated a non-empty string. Anything else is "unreadable" (never "none").
     K5  an UNREADABLE record is never changed: setMark and clearMark on it THROW MarksError "unreadable" and its bytes are untouched. clearMark on "none" is a no-op that returns false; on a readable record it removes that one key and returns true.
     K6  listMarks() -> { marks: [{ address, state, updated }] sorted by address, unreadable: <count> }: only keys starting MARK_PREFIX count; an unreadable record is counted, never listed; foreign keys, note keys and bookmark keys are ignored. A key whose address part fails K1 counts as unreadable.
     K7  bookmarks: bookmarkState(address) -> "none" | "set" | "unreadable"; setBookmark(address) writes {v:1, at, created:now()} under BM_PREFIX + address (verified like K3; setting an existing bookmark writes nothing and keeps its created); clearBookmark like clearMark (K5); listBookmarks() -> { bookmarks: [{ address, created }] sorted by address, unreadable: <count> }. A bookmark record has EXACTLY v, at, created.
     K8  tally(marks, depthOf) -> { total: { followed, unsure, objected }, byDepth: { "<n>": { followed, unsure, objected } }, unplaced: <count> }: marks is the array listMarks gives; depthOf(address) returns a non-negative integer or anything else for "unknown" (unknown counts in total and in unplaced, not in byDepth); depthOf must be a function (else TypeError); an exception from depthOf propagates. Pure: no storage.
     K9  only its own two prefixes are ever written or removed: a note key (rdesk.v1.note.*), recent, stopped and any foreign key are untouched by every call.
     K10 text only: marks.js holds no innerHTML, outerHTML, document, window, eval, Function(, fetch, XMLHttpRequest, localStorage name or network door; its only import is none (a leaf module). */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createMarks, tally, MarksError, MARK_PREFIX, BM_PREFIX, MARK_STATES, ADDRESS_RE } from "../marks.js";

class Store {
  constructor() { this.m = new Map(); this.failGet = null; this.failSet = null; this.calls = 0; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { this.calls += 1; if (this.failGet) throw this.failGet; return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.calls += 1; if (this.failSet) throw this.failSet; this.m.set(k, String(v)); }
  removeItem(k) { this.calls += 1; this.m.delete(k); }
}
let tick = 0;
const now = () => new Date(Date.UTC(2026, 10, 29, 12, 0, 0) + 1000 * ++tick).toISOString();
const mk = (st = new Store()) => ({ st, m: createMarks({ storage: st, now }) });
const H12 = "0123456789ab";
const BAD = [undefined, null, 5, {}, ["a"], "", " ", "A", "St-A", "a/b", "a#b", "a?b", "a b", "a\nb", "é", "..", ".a", "-a", "a~", "~", "a~b", "a~0123456789a", "a~0123456789ABC", "a~0123456789AB", "a~0123456789abc", "a~0123456789ab~0123456789ab", "a~~0123456789ab", "javascript:x", "a%7eb"];
const quota = () => { const e = new Error("quota"); e.name = "QuotaExceededError"; return e; };
const raw = (st, k) => st.m.get(k);

test("K0 exports and constants", () => {
  assert.equal(MARK_PREFIX, "rdesk.v1.mark."); assert.equal(BM_PREFIX, "rdesk.v1.bm."); assert.deepEqual([...MARK_STATES], ["followed", "unsure", "objected"]); assert.ok(Object.isFrozen(MARK_STATES));
  assert.ok(ADDRESS_RE instanceof RegExp); assert.ok(typeof tally === "function"); assert.ok(new MarksError("x", "y") instanceof Error);
});

test("K1 a bad address THROWS bad-address before any storage call, for marks and bookmarks; good addresses are accepted", () => {
  for (const bad of BAD) {
    const { st, m } = mk();
    for (const f of [() => m.setMark(bad, "followed"), () => m.markState(bad), () => m.clearMark(bad)]) assert.throws(f, (e) => e instanceof MarksError && e.code === "bad-address", JSON.stringify(bad));
    assert.equal(st.calls, 0, "storage touched for " + JSON.stringify(bad));
  }
  for (const bad of [...BAD, "st-a~" + H12, "a~" + H12]) { const { st, m } = mk(); for (const f of [() => m.setBookmark(bad), () => m.bookmarkState(bad), () => m.clearBookmark(bad)]) assert.throws(f, (e) => e.code === "bad-address", JSON.stringify(bad)); assert.equal(st.calls, 0); }
  const { m } = mk(); for (const ok of ["st-a", "1.2", "a", "lean-000123", "st-a~" + H12]) assert.equal(m.markState(ok), "none");
});

test("K2 setMark writes exactly one key with exactly this JSON; the same state again writes nothing; a new state rewrites with a new updated", () => {
  const { st, m } = mk(); const r = m.setMark("st-a", "followed");
  assert.deepEqual(r, { v: 1, at: "st-a", state: "followed", updated: r.updated }); assert.deepEqual([...st.m.keys()], [MARK_PREFIX + "st-a"]);
  assert.equal(raw(st, MARK_PREFIX + "st-a"), JSON.stringify({ v: 1, at: "st-a", state: "followed", updated: r.updated }));
  const before = st.m.get(MARK_PREFIX + "st-a"); const calls = st.calls; const again = m.setMark("st-a", "followed");
  assert.deepEqual(again, r); assert.equal(st.m.get(MARK_PREFIX + "st-a"), before); assert.ok(st.calls - calls <= 2, "only reads");
  const w = st.setItem.bind(st); let writes = 0; st.setItem = (k, v) => { writes += 1; w(k, v); }; m.setMark("st-a", "followed"); assert.equal(writes, 0);
  const r2 = m.setMark("st-a", "objected"); assert.equal(r2.state, "objected"); assert.notEqual(r2.updated, r.updated); assert.equal(writes, 1);
  const step = m.setMark("st-a~" + H12, "unsure"); assert.equal(step.at, "st-a~" + H12); assert.ok(st.m.has(MARK_PREFIX + "st-a~" + H12)); assert.equal(m.markState("st-a"), "objected"); assert.equal(m.markState("st-a~" + H12), "unsure");
});

test("K2b a bad state THROWS bad-state before any write", () => {
  for (const bad of [undefined, null, "", "Followed", "understood", "in-progress", "follow", " followed", 1, {}, ["followed"]]) { const { st, m } = mk(); assert.throws(() => m.setMark("st-a", bad), (e) => e.code === "bad-state", JSON.stringify(bad)); assert.equal(st.m.size, 0); }
});

test("K3 a write that does not store, or stores other text, is not-saved; a quota error is storage-full; any other failure or no storage is storage-unavailable", () => {
  let { st, m } = mk(); st.setItem = () => {}; assert.throws(() => m.setMark("st-a", "followed"), (e) => e.code === "not-saved"); assert.equal(st.m.size, 0);
  ({ st, m } = mk()); const real = st.setItem.bind(st); m.setMark("st-a", "followed"); const keep = raw(st, MARK_PREFIX + "st-a"); st.setItem = (k, v) => real(k, String(v).replace("objected", "followed")); assert.throws(() => m.setMark("st-a", "objected"), (e) => e.code === "not-saved");
  st.setItem = real; assert.equal(m.markState("st-a"), "followed"); assert.equal(typeof keep, "string");
  ({ st, m } = mk()); st.failSet = quota(); assert.throws(() => m.setMark("st-a", "followed"), (e) => e.code === "storage-full");
  ({ st, m } = mk()); st.failSet = new Error("denied"); assert.throws(() => m.setMark("st-a", "followed"), (e) => e.code === "storage-unavailable");
  ({ st, m } = mk()); st.failGet = new Error("denied"); for (const f of [() => m.markState("st-a"), () => m.listMarks(), () => m.bookmarkState("st-a"), () => m.listBookmarks(), () => m.setBookmark("st-a")]) assert.throws(f, (e) => e instanceof MarksError && e.code === "storage-unavailable");
  const none = createMarks({ storage: null, now }); for (const f of [() => none.markState("st-a"), () => none.setMark("st-a", "followed"), () => none.listMarks(), () => none.setBookmark("st-a")]) assert.throws(f, (e) => e.code === "storage-unavailable");
});

test("K4 a record is readable only with exactly v, at, state, updated; anything else is unreadable, never none", () => {
  const good = { v: 1, at: "st-a", state: "followed", updated: "2026-11-29T12:00:00.000Z" }; const key = MARK_PREFIX + "st-a";
  const variants = [JSON.stringify({ ...good, extra: 1 }), JSON.stringify({ ...good, "": 1 }), JSON.stringify({ v: 1, at: "st-a", state: "followed" }), JSON.stringify({ ...good, v: 2 }), JSON.stringify({ ...good, v: "1" }), JSON.stringify({ ...good, at: "st-b" }), JSON.stringify({ ...good, state: "understood" }),
    JSON.stringify({ ...good, state: 5 }), JSON.stringify({ ...good, updated: "" }), JSON.stringify({ ...good, updated: 5 }), "not json", "", "null", "[]", "5", '"followed"', JSON.stringify([good]), JSON.stringify({ ...good, at: "ST-A" })];
  for (const v of variants) { const { st, m } = mk(); st.m.set(key, v); assert.equal(m.markState("st-a"), "unreadable", v); }
  const { st, m } = mk(); st.m.set(key, JSON.stringify(good)); assert.equal(m.markState("st-a"), "followed");
  for (const s of ["unsure", "objected"]) { st.m.set(key, JSON.stringify({ ...good, state: s })); assert.equal(m.markState("st-a"), s); }
});

test("K5 an unreadable record is never changed: set and clear THROW unreadable and leave its bytes; clear on none is a no-op false; clear on a readable one removes that key only", () => {
  const key = MARK_PREFIX + "st-a"; for (const bytes of ["not json", JSON.stringify({ v: 1, at: "st-a", state: "followed", updated: "x", extra: 1 })]) {
    const { st, m } = mk(); st.m.set(key, bytes);
    assert.throws(() => m.setMark("st-a", "followed"), (e) => e.code === "unreadable"); assert.throws(() => m.clearMark("st-a"), (e) => e.code === "unreadable"); assert.equal(st.m.get(key), bytes);
  }
  const { st, m } = mk(); assert.equal(m.clearMark("st-a"), false); m.setMark("st-a", "followed"); m.setMark("st-b", "unsure"); assert.equal(m.clearMark("st-a"), true); assert.deepEqual([...st.m.keys()], [MARK_PREFIX + "st-b"]);
});

test("K6 listMarks: readable marks sorted by address, unreadable counted and never listed, foreign keys ignored", () => {
  const { st, m } = mk(); m.setMark("st-b", "unsure"); m.setMark("st-a~" + H12, "objected"); m.setMark("st-a", "followed");
  st.m.set(MARK_PREFIX + "st-c", "junk"); st.m.set(MARK_PREFIX + "ST-D", JSON.stringify({ v: 1, at: "ST-D", state: "followed", updated: "x" })); st.m.set("rdesk.v1.note." + "a".repeat(32), "{}"); st.m.set(BM_PREFIX + "st-a", "{}"); st.m.set("rdesk.v1.recent", "[]"); st.m.set("other", "x");
  const r = m.listMarks(); assert.deepEqual(r.marks.map((x) => [x.address, x.state]), [["st-a", "followed"], ["st-a~" + H12, "objected"], ["st-b", "unsure"]]); assert.equal(r.unreadable, 2); assert.ok(r.marks.every((x) => typeof x.updated === "string"));
  assert.deepEqual(Object.keys(r.marks[0]).sort(), ["address", "state", "updated"]);
  assert.deepEqual(mk().m.listMarks(), { marks: [], unreadable: 0 });
});

test("K7 bookmarks: set (idempotent, created kept), clear, list; exactly v, at, created; unreadable left untouched; statement addresses only", () => {
  const { st, m } = mk(); assert.equal(m.bookmarkState("st-a"), "none"); const r = m.setBookmark("st-a");
  assert.deepEqual(r, { v: 1, at: "st-a", created: r.created }); assert.equal(raw(st, BM_PREFIX + "st-a"), JSON.stringify({ v: 1, at: "st-a", created: r.created })); assert.equal(m.bookmarkState("st-a"), "set");
  const again = m.setBookmark("st-a"); assert.deepEqual(again, r); m.setBookmark("st-b");
  st.m.set(BM_PREFIX + "st-c", JSON.stringify({ v: 1, at: "st-c", created: "x", extra: 1 })); st.m.set(BM_PREFIX + "st-d", "junk");
  assert.equal(m.bookmarkState("st-c"), "unreadable"); assert.throws(() => m.setBookmark("st-c"), (e) => e.code === "unreadable"); assert.throws(() => m.clearBookmark("st-d"), (e) => e.code === "unreadable"); assert.equal(st.m.get(BM_PREFIX + "st-d"), "junk");
  const l = m.listBookmarks(); assert.deepEqual(l.bookmarks.map((b) => b.address), ["st-a", "st-b"]); assert.equal(l.unreadable, 2); assert.deepEqual(Object.keys(l.bookmarks[0]).sort(), ["address", "created"]);
  assert.equal(m.clearBookmark("st-a"), true); assert.equal(m.clearBookmark("st-a"), false); assert.equal(m.bookmarkState("st-b"), "set");
  const w = st.setItem.bind(st); st.setItem = () => {}; assert.throws(() => m.setBookmark("st-z"), (e) => e.code === "not-saved"); st.setItem = w;
});

test("K8 tally counts by state, by depth, and unplaced; depthOf must be a function; an exception from it propagates", () => {
  const marks = [{ address: "a", state: "followed" }, { address: "b", state: "followed" }, { address: "c", state: "unsure" }, { address: "d", state: "objected" }, { address: "e", state: "followed" }, { address: "f", state: "unsure" }];
  const depth = { a: 0, b: 2, c: 2, d: 7, e: null, f: -1 };
  const t = tally(marks, (x) => depth[x]);
  assert.deepEqual(t.total, { followed: 3, unsure: 2, objected: 1 }); assert.equal(t.unplaced, 2);
  assert.deepEqual(t.byDepth, { 0: { followed: 1, unsure: 0, objected: 0 }, 2: { followed: 1, unsure: 1, objected: 0 }, 7: { followed: 0, unsure: 0, objected: 1 } });
  for (const bad of [undefined, null, 5, "x", {}]) assert.throws(() => tally(marks, bad), TypeError);
  for (const weird of ["3", 1.5, NaN, Infinity, undefined, {}, true]) assert.equal(tally([{ address: "a", state: "followed" }], () => weird).unplaced, 1, String(weird));
  const boom = new Error("meta"); assert.throws(() => tally(marks, () => { throw boom; }), (e) => e === boom);
  assert.deepEqual(tally([], () => 0), { total: { followed: 0, unsure: 0, objected: 0 }, byDepth: {}, unplaced: 0 });
});

test("K9 only its own two prefixes are written or removed: notes, recent, stopped and foreign keys are untouched", () => {
  const { st, m } = mk(); const other = { "rdesk.v1.note.aaaa": "N", "rdesk.v1.recent": "R", "rdesk.v1.stopped": "S", "foreign": "F", "rdesk.v1.mark": "M" }; for (const [k, v] of Object.entries(other)) st.m.set(k, v);
  m.setMark("st-a", "followed"); m.setMark("st-a", "unsure"); m.setBookmark("st-a"); m.clearMark("st-a"); m.clearBookmark("st-a"); m.listMarks(); m.listBookmarks();
  for (const [k, v] of Object.entries(other)) assert.equal(st.m.get(k), v, k); assert.equal(st.m.size, Object.keys(other).length);
});

test("K10 the module is a leaf with no door to the page or the network", () => {
  const src = readFileSync(fileURLToPath(new URL("../marks.js", import.meta.url)), "utf8");
  for (const bad of ["innerHTML", "outerHTML", "document", "window", "eval(", "Function(", "fetch", "XMLHttpRequest", "localStorage", "sessionStorage", "import ", "textContent"]) assert.ok(!src.includes(bad), bad);
});
