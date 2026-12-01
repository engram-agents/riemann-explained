/* The migration of the live pages' two records into the Reader's Desk store, the seen set that guards both migrations, and the one entry point openMarks. Written BEFORE the code (contract-first).
   Design: profile v1.8, section 4. Every cell goes through the public entry points of skymigrate.js and uses literal storage keys and literal live strings.
   LIVE FORMATS (as the live pages write them)
     rdesk.v1.marks       a JSON object; key "<statement>|<first 12 hex of the step hash>" or "<statement>|node"; value "follow" | "question" | "object" ("none" deletes the key)
     rdesk.v1.bookmarks   a JSON array of statement names
     sky.marks            a JSON object; star index -> "understood" | "not sure" | "objected" | "in progress"
   CONTRACT M (the page records)
     M1  follow -> followed, question -> unsure, object -> objected; split at the LAST "|"; "<s>|<hash12>" -> "<s>~<hash12>", "<s>|node" -> "<s>"; every copied mark and bookmark carries the 1970 sentinel time.
     M2  every call runs it; a stored seen set of (address, word) pairs and bookmarked stars decides what is new. A recorded pair is never acted on again (so it brings no removal back; the known limit that follows is in migrate_limits.test.mjs); a pair not yet recorded, a changed word not seen before included, is acted on.
     M3  a new pair meeting a stored sentinel-time mark with another word: the more doubtful word wins (objected > unsure > followed). A stored mark with a real time stays. Either way the pair is recorded. A held bookmark is recorded.
         (A stored mark with the sky's earlier stamp takes any page word: migrate_rulings.test.mjs.)
     M4  the old keys are never changed or removed; an unreadable stored record is never touched (its pair stays undecided); an old record that does not parse or has the wrong shape gives nothing and is reported; a bad entry is skipped and counted.
     M5  a stored seen set that cannot be read is not empty: nothing is copied, it is never overwritten, ok:false. Names such as "__proto__" are plain data.
     M6  a mark is written before its pair is recorded; a failed put is ok:false without a throw; what landed is recorded if possible; a retry with room ends where one clean run ends; the seen-set write is read back; nothing new writes nothing.
   CONTRACT S (sky.marks)
     S1  sky pairs go through the same stored seen set, apart from the page pairs, on every run.   S2  a sky pair never overwrites a held mark, and such a pair is recorded.
     S3  a pair is recorded when decided (placed, held, or kept in the unplaced record); a pair not placed because the build hash does not match stays retryable.   S4  page records first, then sky.
     S5  openMarks runs both and returns { marks, pageMigration, skyMigration }; neither failure stops the other or throws; safe to call again at any time. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { openMarks, createSkyMigration, SKY_KEY, UNPLACED_KEY, SENTINEL, BETA0_SHA } from "../skymigrate.js";
import { createMarks, MARK_PREFIX, BM_PREFIX } from "../marks.js";
import { createProfileStore } from "../profilestore.js";
import { readProfile, writeProfile } from "../profile.js";

const PM = "rdesk.v1.marks", PB = "rdesk.v1.bookmarks", SEEN = "rdesk.v1.migrated_seen";
const T1 = "2026-11-29T10:00:00.000Z";
const H = "3f9a0c1b2d4e", H2 = "0123456789ab";
const NAMES = Array.from({ length: 8 }, (_, i) => "Name.s" + i);
const OTHER_SHA = "0".repeat(64);
const quota = () => Object.assign(new Error("quota"), { name: "QuotaExceededError" });

/* hooks: fail(key, nth setItem call from 0) -> true throws quota; drop(key) -> true silently keeps the old value; mangle(key, text) -> the text really stored */
class Store {
  constructor(init = {}) { this.m = new Map(Object.entries(init)); this.writes = 0; this.calls = 0; this.log = []; this.fail = null; this.drop = null; this.mangle = null; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) {
    const n = this.calls; this.calls += 1;
    if (this.fail && this.fail(k, n)) throw quota();
    if (this.drop && this.drop(k, n)) return;
    this.writes += 1; this.log.push(["set", k]); this.m.set(k, this.mangle ? this.mangle(k, String(v), n) : String(v));
  }
  removeItem(k) { this.log.push(["remove", k]); this.m.delete(k); }
  snapshot() { return JSON.stringify([...this.m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))); }
}
const live = (marks, bookmarks, skyObj) => {
  const init = {};
  if (marks !== undefined) init[PM] = typeof marks === "string" ? marks : JSON.stringify(marks);
  if (bookmarks !== undefined) init[PB] = typeof bookmarks === "string" ? bookmarks : JSON.stringify(bookmarks);
  if (skyObj !== undefined) init[SKY_KEY] = typeof skyObj === "string" ? skyObj : JSON.stringify(skyObj);
  return new Store(init);
};
/* the old page writing its record again (a stale tab): the whole record is replaced, past the failure hooks */
const oldPage = (s, key, value) => s.m.set(key, JSON.stringify(value));
const open = (s, over = {}) => openMarks({ storage: s, names: NAMES, nodeOrderSha256: BETA0_SHA, ...over });
const marksOf = (s) => createMarks({ storage: s });
const listed = (s) => marksOf(s).listMarks().marks.map((m) => [m.address, m.state, m.updated]);
const words = (s) => marksOf(s).listMarks().marks.map((m) => [m.address, m.state]);
const bms = (s) => marksOf(s).listBookmarks().bookmarks.map((b) => [b.address, b.created]);
const seen = (s) => JSON.parse(s.getItem(SEEN));
const seenSky = (s) => (s.getItem(SEEN) === null ? [] : seen(s).sky);
const unplaced = (s) => JSON.parse(s.getItem(UNPLACED_KEY));
const maps = { nameOf: () => null, idOf: () => null, hashOf: () => null, refOf: () => null, anchorOf: () => null };

