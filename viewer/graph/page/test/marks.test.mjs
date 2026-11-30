/* marks.js: the Reader's Desk MARKS (Followed / Not sure / Objected) and BOOKMARKS on one browser store. Written BEFORE the code (contract-first).
   Rulings: Ariadne 42112 (final): the three states are the store enum followed | unsure | objected; ONE key shape from day one for a result and a step, the address of the link:
     rdesk.v1.mark.<statement id>  for a result,  rdesk.v1.mark.<statement id>~<hash12>  for a step (hash12 = the first 12 hex of the step's text_sha256), record {v:1, at:<address>, state, updated};
     bookmarks rdesk.v1.bm.<statement id> = {v:1, at, created}. Same discipline as notes: verified write; an unreadable record is left untouched and counted; text only; no account; nothing sent.
     'In progress' is derived, never stored. Kepler 42103: the home shows counts BY DISTANCE FROM THE FINAL THEOREM, the depth taken from meta.json, never typed.
   CONTRACT
     createMarks({ storage, now }) -> { markState, setMark, clearMark, listMarks, bookmarkState, setBookmark, clearBookmark, listBookmarks }; storage is a Storage-like object (getItem, setItem, removeItem, key, length); now() -> an ISO string.
     K1  KEY RULE (Ariadne 42875, replacing the link-fragment rule: the store key is the LEAN NAME, durable across a rebuild; the page keeps route ids for links only): an address is  <name>  or, for a step,  <name>~<hash12>  with hash12 = exactly 12 lower-case hex.
         A NAME is 1 to ADDRESS_MAX (300) characters, counted in code points; it holds no control character (U+0000-U+001F, U+007F-U+009F), no '~', and no lone surrogate (it must be well-formed Unicode: a profile file is UTF-8). Dots, apostrophes, capitals, non-ASCII letters, '/', '#', '?', spaces and '%' are all allowed in a name (it is a KEY, never markup).
         Any other address (non-string, empty name, a name over 300, a control character, '~' inside the name, a second '~', a short, long or upper-case hash, a lone surrogate) THROWS MarksError code "bad-address" BEFORE any storage call. Bookmarks take a NAME only (no '~').
         Zephyr's condition: a stored key is never used to build markup, an href or a src by this module (it returns plain strings; K10 pins that the module builds none).
     K2  setMark(address, state) writes exactly one key MARK_PREFIX + address with the JSON text of {v:1, at:address, state, updated:now()} (key order v, at, state, updated). state must be followed | unsure | objected, else MarksError "bad-state" before any write.
         It returns the record. Setting the SAME state again writes nothing and returns the stored record (updated unchanged); a different state rewrites with a new updated.
     K3  VERIFIED WRITE: after setItem the record is read back; a write that did not store or stored other text THROWS MarksError "not-saved". WHAT IS LEFT BEHIND (reviewer round 1): when the bytes now stored are NOT a readable record for this address (a store that truncated or damaged the write), the module best-effort restores the previous text (removes the key when there was none) and swallows any error from the restore, so a failed write never leaves an unreadable record that K5 would then refuse to touch forever; when the bytes now stored ARE a readable record for this address (another tab won a race) they are left alone, never clobbered. A quota error is "storage-full"; any other storage failure or a missing storage is "storage-unavailable".
     K4  markState(address) -> "none" | "followed" | "unsure" | "objected" | "unreadable". A record is readable only if it is JSON text of an object with EXACTLY the keys v, at, state, updated, v === 1, at === the address in its key, state in the enum, updated a non-empty string. Anything else is "unreadable" (never "none").
     K5  an UNREADABLE record is never changed: setMark and clearMark on it THROW MarksError "unreadable" and its bytes are untouched. clearMark on "none" is a no-op that returns false; on a readable record it removes that one key and returns true.
     K6  listMarks() -> { marks: [{ address, state, updated }] sorted by address, unreadable: <count> }: only keys starting MARK_PREFIX count; an unreadable record is counted, never listed; foreign keys, note keys and bookmark keys are ignored. A key whose address part fails K1 counts as unreadable.
     K7  bookmarks: bookmarkState(address) -> "none" | "set" | "unreadable"; setBookmark(address) writes {v:1, at, created:now()} under BM_PREFIX + address (verified like K3; setting an existing bookmark writes nothing and keeps its created); clearBookmark like clearMark (K5); listBookmarks() -> { bookmarks: [{ address, created }] sorted by address, unreadable: <count> }. A bookmark record has EXACTLY v, at, created.
     K8  tally(marks, depthOf) -> { total: { followed, unsure, objected }, byDepth: { "<n>": { followed, unsure, objected } }, unplaced: <count> }: marks is the array listMarks gives; depthOf(address) returns a non-negative integer or anything else for "unknown" (unknown counts in total and in unplaced, not in byDepth); depthOf must be a function (else TypeError); an exception from depthOf propagates. Pure: no storage.
     K9  only its own two prefixes are ever written or removed: a note key (rdesk.v1.note.*), recent, stopped and any foreign key are untouched by every call.
     K3b  the clock: now() must give a non-empty string, else MarksError "bad-time" before any write; a now() that THROWS is also MarksError "bad-time" (every failure is a MarksError). createMarks(null) does not throw; its methods then throw storage-unavailable. A value from getItem that is not a string is "unreadable", never read as a record.
     K8b a mark whose state is not in the enum is not counted anywhere by tally (not in total, not in byDepth, not in unplaced) and depthOf is not called for it.
     K10 text only: marks.js holds no innerHTML, outerHTML, document, window, eval, Function(, fetch, XMLHttpRequest, localStorage name or network door; its only import is none (a leaf module). */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createMarks, tally, MarksError, MARK_PREFIX, BM_PREFIX, MARK_STATES, isAddress, ADDRESS_MAX } from "../marks.js";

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
const BAD = [undefined, null, 5, {}, ["a"], "", "~", "a~", "~" + H12, "a~b", "a~0123456789a", "a~0123456789ABC", "a~0123456789AB", "a~0123456789abc", "a~0123456789ab~0123456789ab", "a~~0123456789ab", "a\nb", "a\tb", "a\u0000b", "a\u007fb", "a\u0085b", "a\u009fb", "\r", "a".repeat(301), "\u{1F600}".repeat(301), "a\ud800b", "\udc00", "x~" + H12 + "~" + H12, "a".repeat(300) + "~0123456789AB", "a".repeat(300) + "~", "a".repeat(301) + "~" + H12];
const GOOD = ["st-a", "1.2", "a", "lean-000123", "New.grh", "Nat.Prime.two_le", "Foo.bar'", "\u03b1.\u03b2", "Real.\u00abweird name\u00bb", "A", "St-A", "a/b", "a#b", "a?b", "a b", " ", "..", ".a", "-a", "javascript:x", "a%7eb", "a".repeat(300), "\u{1F600}".repeat(300), "\u00e9\u00e9", "a\u2028b", "st-a~" + H12, "New.grh~" + H12, "\u03b1~" + H12];
const quota = () => { const e = new Error("quota"); e.name = "QuotaExceededError"; return e; };
const raw = (st, k) => st.m.get(k);

