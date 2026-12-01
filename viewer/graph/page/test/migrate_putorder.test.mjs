/* What needs no put is decided, and recorded, before the first put. Written BEFORE the fix (contract-first), from a review finding: one failed put ended a loop, so later pairs on stars that already held a mark were never recorded, and a removal made afterwards was undone by the next run.
   CONTRACT
     P1  page records: every pair and bookmarked star that needs no put is decided, and the seen set written with them, before the first put. A failed mark put does not stop the bookmarks that need no put.
     P2  sky.marks: the same. A pair whose star already holds a mark needs no put, also when openMarks asks the sky to defer that star; only a pair whose star holds nothing is deferred.
     P3  a pair that does need a put is not decided before its put lands. A page pair on a sky-stamped mark needs one. */
import test from "node:test";
import assert from "node:assert/strict";
import { openMarks, createSkyMigration, SKY_KEY, UNPLACED_KEY, SENTINEL, SKY_SENTINEL, BETA0_SHA } from "../skymigrate.js";
import { createMarks, MARK_PREFIX, BM_PREFIX } from "../marks.js";

const PM = "rdesk.v1.marks", PB = "rdesk.v1.bookmarks", SEEN = "rdesk.v1.migrated_seen";
const T1 = "2026-11-29T10:00:00.000Z";
const NAMES = Array.from({ length: 8 }, (_, i) => "Name.s" + i);
const quota = () => Object.assign(new Error("quota"), { name: "QuotaExceededError" });
class Store {
  constructor(init = {}) { this.m = new Map(Object.entries(init)); this.fail = null; this.log = []; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { if (this.fail && this.fail(k)) throw quota(); this.log.push(k); this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}
const live = (marks, bookmarks, sky) => {
  const init = {};
  if (marks !== undefined) init[PM] = JSON.stringify(marks);
  if (bookmarks !== undefined) init[PB] = JSON.stringify(bookmarks);
  if (sky !== undefined) init[SKY_KEY] = JSON.stringify(sky);
  return new Store(init);
};
const open = (s, over = {}) => openMarks({ storage: s, names: NAMES, nodeOrderSha256: BETA0_SHA, ...over });
const marksOf = (s) => createMarks({ storage: s });
const listed = (s) => marksOf(s).listMarks().marks.map((m) => [m.address, m.state, m.updated]);
const words = (s) => marksOf(s).listMarks().marks.map((m) => [m.address, m.state]);
const bms = (s) => marksOf(s).listBookmarks().bookmarks.map((b) => b.address);
const seen = (s) => (s.m.has(SEEN) ? JSON.parse(s.m.get(SEEN)) : { page: [], bookmarks: [], sky: [], skyOwed: [] });

/* ---- the first sequence: the page records ---- */
const scene1 = () => {
  const s = live({ "A.a|node": "follow", "B.b|node": "object" }, ["C.c", "D.d"]);
  marksOf(s).putMark("B.b", "followed", T1); marksOf(s).putBookmark("C.c", T1);
  return s;
};
function sequence1(failKey) {
  const s = scene1(); if (failKey) s.fail = (k) => k === failKey; const first = open(s);
  marksOf(s).clearMark("B.b"); marksOf(s).clearBookmark("C.c"); s.fail = null; const second = open(s);
  return { s, first, second };
}
test("P1 sequence 1: the put for A.a fails; the held mark B.b and the held bookmark C.c are removed; the next run brings neither back", () => {
  const { s, first } = sequence1(MARK_PREFIX + "A.a"); assert.equal(first.pageMigration.ok, false);
  assert.deepEqual(words(s), [["A.a", "followed"]]); assert.deepEqual(bms(s), ["D.d"]);
});
test("P1 control for sequence 1: with no failed put the removals stay", () => {
  const { s, first } = sequence1(null); assert.equal(first.pageMigration.ok, true); assert.deepEqual(words(s), [["A.a", "followed"]]); assert.deepEqual(bms(s), ["D.d"]);
});
test("P3 control for sequence 1: what needed a put is not recorded when the put failed, bookmarks included; what needed none is", () => {
  const s = scene1(); s.fail = (k) => k === MARK_PREFIX + "A.a"; const r = open(s);
  assert.deepEqual(seen(s).page, [["B.b", "object"]]); assert.deepEqual(seen(s).bookmarks, ["C.c"]); assert.deepEqual(r.pageMigration.pending, ["A.a"]); assert.equal(r.pageMigration.notRecorded, 0);
});
test("P1 a failed BOOKMARK put leaves a later held bookmark decided", () => {
  const s = live(undefined, ["A.a", "C.c"]); marksOf(s).putBookmark("C.c", T1); s.fail = (k) => k === BM_PREFIX + "A.a"; open(s);
  marksOf(s).clearBookmark("C.c"); s.fail = null; open(s); assert.deepEqual(bms(s), ["A.a"]);
});
test("P1 what needs no put is in the stored seen set before the first put", () => {
  const s = scene1(); s.log = []; open(s);
  assert.deepEqual(s.log, [SEEN, MARK_PREFIX + "A.a", BM_PREFIX + "D.d", SEEN]);
});
test("P1 so a held pair stays removed even when the puts land and the last seen-set write fails", () => {
  const s = scene1(); s.fail = (k) => k === SEEN && s.m.has(MARK_PREFIX + "A.a"); const r = open(s); assert.equal(r.pageMigration.ok, false); assert.equal(r.pageMigration.notRecorded, 2);
  marksOf(s).clearMark("B.b"); marksOf(s).clearBookmark("C.c"); s.fail = null; open(s); assert.deepEqual(words(s), [["A.a", "followed"]]); assert.deepEqual(bms(s), ["D.d"]);
});
test("P1 an early write that fails once is tried again by the last write: the run is ok, with everything recorded", () => {
  const s = scene1(); let once = true; s.fail = (k) => { if (k === SEEN && once) { once = false; return true; } return false; };
  const r = open(s); assert.deepEqual([r.pageMigration.ok, r.pageMigration.notRecorded], [true, 0]); assert.deepEqual(seen(s).page, [["A.a", "follow"], ["B.b", "object"]]); assert.deepEqual(seen(s).bookmarks, ["C.c", "D.d"]);
});

/* ---- the second sequence: sky.marks, with names passed on every open ---- */
function sequence2(failKey) {
  const s = live({ "Name.s1|node": "follow" }, undefined, { 0: "understood", 1: "objected" }); if (failKey) s.fail = (k) => k === failKey; const first = open(s);
  marksOf(s).clearMark("Name.s1"); s.fail = null; const second = open(s);
  return { s, first, second };
}
test("P2 sequence 2: the put for star 0 fails; the page mark Name.s1 is removed; the next run does not bring the sky's word back there, and the unplaced record still gets it", () => {
  const { s, first } = sequence2(MARK_PREFIX + "Name.s0"); assert.equal(first.skyMigration.ok, false);
  assert.deepEqual(words(s), [["Name.s0", "followed"]]); assert.deepEqual(JSON.parse(s.m.get(UNPLACED_KEY)).marks, { 1: "objected" }); assert.deepEqual(seen(s).skyOwed, []);
});
test("P2 control for sequence 2: with no failed put the removal stays", () => {
  const { s, first } = sequence2(null); assert.equal(first.skyMigration.ok, true); assert.deepEqual(words(s), [["Name.s0", "followed"]]); assert.deepEqual(JSON.parse(s.m.get(UNPLACED_KEY)).marks, { 1: "objected" });
});
test("P2 the held sky pair is stored, and owed to the unplaced record, before the first put; a held pair stays removed even when the puts land and the last write fails", () => {
  const s = live(undefined, undefined, { 0: "understood", 1: "objected" }); marksOf(s).putMark("Name.s1", "followed", T1); s.log = [];
  s.fail = (k) => k === SEEN && s.m.has(MARK_PREFIX + "Name.s0"); const r = open(s); assert.equal(r.skyMigration.notRecorded, 1);
  assert.deepEqual(s.log.slice(0, 2), [SEEN, MARK_PREFIX + "Name.s0"]); assert.deepEqual([seen(s).sky, seen(s).skyOwed], [[["1", "objected"]], [["1", "objected"]]]);
  marksOf(s).clearMark("Name.s1"); s.fail = null; open(s); assert.deepEqual(words(s), [["Name.s0", "followed"]]); assert.deepEqual(seen(s).skyOwed, []);
});
test("P2 after a clean run nothing is left owed, although held pairs are listed as owed before the puts", () => {
  const s = live(undefined, undefined, { 0: "understood", 1: "objected" }); marksOf(s).putMark("Name.s1", "followed", T1); open(s);
  assert.deepEqual(seen(s).sky, [["0", "understood"], ["1", "objected"]]); assert.deepEqual(seen(s).skyOwed, []);
});
test("P3 two indexes for one star: when the put for it fails, neither pair is recorded", () => {
  const s = live(undefined, undefined, { 0: "understood", 1: "objected" }); s.fail = (k) => k === MARK_PREFIX + "Name.d";
  const r = open(s, { names: ["Name.d", "Name.d"] }); assert.equal(r.skyMigration.ok, false); assert.deepEqual(seen(s).sky, []);
});
test("P3 two indexes for one star: once its put lands both are decided, also when a later put fails", () => {
  const s = live(undefined, undefined, { 0: "understood", 1: "objected", 2: "objected" }); s.fail = (k) => k === MARK_PREFIX + "Name.e";
  open(s, { names: ["Name.d", "Name.d", "Name.e"] }); assert.deepEqual(seen(s).sky, [["0", "understood"], ["1", "objected"]]); assert.deepEqual(seen(s).skyOwed, [["1", "objected"]]);
});

/* ---- the same shape with the two stamps: a page pair on a sky-stamped mark DOES need a put ---- */
const skyHeld = (pageWord) => {
  const s = live({ "A.a|node": "follow", "Name.s1|node": pageWord, "B.b|node": "object" }); marksOf(s).putMark("Name.s1", "followed", SKY_SENTINEL); marksOf(s).putMark("B.b", "followed", T1); return s;
};
test("P3 a page pair on a sky-stamped mark, the same word too, is not decided before its put: a put that fails earlier leaves it open, and the retry restamps the mark", () => {
  for (const [word, state] of [["follow", "followed"], ["object", "objected"]]) {
    const s = skyHeld(word); s.fail = (k) => k === MARK_PREFIX + "A.a"; const r = open(s, { names: null });
    assert.deepEqual(seen(s).page, [["B.b", "object"]], word); assert.deepEqual(r.pageMigration.pending, ["A.a", "Name.s1"]);
    s.fail = null; open(s, { names: null }); assert.deepEqual(listed(s).find((m) => m[0] === "Name.s1"), ["Name.s1", state, SENTINEL]);
  }
});
test("KNOWN LIMIT: a page pair whose put on a sky-stamped mark never landed is still new, so it is copied after the reader removes that mark", () => {
  const s = skyHeld("follow"); s.fail = (k) => k === MARK_PREFIX + "A.a"; open(s, { names: null }); marksOf(s).clearMark("Name.s1"); s.fail = null; open(s, { names: null });
  assert.deepEqual(listed(s).find((m) => m[0] === "Name.s1"), ["Name.s1", "followed", SENTINEL]);
});
test("P2 a deferred star that already holds a mark: the sky pair needs no put, so it is decided as held, and removing the mark (here and on the old page) leaves the star empty", () => {
  for (const [time, skyWord] of [[SKY_SENTINEL, "objected"], [SKY_SENTINEL, "understood"], [SENTINEL, "not sure"]]) {
    const s = live({ "Name.s0|node": "object" }, undefined, { 0: skyWord }); marksOf(s).putMark("Name.s0", "followed", time); s.fail = (k) => k === MARK_PREFIX + "Name.s0";
    const r = open(s); assert.deepEqual([r.pageMigration.ok, r.skyMigration.deferred], [false, 0], time + " " + skyWord); assert.deepEqual(seen(s).sky, [["0", skyWord]]);
    assert.deepEqual(JSON.parse(s.m.get(UNPLACED_KEY)).marks, { 0: skyWord }, "held, not the sky's own work: the page mark is still to come");
    marksOf(s).clearMark("Name.s0"); s.m.set(PM, "{}"); s.fail = null; open(s); assert.deepEqual(words(s), []);
  }
});
test("P2 control: a deferred star that holds nothing is still deferred and not recorded", () => {
  const s = live({ "Name.s0|node": "object" }, undefined, { 0: "understood" }); s.fail = (k) => k === MARK_PREFIX + "Name.s0"; const r = open(s);
  assert.equal(r.skyMigration.deferred, 1); assert.deepEqual(seen(s).sky, []);
});
test("P2 createSkyMigration with defer, alone: held is decided, empty is deferred", () => {
  const s = live(undefined, undefined, { 0: "objected", 1: "objected" }); marksOf(s).putMark("Name.s0", "followed", T1);
  const r = createSkyMigration({ storage: s, names: NAMES, nodeOrderSha256: BETA0_SHA, defer: ["Name.s0", "Name.s1"] }).run();
  assert.equal(r.deferred, 1); assert.deepEqual(seen(s).sky, [["0", "objected"]]); assert.deepEqual(seen(s).skyOwed, [["0", "objected"]]);
});
