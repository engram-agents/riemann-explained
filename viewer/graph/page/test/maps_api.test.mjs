/* maps.js, the small API over the browser store for star maps (star maps v1.3, sections 2 and 5). Written BEFORE the code (contract-first).
   The module is pure: every function is given the store (a Storage-like object) and, where a time matters, the time. One browser key per map, rdesk.v1.map.<id>.
   Every function returns an answer and never throws: { ok:true, ... } or { ok:false, code, message } with a sentence.
   CONTRACT
     M1  startMap(store, destination, now, name?) makes { id: destination, destination, name, stars:[destination], created: now, updated: now } under rdesk.v1.map.<id>; the name is the one given, else the destination's key. A map the reader already has is returned unchanged (twice on one star: one map, no write the second time). A private (prefixed) name is stored and matched by its public key.
     M2  addStar(store, id, star, now): appends and bumps updated; a star already in the map is a no-op (nothing written, updated unchanged). The 201st star is refused: { ok:false, code:"too-many-stars", message:"A map holds at most 200 stars." }.
     M3  removeStar(store, id, star, now): removes and bumps updated; the destination cannot be removed (refused, nothing written); a star that is not in the map is a no-op.
     M4  renameMap(store, id, name, now): a name of 1 to 60 code points with no control character; anything else is refused with a sentence; the same name is a no-op.
     M5  deleteMap(store, id) removes the key; a map that is not there is a no-op.
     M6  listMaps(store) -> { maps, unreadable }: sorted by updated, newest first (equal times by id); a key that cannot be read as a map is counted and never listed.
     M7  the 51st map is refused: { ok:false, code:"too-many-maps", message:"You can keep at most 50 maps." }; a map already held is not a new one.
     M8  a stored map that cannot be read is never overwritten or removed by any of these (code "unreadable"); a refused call writes nothing; a failed write says so (storage-full, not-saved) and keeps the old bytes.
     M9  a star or id that is not a valid star key, or a time that is not a time, is refused. */
import test from "node:test";
import assert from "node:assert/strict";
import * as mp from "../maps.js";
import { readProfile } from "../profile.js";