/* ---------------- the design's cells ---------------- */
test("D1 storage seeded the live way with 2 marks and 1 bookmark: after openMarks the profile store's model shows 2 and 1, and writeProfile of that model carries them", () => {
  const s = live({ ["Alpha.one|" + H]: "follow", "Beta.two|node": "object" }, ["Gamma.three"]);
  open(s);
  const r = createProfileStore({ storage: s, maps }).toModel(); assert.equal(r.ok, true);
  assert.deepEqual(r.model.sections.marks.items, [{ star: "Alpha.one", step: H, mark: "followed", updated: SENTINEL }, { star: "Beta.two", step: null, mark: "objected", updated: SENTINEL }]);
  assert.deepEqual(r.model.sections.bookmarks.items, [{ star: "Gamma.three", added: SENTINEL }]);
  const w = writeProfile(r.model, { saved: T1 }); assert.equal(w.ok, true);
  const back = readProfile(w.text); assert.equal(back.ok, true);
  assert.deepEqual(back.profile.sections.marks.items.map((x) => x.star), ["Alpha.one", "Beta.two"]);
  assert.deepEqual(back.profile.sections.bookmarks.items.map((x) => x.star), ["Gamma.three"]);
  assert.equal(w.text.includes("migrated_seen"), false, "the seen set is not part of a profile");
});

test("D2 a removal survives reopening: a mark and a bookmark removed through marks.js stay removed while the old records still hold them", () => {
  const s = live({ ["Alpha.one|" + H]: "follow", "Beta.two|node": "object" }, ["Gamma.three", "Delta.four"]);
  const first = open(s);
  assert.equal(first.marks.clearMark("Alpha.one~" + H), true); assert.equal(first.marks.clearBookmark("Gamma.three"), true);
  for (let i = 0; i < 3; i++) open(s);
  assert.deepEqual(words(s), [["Beta.two", "objected"]]); assert.deepEqual(bms(s), [["Delta.four", SENTINEL]]);
});

test("D3 a mark and a bookmark the old page writes AFTER the first run are copied on the next open", () => {
  const s = live({ "Beta.two|node": "object" }, []);
  open(s);
  oldPage(s, PM, { "Beta.two|node": "object", ["Alpha.one|" + H2]: "question" }); oldPage(s, PB, ["Late.star"]);
  const r = open(s);
  assert.deepEqual(words(s), [["Alpha.one~" + H2, "unsure"], ["Beta.two", "objected"]]); assert.deepEqual(bms(s), [["Late.star", SENTINEL]]);
  assert.equal(r.pageMigration.marks.copied, 1); assert.equal(r.pageMigration.bookmarks.copied, 1);
});

/* ---------------- one cell per live word and key shape, from the live strings ---------------- */
const LIVE_CELLS = [
  ["follow on a step", '{"exists_eigenvector_of_isTransferLevel|3f9a0c1b2d4e":"follow"}', "exists_eigenvector_of_isTransferLevel~3f9a0c1b2d4e", "followed"],
  ["question on a step", '{"Chebotarev.density|0123456789ab":"question"}', "Chebotarev.density~0123456789ab", "unsure"],
  ["object on a step", '{"Chebotarev.density|ba9876543210":"object"}', "Chebotarev.density~ba9876543210", "objected"],
  ["follow on a whole result", '{"riemannZeta_ne_zero|node":"follow"}', "riemannZeta_ne_zero", "followed"],
  ["question on a whole result", '{"riemannZeta_ne_zero|node":"question"}', "riemannZeta_ne_zero", "unsure"],
  ["object on a whole result", '{"riemannZeta_ne_zero|node":"object"}', "riemannZeta_ne_zero", "objected"],
];
for (const [what, raw, address, state] of LIVE_CELLS) {
  test("LIVE " + what, () => {
    const s = live(raw); const r = open(s);
    assert.equal(r.pageMigration.ok, true);
    assert.deepEqual(listed(s), [[address, state, SENTINEL]]);
    assert.deepEqual({ ...r.pageMigration.marks }, { copied: 1, skipped: 0, unreadableStored: 0, recordUnreadable: false });
    assert.equal(s.getItem(PM), raw);
  });
}
test("LIVE the bookmark list", () => {
  const raw = '["riemannZeta_ne_zero","Chebotarev.density"]';
  const s = live(undefined, raw); const r = open(s);
  assert.deepEqual(bms(s), [["Chebotarev.density", SENTINEL], ["riemannZeta_ne_zero", SENTINEL]]);
  assert.deepEqual({ ...r.pageMigration.bookmarks }, { copied: 2, skipped: 0, unreadableStored: 0, recordUnreadable: false });
  assert.equal(s.getItem(PB), raw);
});

/* ---------------- M ---------------- */
test("M1 the key is split at the LAST bar; names such as __proto__, constructor and toString are ordinary names, and their removal sticks", () => {
  const raw = '{"a|b|node":"follow","c|d|' + H + '":"object","__proto__|node":"question","constructor|node":"follow","toString|' + H + '":"object"}';
  const s = live(raw, '["__proto__","constructor","x|y"]'); const r = open(s);
  assert.deepEqual({ ok: r.pageMigration.ok, copied: r.pageMigration.marks.copied, skipped: r.pageMigration.marks.skipped }, { ok: true, copied: 5, skipped: 0 });
  assert.deepEqual(words(s), [["__proto__", "unsure"], ["a|b", "followed"], ["constructor", "followed"], ["c|d~" + H, "objected"], ["toString~" + H, "objected"]]);
  assert.deepEqual(bms(s).map((b) => b[0]), ["__proto__", "constructor", "x|y"]);
  const m = marksOf(s); for (const a of ["__proto__", "constructor", "toString~" + H]) m.clearMark(a); m.clearBookmark("__proto__"); m.clearBookmark("constructor");
  const w = s.writes; assert.equal(open(s).pageMigration.ok, true); assert.equal(s.writes, w);
  assert.deepEqual(words(s).map((x) => x[0]), ["a|b", "c|d~" + H]); assert.deepEqual(bms(s).map((b) => b[0]), ["x|y"]);
});

