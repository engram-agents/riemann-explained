/* Three later rulings on the two migrations (profile design v1.9, section 4). Written BEFORE the code (contract-first).
   CONTRACT
     R3  marks copied from sky.marks carry SKY_SENTINEL "1969-12-31T00:00:00Z"; marks and bookmarks copied from the page records keep SENTINEL "1970-01-01T00:00:00Z". So a page pair beats a sky pair whatever the run order, and any real time beats both.
         A new PAGE pair on an address holding a sky-stamped mark takes the page word whatever it is, and the mark gets the page stamp (also when the word is the same). A sky pair never overwrites a held mark; only a sky-stamped mark with the same word is the sky's own work.
         Between two computers: two sky-stamped words merge to the more doubtful, a page-stamped one beats a sky-stamped one, a real one beats both, in both load orders; by merge, by the store's apply alone, and by the two together.
     R4  each migration report has notRecorded, a whole number: the pairs this run decided that are not in the stored seen set when it ends. 0 when all were recorded or nothing was new. It is in every report, of every shape.
     R5  a sky entry "in progress" that the unplaced record holds counts in unplaced (kept, not placed), never in notKept; it is held by a usable record with no build hash or with beta 0's. One the record does not hold stays in notKept. The record is never rewritten. */
import test from "node:test";
import assert from "node:assert/strict";
import * as sm from "../skymigrate.js";
import { createMarks, MARK_PREFIX } from "../marks.js";
import { createProfileStore } from "../profilestore.js";
import { mergeProfile } from "../profilemerge.js";
import { readProfile, writeProfile, compareTimes } from "../profile.js";

const { openMarks, createSkyMigration, SKY_KEY, UNPLACED_KEY, SENTINEL, BETA0_SHA } = sm;
const PM = "rdesk.v1.marks", PB = "rdesk.v1.bookmarks", SEEN = "rdesk.v1.migrated_seen";
const PAGE_TIME = "1970-01-01T00:00:00Z", SKY_TIME = "1969-12-31T00:00:00Z";
const T1 = "2026-11-29T10:00:00.000Z";
const H = "3f9a0c1b2d4e";
const NAMES = Array.from({ length: 8 }, (_, i) => "Name.s" + i);
const OTHER_SHA = "0".repeat(64);
const quota = () => Object.assign(new Error("quota"), { name: "QuotaExceededError" });

/* hooks: fail(key, n) throws before storing; failAfter(key, n) stores and then throws; drop(key) keeps the old value; mangle(key, text) is what is really stored; failRead(key, nth read of that key) throws */
class Store {
  constructor(init = {}) { this.m = new Map(Object.entries(init)); this.calls = 0; this.reads = new Map(); this.fail = null; this.failAfter = null; this.drop = null; this.mangle = null; this.failRead = null; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) {
    const n = this.reads.get(k) || 0; this.reads.set(k, n + 1);
    if (this.failRead && this.failRead(k, n)) throw new Error("read refused");
    return this.m.has(k) ? this.m.get(k) : null;
  }
  setItem(k, v) {
    const n = this.calls; this.calls += 1;
    if (this.fail && this.fail(k, n)) throw quota();
    if (this.drop && this.drop(k, n)) return;
    this.m.set(k, this.mangle ? this.mangle(k, String(v), n) : String(v));
    if (this.failAfter && this.failAfter(k, n)) throw quota();
  }
  removeItem(k) { this.m.delete(k); }
  snapshot() { return JSON.stringify([...this.m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))); }
}
const live = (marks, bookmarks, sky) => {
  const init = {};
  if (marks !== undefined) init[PM] = JSON.stringify(marks);
  if (bookmarks !== undefined) init[PB] = JSON.stringify(bookmarks);
  if (sky !== undefined) init[SKY_KEY] = JSON.stringify(sky);
  return new Store(init);
};
const oldPage = (s, key, value) => s.m.set(key, JSON.stringify(value));
const open = (s, over = {}) => openMarks({ storage: s, names: NAMES, nodeOrderSha256: BETA0_SHA, ...over });
const marksOf = (s) => createMarks({ storage: s });
const listed = (s) => marksOf(s).listMarks().marks.map((m) => [m.address, m.state, m.updated]);
const words = (s) => marksOf(s).listMarks().marks.map((m) => [m.address, m.state]);
const unplaced = (s) => JSON.parse(s.getItem(UNPLACED_KEY));
const seen = (s) => JSON.parse(s.m.get(SEEN));
const lost = (r) => [r.pageMigration.notRecorded, r.skyMigration.notRecorded];

