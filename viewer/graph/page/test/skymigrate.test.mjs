/* skymigrate.js: migration "v0" of the sky page's own marks (key sky.marks, keyed by star INDEX) into the Reader's Desk marks store. Written BEFORE the code (contract-first).
   Basis: profile-v1 section 4 (the sentinel time and the hash-mismatch outcome). Profile v1.8 REVERSED the once-only flag: the migration runs on every call, guarded by a seen set. The cells of the seen set and of openMarks are in pagemigrate.test.mjs.
   CONTRACT
     K1  exports SKY_KEY "sky.marks", UNPLACED_KEY "rdesk.v1.unplaced_sky_marks", SENTINEL "1970-01-01T00:00:00Z", SKY_SENTINEL "1969-12-31T00:00:00Z", BETA0_SHA (beta 0's node_order_sha256), createSkyMigration, openMarks. No once-only flag is exported.
     K2  createSkyMigration({ storage, names, nodeOrderSha256 }).run(): when nodeOrderSha256 === BETA0_SHA and names is an array, each sky entry "<index>": word is mapped index -> names[index], understood -> followed, not sure -> unsure, objected -> objected; step null (the store address is the name);
         every migrated mark is stamped updated = SKY_SENTINEL (older than every real mark and than a page-record mark). sky.marks is left byte for byte as it was. The seen set rdesk.v1.migrated_seen is written LAST, after every put.
     K3  an entry that cannot be placed goes, exactly as read (raw index key, raw value), into UNPLACED_KEY = {"v":1,"node_order_sha256":<BETA0_SHA when the hash matched, else null>,"marks":{...}}: the word "in progress", an unknown word or a non-string value, an index that is not a plain non-negative integer or is out of range, a name the marks store refuses as an address.
     K4  when the hash does not match (a different hash) NOTHING is placed: the whole raw sky.marks goes into UNPLACED_KEY (node_order_sha256 null), NO pair is recorded, and the result says mismatch with the count.
     K5  a sky mark never overwrites a mark the store already holds for that star (any word, any time, readable or not): it goes to UNPLACED_KEY and the stored mark is unchanged. A mark this migration itself placed earlier (same word, SKY_SENTINEL time) counts as ITS OWN work, so a retry does not move it to unplaced.
     K6  every call: with nothing new run() writes nothing; an entry added since, whose (index, word) pair is not yet recorded, is acted on.
     K7  a failing put (quota, or a store that refuses) answers { ok:false, code, message } (never throws) and writes no UNPLACED_KEY; marks already placed stay; the next run with room finishes the job and ends in the same state as one clean run.
     K8  nothing to migrate: sky.marks absent or an empty object -> ran:true, placed 0, unplaced 0, nothing written at all. sky.marks that is not a JSON object (bad JSON, an array, a number) -> skyUnreadable:true, nothing placed, nothing written, sky.marks untouched.
     K9  counter-case: a real mark made later or earlier on ANOTHER computer beats the migrated one in the merge (real objected at 10:00 vs migrated understood); with the migration-moment stamp it would not.
     K10 two computers that migrated different words for one star merge to the more doubtful word in BOTH load orders.
     K11 openMarks({storage, names, nodeOrderSha256}) runs the migrations and returns { marks, pageMigration, skyMigration }: a visitor who never opens Home sees the migrated mark through the star page's own marks store.
     K12 duplicates: two indexes that map to one name: the lower index places, the higher goes to unplaced (it meets the mark just placed with a different word) - and with the same word the second is a no-op that is ALSO unplaced only if the word differs.
     K13 hygiene: imports only ./marks.js and ./pagemigrate.js; no innerHTML, outerHTML, document, window, fetch, eval, Function(, location, href; the keys it writes are marks, UNPLACED_KEY and the seen set only. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as sm from "../skymigrate.js";
import { createMarks, MARK_PREFIX } from "../marks.js";
import { createProfileStore } from "../profilestore.js";
import { mergeProfile } from "../profilemerge.js";
import { readProfile } from "../profile.js";

const { SKY_KEY, UNPLACED_KEY, SENTINEL, SKY_SENTINEL, BETA0_SHA, createSkyMigration, openMarks } = sm;
const SEEN_KEY = "rdesk.v1.migrated_seen";
const T1 = "2026-11-29T10:00:00.000Z", T2 = "2026-11-29T11:00:00.000Z";
const NAMES = Array.from({ length: 8 }, (_, i) => "Name.s" + i);
const quota = () => Object.assign(new Error("quota"), { name: "QuotaExceededError" });
class Store {
  constructor(limit = Infinity) { this.m = new Map(); this.limit = limit; this.failKey = null; this.writes = 0; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  size() { let n = 0; for (const [k, v] of this.m) n += k.length + v.length; return n; }
  setItem(k, v) {
    v = String(v);
    if (this.failKey !== null && k.startsWith(this.failKey)) throw quota();
    const had = this.m.get(k); const next = this.size() - (had === undefined ? 0 : k.length + had.length) + k.length + v.length;
    if (next > this.limit) throw quota();
    this.writes += 1; this.m.set(k, v);
  }
  removeItem(k) { this.m.delete(k); }
  snapshot() { return JSON.stringify([...this.m.entries()]); }
}
const sky = (obj) => { const s = new Store(); s.m.set(SKY_KEY, JSON.stringify(obj)); return s; };
const mig = (storage, over = {}) => createSkyMigration({ storage, names: NAMES, nodeOrderSha256: BETA0_SHA, ...over });
const marksOf = (storage) => createMarks({ storage });
const stateOf = (storage, name) => marksOf(storage).markState(name);
const listed = (storage) => marksOf(storage).listMarks().marks.map((m) => [m.address, m.state, m.updated]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
const unplaced = (storage) => JSON.parse(storage.getItem(UNPLACED_KEY));
const seenSky = (storage) => (storage.getItem(SEEN_KEY) === null ? [] : JSON.parse(storage.getItem(SEEN_KEY)).sky.map((p) => p[0]));

test("K1 the constants", () => {
  assert.equal(SKY_KEY, "sky.marks"); assert.equal(UNPLACED_KEY, "rdesk.v1.unplaced_sky_marks"); assert.equal(sm.MIGRATED_KEY, undefined); assert.equal(SENTINEL, "1970-01-01T00:00:00Z"); assert.equal(SKY_SENTINEL, "1969-12-31T00:00:00Z");
  assert.equal(BETA0_SHA, "35b218050b12f188b0b9f582d292e35dffaa8f32244e90d8f107a8e6a83b4795"); assert.equal(typeof createSkyMigration, "function"); assert.equal(typeof openMarks, "function");
});

test("K2 each sky word goes to the store's word at the star's Lean name with the SKY_SENTINEL time; sky.marks is untouched; the seen set is written last", () => {
  const s = sky({ 0: "understood", 1: "not sure", 2: "objected" }); const skyBefore = s.getItem(SKY_KEY);
  const order = []; const real = s.setItem.bind(s); s.setItem = (k, v) => { order.push(k); return real(k, v); };
  const r = mig(s).run();
  assert.deepEqual({ ok: r.ok, ran: r.ran, placed: r.placed, unplaced: r.unplaced, mismatch: r.mismatch }, { ok: true, ran: true, placed: 3, unplaced: 0, mismatch: false });
  assert.deepEqual(listed(s), [["Name.s0", "followed", SKY_SENTINEL], ["Name.s1", "unsure", SKY_SENTINEL], ["Name.s2", "objected", SKY_SENTINEL]]);
  assert.equal(s.getItem(SKY_KEY), skyBefore); assert.equal(s.m.has(UNPLACED_KEY), false); assert.deepEqual(seenSky(s), ["0", "1", "2"]);
  assert.equal(order[order.length - 1], SEEN_KEY, "the seen set is the LAST write"); assert.equal(order.filter((k) => k === SEEN_KEY).length, 1);
  assert.deepEqual([...s.m.keys()].filter((k) => !k.startsWith(MARK_PREFIX)).sort(), [SEEN_KEY, SKY_KEY].sort());
});

test("K3 what cannot be placed is kept raw, exactly as read, with the build hash when it matched", () => {
  const raw = { 0: "understood", 3: "in progress", 4: "great", 5: 5, "-1": "objected", "1.5": "objected", abc: "objected", 99: "objected", " 2": "objected", "02": "objected" };
  const s = sky(raw); const r = mig(s).run();
  assert.equal(r.placed, 1); assert.equal(r.unplaced, 4); assert.equal(r.notKept, 5); assert.deepEqual(listed(s), [["Name.s0", "followed", SKY_SENTINEL]]);
  /* kept raw: a key of 1 to 6 digits and a string word of at most 32 code points. Not kept: a key that is not 1-6 digits, a value that is not such a string; those stay in sky.marks and are counted in notKept. */
  const u = unplaced(s); assert.deepEqual(u, { v: 1, node_order_sha256: BETA0_SHA, marks: { 3: "in progress", 4: "great", 99: "objected", "02": "objected" } });
  const t = sky({ 0: "objected" }); const bad = mig(t, { names: ["Name.a~0123456789ab"] }).run(); assert.equal(bad.placed, 0); assert.equal(bad.unplaced, 1); assert.deepEqual(unplaced(t).marks, { 0: "objected" });
  const long = sky({ 0: "x".repeat(32), 1: "x".repeat(33), 1234567: "understood", 123456: "understood" }); const lr = mig(long, { names: ["Name.a"] }).run();
  assert.equal(lr.placed, 0); assert.deepEqual(Object.keys(unplaced(long).marks).sort(), ["0", "123456"]); assert.equal(lr.notKept, 2);
});

