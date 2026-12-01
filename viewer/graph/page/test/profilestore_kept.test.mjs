/* profilestore.js: the store never destroys a kept record it cannot carry. Written BEFORE the code (contract-first).
   A later build may leave in rdesk.v1.profile.kept something this build's writer refuses. toModel leaves it out of the model; apply must then not write over it.
   CONTRACT
     C1  A stored record that parses but cannot be carried is treated by apply exactly like one that does not parse: never overwritten; a plan that would write the kept part is refused with "unreadable-kept" and NOTHING is written; any other plan goes on and says keptUnreadable.
     C2  The record and its proof are judged on their own: when the OTHER parts of the store are what the writer refuses, the record is not called unreadable (and toModel refuses, as before). toModel and apply use one function, so they cannot disagree.
     C2b A record that is fine on its own but cannot be written BESIDE the rest of a store that is itself writable (it holds a newer form of a section the store also has, or the two together pass 10 MiB) cannot be carried either: toModel leaves it out, so apply protects it. */
import test from "node:test";
import assert from "node:assert/strict";
import { createProfileStore } from "../profilestore.js";
import { readProfile, writeProfile, KEPT_MAX_EACH, KEPT_MAX_TOTAL, LOCAL_READINGS_MAX } from "../profile.js";
import { mergeProfile } from "../profilemerge.js";
import { createMarks, MARK_PREFIX } from "../marks.js";
import { NOTE_PREFIX } from "../privatenotes.js";

