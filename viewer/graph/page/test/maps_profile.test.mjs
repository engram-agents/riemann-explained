/* The profile section `maps` (star maps v1.3, section 5), reading and writing. Written BEFORE the code (contract-first).
   Shape: sections.maps = { v:1, maps:[ { id, destination, name, stars, created, updated } ] }, a list section like bookmarks whose array is named `maps`. In a model it exists ONLY when it holds a map: a file with no maps, or an empty maps section, reads exactly as it did before this section existed.
   CONTRACT
     A1  SECTION_VERSIONS.maps is 1; a good section is read as it is, in id order.
     A2  an item is REBUILT from the six fields; any other field is dropped and counted in report.dropped.fields (for a loaded item only).
     A3  per item, each of these makes THAT map unreadable (listed, counted) and the rest loads: id != destination; destination not a star key; stars not an array / an element not a star key / a duplicate star / more than 200 stars; name not a string / under 1 or over 60 code points / a control character; created or updated not a time.
     A3b a map whose stars do not contain its destination is unreadable like the other per-map bounds (stars: [] and a list of other stars alike); one that holds it, in any place, loads.
     A4  the same id twice: the later updated loads and the other is unreadable (duplicate); equal updated: both unreadable.
     A5  the section's raw text over 2,097,152 bytes: the whole section is unreadable (counted), the file loads, nothing of it reaches the model. Exactly 2,097,152 loads.
     A6  no maps section reads as today: no `maps` key in model.sections.
     A7  a private star (the public key of a prefixed name) is a destination and a member.
     A8  v above 1: kept read-only (reason "newer"), written back byte-equal.
     B9  an empty maps section is not written.
     B10 a non-empty section is written right after bookmarks, sorted by id, stars in the order held; read, write, read gives the same model.
     F   fixtures maps-v1.json and profile-with-maps-v1.json: load cells and their frozen hashes. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readProfile, writeProfile, SECTION_VERSIONS } from "../profile.js";

const DIR = fileURLToPath(new URL("./fixtures/profile/", import.meta.url));
const fixtureText = (n) => readFileSync(DIR + n, "utf8");
const T0 = "2026-11-29T10:00:00.000Z", T1 = "2026-11-29T11:00:00.000Z", T2 = "2026-11-29T12:00:00.000Z", SAVED = "2026-12-01T08:00:00.000Z";
const mapOf = (id, over = {}) => ({ id, destination: id, name: "Map of " + id, stars: [id], created: T0, updated: T1, ...over });
const sectionsOf = (maps, extra = {}) => ({ marks: { v: 1, items: [{ star: "Name.a", step: null, mark: "followed", updated: T0 }] }, ...(maps === undefined ? {} : { maps: { v: 1, maps } }), ...extra });
const fileOf = (maps, extra) => JSON.stringify({ format: "rdesk-profile", v: 1, saved: T0, sections: sectionsOf(maps, extra) });
const OK = (text) => { const r = readProfile(text); assert.equal(r.ok, true, r.ok ? "" : r.code + " " + (r.section || "")); return r; };
const WR = (profile) => { const r = writeProfile(profile, { saved: SAVED }); assert.equal(r.ok, true, r.ok ? "" : r.code); return r.text; };
const BADW = (profile) => { const r = writeProfile(profile, { saved: SAVED }); assert.equal(r.ok, false); return r; };
const ids = (r) => r.profile.sections.maps.maps.map((m) => m.id);
const un = (r) => r.profile.unreadable.map((u) => [u.section, u.index, u.reason]);
const stars = (n, tag = "S") => Array.from({ length: n }, (_x, i) => tag + "." + i);

test("A1 SECTION_VERSIONS.maps is 1; a good section is read as it is, in id order", () => {
  assert.equal(SECTION_VERSIONS.maps, 1);
  const a = mapOf("Name.a", { stars: ["Name.a", "Name.x", "Name.b"] }), b = mapOf("Name.b", { name: "B", updated: T2 });
  const r = OK(fileOf([b, a]));
  assert.deepEqual(r.profile.sections.maps, { v: 1, maps: [a, b] });
  assert.deepEqual(r.report.dropped, { fields: 0, items: 0, inProgress: 0 }); assert.equal(r.report.unreadable, 0); assert.deepEqual(r.profile.kept, []);
});

test("A2 an item is rebuilt from the whitelist: another field is dropped and counted, and only for a loaded item", () => {
  const good = { ...mapOf("Name.a"), colour: "red", extra: [1] };
  const r = OK(fileOf([good]));
  assert.deepEqual(r.profile.sections.maps.maps, [mapOf("Name.a")]); assert.equal(Object.hasOwn(r.profile.sections.maps.maps[0], "colour"), false);
  assert.equal(r.report.dropped.fields, 2);
  const x = OK(fileOf([{ ...mapOf("Name.b", { destination: "Name.c" }), colour: "red" }]));
  assert.equal(x.report.dropped.fields, 0, "an unreadable item adds nothing"); assert.equal(x.report.unreadable, 1);
  const sec = OK(JSON.stringify({ format: "rdesk-profile", v: 1, saved: T0, sections: { maps: { v: 1, maps: [], more: 1 } } }));
  assert.equal(sec.report.dropped.fields, 1, "a member of the section beside v and maps");
});

const BAD_ITEMS = [
  ["id differs from destination", { id: "Name.other" }],
  ["id is not a string", { id: 5, destination: 5 }],
  ["destination is not a star key (a step address)", { id: "Name.a~0123456789ab", destination: "Name.a~0123456789ab" }],
  ["destination is empty", { id: "", destination: "" }],
  ["destination holds a control character", { id: "Name.\u0001", destination: "Name.\u0001" }],
  ["stars is not an array", { stars: "Name.a" }],
  ["stars is empty (it must hold the destination)", { stars: [] }],
  ["stars does not hold the destination", { stars: ["Name.x"] }],
  ["stars holds a number", { stars: ["Name.a", 5] }],
  ["stars holds a step address", { stars: ["Name.a", "Name.b~0123456789ab"] }],
  ["stars holds a duplicate", { stars: ["Name.a", "Name.b", "Name.a"] }],
  ["201 stars", { stars: stars(201) }],
  ["name is a number", { name: 7 }],
  ["name is empty", { name: "" }],
  ["name is 61 code points", { name: "\u{1F600}".repeat(61) }],
  ["name holds a control character", { name: "bad\u0007name" }],
  ["created is not a time", { created: "2026-02-30T00:00:00Z" }],
  ["updated is not a time", { updated: "yesterday" }],
  ["updated is missing", { updated: undefined }]
];
for (const [what, over] of BAD_ITEMS) {
  test("A3 " + what + ": that map is unreadable and listed, the other loads, the file loads", () => {
    const r = OK(fileOf([mapOf("Name.a"), mapOf("Name.b", over)]));
    assert.deepEqual(ids(r), ["Name.a"]); assert.deepEqual(un(r), [["maps", 1, "bad-item"]]); assert.equal(r.report.unreadable, 1);
    assert.equal(r.profile.sections.marks.items.length, 1, "the rest of the file loads");
  });
}

test("A3 the bounds are inclusive: 200 stars and a 60 code point name load; 1 code point loads", () => {
  const r = OK(fileOf([mapOf("Name.a", { stars: ["Name.a", ...stars(199)], name: "\u{1F600}".repeat(60) }), mapOf("Name.b", { name: "x" })]));
  assert.deepEqual(ids(r), ["Name.a", "Name.b"]); assert.equal(r.report.unreadable, 0);
  assert.equal(r.profile.sections.maps.maps[0].stars.length, 200);
});

test("A3b stars that hold the destination load, wherever it stands in the list (control)", () => {
  const r = OK(fileOf([mapOf("Name.a", { stars: ["Name.x", "Name.a"] }), mapOf("Name.b", { stars: ["Name.b", "Name.x"] })]));
  assert.deepEqual(ids(r), ["Name.a", "Name.b"]); assert.equal(r.report.unreadable, 0);
});

test("A3 an unreadable map is listed with its section, its index and its data as text", () => {
  const bad = mapOf("Name.b", { id: "Name.z" });
  const r = OK(fileOf([mapOf("Name.a"), bad]));
  assert.equal(r.profile.unreadable[0].text, JSON.stringify(bad)); assert.equal(r.profile.unreadable[0].reason, "bad-item");
});

test("A4 the same id twice: the later updated loads and the other is unreadable; equal updated: both unreadable", () => {
  let r = OK(fileOf([mapOf("Name.a", { name: "old", updated: T1 }), mapOf("Name.a", { name: "new", updated: T2 }), mapOf("Name.b")]));
  assert.deepEqual(r.profile.sections.maps.maps.map((m) => m.name), ["new", "Map of Name.b"]); assert.deepEqual(un(r), [["maps", 0, "duplicate"]]);
  r = OK(fileOf([mapOf("Name.a", { name: "x", updated: T1 }), mapOf("Name.b"), mapOf("Name.a", { name: "y", updated: T1 })]));
  assert.deepEqual(ids(r), ["Name.b"]); assert.deepEqual(un(r), [["maps", 0, "duplicate"], ["maps", 2, "duplicate"]]);
  r = OK(fileOf([mapOf("Name.a", { updated: "2026-11-29T11:00:00Z" }), mapOf("Name.a", { name: "same instant", updated: "2026-11-29T11:00:00.000Z" })]));
  assert.equal(r.profile.sections.maps, undefined, "the same instant spelled two ways is equal: neither loads");
});

function sectionOfBytes(total) {
  const base = { v: 1, maps: [mapOf("Name.a")], pad: "" };
  const head = Buffer.byteLength(JSON.stringify(base));
  const sec = { ...base, pad: "x".repeat(total - head) };
  assert.equal(Buffer.byteLength(JSON.stringify(sec)), total);
  return sec;
}
test("A5 a maps section whose raw text is over 2,097,152 bytes is unreadable as a whole; the file loads; exactly 2,097,152 loads", () => {
  const marks = sectionsOf().marks;
  const over = OK(JSON.stringify({ format: "rdesk-profile", v: 1, saved: T0, sections: { marks, maps: sectionOfBytes(2097153) } }));
  assert.equal(over.profile.sections.maps, undefined, "nothing of it reaches the model"); assert.equal(over.report.unreadable, 1); assert.deepEqual(un(over), [["maps", -1, "bad-item"]]);
  assert.equal(over.profile.sections.marks.items.length, 1);
  const at = OK(JSON.stringify({ format: "rdesk-profile", v: 1, saved: T0, sections: { marks, maps: sectionOfBytes(2097152) } }));
  assert.deepEqual(ids(at), ["Name.a"]); assert.equal(at.report.unreadable, 0);
});

test("A6 a file with no maps section, and one with an empty maps section, read with no `maps` key in the model", () => {
  for (const text of [fileOf(undefined), fileOf([])]) {
    const r = OK(text);
    assert.equal(Object.hasOwn(r.profile.sections, "maps"), false); assert.equal(r.report.unreadable, 0);
    assert.deepEqual(Object.keys(r.profile.sections).sort(), ["bookmarks", "marks", "notes", "opened", "settings", "stopped", "unplaced_sky_marks"]);
  }
});

test("A7 a private star, by its public key, is a destination and a member; it is stored as given", () => {
  const priv = "Demo.hidden_helper";
  const r = OK(fileOf([mapOf(priv, { stars: [priv, "Demo.zeta_symmetric"] }), mapOf("Demo.zeta_symmetric", { stars: ["Demo.zeta_symmetric", priv] })]));
  assert.deepEqual(ids(r), [priv, "Demo.zeta_symmetric"]); assert.equal(r.report.unreadable, 0);
  assert.equal(WR(r.profile).includes(priv), true);
});

test("A8 a maps section of a newer version is kept read-only and written back byte-equal; the model has no maps", () => {
  const raw = '{"v":2,  "maps":[ {"id":"x","anything":[1.0,"}"]} ] }';
  const text = '{"format":"rdesk-profile","v":1,"saved":"' + T0 + '","sections":{"marks":{"v":1,"items":[]},"maps":' + raw + "}}";
  const r = OK(text);
  assert.deepEqual(r.report.newerSections, ["maps"]); assert.equal(r.profile.sections.maps, undefined); assert.equal(r.report.unreadable, 0);
  assert.deepEqual(r.profile.kept.map((k) => [k.name, k.reason, k.raw]), [["maps", "newer", raw]]);
  assert.ok(WR(r.profile).includes('"maps":' + raw));
  assert.deepEqual(OK(WR(r.profile)).profile.kept.map((k) => k.raw), [raw]);
});

test("B9 an empty maps section, or none, is not written", () => {
  const p = OK(fileOf(undefined)).profile;
  assert.equal(WR(p).includes('"maps"'), false);
  const q = { ...p, sections: { ...p.sections, maps: { v: 1, maps: [] } } };
  assert.equal(WR(q).includes('"maps"'), false, "an empty section is treated as absent");
  assert.deepEqual(OK(WR(q)).profile.sections, p.sections);
});

test("B10 a non-empty section is written right after bookmarks, sorted by id, stars in the order held; read, write, read gives the same model", () => {
  const maps = [mapOf("Name.z", { stars: ["Name.z", "Name.q", "Name.b"] }), mapOf("Name.a", { stars: ["Name.a", "Name.m", "Name.c"] })];
  const first = OK(fileOf(maps, { bookmarks: { v: 1, items: [{ star: "Name.a", added: T0 }] }, opened: { v: 1, items: [{ star: "Name.a", last: T0 }] } })).profile;
  const text = WR(first);
  const at = (s) => text.indexOf('"' + s + '":');
  assert.ok(at("marks") < at("notes") && at("notes") < at("bookmarks") && at("bookmarks") < at("maps") && at("maps") < at("opened") && at("opened") < at("settings"), "the member order");
  const second = OK(text);
  assert.deepEqual(second.profile.sections.maps.maps.map((m) => m.id), ["Name.a", "Name.z"]);
  assert.deepEqual(second.profile.sections.maps.maps[1].stars, ["Name.z", "Name.q", "Name.b"]);
  assert.deepEqual(second.profile.sections, first.sections);
  assert.equal(WR(second.profile), text, "writing again gives the same text");
  /* a model whose list is not in id order is written in id order */
  const loose = { ...first, sections: { ...first.sections, maps: { v: 1, maps: [maps[0], maps[1]] } } };
  const t = WR(loose);
  assert.ok(t.indexOf('"id":"Name.a"') < t.indexOf('"id":"Name.z"'));
});