test("K4 a hash that does not match places NOTHING: the whole raw sky.marks is kept, no pair is recorded, and the result says how many", () => {
  for (const over of [{ nodeOrderSha256: "0".repeat(64) }, { nodeOrderSha256: "f".repeat(64) }]) { /* only a present 64-hex string that differs from beta 0's is a mismatch */
    const s = sky({ 0: "understood", 1: "in progress" }); s.m.set(MARK_PREFIX + "Name.keep", JSON.stringify({ v: 1, at: "Name.keep", state: "followed", updated: T1 })); const before = listed(s);
    const r = mig(s, over).run(); assert.deepEqual({ ok: r.ok, ran: r.ran, placed: r.placed, unplaced: r.unplaced, mismatch: r.mismatch }, { ok: true, ran: true, placed: 0, unplaced: 2, mismatch: true }, JSON.stringify(over)); assert.equal(r.notKept, 0);
    assert.deepEqual(unplaced(s), { v: 1, node_order_sha256: null, marks: { 0: "understood", 1: "in progress" } }); assert.deepEqual(listed(s), before); assert.equal(s.getItem(SEEN_KEY), null);
  }
});

test("K5 a sky mark never overwrites a stored mark: it goes to unplaced and the stored mark is unchanged; a mark this migration placed earlier is its own work", () => {
  const s = sky({ 0: "understood", 1: "objected" }); marksOf(s).putMark("Name.s0", "objected", T1);
  const r = mig(s).run(); assert.equal(r.placed, 1); assert.equal(r.unplaced, 1);
  assert.deepEqual(listed(s), [["Name.s0", "objected", T1], ["Name.s1", "objected", SKY_SENTINEL]]); assert.deepEqual(unplaced(s).marks, { 0: "understood" });
  const u = sky({ 0: "understood" }); u.m.set(MARK_PREFIX + "Name.s0", "{not a mark"); const before = u.getItem(MARK_PREFIX + "Name.s0");
  const ur = mig(u).run(); assert.equal(ur.unplaced, 1); assert.equal(u.getItem(MARK_PREFIX + "Name.s0"), before); assert.deepEqual(unplaced(u).marks, { 0: "understood" });
});

