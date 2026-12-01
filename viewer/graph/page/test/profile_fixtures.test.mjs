/* Profile format v1: the released fixtures, kept for good, and the reserved section local_readings. Written BEFORE the code (contract-first).
   FIXTURES (test/fixtures/profile/)
     B1  one file per released section version, <section>-v<n>.json, and profile-release-v1.json with every section of version 1 and one unknown section. A released fixture is NEVER edited: a new version gets a new file. maps joined format v1 before release (2026-12-01): profile-release-v1.json was created that day and no reader had a v1 file yet.
     B2  every fixture loads with the values written below, drops nothing and lists nothing as unreadable; load, writeProfile, load gives the same model (the order of the members is not compared: the writer has its own) and every kept section keeps the fixture's own bytes; a load into an empty store, then a save from the store, keeps everything the store can hold (not saved, written_by or the order).
     B3  coverage: for every name in SECTION_VERSIONS and every version from 1 to the current one the fixture file exists and holds that section at that version. A new version without a fixture is red, and so is a deleted fixture.
     B4  frozen: the sha256 of every fixture is written here.
   THE RESERVED SECTION local_readings (a later feature stores a reader's own readings there; this build neither shows it nor reads it for meaning)
     A1  it is a known name, kept as its raw text (the exact slice of the file) and written back byte-equal.
     A2  its own limit: the raw slice is at most LOCAL_READINGS_MAX = 2097152 UTF-8 bytes; one byte more refuses the whole file with "local-readings-too-big". It is never cut.
     A3  it does not count toward KEPT_MAX_TOTAL (reader and merge) and KEPT_MAX_EACH does not apply to it. Unknown and newer sections keep their limits.
     A4  it is not listed in report.unknownSections.
     A5  it is a plain object with a whole-number v >= 1, else "bad-section". The current version is 1. A higher v is kept the same way, under the same limit, and listed in report.newerSections.
     A6  the whole-file checks (size, byte-order mark, repeated names, forbidden names, depth) apply to it as to everything else.
     A7  merge: the current one wins and the file's is counted in keptSkipped; one that only the file has is added (keptAdded) and is never over the cap.
     A8  the browser store keeps it byte for byte; with no room, nothing real is written. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as pr from "../profile.js";
import { mergeProfile } from "../profilemerge.js";
import { createProfileStore } from "../profilestore.js";

const { readProfile, writeProfile, MESSAGES, SECTION_VERSIONS, KEPT_MAX_EACH, KEPT_MAX_TOTAL, LOCAL_READINGS_MAX } = pr;
const LR = "local_readings", TOO_BIG = "local-readings-too-big";
const MAX = 2097152;     // A2, typed here on purpose: the cells below must not follow a changed constant
const DIR = fileURLToPath(new URL("./fixtures/profile/", import.meta.url));
const fixtureText = (name) => readFileSync(DIR + name, "utf8");
const SAVED = "2026-12-01T08:00:00.000Z";
/* no escape of the form backslash-u is typed in this file: the expected raw texts build the backslash */
const BS = String.fromCharCode(92);

const OK = (text) => { const r = readProfile(text); assert.equal(r.ok, true, r.ok ? "" : r.code + " " + (r.section || "") + ": " + r.message); return r; };
const BAD = (text, code) => { const r = readProfile(text); assert.equal(r.ok, false, "expected a refusal: " + code); assert.equal(r.code, code, r.message); return r; };
const WR = (profile) => { const r = writeProfile(profile, { saved: profile.saved || SAVED, writtenBy: profile.written_by || "" }); assert.equal(r.ok, true, r.ok ? "" : r.code); return r.text; };
const keptOf = (p) => p.kept.map((k) => [k.name, k.reason, k.raw, k.bytes]);
const keptNamesOf = (p) => p.kept.map((k) => k.name);
const rawOf = (p, name) => { const k = p.kept.find((x) => x.name === name); assert.ok(k, name + " is kept"); return k.raw; };
const entry = (name, reason, raw) => [name, reason, raw, Buffer.byteLength(raw)];

/* ---- the expected content of the fixtures, item by item ---- */
const H12 = "5d41402abc4b";
const SHA_STEP = "5d41402abc4b2a76b9719d911017c5925d41402abc4b2a76b9719d911017c592";
const ZETA = "Demo.zeta_symmetric", GAMMA = "Demo.gamma_never_zero", STRIP = "Demo.strip_symmetry";
const STEP_ANCHOR = { statement: "st-zeta_symmetric", pin: "4f2a9c1", step: { lang: "en", key: "2.1", text_sha256: SHA_STEP, first_words: "Apply the reflection formula to both" } };