test("B10 the writer refuses a maps section that would not read back: an id other than the destination, a 201st star, a bad name, a stray field, a newer v", () => {
  const p = OK(fileOf(undefined)).profile;
  const put = (m) => ({ ...p, sections: { ...p.sections, maps: { v: 1, maps: [m] } } });
  for (const over of [{ id: "Name.q" }, { stars: stars(201) }, { stars: [] }, { stars: ["Name.x"] }, { name: "" }, { name: "a\u0001" }, { updated: "x" }, { extra: 1 }]) assert.equal(BADW(put({ ...mapOf("Name.a"), ...over })).code, "bad-model", JSON.stringify(Object.keys(over)));
  assert.equal(BADW({ ...p, sections: { ...p.sections, maps: { v: 2, maps: [mapOf("Name.a")] } } }).code, "bad-model");
});

/* ---- F: fixtures ---- */
const FROZEN = {
  "maps-v1.json": "e6a9f11534f3e7df5c78f4174b3287915ef2267b89e082c06ddda25c2db01fd9",
  "profile-with-maps-v1.json": "55ee41398f1132a01ea99d2cf1258fe390c44000ed7cb8d8fca8512023b086e6"
};
test("F1 maps-v1.json loads: two maps, one with a private destination, nothing dropped or unreadable; load, write, load is the same model", () => {
  const r = OK(fixtureText("maps-v1.json"));
  assert.deepEqual(r.profile.sections.maps, { v: 1, maps: [
    { id: "Demo.hidden_helper", destination: "Demo.hidden_helper", name: "A private lemma I keep returning to", stars: ["Demo.hidden_helper"], created: "2026-11-30T20:00:00.000Z", updated: "2026-11-30T20:00:00.000Z" },
    { id: "Demo.zeta_symmetric", destination: "Demo.zeta_symmetric", name: "Why zeta is symmetric", stars: ["Demo.zeta_symmetric", "Demo.gamma_never_zero", "Demo.hidden_helper"], created: "2026-11-29T08:00:00.000Z", updated: "2026-12-01T08:30:00.000Z" }
  ] });
  assert.deepEqual(r.report.dropped, { fields: 0, items: 0, inProgress: 0 }); assert.equal(r.report.unreadable, 0); assert.deepEqual(r.profile.kept, []);
  assert.deepEqual(OK(WR(r.profile)).profile.sections, r.profile.sections);
});
test("F2 profile-with-maps-v1.json loads: marks, a bookmark and one map; load, write, load is the same model", () => {
  const r = OK(fixtureText("profile-with-maps-v1.json"));
  assert.equal(r.profile.written_by, "Reader's Desk (example)");
  assert.equal(r.profile.sections.marks.items.length, 1); assert.equal(r.profile.sections.bookmarks.items.length, 1);
  assert.deepEqual(r.profile.sections.maps.maps, [{ id: "Demo.gamma_never_zero", destination: "Demo.gamma_never_zero", name: "Gamma has no zeros", stars: ["Demo.gamma_never_zero", "Demo.strip_symmetry"], created: "2026-11-28T10:00:00.000Z", updated: "2026-11-28T10:00:00.000Z" }]);
  assert.deepEqual(r.report.dropped, { fields: 0, items: 0, inProgress: 0 }); assert.equal(r.report.unreadable, 0);
  assert.deepEqual(OK(WR(r.profile)).profile.sections, r.profile.sections);
});
test("F3 the maps fixtures are frozen", () => {
  for (const [f, h] of Object.entries(FROZEN)) assert.equal(createHash("sha256").update(readFileSync(DIR + f)).digest("hex"), h, f + " is a released fixture and must not change");
});