test("M2 it runs on every call, a once-only flag means nothing, and a run with nothing new writes nothing at all", () => {
  const s = live({ "A.a|node": "follow" }, ["B.b"]); s.m.set("rdesk.v1.migrated", '{"v":1}');
  open(s); assert.deepEqual(words(s), [["A.a", "followed"]]); assert.deepEqual(bms(s), [["B.b", SENTINEL]]);
  const w = s.calls, snap = s.snapshot(); const again = open(s);
  assert.equal(s.calls, w, "no setItem at all"); assert.equal(s.snapshot(), snap);
  assert.deepEqual([again.pageMigration.ok, again.pageMigration.marks.copied, again.pageMigration.bookmarks.copied], [true, 0, 0]);
  const none = new Store(); const n = open(none); assert.equal(n.pageMigration.ok, true); assert.equal(n.skyMigration.ok, true); assert.equal(none.calls, 0); assert.equal(none.m.size, 0);
});

test("M2 a changed word is a new pair", () => {
  const s = live({ "A.a|node": "follow" }); open(s); oldPage(s, PM, { "A.a|node": "object" }); open(s);
  assert.deepEqual(words(s), [["A.a", "objected"]]);
});

const RANK = [["follow", "followed"], ["question", "unsure"], ["object", "objected"]];
test("M3 two sentinel words for one address: the more doubtful wins in BOTH orders", () => {
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const s = live({ "A.a|node": RANK[i][0] }); open(s); oldPage(s, PM, { "A.a|node": RANK[j][0] }); const r = open(s);
    assert.equal(r.pageMigration.ok, true);
    assert.deepEqual(listed(s), [["A.a", RANK[Math.max(i, j)][1], SENTINEL]], RANK[i][0] + " then " + RANK[j][0]);
    marksOf(s).clearMark("A.a"); open(s); assert.deepEqual(words(s), [], "both pairs are recorded");
  }
});

test("M3 a stale tab flips a word and flips it back: the flip is decided once, the flip back is not new", () => {
  const s = live({ "A.a|node": "follow" }); open(s);
  oldPage(s, PM, { "A.a|node": "question" }); open(s); assert.deepEqual(words(s), [["A.a", "unsure"]]);
  oldPage(s, PM, { "A.a|node": "follow" }); const w = s.calls; open(s);
  assert.deepEqual(words(s), [["A.a", "unsure"]], "the flip back is a pair already seen"); assert.equal(s.calls, w);
});

test("M3 a stored mark with a real time stays whatever the old word, and the pair is recorded, so a later removal stays", () => {
  for (const [oldWord] of RANK) for (const [, held] of RANK) {
    const s = live({ "A.a|node": oldWord }); marksOf(s).putMark("A.a", held, T1);
    const r = open(s); assert.equal(r.pageMigration.ok, true); assert.deepEqual(listed(s), [["A.a", held, T1]], oldWord + " over " + held);
    marksOf(s).clearMark("A.a"); open(s); assert.deepEqual(words(s), []);
  }
});

test("M3 a bookmark the store already holds is only recorded: its time stays, and a later removal stays", () => {
  const s = live(undefined, ["B.b"]); marksOf(s).putBookmark("B.b", T1);
  const r = open(s); assert.equal(r.pageMigration.bookmarks.copied, 0); assert.deepEqual(bms(s), [["B.b", T1]]);
  marksOf(s).clearBookmark("B.b"); open(s); assert.deepEqual(bms(s), []);
});

test("M4 the old keys are never written or removed", () => {
  const s = live('{ "A.a|node" : "follow" , "bad" : 7 }', '[ "B.b" , 5 ]', { 0: "understood" }); const before = [s.getItem(PM), s.getItem(PB), s.getItem(SKY_KEY)];
  open(s); open(s);
  assert.deepEqual([s.getItem(PM), s.getItem(PB), s.getItem(SKY_KEY)], before);
  assert.equal(s.log.some(([, k]) => k === PM || k === PB || k === SKY_KEY), false);
});

test("M4 a stored mark or bookmark that marks.js cannot read is never touched and its pair stays undecided: it is copied once the unreadable record is gone", () => {
  const s = live({ "A.a|node": "follow" }, ["B.b"]); s.m.set(MARK_PREFIX + "A.a", "{junk"); s.m.set(BM_PREFIX + "B.b", '{"v":9}');
  const r = open(s); assert.equal(r.pageMigration.ok, true);
  assert.equal(r.pageMigration.marks.unreadableStored, 1); assert.equal(r.pageMigration.bookmarks.unreadableStored, 1);
  assert.equal(s.getItem(MARK_PREFIX + "A.a"), "{junk"); assert.equal(s.getItem(BM_PREFIX + "B.b"), '{"v":9}'); assert.equal(s.calls, 0, "nothing decided, nothing written");
  s.m.delete(MARK_PREFIX + "A.a"); s.m.delete(BM_PREFIX + "B.b"); open(s);
  assert.deepEqual(words(s), [["A.a", "followed"]]); assert.deepEqual(bms(s), [["B.b", SENTINEL]]);
});