test("K6 every call: with nothing new a run writes nothing; an entry added to sky.marks since is placed", () => {
  const s = sky({ 0: "understood" }); mig(s).run(); const w = s.writes;
  const same = mig(s).run(); assert.deepEqual({ ok: same.ok, ran: same.ran, placed: same.placed }, { ok: true, ran: true, placed: 0 }); assert.equal(s.writes, w);
  s.m.set(SKY_KEY, JSON.stringify({ 0: "understood", 1: "objected" }));
  const again = mig(s).run(); assert.equal(again.placed, 1); assert.equal(stateOf(s, "Name.s1"), "objected");
});

test("K7 a failing put answers ok:false, never throws, does not record the failed pair; the retry with room ends where one clean run ends", () => {
  const clean = sky({ 0: "understood", 1: "objected", 2: "in progress" }); mig(clean).run();
  const s = sky({ 0: "understood", 1: "objected", 2: "in progress" }); s.failKey = MARK_PREFIX + "Name.s1";
  const r = mig(s).run(); assert.equal(r.ok, false); assert.equal(r.code, "storage-full"); assert.equal(typeof r.message, "string");
  assert.deepEqual(seenSky(s), ["0"]); assert.equal(s.m.has(UNPLACED_KEY), false); assert.equal(stateOf(s, "Name.s0"), "followed");
  s.failKey = null; const again = mig(s).run(); assert.equal(again.ok, true); assert.equal(again.ran, true);
  assert.deepEqual(listed(s), listed(clean)); assert.deepEqual(unplaced(s), unplaced(clean)); assert.equal(s.getItem(SEEN_KEY), clean.getItem(SEEN_KEY));
  const u = sky({ 0: "in progress" }); u.failKey = UNPLACED_KEY; const ur = mig(u).run(); assert.equal(ur.ok, false); assert.equal(u.m.has(SEEN_KEY), false);
  const f = sky({ 0: "understood" }); f.failKey = SEEN_KEY; const fr = mig(f).run(); assert.equal(fr.ok, false); assert.equal(f.m.has(SEEN_KEY), false);
  assert.equal(createSkyMigration({ storage: null, names: NAMES, nodeOrderSha256: BETA0_SHA }).run().ok, false);
});