const LOCAL_SINGLE = String.raw`{"v":1,   "readings" : [
        { "title":"Une lecture — \"à la main\"", "body":"Let {s} be complex; the set { z : |z| < 1 } ] } stays inside a string.",
          "weight" : 1.50 , "scale":2E+3, "zero": -0.0 }
      ],
      "path":"a\/b\\c", "accent":"${BS}u00e9 and é" , "empty" : { } }`;
const LOCAL_RELEASE = String.raw`{  "v" :1,
	"readings":[ {"id":"r-1","title":"Μια ανάγνωση ✓ 𝜁",
	   "lines":["she wrote \"}\" and then \"{\"","brackets ]]] }}} [[[ stay text","tab\there"],
	   "numbers":[ 1.0, 10e-1, 100 ,-0 ]} ],
	"note" :"caf${BS}u00e9 = café, ${BS}ud835${BS}udf01 = 𝜁"   }`;
const LATER_RELEASE = `{"v":3,  "x" : [ 1.0,"}" ,{ "y":"${BS}u007b" } ]   }`;

const EMPTY = () => ({ marks: { v: 1, items: [] }, notes: { v: 1, items: [] }, bookmarks: { v: 1, items: [] }, opened: { v: 1, items: [] }, stopped: null, settings: { v: 1, values: {} }, unplaced_sky_marks: null });
const only = (name, value) => ({ ...EMPTY(), [name]: value });
const plain = (sections, extra = {}) => ({ saved: "2026-11-20T09:15:00.000Z", written_by: "", proof: null, sections, kept: [], unknown: [], ...extra });

