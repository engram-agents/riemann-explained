/* profilestore.js, PART D2: the bridge between the browser store (marks, bookmarks, notes, recent, stopped) and the profile model of profile.js. Written BEFORE the code (contract-first).
   Stacked on D1 (the put-APIs) and on parts A, B, C. Rulings: Ariadne 43492 (split), 43496 (A: recent and stopped keep their shapes; the page's own maps are PASSED IN; an unmapped item is COUNTED, never thrown, and stays in the store),
   43522 (plan, then probe the room, then apply; the browser-limit words; the probe cleans up on every path).
   CONTRACT
     createProfileStore({ storage, maps }) -> { toModel(), apply(model) }.   storage = a Storage-like object; maps = { nameOf(statementId) -> Lean name | null, idOf(name) -> statementId | null, hashOf({lang,key}) -> hash12 | null,
       refOf(statementId, hash12) -> {lang,key} | null, anchorOf(name, hash12 | null) -> a full anchor {statement, pin, step} | null } (the page's own functions; this module never builds them). A missing or non-function map is TypeError. Never throws otherwise.
     SB1  toModel() -> { ok:true, model, report } or { ok:false, code, message }. model has the shape readProfile gives (sections marks, notes, bookmarks, opened, stopped (null when none), settings {v:1, values:{}}; kept; proof; unreadable []), and writeProfile(model) is ok.
          marks: one item per stored readable mark { star, step (hash12 or null), mark, updated }, the store's word "unsure" is the profile's "not sure"; the address star~hash12 splits at "~". bookmarks { star, added } from { at, created }. notes: the stored records as they are.
          opened: each stored recent entry { statement, step, at } whose statement nameOf knows becomes { star: nameOf(statement), last: at } (newest first, at most 20); one that nameOf does not know is COUNTED in report.notPlaced.opened, not thrown and not dropped silently.
          stopped: the stored place becomes { v:1, star: nameOf(statement), step: first 12 hex of anchor.step.text_sha256 or null, at }; when nameOf does not know the statement it is null in the model and counted in report.notPlaced.stopped.
          kept sections and the proof pin: read from the ONE key rdesk.v1.profile.kept (JSON { v:1, proof, kept:[{name, reason, raw}] }); none stored = no kept entries, proof null. An unreadable record there = report.unreadable.kept 1 and no kept entries.
          report.unreadable = { marks, bookmarks, notes, kept }: the counts of stored records that cannot be read (never listed, never changed); for kept, also the entries and the proof that are held back (profilestore_kept.test.mjs).
     SB2  apply(model) -> { ok:true, written, notPlaced, probed } or { ok:false, code, message, saved, notSaved }. NOTHING IS DELETED: a stored item absent from the model stays. First the model must be one writeProfile accepts, else code "bad-model" with nothing touched.
          Then PLAN: for each part the puts that would change storage (a put of what is already stored is not in the plan). Then PROBE: when the plan needs more characters than it frees, one scratch key rdesk.v1.profile.probe is written with that many characters and removed; a refused probe is { ok:false, code:"too-big-for-this-browser" } and no real key was touched; the probe key does not exist afterwards on ANY path, including a probe write that throws after storing.
          Then APPLY through the D1 puts and the kept key, in this order: marks, bookmarks, notes, opened, stopped, kept. A put that fails stops the apply: { ok:false, code: the put's code, saved: the storage KEYS written so far, notSaved: the keys still to write }. written = { marks, bookmarks, notes, opened, stopped, kept } counts of keys actually changed.
          marks and bookmarks are put with the GIVEN times ("not sure" becomes "unsure"); notes as given. opened: each model item whose star idOf knows becomes a recent entry { statement: idOf(star), step: the stored entry's step for that statement when it has the same time, else null, at: last }; the stored entries that nothing in the model maps to are kept; the list is newest first, cut to 20. An item idOf does not know is counted in notPlaced.opened and is not written.
          stopped: a model stopped whose star anchorOf knows becomes putStopped(anchor with at); one it does not know is counted in notPlaced.stopped; a null model stopped leaves the stored place as it is.
          kept: with no stored record, the model's kept entries and proof are written to rdesk.v1.profile.kept; a stored record only grows (profilestore_kept.test.mjs). Either is one verified write (the previous bytes come back if it does not stick); an unreadable stored record there makes apply refuse BEFORE anything is written: code "unreadable-kept".
     SB3  apply twice with the same model writes nothing the second time (storage.writes unchanged, written all 0).
     SB4  END TO END: toModel of store A, mergeProfile with a profile file B, apply the merge, toModel again: its sections equal the merge's sections (for the items it can place).
     SB5  hygiene: imports only ./marks.js, ./privatenotes.js, ./profile.js; no innerHTML, outerHTML, document, window, fetch, eval, Function(, location, href. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as ps from "../profilestore.js";
import { readProfile, writeProfile } from "../profile.js";
import { mergeProfile } from "../profilemerge.js";
import { createMarks, MARK_PREFIX, BM_PREFIX } from "../marks.js";
import { createDesk, NOTE_PREFIX, RECENT_KEY, STOPPED_KEY } from "../privatenotes.js";

const { createProfileStore } = ps;
const KEPT_KEY = "rdesk.v1.profile.kept", PROBE_KEY = "rdesk.v1.profile.probe";
const T0 = "2026-11-29T10:00:00.000Z", T1 = "2026-11-29T11:00:00.000Z", T2 = "2026-11-29T12:00:00.000Z", T3 = "2026-11-29T13:00:00.000Z";
const H12 = "0123456789ab", H12b = "ba9876543210", ID = (n) => String(n).padStart(32, "0");
class Store {
  constructor(limit = Infinity) { this.m = new Map(); this.writes = 0; this.limit = limit; this.failWith = null; this.failWriteAfter = Infinity; this.storeThenThrow = null; this.readFailOnce = false; this.lastSet = null; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { if (this.readFailOnce && this.writes >= 1 && k === MARK_PREFIX + "Name.b") { this.readFailOnce = false; throw Object.assign(new Error("denied"), { name: "SecurityError", code: 18 }); }
    return this.m.has(k) ? this.m.get(k) : null; }
  size() { let n = 0; for (const [k, v] of this.m) n += k.length + v.length; return n; }
  setItem(k, v) {
    v = String(v);
    if (this.writes >= this.failWriteAfter) throw this.failWith || quota();
    const had = this.m.get(k); const next = this.size() - (had === undefined ? 0 : k.length + had.length) + k.length + v.length;
    if (next > this.limit) { if (this.storeThenThrow === k) this.m.set(k, v); throw quota(); }
    this.writes += 1; this.lastSet = k; this.m.set(k, v);
  }
  removeItem(k) { this.m.delete(k); }
  snapshot() { return JSON.stringify([...this.m.entries()]); }
}
const quota = () => Object.assign(new Error("quota"), { name: "QuotaExceededError" });
/* the page's own maps (made up): statement id "st-x" <-> Lean name "Name.x"; step key "2" <-> H12, "4" <-> H12b */
const maps = {
  nameOf: (id) => (typeof id === "string" && id.startsWith("st-") ? "Name." + id.slice(3) : null),
  idOf: (name) => (typeof name === "string" && name.startsWith("Name.") ? "st-" + name.slice(5) : null),
  hashOf: (ref) => (ref && ref.key === "2" ? H12 : ref && ref.key === "4" ? H12b : null),
  refOf: (id, hash) => (hash === H12 ? { lang: "en", key: "2" } : hash === H12b ? { lang: "en", key: "4" } : null),
  anchorOf: (name, hash) => { const id = maps.idOf(name); if (!id) return null; return { statement: id, pin: "pin1", step: hash ? { lang: "en", key: hash === H12 ? "2" : "4", text_sha256: hash.padEnd(64, "0"), first_words: "w" } : null }; },
};
let tick = 0;
const clock = () => new Date(Date.UTC(2026, 10, 29, 9, 0, 0) + 1000 * ++tick).toISOString();
const mk = (opts = {}) => { const storage = opts.storage || new Store(opts.limit); return { storage, store: createProfileStore({ storage, maps: opts.maps || maps }), marks: createMarks({ storage, now: clock }), desk: createDesk({ storage, now: clock }) }; };
const note = (n, text = "hello", updated = T1) => ({ v: 1, id: ID(n), created: T0, updated, anchor: { statement: "st-a", pin: "pin1", step: null }, text });
/* a model through the reader, as a merge or a file would give it */
function M({ marks = [], notes = [], bookmarks = [], opened = [], stopped = null, kept = {}, proof } = {}) {
  const sections = { marks: { v: 1, items: marks }, notes: { v: 1, items: notes }, bookmarks: { v: 1, items: bookmarks }, opened: { v: 1, items: opened }, settings: { v: 1, values: {} }, ...kept };
  if (stopped) sections.stopped = stopped;
  const r = readProfile(JSON.stringify({ format: "rdesk-profile", v: 1, saved: T0, ...(proof ? { proof } : {}), sections })); assert.equal(r.ok, true, r.ok ? "" : r.code + " " + (r.section || "")); return r.profile;
}
const mark = (star, word = "followed", updated = T1, step = null) => ({ star, step, mark: word, updated });
const bm = (star, added = T1) => ({ star, added });
const op = (star, last = T1) => ({ star, last });
const TM = async (s) => { const r = s.store.toModel(); assert.equal(r.ok, true, r.ok ? "" : r.code); return r; };
const AP = (s, model) => { const r = s.store.apply(model); assert.equal(r.ok, true, r.ok ? "" : r.code + ": " + r.message); return r; };

