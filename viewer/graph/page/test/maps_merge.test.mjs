/* Loading a file with maps (star maps v1.3, section 5): the merge. Written BEFORE the code (contract-first).
   CONTRACT
     C11 by id; the newer `updated` wins WHOLE (name and stars together); an older one changes nothing.
     C12 equal `updated`, different content: the map whose canonical text JSON.stringify([stars, name]) is lower wins, in both load orders.
     C13 a Load never deletes a map held here.
     C14 50-map cap: if the maps NEW to this computer would take the total over 50, NONE of them load; maps already held still update; the rest of the file loads; counts.mapsOverCap is how many were left out (0 when none). Exactly 50 loads.
     C15 counts.mapsAdded is the number of maps the file adds (those that load); counts.maps is { add, update, unchanged } for them. They are NOT in counts.bySection or in the totals (WM9 pins those keys and sums).
     C16 a merge of two models with no maps has no `maps` section and mapsAdded = mapsOverCap = 0; the merged model writes and reads back. */
import test from "node:test";
import assert from "node:assert/strict";
import { mergeProfile } from "../profilemerge.js";
import { readProfile, writeProfile } from "../profile.js";

const T0 = "2026-11-29T10:00:00.000Z", T1 = "2026-11-29T11:00:00.000Z", T2 = "2026-11-29T12:00:00.000Z", T3 = "2026-11-29T13:00:00.000Z";
const mapOf = (id, over = {}) => ({ id, destination: id, name: "Map of " + id, stars: [id], created: T0, updated: T1, ...over });
const M = ({ maps, marks = [], notes = [] } = {}) => {
  const sections = { marks: { v: 1, items: marks }, notes: { v: 1, items: notes }, ...(maps === undefined ? {} : { maps: { v: 1, maps } }) };
  const r = readProfile(JSON.stringify({ format: "rdesk-profile", v: 1, saved: T0, sections }));
  assert.equal(r.ok, true, r.ok ? "" : r.code); assert.equal(r.report.unreadable, 0); return r.profile;
};
const MG = async (a, b) => { const r = await mergeProfile(a, b); assert.equal(r.ok, true, r.ok ? "" : r.code + ": " + r.message); return r; };
const mapsOf = (r) => (r.model.sections.maps ? r.model.sections.maps.maps : []);
const byId = (r, id) => mapsOf(r).find((m) => m.id === id);
const ids = (n, tag = "M") => Array.from({ length: n }, (_x, i) => tag + "." + String(i).padStart(2, "0"));

test("C11 the newer updated wins whole: name and stars come together from one side", async () => {
  const cur = M({ maps: [mapOf("Name.a", { name: "mine", stars: ["Name.a", "Name.b"], updated: T1 })] });
  const inc = M({ maps: [mapOf("Name.a", { name: "theirs", stars: ["Name.a", "Name.c", "Name.d"], updated: T2 })] });
  let r = await MG(cur, inc);
  assert.deepEqual(byId(r, "Name.a"), mapOf("Name.a", { name: "theirs", stars: ["Name.a", "Name.c", "Name.d"], updated: T2 }));
  assert.deepEqual(r.counts.maps, { add: 0, update: 1, unchanged: 0 });
  r = await MG(inc, cur);
  assert.equal(byId(r, "Name.a").name, "theirs", "the older incoming map changes nothing"); assert.deepEqual(byId(r, "Name.a").stars, ["Name.a", "Name.c", "Name.d"]);
  assert.deepEqual(r.counts.maps, { add: 0, update: 0, unchanged: 1 });
  r = await MG(cur, cur);
  assert.deepEqual(r.counts.maps, { add: 0, update: 0, unchanged: 1 });
  /* a time spelled with other fraction digits is the same instant */
  r = await MG(M({ maps: [mapOf("Name.a", { name: "mine", updated: "2026-11-29T11:00:00Z" })] }), M({ maps: [mapOf("Name.a", { name: "mine", updated: "2026-11-29T11:00:00.000Z" })] }));
  assert.deepEqual(r.counts.maps, { add: 0, update: 0, unchanged: 1 });
});

test("C12 equal updated, different content: the lower canonical text JSON.stringify([stars, name]) wins, and both load orders give the same map", async () => {
  const pairs = [
    [{ name: "B" }, { name: "A" }, "A"],
    [{ name: "x", stars: ["Name.a", "Name.b"] }, { name: "x", stars: ["Name.a", "Name.c"] }, "x"],
    [{ name: "zzz", stars: ["Name.a", "Name.b"] }, { name: "aaa", stars: ["Name.a", "Name.c"] }, "zzz"]   /* the stars come first in the canonical text */
  ];
  for (const [one, two, winnerName] of pairs) {
    const a = mapOf("Name.a", { ...one }), b = mapOf("Name.a", { ...two });
    const canon = (m) => JSON.stringify([m.stars, m.name]);
    const lower = canon(a) < canon(b) ? a : b;
    assert.equal(lower.name, winnerName, "the expected winner is the lower canonical text");
    const ab = await MG(M({ maps: [a] }), M({ maps: [b] })), ba = await MG(M({ maps: [b] }), M({ maps: [a] }));
    assert.deepEqual(byId(ab, "Name.a"), lower); assert.deepEqual(byId(ba, "Name.a"), lower);
    assert.deepEqual(byId(ab, "Name.a"), byId(ba, "Name.a"));
  }
  const same = mapOf("Name.a", { name: "same" });
  assert.deepEqual((await MG(M({ maps: [same] }), M({ maps: [{ ...same }] }))).counts.maps, { add: 0, update: 0, unchanged: 1 });
});