test("K0 exports and constants", () => {
  assert.equal(MARK_PREFIX, "rdesk.v1.mark."); assert.equal(BM_PREFIX, "rdesk.v1.bm."); assert.deepEqual([...MARK_STATES], ["followed", "unsure", "objected"]); assert.ok(Object.isFrozen(MARK_STATES));
  assert.equal(typeof isAddress, "function"); assert.equal(ADDRESS_MAX, 300); assert.ok(typeof tally === "function"); assert.ok(new MarksError("x", "y") instanceof Error);
});

test("K1 a bad address THROWS bad-address before any storage call, for marks and bookmarks; good addresses are accepted", () => {
  for (const bad of BAD) {
    const { st, m } = mk();
    for (const f of [() => m.setMark(bad, "followed"), () => m.markState(bad), () => m.clearMark(bad)]) assert.throws(f, (e) => e instanceof MarksError && e.code === "bad-address", JSON.stringify(bad));
    assert.equal(st.calls, 0, "storage touched for " + JSON.stringify(bad));
  }
  for (const bad of [...BAD, "st-a~" + H12, "a~" + H12]) { const { st, m } = mk(); for (const f of [() => m.setBookmark(bad), () => m.bookmarkState(bad), () => m.clearBookmark(bad)]) assert.throws(f, (e) => e.code === "bad-address", JSON.stringify(bad)); assert.equal(st.calls, 0); }
  const { m } = mk(); for (const ok of GOOD) assert.equal(m.markState(ok), "none", JSON.stringify(ok).slice(0, 40)); for (const ok of GOOD.filter((g) => !g.includes("~"))) assert.equal(m.bookmarkState(ok), "none");
  for (const bad of BAD) assert.equal(isAddress(bad), false, String(JSON.stringify(bad)).slice(0, 40)); for (const ok of GOOD) assert.equal(isAddress(ok), true);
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
  st.setItem = real; assert.equal(m.markState("st-a"), "followed"); assert.equal(typeof keep, "string"); assert.equal(m.markState("st-a"), "followed");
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
  st.m.set(MARK_PREFIX + "st-c", "junk"); st.m.set(MARK_PREFIX + "ST-D", JSON.stringify({ v: 1, at: "ST-D", state: "followed", updated: "x" })); st.m.set(MARK_PREFIX + "bad\nname", JSON.stringify({ v: 1, at: "bad\nname", state: "followed", updated: "x" })); st.m.set("rdesk.v1.note." + "a".repeat(32), "{}"); st.m.set(BM_PREFIX + "st-a", "{}"); st.m.set("rdesk.v1.recent", "[]"); st.m.set("other", "x");
  const r = m.listMarks(); assert.deepEqual(r.marks.map((x) => [x.address, x.state]), [["ST-D", "followed"], ["st-a", "followed"], ["st-a~" + H12, "objected"], ["st-b", "unsure"]]); assert.equal(r.unreadable, 2, "st-c junk and the key whose name holds a control character"); assert.ok(r.marks.every((x) => typeof x.updated === "string"));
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
  for (const bad of ["innerHTML", "outerHTML", "document", "window", "eval(", "Function(", "fetch", "XMLHttpRequest", "localStorage", "sessionStorage", "import ", "textContent", "href", "createElement", "setAttribute", "insertAdjacent", "<a ", "<img", "src="]) assert.ok(!src.includes(bad), bad);   // a stored name is data: this module builds no markup and no link (Zephyr, 42875)
});