test("SB0 exports createProfileStore only; a missing or non-function map is a TypeError; a store with no storage answers storage-unavailable without throwing", () => {
  assert.deepEqual(Object.keys(ps).sort(), ["createProfileStore"]);
  for (const k of Object.keys(maps)) { const bad = { ...maps, [k]: undefined }; assert.throws(() => createProfileStore({ storage: new Store(), maps: bad }), TypeError, k); const bad2 = { ...maps, [k]: "x" }; assert.throws(() => createProfileStore({ storage: new Store(), maps: bad2 }), TypeError, k); }
  assert.throws(() => createProfileStore({ storage: new Store() }), TypeError); assert.throws(() => createProfileStore(), TypeError);
  const none = createProfileStore({ storage: null, maps }); assert.equal(none.toModel().ok, false); assert.equal(none.toModel().code, "storage-unavailable"); assert.equal(none.apply(M({})).code, "storage-unavailable");
});

test("SB1a toModel: marks (unsure is 'not sure', a step address splits at '~'), bookmarks, notes as stored; an empty store gives empty sections and a model writeProfile accepts", async () => {
  const empty = await TM(mk()); assert.deepEqual(empty.model.sections.marks.items, []); assert.equal(empty.model.sections.stopped, null); assert.deepEqual(empty.model.kept, []); assert.equal(empty.model.proof, null);
  assert.equal(writeProfile(empty.model, { saved: T3 }).ok, true);
  const s = mk(); s.marks.putMark("Name.a", "followed", T1); s.marks.putMark("Name.b", "unsure", T2); s.marks.putMark("Name.b~" + H12, "objected", T3); s.marks.putBookmark("Name.a", T0); s.desk.putNote(note(5, "n5"));
  const r = await TM(s); const m = r.model.sections;
  assert.deepEqual(m.marks.items.map((x) => [x.star, x.step, x.mark, x.updated]).sort(), [["Name.a", null, "followed", T1], ["Name.b", H12, "objected", T3], ["Name.b", null, "not sure", T2]].sort());
  assert.deepEqual(m.bookmarks.items, [bm("Name.a", T0)]); assert.deepEqual(m.notes.items, [note(5, "n5")]);
  assert.equal(writeProfile(r.model, { saved: T3 }).ok, true); assert.deepEqual(r.report.unreadable, { marks: 0, bookmarks: 0, notes: 0, kept: 0, unplacedSkyMarks: 0, opened: 0, stopped: 0 });
});