test("M4 an old record that does not parse or has the wrong shape is reported, gives nothing, causes no write, and does not stop the other record", () => {
  for (const bad of ["{nope", "", "[1]", "[]", "5", "null", '"x"', "true"]) {
    const s = live(bad, ["B.b"]); const r = open(s);
    assert.equal(r.pageMigration.ok, true, bad); assert.equal(r.pageMigration.marks.recordUnreadable, true, bad); assert.equal(r.pageMigration.bookmarks.recordUnreadable, false);
    assert.deepEqual(words(s), []); assert.deepEqual(bms(s), [["B.b", SENTINEL]]); assert.deepEqual(seen(s).page, []); assert.equal(s.getItem(PM), bad);
  }
  for (const bad of ["{nope", "", "{}", '{"0":"B.b"}', "5", "null", '"B.b"']) {
    const s = live({ "A.a|node": "follow" }, bad); const r = open(s);
    assert.equal(r.pageMigration.bookmarks.recordUnreadable, true, bad); assert.equal(r.pageMigration.marks.recordUnreadable, false);
    assert.deepEqual(words(s), [["A.a", "followed"]]); assert.deepEqual(bms(s), []); assert.deepEqual(seen(s).bookmarks, []);
  }
  const both = live("{nope", "{nope"); open(both); assert.equal(both.calls, 0);
});

test("M4 an entry that cannot become a mark is skipped, counted on every run, and left in the old record", () => {
  const badMarks = { "A.a|node": "none", "B.b|node": "followed", "C.c|node": "constructor", "D.d|node": "toString", "E.e|node": "__proto__", "F.f|node": 1, "G.g|node": null, "H.h|node": ["follow"], "I.i|node": { follow: 1 },
    "nobar": "follow", "|node": "follow", ["|" + H]: "follow", "J.j|": "follow", "K.k|NODE": "follow", "L.l|0123456789AB": "follow", "M.m|0123456789a": "follow", "N.n|0123456789abc": "follow",
    ["O~o|node"]: "follow", ["P.p~" + H + "|node"]: "follow", ["Q\u0001|node"]: "follow", ["x".repeat(301) + "|node"]: "follow", "Z.ok|node": "follow" };
  const raw = JSON.stringify(badMarks);
  const badBms = JSON.stringify([5, null, true, ["B.b"], { a: 1 }, "", "C~c", "D.d~" + H, "x".repeat(301), "E\u0000", "Z.ok"]);
  const s = live(raw, badBms); const r = open(s);
  assert.deepEqual([r.pageMigration.ok, r.pageMigration.marks.copied, r.pageMigration.marks.skipped], [true, 1, Object.keys(badMarks).length - 1]);
  assert.deepEqual([r.pageMigration.bookmarks.copied, r.pageMigration.bookmarks.skipped], [1, 10]);
  assert.deepEqual(words(s), [["Z.ok", "followed"]]); assert.deepEqual(bms(s), [["Z.ok", SENTINEL]]);
  assert.deepEqual(seen(s).page, [["Z.ok", "follow"]]); assert.deepEqual(seen(s).bookmarks, ["Z.ok"]);
  const w = s.calls; const again = open(s); assert.equal(again.pageMigration.marks.skipped, Object.keys(badMarks).length - 1); assert.equal(again.pageMigration.bookmarks.skipped, 10); assert.equal(s.calls, w);
  assert.equal(s.getItem(PM), raw); assert.equal(s.getItem(PB), badBms);
});

const GOOD_SEEN = { v: 1, page: [], bookmarks: [], sky: [], skyOwed: [] };
test("M5 a stored seen set that cannot be read is NOT empty: neither migration copies anything, it is never overwritten, and both answer ok:false", () => {
  const bad = ["", "{nope", "null", "5", '"x"', "[]", "{}", JSON.stringify({ ...GOOD_SEEN, v: 2 }), JSON.stringify({ ...GOOD_SEEN, v: "1" }), JSON.stringify({ ...GOOD_SEEN, extra: 1 }),
    JSON.stringify({ v: 1, page: [], bookmarks: [], sky: [] }), JSON.stringify({ ...GOOD_SEEN, page: {} }), JSON.stringify({ ...GOOD_SEEN, page: ["a"] }), JSON.stringify({ ...GOOD_SEEN, page: [["a"]] }), JSON.stringify({ ...GOOD_SEEN, page: [["a", 1]] }),
    JSON.stringify({ ...GOOD_SEEN, page: [["a", "follow", "x"]] }), JSON.stringify({ ...GOOD_SEEN, bookmarks: [1] }), JSON.stringify({ ...GOOD_SEEN, bookmarks: "a" }), JSON.stringify({ ...GOOD_SEEN, sky: [null] }), JSON.stringify({ ...GOOD_SEEN, skyOwed: null }), JSON.stringify(GOOD_SEEN).slice(0, -3)];
  for (const b of bad) {
    const s = live({ "A.a|node": "follow" }, ["B.b"], { 0: "objected", 1: "in progress" }); s.m.set(SEEN, b); const snap = s.snapshot();
    const r = open(s);
    for (const rep of [r.pageMigration, r.skyMigration]) { assert.equal(rep.ok, false, b); assert.equal(rep.code, "unreadable-seen", b); assert.equal(typeof rep.message, "string"); }
    assert.equal(s.calls, 0, b); assert.equal(s.snapshot(), snap, b); assert.equal(typeof r.marks.markState, "function");
  }
  const s = live({ "A.a|node": "follow" }); s.m.set(SEEN, JSON.stringify(GOOD_SEEN)); assert.equal(open(s).pageMigration.ok, true, "control: the well-formed empty set is read"); assert.deepEqual(words(s), [["A.a", "followed"]]);
});

test("M5 the seen set carries a version and holds names as plain data", () => {
  const s = live({ "__proto__|node": "follow" }, ["constructor"], { 0: "understood" }); open(s);
  assert.deepEqual(seen(s), { v: 1, page: [["__proto__", "follow"]], bookmarks: ["constructor"], sky: [["0", "understood"]], skyOwed: [] });
});