const KEY = (a) => MARK_PREFIX + a; const BMK = (a) => BM_PREFIX + a;
test("K3b a write the store damages is undone: a truncated write restores the previous bytes, or removes the key when there were none; a readable record another tab wrote is left alone; a failing restore still ends in not-saved", () => {
  let { st, m } = mk(); m.setMark("st-a", "followed"); const keep = raw(st, KEY("st-a")); const real = st.setItem.bind(st);
  let once = 0; st.setItem = (k, v) => real(k, once++ === 0 ? String(v).slice(0, 12) : v); assert.throws(() => m.setMark("st-a", "objected"), (e) => e instanceof MarksError && e.code === "not-saved");
  assert.equal(raw(st, KEY("st-a")), keep); assert.equal(m.markState("st-a"), "followed"); st.setItem = real; assert.equal(m.setMark("st-a", "objected").state, "objected");
  ({ st, m } = mk()); const real2 = st.setItem.bind(st); st.setItem = (k, v) => real2(k, String(v).slice(0, 12)); assert.throws(() => m.setMark("st-b", "followed"), (e) => e.code === "not-saved");
  assert.equal(st.m.has(KEY("st-b")), false); assert.equal(m.markState("st-b"), "none"); assert.throws(() => m.setBookmark("st-b"), (e) => e.code === "not-saved"); assert.equal(st.m.has(BMK("st-b")), false); assert.equal(m.bookmarkState("st-b"), "none");
  ({ st, m } = mk()); const theirs = JSON.stringify({ v: 1, at: "st-c", state: "unsure", updated: "theirs" }); const real3 = st.setItem.bind(st); st.setItem = (k) => real3(k, theirs);
  assert.throws(() => m.setMark("st-c", "followed"), (e) => e.code === "not-saved"); assert.equal(raw(st, KEY("st-c")), theirs); assert.equal(m.markState("st-c"), "unsure");
  ({ st, m } = mk()); m.setMark("st-d", "followed"); const real4 = st.setItem.bind(st); let n = 0; st.setItem = (k, v) => { n += 1; if (n === 1) return real4(k, String(v).slice(0, 12)); throw new Error("restore refused"); };
  assert.throws(() => m.setMark("st-d", "objected"), (e) => e instanceof MarksError && e.code === "not-saved");
  ({ st, m } = mk()); m.setMark("st-e", "followed"); const real5 = st.setItem.bind(st); const keep5 = raw(st, KEY("st-e")); let k = 0; st.setItem = (key, v) => { k += 1; if (k === 1) return real5(key, String(v).slice(0, 12)); return real5(key, v); };
  assert.throws(() => m.setMark("st-e", "objected"), (e) => e.code === "not-saved"); assert.equal(raw(st, KEY("st-e")), keep5);
});