const PAGE = [["follow", "followed"], ["question", "unsure"], ["object", "objected"]];
const SKY = [["understood", "followed"], ["not sure", "unsure"], ["objected", "objected"]];

/* ================ R3 ================ */
test("R3 the two stamps: SKY_SENTINEL is its own exported constant, one day before SENTINEL", () => {
  assert.equal(sm.SKY_SENTINEL, SKY_TIME); assert.equal(SENTINEL, PAGE_TIME);
});
test("R3 what is copied from sky.marks carries the sky stamp; marks and bookmarks from the page records carry the page stamp", () => {
  const s = live({ "A.a|node": "follow" }, ["B.b"], { 0: "understood" }); open(s);
  assert.deepEqual(listed(s), [["A.a", "followed", PAGE_TIME], ["Name.s0", "followed", SKY_TIME]]);
  assert.deepEqual(marksOf(s).listBookmarks().bookmarks, [{ address: "B.b", created: PAGE_TIME }]);
});
test("R3 the sky places a star first and the old page later marks it with a LESS doubtful word: the page word wins", () => {
  const s = live({}, undefined, { 0: "objected" }); open(s); assert.deepEqual(words(s), [["Name.s0", "objected"]]);
  oldPage(s, PM, { "Name.s0|node": "follow" }); const r = open(s);
  assert.deepEqual(listed(s), [["Name.s0", "followed", PAGE_TIME]]); assert.equal(r.pageMigration.marks.copied, 1);
});
test("R3 a page pair on a sky-stamped mark takes the page word and the page stamp, for every pair of words", () => {
  for (const [skyWord] of SKY) for (const [pageWord, state] of PAGE) {
    const s = live({}, undefined, { 0: skyWord }); open(s); oldPage(s, PM, { "Name.s0|node": pageWord }); const r = open(s);
    assert.deepEqual(listed(s), [["Name.s0", state, PAGE_TIME]], skyWord + " then " + pageWord); assert.equal(r.pageMigration.ok, true);
    marksOf(s).clearMark("Name.s0"); open(s); assert.deepEqual(words(s), [], "both pairs are recorded");
  }
});
test("R3 the same word is restamped too, so a sky word from another computer no longer ties with it", () => {
  const s = live({}, undefined, { 0: "understood" }); open(s); oldPage(s, PM, { "Name.s0|node": "follow" }); open(s);
  assert.deepEqual(listed(s), [["Name.s0", "followed", PAGE_TIME]]);
});
test("R3 once restamped, the mark follows the equal-time rule among page words: a later less doubtful page word does not lower it", () => {
  const s = live({}, undefined, { 0: "understood" }); open(s);
  oldPage(s, PM, { "Name.s0|node": "object" }); open(s); oldPage(s, PM, { "Name.s0|node": "question" }); open(s);
  assert.deepEqual(listed(s), [["Name.s0", "objected", PAGE_TIME]]);
});
test("R3 a sky-stamped mark that came from a file is replaced by a page pair as well", () => {
  const s = live({ "A.a|node": "follow" }); marksOf(s).putMark("A.a", "objected", SKY_TIME); open(s);
  assert.deepEqual(listed(s), [["A.a", "followed", PAGE_TIME]]);
});
test("R3 a real time still stays over a page pair and over a sky pair", () => {
  const s = live({ "Name.s0|node": "object" }, undefined, { 1: "objected" }); marksOf(s).putMark("Name.s0", "followed", T1); marksOf(s).putMark("Name.s1", "followed", T1); open(s);
  assert.deepEqual(listed(s), [["Name.s0", "followed", T1], ["Name.s1", "followed", T1]]);
});
test("R3 a sky pair never overwrites a held mark, page-stamped or sky-stamped", () => {
  for (const time of [PAGE_TIME, SKY_TIME]) {
    const s = live(undefined, undefined, { 0: "objected" }); marksOf(s).putMark("Name.s0", "followed", time); open(s);
    assert.deepEqual(listed(s), [["Name.s0", "followed", time]]); assert.deepEqual(unplaced(s).marks, { 0: "objected" });
  }
});
test("R3 the sky's own work is a SKY-stamped mark with the same word: after a failed seen-set write the retry counts it as placed", () => {
  const s = live(undefined, undefined, { 0: "understood" }); s.fail = (k) => k === SEEN; open(s); s.fail = null;
  const r = open(s); assert.deepEqual([r.skyMigration.placed, r.skyMigration.unplaced], [1, 0]); assert.equal(s.getItem(UNPLACED_KEY), null);
  assert.deepEqual(listed(s), [["Name.s0", "followed", SKY_TIME]]);
});
test("R3 a PAGE-stamped mark with the same word is not the sky's work: the sky pair is held and kept in the unplaced record", () => {
  const s = live({ "Name.s0|node": "follow" }, undefined, { 0: "understood" }); const r = open(s);
  assert.deepEqual([r.skyMigration.placed, r.skyMigration.unplaced], [0, 1]); assert.deepEqual(unplaced(s).marks, { 0: "understood" });
  assert.deepEqual(listed(s), [["Name.s0", "followed", PAGE_TIME]]);
});
test("R3 the profile reader and writer accept the sky stamp, and compareTimes orders sky < page < any real time", () => {
  assert.equal(compareTimes(SKY_TIME, PAGE_TIME), -1); assert.equal(compareTimes(PAGE_TIME, SKY_TIME), 1); assert.equal(compareTimes(SKY_TIME, SKY_TIME), 0);
  assert.equal(compareTimes(PAGE_TIME, T1), -1); assert.equal(compareTimes("1969-12-31T00:00:00.000Z", SKY_TIME), 0);
  const s = live(undefined, undefined, { 0: "understood" }); open(s);
  const w = writeProfile(modelOf(s), { saved: T1 }); assert.equal(w.ok, true);
  const back = readProfile(w.text); assert.equal(back.ok, true); assert.deepEqual(back.profile.unreadable, []);
  assert.deepEqual(back.profile.sections.marks.items, [{ star: "Name.s0", step: null, mark: "followed", updated: SKY_TIME }]);
});

