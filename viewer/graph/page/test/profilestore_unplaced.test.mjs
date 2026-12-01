/* profilestore.js, the bridge for the stored record `rdesk.v1.unplaced_sky_marks` (the sky marks D3 could not place) and the profile section `unplaced_sky_marks`. Written BEFORE the code (contract-first).
   Rulings: Ariadne 43494-43523 (the store bridge: plan, probe, apply), 43694 A and 43723 (the section and its shape), 43798 (an empty section is null by construction).
   CONTRACT
     B1  toModel reads the stored record (same shape as the profile section: {v:1, node_order_sha256: hex64|null, marks:{1-6 digit key: string of at most 32 code points}}) into model.sections.unplaced_sky_marks, as it is; report.unreadable.unplacedSkyMarks is 0. An absent key is null.
     B2  a stored record that cannot be used (bad JSON, a wrong shape, over a cap) reads as null, counts report.unreadable.unplacedSkyMarks = 1, and its bytes are left as they are. A record with no marks reads as null and is NOT unreadable. The rest of the model is unaffected.
     B3  apply writes the model's section to the key when the store holds none: one verified write, written.unplacedSkyMarks 1, the text is JSON.stringify of {v, node_order_sha256, marks} in that order (the order D3 writes), so a second apply writes nothing and toModel gives the same record back.
     B4  the STORE WINS (Ariadne 43694 A): when the store holds a readable record the model's section is never loaded, the key's bytes do not change, written is 0, and result.unplacedSkyMarksSkipped is the NUMBER of marks in the model's section that were not loaded (Ariadne 43829: Home says '{m} sky marks ... were not loaded') when the two differ, and 0 when they are the same.
     B5  a stored record that cannot be read is NEVER overwritten: the key's bytes do not change, the rest of the plan still applies, result.unplacedUnreadable is true (false otherwise), and a model section meeting it counts as skipped.
     B6  the write is verified with an undo like the kept record: a store that drops it is not-saved with the key absent (the keys saved before it are named); quota is storage-full; the probe counts it (a store with room for everything but this record refuses with too-big-for-this-browser before anything is written).
     B7  end to end: a sky migration on computer A, toModel, writeProfile, readProfile, mergeProfile into computer B's model, apply on B leaves B's key byte-identical to A's.
     B8  a null model section never touches the key (nothing is deleted).
     B9  hygiene: profilestore.js still imports only ./marks.js, ./privatenotes.js and ./profile.js. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createProfileStore } from "../profilestore.js";
import { readProfile, writeProfile } from "../profile.js";
import { mergeProfile } from "../profilemerge.js";
import { createSkyMigration, UNPLACED_KEY, SKY_KEY, BETA0_SHA } from "../skymigrate.js";
import { createMarks, MARK_PREFIX } from "../marks.js";

const T0 = "2026-11-29T10:00:00.000Z", T1 = "2026-11-29T11:00:00.000Z";
const HEX = "0123456789abcdef".repeat(4);
const quota = () => Object.assign(new Error("quota"), { name: "QuotaExceededError" });
class Store {
  constructor(limit = Infinity) { this.m = new Map(); this.limit = limit; this.drop = null; this.failKey = null; this.writes = 0; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  size() { let n = 0; for (const [k, v] of this.m) n += k.length + v.length; return n; }
  setItem(k, v) {
    v = String(v);
    if (this.failKey !== null && k === this.failKey) throw quota();
    const had = this.m.get(k); const next = this.size() - (had === undefined ? 0 : k.length + had.length) + k.length + v.length;
    if (next > this.limit) throw quota();
    this.writes += 1; if (this.drop === k) return; this.m.set(k, v);
  }
  removeItem(k) { this.m.delete(k); }
  snapshot() { return JSON.stringify([...this.m.entries()]); }
}
const maps = { nameOf: (id) => (id.startsWith("st-") ? "Name." + id.slice(3) : null), idOf: (n) => (n.startsWith("Name.") ? "st-" + n.slice(5) : null), hashOf: () => null, refOf: () => null, anchorOf: () => null };
const rec = (marks, hash = null, more = {}) => ({ v: 1, node_order_sha256: hash, marks, ...more });
const text = (r) => JSON.stringify({ v: r.v, node_order_sha256: r.node_order_sha256, marks: r.marks });
const mk = (storage = new Store()) => ({ storage, store: createProfileStore({ storage, maps }) });
const fileOf = (unplaced, marks = []) => JSON.stringify({ format: "rdesk-profile", v: 1, saved: T0, sections: { marks: { v: 1, items: marks }, notes: { v: 1, items: [] }, bookmarks: { v: 1, items: [] }, opened: { v: 1, items: [] }, settings: { v: 1, values: {} }, ...(unplaced === undefined ? {} : { unplaced_sky_marks: unplaced }) } });
const M = (unplaced, marks) => { const r = readProfile(fileOf(unplaced, marks)); assert.equal(r.ok, true, r.ok ? "" : r.code); return r.profile; };
const TM = (s) => { const r = s.store.toModel(); assert.equal(r.ok, true, r.ok ? "" : r.code); return r; };

test("B1 toModel reads the stored record as it is; an absent key is null", () => {
  for (const hash of [null, HEX]) {
    const s = mk(); const r0 = rec({ 3: "in progress", 12: "understood" }, hash); s.storage.m.set(UNPLACED_KEY, text(r0));
    const r = TM(s); assert.deepEqual(r.model.sections.unplaced_sky_marks, r0); assert.equal(r.report.unreadable.unplacedSkyMarks, 0);
    assert.equal(writeProfile(r.model, { saved: T0 }).ok, true); assert.equal(s.storage.getItem(UNPLACED_KEY), text(r0), "left as it is");
  }
  const none = TM(mk()); assert.equal(none.model.sections.unplaced_sky_marks, null); assert.equal(none.report.unreadable.unplacedSkyMarks, 0);
});

test("B2 a stored record that cannot be used reads as null, counts as unreadable and is left as it is; an empty one is null and NOT unreadable", () => {
  const big = {}; for (let i = 0; i < 12001; i++) big[i] = "a";
  const bad = ["{nope", "[]", "5", "null", JSON.stringify(rec({ abc: "a" })), JSON.stringify(rec({ 1: 5 })), JSON.stringify(rec({ 1: "x".repeat(33) })), JSON.stringify(rec({ 1: "a" }, "ABC")), JSON.stringify({ v: 2, node_order_sha256: null, marks: { 1: "a" } }), JSON.stringify({ v: 1, marks: { 1: "a" } }), JSON.stringify(rec([])), JSON.stringify(rec(big)),
    '{"v":1,"node_order_sha256":null,"marks":{"1":"a"},"marks":{}}', '{"v":1,"node_order_sha256":null,"marks":{"__proto__":"a"}}', '{"v":1,"node_order_sha256":null,"marks":{"1":"a","1":"b"}}', JSON.stringify(rec({ 1: "a" })).slice(0, -1) + " ".repeat(262200) + "}", JSON.stringify(rec({ 1: "a" })) + " ".repeat(262200), " ".repeat(262200) + JSON.stringify(rec({ 1: "a" }))];
  for (const b of bad) {
    const s = mk(); s.storage.m.set(MARK_PREFIX + "Name.a", JSON.stringify({ v: 1, at: "Name.a", state: "followed", updated: T1 })); s.storage.m.set(UNPLACED_KEY, b);
    const r = TM(s); assert.equal(r.model.sections.unplaced_sky_marks, null, b.slice(0, 60)); assert.equal(r.report.unreadable.unplacedSkyMarks, 1, b.slice(0, 60)); assert.equal(s.storage.getItem(UNPLACED_KEY), b);
    assert.equal(r.model.sections.marks.items.length, 1, "the rest of the model is unaffected");
  }
  for (const e of [rec({}), rec({}, HEX)]) { const s = mk(); s.storage.m.set(UNPLACED_KEY, text(e)); const r = TM(s); assert.equal(r.model.sections.unplaced_sky_marks, null); assert.equal(r.report.unreadable.unplacedSkyMarks, 0); }
});

test("B2b the byte cap counts BYTES of the whole stored text: a record of 4-byte words plus outer padding that is under 262,144 characters but over 262,144 bytes is unreadable; the same record without the padding is read", () => {
  const word = "\u{1F600}".repeat(8); const marks = {}; for (let i = 0; i < 2500; i++) marks[100000 + i] = word;
  const body = JSON.stringify(rec(marks)); const padded = body + " ".repeat(160000);
  assert.ok(padded.length < 262144 && Buffer.byteLength(padded, "utf8") > 262144, "fixture: under in characters, over in bytes");
  const s = mk(); s.storage.m.set(UNPLACED_KEY, padded); const r = TM(s); assert.equal(r.report.unreadable.unplacedSkyMarks, 1); assert.equal(r.model.sections.unplaced_sky_marks, null);
  const ok = mk(); ok.storage.m.set(UNPLACED_KEY, body); const g = TM(ok); assert.equal(g.report.unreadable.unplacedSkyMarks, 0); assert.equal(Object.keys(g.model.sections.unplaced_sky_marks.marks).length, 2500);
});

test("B3 apply writes the model's section when the store holds none: one verified write, in D3's member order; a second apply writes nothing", () => {
  const s = mk(); const r0 = rec({ 3: "in progress", 12: "understood" }, HEX);
  const r = s.store.apply(M(r0)); assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.written.unplacedSkyMarks, 1); assert.equal(s.storage.getItem(UNPLACED_KEY), text(r0)); assert.equal(r.unplacedSkyMarksSkipped, 0); assert.equal(r.unplacedUnreadable, false);
  assert.deepEqual(TM(s).model.sections.unplaced_sky_marks, r0);
  const w = s.storage.writes; const again = s.store.apply(M(r0)); assert.equal(again.ok, true); assert.equal(again.written.unplacedSkyMarks, 0); assert.equal(s.storage.writes, w); assert.equal(again.unplacedSkyMarksSkipped, 0, "the same record: nothing skipped");
});

test("B3b a stored record with NO marks carries nothing to protect: the model's section replaces it (verified, undo-able); a stored record WITH marks never is", () => {
  for (const empty of [rec({}), rec({}, HEX)]) {
    const s = mk(); s.storage.m.set(UNPLACED_KEY, text(empty)); const r0 = rec({ 4: "objected" });
    const r = s.store.apply(M(r0)); assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.written.unplacedSkyMarks, 1); assert.equal(r.unplacedSkyMarksSkipped, 0); assert.equal(s.storage.getItem(UNPLACED_KEY), text(r0));
    const u = mk(); u.storage.m.set(UNPLACED_KEY, text(empty)); u.storage.drop = UNPLACED_KEY; const f = u.store.apply(M(r0)); assert.equal(f.ok, false); assert.equal(u.storage.getItem(UNPLACED_KEY), text(empty), "an undo puts the empty record back");
  }
});

test("B4 the STORE WINS: a readable stored record is never replaced by the model's section; skipped is the NUMBER of the file's marks not loaded", () => {
  const stored = rec({ 1: "objected" }), other = rec({ 2: "understood", 3: "in progress", 4: "objected" }, HEX);
  const s = mk(); s.storage.m.set(UNPLACED_KEY, text(stored)); const before = s.storage.snapshot();
  const r = s.store.apply(M(other)); assert.equal(r.ok, true); assert.equal(r.written.unplacedSkyMarks, 0); assert.equal(r.unplacedSkyMarksSkipped, 3, "the NUMBER of marks in the file that were not loaded (Ariadne 43829)"); assert.equal(s.storage.getItem(UNPLACED_KEY), text(stored)); assert.equal(s.storage.snapshot(), before, "nothing else changed either");
  const same = mk(); same.storage.m.set(UNPLACED_KEY, text(stored)); const rs = same.store.apply(M(stored)); assert.equal(rs.unplacedSkyMarksSkipped, 0); assert.equal(rs.written.unplacedSkyMarks, 0);
});

test("B5 a stored record that cannot be read is NEVER overwritten: bytes unchanged, the rest of the plan still applies, the result says so", () => {
  for (const bad of ["{nope", JSON.stringify(rec({ abc: "a" }))]) {
    const s = mk(); s.storage.m.set(UNPLACED_KEY, bad);
    const withSection = s.store.apply(M(rec({ 2: "understood", 3: "in progress" }), [{ star: "Name.a", step: null, mark: "followed", updated: T1 }]));
    assert.equal(withSection.ok, true, JSON.stringify(withSection)); assert.equal(withSection.written.marks, 1); assert.equal(withSection.written.unplacedSkyMarks, 0); assert.equal(withSection.unplacedUnreadable, true); assert.equal(withSection.unplacedSkyMarksSkipped, 2, "two marks of the file were not loaded"); assert.equal(s.storage.getItem(UNPLACED_KEY), bad);
    const noSection = s.store.apply(M(undefined)); assert.equal(noSection.ok, true); assert.equal(noSection.unplacedUnreadable, true); assert.equal(noSection.unplacedSkyMarksSkipped, 0); assert.equal(s.storage.getItem(UNPLACED_KEY), bad);
  }
  const clean = mk().store.apply(M(undefined)); assert.equal(clean.unplacedUnreadable, false);
});

test("B6 the record is a verified write with an undo; the probe counts it; quota is storage-full", () => {
  const marks = [{ star: "Name.a", step: null, mark: "followed", updated: T1 }];
  const dropped = mk(); dropped.storage.drop = UNPLACED_KEY; const r = dropped.store.apply(M(rec({ 2: "understood" }), marks));
  assert.equal(r.ok, false); assert.equal(r.code, "not-saved"); assert.equal(dropped.storage.m.has(UNPLACED_KEY), false); assert.ok(r.saved.some((k) => k.startsWith(MARK_PREFIX)), "the mark saved before it is named"); assert.deepEqual(r.notSaved, [UNPLACED_KEY]);
  const full = mk(); full.storage.failKey = UNPLACED_KEY; const q = full.store.apply(M(rec({ 2: "understood" })));
  assert.equal(q.ok, false); assert.equal(q.code, "storage-full"); assert.equal(full.storage.m.has(UNPLACED_KEY), false);
  const big = rec(Object.fromEntries(Array.from({ length: 3000 }, (_, i) => [100000 + i, "x".repeat(32)]))); const room = mk(new Store(20000));
  const snap = room.storage.snapshot(); const t = room.store.apply(M(big)); assert.equal(t.ok, false); assert.equal(t.code, "too-big-for-this-browser"); assert.equal(room.storage.snapshot(), snap, "nothing written"); assert.equal(room.storage.m.has("rdesk.v1.profile.probe"), false);
});

test("B7 end to end: migrate on A, save, load and merge on B: B's key is byte-identical to A's", async () => {
  const names = Array.from({ length: 4 }, (_, i) => "Name.s" + i);
  const A = new Store(); A.m.set(SKY_KEY, JSON.stringify({ 0: "understood", 1: "in progress", 2: "objected", 3: "in progress" }));
  assert.equal(createSkyMigration({ storage: A, names, nodeOrderSha256: BETA0_SHA }).run().ok, true);
  const a = mk(A); const am = TM(a).model; const saved = writeProfile(am, { saved: T0 }); assert.equal(saved.ok, true, saved.code);
  const file = readProfile(saved.text); assert.equal(file.ok, true); assert.equal(file.report.unplacedSkyMarks, 2);
  const b = mk(); const merged = await mergeProfile(TM(b).model, file.profile); assert.equal(merged.ok, true);
  const r = b.store.apply(merged.model); assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.written.unplacedSkyMarks, 1);
  assert.equal(b.storage.getItem(UNPLACED_KEY), A.getItem(UNPLACED_KEY)); assert.equal(createMarks({ storage: b.storage }).markState("Name.s0"), "followed");
});

test("B4b a stored record that differs from the model's section only in member order or whitespace is the SAME record: skipped 0, nothing written, bytes unchanged", () => {
  const r0 = rec({ 1: "objected", 2: "understood" }, HEX);
  for (const raw of [JSON.stringify({ marks: r0.marks, v: 1, node_order_sha256: HEX }), "  " + text(r0) + "\n", JSON.stringify(r0, null, 2)]) {
    const s = mk(); s.storage.m.set(UNPLACED_KEY, raw); const w = s.storage.writes; const r = s.store.apply(M(r0));
    assert.equal(r.ok, true); assert.equal(r.unplacedSkyMarksSkipped, 0, raw.slice(0, 40)); assert.equal(r.written.unplacedSkyMarks, 0); assert.equal(s.storage.writes, w); assert.equal(s.storage.getItem(UNPLACED_KEY), raw);
  }
});

test("B10 the caps agree with the migration: a migration at exactly 12,000 keys reads back as 12,000 marks; at 12,001 it stores nothing and toModel gives null, not unreadable", () => {
  for (const [n, kept] of [[12000, 12000], [12001, 0]]) {
    const S = new Store(); const sky = {}; for (let i = 0; i < n; i++) sky[i] = "a"; S.m.set(SKY_KEY, JSON.stringify(sky));
    const run = createSkyMigration({ storage: S, names: ["Name.only"], nodeOrderSha256: BETA0_SHA }).run(); assert.equal(run.ok, true); assert.equal(run.unplaced, kept); /* no word here can be placed; an EMPTY array would wait */
    const r = TM(mk(S)); assert.equal(r.report.unreadable.unplacedSkyMarks, 0);
    if (kept) assert.equal(Object.keys(r.model.sections.unplaced_sky_marks.marks).length, 12000); else assert.equal(r.model.sections.unplaced_sky_marks, null);
  }
});