test("K8 nothing to migrate: absent or empty sky.marks is a clean run that writes nothing; an unreadable sky.marks is reported, left as it is, and places nothing", () => {
  for (const raw of [null, "{}"]) {
    const s = new Store(); if (raw !== null) s.m.set(SKY_KEY, raw); const r = mig(s).run();
    assert.deepEqual({ ok: r.ok, ran: r.ran, placed: r.placed, unplaced: r.unplaced, skyUnreadable: !!r.skyUnreadable }, { ok: true, ran: true, placed: 0, unplaced: 0, skyUnreadable: false });
    assert.equal(s.writes, 0); assert.equal(s.m.has(UNPLACED_KEY), false);
  }
  for (const raw of ["{nope", "[1,2]", "5", "null", "\"x\""]) {
    const s = new Store(); s.m.set(SKY_KEY, raw); const r = mig(s).run();
    assert.equal(r.ok, true); assert.equal(r.skyUnreadable, true, raw); assert.equal(r.placed, 0); assert.equal(s.writes, 0); assert.equal(s.m.has(UNPLACED_KEY), false); assert.equal(s.getItem(SKY_KEY), raw);
  }
});

/* ---- the merge counter-cases ---- */
const maps = { nameOf: (id) => (id.startsWith("st-") ? "Name." + id.slice(3) : null), idOf: (n) => (n.startsWith("Name.") ? "st-" + n.slice(5) : null), hashOf: () => null, refOf: () => null, anchorOf: () => null };
const modelOf = (storage) => { const r = createProfileStore({ storage, maps }).toModel(); assert.equal(r.ok, true); return r.model; };
const fileModel = (marks) => { const r = readProfile(JSON.stringify({ format: "rdesk-profile", v: 1, saved: T2, sections: { marks: { v: 1, items: marks }, notes: { v: 1, items: [] }, bookmarks: { v: 1, items: [] }, opened: { v: 1, items: [] }, settings: { v: 1, values: {} } } })); assert.equal(r.ok, true); return r.profile; };
const wordOf = (m, star) => m.sections.marks.items.find((x) => x.star === star).mark;

test("K9 a real mark made on another computer beats the migrated one, whichever is older by the clock", async () => {
  for (const realTime of ["2026-11-29T10:00:00.000Z", "2026-11-29T23:59:00.000Z"]) {
    const a = sky({ 0: "understood" }); mig(a).run();
    const merged = await mergeProfile(modelOf(a), fileModel([{ star: "Name.s0", step: null, mark: "objected", updated: realTime }]));
    assert.equal(merged.ok, true); assert.equal(wordOf(merged.model, "Name.s0"), "objected", realTime);
  }
});