/* ---- two computers, made by the migrations themselves ---- */
const maps = { nameOf: () => null, idOf: () => null, hashOf: () => null, refOf: () => null, anchorOf: () => null };
function modelOf(s) { const r = createProfileStore({ storage: s, maps }).toModel(); assert.equal(r.ok, true); return r.model; }
const fromSky = (w) => () => { const s = live(undefined, undefined, { 0: w }); open(s); return s; };
const fromPage = (w) => () => { const s = live({ "Name.s0|node": w }); open(s); return s; };
const real = (state) => () => { const s = new Store(); marksOf(s).putMark("Name.s0", state, T1); return s; };
const STORE_WORD = { followed: "followed", unsure: "unsure", objected: "objected" };
const rank = (state) => ["followed", "unsure", "objected"].indexOf(state);
/* the three ways a file's marks meet a browser's: each answers the [state, time] that results at Name.s0 */
const WAYS = {
  async merge(a, b) {
    const r = await mergeProfile(modelOf(a()), modelOf(b())); assert.equal(r.ok, true);
    const m = r.model.sections.marks.items[0]; return [m.mark === "not sure" ? "unsure" : STORE_WORD[m.mark], m.updated];
  },
  async applyAlone(a, b) {
    const here = a(); const r = createProfileStore({ storage: here, maps }).apply(modelOf(b())); assert.equal(r.ok, true);
    return listed(here)[0].slice(1);
  },
  async mergeThenApply(a, b) {
    const here = a(); const merged = await mergeProfile(modelOf(here), modelOf(b())); assert.equal(merged.ok, true);
    assert.equal(createProfileStore({ storage: here, maps }).apply(merged.model).ok, true);
    return listed(here)[0].slice(1);
  },
};
for (const [way, run] of Object.entries(WAYS)) {
  test("R3 " + way + ": two sky-stamped words merge to the more doubtful in BOTH load orders", async () => {
    for (const [wa, sa] of SKY) for (const [wb, sb] of SKY) {
      const want = [rank(sa) > rank(sb) ? sa : sb, SKY_TIME];
      assert.deepEqual(await run(fromSky(wa), fromSky(wb)), want, wa + " <- " + wb); assert.deepEqual(await run(fromSky(wb), fromSky(wa)), want, wb + " <- " + wa);
    }
  });
  test("R3 " + way + ": a page-stamped word beats a sky-stamped one in BOTH load orders, the same word included", async () => {
    for (const [pw, ps] of PAGE) for (const [sw] of SKY) {
      assert.deepEqual(await run(fromSky(sw), fromPage(pw)), [ps, PAGE_TIME], sw + " <- page " + pw); assert.deepEqual(await run(fromPage(pw), fromSky(sw)), [ps, PAGE_TIME], "page " + pw + " <- " + sw);
    }
  });
  test("R3 " + way + ": a real time beats a page stamp and a sky stamp in BOTH load orders", async () => {
    for (const old of [fromPage("object"), fromSky("objected")]) {
      assert.deepEqual(await run(old, real("followed")), ["followed", T1]); assert.deepEqual(await run(real("followed"), old), ["followed", T1]);
    }
  });
}