const KEPT_KEY = "rdesk.v1.profile.kept", PROBE_KEY = "rdesk.v1.profile.probe";
const T0 = "2026-11-29T10:00:00.000Z", T1 = "2026-11-29T11:00:00.000Z";
const ID = (n) => String(n).padStart(32, "0");
class Store {
  constructor() { this.m = new Map(); this.writes = 0; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.writes += 1; this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
  snapshot() { return JSON.stringify([...this.m.entries()]); }
}
const maps = { nameOf: () => null, idOf: () => null, hashOf: () => null, refOf: () => null, anchorOf: () => null };
const mk = () => { const storage = new Store(); return { storage, store: createProfileStore({ storage, maps }), marks: createMarks({ storage, now: () => T0 }) }; };

/* ---- stored records, planted as a later build would leave them ---- */
const sized = (n) => '"' + "x".repeat(n - 2) + '"';
const entry = (name, raw, reason = "unknown") => ({ name, reason, raw });
const record = (kept, proof = null) => JSON.stringify({ v: 1, proof, kept });
const local = (bytes) => { const head = '{"v":1,"pad":"', tail = '"}'; return head + "x".repeat(bytes - head.length - tail.length) + tail; };
const proof = (repo = "example-org/example-proof", commit = "abc123") => ({ repo, commit });
const CANNOT = {
  "a section over the per-section limit": record([entry("zz_big", sized(KEPT_MAX_EACH + 1))]),
  "sections over the total limit": record([...["aa_one", "bb_two", "cc_three", "dd_four"].map((n) => entry(n, sized(KEPT_MAX_TOTAL / 4))), entry("ee_five", "1")]),
  "local_readings over its limit": record([entry("local_readings", local(LOCAL_READINGS_MAX + 1), "reserved"), entry("zz_small", "1")]),
  "a proof with too long a repo, and no kept section": record([], proof("r".repeat(201))),
  "a proof with too long a commit, beside a good section": record([entry("zz_small", "1")], proof(undefined, "c".repeat(201))),
  "a proof with a control character, beside a good section": record([entry("zz_small", "1")], proof("a" + String.fromCharCode(1) + "b"))
};

/* a model through the reader, as a file would give it */
function fileModel({ marks = [], kept = {}, proof: pin } = {}) {
  const sections = { marks: { v: 1, items: marks }, notes: { v: 1, items: [] }, bookmarks: { v: 1, items: [] }, opened: { v: 1, items: [] }, settings: { v: 1, values: {} }, ...kept };
  const r = readProfile(JSON.stringify({ format: "rdesk-profile", v: 1, saved: T0, ...(pin ? { proof: pin } : {}), sections }));
  assert.equal(r.ok, true, r.ok ? "" : r.code); return r.profile;
}
const MARK = { star: "Demo.from_file", step: null, mark: "followed", updated: T1 };
const WITH_KEPT = () => fileModel({ marks: [MARK], kept: { zz_incoming: { v: 1 } } });
const WITH_PROOF_ONLY = () => fileModel({ marks: [MARK], proof: proof() });
const WITHOUT_KEPT = () => fileModel({ marks: [MARK] });
const MERGED = async (s, incoming) => { const t = s.store.toModel(); assert.equal(t.ok, true, t.ok ? "" : t.code); const r = await mergeProfile(t.model, incoming); assert.equal(r.ok, true, r.ok ? "" : r.code); return r.model; };

/* what a record that does not even parse answers: the new cases must answer the same */
const unparsable = () => { const s = mk(); s.storage.m.set(KEPT_KEY, "{nope"); return s; };

function refusedUntouched(s, model) {
  const before = s.storage.snapshot(), writes = s.storage.writes;
  const r = s.store.apply(model);
  assert.equal(r.ok, false, "the apply must be refused"); assert.equal(r.code, "unreadable-kept");
  assert.deepEqual(r, unparsable().store.apply(WITH_KEPT()), "the same answer as for a record that does not parse");
  assert.equal(s.storage.snapshot(), before, "nothing at all changed"); assert.equal(s.storage.writes, writes, "nothing was even tried, the probe included");
  assert.equal(s.storage.getItem(PROBE_KEY), null);
}
function proceedsAndLeaves(s, model, stored) {
  const r = s.store.apply(model);
  assert.equal(r.ok, true, r.ok ? "" : r.code);
  assert.equal(r.keptUnreadable, true); assert.equal(r.written.kept, 0); assert.equal(r.written.marks, 1);
  assert.notEqual(s.storage.getItem(MARK_PREFIX + "Demo.from_file"), null);
  assert.equal(s.storage.getItem(KEPT_KEY), stored, "the record keeps its bytes");
}
function cannotCarry(s, stored) {
  const t = s.store.toModel();
  assert.equal(t.ok, true, t.ok ? "" : t.code);
  assert.deepEqual(t.model.kept, []); assert.equal(t.model.proof, null); assert.equal(t.report.unreadable.kept, 1);
  assert.equal(s.storage.getItem(KEPT_KEY), stored);
}

for (const [what, stored] of Object.entries(CANNOT)) {
  const planted = () => { const s = mk(); s.storage.m.set(KEPT_KEY, stored); return s; };
  test("C1 " + what + ": a plan that would write the kept part is refused and nothing is written", async () => {
    cannotCarry(planted(), stored);
    const s = planted();
    refusedUntouched(s, await MERGED(s, WITH_KEPT()));
    /* a model handed straight to apply, with no merge, is judged the same way: with a kept section, or with only a proof */
    refusedUntouched(planted(), WITH_KEPT());
    refusedUntouched(planted(), WITH_PROOF_ONLY());
    /* a merge keeps the current proof, never the file's: after it, a file with only a proof writes no kept part */
    const p = planted(); proceedsAndLeaves(p, await MERGED(p, WITH_PROOF_ONLY()), stored);
  });
  test("C1 " + what + ": a plan that would not write the kept part goes on, says so, and leaves the record's bytes", async () => {
    const s = planted();
    proceedsAndLeaves(s, await MERGED(s, WITHOUT_KEPT()), stored);
    proceedsAndLeaves(planted(), WITHOUT_KEPT(), stored);
  });
}

test("C1 control: a record exactly at the limits is carried, merged and rewritten as before, with the old and the new sections", async () => {
  const big = local(LOCAL_READINGS_MAX);
  const old = [...["aa_one", "bb_two", "cc_three"].map((n) => entry(n, sized(KEPT_MAX_EACH))), entry("dd_four", sized(KEPT_MAX_EACH - 7)), entry("local_readings", big, "reserved")];
  const stored = record(old, proof("r".repeat(200), "c".repeat(200)));
  const s = mk(); s.storage.m.set(KEPT_KEY, stored);
  const t = s.store.toModel(); assert.equal(t.report.unreadable.kept, 0); assert.equal(t.model.kept.length, 5);
  const r = s.store.apply(await MERGED(s, fileModel({ marks: [MARK], kept: { zz_in: 1 } })));
  assert.equal(r.ok, true, r.ok ? "" : r.code); assert.equal(r.keptUnreadable, false); assert.equal(r.written.kept, 1); assert.equal(r.written.marks, 1);
  const after = JSON.parse(s.storage.getItem(KEPT_KEY));
  assert.deepEqual(after.kept.map((k) => k.name), [...old.map((k) => k.name), "zz_in"]);
  old.forEach((k, i) => assert.ok(after.kept[i].raw === k.raw, k.name)); assert.deepEqual(after.proof, proof("r".repeat(200), "c".repeat(200)));
});

/* ---- C2: the other parts of the store are what cannot be written ---- */
/* a stored note with blank text: the store lists it, the profile writer refuses it */
const blankNote = (s) => s.storage.m.set(NOTE_PREFIX + ID(1), JSON.stringify({ v: 1, id: ID(1), created: T0, updated: T0, anchor: { statement: "st-a", pin: "p", step: null }, text: "   " }));

test("C2 when another part of the store cannot be written, a good record is not called unreadable: toModel refuses as before, and apply writes the kept part as before", () => {
  const good = record([entry("zz_good", "1")]);
  const setUp = () => { const s = mk(); blankNote(s); s.storage.m.set(KEPT_KEY, good); return s; };
  const t = setUp().store.toModel(); assert.equal(t.ok, false); assert.equal(t.code, "bad-model");
  const writing = setUp().store.apply(WITH_KEPT());
  assert.equal(writing.ok, true, writing.ok ? "" : writing.code); assert.equal(writing.keptUnreadable, false); assert.equal(writing.written.kept, 1);
  const s = setUp(); const quiet = s.store.apply(WITHOUT_KEPT());
  assert.equal(quiet.ok, true); assert.equal(quiet.keptUnreadable, false); assert.equal(s.storage.getItem(KEPT_KEY), good);
});

test("C2 when another part of the store cannot be written, a record that is bad on its own is still protected", () => {
  for (const stored of Object.values(CANNOT)) {
    const setUp = () => { const s = mk(); blankNote(s); s.storage.m.set(KEPT_KEY, stored); return s; };
    const t = setUp().store.toModel(); assert.equal(t.ok, false); assert.equal(t.code, "bad-model");
    refusedUntouched(setUp(), WITH_KEPT());
    proceedsAndLeaves(setUp(), WITHOUT_KEPT(), stored);
  }
});

/* ---- C2b: fine on its own, but not beside the rest of the store ---- */
test("C2b a kept newer marks section beside a mark made here: toModel leaves it out, so apply does not write over it", async () => {
  const stored = record([entry("marks", '{"v":2,"later":[1]}', "newer"), entry("zz_other", "1")]);
  const setUp = () => { const s = mk(); s.storage.m.set(KEPT_KEY, stored); s.marks.putMark("Demo.made_here", "followed", T0); return s; };
  cannotCarry(setUp(), stored);
  const a = setUp(); refusedUntouched(a, await MERGED(a, fileModel({ marks: [MARK], kept: { zz_incoming: { v: 1 } } })));
  const b = setUp(); proceedsAndLeaves(b, await MERGED(b, WITHOUT_KEPT()), stored);
  /* control: the same record with no mark here is carried */
  const c = mk(); c.storage.m.set(KEPT_KEY, stored);
  const t = c.store.toModel(); assert.equal(t.report.unreadable.kept, 0); assert.deepEqual(t.model.kept.map((k) => k.name), ["marks", "zz_other"]);
  const r = c.store.apply(await MERGED(c, fileModel({ kept: { zz_incoming: { v: 1 } } })));
  assert.equal(r.ok, true, r.ok ? "" : r.code); assert.equal(r.keptUnreadable, false); assert.deepEqual(JSON.parse(c.storage.getItem(KEPT_KEY)).kept.map((k) => k.name), ["marks", "zz_other", "zz_incoming"]);
});

test("C2b a record and notes that fit on their own but pass 10 MiB together: toModel leaves the record out, so apply does not write over it", async () => {
  const stored = record([entry("local_readings", local(1572864), "reserved")]);
  const setUp = (notes) => {
    const s = mk(); s.storage.m.set(KEPT_KEY, stored);
    for (let i = 0; i < notes; i++) s.storage.m.set(NOTE_PREFIX + ID(i + 1), JSON.stringify({ v: 1, id: ID(i + 1), created: T0, updated: T0, anchor: { statement: "st-a", pin: "p", step: null }, text: "n".repeat(20000) }));
    return s;
  };
  const full = setUp(470);
  cannotCarry(full, stored);
  assert.equal(writeProfile(full.store.toModel().model, { saved: T1 }).ok, true, "the notes alone fit");
  refusedUntouched(full, await MERGED(full, fileModel({ marks: [MARK], kept: { zz_incoming: { v: 1 } } })));
  const quiet = setUp(470); proceedsAndLeaves(quiet, await MERGED(quiet, WITHOUT_KEPT()), stored);
  /* control: with few notes the same record is carried */
  assert.equal(setUp(10).store.toModel().report.unreadable.kept, 0);
});