test("K10 two computers that migrated different words for one star merge to the more doubtful word in BOTH load orders", async () => {
  const a = sky({ 0: "understood" }); mig(a).run(); const b = sky({ 0: "objected" }); mig(b).run();
  const ab = await mergeProfile(modelOf(a), modelOf(b)); const ba = await mergeProfile(modelOf(b), modelOf(a));
  assert.equal(ab.ok && ba.ok, true); assert.equal(wordOf(ab.model, "Name.s0"), "objected"); assert.equal(wordOf(ba.model, "Name.s0"), "objected");
  const c = sky({ 0: "not sure" }); mig(c).run(); const ac = await mergeProfile(modelOf(a), modelOf(c)); const ca = await mergeProfile(modelOf(c), modelOf(a));
  assert.equal(wordOf(ac.model, "Name.s0"), "not sure"); assert.equal(wordOf(ca.model, "Name.s0"), "not sure");
});

test("K11 a visitor who never opens Home sees the migrated mark through the star page's own marks store, and a second open writes nothing", () => {
  const s = sky({ 2: "objected" }); const o = openMarks({ storage: s, names: NAMES, nodeOrderSha256: BETA0_SHA });
  assert.equal(o.skyMigration.placed, 1); assert.equal(o.marks.markState("Name.s2"), "objected");
  const w = s.writes; const o2 = openMarks({ storage: s, names: NAMES, nodeOrderSha256: BETA0_SHA }); assert.equal(o2.skyMigration.placed, 0); assert.equal(s.writes, w); assert.equal(o2.marks.markState("Name.s2"), "objected");
  const bad = openMarks({ storage: new Store(0), names: NAMES, nodeOrderSha256: BETA0_SHA }); assert.equal(typeof bad.marks.markState, "function", "a failed migration still hands back the marks store");
});

test("K12 two indexes for one name: the lower index places; the higher differs in word and goes to unplaced, or has the same word and is a no-op", () => {
  const s = sky({ 0: "understood", 1: "objected", 2: "understood" }); const r = mig(s, { names: ["Name.d", "Name.d", "Name.d"] }).run();
  assert.equal(r.placed, 1); assert.equal(r.unplaced, 1); assert.deepEqual(listed(s), [["Name.d", "followed", SKY_SENTINEL]]); assert.deepEqual(unplaced(s).marks, { 1: "objected" });
});

test("K13 hygiene: only marks.js and pagemigrate.js are imported; no markup, link, network or global door", () => {
  const src = readFileSync(fileURLToPath(new URL("../skymigrate.js", import.meta.url)), "utf8");
  const imports = [...src.matchAll(/^import .* from "([^"]+)";/gm)].map((m) => m[1]); assert.deepEqual(imports, ["./marks.js", "./pagemigrate.js"]);
  const code = src.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const bad of ["innerHTML", "outerHTML", "document", "window", "fetch", "eval(", "Function(", "location", "href", "localStorage", "sessionStorage", "XMLHttpRequest"]) assert.ok(!code.includes(bad), bad);
});

/* round 0 (my read of the fairy's code): two gaps the first cells left. */
test("K14 only a STRING word is a word, and only a string word is kept: an array, an object and a __proto__ key are not copied (they stay in sky.marks, counted); a string that is on Object.prototype is just a string, kept raw and never read as a word", () => {
  const s = new Store(); s.m.set(SKY_KEY, '{"0":["understood"],"1":{"toString":1},"2":"constructor","3":"toString","__proto__":"objected","4":"understood"}');
  const r = mig(s).run(); assert.equal(r.ok, true); assert.equal(r.placed, 1); assert.equal(r.unplaced, 2); assert.equal(r.notKept, 3);
  assert.deepEqual(listed(s), [["Name.s4", "followed", SKY_SENTINEL]]);
  const u = unplaced(s); assert.deepEqual(Object.keys(u.marks).sort(), ["2", "3"]); assert.equal(Object.getPrototypeOf(u.marks), Object.prototype);
  assert.equal(s.getItem(SKY_KEY), '{"0":["understood"],"1":{"toString":1},"2":"constructor","3":"toString","__proto__":"objected","4":"understood"}');
  const t = mig(sky({ 0: "understood" }), { names: [5] }).run(); assert.equal(t.ok, true); assert.equal(t.placed, 0); assert.equal(t.unplaced, 1);
});