test("K3c every quota spelling is storage-full; any other write failure is storage-unavailable", () => {
  for (const e of [Object.assign(new Error("q"), { name: "QuotaExceededError" }), Object.assign(new Error("q"), { name: "NS_ERROR_DOM_QUOTA_REACHED" }), Object.assign(new Error("q"), { code: 22 }), Object.assign(new Error("q"), { code: 1014 })]) {
    const { st, m } = mk(); st.failSet = e; assert.throws(() => m.setMark("st-a", "followed"), (x) => x.code === "storage-full", JSON.stringify([e.name, e.code])); assert.throws(() => m.setBookmark("st-a"), (x) => x.code === "storage-full");
  }
  for (const e of [Object.assign(new Error("x"), { code: 5 }), Object.assign(new Error("x"), { name: "SecurityError" }), null, "string"]) { const { st, m } = mk(); st.failSet = e === null || typeof e === "string" ? new Error("x") : e; assert.throws(() => m.setMark("st-a", "followed"), (x) => x.code === "storage-unavailable"); }
});

test("K3d the clock: a now() that gives no non-empty string, or throws, is bad-time and writes nothing; createMarks(null) does not throw", () => {
  for (const bad of [() => "", () => 5, () => null, () => undefined, () => { throw new SyntaxError("clock"); }]) {
    const st = new Store(); const m = createMarks({ storage: st, now: bad });
    assert.throws(() => m.setMark("st-a", "followed"), (e) => e instanceof MarksError && e.code === "bad-time"); assert.throws(() => m.setBookmark("st-a"), (e) => e instanceof MarksError && e.code === "bad-time"); assert.equal(st.m.size, 0);
  }
  const none = createMarks(null); assert.throws(() => none.markState("st-a"), (e) => e.code === "storage-unavailable");
});

test("K4b a value from getItem that is not a string is unreadable, even when it would stringify to a good record", () => {
  const good = JSON.stringify({ v: 1, at: "st-a", state: "followed", updated: "x" }); const { st, m } = mk();
  for (const weird of [[good], { toString: () => good }, new String(good), 5, true, {}]) { st.getItem = (k) => (k === KEY("st-a") ? weird : null); assert.equal(m.markState("st-a"), "unreadable"); assert.throws(() => m.setMark("st-a", "objected"), (e) => e.code === "unreadable"); }
  const bm = JSON.stringify({ v: 1, at: "st-a", created: "x" }); for (const weird of [[bm], { toString: () => bm }]) { st.getItem = (k) => (k === BMK("st-a") ? weird : null); assert.equal(m.bookmarkState("st-a"), "unreadable"); }
});

test("K7b a well-formed bookmark stored under a STEP address is counted unreadable and never listed", () => {
  const { st, m } = mk(); const a = "st-a~" + H12; st.m.set(BMK(a), JSON.stringify({ v: 1, at: a, created: "x" })); m.setBookmark("st-b");
  const l = m.listBookmarks(); assert.deepEqual(l.bookmarks.map((b) => b.address), ["st-b"]); assert.equal(l.unreadable, 1);
});