test("SB1b toModel counts unreadable stored records and never lists or changes them", async () => {
  const s = mk(); s.marks.putMark("Name.a", "followed", T1); s.storage.m.set(MARK_PREFIX + "Name.bad", "{nope"); s.storage.m.set(BM_PREFIX + "Name.bad", "{nope"); s.storage.m.set(NOTE_PREFIX + ID(9), "{nope");
  const before = s.storage.snapshot(); const r = await TM(s);
  assert.deepEqual(r.report.unreadable, { marks: 1, bookmarks: 1, notes: 1, kept: 0, unplacedSkyMarks: 0, opened: 0, stopped: 0 }); assert.equal(r.model.sections.marks.items.length, 1); assert.equal(s.storage.snapshot(), before);
});

test("SB1c opened and stopped go through the page's maps; an item the map does not know is COUNTED, not thrown and not dropped silently (and stays in the store)", async () => {
  const s = mk(); s.desk.putRecent([{ statement: "st-a", step: null, at: T3 }, { statement: "zz-unknown", step: null, at: T2 }, { statement: "st-b", step: { lang: "en", key: "2" }, at: T1 }]);
  s.desk.putStopped({ statement: "st-a", pin: "pin1", step: { lang: "en", key: "2", text_sha256: H12 + "0".repeat(52), first_words: "w" }, at: T2 });
  const r = await TM(s); assert.deepEqual(r.model.sections.opened.items, [op("Name.a", T3), op("Name.b", T1)]);
  assert.deepEqual(r.model.sections.stopped, { v: 1, star: "Name.a", step: H12, at: T2 }); assert.deepEqual(r.report.notPlaced, { opened: 1, openedDuplicates: 0, openedPastLimit: 0, stopped: 0 });
  assert.equal(s.desk.recent().length, 3, "the unmapped entry is still in the store");
  const s2 = mk(); s2.desk.putStopped({ statement: "zz-unknown", pin: "p", step: null, at: T1 }); const r2 = await TM(s2);
  assert.equal(r2.model.sections.stopped, null); assert.deepEqual(r2.report.notPlaced, { opened: 0, openedDuplicates: 0, openedPastLimit: 0, stopped: 1 }); assert.notEqual(s2.storage.getItem(STOPPED_KEY), null);
  const throwing = mk({ maps: { ...maps, nameOf: () => { throw new Error("boom"); } } }); throwing.desk.putRecent([{ statement: "st-a", step: null, at: T1 }]);
  const r3 = throwing.store.toModel(); assert.equal(r3.ok, true, "a throwing map does not throw out of toModel"); assert.equal(r3.report.notPlaced.opened, 1);
});

test("SB1d kept sections and the proof pin come from the one key rdesk.v1.profile.kept; an unreadable record there is counted and gives no kept entries", async () => {
  const s = mk(); s.storage.m.set(KEPT_KEY, JSON.stringify({ v: 1, proof: { repo: "lsernau/grh-lean", commit: "abc" }, kept: [{ name: "zz_new", reason: "unknown", raw: '{"a":1}' }] }));
  const r = await TM(s); assert.deepEqual(r.model.proof, { repo: "lsernau/grh-lean", commit: "abc" }); assert.deepEqual(r.model.kept.map((k) => [k.name, k.reason, k.raw, k.bytes]), [["zz_new", "unknown", '{"a":1}', 7]]);
  assert.equal(writeProfile(r.model, { saved: T3 }).ok, true);
  for (const bad of ["{nope", JSON.stringify({ v: 2, kept: [] }), JSON.stringify({ v: 1, kept: [{ name: "x" }] }), JSON.stringify({ v: 1, kept: [{ name: "zz_x", reason: "unknown", raw: "{bad" }] }), "5"]) {
    const t = mk(); t.storage.m.set(KEPT_KEY, bad); const q = await TM(t); assert.equal(q.report.unreadable.kept, 1, bad); assert.deepEqual(q.model.kept, []); assert.equal(t.storage.getItem(KEPT_KEY), bad, "left as it is");
  }
});