test("K15 the unplaced record and the seen set are READ BACK: a browser that silently drops the write is ok:false with the raw mark not recorded, never ok:true with it lost", () => {
  for (const dropKey of [UNPLACED_KEY, SEEN_KEY]) {
    const s = sky({ 0: "understood", 1: "in progress" }); const real = s.setItem.bind(s); s.setItem = (k, v) => { if (k === dropKey) return; return real(k, v); };
    const r = mig(s).run(); assert.equal(r.ok, false, dropKey); assert.equal(typeof r.code, "string"); assert.ok(!seenSky(s).includes("1"), dropKey);
    s.setItem = real; const again = mig(s).run(); assert.equal(again.ok, true); assert.deepEqual(unplaced(s).marks, { 1: "in progress" }); assert.deepEqual(listed(s), [["Name.s0", "followed", SKY_SENTINEL]]); assert.deepEqual(seenSky(s), ["0", "1"]);
  }
});

/* round 1 of the reviewer-fairy (PR 295) */
test("K16 a stored mark with the SAME word but a real time is not the migration's own work: the sky mark goes to unplaced and the stored time stays", () => {
  const s = sky({ 0: "understood" }); marksOf(s).putMark("Name.s0", "followed", T1);
  const r = mig(s).run(); assert.equal(r.placed, 0); assert.equal(r.unplaced, 1); assert.deepEqual(listed(s), [["Name.s0", "followed", T1]]); assert.deepEqual(unplaced(s).marks, { 0: "understood" });
});

test("K17 a caller that has not given names or the hash yet (both left out, undefined) waits: ran:false with waiting:true, nothing written; a later complete call migrates", () => {
  for (const over of [{ names: undefined }, { nodeOrderSha256: undefined }, { names: undefined, nodeOrderSha256: undefined }, { nodeOrderSha256: null }, { names: null }, { names: "x" }, { names: {} }, { nodeOrderSha256: "abc" }, { nodeOrderSha256: 5 }, { nodeOrderSha256: BETA0_SHA.toUpperCase() }, { nodeOrderSha256: "" }, { nodeOrderSha256: BETA0_SHA.slice(1) }, { nodeOrderSha256: BETA0_SHA + "0" }, { nodeOrderSha256: "g" + BETA0_SHA.slice(1) }, { nodeOrderSha256: BETA0_SHA + "\n" }]) {
    const s = sky({ 0: "understood" }); const w = s.writes; const r = mig(s, over).run();
    assert.deepEqual({ ok: r.ok, ran: r.ran, waiting: r.waiting }, { ok: true, ran: false, waiting: true }, JSON.stringify(Object.keys(over))); assert.equal(s.writes, w); assert.equal(s.m.has(SEEN_KEY), false);
    assert.equal(mig(s).run().placed, 1);
  }
  assert.equal(createSkyMigration({ storage: new Store() }).run().waiting, true);
});

test("K18 a store whose getItem answers undefined for a missing key (not null) still migrates: undefined is absent", () => {
  const s = sky({ 0: "understood" }); const real = s.getItem.bind(s); s.getItem = (k) => { const v = real(k); return v === null ? undefined : v; };
  const r = mig(s).run(); assert.equal(r.ok, true); assert.equal(r.ran, true); assert.equal(r.placed, 1);
});