test("M5 page pairs and sky pairs are kept apart: a page pair whose address is a sky index does not hide that sky pair", () => {
  const s = live({ "0|node": "object" }); open(s);
  assert.deepEqual(seen(s).page, [["0", "object"]]); assert.deepEqual(seen(s).sky, []);
  s.m.set(SKY_KEY, JSON.stringify({ 0: "object" })); const r = open(s); assert.equal(r.skyMigration.unplaced, 1, "an unknown sky word, still looked at");
});

test("M6 a mark is written before its pair is recorded", () => {
  const s = live({ "A.a|node": "follow", "C.c|node": "object" }, ["B.b"]); open(s);
  const keys = s.log.filter((e) => e[0] === "set").map((e) => e[1]);
  assert.deepEqual(keys, [MARK_PREFIX + "A.a", MARK_PREFIX + "C.c", BM_PREFIX + "B.b", SEEN]);
});

const SCENE = () => live({ ["Name.s0|" + H]: "follow", "Name.s1|node": "follow", "Other.x|node": "object" }, ["B.b", "B.c"], { 1: "objected", 2: "understood", 3: "in progress", 4: "not sure" });
const cleanRun = () => { const s = SCENE(); const r = open(s); assert.equal(r.pageMigration.ok && r.skyMigration.ok, true); return s; };
test("M6 control: the scene writes page marks, bookmarks, the seen set, the seen set with the held sky pair, sky marks, the unplaced record and the seen set again", () => {
  const s = cleanRun(); assert.equal(s.calls, 11); assert.deepEqual(unplaced(s).marks, { 1: "objected", 3: "in progress" });
  assert.deepEqual(seen(s).sky, [["1", "objected"], ["2", "understood"], ["3", "in progress"], ["4", "not sure"]]); assert.deepEqual(seen(s).skyOwed, []);
});
test("M6 quota at EACH write, one write refused: ok:false, no throw, and a later run with room ends in the same state as one clean run", () => {
  const clean = cleanRun();
  for (let n = 0; n < clean.calls; n++) {
    const s = SCENE(); s.fail = (_k, i) => i === n; const r = open(s);
    const bad = [r.pageMigration, r.skyMigration].filter((x) => !x.ok);
    /* write 6 is the sky's early write of the seen set: refused once, the last write makes up for it */
    if (n === 6) { assert.equal(bad.length, 0); assert.equal(s.snapshot(), clean.snapshot()); } else assert.ok(bad.length >= 1, "write " + n); for (const x of bad) assert.equal(x.code, "storage-full", "write " + n);
    s.fail = null; const again = open(s); assert.equal(again.pageMigration.ok && again.skyMigration.ok, true, "retry " + n);
    assert.equal(s.snapshot(), clean.snapshot(), "write " + n);
  }
});
test("M6 quota from EACH write onward (the storage is full): ok:false, no throw, and a later run with room ends in the same state as one clean run", () => {
  const clean = cleanRun();
  for (let n = 0; n < clean.calls; n++) {
    const s = SCENE(); s.fail = (_k, i) => i >= n; const r = open(s); open(s);
    assert.equal(r.pageMigration.ok && r.skyMigration.ok, false, "write " + n);
    s.fail = null; const again = open(s); assert.equal(again.pageMigration.ok && again.skyMigration.ok, true, "retry " + n);
    assert.equal(s.snapshot(), clean.snapshot(), "write " + n);
  }
});
test("M6 when a put fails, the pairs whose marks landed are recorded (so removing one of them sticks) and the others are not", () => {
  const s = live({ "A.a|node": "follow", "C.c|node": "object", "D.d|node": "question" }); s.fail = (k) => k === MARK_PREFIX + "C.c";
  const r = open(s); assert.equal(r.pageMigration.ok, false); assert.deepEqual(seen(s).page, [["A.a", "follow"]]); assert.deepEqual(r.pageMigration.pending, ["C.c", "D.d"]); assert.equal(r.pageMigration.marks.copied, 1);
  marksOf(s).clearMark("A.a"); s.fail = null; open(s); assert.deepEqual(words(s), [["C.c", "objected"], ["D.d", "unsure"]]);
});
test("M6 a mark write that does not read back is a failure and its pair is not recorded", () => {
  const s = live({ "A.a|node": "follow" }); s.drop = (k) => k === MARK_PREFIX + "A.a";
  const r = open(s); assert.equal(r.pageMigration.ok, false); assert.equal(s.getItem(SEEN), null); s.drop = null; open(s); assert.deepEqual(words(s), [["A.a", "followed"]]);
});
test("M6 the seen-set write is READ BACK: a silently dropped or damaged first write is ok:false and leaves no unreadable seen set behind", () => {
  for (const hook of [(s) => { s.drop = (k) => k === SEEN; }, (s) => { s.mangle = (k, v) => (k === SEEN ? v.slice(0, -4) : v); }]) {
    const s = live({ "A.a|node": "follow" }); hook(s);
    const r = open(s); assert.equal(r.pageMigration.ok, false); assert.equal(r.pageMigration.code, "storage-unavailable"); assert.equal(s.getItem(SEEN), null); assert.deepEqual(words(s), [["A.a", "followed"]]);
    s.drop = null; s.mangle = null; assert.equal(open(s).pageMigration.ok, true); assert.deepEqual(seen(s).page, [["A.a", "follow"]]);
  }
});
test("M6 a damaged LATER seen-set write puts the earlier set back, so earlier removals stay removed", () => {
  const s = live({ "A.a|node": "follow" }); open(s); marksOf(s).clearMark("A.a"); const before = s.getItem(SEEN);
  oldPage(s, PM, { "A.a|node": "follow", "C.c|node": "object" });
  let once = true; s.mangle = (k, v) => { if (k === SEEN && once) { once = false; return v.slice(0, -4); } return v; };
  assert.equal(open(s).pageMigration.ok, false); assert.equal(s.getItem(SEEN), before);
  s.mangle = null; assert.equal(open(s).pageMigration.ok, true); assert.deepEqual(words(s), [["C.c", "objected"]]);
});
test("M6 when every seen-set write is damaged, the key is never removed once it held a set: the migration then fails closed instead of bringing removed marks back", () => {
  const s = live({ "A.a|node": "follow" }); open(s); marksOf(s).clearMark("A.a");
  oldPage(s, PM, { "A.a|node": "follow", "C.c|node": "object" }); s.mangle = (k, v) => (k === SEEN ? v.slice(0, -4) : v);
  assert.equal(open(s).pageMigration.ok, false); assert.notEqual(s.getItem(SEEN), null);
  s.mangle = null; assert.equal(open(s).pageMigration.code, "unreadable-seen"); assert.deepEqual(words(s), [["C.c", "objected"]]);
});
test("M6 marks landed but the seen set could not be written: the next run decides them again without a second write of the mark; the one cost is that a removal made in between is undone", () => {
  const s = live({ "A.a|node": "follow", "C.c|node": "object" }); s.fail = (k) => k === SEEN;
  assert.equal(open(s).pageMigration.ok, false); assert.equal(s.getItem(SEEN), null);
  marksOf(s).clearMark("C.c"); s.fail = null; s.log = [];
  const r = open(s); assert.equal(r.pageMigration.ok, true); assert.equal(r.pageMigration.marks.copied, 1);
  assert.deepEqual(s.log, [["set", SEEN], ["set", MARK_PREFIX + "C.c"], ["set", SEEN]]); assert.deepEqual(words(s), [["A.a", "followed"], ["C.c", "objected"]]);
});

