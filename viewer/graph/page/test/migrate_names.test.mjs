/* The names the sky migration is given. The empty-array cell was written BEFORE the fix (contract-first); the spelling cells pin what the module already does.
   CONTRACT
     N1  an empty names array is not data: run() waits, writing nothing and recording nothing, and a later call with names places the marks.
     N2  the hash is judged from nodeOrderSha256 exactly as passed, never computed from names, and names are used as given: the module strips nothing. So the page passes names in ITS OWN spelling, beside the build's stored hash. */
import test from "node:test";
import assert from "node:assert/strict";
import { openMarks, createSkyMigration, SKY_KEY, UNPLACED_KEY, SENTINEL, SKY_SENTINEL, BETA0_SHA } from "../skymigrate.js";
import { createMarks } from "../marks.js";

const PM = "rdesk.v1.marks", SEEN = "rdesk.v1.migrated_seen";
class Store {
  constructor(init = {}) { this.m = new Map(Object.entries(init)); this.calls = 0; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.calls += 1; this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}
const sky = (obj) => new Store({ [SKY_KEY]: JSON.stringify(obj) });
const run = (s, names, hash = BETA0_SHA) => createSkyMigration({ storage: s, names, nodeOrderSha256: hash }).run();
const listed = (s) => createMarks({ storage: s }).listMarks().marks.map((m) => [m.address, m.state, m.updated]);

test("N1 an empty names array waits, with beta 0's hash or another: nothing is written or recorded, and a later call with names places the marks", () => {
  for (const hash of [BETA0_SHA, "0".repeat(64)]) {
    const s = sky({ 0: "understood", 1: "in progress" }); const r = run(s, [], hash);
    assert.deepEqual(r, { ok: true, ran: false, waiting: true, notRecorded: 0 }); assert.equal(s.calls, 0); assert.equal(s.m.has(SEEN), false); assert.equal(s.m.has(UNPLACED_KEY), false);
    assert.equal(run(s, ["Name.a"]).placed, 1);
  }
});
test("N1 control: an array with one name is data", () => {
  const s = sky({ 0: "understood" }); const r = run(s, ["Name.a"]); assert.deepEqual([r.ran, r.placed, r.waiting], [true, 1, undefined]);
});
test("N1 through openMarks: the page records still run while the sky waits on an empty array", () => {
  const s = new Store({ [PM]: '{"A.a|node":"follow"}', [SKY_KEY]: '{"0":"objected"}' }); const r = openMarks({ storage: s, names: [], nodeOrderSha256: BETA0_SHA });
  assert.deepEqual([r.pageMigration.ok, r.skyMigration.waiting], [true, true]); assert.deepEqual(listed(s), [["A.a", "followed", SENTINEL]]);
});

/* the strip the live pages apply to the star file's names before they key and show them */
const PAGE_SPELLING = (n) => n.replace(/^_private\.[^ ]*?\.0\./, "");
const FILE_NAMES = ["_private.Lib.X.0.New.foo", "Plain.bar"];
test("N2 stripped names beside the build's stored hash place correctly: one star, one name, and the page mark is the one kept", () => {
  const names = FILE_NAMES.map(PAGE_SPELLING); assert.deepEqual(names, ["New.foo", "Plain.bar"]);
  const s = new Store({ [PM]: '{"New.foo|node":"follow"}', [SKY_KEY]: '{"0":"objected","1":"understood"}' });
  const r = openMarks({ storage: s, names, nodeOrderSha256: BETA0_SHA });
  assert.deepEqual([r.skyMigration.mismatch, r.skyMigration.placed], [false, 1]);
  assert.deepEqual(listed(s), [["New.foo", "followed", SENTINEL], ["Plain.bar", "followed", SKY_SENTINEL]]);
});
test("N2 names are used as given: the module strips nothing, so the file's spelling would give one star a second name", () => {
  const s = new Store({ [PM]: '{"New.foo|node":"follow"}', [SKY_KEY]: '{"0":"objected"}' });
  openMarks({ storage: s, names: FILE_NAMES, nodeOrderSha256: BETA0_SHA });
  assert.deepEqual(listed(s).map((m) => m[0]), ["New.foo", "_private.Lib.X.0.New.foo"]);
});