test("K19 over the cap (more than 12,000 keys, or more than 256 KiB of unplaced text): every mark that can be placed still is, NOTHING is stored in unplaced, sky.marks stays, only the placed pairs are recorded, and notKept says how many could not be kept", () => {
  const many = {}; for (let i = 0; i <= 12001; i++) many[i] = "a"; many[0] = "understood";
  const a = sky(many); const ar = mig(a).run(); assert.equal(ar.ok, true); assert.equal(ar.placed, 1); assert.equal(ar.unplaced, 0); assert.equal(ar.notKept, 12001); assert.equal(a.m.has(UNPLACED_KEY), false);
  assert.deepEqual(seenSky(a), ["0"]); assert.equal(a.getItem(SKY_KEY), JSON.stringify(many)); assert.deepEqual(listed(a), [["Name.s0", "followed", SKY_SENTINEL]]);
  const big = {}; for (let i = 100000; i < 106000; i++) big[i] = "x".repeat(32);
  const b = sky(big); const br = mig(b).run(); assert.equal(br.ok, true); assert.equal(br.unplaced, 0); assert.equal(br.notKept, 6000); assert.equal(b.m.has(UNPLACED_KEY), false); assert.equal(b.writes, 0);
  const fits = {}; for (let i = 100000; i < 100800; i++) fits[i] = "x".repeat(32);
  const c = sky(fits); const cr = mig(c).run(); assert.equal(cr.unplaced, 800); assert.equal(cr.notKept, 0); assert.equal(Object.keys(unplaced(c).marks).length, 800);
  const edge = {}; for (let i = 0; i < 12000; i++) edge[i] = "a"; const e = sky(edge); const er = mig(e, { names: ["Name.only"] }).run(); /* no word here can be placed; an EMPTY array would wait */
  assert.equal(er.unplaced, 12000, "exactly 12,000 keys is allowed when the text fits"); assert.equal(er.notKept, 0);
});

/* a later finding: the migration never overwrites a record the store already holds. */
const holding = (existing, skyObj) => { const s = sky(skyObj); s.m.set(UNPLACED_KEY, existing); return s; };
const recText = (marks, hash = null) => JSON.stringify({ v: 1, node_order_sha256: hash, marks });

test("K20 a readable record that Load already put in the store (the other browser's unplaced marks) is NEVER overwritten by this browser's first migration: its bytes stay, this browser's own unplaced marks stay in sky.marks and are counted in notKept and not recorded", () => {
  const loaded = recText({ 7: "in progress", 8: "objected" }, BETA0_SHA);
  const s = holding(loaded, { 0: "understood", 1: "in progress", 2: "not great" });
  const r = mig(s).run(); assert.equal(r.ok, true); assert.equal(s.getItem(UNPLACED_KEY), loaded, "the loaded record is byte for byte as it was");
  assert.equal(r.placed, 1); assert.equal(r.unplaced, 0); assert.equal(r.notKept, 2); assert.deepEqual(seenSky(s), ["0"]); assert.equal(s.getItem(SKY_KEY), JSON.stringify({ 0: "understood", 1: "in progress", 2: "not great" }));
});

test("K21 a record this migration wrote in an earlier run that failed at the seen set is its own work: the retry leaves it, reports the marks as unplaced (not notKept), and ends where one clean run ends", () => {
  const clean = sky({ 0: "understood", 1: "in progress", 2: "objected" }); mig(clean).run();
  const s = sky({ 0: "understood", 1: "in progress", 2: "objected" }); s.failKey = SEEN_KEY; assert.equal(mig(s).run().ok, false); assert.notEqual(s.getItem(UNPLACED_KEY), null);
  s.failKey = null; const again = mig(s).run(); assert.equal(again.ok, true); assert.equal(again.unplaced, 1); assert.equal(again.notKept, 0);
  assert.deepEqual(listed(s), listed(clean)); assert.equal(s.getItem(UNPLACED_KEY), clean.getItem(UNPLACED_KEY));
});

test("K22 a stored record that cannot be read is never overwritten either; a record with NO marks carries nothing to protect and is replaced", () => {
  for (const bad of ["{nope", "[]", recText({ abc: "a" }), '{"marks":[]}', '{"v":1,"node_order_sha256":null,"marks":[]}', '{"marks":{}}', '{"v":2,"node_order_sha256":null,"marks":{}}', '{"v":1,"node_order_sha256":"ABC","marks":{}}', '{"v":1,"marks":{}}', "null", '""']) {
    const s = holding(bad, { 1: "in progress" }); const r = mig(s).run(); assert.equal(r.ok, true); assert.equal(s.getItem(UNPLACED_KEY), bad, bad); assert.equal(r.unplaced, 0); assert.equal(r.notKept, 1);
  }
  for (const empty of [recText({}), recText({}, BETA0_SHA), '{"v":1,"node_order_sha256":null,"marks":{},"extra":1}']) {
    const s = holding(empty, { 1: "in progress" }); const r = mig(s).run(); assert.equal(r.ok, true); assert.equal(r.unplaced, 1); assert.equal(r.notKept, 0); assert.deepEqual(unplaced(s).marks, { 1: "in progress" });
  }
});