test("SB2a apply writes marks and bookmarks with the GIVEN times ('not sure' becomes 'unsure'), notes as given, and deletes nothing: an item the model does not hold stays", async () => {
  const s = mk(); s.marks.putMark("Name.keep", "followed", T0); s.desk.putNote(note(1, "only in the store"));
  const model = M({ marks: [mark("Name.a", "not sure", T2), mark("Name.a", "objected", T3, H12)], bookmarks: [bm("Name.a", T1)], notes: [note(5, "from the file", T2)] });
  const r = AP(s, model);
  assert.deepEqual(s.marks.listMarks().marks.map((x) => [x.address, x.state, x.updated]).sort(), [["Name.a", "unsure", T2], ["Name.a~" + H12, "objected", T3], ["Name.keep", "followed", T0]].sort());
  assert.deepEqual(s.marks.listBookmarks().bookmarks.map((x) => [x.address, x.created]), [["Name.a", T1]]);
  assert.equal(s.desk.getNote(ID(5)).text, "from the file"); assert.equal(s.desk.getNote(ID(5)).updated, T2); assert.equal(s.desk.getNote(ID(1)).text, "only in the store");
  assert.deepEqual(r.written, { marks: 2, bookmarks: 1, notes: 1, opened: 0, stopped: 0, kept: 0, unplacedSkyMarks: 0 }); assert.deepEqual(r.notPlaced, { opened: 0, openedDuplicates: 0, openedPastLimit: 0, stopped: 0 });
});

test("SB2b apply opened and stopped through the maps: a mapped item is stored (newest first, at most 20), the stored entries nothing maps to are kept, an unknown name is counted and not written, a null stopped leaves the stored place", async () => {
  const s = mk(); s.desk.putRecent([{ statement: "zz-unknown", step: null, at: T1 }, { statement: "st-b", step: { lang: "en", key: "4" }, at: T2 }]); s.desk.putStopped({ statement: "st-b", pin: "p", step: null, at: T1 });
  const model = M({ opened: [op("Name.a", T3), op("Name.b", T2), op("Other.q", T0)], stopped: null });
  const r = AP(s, model);
  assert.deepEqual(s.desk.recent().map((e) => [e.statement, e.at]), [["st-a", T3], ["st-b", T2], ["zz-unknown", T1]]);
  assert.deepEqual(s.desk.recent().find((e) => e.statement === "st-b").step, { lang: "en", key: "4" }, "the stored step is kept when the time is the same");
  assert.deepEqual(r.notPlaced, { opened: 1, openedDuplicates: 0, openedPastLimit: 0, stopped: 0 }); assert.equal(s.desk.stopped().statement, "st-b", "a null stopped leaves the stored place");
  const many = M({ opened: Array.from({ length: 20 }, (_, i) => op("Name.n" + String(i).padStart(2, "0"), new Date(Date.parse(T0) + i * 1000).toISOString())) });
  const t = mk(); t.desk.putRecent([{ statement: "zz-old", step: null, at: "2020-01-01T00:00:00.000Z" }]); AP(t, many); assert.equal(t.desk.recent().length, 20); assert.ok(!t.desk.recent().some((e) => e.statement === "zz-old"), "the oldest falls off the cut");
  const u = mk(); AP(u, M({ stopped: { v: 1, star: "Name.a", step: H12, at: T2 } })); assert.deepEqual([u.desk.stopped().statement, u.desk.stopped().at, u.desk.stopped().step.key], ["st-a", T2, "2"]);
  const v = mk(); const rv = AP(v, M({ stopped: { v: 1, star: "Other.q", step: null, at: T2 } })); assert.equal(v.desk.stopped(), null); assert.equal(rv.notPlaced.stopped, 1);
});

test("SB2c apply writes the kept sections and the proof pin as ONE record under rdesk.v1.profile.kept; an unreadable stored record there refuses the whole apply before anything is written", async () => {
  const s = mk(); const model = M({ marks: [mark("Name.a")], kept: { zz_new: { a: [1, 2] } }, proof: { repo: "lsernau/grh-lean", commit: "abc" } });
  const r = AP(s, model); assert.equal(r.written.kept, 1);
  assert.deepEqual(JSON.parse(s.storage.getItem(KEPT_KEY)), { v: 1, proof: { repo: "lsernau/grh-lean", commit: "abc" }, kept: [{ name: "zz_new", reason: "unknown", raw: model.kept[0].raw }] });
  const back = await TM(s); assert.deepEqual(back.model.kept.map((k) => [k.name, k.raw]), [[model.kept[0].name, model.kept[0].raw]]); assert.deepEqual(back.model.proof, { repo: "lsernau/grh-lean", commit: "abc" });
  const t = mk(); t.storage.m.set(KEPT_KEY, "{nope"); const before = t.storage.snapshot(); const x = t.store.apply(model);
  assert.equal(x.ok, false); assert.equal(x.code, "unreadable-kept"); assert.equal(t.storage.snapshot(), before); assert.equal(t.storage.writes, 0);
});

/* Ariadne 43659 (PR 290 review): an unreadable stored kept key blocks only a plan that would WRITE kept; it is never overwritten; and it is said, not hidden. */
test("SB12 an unreadable stored kept key does not block a profile that has no kept sections and no proof: it applies, the key's bytes are unchanged, and the result says the key was left as it is", async () => {
  const s = mk(); s.storage.m.set(KEPT_KEY, "{nope");
  const r = AP(s, M({ marks: [mark("Name.a")], notes: [note(5)] }));
  assert.equal(r.written.marks, 1); assert.equal(r.written.notes, 1); assert.equal(s.storage.getItem(KEPT_KEY), "{nope"); assert.equal(r.keptUnreadable, true);
  const clean = mk(); assert.equal(AP(clean, M({ marks: [mark("Name.a")] })).keptUnreadable, false);
});