test("K8b a mark with an unknown state is counted nowhere and depthOf is not asked about it", () => {
  const asked = []; const t = tally([{ address: "a", state: "followed" }, { address: "b", state: "understood" }, { address: "c", state: "__proto__" }, { address: "d", state: "constructor" }], (x) => { asked.push(x); return x === "a" ? 1 : null; });
  assert.deepEqual(t.total, { followed: 1, unsure: 0, objected: 0 }); assert.deepEqual(t.byDepth, { 1: { followed: 1, unsure: 0, objected: 0 } }); assert.equal(t.unplaced, 0); assert.deepEqual(asked, ["a"]);
  assert.equal({}.followed, undefined);
});

test("K3e a store that KEEPS damaging writes, so the undo is damaged too: the key is removed rather than left unreadable, the reader can mark again once the store recovers (the old mark is lost in that row, which is better than a lockout)", () => {
  for (const kind of ["mark", "bookmark"]) {
    const { st, m } = mk(); const addr = "st-a"; const key = kind === "mark" ? KEY(addr) : BMK(addr);
    if (kind === "mark") m.setMark(addr, "followed"); else m.setBookmark(addr);
    const real = st.setItem.bind(st); st.setItem = (k, v) => real(k, String(v).slice(0, 20));
    if (kind === "mark") assert.throws(() => m.setMark(addr, "objected"), (e) => e instanceof MarksError && e.code === "not-saved");
    else { st.m.delete(key); assert.throws(() => m.setBookmark(addr), (e) => e.code === "not-saved"); }
    assert.ok(!st.m.has(key) || (kind === "mark" ? m.markState(addr) : m.bookmarkState(addr)) !== "unreadable", "left unreadable bytes: " + kind);
    st.setItem = real; assert.doesNotThrow(() => (kind === "mark" ? m.setMark(addr, "objected") : m.setBookmark(addr)), "locked out: " + kind);
    assert.equal(kind === "mark" ? m.markState(addr) : m.bookmarkState(addr), kind === "mark" ? "objected" : "set");
  }
});

test("K6b a key that vanishes between the key listing and its read is skipped, not counted as unreadable and not listed (marks and bookmarks)", () => {
  const { st, m } = mk(); m.setMark("st-a", "followed"); m.setBookmark("st-a");
  const keys = [KEY("st-a"), KEY("st-ghost"), BMK("st-a"), BMK("st-ghost")]; Object.defineProperty(st, "length", { get: () => keys.length }); st.key = (i) => keys[i] ?? null;
  assert.deepEqual(m.listMarks().marks.map((x) => x.address), ["st-a"]); assert.equal(m.listMarks().unreadable, 0);
  assert.deepEqual(m.listBookmarks().bookmarks.map((x) => x.address), ["st-a"]); assert.equal(m.listBookmarks().unreadable, 0);
});

test("K1b a Lean name is a key: dots, an apostrophe, a non-ASCII letter, capitals and 300 characters round-trip exactly (mark, step mark, bookmark); '~' or a control character is refused", () => {
  const names = ["Nat.Prime.two_le", "Foo.bar'", "\u03b1", "New.\u03b1.\u03b2", "Real.\u00abweird name\u00bb", "A.B.C", "a".repeat(300), "\u{1F600}".repeat(300), "x#y?z/w%20"];
  const { st, m } = mk();
  for (const n of names) {
    const rec = m.setMark(n, "followed"); assert.deepEqual(rec, { v: 1, at: n, state: "followed", updated: rec.updated }); assert.equal(raw(st, MARK_PREFIX + n), JSON.stringify(rec)); assert.equal(m.markState(n), "followed");
    const srec = m.setMark(n + "~" + H12, "unsure"); assert.equal(srec.at, n + "~" + H12); assert.equal(m.markState(n + "~" + H12), "unsure");
    const b = m.setBookmark(n); assert.equal(b.at, n); assert.equal(raw(st, BM_PREFIX + n), JSON.stringify(b)); assert.equal(m.bookmarkState(n), "set");
  }
  const l = m.listMarks(); assert.equal(l.unreadable, 0); assert.deepEqual(l.marks.map((x) => x.address).sort(), [...names, ...names.map((n) => n + "~" + H12)].sort()); assert.deepEqual(m.listBookmarks().bookmarks.map((x) => x.address).sort(), [...names].sort());
  for (const n of names) { assert.equal(m.clearMark(n + "~" + H12), true); assert.equal(m.clearMark(n), true); assert.equal(m.clearBookmark(n), true); } assert.deepEqual([...st.m.keys()], []);
  for (const bad of ["a~b", "a\u0000", "a\u001fb", "a\u007f", "a\u0080", "a".repeat(301), "\u{1F600}".repeat(301), "a\ud800", "\udfff"]) { const t = mk(); assert.throws(() => t.m.setMark(bad, "followed"), (e) => e.code === "bad-address"); assert.throws(() => t.m.setBookmark(bad), (e) => e.code === "bad-address"); assert.equal(t.st.calls, 0); }
});