/* ---------------- S ---------------- */
test("S1 a sky mark removed through marks.js stays removed on later calls", () => {
  const s = live(undefined, undefined, { 0: "understood", 1: "objected" }); const o = open(s);
  o.marks.clearMark("Name.s0"); open(s); open(s);
  assert.deepEqual(words(s), [["Name.s1", "objected"]]);
});
test("S1 a sky mark the old sky page writes after the first run is copied on the next, and nothing new writes nothing", () => {
  const s = live(undefined, undefined, { 0: "understood" }); open(s);
  oldPage(s, SKY_KEY, { 0: "understood", 5: "not sure" }); const r = open(s);
  assert.equal(r.skyMigration.placed, 1); assert.deepEqual(words(s), [["Name.s0", "followed"], ["Name.s5", "unsure"]]);
  const w = s.calls; const again = open(s); assert.equal(s.calls, w); assert.deepEqual([again.skyMigration.ran, again.skyMigration.placed, again.skyMigration.unplaced, again.skyMigration.notKept], [true, 0, 0, 0]);
});
test("S1 waiting sky data does not stop the page records, and the sky part runs once the data arrives", () => {
  const s = live({ "A.a|node": "follow" }, ["B.b"], { 0: "understood" });
  for (const over of [{ names: undefined, nodeOrderSha256: undefined }, { names: null }, { nodeOrderSha256: null }]) assert.equal(open(s, over).skyMigration.waiting, true);
  assert.deepEqual(words(s), [["A.a", "followed"]]); assert.deepEqual(bms(s), [["B.b", SENTINEL]]); assert.deepEqual(seenSky(s), []);
  assert.equal(open(s).skyMigration.placed, 1); assert.deepEqual(words(s), [["A.a", "followed"], ["Name.s0", "followed"]]);
});
test("S2 a sky pair never overwrites a held mark, whatever its time or word (a sentinel mark with a less doubtful word included), and removing that mark later does not bring the sky word back", () => {
  for (const time of [SENTINEL, T1]) {
    const s = live(undefined, undefined, { 0: "objected" }); marksOf(s).putMark("Name.s0", "followed", time);
    const r = open(s); assert.equal(r.skyMigration.ok, true); assert.deepEqual(listed(s), [["Name.s0", "followed", time]]); assert.deepEqual(unplaced(s).marks, { 0: "objected" });
    assert.deepEqual(seen(s).sky, [["0", "objected"]]); marksOf(s).clearMark("Name.s0"); open(s); assert.deepEqual(words(s), []);
  }
});
test("S2 an unreadable held mark is held too; and a held pair is recorded even when the unplaced record cannot take it", () => {
  const s = live(undefined, undefined, { 0: "objected" }); s.m.set(MARK_PREFIX + "Name.s0", "{junk"); open(s);
  assert.equal(s.getItem(MARK_PREFIX + "Name.s0"), "{junk"); s.m.delete(MARK_PREFIX + "Name.s0"); open(s); assert.deepEqual(words(s), []);
  const t = live(undefined, undefined, { 0: "objected" }); marksOf(t).putMark("Name.s0", "followed", T1);
  const foreign = JSON.stringify({ v: 1, node_order_sha256: null, marks: { 7: "in progress" } }); t.m.set(UNPLACED_KEY, foreign);
  const r = open(t); assert.equal(r.skyMigration.notKept, 1); assert.equal(t.getItem(UNPLACED_KEY), foreign); assert.deepEqual(seen(t).sky, [["0", "objected"]]);
  marksOf(t).clearMark("Name.s0"); open(t); assert.deepEqual(words(t), []);
});
test("S2 the sky equivalent of a changed word: a sky word changed after it was placed does not replace the stored mark", () => {
  const s = live(undefined, undefined, { 0: "understood" }); open(s); oldPage(s, SKY_KEY, { 0: "objected" }); const r = open(s);
  assert.deepEqual(words(s), [["Name.s0", "followed"]]); assert.equal(r.skyMigration.unplaced, 1); assert.deepEqual(unplaced(s).marks, { 0: "objected" });
});
test("S3 a hash that does not match records NO pair: a later call with the right order data places them; the unplaced record is left as it is", () => {
  const s = live(undefined, undefined, { 0: "understood", 1: "objected", 2: "in progress" });
  const m = open(s, { nodeOrderSha256: OTHER_SHA }); assert.equal(m.skyMigration.mismatch, true); assert.equal(m.skyMigration.unplaced, 3); assert.deepEqual(seenSky(s), []); const record = s.getItem(UNPLACED_KEY);
  const w = s.calls; assert.equal(open(s, { nodeOrderSha256: OTHER_SHA }).skyMigration.unplaced, 3); assert.equal(s.calls, w, "a repeated mismatch writes nothing");
  const r = open(s); assert.equal(r.skyMigration.placed, 2); assert.deepEqual(words(s), [["Name.s0", "followed"], ["Name.s1", "objected"]]);
  assert.equal(s.getItem(UNPLACED_KEY), record); assert.deepEqual([r.skyMigration.unplaced, r.skyMigration.notKept], [1, 0]); assert.deepEqual(seenSky(s), [["0", "understood"], ["1", "objected"], ["2", "in progress"]]);
});
test("S3 a repeated mismatch with one more entry: the record is not changed; the entries it already holds count as kept and only the new one as not kept", () => {
  const s = live(undefined, undefined, { 0: "understood", 1: "objected" }); open(s, { nodeOrderSha256: OTHER_SHA }); const record = s.getItem(UNPLACED_KEY);
  oldPage(s, SKY_KEY, { 0: "understood", 1: "objected", 5: "objected" }); const r = open(s, { nodeOrderSha256: OTHER_SHA });
  assert.deepEqual([r.skyMigration.unplaced, r.skyMigration.notKept], [2, 1]); assert.equal(s.getItem(UNPLACED_KEY), record); assert.deepEqual(seenSky(s), []);
});
test("S3 a mismatch run leaves out the pairs already decided", () => {
  const s = live(undefined, undefined, { 0: "understood" }); open(s); oldPage(s, SKY_KEY, { 0: "understood", 5: "objected" });
  const r = open(s, { nodeOrderSha256: OTHER_SHA }); assert.equal(r.skyMigration.unplaced, 1); assert.deepEqual(unplaced(s).marks, { 5: "objected" });
});
test("S3 a NEW unplaceable entry after a record exists: the record is never changed; the entry stays only in sky.marks, is counted on every run, is not recorded, and is kept once the record holds no marks", () => {
  const s = live(undefined, undefined, { 0: "in progress" }); open(s); const record = s.getItem(UNPLACED_KEY); assert.deepEqual(seenSky(s), [["0", "in progress"]]);
  oldPage(s, SKY_KEY, { 0: "in progress", 3: "in progress" });
  for (let i = 0; i < 2; i++) { const w = s.calls; const r = open(s); assert.deepEqual([r.skyMigration.ok, r.skyMigration.unplaced, r.skyMigration.notKept], [true, 0, 1]); assert.equal(s.calls, w); assert.equal(s.getItem(UNPLACED_KEY), record); assert.deepEqual(seenSky(s), [["0", "in progress"]]); }
  s.m.delete(UNPLACED_KEY); const r = open(s); assert.equal(r.skyMigration.unplaced, 1); assert.deepEqual(unplaced(s).marks, { 3: "in progress" }); assert.deepEqual(seenSky(s), [["0", "in progress"], ["3", "in progress"]]);
});
test("S3 a record from another build that happens to hold the same index and word does not count as keeping it", () => {
  const s = live(undefined, undefined, { 3: "in progress" }); const foreign = JSON.stringify({ v: 1, node_order_sha256: OTHER_SHA, marks: { 3: "in progress" } }); s.m.set(UNPLACED_KEY, foreign);
  const r = open(s); assert.deepEqual([r.skyMigration.unplaced, r.skyMigration.notKept], [0, 1]); assert.deepEqual(seenSky(s), []);
});
test("S2/M6 a held pair whose unplaced write fails is recorded at once (a removal cannot bring the sky word back) and is still owed to the unplaced record on the retry", () => {
  const s = live(undefined, undefined, { 0: "objected" }); marksOf(s).putMark("Name.s0", "followed", T1); s.fail = (k) => k === UNPLACED_KEY;
  assert.equal(open(s).skyMigration.ok, false); assert.deepEqual(seen(s).sky, [["0", "objected"]]); assert.deepEqual(seen(s).skyOwed, [["0", "objected"]]);
  marksOf(s).clearMark("Name.s0"); s.fail = null; assert.equal(open(s).skyMigration.ok, true);
  assert.deepEqual(words(s), []); assert.deepEqual(unplaced(s).marks, { 0: "objected" }); assert.deepEqual(seen(s).skyOwed, []);
});
test("S2/M6 an owed pair waits through a mismatch run (its index means beta 0's star) and is paid by the next run with the right data, even if sky.marks has changed since", () => {
  const s = live(undefined, undefined, { 0: "objected" }); marksOf(s).putMark("Name.s0", "followed", T1); s.fail = (k) => k === UNPLACED_KEY; open(s); s.fail = null;
  oldPage(s, SKY_KEY, {}); const w = s.calls; open(s, { nodeOrderSha256: OTHER_SHA }); assert.equal(s.calls, w); assert.deepEqual(seen(s).skyOwed, [["0", "objected"]]);
  open(s); assert.deepEqual(unplaced(s), { v: 1, node_order_sha256: BETA0_SHA, marks: { 0: "objected" } }); assert.deepEqual(seen(s).skyOwed, []);
});