test("K23 over the cap with an existing record: nothing is written, the existing record stays; and the key count is tested BEFORE the text is built (a map over the key cap never gets serialised)", () => {
  const many = {}; for (let i = 0; i <= 12001; i++) many[i] = "a"; many[0] = "understood";
  const a = holding(recText({ 5: "objected" }), many); const ar = mig(a).run(); assert.equal(ar.unplaced, 0); assert.equal(a.getItem(UNPLACED_KEY), recText({ 5: "objected" }));
  const src = readFileSync(fileURLToPath(new URL("../skymigrate.js", import.meta.url)), "utf8");
  const useAt = src.indexOf("kept > UNPLACED_MAX_KEYS"), textAt = src.indexOf("JSON.stringify({ v: 1, node_order_sha256"); assert.ok(useAt > 0 && textAt > 0 && useAt < textAt, "the key cap is compared before the unplaced text is built");
});

test("K24 null-then-real: a first open with no data yet (null hash, null names) waits and writes nothing; the second open with beta 0's names migrates; a third open writes nothing", () => {
  const s = sky({ 0: "understood", 1: "in progress" }); const w = s.writes;
  const first = createSkyMigration({ storage: s, names: null, nodeOrderSha256: null }).run(); assert.deepEqual({ ok: first.ok, ran: first.ran, waiting: first.waiting }, { ok: true, ran: false, waiting: true }); assert.equal(s.writes, w); assert.equal(s.m.has(SEEN_KEY), false);
  const second = mig(s).run(); assert.equal(second.ran, true); assert.equal(second.placed, 1); assert.equal(second.mismatch, false); assert.deepEqual(seenSky(s), ["0", "1"]);
  const writes = s.writes; const third = mig(s).run(); assert.equal(third.placed, 0); assert.equal(third.waiting, undefined); assert.equal(s.writes, writes);
  const mid = sky({ 0: "understood" }); assert.equal(createSkyMigration({ storage: mid, names: NAMES, nodeOrderSha256: null }).run().waiting, true); assert.equal(mid.m.has(UNPLACED_KEY), false, "a null hash never dumps to unplaced");
});

test("K25 openMarks with data not given yet returns the waiting migration AND a usable marks store (a visitor still sees and sets marks)", () => {
  const s = sky({ 0: "understood" }); const o = openMarks({ storage: s, names: null, nodeOrderSha256: null });
  assert.deepEqual({ ok: o.skyMigration.ok, ran: o.skyMigration.ran, waiting: o.skyMigration.waiting }, { ok: true, ran: false, waiting: true }); assert.equal(s.m.has(SEEN_KEY), false);
  assert.deepEqual(o.marks.listMarks(), { marks: [], unreadable: 0 }); o.marks.setMark("Name.s9", "objected"); assert.equal(o.marks.markState("Name.s9"), "objected");
  const later = openMarks({ storage: s, names: NAMES, nodeOrderSha256: BETA0_SHA }); assert.equal(later.skyMigration.placed, 1, "the next open, with its data, migrates");
});

test("K26 the data is judged from ONE read of each option: a getter that answers differently on a second read cannot pass the check and then place marks under another value; and a migration made without data keeps waiting (create a new one with the data)", () => {
  const s = sky({ 0: "understood" }); let reads = 0;
  const opts = { storage: s, names: NAMES, get nodeOrderSha256() { reads += 1; return reads === 1 ? BETA0_SHA : "0".repeat(64); } };
  const m = createSkyMigration(opts); const r = m.run(); assert.equal(reads, 1, "read once"); assert.equal(r.mismatch, false); assert.equal(r.placed, 1);
  const late = { storage: sky({ 0: "understood" }), names: null, nodeOrderSha256: null }; const w = createSkyMigration(late); late.names = NAMES; late.nodeOrderSha256 = BETA0_SHA;
  assert.equal(w.run().waiting, true, "this migration was made without data and keeps waiting");
});
