/* Behaviour that a review found unpinned. KNOWN LIMIT cells pin what the module does today and are not what a reader would wish for; changing one is a design decision.
     L1  a pair seen once is never acted on again: a mark or bookmark removed in the new layout and later set again on an old page to the SAME value is not copied, and no report counts it.
     L2  a sky mark that a later page pair replaces is not offered to the unplaced record and is counted nowhere; it stays only in sky.marks.
     G1  a seen set that another tab wrote, readable and different from ours, is left as it is.
     G2  an unreadable stored mark is not in pending.
     G3  an owed pair is offered once and taken off the list, also when the record cannot take it. */
import test from "node:test";
import assert from "node:assert/strict";
import { openMarks, SKY_KEY, UNPLACED_KEY, SENTINEL, BETA0_SHA } from "../skymigrate.js";
import { createMarks, MARK_PREFIX } from "../marks.js";

const PM = "rdesk.v1.marks", PB = "rdesk.v1.bookmarks", SEEN = "rdesk.v1.migrated_seen";
const T1 = "2026-11-29T10:00:00.000Z";
const NAMES = Array.from({ length: 8 }, (_, i) => "Name.s" + i);
const quota = () => Object.assign(new Error("quota"), { name: "QuotaExceededError" });
class Store {
  constructor(init = {}) { this.m = new Map(Object.entries(init)); this.fail = null; this.mangle = null; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { if (this.fail && this.fail(k)) throw quota(); this.m.set(k, this.mangle ? this.mangle(k, String(v)) : String(v)); }
  removeItem(k) { this.m.delete(k); }
}
const set = (s, key, value) => s.m.set(key, JSON.stringify(value));
const open = (s) => openMarks({ storage: s, names: NAMES, nodeOrderSha256: BETA0_SHA });
const marksOf = (s) => createMarks({ storage: s });
const words = (s) => marksOf(s).listMarks().marks.map((m) => [m.address, m.state]);
const seen = (s) => JSON.parse(s.m.get(SEEN));
const allZero = (r) => {
  assert.deepEqual([r.pageMigration.ok, r.skyMigration.ok], [true, true]);
  for (const part of [r.pageMigration.marks, r.pageMigration.bookmarks]) assert.deepEqual(part, { copied: 0, skipped: 0, unreadableStored: 0, recordUnreadable: false });
  assert.deepEqual([r.pageMigration.notRecorded, r.skyMigration.notRecorded, r.skyMigration.placed, r.skyMigration.unplaced, r.skyMigration.notKept, r.skyMigration.deferred], [0, 0, 0, 0, 0, 0]);
};
/* copy; remove in the new layout; remove on the old page; open; set the same value on the old page again; open */
function again(key, on, off, remove) {
  const s = new Store(); set(s, key, on); open(s); remove(marksOf(s)); set(s, key, off); open(s); set(s, key, on); return { s, r: open(s) };
}

test("KNOWN LIMIT L1, page mark: removed and then set to the same word on the old page, it is never copied again, and nothing counts it", () => {
  const { s, r } = again(PM, { "A.a|node": "follow" }, {}, (m) => m.clearMark("A.a"));
  assert.deepEqual(words(s), []); allZero(r);
});
test("KNOWN LIMIT L1, bookmark: switched off and on again, it is never copied again, and nothing counts it", () => {
  const { s, r } = again(PB, ["B.b"], [], (m) => m.clearBookmark("B.b"));
  assert.deepEqual(marksOf(s).listBookmarks().bookmarks, []); allZero(r);
});
test("KNOWN LIMIT L1, sky mark: removed and then set to the same word on the sky page, it is never copied again, and nothing counts it", () => {
  const { s, r } = again(SKY_KEY, { 0: "understood" }, {}, (m) => m.clearMark("Name.s0"));
  assert.deepEqual(words(s), []); allZero(r);
});
test("L1 the bound on 'an old page can add doubt': only a word not yet seen for that address adds it", () => {
  const s = new Store(); set(s, PM, { "A.a|node": "object" }); open(s); marksOf(s).putMark("A.a", "followed", SENTINEL); set(s, PM, {}); open(s);
  set(s, PM, { "A.a|node": "object" }); open(s); assert.deepEqual(words(s), [["A.a", "followed"]], "a seen word adds nothing");
  set(s, PM, { "A.a|node": "question" }); open(s); assert.deepEqual(words(s), [["A.a", "unsure"]], "an unseen word does");
});
test("KNOWN LIMIT L2: the sky placed a star in an earlier run and a page pair replaces it later: the sky word is in no record the store reads and no report counts it", () => {
  for (const [skyWord, pageWord, state] of [["objected", "follow", "followed"], ["understood", "object", "objected"]]) {
    const s = new Store(); set(s, SKY_KEY, { 0: skyWord }); open(s); set(s, PM, { "Name.s0|node": pageWord }); const r = open(s);
    assert.deepEqual(words(s), [["Name.s0", state]]); assert.equal(s.m.has(UNPLACED_KEY), false); assert.deepEqual([r.skyMigration.unplaced, r.skyMigration.notKept], [0, 0]);
    assert.deepEqual(seen(s).sky, [["0", skyWord]]); assert.equal(s.m.get(SKY_KEY), JSON.stringify({ 0: skyWord }));
  }
});

const OTHER_TAB = JSON.stringify({ v: 1, page: [["Other.tab", "follow"]], bookmarks: [], sky: [], skyOwed: [] });
test("G1 another tab's readable seen set is left as it is, whether or not we found one before", () => {
  for (const before of [null, JSON.stringify({ v: 1, page: [], bookmarks: ["Old.one"], sky: [], skyOwed: [] })]) {
    const s = new Store(); set(s, PM, { "A.a|node": "follow" }); if (before !== null) s.m.set(SEEN, before);
    s.mangle = (k, v) => (k === SEEN ? OTHER_TAB : v); const r = open(s);
    assert.equal(r.pageMigration.ok, false); assert.equal(s.m.get(SEEN), OTHER_TAB, String(before));
  }
});
test("G2 an unreadable stored mark is not pending: it is decided by nobody, and the sky is not asked to defer it", () => {
  const s = new Store(); set(s, PM, { "Name.s0|node": "follow" }); set(s, SKY_KEY, { 0: "objected" }); s.m.set(MARK_PREFIX + "Name.s0", "{junk");
  const r = open(s); assert.deepEqual(r.pageMigration.pending, []); assert.equal(r.skyMigration.deferred, 0); assert.equal(r.skyMigration.unplaced, 1);
});
test("G3 an owed pair is offered once: when the record cannot take it, it leaves the owed list, is counted by that run, and is not offered again even after the record is gone", () => {
  const s = new Store(); set(s, SKY_KEY, { 0: "objected" }); marksOf(s).putMark("Name.s0", "followed", T1); s.fail = (k) => k === UNPLACED_KEY; open(s); s.fail = null;
  const foreign = { v: 1, node_order_sha256: null, marks: { 7: "objected" } }; set(s, UNPLACED_KEY, foreign);
  const r = open(s); assert.deepEqual([r.skyMigration.ok, r.skyMigration.unplaced, r.skyMigration.notKept], [true, 0, 1]); assert.deepEqual(seen(s).skyOwed, []);
  s.m.delete(UNPLACED_KEY); const later = open(s); assert.deepEqual([later.skyMigration.unplaced, later.skyMigration.notKept], [0, 0]); assert.equal(s.m.has(UNPLACED_KEY), false);
});
