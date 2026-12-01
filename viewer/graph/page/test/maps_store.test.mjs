/* profilestore.js and the `maps` section: one browser key per map, rdesk.v1.map.<id> (star maps v1.3, section 5; profile design rule 10). Written BEFORE the code (contract-first).
   RULE 10: the key family rdesk.v1.map.* feeds the profile section `maps`. No other key does.
   CONTRACT
     S1  toModel reads every rdesk.v1.map.<id> key into sections.maps (in id order); with no such key the model has no `maps` section and the report counts 0.
     S2  a key whose value is not a valid map (bad JSON, v other than 1, an id that is not the key's, id != destination, a bound broken, a stray field) is counted in report.unreadableMaps, never put in the model, never changed; the rest of the model is whole.
     S3  apply writes the model's maps back as those keys, one verified write each: result.mapsWritten counts the keys changed; a second apply writes nothing; toModel gives the same section.
     S4  apply judges each map against the store like merge does: a stored map with a later updated stays (result.mapsKeptNewer); an older one is replaced; at equal updated and different content the lower canonical text JSON.stringify([stars, name]) stays or goes in, whichever side holds it; a stored key that cannot be read is left as it is and counted in result.mapsSkipped.
     S5  a map made by maps.js is read by toModel (the key family is one); a model of maps from toModel writes into a profile file and reads back.
     S6  end to end: computer A to a file to a merge into computer B to apply on B; the 50-map cap holds across it.
     S7  a write that does not stick is not-saved with the key as it was (the keys saved before it are named); no room is refused before anything is written. */
import test from "node:test";
import assert from "node:assert/strict";
import { createProfileStore } from "../profilestore.js";
import { readProfile, writeProfile } from "../profile.js";
import { mergeProfile } from "../profilemerge.js";
import { startMap, addStar } from "../maps.js";

