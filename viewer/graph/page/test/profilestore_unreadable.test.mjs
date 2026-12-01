/* profilestore.js: a stored recent list or stopped place that privatenotes.js cannot read is never replaced by a profile load, and the result says so (issue 400). Written BEFORE the code (contract-first).
   The desk's own writes refuse such a value (test/privatenotes_unreadable.test.mjs); a profile Load was a second route to the same overwrite.
   CONTRACT
     P1  toModel counts a stored recent list the desk cannot read in report.unreadable.opened (1), and a stopped place in report.unreadable.stopped (1); 0 when readable or absent. The existing members stay. The rest of the store is still returned
         (ok: true, the other sections as before); the unreadable part is left out of the model (it holds nothing readable).
     P2  apply plans NOTHING for a part whose stored value is unreadable: opened (recent list) and stopped. Its stored bytes are identical afterwards, and result.skipped.opened / result.skipped.stopped is 1 for it. A part is
         counted only when the model carries something for it (opened items; a stopped place). The rest of the plan applies and is written. written.opened / written.stopped are 0 for the skipped part.
     P3  The room probe is sized for what is written only: a store with room for exactly the other writes still loads.
     P4  skipped keeps marks, bookmarks, notes as before and has the two new members, 0 when nothing is skipped. keptNewer, notPlaced and every other answer are as before.
     P5  Controls: a readable list or place and an absent key are written exactly as before. After the value is repaired by hand the load writes it. */
import test from "node:test";
import assert from "node:assert/strict";
import { createProfileStore } from "../profilestore.js";
import { readProfile } from "../profile.js";
import { createMarks, MARK_PREFIX } from "../marks.js";
import { createDesk, RECENT_KEY, STOPPED_KEY } from "../privatenotes.js";