const EXPECT = {
  "marks-v1.json": plain(only("marks", { v: 1, items: [
    { star: ZETA, step: null, mark: "followed", updated: "2026-11-18T08:00:00.000Z" },
    { star: ZETA, step: H12, mark: "not sure", updated: "2026-11-19T10:30:00Z" },
    { star: GAMMA, step: null, mark: "objected", updated: "2026-11-19T17:45:12.5Z" }
  ] })),
  "notes-v1.json": plain(only("notes", { v: 1, items: [
    { v: 1, id: "1a2b3c4d5e6f70811a2b3c4d5e6f7081", created: "2026-11-17T12:00:00.000Z", updated: "2026-11-18T12:00:00.000Z", anchor: { statement: "st-zeta_symmetric", pin: "4f2a9c1", step: null }, text: "Why is the factor \"2\" here?\nCheck the case s = 1/2 first {by hand}." },
    { v: 1, id: "99887766554433221100ffeeddccbbaa", created: "2026-11-18T07:00:00.000Z", updated: "2026-11-19T07:00:00.000Z", anchor: { ...STEP_ANCHOR, statement: "st-gamma_never_zero" }, text: "The reflection formula: Γ(s)Γ(1−s) = π / sin(πs) — étape claire." }
  ] })),
  "bookmarks-v1.json": plain(only("bookmarks", { v: 1, items: [
    { star: GAMMA, added: "2026-11-12T08:00:00.000Z" },
    { star: ZETA, added: "2026-11-15T21:05:00.000Z" }
  ] })),
  "opened-v1.json": plain(only("opened", { v: 1, items: [
    { star: ZETA, last: "2026-11-20T09:00:00.000Z" },
    { star: GAMMA, last: "2026-11-19T18:00:00.000Z" },
    { star: STRIP, last: "2026-11-11T11:11:00.000Z" }
  ] })),
  "stopped-v1.json": plain(only("stopped", { v: 1, star: ZETA, step: H12, at: "2026-11-20T09:12:00.000Z" })),
  "settings-v1.json": plain(only("settings", { v: 1, values: {} })),
  "unplaced_sky_marks-v1.json": plain(only("unplaced_sky_marks", { v: 1, node_order_sha256: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08", marks: { 17: "followed", 402: "objected", 11903: "not sure" } })),
  "local_readings-v1.json": plain(EMPTY(), { kept: [entry(LR, "reserved", LOCAL_SINGLE)] }),
  "maps-v1.json": plain(only("maps", { v: 1, maps: [
    { id: "Demo.hidden_helper", destination: "Demo.hidden_helper", name: "A private lemma I keep returning to", stars: ["Demo.hidden_helper"], created: "2026-11-30T20:00:00.000Z", updated: "2026-11-30T20:00:00.000Z" },
    { id: "Demo.zeta_symmetric", destination: "Demo.zeta_symmetric", name: "Why zeta is symmetric", stars: [ZETA, GAMMA, "Demo.hidden_helper"], created: "2026-11-29T08:00:00.000Z", updated: "2026-12-01T08:30:00.000Z" }
  ] }), { saved: "2026-12-01T09:00:00.000Z" }),
  "profile-with-maps-v1.json": plain({
    ...EMPTY(),
    marks: { v: 1, items: [{ star: ZETA, step: null, mark: "followed", updated: "2026-12-01T08:00:00.000Z" }] },
    bookmarks: { v: 1, items: [{ star: GAMMA, added: "2026-11-12T08:00:00.000Z" }] },
    maps: { v: 1, maps: [{ id: GAMMA, destination: GAMMA, name: "Gamma has no zeros", stars: [GAMMA, STRIP], created: "2026-11-28T10:00:00.000Z", updated: "2026-11-28T10:00:00.000Z" }] }
  }, { saved: "2026-12-01T09:15:00.000Z", written_by: "Reader's Desk (example)" }),
  "profile-release-v1.json": {
    saved: "2026-11-28T16:40:00.000Z",
    written_by: "Reader's Desk (example)",
    proof: { repo: "example-org/example-proof", commit: "0123456789abcdef0123456789abcdef01234567" },
    sections: {
      marks: { v: 1, items: [
        { star: ZETA, step: null, mark: "followed", updated: "2026-11-21T08:00:00.000Z" },
        { star: ZETA, step: H12, mark: "not sure", updated: "2026-11-22T09:00:00.000Z" },
        { star: GAMMA, step: null, mark: "objected", updated: "2026-11-23T10:00:00.000Z" }
      ] },
      notes: { v: 1, items: [
        { v: 1, id: "0f1e2d3c4b5a69780f1e2d3c4b5a6978", created: "2026-11-21T08:05:00.000Z", updated: "2026-11-24T08:05:00.000Z", anchor: { statement: "st-zeta_symmetric", pin: "4f2a9c1", step: null }, text: "Symmetry about the line Re s = ½ — \"obvious\" only after step 2." },
        { v: 1, id: "aabbccddeeff00112233445566778899", created: "2026-11-21T08:05:00.000Z", updated: "2026-11-22T08:05:00.000Z", anchor: STEP_ANCHOR, text: "An older wording of the same note, kept as a copy.", copy_of: "0f1e2d3c4b5a69780f1e2d3c4b5a6978" }
      ] },
      bookmarks: { v: 1, items: [
        { star: GAMMA, added: "2026-11-12T08:00:00.000Z" },
        { star: STRIP, added: "2026-11-25T19:30:00.000Z" }
      ] },
      maps: { v: 1, maps: [
        { id: "Demo.hidden_helper", destination: "Demo.hidden_helper", name: "A private lemma I keep returning to", stars: ["Demo.hidden_helper"], created: "2026-11-26T20:00:00.000Z", updated: "2026-11-26T20:00:00.000Z" },
        { id: "Demo.zeta_symmetric", destination: "Demo.zeta_symmetric", name: "Why zeta is symmetric", stars: [ZETA, GAMMA, "Demo.hidden_helper"], created: "2026-11-25T08:00:00.000Z", updated: "2026-11-28T08:30:00.000Z" }
      ] },
      opened: { v: 1, items: [
        { star: ZETA, last: "2026-11-28T16:39:00.000Z" },
        { star: STRIP, last: "2026-11-27T12:00:00.000Z" },
        { star: GAMMA, last: "2026-11-26T07:00:00.000Z" }
      ] },
      stopped: { v: 1, star: ZETA, step: H12, at: "2026-11-28T16:39:30.000Z" },
      settings: { v: 1, values: {} },
      unplaced_sky_marks: { v: 1, node_order_sha256: null, marks: { 5: "followed", 88: "objected" } }
    },
    kept: [entry(LR, "reserved", LOCAL_RELEASE), entry("zz_later_idea", "unknown", LATER_RELEASE)],
    unknown: ["zz_later_idea"]
  }
};

const FROZEN = {
  "bookmarks-v1.json": "8c72013a8e81c5939d9c29d32949e8093bb5564af53170ba4c6447c8af0a458d",
  "local_readings-v1.json": "aab4d0426ce0920980c1d29eef7acda149f9925335747e4e2879dcb6f8f55055",
  "maps-v1.json": "e6a9f11534f3e7df5c78f4174b3287915ef2267b89e082c06ddda25c2db01fd9",
  "marks-v1.json": "810aba3a3d55689003a770e6e7ee3ccfff07a15b90aa9e39b9bd701428b578ec",
  "notes-v1.json": "44673ca84655a95ba788df7d80587f80e2fbf2da89c904e4d00cf9a45c92eb4c",
  "opened-v1.json": "c74485a19b1794229aad105bc73e8330da4c56771ccd2b626ffe25f71fcd8881",
  "profile-release-v1.json": "13cb8a1444ddf8c220ff308d0b13c58780604862aceea9070544622e04e70806",
  "profile-with-maps-v1.json": "55ee41398f1132a01ea99d2cf1258fe390c44000ed7cb8d8fca8512023b086e6",
  "settings-v1.json": "c4d216f153f9123ae158b8ae1a76ebcebf988bc128e017b416cb83118f483e18",
  "stopped-v1.json": "1492af392b849f6d64c752f84c02bc1236d2e6f25e46a6285b2073fbcd682ce5",
  "unplaced_sky_marks-v1.json": "7a2959289aff985c113b0bd45c8d31743954d11dfa8173ac7a457b9e4d8c0b38"
};

/* ---- a store double and the page's maps (made up): statement id "st-x" <-> Lean name "Demo.x"; step key "2.1" <-> H12 ---- */
const quota = () => Object.assign(new Error("quota"), { name: "QuotaExceededError" });
class Store {
  constructor(limit = Infinity) { this.m = new Map(); this.writes = 0; this.limit = limit; this.keysSet = []; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  size() { let n = 0; for (const [k, v] of this.m) n += k.length + v.length; return n; }
  setItem(k, v) {
    v = String(v);
    const had = this.m.get(k);
    if (this.size() - (had === undefined ? 0 : k.length + had.length) + k.length + v.length > this.limit) throw quota();
    this.writes += 1; this.keysSet.push(k); this.m.set(k, v);
  }
  removeItem(k) { this.m.delete(k); }
  snapshot() { return JSON.stringify([...this.m.entries()]); }
}
const KEPT_KEY = "rdesk.v1.profile.kept", PROBE_KEY = "rdesk.v1.profile.probe";
const maps = {
  nameOf: (id) => (typeof id === "string" && id.startsWith("st-") ? "Demo." + id.slice(3) : null),
  idOf: (name) => (typeof name === "string" && name.startsWith("Demo.") ? "st-" + name.slice(5) : null),
  hashOf: (ref) => (ref && ref.key === "2.1" ? H12 : null),
  refOf: (_id, hash) => (hash === H12 ? { lang: "en", key: "2.1" } : null),
  anchorOf: (name, hash) => { const id = maps.idOf(name); return id ? { statement: id, pin: "4f2a9c1", step: hash ? { lang: "en", key: "2.1", text_sha256: SHA_STEP, first_words: "Apply the reflection formula to both" } : null } : null; }
};
const mk = (limit) => { const storage = new Store(limit); return { storage, store: createProfileStore({ storage, maps }) }; };
const AP = (s, model) => { const r = s.store.apply(model); assert.equal(r.ok, true, r.ok ? "" : r.code + ": " + r.message); return r; };
const TM = (s) => { const r = s.store.toModel(); assert.equal(r.ok, true, r.ok ? "" : r.code + ": " + r.message); return r; };

/* ---- text builders for the edge cells ---- */
const fileOf = (members) => '{"format":"rdesk-profile","v":1,"saved":"' + SAVED + '","sections":{' + members.map(([n, raw]) => JSON.stringify(n) + ":" + raw).join(",") + "}}";
/* a local_readings value whose raw text is exactly `bytes` bytes long (ASCII) */
const local = (bytes, v = 1) => { const head = '{"v":' + v + ',"pad":"', tail = '"}'; const raw = head + "x".repeat(bytes - head.length - tail.length) + tail; assert.equal(Buffer.byteLength(raw), bytes); return raw; };
const sized = (n) => '"' + "x".repeat(n - 2) + '"';
/* four unknown sections, three at the per-section limit and the last of `last` bytes */
const unknowns = (last) => ["aa_one", "bb_two", "cc_three", "dd_four"].map((n, i) => [n, sized(i < 3 ? KEPT_MAX_EACH : last)]);
const HALF = 1572864;     // 1.5 MiB: over KEPT_MAX_EACH and over KEPT_MAX_TOTAL on its own
const MG = async (a, b) => { const r = await mergeProfile(a, b); assert.equal(r.ok, true, r.ok ? "" : r.code + ": " + r.message); return r; };
const model = (members) => OK(fileOf(members)).profile;
const counts = (r) => [r.counts.keptAdded, r.counts.keptSkipped, r.counts.keptOverCap];

/* ---- B2 ---- */
for (const [name, want] of Object.entries(EXPECT)) {
  test("B2 load " + name + ": the values item by item, nothing dropped, nothing unreadable", () => {
    const { profile: p, report } = OK(fixtureText(name));
    assert.equal(p.v, 1); assert.equal(p.saved, want.saved); assert.equal(p.written_by, want.written_by); assert.deepEqual(p.proof, want.proof);
    assert.deepEqual(Object.keys(p.sections).sort(), Object.keys(want.sections).sort());   // maps is optional: in a model only when the fixture holds one
    for (const s of ["marks", "notes", "bookmarks", "opened"]) {
      assert.equal(p.sections[s].v, 1, s); assert.equal(p.sections[s].items.length, want.sections[s].items.length, s);
      want.sections[s].items.forEach((it, i) => assert.deepEqual(p.sections[s].items[i], it, s + " item " + i));
    }
    for (const s of ["stopped", "settings", "unplaced_sky_marks", "maps"]) assert.deepEqual(p.sections[s], want.sections[s], s);
    assert.deepEqual(keptOf(p), want.kept);
    assert.deepEqual(report.dropped, { fields: 0, items: 0, inProgress: 0 }); assert.equal(report.unreadable, 0); assert.deepEqual(p.unreadable, []);
    assert.deepEqual(report.unknownSections, want.unknown); assert.deepEqual(report.newerSections, []); assert.deepEqual(report.migrated, []);
  });

  test("B2 write " + name + ": load, writeProfile, load gives the same model; kept sections keep the fixture's own bytes", () => {
    const first = OK(fixtureText(name)).profile;
    const text = WR(first);
    const second = OK(text);
    for (const f of ["v", "saved", "written_by", "proof", "sections", "kept", "unreadable"]) assert.deepEqual(second.profile[f], first[f], f);
    assert.deepEqual(second.report.dropped, { fields: 0, items: 0, inProgress: 0 });
    const original = readFileSync(DIR + name), written = Buffer.from(text, "utf8");
    for (const [n, , raw] of want.kept) {
      const bytes = Buffer.from('"' + n + '": ' + raw, "utf8");
      assert.ok(original.includes(bytes), n + ": the expected raw text is the fixture's own");
      assert.ok(written.includes(Buffer.from('"' + n + '":' + raw, "utf8")), n + ": written byte-equal");
      assert.equal(rawOf(second.profile, n), raw);
    }
  });

  test("B2 store " + name + ": a load into an empty store, then a save from the store, keeps what the store holds", () => {
    const loaded = OK(fixtureText(name)).profile;
    const s = mk();
    const a = AP(s, loaded);
    assert.deepEqual(a.notPlaced, { opened: 0, openedDuplicates: 0, openedPastLimit: 0, stopped: 0 }); assert.deepEqual(a.skipped, { marks: 0, bookmarks: 0, notes: 0, opened: 0, stopped: 0 });
    const r = TM(s);
    assert.deepEqual(r.report.unreadable, { marks: 0, bookmarks: 0, notes: 0, kept: 0, unplacedSkyMarks: 0, opened: 0, stopped: 0 });
    const back = OK(WR(r.model)).profile;
    const by = (key) => (x, y) => (key(x) < key(y) ? -1 : key(x) > key(y) ? 1 : 0);
    /* the store keeps no order for marks, bookmarks and notes; recent is newest first, which is the order of the fixtures */
    for (const [sec, key] of [["marks", (m) => m.star + " " + m.step], ["bookmarks", (b) => b.star], ["notes", (n) => n.id]]) assert.deepEqual([...back.sections[sec].items].sort(by(key)), [...want.sections[sec].items].sort(by(key)), sec);
    for (const sec of ["opened", "stopped", "settings", "unplaced_sky_marks"]) assert.deepEqual(back.sections[sec], want.sections[sec], sec);
    assert.deepEqual(keptOf(back), want.kept); assert.deepEqual(back.proof, want.proof);
  });
}

test("B1 the release fixture holds every released section, all three mark words, a null and a 12-hex step, and a note that is a copy", () => {
  const raw = JSON.parse(fixtureText("profile-release-v1.json")).sections;
  for (const n of Object.keys(SECTION_VERSIONS)) assert.ok(Object.hasOwn(raw, n), n);
  assert.deepEqual([...new Set(raw.marks.items.map((m) => m.mark))].sort(), ["followed", "not sure", "objected"]);
  assert.ok(raw.marks.items.some((m) => m.step === null)); assert.ok(raw.marks.items.some((m) => /^[0-9a-f]{12}$/.test(m.step || "")));
  assert.equal(raw.notes.items.length, 2); assert.equal(raw.notes.items.filter((n) => n.copy_of).length, 1);
});

/* ---- B3, B4 ---- */
test("B3 coverage: every version of every known section, from 1 to the current one, has its fixture", () => {
  const names = Object.keys(SECTION_VERSIONS);
  assert.ok(names.length > 0);
  for (const name of names) {
    for (let v = 1; v <= SECTION_VERSIONS[name]; v++) {
      const file = name + "-v" + v + ".json";
      assert.ok(existsSync(DIR + file), "missing fixture " + file);
      assert.equal(JSON.parse(fixtureText(file)).sections[name].v, v, file + " holds its section at that version");
    }
  }
});

test("B4 frozen: the fixtures are exactly these files with exactly these bytes, and each has its expected values here", () => {
  const files = readdirSync(DIR).sort();
  assert.deepEqual(files, Object.keys(FROZEN).sort());
  assert.deepEqual(files, Object.keys(EXPECT).sort());
  for (const f of files) assert.equal(createHash("sha256").update(readFileSync(DIR + f)).digest("hex"), FROZEN[f], f + " is a released fixture and must not change");
});

/* ---- the contract of local_readings at its edges (B5) ---- */
test("A1 A2 A5 names: SECTION_VERSIONS holds local_readings at 1, the limit is a named constant, the refusal has a fixed sentence", () => {
  assert.equal(SECTION_VERSIONS.local_readings, 1);
  assert.equal(LOCAL_READINGS_MAX, MAX);
  assert.equal(MESSAGES[TOO_BIG], "The local readings in this profile file are too large to keep, so the file was not read.");
});

test("A3 about 1.5 MiB of local_readings beside unknown sections just under 1 MiB loads and round-trips byte-equal, wherever it stands", () => {
  const big = local(HALF), others = unknowns(KEPT_MAX_EACH - 1);
  assert.equal(others.reduce((n, [, raw]) => n + raw.length, 0), KEPT_MAX_TOTAL - 1);
  for (const members of [[[LR, big], ...others], [...others, [LR, big]], [others[0], others[1], [LR, big], others[2], others[3]]]) {
    const r = OK(fileOf(members));
    assert.deepEqual(keptNamesOf(r.profile), members.map(([n]) => n));
    assert.ok(rawOf(r.profile, LR) === big);
    const text = WR(r.profile);
    assert.ok(text.includes('"local_readings":' + big));
    const back = OK(text).profile;
    assert.deepEqual(keptNamesOf(back), keptNamesOf(r.profile));
    for (const [n, raw] of members) assert.ok(rawOf(back, n) === raw, n);
  }
});

test("A3 unknown sections keep their limits beside local_readings: exactly 1 MiB in all loads, one byte more or one too-large section refuses", () => {
  const small = local(100);
  OK(fileOf([[LR, small], ...unknowns(KEPT_MAX_EACH)]));
  OK(fileOf([[LR, local(HALF)], ...unknowns(KEPT_MAX_EACH)]));
  for (const members of [[[LR, small], ...unknowns(KEPT_MAX_EACH), ["ee_five", "1"]], [...unknowns(KEPT_MAX_EACH), ["ee_five", "1"], [LR, small]]]) BAD(fileOf(members), "kept-too-big");
  const one = BAD(fileOf([[LR, small], ["zz_big", sized(KEPT_MAX_EACH + 1)]]), "kept-too-big"); assert.equal(one.section, "zz_big");
  const newer = BAD(fileOf([[LR, small], ["marks", '{"v":9,"pad":' + sized(KEPT_MAX_EACH) + "}"]]), "kept-too-big"); assert.equal(newer.section, "marks");
});

test("A2 exactly 2097152 bytes loads and writes back whole; 2097153 refuses the whole file with the fixed sentence", () => {
  const at = local(MAX);
  const r = OK(fileOf([[LR, at]]));
  assert.equal(r.profile.kept[0].bytes, MAX); assert.ok(r.profile.kept[0].raw === at, "not cut");
  assert.ok(OK(WR(r.profile)).profile.kept[0].raw === at);
  const marks = '{"v":1,"items":[{"star":"Demo.a","step":null,"mark":"followed","updated":"' + SAVED + '"}]}';
  const over = BAD(fileOf([["marks", marks], [LR, local(MAX + 1)]]), TOO_BIG);
  assert.deepEqual(over, { ok: false, code: TOO_BIG, message: MESSAGES[TOO_BIG], section: LR });
});

test("A2 the limit is in UTF-8 bytes and measured on the raw slice: two-byte characters count twice, space inside the braces counts, space outside does not", () => {
  const head = '{"v":1,"pad":"', tail = '"}';
  const n = (MAX - head.length - tail.length) / 2;
  assert.ok(Number.isInteger(n));
  const at = head + "é".repeat(n) + tail;
  assert.equal(Buffer.byteLength(at), MAX);
  assert.equal(OK(fileOf([[LR, at]])).profile.kept[0].bytes, MAX);
  BAD(fileOf([[LR, head + "é".repeat(n) + "x" + tail]]), TOO_BIG);
  BAD(fileOf([[LR, local(MAX).slice(0, -1) + " }"]]), TOO_BIG);
  OK(fileOf([[LR, "   " + local(MAX) + "\n   "]]));
});

test("A4 A5 local_readings is never listed as unknown; a higher v is listed as newer, kept byte-equal under the same limit", () => {
  const v1 = OK(fileOf([[LR, '{"v":1}'], ["zz_new", "1"]]));
  assert.deepEqual(v1.report.unknownSections, ["zz_new"]); assert.deepEqual(v1.report.newerSections, []);
  assert.deepEqual(keptOf(v1.profile), [entry(LR, "reserved", '{"v":1}'), entry("zz_new", "unknown", "1")]);
  assert.deepEqual(v1.profile.order, [LR, "zz_new"]);
  assert.ok(!Object.hasOwn(v1.profile.sections, LR), "it is not read into the model");
  const odd = '{ "v" : 7 ,"later": [ 1.0 ] }';
  const v7 = OK(fileOf([[LR, odd]]));
  assert.deepEqual(v7.report.unknownSections, []); assert.deepEqual(v7.report.newerSections, [LR]); assert.deepEqual(keptOf(v7.profile), [entry(LR, "newer", odd)]);
  assert.equal(rawOf(OK(WR(v7.profile)).profile, LR), odd);
  const big = local(HALF, 2);
  const b = OK(fileOf([[LR, big], ...unknowns(KEPT_MAX_EACH)])); assert.deepEqual(b.report.newerSections, [LR]); assert.ok(rawOf(OK(WR(b.profile)).profile, LR) === big);
  OK(fileOf([[LR, local(MAX, 2)]])); BAD(fileOf([[LR, local(MAX + 1, 2)]]), TOO_BIG);
});

test("A4 its content is not read: unknown fields and odd shapes inside it drop nothing and list nothing", () => {
  const raw = '{"v":1,"items":[5,{"star":7}],"surprise":{"a":[null]}}';
  const r = OK(fileOf([[LR, raw]]));
  assert.deepEqual(r.report.dropped, { fields: 0, items: 0, inProgress: 0 }); assert.equal(r.report.unreadable, 0); assert.equal(rawOf(r.profile, LR), raw);
});

test("A5 local_readings must be a plain object with a whole-number v of at least 1, else bad-section", () => {
  for (const raw of ["5", '"x"', "null", "true", "[]", '[{"v":1}]', "{}", '{"v":0}', '{"v":-1}', '{"v":1.5}', '{"v":"1"}', '{"v":null}', '{"V":1}']) {
    const r = BAD(fileOf([[LR, raw]]), "bad-section"); assert.equal(r.section, LR, raw);
  }
});

test("A5 under a later current version an older local_readings is not migrated: its text is kept as it is (the version table is replaced through the reader's test option)", () => {
  const raw = '{ "v":1 ,"old":true }';
  const r = readProfile(fileOf([[LR, raw]]), { versions: { ...SECTION_VERSIONS, local_readings: 2 } });
  assert.equal(r.ok, true, r.ok ? "" : r.code);
  assert.deepEqual(keptOf(r.profile), [entry(LR, "reserved", raw)]);
  assert.deepEqual(r.report.migrated, []); assert.deepEqual(r.report.newerSections, []);
});

test("A6 the whole-file checks reach inside local_readings: repeated name, forbidden name, depth, byte-order mark, 10 MiB", () => {
  BAD(fileOf([[LR, '{"v":1,"a":{"b":1,"b":2}}']]), "duplicate-key");
  BAD(fileOf([[LR, '{"v":1,"v":1}']]), "duplicate-key");
  BAD(fileOf([[LR, '{"v":1}'], [LR, '{"v":1}']]), "duplicate-key");
  BAD(fileOf([[LR, '{"v":1,"a":[{"__proto__":1}]}']]), "forbidden-key");
  BAD(fileOf([[LR, '{"v":1,"a":' + "[".repeat(600) + "]".repeat(600) + "}"]]), "too-deep");
  BAD(String.fromCharCode(0xfeff) + fileOf([[LR, '{"v":1}']]), "bom");
  BAD(fileOf([[LR, local(100)]]) + " ".repeat(10 * 1024 * 1024), "too-big");
});

test("writer: a model whose local_readings is over its limit, or is not a versioned object, is not written; it is never put among the read sections", () => {
  const base = OK(fileOf([[LR, '{"v":1}']])).profile;
  const withRaw = (raw) => ({ ...base, kept: [{ name: LR, reason: "reserved", raw, bytes: Buffer.byteLength(raw) }] });
  assert.equal(writeProfile(withRaw(local(MAX)), { saved: SAVED }).ok, true);
  for (const raw of [local(MAX + 1), "5", "{}", ' {"v":1}']) {
    const r = writeProfile(withRaw(raw), { saved: SAVED }); assert.equal(r.ok, false, raw.slice(0, 20)); assert.equal(r.code, "bad-model");
  }
  const inSections = writeProfile({ ...base, kept: [], sections: { ...base.sections, local_readings: { v: 1 } } }, { saved: SAVED });
  assert.equal(inSections.code, "bad-model");
});

/* ---- A7: merge ---- */
test("A7 merge: the current local_readings wins and the file's is counted as skipped, whatever the versions", async () => {
  const mine = '{ "v":1, "mine":true }';
  for (const theirs of ['{"v":1,"theirs":true}', '{"v":5,"theirs":true}', local(HALF)]) {
    const r = await MG(model([[LR, mine]]), model([[LR, theirs]]));
    assert.deepEqual(keptOf(r.model), [entry(LR, "reserved", mine)]); assert.deepEqual(counts(r), [0, 1, 0]);
  }
  const newerMine = await MG(model([[LR, '{"v":4}']]), model([[LR, '{"v":1}']]));
  assert.deepEqual(keptOf(newerMine.model), [entry(LR, "newer", '{"v":4}')]); assert.deepEqual(counts(newerMine), [0, 1, 0]);
});

test("A7 merge: one that only the file has is added byte-equal, also when the current unknown sections already fill the whole total", async () => {
  const big = local(HALF);
  for (const [cur, theirs] of [[[], big], [unknowns(KEPT_MAX_EACH), big], [unknowns(KEPT_MAX_EACH), '{"v":1}']]) {
    const r = await MG(model(cur), model([[LR, theirs]]));
    assert.deepEqual(counts(r), [1, 0, 0]); assert.ok(rawOf(r.model, LR) === theirs);
    assert.deepEqual(keptNamesOf(r.model), [...cur.map(([n]) => n), LR]);
  }
});

test("A7 merge: a large current local_readings takes nothing from the room of an incoming unknown section", async () => {
  const big = local(HALF);
  const r = await MG(model([[LR, big]]), model([["zz_new", '{"a":1}']]));
  assert.deepEqual(counts(r), [1, 0, 0]); assert.deepEqual(keptNamesOf(r.model), [LR, "zz_new"]); assert.ok(rawOf(r.model, LR) === big);
  const full = await MG(model([[LR, big]]), model(unknowns(KEPT_MAX_EACH)));
  assert.deepEqual(counts(full), [4, 0, 0]);
});

test("A7 merge: an incoming local_readings takes nothing from the room of the unknown sections that come after it", async () => {
  const r = await MG(model([]), model([[LR, local(HALF)], ...unknowns(KEPT_MAX_EACH)]));
  assert.deepEqual(counts(r), [5, 0, 0]);
});

test("A7 merge: unknown sections are still counted against the total with local_readings present", async () => {
  const r = await MG(model([[LR, local(HALF)], ...unknowns(KEPT_MAX_EACH)]), model([["zz_new", "1"]]));
  assert.deepEqual(counts(r), [0, 0, 1]); assert.ok(!keptNamesOf(r.model).includes("zz_new"));
});

/* ---- A8: the browser store ---- */
test("A8 the store keeps a large and an oddly spaced local_readings byte for byte, through a second load and a merge", async () => {
  for (const raw of [local(HALF), local(MAX), LOCAL_RELEASE]) {
    const s = mk();
    const loaded = model([[LR, raw], ...unknowns(KEPT_MAX_EACH)]);
    AP(s, loaded);
    const first = TM(s);
    assert.equal(first.report.unreadable.kept, 0); assert.ok(rawOf(first.model, LR) === raw);
    assert.ok(WR(first.model).includes('"local_readings":' + raw));
    const writes = s.storage.writes;
    AP(s, loaded);
    assert.equal(s.storage.writes, writes, "the same load writes nothing the second time");
    const merged = await MG(first.model, model([[LR, '{"v":1,"other":1}']]));
    AP(s, merged.model);
    assert.ok(rawOf(TM(s).model, LR) === raw);
  }
});

test("A8 with no room for a large local_readings the load is refused and nothing real is written", () => {
  const loaded = model([["marks", '{"v":1,"items":[{"star":"Demo.a","step":null,"mark":"followed","updated":"' + SAVED + '"}]}'], [LR, local(HALF)]]);
  const s = mk(1000000);
  s.storage.setItem("rdesk.v1.mark.Demo.old", JSON.stringify({ v: 1, at: "Demo.old", state: "followed", updated: SAVED }));
  const before = s.storage.snapshot(), writes = s.storage.writes;
  const r = s.store.apply(loaded);
  assert.equal(r.ok, false); assert.equal(r.code, "too-big-for-this-browser");
  assert.equal(s.storage.snapshot(), before); assert.equal(s.storage.writes, writes);
  assert.equal(s.storage.getItem(KEPT_KEY), null); assert.equal(s.storage.getItem(PROBE_KEY), null);
  /* control: with room, the same model loads */
  const roomy = mk(4000000);
  AP(roomy, loaded);
  assert.notEqual(roomy.storage.getItem(KEPT_KEY), null); assert.equal(roomy.storage.getItem(PROBE_KEY), null);
});