const T0 = "2026-12-01T08:00:00.000Z", T1 = "2026-12-01T09:00:00.000Z", T2 = "2026-12-01T10:00:00.000Z";
const quota = () => Object.assign(new Error("quota"), { name: "QuotaExceededError" });
class Store {
  constructor(limit = Infinity) { this.m = new Map(); this.limit = limit; this.drop = null; this.writes = 0; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  size() { let n = 0; for (const [k, v] of this.m) n += k.length + v.length; return n; }
  setItem(k, v) {
    v = String(v); const had = this.m.get(k);
    if (this.size() - (had === undefined ? 0 : k.length + had.length) + k.length + v.length > this.limit) throw quota();
    this.writes += 1; if (this.drop === k) return; this.m.set(k, v);
  }
  removeItem(k) { this.m.delete(k); }
  snapshot() { return JSON.stringify([...this.m.entries()]); }
}
const maps = { nameOf: (id) => (id.startsWith("st-") ? "Name." + id.slice(3) : null), idOf: (n) => (n.startsWith("Name.") ? "st-" + n.slice(5) : null), hashOf: () => null, refOf: () => null, anchorOf: () => null };
const mk = (storage = new Store()) => ({ storage, store: createProfileStore({ storage, maps }) });
const KEY = (id) => "rdesk.v1.map." + id;
const mapOf = (id, over = {}) => ({ id, destination: id, name: "Map of " + id, stars: [id], created: T0, updated: T1, ...over });
const put = (s, m, raw) => s.storage.m.set(KEY(m.id), raw === undefined ? JSON.stringify({ v: 1, ...m }) : raw);
const TM = (s) => { const r = s.store.toModel(); assert.equal(r.ok, true, r.ok ? "" : r.code + ": " + r.message); return r; };
const AP = (s, model) => { const r = s.store.apply(model); assert.equal(r.ok, true, r.ok ? "" : r.code + ": " + r.message); return r; };
const M = (list) => { const r = readProfile(JSON.stringify({ format: "rdesk-profile", v: 1, saved: T0, sections: { marks: { v: 1, items: [] }, ...(list === undefined ? {} : { maps: { v: 1, maps: list } }) } })); assert.equal(r.ok, true); assert.equal(r.report.unreadable, 0); return r.profile; };
const held = (s) => [...s.storage.m.keys()].filter((k) => k.startsWith("rdesk.v1.map.")).sort();
const canon = (m) => JSON.stringify([m.stars, m.name]);

test("S1 toModel reads every map key into the section, in id order; none means no maps section", () => {
  const s = mk();
  const r0 = TM(s); assert.equal(Object.hasOwn(r0.model.sections, "maps"), false); assert.equal(r0.report.unreadableMaps, 0);
  put(s, mapOf("Name.z", { stars: ["Name.z", "Name.q"] })); put(s, mapOf("Name.a"));
  const r = TM(s);
  assert.deepEqual(r.model.sections.maps, { v: 1, maps: [mapOf("Name.a"), mapOf("Name.z", { stars: ["Name.z", "Name.q"] })] });
  assert.equal(r.report.unreadableMaps, 0);
  assert.equal(writeProfile(r.model, { saved: T2 }).ok, true);
});

const BAD_KEYS = [
  ["bad JSON", "Name.b", "{nope"],
  ["not an object", "Name.b", "[]"],
  ["v is 2", "Name.b", JSON.stringify({ v: 2, ...mapOf("Name.b") })],
  ["no v", "Name.b", JSON.stringify(mapOf("Name.b"))],
  ["id is not the key's", "Name.b", JSON.stringify({ v: 1, ...mapOf("Name.other") })],
  ["id differs from destination", "Name.b", JSON.stringify({ v: 1, ...mapOf("Name.b", { destination: "Name.c" }) })],
  ["stars is empty", "Name.b", JSON.stringify({ v: 1, ...mapOf("Name.b", { stars: [] }) })],
  ["stars does not hold the destination", "Name.b", JSON.stringify({ v: 1, ...mapOf("Name.b", { stars: ["Name.x"] }) })],
  ["201 stars", "Name.b", JSON.stringify({ v: 1, ...mapOf("Name.b", { stars: Array.from({ length: 201 }, (_x, i) => "S." + i) }) })],
  ["name is empty", "Name.b", JSON.stringify({ v: 1, ...mapOf("Name.b", { name: "" }) })],
  ["updated is not a time", "Name.b", JSON.stringify({ v: 1, ...mapOf("Name.b", { updated: "x" }) })],
  ["a stray field", "Name.b", JSON.stringify({ v: 1, ...mapOf("Name.b"), colour: "red" })],
  ["the key's id is a step address", "Name.b~0123456789ab", JSON.stringify({ v: 1, ...mapOf("Name.b~0123456789ab") })]
];
for (const [what, id, raw] of BAD_KEYS) {
  test("S2 " + what + ": counted unreadable, left as it is, the rest of the model whole", () => {
    const s = mk(); put(s, mapOf("Name.a")); s.storage.m.set(KEY(id), raw);
    const r = TM(s);
    assert.deepEqual(r.model.sections.maps.maps.map((m) => m.id), ["Name.a"]); assert.equal(r.report.unreadableMaps, 1); assert.equal(s.storage.getItem(KEY(id)), raw);
    assert.equal(r.report.unreadable.marks, 0);
  });
}

test("S3 apply writes the model's maps as keys; a second apply writes nothing; toModel gives the same section", () => {
  const s = mk(); const list = [mapOf("Name.a", { stars: ["Name.a", "Name.b"] }), mapOf("Name.b", { name: "B" })];
  const a = AP(s, M(list));
  assert.equal(a.mapsWritten, 2); assert.equal(a.mapsSkipped, 0); assert.equal(a.mapsKeptNewer, 0);
  assert.deepEqual(held(s), [KEY("Name.a"), KEY("Name.b")]);
  assert.equal(s.storage.getItem(KEY("Name.a")), JSON.stringify({ v: 1, id: "Name.a", destination: "Name.a", name: "Map of Name.a", stars: ["Name.a", "Name.b"], created: T0, updated: T1 }));
  const w = s.storage.writes, snap = s.storage.snapshot();
  assert.equal(AP(s, M(list)).mapsWritten, 0); assert.equal(s.storage.writes, w); assert.equal(s.storage.snapshot(), snap);
  assert.deepEqual(TM(s).model.sections.maps.maps, list);
  assert.equal(AP(s, M(undefined)).mapsWritten, 0, "a model with no maps touches no map key"); assert.equal(s.storage.snapshot(), snap);
});

test("S4 apply judges each map: newer stored stays, older is replaced, equal time takes the lower canonical text in either direction, an unreadable key is left", () => {
  const s = mk();
  put(s, mapOf("Name.newer", { name: "stored", updated: T2 })); put(s, mapOf("Name.older", { name: "stored", updated: T0 }));
  put(s, mapOf("Name.tieLow", { name: "A" })); put(s, mapOf("Name.tieHigh", { name: "B" }));
  s.storage.m.set(KEY("Name.bad"), "{nope");
  const r = AP(s, M([mapOf("Name.newer", { name: "file", updated: T1 }), mapOf("Name.older", { name: "file", updated: T1 }), mapOf("Name.tieLow", { name: "B" }), mapOf("Name.tieHigh", { name: "A" }), mapOf("Name.bad"), mapOf("Name.fresh")]));
  const got = (id) => JSON.parse(s.storage.getItem(KEY(id)));
  assert.equal(got("Name.newer").name, "stored"); assert.equal(got("Name.older").name, "file");
  assert.equal(got("Name.tieLow").name, "A", "the stored one is the lower"); assert.equal(got("Name.tieHigh").name, "A", "the file's is the lower");
  assert.equal(s.storage.getItem(KEY("Name.bad")), "{nope"); assert.ok(got("Name.fresh"));
  assert.equal(r.mapsKeptNewer, 1); assert.equal(r.mapsSkipped, 1); assert.equal(r.mapsWritten, 3);
  assert.equal(canon(mapOf("Name.x", { name: "A" })) < canon(mapOf("Name.x", { name: "B" })), true);
});

test("S4b equal updated and equal [stars, name], only created differs: the STORED map stays, as merge keeps it (nothing written)", () => {
  const s = mk();
  put(s, mapOf("Name.a", { created: T0 })); put(s, mapOf("Name.b", { created: T1 }));
  const before = s.storage.snapshot(), w = s.storage.writes;
  const r = AP(s, M([mapOf("Name.a", { created: "2026-11-01T00:00:00.000Z" }), mapOf("Name.b", { created: T2 })]));
  assert.equal(s.storage.snapshot(), before, "the stored bytes stay"); assert.equal(s.storage.writes, w, "no write");
  assert.equal(r.mapsWritten, 0); assert.equal(r.mapsKeptNewer, 0); assert.equal(r.mapsSkipped, 0);
});

test("S7b a NEW map whose write comes back as other bytes is not-saved and the key is absent afterwards (the undo's first branch)", () => {
  const s = mk(); const raw = s.storage.setItem.bind(s.storage);
  s.storage.setItem = (k, v) => raw(k, k === KEY("Name.n") ? String(v) + " " : v);
  const r = s.store.apply(M([mapOf("Name.n")]));
  assert.equal(r.ok, false); assert.equal(r.code, "not-saved");
  assert.equal(s.storage.getItem(KEY("Name.n")), null, "no damaged bytes stay"); assert.deepEqual(held(s), []);
});

test("S5 a map made by maps.js is read by toModel; the model writes into a file and reads back", () => {
  const s = mk(); startMap(s.storage, "Name.a", T0, "A"); addStar(s.storage, "Name.a", "Name.b", T1);
  const r = TM(s);
  assert.deepEqual(r.model.sections.maps.maps, [{ id: "Name.a", destination: "Name.a", name: "A", stars: ["Name.a", "Name.b"], created: T0, updated: T1 }]);
  const text = writeProfile(r.model, { saved: T2 }); assert.equal(text.ok, true);
  assert.deepEqual(readProfile(text.text).profile.sections.maps, r.model.sections.maps);
});

test("S5 rule 10: only the rdesk.v1.map. family feeds the section; other keys that look alike do not", () => {
  const s = mk(); put(s, mapOf("Name.a"));
  for (const k of ["rdesk.v1.mapx", "rdesk.v1.maps.Name.b", "rdesk.v1.map", "rdesk.v1.bm.Name.c", "rdesk.v1.profile.kept", "other.rdesk.v1.map.Name.d"]) s.storage.m.set(k, JSON.stringify({ v: 1, ...mapOf("Name.d") }));
  const r = TM(s);
  assert.deepEqual(r.model.sections.maps.maps.map((m) => m.id), ["Name.a"]); assert.equal(r.report.unreadableMaps, 0);
});

test("S6 computer A to a file to a merge into computer B to apply on B", async () => {
  const a = mk(), b = mk();
  startMap(a.storage, "Name.a", T0, "A"); addStar(a.storage, "Name.a", "Name.x", T2); startMap(a.storage, "Name.c", T0, "C");
  startMap(b.storage, "Name.a", T0, "old A"); startMap(b.storage, "Name.b", T0, "B only");
  const file = writeProfile(TM(a).model, { saved: T2 }); assert.equal(file.ok, true);
  const incoming = readProfile(file.text).profile;
  const merged = await mergeProfile(TM(b).model, incoming); assert.equal(merged.ok, true);
  assert.equal(merged.counts.mapsAdded, 1);
  AP(b, merged.model);
  assert.deepEqual(held(b), [KEY("Name.a"), KEY("Name.b"), KEY("Name.c")]);
  assert.deepEqual(JSON.parse(b.storage.getItem(KEY("Name.a"))).stars, ["Name.a", "Name.x"]); assert.equal(JSON.parse(b.storage.getItem(KEY("Name.b"))).name, "B only");
  /* the cap: 30 held on B, 25 new in the file: none of the 25 reach B's keys */
  const c = mk(), d = mk();
  for (let i = 0; i < 30; i++) startMap(c.storage, "Name.h" + String(i).padStart(2, "0"), T0, "h");
  for (let i = 0; i < 25; i++) startMap(d.storage, "Name.n" + String(i).padStart(2, "0"), T0, "n");
  const m2 = await mergeProfile(TM(c).model, readProfile(writeProfile(TM(d).model, { saved: T2 }).text).profile);
  assert.equal(m2.ok, true); assert.equal(m2.counts.mapsOverCap, 25);
  AP(c, m2.model); assert.equal(held(c).length, 30);
});

test("S7 a write that does not stick is not-saved and the key is as it was; no room is refused before anything is written", () => {
  const s = mk(); put(s, mapOf("Name.a", { name: "old", updated: T0 }));
  const before = s.storage.snapshot();
  s.storage.drop = KEY("Name.a");
  const r = s.store.apply(M([mapOf("Name.a", { name: "new", updated: T2 })]));
  assert.equal(r.ok, false); assert.equal(r.code, "not-saved");
  s.storage.drop = null; assert.equal(s.storage.snapshot(), before, "the old bytes came back");
  const t = mk(new Store(200)); const big = M([mapOf("Name.a", { name: "x".repeat(60), stars: ["Name.a", ...Array.from({ length: 19 }, (_x, i) => "Name.s" + i)] })]);
  const r2 = t.store.apply(big); assert.equal(r2.ok, false); assert.equal(r2.code, "too-big-for-this-browser"); assert.equal(t.storage.m.size, 0);
});