test("K1c a stored key whose name is not a valid name is counted unreadable and never listed, for marks and bookmarks; a name that looks like another prefix stays inside its own", () => {
  const { st, m } = mk(); const rec = (k, extra = {}) => JSON.stringify({ v: 1, at: k, state: "followed", updated: "x", ...extra });
  st.m.set(MARK_PREFIX + "ctl\u0000", rec("ctl\u0000")); st.m.set(MARK_PREFIX + "", rec("")); st.m.set(MARK_PREFIX + "a".repeat(301), rec("a".repeat(301))); st.m.set(MARK_PREFIX + "x~short", rec("x~short"));
  st.m.set(BM_PREFIX + "ctl\u0000", JSON.stringify({ v: 1, at: "ctl\u0000", created: "x" })); st.m.set(BM_PREFIX + "a~" + H12, JSON.stringify({ v: 1, at: "a~" + H12, created: "x" }));
  m.setMark("rdesk.v1.note.aaaa", "followed"); m.setMark("rdesk.v1.bm.x", "objected"); m.setBookmark("rdesk.v1.mark.x");
  const l = m.listMarks(); assert.deepEqual(l.marks.map((x) => x.address).sort(), ["rdesk.v1.bm.x", "rdesk.v1.note.aaaa"]); assert.equal(l.unreadable, 4);
  const b = m.listBookmarks(); assert.deepEqual(b.bookmarks.map((x) => x.address), ["rdesk.v1.mark.x"]); assert.equal(b.unreadable, 2);
  assert.equal(raw(st, MARK_PREFIX + "ctl\u0000"), rec("ctl\u0000"));
});

/* ---- D1 (profile part D): put-APIs, so a merged item is stored with the time it already has. Contract, written before the code:
   K11 putMark(address, state, updated) -> the record. Validation before ANY storage call: a bad address is MarksError "bad-address", a state not in the enum "bad-state", an `updated` that is not a non-empty string "bad-time".
       It never calls now(). It writes exactly one key MARK_PREFIX + address with the JSON text of { v:1, at:address, state, updated } (key order v, at, state, updated), verified and undone like setMark (K3, K3b, K3c, K3e).
       When the SAME record is already stored it writes nothing and returns it. A DIFFERENT readable record is replaced exactly (state and time as given; the caller has decided). An UNREADABLE record is never changed: "unreadable", bytes untouched.
   K12 putBookmark(address, created): the same for a bookmark: a statement address only (a step address is "bad-address"), { v:1, at, created }, "bad-time" for a bad `created`, no now(), identical record writes nothing, a different readable one is replaced, unreadable untouched.
   K13 nothing else is touched: every other key (notes, recent, stopped, the other prefix, foreign keys) is unchanged by every put; listMarks and listBookmarks see the put records with exactly the given times. */