const { startMap, addStar, removeStar, renameMap, deleteMap, listMaps } = mp;
const T0 = "2026-12-01T08:00:00.000Z", T1 = "2026-12-01T09:00:00.000Z", T2 = "2026-12-01T10:00:00.000Z", T3 = "2026-12-01T11:00:00.000Z";
const quota = () => Object.assign(new Error("quota"), { name: "QuotaExceededError" });
class Store {
  constructor() { this.m = new Map(); this.writes = 0; this.full = false; this.drop = false; this.mangle = 0; this.stuck = false; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { if (this.full) throw quota(); this.writes += 1; if (this.drop) return; if (this.mangle > 0) { this.mangle -= 1; this.m.set(k, String(v) + " "); return; } this.m.set(k, String(v)); }
  removeItem(k) { if (this.stuck) return; this.m.delete(k); }
}
const KEY = (id) => "rdesk.v1.map." + id;
const stored = (s, id) => JSON.parse(s.getItem(KEY(id)));
const OK = (r) => { assert.equal(r.ok, true, r.ok ? "" : r.code + ": " + r.message); return r; };
const NO = (r, code) => { assert.equal(r.ok, false); assert.equal(r.code, code, r.message); assert.ok(typeof r.message === "string" && /^[A-Z].*\.$/.test(r.message), "a sentence: " + r.message); return r; };
const manyStars = (n) => Array.from({ length: n }, (_x, i) => "Many.s" + i);

test("M0 the module exports exactly the six functions and the key prefix", () => {
  assert.deepEqual(Object.keys(mp).sort(), ["MAP_PREFIX", "addStar", "deleteMap", "listMaps", "removeStar", "renameMap", "startMap"]);
  assert.equal(mp.MAP_PREFIX, "rdesk.v1.map.");
});

test("M1 startMap makes the map under one key, destination only; the name given, else the key", () => {
  const s = new Store();
  const r = OK(startMap(s, "Demo.zeta", T0, "Zeta"));
  assert.deepEqual(r.map, { id: "Demo.zeta", destination: "Demo.zeta", name: "Zeta", stars: ["Demo.zeta"], created: T0, updated: T0 });
  assert.deepEqual(stored(s, "Demo.zeta"), { v: 1, ...r.map });
  assert.equal(OK(startMap(s, "Demo.gamma", T0)).map.name, "Demo.gamma", "no name given: the destination's key");
  assert.equal(s.length, 2);
});

test("M1 startMap twice on one star: one map, returned unchanged, nothing written the second time", () => {
  const s = new Store();
  const a = OK(startMap(s, "Demo.zeta", T0, "Zeta"));
  const w = s.writes;
  const b = OK(startMap(s, "Demo.zeta", T3, "Another name"));
  assert.deepEqual(b.map, a.map); assert.equal(s.writes, w); assert.equal(s.length, 1);
  addStar(s, "Demo.zeta", "Demo.x", T1);
  assert.deepEqual(OK(startMap(s, "Demo.zeta", T3)).map.stars, ["Demo.zeta", "Demo.x"], "the grown map is returned as it is");
});

test("M1 a private star is stored and matched by its public key", () => {
  const s = new Store();
  const r = OK(startMap(s, "_private.Mathlib.Foo.0.Demo.hidden", T0, "Hidden"));
  assert.equal(r.map.id, "Demo.hidden"); assert.equal(r.map.destination, "Demo.hidden"); assert.deepEqual(r.map.stars, ["Demo.hidden"]);
  assert.ok(s.getItem(KEY("Demo.hidden")) !== null);
  assert.equal(OK(startMap(s, "Demo.hidden", T1)).map.name, "Hidden", "the public spelling finds the same map");
  assert.equal(s.length, 1);
  const g = OK(addStar(s, "Demo.hidden", "_private.Mathlib.Foo.0.Demo.other", T1));
  assert.deepEqual(g.map.stars, ["Demo.hidden", "Demo.other"]);
  const again = OK(addStar(s, "Demo.hidden", "_private.Mathlib.Foo.0.Demo.hidden", T2));
  assert.equal(again.map.updated, T1, "the destination, by either spelling, is already there");
});

test("M2 addStar appends, bumps updated and keeps created; a star already there is a no-op", () => {
  const s = new Store(); startMap(s, "Demo.a", T0, "A");
  const r = OK(addStar(s, "Demo.a", "Demo.b", T1));
  assert.deepEqual(r.map, { id: "Demo.a", destination: "Demo.a", name: "A", stars: ["Demo.a", "Demo.b"], created: T0, updated: T1 });
  assert.deepEqual(stored(s, "Demo.a"), { v: 1, ...r.map });
  const w = s.writes;
  for (const star of ["Demo.b", "Demo.a"]) { const n = OK(addStar(s, "Demo.a", star, T2)); assert.equal(n.map.updated, T1, "updated is not bumped"); assert.deepEqual(n.map.stars, ["Demo.a", "Demo.b"]); }
  assert.equal(s.writes, w, "no write");
  NO(addStar(s, "Demo.nope", "Demo.b", T2), "no-such-map");
});

test("M2 the 200th star is accepted and the 201st is refused with its sentence, nothing written", () => {
  const s = new Store(); startMap(s, "Many.s0", T0, "Many");
  const first = manyStars(200);
  for (let i = 1; i < 200; i++) OK(addStar(s, "Many.s0", first[i], T1));
  assert.equal(stored(s, "Many.s0").stars.length, 200);
  const w = s.writes, before = s.getItem(KEY("Many.s0"));
  const r = addStar(s, "Many.s0", "Many.extra", T2);
  assert.equal(r.ok, false); assert.equal(r.code, "too-many-stars"); assert.equal(r.message, "A map holds at most 200 stars.");
  assert.equal(s.writes, w); assert.equal(s.getItem(KEY("Many.s0")), before);
  assert.equal(OK(addStar(s, "Many.s0", "Many.s5", T2)).map.stars.length, 200, "a star already there is still a no-op at the limit");
});

test("M3 removeStar removes and bumps updated; the destination cannot be removed; a star not there is a no-op", () => {
  const s = new Store(); startMap(s, "Demo.a", T0, "A"); addStar(s, "Demo.a", "Demo.b", T1); addStar(s, "Demo.a", "Demo.c", T1);
  const r = OK(removeStar(s, "Demo.a", "Demo.b", T2));
  assert.deepEqual(r.map.stars, ["Demo.a", "Demo.c"]); assert.equal(r.map.updated, T2); assert.deepEqual(stored(s, "Demo.a").stars, ["Demo.a", "Demo.c"]);
  const w = s.writes, before = s.getItem(KEY("Demo.a"));
  NO(removeStar(s, "Demo.a", "Demo.a", T3), "destination");
  assert.equal(s.getItem(KEY("Demo.a")), before); assert.equal(s.writes, w);
  assert.equal(OK(removeStar(s, "Demo.a", "Demo.zzz", T3)).map.updated, T2); assert.equal(s.writes, w);
  NO(removeStar(s, "Demo.nope", "Demo.b", T3), "no-such-map");
});

test("M4 renameMap: 1 to 60 code points, no control character; the same name is a no-op", () => {
  const s = new Store(); startMap(s, "Demo.a", T0, "A");
  const r = OK(renameMap(s, "Demo.a", "Why zeta is symmetric", T1));
  assert.equal(r.map.name, "Why zeta is symmetric"); assert.equal(r.map.updated, T1); assert.equal(stored(s, "Demo.a").name, "Why zeta is symmetric");
  OK(renameMap(s, "Demo.a", "\u{1F600}".repeat(60), T2)); OK(renameMap(s, "Demo.a", "x", T2));
  const w = s.writes, before = s.getItem(KEY("Demo.a"));
  assert.equal(OK(renameMap(s, "Demo.a", "x", T3)).map.updated, T2); assert.equal(s.writes, w, "the same name changes nothing");
  for (const bad of ["", "\u{1F600}".repeat(61), "a\u0007b", "a\u0000", 5, null, undefined]) { NO(renameMap(s, "Demo.a", bad, T3), "bad-name"); assert.equal(s.getItem(KEY("Demo.a")), before); }
  NO(renameMap(s, "Demo.nope", "x", T3), "no-such-map");
});

test("M5 deleteMap removes the key; a map that is not there is a no-op; another map is untouched", () => {
  const s = new Store(); startMap(s, "Demo.a", T0, "A"); startMap(s, "Demo.b", T0, "B");
  assert.equal(OK(deleteMap(s, "Demo.a")).deleted, true); assert.equal(s.getItem(KEY("Demo.a")), null); assert.ok(s.getItem(KEY("Demo.b")));
  assert.equal(OK(deleteMap(s, "Demo.a")).deleted, false);
  assert.equal(OK(deleteMap(s, "Demo.never")).deleted, false);
});

test("M6 listMaps sorts by updated, newest first, equal times by id; other keys are ignored; an unreadable key is counted, never listed", () => {
  const s = new Store(); startMap(s, "Demo.a", T0, "A"); startMap(s, "Demo.b", T1, "B"); startMap(s, "Demo.c", T1, "C"); startMap(s, "Demo.d", T0, "D");
  addStar(s, "Demo.a", "Demo.x", T3);
  s.m.set("rdesk.v1.bm.Demo.a", '{"v":1}'); s.m.set("rdesk.v1.mapx", "1");
  let l = listMaps(s);
  assert.deepEqual(l.maps.map((m) => m.id), ["Demo.a", "Demo.b", "Demo.c", "Demo.d"]); assert.equal(l.unreadable, 0);
  s.m.set(KEY("Demo.bad"), "{not json"); s.m.set(KEY("Demo.other"), JSON.stringify({ v: 1, id: "Demo.zzz", destination: "Demo.zzz", name: "n", stars: ["Demo.zzz"], created: T0, updated: T0 }));
  l = listMaps(s);
  assert.deepEqual(l.maps.map((m) => m.id), ["Demo.a", "Demo.b", "Demo.c", "Demo.d"]); assert.equal(l.unreadable, 2);
  assert.deepEqual(listMaps(new Store()), { maps: [], unreadable: 0 });
});

test("M7 the 51st map is refused with its sentence; a map already held is not a new one", () => {
  const s = new Store();
  for (let i = 0; i < 50; i++) OK(startMap(s, "Demo.m" + String(i).padStart(2, "0"), T0, "m"));
  const w = s.writes;
  const r = startMap(s, "Demo.extra", T1, "x");
  assert.equal(r.ok, false); assert.equal(r.code, "too-many-maps"); assert.equal(r.message, "You can keep at most 50 maps.");
  assert.equal(s.writes, w); assert.equal(s.getItem(KEY("Demo.extra")), null); assert.equal(s.length, 50);
  assert.equal(OK(startMap(s, "Demo.m07", T1)).map.created, T0, "a held map is returned");
  OK(deleteMap(s, "Demo.m07")); OK(startMap(s, "Demo.extra", T1, "x"));
});

test("M8 a stored map that cannot be read is never overwritten or removed", () => {
  const s = new Store();
  for (const raw of ["{not json", JSON.stringify({ v: 1, id: "Demo.a", destination: "Demo.other", name: "n", stars: ["Demo.a"], created: T0, updated: T0 }), JSON.stringify({ v: 1, id: "Demo.a", destination: "Demo.a", name: "", stars: ["Demo.a"], created: T0, updated: T0 }), JSON.stringify({ v: 2, id: "Demo.a" })]) {
    s.m.set(KEY("Demo.a"), raw);
    for (const r of [startMap(s, "Demo.a", T1, "x"), addStar(s, "Demo.a", "Demo.b", T1), removeStar(s, "Demo.a", "Demo.b", T1), renameMap(s, "Demo.a", "x", T1), deleteMap(s, "Demo.a")]) NO(r, "unreadable");
    assert.equal(s.getItem(KEY("Demo.a")), raw);
  }
});

test("M6 listMaps: equal updated lists by id ascending, whatever the storage order", () => {
  const s = new Store();
  for (const id of ["Demo.c", "Demo.a", "Demo.d", "Demo.b"]) startMap(s, id, T1, id);
  assert.deepEqual([...s.m.keys()].map((k) => k.slice(13)), ["Demo.c", "Demo.a", "Demo.d", "Demo.b"], "stored out of id order");
  assert.deepEqual(listMaps(s).maps.map((m) => m.id), ["Demo.a", "Demo.b", "Demo.c", "Demo.d"]);
});

test("M6b a stored map whose stars lack its destination is unreadable: counted, never listed, never changed (stars [] and other stars)", () => {
  for (const stars of [[], ["Demo.b"]]) {
    const s = new Store(); startMap(s, "Demo.ok", T0, "ok");
    const raw = JSON.stringify({ v: 1, id: "Demo.a", destination: "Demo.a", name: "n", stars, created: T0, updated: T0 });
    s.m.set(KEY("Demo.a"), raw);
    const l = listMaps(s);
    assert.deepEqual(l.maps.map((m) => m.id), ["Demo.ok"], JSON.stringify(stars)); assert.equal(l.unreadable, 1);
    NO(addStar(s, "Demo.a", "Demo.x", T1), "unreadable"); NO(deleteMap(s, "Demo.a"), "unreadable"); NO(startMap(s, "Demo.a", T1, "n"), "unreadable");
    assert.equal(s.getItem(KEY("Demo.a")), raw);
  }
});

test("M8 a full store and a store that drops the write: the answer says so and the old bytes stay", () => {
  const s = new Store(); startMap(s, "Demo.a", T0, "A");
  const before = s.getItem(KEY("Demo.a"));
  s.full = true;
  NO(addStar(s, "Demo.a", "Demo.b", T1), "storage-full"); NO(startMap(s, "Demo.n", T1, "n"), "storage-full");
  s.full = false; s.drop = true;
  NO(addStar(s, "Demo.a", "Demo.b", T1), "not-saved"); NO(startMap(s, "Demo.n", T1, "n"), "not-saved");
  s.drop = false;
  assert.equal(s.getItem(KEY("Demo.a")), before); assert.equal(s.getItem(KEY("Demo.n")), null);
  NO(listMaps(null), "storage-unavailable");
  NO(startMap(null, "Demo.a", T0, "A"), "storage-unavailable");
});

test("M9 a star, an id or a time that is not valid is refused and nothing is written", () => {
  const s = new Store(); startMap(s, "Demo.a", T0, "A"); const w = s.writes, before = s.getItem(KEY("Demo.a"));
  for (const star of ["", "Demo.b~0123456789ab", "a\u0001", 5, null, "x".repeat(301)]) NO(addStar(s, "Demo.a", star, T1), "bad-star");
  for (const star of ["", "Demo.b~0123456789ab", 5]) NO(startMap(s, star, T1, "x"), "bad-star");
  for (const t of ["", "yesterday", "2026-02-30T00:00:00Z", 5, null]) { NO(addStar(s, "Demo.a", "Demo.b", t), "bad-time"); NO(startMap(s, "Demo.n", t, "n"), "bad-time"); }
  NO(startMap(s, "Demo.n", T1, ""), "bad-name"); NO(startMap(s, "Demo.n", T1, "a\u0007"), "bad-name");
  assert.equal(s.writes, w); assert.equal(s.getItem(KEY("Demo.a")), before); assert.equal(s.getItem(KEY("Demo.n")), null);
});

test("M10 what the API writes is what the profile reader reads: a map from startMap and addStar is a loadable map", () => {
  const s = new Store(); startMap(s, "Demo.a", T0, "A"); addStar(s, "Demo.a", "Demo.b", T1);
  const rec = stored(s, "Demo.a"); delete rec.v;
  const r = readProfile(JSON.stringify({ format: "rdesk-profile", v: 1, saved: T0, sections: { maps: { v: 1, maps: [rec] } } }));
  assert.equal(r.ok, true); assert.equal(r.report.unreadable, 0); assert.deepEqual(r.profile.sections.maps.maps, [rec]);
});

test("M8 a write that comes back as DIFFERENT bytes is undone: a changed map keeps its previous bytes exactly (round 3)", () => {
  const s = new Store(); startMap(s, "Demo.a", T0, "A"); addStar(s, "Demo.a", "Demo.b", T1);
  const before = s.getItem(KEY("Demo.a")); const keys = s.length;
  for (const call of [() => addStar(s, "Demo.a", "Demo.c", T2), () => removeStar(s, "Demo.a", "Demo.b", T2), () => renameMap(s, "Demo.a", "Renamed", T2)]) {
    s.mangle = 1;
    NO(call(), "not-saved");
    assert.equal(s.mangle, 0, "the mangled write happened");
    assert.equal(s.getItem(KEY("Demo.a")), before, "the previous bytes, exactly"); assert.equal(s.length, keys);
  }
});

test("M8 a write that comes back as DIFFERENT bytes leaves no key behind for a NEW map (round 3)", () => {
  const s = new Store(); startMap(s, "Demo.a", T0, "A");
  s.mangle = 1;
  NO(startMap(s, "Demo.n", T1, "n"), "not-saved");
  assert.equal(s.mangle, 0); assert.equal(s.getItem(KEY("Demo.n")), null); assert.equal(s.length, 1);
});

test("M8 deleteMap reads back: a store that keeps the key answers not-saved, and the map is still there (round 3)", () => {
  const s = new Store(); startMap(s, "Demo.a", T0, "A");
  const before = s.getItem(KEY("Demo.a"));
  s.stuck = true;
  NO(deleteMap(s, "Demo.a"), "not-saved");
  assert.equal(s.getItem(KEY("Demo.a")), before);
  s.stuck = false;
  const r = OK(deleteMap(s, "Demo.a")); assert.equal(r.deleted, true); assert.equal(s.getItem(KEY("Demo.a")), null);
  assert.deepEqual(OK(deleteMap(s, "Demo.a")), { ok: true, deleted: false });
});