const at = (t) => "2026-11-29T" + t + "Z";
const EARLY = at("12:00:00"), LATER = at("13:00:00.000");
const OLD = "2026-11-02T10:00:00Z";
const quota = () => Object.assign(new Error("quota"), { name: "QuotaExceededError" });
class Store {
  constructor() { this.m = new Map(); this.writes = 0; this.limit = Infinity; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  size() { let n = 0; for (const [k, v] of this.m) n += k.length + v.length; return n; }
  setItem(k, v) { v = String(v); const had = this.m.get(k); if (this.size() - (had === undefined ? 0 : k.length + had.length) + k.length + v.length > this.limit) throw quota(); this.writes += 1; this.m.set(k, v); }
  removeItem(k) { this.m.delete(k); }
  snapshot() { return JSON.stringify([...this.m.entries()]); }
}
const maps = {
  nameOf: (id) => (typeof id === "string" && id.startsWith("st-") ? "Demo." + id.slice(3) : null),
  idOf: (name) => (name.startsWith("Demo.") ? "st-" + name.slice(5) : null),
  hashOf: () => null, refOf: () => null,
  anchorOf: (name) => (maps.idOf(name) ? { statement: maps.idOf(name), pin: "pin-now", step: null } : null)
};
const mk = (storage = new Store()) => ({ storage, store: createProfileStore({ storage, maps }), marks: createMarks({ storage, now: () => EARLY }), desk: createDesk({ storage, now: () => LATER }) });
function M({ marks = [], opened = [], stopped = null } = {}) {
  const sections = { marks: { v: 1, items: marks }, bookmarks: { v: 1, items: [] }, notes: { v: 1, items: [] }, opened: { v: 1, items: opened }, settings: { v: 1, values: {} } };
  if (stopped) sections.stopped = stopped;
  const r = readProfile(JSON.stringify({ format: "rdesk-profile", v: 1, saved: EARLY, sections })); assert.equal(r.ok, true, r.ok ? "" : r.code); assert.equal(r.report.unreadable, 0); return r.profile;
}
const mark = (star) => ({ star, step: null, mark: "objected", updated: EARLY });
const MODEL = () => M({ marks: [mark("Demo.m")], opened: [{ star: "Demo.o", last: LATER }], stopped: { v: 1, star: "Demo.s", step: null, at: LATER } });
const entry = (statement, t = OLD) => ({ statement, step: null, at: t });
const stoppedVal = (extra = {}) => ({ statement: "st-s", pin: "p", step: null, at: OLD, ...extra });
const RECENT_BAD = {
  "one time has an offset": JSON.stringify([entry("st-a"), entry("st-b", "2026-11-02T10:00:00+00:00")]),
  "a step has another shape": JSON.stringify([entry("st-a"), { statement: "st-b", step: { lang: "en" }, at: OLD }]),
  "one bad entry among good ones": JSON.stringify([entry("st-a"), { step: null, at: OLD }, entry("st-c")]),
  "wrong type": "5",
  "not JSON": "[{"
};
const STOPPED_BAD = {
  "the time has an offset": JSON.stringify(stoppedVal({ at: "2026-11-02T10:00:00+00:00" })),
  "the step has another shape": JSON.stringify(stoppedVal({ step: { lang: "en" } })),
  "wrong type": "[]",
  "not JSON": "{"
};
const PROBE_KEY_LEN = "rdesk.v1.profile.probe".length;   /* the fake store counts the key beside the value */
const WRITTEN0 = { marks: 0, bookmarks: 0, notes: 0, opened: 0, stopped: 0, kept: 0, unplacedSkyMarks: 0 };
const SKIP0 = { marks: 0, bookmarks: 0, notes: 0, opened: 0, stopped: 0 };
const UNR0 = { marks: 0, bookmarks: 0, notes: 0, kept: 0, unplacedSkyMarks: 0, opened: 0, stopped: 0 };
const AP = (s, model) => { const r = s.store.apply(model); assert.equal(r.ok, true, r.ok ? "" : r.code + ": " + r.message); return r; };

test("P1 toModel counts an unreadable recent list in unreadable.opened and an unreadable stopped place in unreadable.stopped, and still returns the rest", () => {
  const clean = mk(); clean.marks.putMark("Demo.m", "objected", EARLY);
  let r = clean.store.toModel(); assert.deepEqual(r.report.unreadable, UNR0);
  for (const [shape, raw] of Object.entries(RECENT_BAD)) {
    const s = mk(); s.marks.putMark("Demo.m", "objected", EARLY); s.storage.m.set(RECENT_KEY, raw);
    r = s.store.toModel(); assert.equal(r.ok, true, shape); assert.deepEqual(r.report.unreadable, { ...UNR0, opened: 1 }, shape);
    assert.equal(r.model.sections.marks.items.length, 1); assert.equal(r.model.sections.opened.items.length, 0);
  }
  for (const [shape, raw] of Object.entries(STOPPED_BAD)) {
    const s = mk(); s.marks.putMark("Demo.m", "objected", EARLY); s.storage.m.set(STOPPED_KEY, raw);
    r = s.store.toModel(); assert.equal(r.ok, true, shape); assert.deepEqual(r.report.unreadable, { ...UNR0, stopped: 1 }, shape);
    assert.equal(r.model.sections.marks.items.length, 1); assert.equal(r.model.sections.stopped, null);
  }
});

test("P1 toModel changes nothing in storage, and a readable list or place counts 0", () => {
  const s = mk(); s.storage.m.set(RECENT_KEY, RECENT_BAD["wrong type"]); s.storage.m.set(STOPPED_KEY, STOPPED_BAD["wrong type"]);
  const snap = s.storage.snapshot(); const r = s.store.toModel(); assert.equal(r.report.unreadable.opened, 1); assert.equal(r.report.unreadable.stopped, 1); assert.equal(s.storage.snapshot(), snap);
  const g = mk(); g.storage.m.set(RECENT_KEY, JSON.stringify([entry("st-a")])); g.storage.m.set(STOPPED_KEY, JSON.stringify(stoppedVal()));
  const q = g.store.toModel(); assert.equal(q.report.unreadable.opened, 0); assert.equal(q.report.unreadable.stopped, 0); assert.equal(q.model.sections.opened.items.length, 1); assert.equal(q.model.sections.stopped.star, "Demo.s");
});

test("P2 apply: an unreadable recent list is byte-identical afterwards, counted in skipped.opened, and the rest of the plan is written", () => {
  for (const [shape, raw] of Object.entries(RECENT_BAD)) {
    const s = mk(); s.storage.m.set(RECENT_KEY, raw);
    const r = AP(s, MODEL());
    assert.equal(s.storage.m.get(RECENT_KEY), raw, shape); assert.deepEqual(r.skipped, { ...SKIP0, opened: 1 }, shape);
    assert.deepEqual(r.written, { ...WRITTEN0, marks: 1, stopped: 1 }, shape); assert.equal(s.desk.stopped().statement, "st-s"); assert.ok(s.storage.m.has(MARK_PREFIX + "Demo.m"));
  }
});

test("P2 apply: an unreadable stopped place is byte-identical afterwards, counted in skipped.stopped, and the rest of the plan is written", () => {
  for (const [shape, raw] of Object.entries(STOPPED_BAD)) {
    const s = mk(); s.storage.m.set(STOPPED_KEY, raw);
    const r = AP(s, MODEL());
    assert.equal(s.storage.m.get(STOPPED_KEY), raw, shape); assert.deepEqual(r.skipped, { ...SKIP0, stopped: 1 }, shape);
    assert.deepEqual(r.written, { ...WRITTEN0, marks: 1, opened: 1 }, shape); assert.equal(s.desk.recent()[0].statement, "st-o");
  }
});

test("P2 apply: both unreadable at once are both left, both counted, and an offset-dated stopped place is not replaced by an older one (issue 400)", () => {
  const s = mk(); s.storage.m.set(RECENT_KEY, RECENT_BAD["one time has an offset"]); s.storage.m.set(STOPPED_KEY, STOPPED_BAD["the time has an offset"]);
  const older = M({ stopped: { v: 1, star: "Demo.s", step: null, at: EARLY } });
  const r = AP(s, older); assert.equal(s.storage.m.get(STOPPED_KEY), STOPPED_BAD["the time has an offset"]); assert.equal(r.skipped.stopped, 1); assert.deepEqual(r.written, WRITTEN0);
  const r2 = AP(s, MODEL()); assert.equal(s.storage.m.get(RECENT_KEY), RECENT_BAD["one time has an offset"]); assert.equal(s.storage.m.get(STOPPED_KEY), STOPPED_BAD["the time has an offset"]);
  assert.deepEqual(r2.skipped, { ...SKIP0, opened: 1, stopped: 1 }); assert.deepEqual(r2.written, { ...WRITTEN0, marks: 1 });
});

test("P2 a part is counted only when the model carries something for it; keptNewer and notPlaced are not touched by a skipped part", () => {
  const s = mk(); s.storage.m.set(RECENT_KEY, RECENT_BAD["wrong type"]); s.storage.m.set(STOPPED_KEY, STOPPED_BAD["wrong type"]);
  const r = AP(s, M({ marks: [mark("Demo.m")] })); assert.deepEqual(r.skipped, SKIP0);
  const r2 = AP(s, M({ opened: [{ star: "Other.x", last: LATER }], stopped: { v: 1, star: "Other.y", step: null, at: LATER } }));
  assert.deepEqual(r2.skipped, { ...SKIP0, opened: 1, stopped: 1 }); assert.deepEqual(r2.notPlaced, { opened: 0, openedDuplicates: 0, openedPastLimit: 0, stopped: 0 }); assert.deepEqual(r2.keptNewer, { marks: 0, bookmarks: 0, notes: 0, opened: 0, stopped: 0 });
});

test("P3 the room probe is sized for what is written: a store with room for exactly the other writes still loads", () => {
  const model = MODEL();
  const trial = mk(); trial.storage.m.set(RECENT_KEY, RECENT_BAD["wrong type"]); trial.storage.m.set(STOPPED_KEY, STOPPED_BAD["wrong type"]);
  const probed = AP(trial, model).probed; assert.ok(probed > 0);
  const s = mk(); s.storage.m.set(RECENT_KEY, RECENT_BAD["wrong type"]); s.storage.m.set(STOPPED_KEY, STOPPED_BAD["wrong type"]);
  s.storage.limit = s.storage.size() + PROBE_KEY_LEN + probed;
  const r = AP(s, model); assert.equal(r.probed, probed); assert.deepEqual(r.written, { ...WRITTEN0, marks: 1 });
  const big = mk(); big.storage.m.set(RECENT_KEY, RECENT_BAD["wrong type"]); big.storage.m.set(STOPPED_KEY, STOPPED_BAD["wrong type"]);
  big.storage.limit = big.storage.size() + PROBE_KEY_LEN + probed - 1;
  assert.equal(big.store.apply(model).ok, false, "one byte less than the written parts need is refused");
});

test("P4 a failing put of another part reports as before, and the skipped parts stay as they were", () => {
  const s = mk(); s.storage.m.set(RECENT_KEY, RECENT_BAD["wrong type"]); s.storage.limit = s.storage.size() + 5;
  const r = s.store.apply(MODEL()); assert.equal(r.ok, false); assert.equal(s.storage.m.get(RECENT_KEY), RECENT_BAD["wrong type"]);
});

test("P5 controls: a readable list or place and an absent key are written as before, with nothing skipped", () => {
  const absent = mk(); let r = AP(absent, MODEL()); assert.deepEqual(r.skipped, SKIP0); assert.deepEqual(r.written, { ...WRITTEN0, marks: 1, opened: 1, stopped: 1 });
  const ok = mk(); ok.storage.m.set(RECENT_KEY, JSON.stringify([entry("st-a")])); ok.storage.m.set(STOPPED_KEY, JSON.stringify(stoppedVal()));
  r = AP(ok, MODEL()); assert.deepEqual(r.skipped, SKIP0); assert.deepEqual(r.written, { ...WRITTEN0, marks: 1, opened: 1, stopped: 1 });
  assert.deepEqual(ok.desk.recent().map((e) => e.statement), ["st-o", "st-a"]); assert.equal(ok.desk.stopped().at, LATER);
});

test("P5 after the value is repaired by hand the load writes it", () => {
  const s = mk(); s.storage.m.set(RECENT_KEY, RECENT_BAD["one time has an offset"]); s.storage.m.set(STOPPED_KEY, STOPPED_BAD["the time has an offset"]);
  AP(s, MODEL());
  s.storage.m.set(RECENT_KEY, JSON.stringify([entry("st-a")])); s.storage.m.set(STOPPED_KEY, JSON.stringify(stoppedVal()));
  const r = AP(s, MODEL()); assert.deepEqual(r.skipped, SKIP0); assert.equal(r.written.opened, 1); assert.equal(r.written.stopped, 1);
});

/* a value that turns unreadable AFTER apply planned and BEFORE it writes that part (another tab, a later build): the put refuses, and apply STOPS there:
   ok false, code "unreadable", saved = what was written before, notSaved = that part and every later one (a readable part behind it is not written: as for any failed put); the corrupted bytes stay. */
class FlipStore extends Store {
  constructor() { super(); this.afterKey = null; this.flipKey = null; this.flipTo = null; }
  setItem(k, v) { super.setItem(k, v); if (k === this.afterKey) this.m.set(this.flipKey, this.flipTo); }
}
test("P6 a recent list that turns unreadable between planning and its write: ok false, code unreadable, saved and notSaved say where it stopped, the bytes stay, the later part is not written", () => {
  const st = new FlipStore(); const s = mk(st); st.m.set(RECENT_KEY, JSON.stringify([entry("st-a")]));
  st.afterKey = MARK_PREFIX + "Demo.m"; st.flipKey = RECENT_KEY; st.flipTo = RECENT_BAD["one time has an offset"];
  const r = s.store.apply(MODEL());
  assert.equal(r.ok, false); assert.equal(r.code, "unreadable");
  assert.deepEqual(r.saved, [MARK_PREFIX + "Demo.m"]); assert.deepEqual(r.notSaved, [RECENT_KEY, STOPPED_KEY]);
  assert.equal(st.m.get(RECENT_KEY), RECENT_BAD["one time has an offset"]); assert.equal(st.m.has(STOPPED_KEY), false, "the stopped place behind it is not written");
});

test("P6 a stopped place that turns unreadable between planning and its write: the same, with the recent list already saved", () => {
  const st = new FlipStore(); const s = mk(st); st.m.set(STOPPED_KEY, JSON.stringify(stoppedVal()));
  st.afterKey = RECENT_KEY; st.flipKey = STOPPED_KEY; st.flipTo = STOPPED_BAD["the time has an offset"];
  const r = s.store.apply(MODEL());
  assert.equal(r.ok, false); assert.equal(r.code, "unreadable");
  assert.deepEqual(r.saved, [MARK_PREFIX + "Demo.m", RECENT_KEY]); assert.deepEqual(r.notSaved, [STOPPED_KEY]);
  assert.equal(st.m.get(STOPPED_KEY), STOPPED_BAD["the time has an offset"]);
});
