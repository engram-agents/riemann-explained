/* profilestore.js and the kept record: "Nothing is deleted by a load" (profile design, section 1). Written BEFORE the code (contract-first).
   A later build may leave in rdesk.v1.profile.kept something this build cannot put in a profile. Contract:
     D1  toModel judges the stored kept entries ONE BY ONE, in stored order: an entry is carried if the writer accepts the rest of the store plus the entries already carried plus this one; otherwise it is held back. The proof is judged the same way on its own. What is held stays in storage. report.unreadable.kept counts what was held back (entries and proof); report.held = { sections: [names], proof: true | false } says which. When the rest of the store cannot be written by itself, that is not blamed on any entry (toModel refuses).
     D2  apply only ever ADDS to a stored kept record that parses: every byte of it stays (but a null proof that gets the model's); model entries whose name is not stored are appended; a model entry whose name is stored is not written, and result.keptNotWritten names it when the stored text under that name differs. The model's proof is written only when none is stored. When nothing would be added the key is not rewritten. apply judges nothing about the stored record beyond reading it.
     D3  A record that does not parse, or has the wrong shape, is never overwritten: a plan that would write kept is refused with "unreadable-kept"; any other plan goes on and answers keptUnreadable. */
import test from "node:test";
import assert from "node:assert/strict";
import { createProfileStore } from "../profilestore.js";
import { readProfile, writeProfile, KEPT_MAX_EACH, KEPT_MAX_TOTAL, LOCAL_READINGS_MAX } from "../profile.js";
import { mergeProfile } from "../profilemerge.js";
import { createMarks, MARK_PREFIX } from "../marks.js";
import { createDesk, NOTE_PREFIX } from "../privatenotes.js";