test("SB13 an unreadable stored kept key with a profile that WOULD write kept (a kept section, or only the proof pin) refuses, writes nothing, and leaves the key's bytes as they were", async () => {
  for (const model of [M({ marks: [mark("Name.a")], kept: { zz_new: [1] } }), M({ marks: [mark("Name.a")], proof: { repo: "r", commit: "c" } })]) {
    const s = mk(); s.storage.m.set(KEPT_KEY, "{nope"); const before = s.storage.snapshot(); const r = s.store.apply(model);
    assert.equal(r.ok, false); assert.equal(r.code, "unreadable-kept"); assert.equal(s.storage.snapshot(), before); assert.equal(s.storage.writes, 0);
  }
});

test("SB14 the opened items nothing places are counted in three parts: unmatched, the same item twice, and past the 20 limit (Ariadne 43659): one of each gives 1/1/1, in toModel and in apply", async () => {
  const names = Array.from({ length: 20 }, (_, i) => "Name.n" + i);
  /* toModel: a stored list with one unmatched entry, one duplicate, 20 placed ones and one more (the 21st placed item) */
  const s = mk(); const base = Date.UTC(2026, 10, 29, 8, 0, 0); const at = (i) => new Date(base - i * 1000).toISOString();
  const raw = [{ statement: "zz-unknown", step: null, at: at(0) }, { statement: "st-n0", step: null, at: at(1) }, { statement: "st-n0", step: null, at: at(2) },
    ...names.slice(1).map((n, i) => ({ statement: "st-" + n.slice(5), step: null, at: at(3 + i) })), { statement: "st-extra", step: null, at: at(40) }];
  s.storage.m.set(RECENT_KEY, JSON.stringify(raw));
  const r = s.store.toModel(); assert.equal(r.ok, true);
  assert.deepEqual([r.report.notPlaced.opened, r.report.notPlaced.openedDuplicates, r.report.notPlaced.openedPastLimit], [1, 1, 1], JSON.stringify(r.report.notPlaced));
  /* apply: 18 distinct placed items, one that maps to the same statement as n0 (a duplicate), one the map does not know, and 3 stored entries the model does not hold: 21 entries, 20 kept */
  const dupMaps = { ...maps, idOf: (n) => (n === "Name.dup" ? "st-n0" : maps.idOf(n)) };
  const a = mk({ maps: dupMaps }); a.desk.putRecent([{ statement: "st-o1", step: null, at: at(60) }, { statement: "st-o2", step: null, at: at(61) }, { statement: "st-o3", step: null, at: at(62) }]);
  const items = [...names.slice(0, 18).map((n, i) => op(n, at(i + 1))), op("Name.dup", at(30)), op("Nope.x", at(31))];
  const x = a.store.apply(M({ opened: items })); assert.equal(x.ok, true, JSON.stringify(x));
  assert.deepEqual([x.notPlaced.opened, x.notPlaced.openedDuplicates, x.notPlaced.openedPastLimit], [1, 1, 1], JSON.stringify(x.notPlaced));
});

test("SB2d the kept record is a verified write with an undo: a refusing store is storage-unavailable, quota is storage-full, a write that does not stick is not-saved and the OLD bytes come back (the key is dropped when there were none or the undo is damaged); the keys saved before it are named", async () => {
  const model = M({ marks: [mark("Name.a")], kept: { zz_new: { a: 1 } }, proof: { repo: "r", commit: "c" } });
  { const s = mk(); const real = s.storage.setItem.bind(s.storage); s.storage.setItem = (k, v) => { if (k === KEPT_KEY) throw quota(); return real(k, v); };
    const r = s.store.apply(model); assert.equal(r.ok, false); assert.equal(r.code, "storage-full"); assert.deepEqual(r.saved, [MARK_PREFIX + "Name.a"]); assert.deepEqual(r.notSaved, [KEPT_KEY]); }
  { const s = mk(); const real = s.storage.setItem.bind(s.storage); s.storage.setItem = (k, v) => { if (k === KEPT_KEY) throw new Error("denied"); return real(k, v); };
    assert.equal(s.store.apply(model).code, "storage-unavailable"); }
  { const s = mk(); const real = s.storage.setItem.bind(s.storage); s.storage.setItem = (k, v) => real(k, k === KEPT_KEY ? String(v).slice(0, 10) : v);
    const r = s.store.apply(model); assert.equal(r.code, "not-saved"); assert.equal(s.storage.m.has(KEPT_KEY), false, "no bytes nobody can read"); }
  { const s = mk(); AP(s, M({ kept: { zz_old: { a: 1 } } })); const keep = s.storage.getItem(KEPT_KEY); const real = s.storage.setItem.bind(s.storage); let once = 0;
    s.storage.setItem = (k, v) => real(k, k === KEPT_KEY && once++ === 0 ? String(v).slice(0, 10) : v);
    assert.equal(s.store.apply(M({ kept: { zz_other: { b: 2 } } })).code, "not-saved"); assert.equal(s.storage.getItem(KEPT_KEY), keep, "the old record is back"); }
  { const s = mk(); AP(s, M({ kept: { zz_old: { a: 1 } } })); const keep = s.storage.getItem(KEPT_KEY); const real = s.storage.setItem.bind(s.storage);
    s.storage.setItem = (k, v) => real(k, k === KEPT_KEY ? String(v).slice(0, 10) : v);   /* the undo is damaged too */
    assert.equal(s.store.apply(M({ kept: { zz_other: { b: 2 } } })).code, "not-saved"); assert.equal(s.storage.m.has(KEPT_KEY), false, "a damaged undo ends in no key"); assert.notEqual(keep, null); }
});