test("C13 a Load never deletes a map held here", async () => {
  const cur = M({ maps: [mapOf("Name.a"), mapOf("Name.b"), mapOf("Name.c")] });
  for (const inc of [M({}), M({ maps: [mapOf("Name.a")] }), M({ maps: [mapOf("Name.x")] })]) {
    const r = await MG(cur, inc);
    for (const id of ["Name.a", "Name.b", "Name.c"]) assert.ok(byId(r, id), id + " is still held");
  }
  assert.equal(mapsOf(await MG(M({}), M({}))).length, 0);
});

test("C14 30 held + the same 30 newer + 25 new: none of the 25 load, the 30 update, notes and marks load, mapsOverCap is 25", async () => {
  const held = ids(30), fresh = ids(25, "N");
  const note = { v: 1, id: "0f1e2d3c4b5a69780f1e2d3c4b5a6978", created: T0, updated: T1, anchor: { statement: "st-a", pin: "p1", step: null }, text: "hello" };
  const cur = M({ maps: held.map((id) => mapOf(id, { name: "old", updated: T1 })) });
  const inc = M({ maps: [...held.map((id) => mapOf(id, { name: "new", updated: T2 })), ...fresh.map((id) => mapOf(id))], marks: [{ star: "Name.a", step: null, mark: "followed", updated: T1 }], notes: [note] });
  const r = await MG(cur, inc);
  assert.equal(mapsOf(r).length, 30); assert.deepEqual(mapsOf(r).map((m) => m.id), held);
  assert.ok(mapsOf(r).every((m) => m.name === "new" && m.updated === T2), "the 30 held maps updated");
  for (const id of fresh) assert.equal(byId(r, id), undefined, id + " did not load");
  assert.equal(r.counts.mapsOverCap, 25); assert.equal(r.counts.mapsAdded, 0);
  assert.deepEqual(r.counts.maps, { add: 0, update: 30, unchanged: 0 });
  assert.equal(r.model.sections.marks.items.length, 1); assert.equal(r.model.sections.notes.items.length, 1);
});

test("C14 exactly 50 in total loads all; one over loads none of the new ones; held maps count toward the 50", async () => {
  const cur = M({ maps: ids(30).map((id) => mapOf(id)) });
  let r = await MG(cur, M({ maps: ids(20, "N").map((id) => mapOf(id)) }));
  assert.equal(mapsOf(r).length, 50); assert.equal(r.counts.mapsOverCap, 0); assert.equal(r.counts.mapsAdded, 20);
  r = await MG(cur, M({ maps: ids(21, "N").map((id) => mapOf(id)) }));
  assert.equal(mapsOf(r).length, 30); assert.equal(r.counts.mapsOverCap, 21); assert.equal(r.counts.mapsAdded, 0);
  /* a file of 51 into an empty computer: none of the 51 load */
  r = await MG(M({}), M({ maps: ids(51).map((id) => mapOf(id)) }));
  assert.equal(mapsOf(r).length, 0); assert.equal(r.counts.mapsOverCap, 51);
  /* 50 held, a file with only maps already held: they still update and nothing is over */
  const full = M({ maps: ids(50).map((id) => mapOf(id)) });
  r = await MG(full, M({ maps: ids(50).map((id) => mapOf(id, { updated: T3 })) }));
  assert.equal(r.counts.mapsOverCap, 0); assert.ok(mapsOf(r).every((m) => m.updated === T3));
});

test("C15 mapsAdded counts the maps the file adds; counts.maps holds its own buckets and the old totals are untouched", async () => {
  const cur = M({ maps: [mapOf("Name.a")] });
  const r = await MG(cur, M({ maps: [mapOf("Name.a", { updated: T2 }), mapOf("Name.b"), mapOf("Name.c")] }));
  assert.equal(r.counts.mapsAdded, 2); assert.equal(r.counts.mapsOverCap, 0);
  assert.deepEqual(r.counts.maps, { add: 2, update: 1, unchanged: 0 });
  assert.equal(r.counts.add, 0, "the section totals stay the sums over bySection, which does not hold maps"); assert.equal(r.counts.update, 0);
  assert.equal(Object.hasOwn(r.counts.bySection, "maps"), false);
  assert.deepEqual(mapsOf(r).map((m) => m.id), ["Name.a", "Name.b", "Name.c"]);
});

test("C16 no maps on either side: no maps section, zero counts, and the result still writes and reads back; a merged section is written sorted", async () => {
  let r = await MG(M({}), M({}));
  assert.equal(Object.hasOwn(r.model.sections, "maps"), false); assert.equal(r.counts.mapsAdded, 0); assert.equal(r.counts.mapsOverCap, 0); assert.deepEqual(r.counts.maps, { add: 0, update: 0, unchanged: 0 });
  r = await MG(M({ maps: [mapOf("Name.z")] }), M({ maps: [mapOf("Name.a")] }));
  const w = writeProfile(r.model, { saved: "2026-12-01T08:00:00.000Z" }); assert.equal(w.ok, true, w.ok ? "" : w.code);
  assert.ok(w.text.indexOf('"id":"Name.a"') < w.text.indexOf('"id":"Name.z"'));
  const back = readProfile(w.text); assert.deepEqual(back.profile.sections.maps, r.model.sections.maps);
});

test("C17 a maps section the current computer keeps as newer blocks the file's maps like any kept section, and the file's unreadable maps are counted", async () => {
  const keptText = '{"format":"rdesk-profile","v":1,"saved":"' + T0 + '","sections":{"maps":{"v":2,"maps":[]}}}';
  const cur = readProfile(keptText).profile;
  const r = await MG(cur, M({ maps: [mapOf("Name.a")] }));
  assert.equal(mapsOf(r).length, 0, "nothing of the file's maps is loaded beside a kept newer section"); assert.equal(r.counts.keptSkipped, 1);
  assert.deepEqual(r.model.kept.map((k) => k.name), ["maps"]);
});