const KEPT_KEY = "rdesk.v1.profile.kept", PROBE_KEY = "rdesk.v1.profile.probe";
const T0 = "2026-11-29T10:00:00.000Z", T1 = "2026-11-29T11:00:00.000Z", T2 = "2026-11-29T12:00:00.000Z";
const H12 = "0123456789ab";
const ID = (n) => String(n).padStart(32, "0");
class Store {
  constructor() { this.m = new Map(); this.writes = 0; this.keysSet = []; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.writes += 1; this.keysSet.push(k); this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
  snapshot() { return JSON.stringify([...this.m.entries()]); }
}
const maps = {
  nameOf: (id) => (typeof id === "string" && id.startsWith("st-") ? "Demo." + id.slice(3) : null),
  idOf: (name) => (name.startsWith("Demo.") ? "st-" + name.slice(5) : null),
  hashOf: () => null, refOf: () => null,
  anchorOf: (name) => (maps.idOf(name) ? { statement: maps.idOf(name), pin: "p1", step: null } : null)
};
const mk = (storage = new Store()) => ({ storage, store: createProfileStore({ storage, maps }), marks: createMarks({ storage, now: () => T0 }), desk: createDesk({ storage, now: () => T2 }) });

/* ---- records and models ---- */
const sized = (n) => '"' + "x".repeat(n - 2) + '"';
const entry = (name, raw, reason = "unknown") => ({ name, reason, raw });
const record = (kept, proof = null) => JSON.stringify({ v: 1, proof, kept });
const local = (bytes) => { const head = '{"v":1,"pad":"', tail = '"}'; return head + "x".repeat(bytes - head.length - tail.length) + tail; };
const pin = (repo = "example-org/example-proof", commit = "abc123") => ({ repo, commit });
const planted = (stored) => { const s = mk(); s.storage.m.set(KEPT_KEY, stored); return s; };
const storedKept = (s) => JSON.parse(s.storage.getItem(KEPT_KEY)).kept;
const names = (list) => list.map((k) => k.name);

const fileText = (membersText, proof) => '{"format":"rdesk-profile","v":1,"saved":"' + T0 + '",' + (proof ? '"proof":' + JSON.stringify(proof) + "," : "") + '"sections":{' + membersText + "}}";
const OK = (text) => { const r = readProfile(text); assert.equal(r.ok, true, r.ok ? "" : r.code + " " + (r.section || "")); return r.profile; };
const MARKS = (star) => '"marks":{"v":1,"items":[{"star":"' + star + '","step":null,"mark":"followed","updated":"' + T1 + '"}]}';
function fileModel({ mark, kept = {}, proof } = {}) {
  const parts = Object.entries(kept).map(([n, raw]) => JSON.stringify(n) + ":" + raw);
  if (mark) parts.unshift(MARKS(mark));
  return OK(fileText(parts.join(","), proof));
}
const TM = (s) => { const r = s.store.toModel(); assert.equal(r.ok, true, r.ok ? "" : r.code); return r; };
const AP = (s, model) => { const r = s.store.apply(model); assert.equal(r.ok, true, r.ok ? "" : r.code + ": " + r.message); return r; };
const MG = async (a, b) => { const r = await mergeProfile(a, b); assert.equal(r.ok, true, r.ok ? "" : r.code); return r; };
/* the page's flow: what the store holds, merged with the file, applied */
const LOAD = async (s, incoming) => AP(s, (await MG(TM(s).model, incoming)).model);
const SAVE = (s) => { const w = writeProfile(TM(s).model, { saved: T2 }); assert.equal(w.ok, true, w.ok ? "" : w.code); return w.text; };

function judged(s, carried, held, heldProof = false) {
  const before = s.storage.snapshot();
  const r = TM(s);
  assert.deepEqual(names(r.model.kept), carried, "carried");
  assert.deepEqual(r.report.held, { sections: held, proof: heldProof }, "held");
  assert.equal(r.report.unreadable.kept, held.length + (heldProof ? 1 : 0), "the count of what was held back");
  assert.equal(s.storage.snapshot(), before, "toModel changes nothing");
  return r;
}

/* ---- the reviewer's flow, with each kind of newer section that a use of this build can clash with ---- */
const LOCAL = '{ "v":1 ,"readings":["mine"] }', LATER = '{"v":3,  "x":[1.0]}';
const CLASH = {
  opened: { raw: '{"v":2,"items":[],"later":true}', use: (s) => s.desk.markOpened({ statement: "st-opened_here" }) },
  stopped: { raw: '{ "v":2,"later":true }', use: (s) => s.desk.setStopped({ statement: "st-stopped_here", pin: "p1", step: null }) },
  marks: { raw: '{"v":2,"items":[],"later":true}', use: (s) => s.marks.putMark("Demo.marked_here", "followed", T0) }
};
for (const [section, { raw, use }] of Object.entries(CLASH)) {
  test("D1 D2 a newer " + section + " beside local_readings and an unknown section: after one use here only " + section + " is held, the others are saved, and a later load succeeds", async () => {
    const s = mk();
    await LOAD(s, fileModel({ kept: { [section]: raw, local_readings: LOCAL, zz_later: LATER } }));
    judged(s, [section, "local_readings", "zz_later"], []);
    use(s);
    judged(s, ["local_readings", "zz_later"], [section]);
    const saved = SAVE(s);
    assert.ok(saved.includes('"local_readings":' + LOCAL)); assert.ok(saved.includes('"zz_later":' + LATER));
    const stored = s.storage.getItem(KEPT_KEY);
    /* a plain version-1 file with local_readings and a new mark */
    const r = await LOAD(s, fileModel({ mark: "Demo.from_file", kept: { local_readings: '{"v":1,"readings":["theirs"]}' } }));
    assert.equal(r.written.marks, 1); assert.notEqual(s.storage.getItem(MARK_PREFIX + "Demo.from_file"), null);
    assert.equal(r.keptUnreadable, false); assert.equal(r.written.kept, 0); assert.deepEqual(r.keptNotWritten, []);
    assert.equal(s.storage.getItem(KEPT_KEY), stored, "the record, the held entry in it, is byte for byte as it was");
    assert.equal(storedKept(s).find((k) => k.name === section).raw, raw);
    /* and a load that brings a new section adds it behind the others */
    const add = await LOAD(s, fileModel({ kept: { zz_new: "[1]" } }));
    assert.equal(add.written.kept, 1); assert.equal(s.storage.getItem(KEPT_KEY), stored.slice(0, -2) + ',{"name":"zz_new","reason":"unknown","raw":"[1]"}]}');
  });
}

test("D1 size: notes and local_readings that pass 10 MiB together: only local_readings is held, the entries before AND after it are carried", async () => {
  const kept = [entry("zz_before", "1"), entry("local_readings", local(1572864), "reserved"), entry("zz_after", "2")];
  const setUp = (notes) => {
    const s = planted(record(kept));
    for (let i = 0; i < notes; i++) s.storage.m.set(NOTE_PREFIX + ID(i + 1), JSON.stringify({ v: 1, id: ID(i + 1), created: T0, updated: T0, anchor: { statement: "st-a", pin: "p", step: null }, text: "n".repeat(20000) }));
    return s;
  };
  const s = setUp(470);
  judged(s, ["zz_before", "zz_after"], ["local_readings"]);
  const r = await LOAD(s, fileModel({ mark: "Demo.from_file", kept: { zz_in: "3", local_readings: '{"v":1,"other":true}' } }));
  assert.equal(r.written.marks, 1); assert.deepEqual(r.keptNotWritten, ["local_readings"], "the file's local readings are said not to have been written");
  assert.deepEqual(names(storedKept(s)), ["zz_before", "local_readings", "zz_after", "zz_in"]); assert.ok(storedKept(s)[1].raw === kept[1].raw);
  judged(setUp(10), ["zz_before", "local_readings", "zz_after"], []);
});

test("D1 an entry the writer refuses by itself is the only one held: over the per-section limit, over local_readings' limit, a bad name, a repeated name", () => {
  const good = entry("zz_good", "1"), last = entry("zz_last", "2");
  for (const bad of [entry("zz_big", sized(KEPT_MAX_EACH + 1)), entry("local_readings", local(LOCAL_READINGS_MAX + 1), "reserved"), entry("Bad Name", "1"), entry("zz_good", "9")]) {
    judged(planted(record([good, bad, last])), ["zz_good", "zz_last"], [bad.name]);
  }
});

test("D1 over the total limit the entry that no longer fits is held: the stored order decides", () => {
  const four = ["aa_one", "bb_two", "cc_three", "dd_four"].map((n) => entry(n, sized(KEPT_MAX_TOTAL / 4))), small = entry("ee_five", "1");
  judged(planted(record([...four, small])), ["aa_one", "bb_two", "cc_three", "dd_four"], ["ee_five"]);
  judged(planted(record([small, ...four])), ["ee_five", "aa_one", "bb_two", "cc_three"], ["dd_four"]);
});

test("D1 the proof is judged on its own: a proof the writer refuses is held and counted, and takes no entry with it", () => {
  const kept = [entry("zz_good", "1"), entry("zz_other", "2")];
  for (const proof of [pin("r".repeat(201)), pin(undefined, "c".repeat(201)), pin("a" + String.fromCharCode(1) + "b")]) {
    const r = judged(planted(record(kept, proof)), ["zz_good", "zz_other"], [], true); assert.equal(r.model.proof, null);
    judged(planted(record([], proof)), [], [], true);
    judged(planted(record([entry("zz_big", sized(KEPT_MAX_EACH + 1)), kept[0]], proof)), ["zz_good"], ["zz_big"], true);
  }
  const good = judged(planted(record([entry("zz_big", sized(KEPT_MAX_EACH + 1))], pin())), [], ["zz_big"]); assert.deepEqual(good.model.proof, pin(), "a good proof stays when an entry is held");
});

test("D1 report: no record and a good record hold nothing; a record that does not parse counts 1 and names nothing", () => {
  judged(mk(), [], []);
  judged(planted(record([entry("zz_good", "1")], pin())), ["zz_good"], []);
  const r = TM(planted("{nope")); assert.equal(r.report.unreadable.kept, 1); assert.deepEqual(r.report.held, { sections: [], proof: false });
});

test("D1 a section this build reads, stored as kept at a version it understands, is held (the first version bump needs code that moves it); local_readings is carried at any version", () => {
  judged(planted(record([entry("marks", '{"v":1,"items":[]}', "newer"), entry("zz_good", "1"), entry("local_readings", '{"v":1}', "newer")])), ["zz_good", "local_readings"], ["marks"]);
});

/* a stored note with blank text: the store lists it, the profile writer refuses it */
const blankNote = (s) => s.storage.m.set(NOTE_PREFIX + ID(999), JSON.stringify({ v: 1, id: ID(999), created: T0, updated: T0, anchor: { statement: "st-a", pin: "p", step: null }, text: "   " }));

test("D1 when the rest of the store cannot be written by itself no entry is blamed: toModel refuses as before; apply still only adds", () => {
  for (const stored of [record([entry("zz_good", "1")]), record([entry("zz_big", sized(KEPT_MAX_EACH + 1))]), record([])]) {
    const s = planted(stored); blankNote(s);
    const t = s.store.toModel(); assert.equal(t.ok, false); assert.equal(t.code, "bad-model");
    const r = AP(s, fileModel({ kept: { zz_in: "3" } }));
    assert.equal(r.keptUnreadable, false); assert.equal(r.written.kept, 1);
    assert.deepEqual(storedKept(s), [...JSON.parse(stored).kept, entry("zz_in", "3")]);
  }
});

/* ---- D2 ---- */
const PIN_TEXT = '{"repo":"example-org/example-proof","commit":"abc123"}';
const ADDED = '{"name":"zz_in","reason":"unknown","raw":"[3]"}';
test("D2 every byte of the stored record stays, members this build does not know included; the new entry is put at the end of the kept list", () => {
  /* hand-written text: odd spacing, number spellings a re-serialising would change, brackets and a nested "kept" inside an unknown member */
  const first = '{ "name" : "zz_old","reason":"unknown", "raw":"[1]" , "weight": 12345678901234567890.50 }';
  const second = '{"name":"zz_two","reason":"later-reason","raw":"{}","extra":{"kept":["]"],"s":"}] \\" ["}}';
  const head = ' {\n "v":1.0,"later":{"kept":[0],"e":1E+2},\n  "kept" : [ ' + first + " ,\n " + second;
  const tail = '  ] , "z":"]}" }\n';
  const cases = [
    [head + tail, {}, head + "  ," + ADDED + '] , "z":"]}" }\n'],
    /* a null proof gets the model's, in place */
    [head + '] , "proof" : null , "z":1}', { proof: pin() }, head + "," + ADDED + '] , "proof" : ' + PIN_TEXT + ' , "z":1}'],
    /* no proof member: it is added at the end */
    [head + '] , "z":1 }', { proof: pin() }, head + "," + ADDED + '] , "z":1 ,"proof":' + PIN_TEXT + "}"],
    /* an empty list, and "proof" before "kept" */
    ['{"proof":null,"v":1,"kept":[ ],"later":[]}', { proof: pin() }, '{"proof":' + PIN_TEXT + ',"v":1,"kept":[ ' + ADDED + '],"later":[]}'],
    /* the same member twice: the one JSON.parse reads, the last, is the one that grows */
    ['{"v":1,"kept":[5],"kept":[]}', {}, '{"v":1,"kept":[5],"kept":[' + ADDED + "]}"]
  ];
  for (const [stored, extra, want] of cases) {
    const s = planted(stored);
    const r = AP(s, fileModel({ kept: { zz_in: "[3]" }, ...extra }));
    assert.equal(r.written.kept, 1); assert.equal(s.storage.getItem(KEPT_KEY), want);
    JSON.parse(want);
  }
  /* only the proof to add */
  const s = planted('{"v":1,"kept":[],"proof":null,"later":1}');
  AP(s, fileModel({ proof: pin() })); assert.equal(s.storage.getItem(KEPT_KEY), '{"v":1,"kept":[],"proof":' + PIN_TEXT + ',"later":1}');
});

test("D2 the stored entry wins by name; keptNotWritten names a model entry only when the stored text differs; with nothing to add the key is not rewritten", () => {
  const stored = '{ "v":1, "proof":null, "kept":[ {"name":"zz_a","reason":"unknown","raw":"[1]"},{"name":"zz_b","reason":"newer","raw":"{ }"} ] }';
  const quiet = planted(stored);
  const r = AP(quiet, fileModel({ kept: { zz_a: "[2]", zz_b: "{ }" } }));
  assert.deepEqual(r.keptNotWritten, ["zz_a"], "zz_b has the same text (its reason differs): not worth reporting");
  assert.equal(r.written.kept, 0); assert.equal(quiet.storage.getItem(KEPT_KEY), stored); assert.ok(!quiet.storage.keysSet.includes(KEPT_KEY));
  const same = planted(stored); const q = AP(same, fileModel({ kept: { zz_b: "{ }", zz_a: "[1]" } }));
  assert.deepEqual(q.keptNotWritten, []); assert.equal(q.written.kept, 0); assert.equal(same.storage.getItem(KEPT_KEY), stored); assert.ok(!same.storage.keysSet.includes(KEPT_KEY));
  const grown = planted(stored); const g = AP(grown, fileModel({ kept: { zz_a: "[2]", zz_in: "[3]" } }));
  assert.deepEqual(g.keptNotWritten, ["zz_a"]); assert.equal(g.written.kept, 1);
  assert.deepEqual(storedKept(grown), [entry("zz_a", "[1]"), entry("zz_b", "{ }", "newer"), entry("zz_in", "[3]")]);
});

test("D2 a stored proof stays, also one this build holds back; the model's proof is written only when none is stored", () => {
  for (const mine of [pin("mine", "1"), pin("r".repeat(201), "1")]) {
    const stored = record([entry("zz_a", "1")], mine);
    const s = planted(stored); const r = AP(s, fileModel({ proof: pin("theirs", "2") }));
    assert.equal(r.written.kept, 0); assert.equal(s.storage.getItem(KEPT_KEY), stored);
    const t = planted(stored); AP(t, fileModel({ kept: { zz_in: "3" }, proof: pin("theirs", "2") }));
    assert.deepEqual(JSON.parse(t.storage.getItem(KEPT_KEY)).proof, mine);
  }
  const u = planted(record([entry("zz_a", "1")])); const r = AP(u, fileModel({ proof: pin("theirs", "2") }));
  assert.equal(r.written.kept, 1); assert.deepEqual(JSON.parse(u.storage.getItem(KEPT_KEY)), JSON.parse(record([entry("zz_a", "1")], pin("theirs", "2"))));
  /* a model with no proof takes none away, and one with nothing to keep writes nothing */
  const stored = record([entry("zz_a", "1")], pin()); const v = planted(stored); AP(v, fileModel({ mark: "Demo.m" })); assert.equal(v.storage.getItem(KEPT_KEY), stored);
});

test("D2 stale tab: a model built before another tab added local_readings takes nothing of it away when it is applied afterwards", async () => {
  const storage = new Store();
  const a = mk(storage), b = mk(storage);
  await LOAD(a, fileModel({ kept: { zz_first: "1" }, }));
  const stalePlain = (await MG(TM(a).model, fileModel({ mark: "Demo.in_tab_a" }))).model;
  const staleKept = (await MG(TM(a).model, fileModel({ kept: { zz_from_a: "2" } }))).model;
  const staleEmpty = fileModel({ mark: "Demo.other" });
  await LOAD(b, fileModel({ kept: { local_readings: LOCAL }, proof: pin() }));
  const after = storage.getItem(KEPT_KEY);
  AP(a, stalePlain); assert.equal(storage.getItem(KEPT_KEY), after);
  AP(a, staleEmpty); assert.equal(storage.getItem(KEPT_KEY), after);
  AP(a, staleKept);
  assert.deepEqual(names(storedKept(a)), ["zz_first", "local_readings", "zz_from_a"]); assert.equal(storedKept(a)[1].raw, LOCAL);
});

test("D2 apply judges nothing: a stored section that clashes with the incoming model, or does not fit beside it, neither stops the load nor loses a byte", () => {
  /* carried today (this store has no mark), but not beside the model being loaded */
  const marks = record([entry("marks", '{"v":2,"later":1}', "newer")]);
  const s = planted(marks); judged(s, ["marks"], []);
  const r = AP(s, fileModel({ mark: "Demo.from_file", kept: { zz_in: "3" } }));
  assert.equal(r.written.marks, 1); assert.equal(r.written.kept, 1); assert.equal(r.keptUnreadable, false);
  assert.deepEqual(storedKept(s), [...JSON.parse(marks).kept, entry("zz_in", "3")]);
  /* the same for size: the stored sections fill the whole total, so no incoming one would fit beside them in a profile */
  const four = ["aa_one", "bb_two", "cc_three", "dd_four"].map((n) => entry(n, sized(KEPT_MAX_TOTAL / 4)));
  const t = planted(record(four));
  assert.equal(AP(t, fileModel({ kept: { zz_in: "3" } })).written.kept, 1);
  assert.deepEqual(names(storedKept(t)), [...names(four), "zz_in"]);
  judged(t, names(four), ["zz_in"]);
});

test("D2 a model entry with no reason is bad-model before anything is touched: appended, it would make the whole record unreadable", () => {
  const s = planted(record([entry("zz_a", "1")]));
  const before = s.storage.snapshot();
  const model = fileModel({ mark: "Demo.m", kept: { zz_in: "3" } });
  for (const reason of [undefined, 5, null]) {
    const r = s.store.apply({ ...model, kept: [{ ...model.kept[0], reason }] });
    assert.equal(r.ok, false); assert.equal(r.code, "bad-model"); assert.equal(s.storage.snapshot(), before);
  }
});

test("D2 a proof with an empty text is not written: stored, it would make the whole record unreadable", () => {
  for (const empty of [pin("", "c"), pin("r", ""), pin("", "")]) {
    const stored = record([entry("zz_a", "1")]);
    const s = planted(stored); const r = AP(s, fileModel({ mark: "Demo.m", proof: empty }));
    assert.equal(r.written.kept, 0); assert.equal(s.storage.getItem(KEPT_KEY), stored);
    const t = planted(stored); AP(t, fileModel({ kept: { zz_in: "3" }, proof: empty })); judged(t, ["zz_a", "zz_in"], []);
    const u = mk(); AP(u, fileModel({ kept: { zz_in: "3" }, proof: empty })); judged(u, ["zz_in"], []);
    const v = mk(); AP(v, fileModel({ mark: "Demo.m", proof: empty })); assert.equal(v.storage.getItem(KEPT_KEY), null);
  }
});

test("D2 an added entry that does not stick is undone: the old bytes come back", () => {
  const stored = '{ "v":1, "kept":[ ], "later": 1 }';
  const s = planted(stored); const real = s.storage.setItem.bind(s.storage); let once = 0;
  s.storage.setItem = (k, v) => { if (k === KEPT_KEY && once++ === 0) return real(k, v.slice(0, 5)); return real(k, v); };
  const r = s.store.apply(fileModel({ kept: { zz_in: "3" } }));
  assert.equal(r.ok, false); assert.equal(r.code, "not-saved"); assert.equal(s.storage.getItem(KEPT_KEY), stored);
});

/* ---- D3 ---- */
test("D3 a record that does not parse or has the wrong shape is never overwritten: a plan that would write kept is refused with nothing written; any other goes on and says so", () => {
  const bad = ["{nope", "5", JSON.stringify({ v: 2, kept: [] }), JSON.stringify({ v: 1, kept: {} }), JSON.stringify({ v: 1, kept: [{ name: "zz_x" }] }), record([entry("zz_x", "{bad")]), record([], { repo: "", commit: "c" })];
  for (const stored of bad) {
    for (const model of [fileModel({ mark: "Demo.m", kept: { zz_in: "3" } }), fileModel({ mark: "Demo.m", proof: pin() })]) {
      const s = planted(stored); const before = s.storage.snapshot();
      const r = s.store.apply(model);
      assert.deepEqual(r, { ok: false, code: "unreadable-kept", message: "The saved profile sections in this browser cannot be read, so nothing was loaded." }, stored);
      assert.equal(s.storage.snapshot(), before); assert.equal(s.storage.writes, 0); assert.equal(s.storage.getItem(PROBE_KEY), null);
    }
    const q = planted(stored); const r = AP(q, fileModel({ mark: "Demo.m" }));
    assert.equal(r.keptUnreadable, true); assert.equal(r.written.marks, 1); assert.equal(r.written.kept, 0); assert.deepEqual(r.keptNotWritten, []); assert.equal(q.storage.getItem(KEPT_KEY), stored);
  }
});

test("control: a record exactly at the limits is carried whole, and a load adds to it", async () => {
  const old = [...["aa_one", "bb_two", "cc_three"].map((n) => entry(n, sized(KEPT_MAX_EACH))), entry("dd_four", sized(KEPT_MAX_EACH - 7)), entry("local_readings", local(LOCAL_READINGS_MAX), "reserved")];
  const s = planted(record(old, pin("r".repeat(200), "c".repeat(200))));
  judged(s, names(old), []);
  const r = await LOAD(s, fileModel({ mark: "Demo.from_file", kept: { zz_in: "1" } }));
  assert.equal(r.keptUnreadable, false); assert.equal(r.written.kept, 1); assert.equal(r.written.marks, 1);
  assert.deepEqual(names(storedKept(s)), [...names(old), "zz_in"]);
  old.forEach((k, i) => assert.ok(storedKept(s)[i].raw === k.raw, k.name));
  judged(s, [...names(old), "zz_in"], []);
});