test("SB2e opened: a stored entry nothing maps to that is NEWER than the mapped ones sorts above them (newest first over the whole list)", async () => {
  const s = mk(); s.desk.putRecent([{ statement: "zz-unknown", step: null, at: T3 }]);
  AP(s, M({ opened: [op("Name.a", T1), op("Name.b", T2)] }));
  assert.deepEqual(s.desk.recent().map((e) => [e.statement, e.at]), [["zz-unknown", T3], ["st-b", T2], ["st-a", T1]]);
});

test("SB2f a stored record that cannot be read, at a key the model wants to write, is SKIPPED and counted (skipped.marks, skipped.bookmarks, skipped.notes): its bytes are never touched and the rest of the model is written", async () => {
  const s = mk(); s.storage.m.set(MARK_PREFIX + "Name.a", "{nope"); s.storage.m.set(BM_PREFIX + "Name.a", "{nope"); s.storage.m.set(NOTE_PREFIX + ID(5), "{nope");
  const model = M({ marks: [mark("Name.a"), mark("Name.b")], bookmarks: [bm("Name.a"), bm("Name.b")], notes: [note(5), note(6)] });
  const r = s.store.apply(model); assert.equal(r.ok, true, r.ok ? "" : r.code);
  assert.deepEqual(r.skipped, { marks: 1, bookmarks: 1, notes: 1, opened: 0, stopped: 0 }); assert.deepEqual(r.written, { marks: 1, bookmarks: 1, notes: 1, opened: 0, stopped: 0, kept: 0, unplacedSkyMarks: 0 });
  for (const k of [MARK_PREFIX + "Name.a", BM_PREFIX + "Name.a", NOTE_PREFIX + ID(5)]) assert.equal(s.storage.getItem(k), "{nope", k);
  assert.ok(s.storage.m.has(MARK_PREFIX + "Name.b") && s.storage.m.has(BM_PREFIX + "Name.b") && s.storage.m.has(NOTE_PREFIX + ID(6)));
  const clean = AP(mk(), M({ marks: [mark("Name.a")] })); assert.deepEqual(clean.skipped, { marks: 0, bookmarks: 0, notes: 0, opened: 0, stopped: 0 });
});

test("SB3 apply twice with the same model: the second time writes nothing at all", async () => {
  const s = mk(); const model = M({ marks: [mark("Name.a", "followed", T1), mark("Name.a", "objected", T2, H12)], bookmarks: [bm("Name.a")], notes: [note(5)], opened: [op("Name.a", T2)], stopped: { v: 1, star: "Name.a", step: null, at: T1 }, kept: { zz_k: [1] }, proof: { repo: "r", commit: "c" } });
  const first = AP(s, model); assert.ok(first.written.marks === 2 && first.written.kept === 1 && first.written.opened === 1 && first.written.stopped === 1);
  const w = s.storage.writes, snap = s.storage.snapshot(); const second = AP(s, model);
  assert.equal(s.storage.writes, w, "no write"); assert.equal(s.storage.snapshot(), snap); assert.deepEqual(second.written, { marks: 0, bookmarks: 0, notes: 0, opened: 0, stopped: 0, kept: 0, unplacedSkyMarks: 0 });
});

test("SB4 a bad model (one writeProfile refuses) is bad-model before anything is touched, and so is a non-object", async () => {
  const s = mk(); const before = s.storage.snapshot();
  const bad = M({}); bad.sections.marks.items = [{ star: 5, step: null, mark: "followed", updated: T1 }];
  for (const m of [undefined, null, 5, "x", [], {}, bad]) { const r = s.store.apply(m); assert.equal(r.ok, false, JSON.stringify(m)); assert.equal(r.code, "bad-model"); }
  assert.equal(s.storage.snapshot(), before); assert.equal(s.storage.writes, 0);
});

test("SB5 the PROBE: when the plan needs more room than this browser has, apply answers too-big-for-this-browser, no real key is touched, and the probe key is gone; the probe is removed on EVERY path, even when its write throws after storing", async () => {
  const model = M({ notes: Array.from({ length: 6 }, (_, i) => note(10 + i, "x".repeat(10000))) });
  const need = 6 * 10000;
  { const s = mk({ limit: need - 20000 }); const before = s.storage.snapshot(); const r = s.store.apply(model);
    assert.equal(r.ok, false); assert.equal(r.code, "too-big-for-this-browser"); assert.ok(typeof r.message === "string" && r.message.length > 10);
    assert.equal(s.storage.snapshot(), before, "nothing real touched"); assert.equal(s.storage.m.has(PROBE_KEY), false); assert.equal(s.storage.writes, 0); }
  { const s = mk({ limit: need - 20000 }); s.storage.storeThenThrow = PROBE_KEY; const r = s.store.apply(model); assert.equal(r.code, "too-big-for-this-browser"); assert.equal(s.storage.m.has(PROBE_KEY), false, "a probe that stored and then threw is still removed"); }
  { const s = mk({ limit: need * 3 }); const r = AP(s, model); assert.equal(s.storage.m.has(PROBE_KEY), false, "removed after a good probe too"); assert.ok(r.probed >= need - 1000, "the probe asked for about what the plan needs"); assert.equal(s.desk.listNotes().notes.length, 6); }
  { const s = mk({ limit: need * 3 }); s.storage.failWith = new Error("denied"); s.storage.failWriteAfter = 0; const r = s.store.apply(model); assert.equal(r.ok, false); assert.equal(r.code, "storage-unavailable"); assert.equal(s.storage.m.has(PROBE_KEY), false); }
  { const s = mk(); AP(s, model); const r = AP(s, model); assert.equal(r.probed, 0, "nothing to add: no probe"); }
});