test("S4 page first, then sky: when both name one address in one call, the star-page mark is the one kept, less doubtful or not", () => {
  for (const [pageWord, state, skyWord] of [["follow", "followed", "objected"], ["object", "objected", "understood"]]) {
    const s = live({ "Name.s0|node": pageWord }, undefined, { 0: skyWord }); const r = open(s);
    assert.deepEqual(listed(s), [["Name.s0", state, SENTINEL]]); assert.deepEqual(unplaced(s).marks, { 0: skyWord }); assert.equal(r.skyMigration.unplaced, 1);
  }
});
test("S4 when the page put for an address fails, the sky does not take that address: the pair is deferred, nothing about it is recorded, and the retry keeps the star-page mark", () => {
  const s = live({ "Name.s0|node": "follow" }, undefined, { 0: "objected", 1: "understood", 3: "in progress" }); s.fail = (k) => k === MARK_PREFIX + "Name.s0";
  const r = open(s); assert.equal(r.pageMigration.ok, false); assert.equal(r.skyMigration.ok, true); assert.equal(r.skyMigration.deferred, 1);
  assert.deepEqual(words(s), [["Name.s1", "followed"]]); assert.deepEqual(seenSky(s), [["1", "understood"]]); assert.equal(s.getItem(UNPLACED_KEY), null, "the unplaced record waits for the deferred pair");
  s.fail = null; open(s); assert.deepEqual(words(s), [["Name.s0", "followed"], ["Name.s1", "followed"]]); assert.deepEqual(unplaced(s).marks, { 0: "objected", 3: "in progress" });
});