test("B5b an unreadable stored record stays untouched even when ANOTHER plan entry fails and the undo runs", () => {
  const s = mk(); s.storage.m.set(UNPLACED_KEY, "{nope"); s.storage.failKey = MARK_PREFIX + "Name.a";
  const r = s.store.apply(M(rec({ 2: "understood" }), [{ star: "Name.a", step: null, mark: "followed", updated: T1 }]));
  assert.equal(r.ok, false); assert.equal(r.code, "storage-full"); assert.equal(s.storage.getItem(UNPLACED_KEY), "{nope");
});

test("B8 a null model section never touches the key; nothing is deleted", () => {
  const s = mk(); const r0 = rec({ 1: "objected" }); s.storage.m.set(UNPLACED_KEY, text(r0));
  const r = s.store.apply(M(undefined)); assert.equal(r.ok, true); assert.equal(s.storage.getItem(UNPLACED_KEY), text(r0)); assert.equal(r.written.unplacedSkyMarks, 0);
});

test("B9 hygiene: profilestore.js still imports only marks.js, privatenotes.js and profile.js", () => {
  const src = readFileSync(fileURLToPath(new URL("../profilestore.js", import.meta.url)), "utf8");
  assert.deepEqual([...src.matchAll(/^import .* from "([^"]+)";/gm)].map((m) => m[1]), ["./marks.js", "./privatenotes.js", "./profile.js"]);
});