test("SB6 a put that fails after a good probe (another tab filled the store) stops the apply: saved and notSaved name the KEYS, and the keys saved are exactly what is stored", async () => {
  const model = M({ marks: [mark("Name.a"), mark("Name.b")], bookmarks: [bm("Name.a")], notes: [note(5), note(6)] });
  const s = mk(); const real = s.storage.setItem.bind(s.storage); let n = 0; s.storage.setItem = (k, v) => { if (k !== PROBE_KEY) { n += 1; if (n === 4) throw quota(); } return real(k, v); };   /* the 4th real write fails */
  const r = s.store.apply(model); assert.equal(r.ok, false); assert.equal(r.code, "storage-full");
  assert.deepEqual(r.saved, [MARK_PREFIX + "Name.a", MARK_PREFIX + "Name.b", BM_PREFIX + "Name.a"]);
  assert.deepEqual(r.notSaved, [NOTE_PREFIX + ID(5), NOTE_PREFIX + ID(6)]);
  for (const k of r.saved) assert.ok(s.storage.m.has(k), k); for (const k of r.notSaved) assert.equal(s.storage.m.has(k), false, k); assert.equal(s.storage.m.has(PROBE_KEY), false);
});

test("SB7 END TO END: a store, a profile file and the merge: apply the merge, read the store back, and the sections are the merge's", async () => {
  const a = mk(); a.marks.putMark("Name.a", "followed", T1); a.marks.putMark("Name.c", "objected", T1); a.desk.putNote(note(1, "mine", T1)); a.desk.putRecent([{ statement: "st-a", step: null, at: T1 }]); a.marks.putBookmark("Name.a", T0);
  const file = M({ marks: [mark("Name.a", "objected", T2), mark("Name.b", "not sure", T1)], notes: [note(1, "theirs", T2), note(2, "second", T0)], bookmarks: [bm("Name.b", T1)], opened: [op("Name.b", T3)], kept: { zz_k: [1] } });
  const cur = (await TM(a)).model; const merged = await mergeProfile(cur, file); assert.equal(merged.ok, true, merged.ok ? "" : merged.code);
  AP(a, merged.model); const after = (await TM(a)).model;
  const norm = (items, f) => items.map(f).sort();
  assert.deepEqual(norm(after.sections.marks.items, (x) => JSON.stringify([x.star, x.step, x.mark, x.updated])), norm(merged.model.sections.marks.items, (x) => JSON.stringify([x.star, x.step, x.mark, x.updated])));
  assert.deepEqual(norm(after.sections.notes.items, (x) => x.id + x.text), norm(merged.model.sections.notes.items, (x) => x.id + x.text));
  assert.deepEqual(norm(after.sections.bookmarks.items, (x) => x.star + x.added), norm(merged.model.sections.bookmarks.items, (x) => x.star + x.added));
  assert.deepEqual(after.sections.opened.items, merged.model.sections.opened.items); assert.deepEqual(after.kept.map((k) => [k.name, k.raw]), merged.model.kept.map((k) => [k.name, k.raw]));
  assert.equal(writeProfile(after, { saved: T3 }).ok, true);
});

test("SB8 hygiene: profilestore.js imports only marks.js, privatenotes.js and profile.js and holds no markup, link, network or global door", () => {
  const src = readFileSync(fileURLToPath(new URL("../profilestore.js", import.meta.url)), "utf8");
  const imports = [...src.matchAll(/^import .* from "([^"]+)";?$/gm)].map((m) => m[1]); for (const i of imports) assert.ok(["./marks.js", "./privatenotes.js", "./profile.js"].includes(i), i);
  for (const bad of ["innerHTML", "outerHTML", "insertAdjacentHTML", "srcdoc", "createElement", "href", "fetch(", "XMLHttpRequest", "eval(", "Function(", "document.", "window.", "localStorage", "location", "sessionStorage"]) assert.ok(!src.includes(bad), bad);
});

/* SB10/SB11 come from the reviewer round (PR 290): a read that fails BETWEEN two writes, and a model only the guard refuses. */
test("SB10 a read that fails between two writes is storage-unavailable and names what was saved and what was not, never bad-model", async () => {
  const s = mk(); s.storage.readFailOnce = true;
  const r = s.store.apply(M({ marks: [mark("Name.a", "followed", T1), mark("Name.b", "followed", T2)] }));
  assert.equal(r.ok, false); assert.equal(r.code, "storage-unavailable");
  assert.equal(r.saved.length, 1, "one key landed"); assert.equal(r.notSaved.length, 1, "one key did not"); assert.ok(s.storage.getItem(r.saved[0]) !== null, "the saved key is really there"); assert.equal(s.storage.getItem(r.notSaved[0]), null);
});

test("SB11 a model the stores take item by item but writeProfile refuses (two marks at one address) is bad-model with NOTHING written, even when the bad item is last", async () => {
  const s = mk(); const before = s.storage.snapshot();
  const m = M({ marks: [mark("Name.a", "followed", T1)] }); m.sections.marks.items = [mark("Name.a", "followed", T1), mark("Name.a", "objected", T2)];
  const r = s.store.apply(m); assert.equal(r.ok, false); assert.equal(r.code, "bad-model");
  assert.equal(s.storage.writes, 0); assert.equal(s.storage.snapshot(), before);
});