test("S5 openMarks returns the marks store and both reports, and works on the same storage", () => {
  const s = live({ "A.a|node": "follow" }, undefined, { 0: "understood" }); const r = open(s);
  assert.deepEqual(Object.keys(r).sort(), ["marks", "pageMigration", "skyMigration"]);
  assert.equal(r.marks.markState("A.a"), "followed"); assert.equal(r.marks.markState("Name.s0"), "followed");
  assert.deepEqual([r.pageMigration.ok, r.skyMigration.ok, r.pageMigration.pending], [true, true, []]);
});
test("S5 the page migration's failure does not stop the sky, and the caller sees which failed", () => {
  const s = live({ "A.a|node": "follow" }, undefined, { 0: "understood" }); s.fail = (k) => k === MARK_PREFIX + "A.a";
  const r = open(s); assert.deepEqual([r.pageMigration.ok, r.skyMigration.ok, r.skyMigration.placed], [false, true, 1]); assert.deepEqual(words(s), [["Name.s0", "followed"]]);
  const bad = live("{nope", undefined, { 0: "understood" }); const b = open(bad); assert.equal(b.pageMigration.marks.recordUnreadable, true); assert.equal(b.skyMigration.placed, 1);
});
test("S5 the sky migration's failure does not stop the page records", () => {
  const s = live({ "A.a|node": "follow" }, undefined, { 0: "understood" }); s.fail = (k) => k === MARK_PREFIX + "Name.s0";
  const r = open(s); assert.deepEqual([r.pageMigration.ok, r.skyMigration.ok], [true, false]); assert.deepEqual(words(s), [["A.a", "followed"]]);
  const t = live({ "A.a|node": "follow" }, undefined, { 0: "understood" }); const names = new Proxy(NAMES, { get(a, k) { if (k === "0") throw new Error("names broke"); return Reflect.get(a, k); } });
  const x = open(t, { names }); assert.deepEqual([x.pageMigration.ok, x.skyMigration.ok], [true, false]); assert.deepEqual(words(t), [["A.a", "followed"]]);
});
test("S5 openMarks never throws: no options, no storage, a storage that throws on everything, and options that throw when read", () => {
  const broken = { get length() { throw new Error("x"); }, key() { throw new Error("x"); }, getItem() { throw new Error("x"); }, setItem() { throw new Error("x"); }, removeItem() { throw new Error("x"); } };
  for (const o of [undefined, {}, { storage: null }, { storage: broken, names: NAMES, nodeOrderSha256: BETA0_SHA }, { storage: {}, names: NAMES, nodeOrderSha256: BETA0_SHA }]) {
    const r = openMarks(o); assert.equal(r.pageMigration.ok, false); assert.equal(typeof r.marks.markState, "function"); assert.equal(r.skyMigration.ok === false || r.skyMigration.waiting === true, true);
  }
  const s = live({ "A.a|node": "follow" }); const r = openMarks({ storage: s, get names() { throw new Error("getter"); } });
  assert.deepEqual([r.pageMigration.ok, r.skyMigration.ok], [true, false]); assert.deepEqual(words(s), [["A.a", "followed"]]);
});
test("S5 safe to call again at any time: a mark the old page wrote just now is in the profile model after one more call (the call made before a save)", () => {
  const s = live({ "A.a|node": "follow" }); open(s); open(s); oldPage(s, PM, { "A.a|node": "follow", "C.c|node": "object" }); open(s);
  assert.deepEqual(createProfileStore({ storage: s, maps }).toModel().model.sections.marks.items.map((m) => m.star), ["A.a", "C.c"]);
});

test("H hygiene: pagemigrate.js imports only marks.js, opens no page or network door, and its header states when the re-run ends", () => {
  const src = readFileSync(fileURLToPath(new URL("../pagemigrate.js", import.meta.url)), "utf8");
  assert.deepEqual([...src.matchAll(/^import .* from "([^"]+)";/gm)].map((m) => m[1]), ["./marks.js"]);
  const code = src.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const bad of ["innerHTML", "outerHTML", "document", "window", "fetch", "eval(", "Function(", "location", "href", "localStorage", "sessionStorage", "XMLHttpRequest", "setTimeout"]) assert.ok(!code.includes(bad), bad);
  assert.ok(src.slice(0, src.indexOf("*/")).includes("release 0.3"));
});
test("H createSkyMigration alone is guarded by the same seen set", () => {
  const s = live(undefined, undefined, { 0: "understood" }); const run = () => createSkyMigration({ storage: s, names: NAMES, nodeOrderSha256: BETA0_SHA }).run();
  run(); marksOf(s).clearMark("Name.s0"); run(); assert.deepEqual(words(s), []);
});