/* ================ R4 ================ */
const THREE = () => live({ "A.a|node": "follow", "C.c|node": "object" }, ["B.b"]);
test("R4 notRecorded is 0 on a clean run, on a run with nothing new, and on a run that finds nothing at all", () => {
  const s = live({ "A.a|node": "follow" }, ["B.b"], { 0: "understood", 1: "in progress" });
  assert.deepEqual(lost(open(s)), [0, 0]); assert.deepEqual(lost(open(s)), [0, 0]); assert.deepEqual(lost(open(new Store())), [0, 0]);
});
test("R4 every shape of report carries notRecorded 0 when nothing was decided: waiting, no storage, an unreadable seen set, a thrown option, a broken storage", () => {
  assert.deepEqual(lost(open(THREE(), { names: null })), [0, 0]);
  assert.deepEqual(lost(openMarks({})), [0, 0]); assert.equal(createSkyMigration({}).run().notRecorded, 0);
  const bad = live({ "A.a|node": "follow" }, undefined, { 0: "understood" }); bad.m.set(SEEN, "{nope"); assert.deepEqual(lost(open(bad)), [0, 0]);
  assert.deepEqual(lost(openMarks({ storage: THREE(), get names() { throw new Error("getter"); } })), [0, 0]);
  assert.deepEqual(lost(openMarks({ storage: {}, names: NAMES, nodeOrderSha256: BETA0_SHA })), [0, 0]);
});
const SEEN_FAILURES = {
  "the write throws": (s) => { s.fail = (k) => k === SEEN; },
  "the write is silently dropped": (s) => { s.drop = (k) => k === SEEN; },
  "the write is damaged": (s) => { let once = true; s.mangle = (k, v) => { if (k === SEEN && once) { once = false; return v.slice(0, -4); } return v; }; },
  "the write and its undo are damaged": (s) => { s.mangle = (k, v) => (k === SEEN ? v.slice(0, -4) : v); },
  "the read before the write fails": (s) => { s.failRead = (k, n) => k === SEEN && n === 1; },
  "every read after the first fails": (s) => { s.failRead = (k, n) => k === SEEN && n >= 1; },
};
for (const [what, hook] of Object.entries(SEEN_FAILURES)) {
  test("R4 pages, " + what + ": the two marks and the bookmark that were decided are counted", () => {
    const s = THREE(); hook(s); const r = open(s, { names: null }); assert.equal(r.pageMigration.ok, false); assert.equal(r.pageMigration.notRecorded, 3);
  });
  test("R4 pages, " + what + " after an earlier good run: only the new pairs are counted", () => {
    const s = THREE(); open(s, { names: null }); s.reads.clear(); oldPage(s, PM, { "A.a|node": "follow", "C.c|node": "object", "D.d|node": "question" }); hook(s);
    const r = open(s, { names: null }); assert.equal(r.pageMigration.ok, false); assert.equal(r.pageMigration.notRecorded, 1);
  });
}
test("R4 a write that stores and then throws has recorded its pairs: ok:false and notRecorded 0", () => {
  const s = THREE(); s.failAfter = (k) => k === SEEN; const r = open(s, { names: null }); assert.deepEqual([r.pageMigration.ok, r.pageMigration.notRecorded], [false, 0]);
});
test("R4 another tab's readable set left in place of ours: only the pairs it does not hold are counted", () => {
  const s = THREE(); s.mangle = (k, v) => (k === SEEN ? JSON.stringify({ v: 1, page: [["A.a", "follow"]], bookmarks: ["B.b"], sky: [], skyOwed: [] }) : v);
  const r = open(s, { names: null }); assert.deepEqual([r.pageMigration.ok, r.pageMigration.notRecorded], [false, 1]);
});
test("R4 decided pairs count whether or not they needed a put; skipped entries and unreadable stored marks do not", () => {
  const s = live({ "A.a|node": "follow", "C.c|node": "object", "bad": "follow", "E.e|node": "follow" }, ["B.b", 5]);
  marksOf(s).putMark("A.a", "objected", T1); marksOf(s).putBookmark("B.b", T1); s.m.set(MARK_PREFIX + "E.e", "{junk"); s.fail = (k) => k === SEEN;
  assert.equal(open(s, { names: null }).pageMigration.notRecorded, 3);
});
test("R4 a failed MARK put with a good seen-set write counts 0; with a failed seen-set write it counts what was decided before it", () => {
  const a = THREE(); a.fail = (k) => k === MARK_PREFIX + "C.c"; assert.deepEqual([open(a, { names: null }).pageMigration.ok, a.m.has(SEEN)], [false, true]);
  const a2 = THREE(); a2.fail = (k) => k === MARK_PREFIX + "C.c"; assert.equal(open(a2, { names: null }).pageMigration.notRecorded, 0);
  const b = THREE(); b.fail = (k) => k === MARK_PREFIX + "C.c" || k === SEEN; assert.equal(open(b, { names: null }).pageMigration.notRecorded, 1);
});
test("R4 sky: placed, held and kept pairs are each counted once (a held pair that the record also keeps is one pair)", () => {
  const s = live(undefined, undefined, { 0: "objected", 1: "understood", 2: "in progress" }); marksOf(s).putMark("Name.s0", "followed", T1); s.fail = (k) => k === SEEN;
  const r = open(s); assert.deepEqual([r.skyMigration.ok, r.skyMigration.notRecorded], [false, 3]); assert.deepEqual(lost(r), [0, 3]);
});
test("R4 sky: a pair the unplaced record could not take is not decided, so it is not counted; a held one is", () => {
  const s = live(undefined, undefined, { 0: "objected", 2: "in progress" }); marksOf(s).putMark("Name.s0", "followed", T1);
  s.m.set(UNPLACED_KEY, JSON.stringify({ v: 1, node_order_sha256: null, marks: { 7: "objected" } })); s.fail = (k) => k === SEEN;
  assert.equal(open(s).skyMigration.notRecorded, 1);
});
test("R4 sky: a failed unplaced write with a good seen-set write counts 0; with a failed one it counts the placed and held pairs", () => {
  const scene = () => { const s = live(undefined, undefined, { 0: "objected", 1: "understood", 2: "in progress" }); marksOf(s).putMark("Name.s0", "followed", T1); s.calls = 0; return s; };
  const a = scene(); a.fail = (k) => k === UNPLACED_KEY; const ra = open(a); assert.deepEqual([ra.skyMigration.ok, ra.skyMigration.notRecorded], [false, 0]);
  const b = scene(); b.fail = (k) => k === UNPLACED_KEY || k === SEEN; assert.equal(open(b).skyMigration.notRecorded, 2);
});
test("R4 sky: a mismatch run decides nothing, so a storage that would refuse the seen set costs 0", () => {
  const s = live(undefined, undefined, { 0: "understood" }); s.fail = (k) => k === SEEN; const r = open(s, { nodeOrderSha256: OTHER_SHA }); assert.deepEqual([r.skyMigration.ok, r.skyMigration.notRecorded], [true, 0]);
});
test("R4 sky: a retry that pays an owed pair and cannot write the seen set counts 0, since the pair itself is already recorded", () => {
  const s = live(undefined, undefined, { 0: "objected" }); marksOf(s).putMark("Name.s0", "followed", T1); s.fail = (k) => k === UNPLACED_KEY; open(s);
  s.fail = (k) => k === SEEN; const r = open(s); assert.deepEqual([r.skyMigration.ok, r.skyMigration.notRecorded], [false, 0]); assert.deepEqual(seen(s).skyOwed, [["0", "objected"]]);
});
test("R4 sky: when the seen set cannot be read back, an owed pair that was already recorded is still not counted", () => {
  const s = live(undefined, undefined, { 0: "objected" }); marksOf(s).putMark("Name.s0", "followed", T1); s.fail = (k) => k === UNPLACED_KEY; open(s, { names: NAMES });
  s.fail = null; oldPage(s, SKY_KEY, { 0: "objected", 3: "understood" }); s.reads.clear(); s.failRead = (k, n) => k === SEEN && n >= 1;
  const r = createSkyMigration({ storage: s, names: NAMES, nodeOrderSha256: BETA0_SHA }).run(); assert.deepEqual([r.ok, r.notRecorded], [false, 1]);
});