test("K11a putMark writes exactly one key with exactly this JSON and the GIVEN time; it returns the record and never asks the clock", () => {
  const st = new Store(); const m = createMarks({ storage: st, now: () => { throw new Error("the clock must not be asked"); } });
  const rec = m.putMark("st-a", "unsure", "2020-05-06T07:08:09.123Z");
  assert.deepEqual(rec, { v: 1, at: "st-a", state: "unsure", updated: "2020-05-06T07:08:09.123Z" });
  assert.equal(raw(st, MARK_PREFIX + "st-a"), '{"v":1,"at":"st-a","state":"unsure","updated":"2020-05-06T07:08:09.123Z"}'); assert.equal(st.m.size, 1);
  const step = m.putMark("st-a~" + H12, "followed", "2020-05-06T07:08:09Z"); assert.equal(raw(st, MARK_PREFIX + "st-a~" + H12), '{"v":1,"at":"st-a~' + H12 + '","state":"followed","updated":"2020-05-06T07:08:09Z"}'); assert.equal(step.state, "followed");
  assert.equal(m.markState("st-a"), "unsure"); assert.deepEqual(m.listMarks().marks.map((x) => [x.address, x.state, x.updated]), [["st-a", "unsure", "2020-05-06T07:08:09.123Z"], ["st-a~" + H12, "followed", "2020-05-06T07:08:09Z"]]);
});
test("K11b the same record again writes nothing; a different readable record is replaced exactly; an unreadable record is never changed", () => {
  const { st, m } = mk(); m.putMark("st-a", "followed", "2020-01-01T00:00:00.000Z"); const before = st.calls, text = raw(st, KEY("st-a"));
  const set = st.setItem.bind(st); let writes = 0; st.setItem = (k, v) => { writes += 1; return set(k, v); };
  m.putMark("st-a", "followed", "2020-01-01T00:00:00.000Z"); assert.equal(writes, 0, "the same record: no write"); assert.equal(raw(st, KEY("st-a")), text); assert.ok(st.calls > before, "it did read");
  assert.equal(m.putMark("st-a", "objected", "2019-01-01T00:00:00.000Z").state, "objected"); assert.equal(writes, 1, "a different record is written, even with an EARLIER time (the caller decided)"); assert.equal(m.listMarks().marks[0].updated, "2019-01-01T00:00:00.000Z");
  m.putMark("st-a", "objected", "2020-01-01T00:00:00.000Z"); assert.equal(writes, 2, "same state, other time: written");
  st.m.set(KEY("st-b"), "{not json"); assert.throws(() => m.putMark("st-b", "followed", "2020-01-01T00:00:00.000Z"), (e) => e instanceof MarksError && e.code === "unreadable"); assert.equal(raw(st, KEY("st-b")), "{not json");
  st.m.set(KEY("st-c"), JSON.stringify({ v: 1, at: "other", state: "followed", updated: "x" })); assert.throws(() => m.putMark("st-c", "followed", "2020-01-01T00:00:00.000Z"), (e) => e.code === "unreadable");
});
test("K11c bad arguments throw BEFORE any storage call: bad-address, bad-state, bad-time", () => {
  const { st, m } = mk(); const T = "2020-01-01T00:00:00.000Z";
  for (const a of BAD) assert.throws(() => m.putMark(a, "followed", T), (e) => e instanceof MarksError && e.code === "bad-address", JSON.stringify(a));
  for (const s of [undefined, null, 5, "", "in progress", "not sure", "Followed", {}]) assert.throws(() => m.putMark("st-a", s, T), (e) => e.code === "bad-state", JSON.stringify(s));
  for (const t of [undefined, null, 5, "", {}, []]) assert.throws(() => m.putMark("st-a", "followed", t), (e) => e.code === "bad-time", JSON.stringify(t));
  assert.equal(st.calls, 0, "no storage call at all"); assert.equal(st.m.size, 0);
});
test("K11d the write is verified and undone like setMark: not-saved, storage-full, storage-unavailable, a truncated write restores the old bytes, a store that damages the undo too loses the key", () => {
  const T = "2020-01-01T00:00:00.000Z";
  let { st, m } = mk(); st.setItem = () => {}; assert.throws(() => m.putMark("st-a", "followed", T), (e) => e.code === "not-saved"); assert.equal(st.m.size, 0);
  ({ st, m } = mk()); st.failSet = quota(); assert.throws(() => m.putMark("st-a", "followed", T), (e) => e.code === "storage-full");
  ({ st, m } = mk()); st.failSet = new Error("denied"); assert.throws(() => m.putMark("st-a", "followed", T), (e) => e.code === "storage-unavailable");
  ({ st, m } = mk()); st.failGet = new Error("denied"); assert.throws(() => m.putMark("st-a", "followed", T), (e) => e.code === "storage-unavailable");
  assert.throws(() => createMarks({ storage: null, now }).putMark("st-a", "followed", T), (e) => e.code === "storage-unavailable");
  ({ st, m } = mk()); m.putMark("st-a", "followed", T); const keep = raw(st, KEY("st-a")); const real = st.setItem.bind(st); let once = 0; st.setItem = (k, v) => real(k, once++ === 0 ? String(v).slice(0, 12) : v);
  assert.throws(() => m.putMark("st-a", "objected", "2021-01-01T00:00:00.000Z"), (e) => e.code === "not-saved"); assert.equal(raw(st, KEY("st-a")), keep);
  ({ st, m } = mk()); const real2 = st.setItem.bind(st); st.setItem = (k, v) => real2(k, String(v).slice(0, 12)); assert.throws(() => m.putMark("st-b", "followed", T), (e) => e.code === "not-saved"); assert.equal(st.m.has(KEY("st-b")), false);
  ({ st, m } = mk()); m.putMark("st-c", "followed", T); const real3 = st.setItem.bind(st); st.setItem = (k, v) => real3(k, String(v).slice(0, 12)); assert.throws(() => m.putMark("st-c", "objected", "2021-01-01T00:00:00.000Z"), (e) => e.code === "not-saved"); assert.equal(st.m.has(KEY("st-c")), false, "the damaged undo ends in no key rather than bytes nobody can read");
});
test("K12 putBookmark: exactly {v,at,created} with the given time, a statement address only, no clock, the same record writes nothing, a different one is replaced, unreadable is untouched, bad arguments throw first", () => {
  const st = new Store(); const m = createMarks({ storage: st, now: () => { throw new Error("no clock"); } }); const T = "2020-05-06T07:08:09.123Z";
  assert.deepEqual(m.putBookmark("st-a", T), { v: 1, at: "st-a", created: T }); assert.equal(raw(st, BM_PREFIX + "st-a"), '{"v":1,"at":"st-a","created":"' + T + '"}');
  const set = st.setItem.bind(st); let writes = 0; st.setItem = (k, v) => { writes += 1; return set(k, v); };
  m.putBookmark("st-a", T); assert.equal(writes, 0); m.putBookmark("st-a", "2019-01-01T00:00:00.000Z"); assert.equal(writes, 1); assert.equal(m.listBookmarks().bookmarks[0].created, "2019-01-01T00:00:00.000Z");
  st.m.set(BM_PREFIX + "st-b", "{bad"); assert.throws(() => m.putBookmark("st-b", T), (e) => e.code === "unreadable"); assert.equal(raw(st, BM_PREFIX + "st-b"), "{bad");
  const calls = st.calls;
  assert.throws(() => m.putBookmark("st-a~" + H12, T), (e) => e.code === "bad-address"); for (const a of BAD) assert.throws(() => m.putBookmark(a, T), (e) => e.code === "bad-address", JSON.stringify(a));
  for (const t of [undefined, null, 5, ""]) assert.throws(() => m.putBookmark("st-a", t), (e) => e.code === "bad-time"); assert.equal(st.calls, calls, "no storage call for a bad argument");
  const q = mk(); q.st.failSet = quota(); assert.throws(() => q.m.putBookmark("st-a", T), (e) => e.code === "storage-full");
  const d = mk(); const real = d.st.setItem.bind(d.st); d.st.setItem = (k, v) => real(k, String(v).slice(0, 12)); assert.throws(() => d.m.putBookmark("st-a", T), (e) => e.code === "not-saved"); assert.equal(d.st.m.has(BM_PREFIX + "st-a"), false);
});
test("K13 a put touches only its own key: notes, recent, stopped, the other prefix and foreign keys are unchanged", () => {
  const { st, m } = mk(); for (const [k, v] of [["rdesk.v1.note.x", "n"], ["rdesk.v1.recent", "[]"], ["rdesk.v1.stopped", "null"], ["foreign", "f"], [BM_PREFIX + "other", JSON.stringify({ v: 1, at: "other", created: "c" })]]) st.m.set(k, v);
  const before = new Map(st.m); m.putMark("st-a", "followed", "2020-01-01T00:00:00.000Z"); m.putBookmark("st-b", "2020-01-01T00:00:00.000Z");
  const added = [...st.m.keys()].filter((k) => !before.has(k)).sort(); assert.deepEqual(added, [BM_PREFIX + "st-b", MARK_PREFIX + "st-a"]);
  for (const [k, v] of before) assert.equal(st.m.get(k), v, k);
});