/* PR 290 colleague round (Aleph, 21:17Z): the puts land one at a time in plan order, so the room the plan needs is its PEAK, not its net. */
test("SB15 the probe is sized by the PEAK of the plan in apply order: two growing marks before a shrinking note overrun a store that fits the end state, so apply refuses too-big-for-this-browser with nothing written, and says the same on every retry", async () => {
  const s = mk(); s.desk.putNote(note(1, "L".repeat(1000), T1));
  const long = "a".repeat(150);
  const model = M({ notes: [note(1, "short now", T2)], marks: [mark("Name.m1" + long, "followed", T2), mark("Name.m2" + long, "followed", T2)] });
  s.storage.limit = s.storage.size() + 500; const before = s.storage.snapshot(); const w = s.storage.writes;
  for (let k = 1; k <= 3; k++) {
    const r = s.store.apply(model);
    assert.equal(r.ok, false, "try " + k); assert.equal(r.code, "too-big-for-this-browser", "try " + k + " " + JSON.stringify(r));
    assert.equal(s.storage.snapshot(), before, "nothing written, try " + k); assert.equal(s.storage.writes, w); assert.equal(s.storage.m.has(PROBE_KEY), false);
  }
  /* and the same plan with room for its peak goes through */
  const t = mk(); t.desk.putNote(note(1, "L".repeat(1000), T1)); t.storage.limit = t.storage.size() + 5000;
  const ok = t.store.apply(model); assert.equal(ok.ok, true, JSON.stringify(ok)); assert.equal(t.storage.m.has(PROBE_KEY), false);
});

test("SB16 the freed bytes are credited: in a store with almost no headroom, a plan that only replaces one note with a shorter one loads (no probe is needed, none may refuse it)", async () => {
  const s = mk(); s.desk.putNote(note(1, "L".repeat(1000), T1)); s.storage.limit = s.storage.size() + 5;
  const r = s.store.apply(M({ notes: [note(1, "short now", T2)] }));
  assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.written.notes, 1); assert.equal(r.probed, 0); assert.equal(s.storage.m.has(PROBE_KEY), false);
  assert.equal(s.desk.listNotes().notes.length, 1);
});

/* Zephyr's non-blocking notes on PR 290 (merge read): a map answer that is unusable is "unknown" everywhere, including nameOf and anchorOf. */
test("SB17 a nameOf answer that is not a valid star name (Bad~Name, a number, an empty string) is unknown: the entry is counted, toModel stays ok, and the item never enters the model", async () => {
  for (const bad of ["Bad~Name", "Name.a~0123456789ab", 5, "", null, undefined, {}]) {
    const s = mk({ maps: { ...maps, nameOf: () => bad } }); s.desk.putRecent([{ statement: "st-a", step: null, at: T1 }]);
    const r = s.store.toModel(); assert.equal(r.ok, true, JSON.stringify(bad)); assert.deepEqual(r.model.sections.opened.items, []); assert.equal(r.report.notPlaced.opened, 1, JSON.stringify(bad));
  }
});

test("SB18 an anchorOf answer that is an object but not an anchor ({statement: 5}, no pin) is unknown: the stopped place is counted in notPlaced.stopped, nothing for it is written, and the rest of the plan still applies", async () => {
  for (const bad of [{ statement: 5, pin: "p", step: null }, { statement: "st-a", pin: 7, step: null }, { statement: "", pin: "p", step: null }, { statement: "st-a", pin: "p", step: "x" }, { statement: "st-a", pin: "p", step: {} }, { statement: "st-a", pin: "p", step: { lang: "en", key: "2" } }, { statement: "st-a", pin: "p", step: { lang: "", key: "2", text_sha256: "0".repeat(64), first_words: "w" } }, { statement: "st-a", pin: "p", step: { lang: "en", key: "2", text_sha256: "0".repeat(64), first_words: "w", extra: 1 } }, {}]) {
    const s = mk({ maps: { ...maps, anchorOf: () => bad } });
    const r = s.store.apply(M({ marks: [mark("Name.a")], stopped: { v: 1, star: "Name.a", step: null, at: T1 } }));
    assert.equal(r.ok, true, JSON.stringify(bad) + JSON.stringify(r)); assert.equal(r.notPlaced.stopped, 1); assert.equal(r.written.stopped, 0); assert.equal(r.written.marks, 1); assert.equal(s.storage.getItem(STOPPED_KEY), null);
  }
});

test("SB19 a REAL anchor is never refused by the anchorOf check: a null step, a full step, and a full step with its placed pin all apply and are stored as the stopped place", async () => {
  const full = { lang: "en", key: "2", text_sha256: "0".repeat(64), first_words: "w" };
  for (const step of [null, undefined, full, { ...full, placed: { reading_sha256: "1".repeat(64), key: "k" } }]) {
    const s = mk({ maps: { ...maps, anchorOf: () => ({ statement: "st-a", pin: "pin1", step }) } });
    const r = s.store.apply(M({ stopped: { v: 1, star: "Name.a", step: null, at: T1 } }));
    assert.equal(r.ok, true, JSON.stringify(step) + JSON.stringify(r)); assert.equal(r.written.stopped, 1); assert.equal(r.notPlaced.stopped, 0); assert.equal(s.desk.stopped().statement, "st-a");
  }
});