/* one scene, eleven writes: 0..2 page marks, 3..4 bookmarks, 5 the page's seen set, 6 the sky's seen set with its held pair (before its puts), 7..8 sky marks, 9 the unplaced record, 10 the sky's seen set */
const SCENE = () => live({ ["Name.s0|" + H]: "follow", "Name.s1|node": "follow", "Other.x|node": "object" }, ["B.b", "B.c"], { 1: "objected", 2: "understood", 3: "in progress", 4: "not sure" });
const ONCE = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [5, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 3]];
const FULL_FROM = [[0, 0], [1, 0], [2, 1], [3, 1], [4, 1], [5, 1], [0, 1], [0, 0], [0, 1], [0, 2], [0, 3]];
test("R4 control: the scene is eleven writes", () => { const s = SCENE(); open(s); assert.equal(s.calls, 11); });
for (let n = 0; n < 11; n++) {
  test("R4 write " + n + " refused once: notRecorded is " + ONCE[n].join(" and "), () => { const s = SCENE(); s.fail = (_k, i) => i === n; assert.deepEqual(lost(open(s)), ONCE[n]); });
  test("R4 storage full from write " + n + ": notRecorded is " + FULL_FROM[n].join(" and "), () => { const s = SCENE(); s.fail = (_k, i) => i >= n; assert.deepEqual(lost(open(s)), FULL_FROM[n]); });
}

