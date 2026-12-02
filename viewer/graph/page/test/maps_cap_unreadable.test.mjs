/* The 50-map cap counted ONE way: startMap counts every rdesk.v1.map.* key, so a Load counts the unreadable ones too. Written BEFORE the code (contract-first).
   CONTRACT
     K1 48 readable held + storedUnreadableMaps 2 + 1 new map in the file: 0 new loaded, counts.mapsOverCap === 1, held maps still update, marks and notes in the same file still load.
     K2 the same with storedUnreadableMaps 1: the new map loads (total 50).
     K3 a two-argument call on 48 held + 1 new loads (unchanged behaviour).
     K4 a third argument value that is not a non-negative safe integer (-1, 1.5, "2", null, NaN, Infinity, undefined) counts as 0; so does a missing or non-object options. */
import test from "node:test";
import assert from "node:assert/strict";
import { mergeProfile } from "../profilemerge.js";
import { readProfile } from "../profile.js";

const T0 = "2026-11-29T10:00:00.000Z", T1 = "2026-11-29T11:00:00.000Z", T2 = "2026-11-29T12:00:00.000Z";
const mapOf = (id, over = {}) => ({ id, destination: id, name: "Map of " + id, stars: [id], created: T0, updated: T1, ...over });
const note = { v: 1, id: "0f1e2d3c4b5a69780f1e2d3c4b5a6978", created: T0, updated: T1, anchor: { statement: "st-a", pin: "p1", step: null }, text: "hello" };
const M = ({ maps, marks = [], notes = [] } = {}) => {
  const sections = { marks: { v: 1, items: marks }, notes: { v: 1, items: notes }, ...(maps === undefined ? {} : { maps: { v: 1, maps } }) };
  const r = readProfile(JSON.stringify({ format: "rdesk-profile", v: 1, saved: T0, sections }));
  assert.equal(r.ok, true, r.ok ? "" : r.code); assert.equal(r.report.unreadable, 0); return r.profile;
};
const ids = (n) => Array.from({ length: n }, (_x, i) => "H." + String(i).padStart(2, "0"));
const mapsOf = (r) => (r.model.sections.maps ? r.model.sections.maps.maps : []);
const heldMaps = () => ids(48).map((id) => mapOf(id));
const go = async (...args) => { const r = await mergeProfile(...args); assert.equal(r.ok, true, r.ok ? "" : r.code + ": " + r.message); return r; };

test("K1 48 held + 2 unreadable stored + 1 new: none loads, mapsOverCap 1, held still update, the rest of the file loads", async () => {
  const cur = M({ maps: heldMaps() });
  const inc = M({ maps: [mapOf("H.00", { name: "newer", updated: T2 }), mapOf("New.a")], notes: [note] });
  const r = await go(cur, inc, { storedUnreadableMaps: 2 });
  assert.equal(r.counts.mapsOverCap, 1); assert.equal(r.counts.mapsAdded, 0);
  assert.equal(mapsOf(r).length, 48); assert.equal(mapsOf(r).some((m) => m.id === "New.a"), false);
  assert.equal(mapsOf(r).find((m) => m.id === "H.00").name, "newer");
  assert.equal(r.model.sections.notes.items.some((n) => n.id === note.id), true);
});

test("K2 with 1 unreadable stored the new map loads (total 50)", async () => {
  const r = await go(M({ maps: heldMaps() }), M({ maps: [mapOf("New.a")] }), { storedUnreadableMaps: 1 });
  assert.equal(r.counts.mapsOverCap, 0); assert.equal(r.counts.mapsAdded, 1); assert.equal(mapsOf(r).length, 49);
});

test("K3 a two-argument call on 48 + 1 loads, as before", async () => {
  const r = await go(M({ maps: heldMaps() }), M({ maps: [mapOf("New.a")] }));
  assert.equal(r.counts.mapsOverCap, 0); assert.equal(r.counts.mapsAdded, 1);
});

test("K4 bad option values count as 0: 48 held + 2 new loads (total 50)", async () => {
  for (const bad of [-1, 1.5, "2", null, NaN, Infinity, undefined, true]) {
    const r = await go(M({ maps: heldMaps() }), M({ maps: [mapOf("New.a"), mapOf("New.b")] }), { storedUnreadableMaps: bad });
    assert.equal(r.counts.mapsOverCap, 0, String(bad)); assert.equal(r.counts.mapsAdded, 2, String(bad));
  }
  for (const badOpts of [null, "x", 2, undefined]) {
    const r = await go(M({ maps: heldMaps() }), M({ maps: [mapOf("New.a"), mapOf("New.b")] }), badOpts);
    assert.equal(r.counts.mapsAdded, 2);
  }
});

test("K5 a negative count is not used: 50 held + 1 new with storedUnreadableMaps -1 still refuses the new map (Clio's peer read)", async () => {
  const held50 = ids(50).map((id) => mapOf(id));
  const r = await go(M({ maps: held50 }), M({ maps: [mapOf("New.a")] }), { storedUnreadableMaps: -1 });
  assert.equal(r.counts.mapsOverCap, 1);
  assert.equal(mapsOf(r).length, 50);
  assert.equal(mapsOf(r).some((m) => m.id === "New.a"), false);
});