/* ================ R5 ================ */
const counts = (r) => [r.skyMigration.unplaced, r.skyMigration.notKept];
const record = (marks, hash = null) => JSON.stringify({ v: 1, node_order_sha256: hash, marks });
test("R5 'in progress' held by the record a mismatch run wrote counts as kept on the run with the right data, is recorded, and is counted nowhere after that", () => {
  const s = live(undefined, undefined, { 0: "understood", 2: "in progress" }); open(s, { nodeOrderSha256: OTHER_SHA }); const bytes = s.getItem(UNPLACED_KEY);
  const r = open(s); assert.deepEqual(counts(r), [1, 0]); assert.equal(r.skyMigration.placed, 1); assert.ok(seen(s).sky.some((p) => p[0] === "2" && p[1] === "in progress"));
  assert.deepEqual(counts(open(s)), [0, 0]); assert.equal(s.getItem(UNPLACED_KEY), bytes);
});
test("R5 only 'in progress' is judged this way: another word in a record with no build hash stays not kept under the right data", () => {
  const s = live(undefined, undefined, { 2: "in progress", 3: "great", 99: "objected" }); open(s, { nodeOrderSha256: OTHER_SHA });
  assert.deepEqual(counts(open(s)), [1, 2]); assert.deepEqual(counts(open(s)), [0, 2]);
});
test("R5 a mismatch run against beta 0's own record counts its 'in progress' as kept and records nothing", () => {
  const s = live(undefined, undefined, { 2: "in progress" }); s.m.set(UNPLACED_KEY, record({ 2: "in progress" }, BETA0_SHA));
  assert.deepEqual(counts(open(s, { nodeOrderSha256: OTHER_SHA })), [1, 0]); assert.equal(s.m.has(SEEN), false);
});
const NOT_HOLDING = {
  "a record without that index": record({ 7: "in progress" }),
  "a record with another word at that index": record({ 2: "objected" }),
  "a record of a third build": record({ 2: "in progress" }, OTHER_SHA),
  "a record the store cannot use (a bad key beside it)": record({ 2: "in progress", abc: "x" }),
  "a record the store cannot use (over the byte cap)": record({ 2: "in progress" }) + " ".repeat(262200),
  "bytes that are not a record": "{nope",
};
for (const [what, text] of Object.entries(NOT_HOLDING)) {
  test("R5 not held by " + what + ": 'in progress' stays in notKept on every run, is not recorded, and the bytes stay", () => {
    const s = live(undefined, undefined, { 2: "in progress" }); s.m.set(UNPLACED_KEY, text);
    for (let i = 0; i < 2; i++) assert.deepEqual(counts(open(s)), [0, 1]);
    assert.equal(s.m.has(SEEN), false); assert.equal(s.getItem(UNPLACED_KEY), text);
  });
}
test("R5 over the cap: nothing is written, but an 'in progress' the stored record holds is still counted as kept", () => {
  const many = {}; for (let i = 0; i <= 12001; i++) many[i] = "a"; many[2] = "in progress";
  const s = live(undefined, undefined, many); const text = record({ 2: "in progress" }); s.m.set(UNPLACED_KEY, text);
  assert.deepEqual(counts(open(s)), [1, 12001]); assert.equal(s.getItem(UNPLACED_KEY), text); assert.deepEqual(seen(s).sky, [["2", "in progress"]]);
  const big = {}; for (let i = 100000; i < 106000; i++) big[i] = "x".repeat(32); big[2] = "in progress";
  const t = live(undefined, undefined, big); t.m.set(UNPLACED_KEY, text); assert.deepEqual(counts(open(t)), [1, 6000]); assert.equal(t.getItem(UNPLACED_KEY), text);
});
test("R5 over the cap with no record: 'in progress' is in notKept like the rest", () => {
  const many = {}; for (let i = 0; i <= 12001; i++) many[i] = "a"; many[2] = "in progress";
  const s = live(undefined, undefined, many); assert.deepEqual(counts(open(s)), [0, 12002]); assert.equal(s.m.has(UNPLACED_KEY), false);
});
test("R5 a failed write of the record keeps nothing and records nothing; the next run with room keeps it", () => {
  const s = live(undefined, undefined, { 2: "in progress" }); s.fail = (k) => k === UNPLACED_KEY; assert.equal(open(s).skyMigration.ok, false); assert.equal(s.m.has(SEEN), false);
  s.fail = null; assert.deepEqual(counts(open(s)), [1, 0]);
});
test("R5 an owed word and a newer 'in progress' share an index while a loaded record holds the 'in progress': it counts as kept and the owed word as not kept", () => {
  const s = live(undefined, undefined, { 0: "objected" }); marksOf(s).putMark("Name.s0", "followed", T1); s.fail = (k) => k === UNPLACED_KEY; open(s); s.fail = null;
  const text = record({ 0: "in progress" }); s.m.set(UNPLACED_KEY, text); oldPage(s, SKY_KEY, { 0: "in progress" });
  assert.deepEqual(counts(open(s)), [1, 1]); assert.equal(s.getItem(UNPLACED_KEY), text); assert.deepEqual(seen(s).skyOwed, []);
});
