/* profilestore.js: apply never replaces something in the store with something older than it, judged against the store AS IT IS when apply runs. Written BEFORE the code (contract-first).
   A load is previewed for a person to read, so another tab can write between toModel and apply.
   CONTRACT
     E1  marks, same address: a stored mark with a strictly later `updated` stays. At equal time with different words the more doubtful word stays or wins, in the order merge uses.
     E2  notes, same id: when the stored text or anchor differs and the stored `updated` is later than or equal to the model's, the stored note stays. (With the same text and anchor, a strictly later stored time stays.)
     E3  bookmarks, same address: the earlier `added` stays.
     E4  stopped: the newer `at` stays. opened (the recent list): per statement the newer `at` stays, with its step; the union and the limit of 20 are as before.
     E5  What is left alone for this reason is counted in result.keptNewer = { marks, bookmarks, notes, opened, stopped }; `written` stays true; the rest of the plan applies; the room probe counts only what will be written.
     E6  toModel -> mergeProfile -> apply with nothing in between leaves keptNewer all zero and writes what it wrote before.
     Times are compared as merge compares them, not as text.
   NOT COVERED: something another tab REMOVED is written back (there are no removal records). */
import test from "node:test";
import assert from "node:assert/strict";
import { createProfileStore } from "../profilestore.js";
import { readProfile } from "../profile.js";
import { mergeProfile } from "../profilemerge.js";
import { createMarks, MARK_PREFIX, BM_PREFIX } from "../marks.js";
import { createDesk, NOTE_PREFIX, RECENT_KEY, STOPPED_KEY } from "../privatenotes.js";

const ZERO = { marks: 0, bookmarks: 0, notes: 0, opened: 0, stopped: 0 };
const NONE_WRITTEN = { marks: 0, bookmarks: 0, notes: 0, opened: 0, stopped: 0, kept: 0, unplacedSkyMarks: 0 };
const at = (clockText) => "2026-11-29T" + clockText + "Z";
/* three instants, in time order; EARLY < LATE although as TEXT "12:00:00.5Z" < "12:00:00Z" */
const EARLY = at("12:00:00"), LATE = at("12:00:00.5"), LATER = at("13:00:00.000");
/* one instant, three spellings */
const SAME = [at("12:00:00"), at("12:00:00.0"), at("12:00:00.000")];
const WORDS = ["followed", "not sure", "objected"];   // least to most doubtful
const stateOf = (word) => (word === "not sure" ? "unsure" : word);
const ID = (n) => String(n).padStart(32, "0");
const H12 = "0123456789ab";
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

const note = (n, text, updated, extra = {}) => ({ v: 1, id: ID(n), created: at("08:00:00"), updated, anchor: { statement: "st-a", pin: "p1", step: null }, text, ...extra });
const mark = (star, word, updated) => ({ star, step: null, mark: word, updated });
const bm = (star, added) => ({ star, added });
const op = (star, last) => ({ star, last });
const stop = (star, t) => ({ v: 1, star, step: null, at: t });
function M({ marks = [], bookmarks = [], notes = [], opened = [], stopped = null } = {}) {
  const sections = { marks: { v: 1, items: marks }, bookmarks: { v: 1, items: bookmarks }, notes: { v: 1, items: notes }, opened: { v: 1, items: opened }, settings: { v: 1, values: {} } };
  if (stopped) sections.stopped = stopped;
  const r = readProfile(JSON.stringify({ format: "rdesk-profile", v: 1, saved: EARLY, sections })); assert.equal(r.ok, true, r.ok ? "" : r.code); assert.equal(r.report.unreadable, 0); return r.profile;
}
const AP = (s, model) => { const r = s.store.apply(model); assert.equal(r.ok, true, r.ok ? "" : r.code + ": " + r.message); return r; };
const TM = (s) => { const r = s.store.toModel(); assert.equal(r.ok, true, r.ok ? "" : r.code); return r.model; };
const MG = async (a, b) => { const r = await mergeProfile(a, b); assert.equal(r.ok, true, r.ok ? "" : r.code); return r.model; };
const markAt = (s, star) => { const o = JSON.parse(s.storage.getItem(MARK_PREFIX + star)); return [o.state, o.updated]; };
/* apply wrote nothing for these items: every byte is as before */
function leftAlone(s, model, kept) {
  const before = s.storage.snapshot(), writes = s.storage.writes;
  const r = AP(s, model);
  assert.deepEqual(r.keptNewer, { ...ZERO, ...kept }); assert.deepEqual(r.written, NONE_WRITTEN); assert.equal(r.probed, 0);
  assert.equal(s.storage.snapshot(), before); assert.equal(s.storage.writes, writes);
}
function replaced(s, model, written) {
  const r = AP(s, model);
  assert.deepEqual(r.keptNewer, ZERO); assert.deepEqual(r.written, { ...NONE_WRITTEN, ...written });
}

/* ---- E1 ---- */
test("E1 marks: a strictly later stored mark stays, with the same word or another; times are compared as times, not as text", () => {
  for (const [stored, model] of [[LATE, EARLY], [LATER, LATE], [LATER, EARLY]]) {
    for (const word of WORDS) for (const other of WORDS) {
      const s = mk(); s.marks.putMark("Demo.a", stateOf(word), stored);
      leftAlone(s, M({ marks: [mark("Demo.a", other, model)] }), { marks: 1 });
    }
    const n = mk(); n.marks.putMark("Demo.a", "objected", model);
    replaced(n, M({ marks: [mark("Demo.a", "followed", stored)] }), { marks: 1 }); assert.deepEqual(markAt(n, "Demo.a"), ["followed", stored], "a newer model mark does replace");
  }
});

test("E1 marks at one instant, however it is spelled: the more doubtful word stays or wins", () => {
  for (const stored of SAME) for (const model of SAME) {
    WORDS.forEach((word, i) => WORDS.forEach((other, j) => {
      if (i === j) return;
      const s = mk(); s.marks.putMark("Demo.a", stateOf(word), stored);
      if (i > j) leftAlone(s, M({ marks: [mark("Demo.a", other, model)] }), { marks: 1 });
      else { replaced(s, M({ marks: [mark("Demo.a", other, model)] }), { marks: 1 }); assert.deepEqual(markAt(s, "Demo.a"), [stateOf(other), model]); }
    }));
  }
});

test("E1 E3 pinned to merge: after apply the store holds the mark word and the bookmark time that mergeProfile(store, model) holds", async () => {
  const times = [EARLY, SAME[2], LATE, LATER];
  for (const stored of times) for (const model of times) for (const word of WORDS) for (const other of WORDS) {
    const s = mk(); s.marks.putMark("Demo.a", stateOf(word), stored); s.marks.putBookmark("Demo.a", stored);
    const incoming = M({ marks: [mark("Demo.a", other, model)], bookmarks: [bm("Demo.a", model)] });
    const want = await MG(TM(s), incoming);
    AP(s, incoming);
    const got = TM(s).sections;
    const label = [word, stored, other, model].join(" ");
    assert.equal(got.marks.items[0].mark, want.sections.marks.items[0].mark, label);
    assert.equal(Date.parse(got.marks.items[0].updated), Date.parse(want.sections.marks.items[0].updated), label);
    assert.equal(Date.parse(got.bookmarks.items[0].added), Date.parse(want.sections.bookmarks.items[0].added), label);
  }
});

/* ---- E2 ---- */
test("E2 notes: with a different text or anchor the stored note stays when its time is later OR EQUAL", () => {
  const otherAnchor = { statement: "st-a", pin: "p2", step: null };
  const times = [[LATE, EARLY], [LATER, LATE], ...SAME.flatMap((a) => SAME.map((b) => [a, b]))];
  for (const [stored, model] of times) {
    for (const change of [{ text: "another text" }, { anchor: otherAnchor }]) {
      const s = mk(); s.desk.putNote(note(1, "stored text", stored));
      leftAlone(s, M({ notes: [{ ...note(1, "stored text", model), ...change }] }), { notes: 1 });
    }
  }
});

test("E2 notes: an older stored note is replaced by a newer different one; with the same text and anchor only a strictly later stored time stays", () => {
  for (const [stored, model] of [[EARLY, LATE], [LATE, LATER], [at("12:00:00.000"), at("12:00:00.000500")]]) {
    const s = mk(); s.desk.putNote(note(1, "stored text", stored));
    replaced(s, M({ notes: [note(1, "newer text", model)] }), { notes: 1 }); assert.equal(s.desk.getNote(ID(1)).text, "newer text");
    const same = mk(); same.desk.putNote(note(1, "one text", stored));
    replaced(same, M({ notes: [note(1, "one text", model)] }), { notes: 1 }); assert.equal(same.desk.getNote(ID(1)).updated, model);
  }
  for (const [stored, model] of [[LATE, EARLY], [at("12:00:00.000500"), at("12:00:00.000")]]) {
    const s = mk(); s.desk.putNote(note(1, "one text", stored));
    leftAlone(s, M({ notes: [note(1, "one text", model)] }), { notes: 1 });
  }
  /* the same note twice is nothing to do, and nothing was held back */
  const s = mk(); s.desk.putNote(note(1, "one text", LATE)); leftAlone(s, M({ notes: [note(1, "one text", LATE)] }), {});
});

/* ---- E3 ---- */
test("E3 bookmarks: the earlier added stays, either way round", () => {
  for (const [first, second] of [[EARLY, LATE], [LATE, LATER]]) {
    const s = mk(); s.marks.putBookmark("Demo.a", first);
    leftAlone(s, M({ bookmarks: [bm("Demo.a", second)] }), { bookmarks: 1 });
    const t = mk(); t.marks.putBookmark("Demo.a", second);
    replaced(t, M({ bookmarks: [bm("Demo.a", first)] }), { bookmarks: 1 }); assert.equal(JSON.parse(t.storage.getItem(BM_PREFIX + "Demo.a")).created, first);
  }
});

/* ---- E4 ---- */
test("E4 stopped: a newer stored place stays; an older one is replaced", () => {
  for (const [older, newer] of [[EARLY, LATE], [LATE, LATER]]) {
    const s = mk(); s.desk.putStopped({ statement: "st-here", pin: "p1", step: null, at: newer });
    leftAlone(s, M({ stopped: stop("Demo.file", older) }), { stopped: 1 });
    const t = mk(); t.desk.putStopped({ statement: "st-here", pin: "p1", step: null, at: older });
    replaced(t, M({ stopped: stop("Demo.file", newer) }), { stopped: 1 }); assert.equal(t.desk.stopped().statement, "st-file");
  }
  /* at one instant nothing is older: the model's place is written, as before */
  const s = mk(); s.desk.putStopped({ statement: "st-file", pin: "pin-old", step: null, at: SAME[0] });
  replaced(s, M({ stopped: stop("Demo.file", SAME[2]) }), { stopped: 1 }); assert.equal(s.desk.stopped().pin, "pin-now");
});

const STEP = { lang: "en", key: "2.1" };
test("E4 opened: per statement the newer time stays, with its step; the others are updated, added and kept as before", () => {
  const s = mk(); s.desk.putRecent([{ statement: "st-a", step: STEP, at: LATE }, { statement: "st-b", step: STEP, at: EARLY }, { statement: "st-only-here", step: null, at: EARLY }]);
  const r = AP(s, M({ opened: [op("Demo.c", LATER), op("Demo.b", LATE), op("Demo.a", EARLY)] }));
  assert.deepEqual(r.keptNewer, { ...ZERO, opened: 1 }); assert.deepEqual(r.written, { ...NONE_WRITTEN, opened: 1 });
  const got = new Map(s.desk.recent().map((e) => [e.statement, e]));
  assert.deepEqual(got.get("st-a"), { statement: "st-a", step: STEP, at: LATE });
  assert.deepEqual(got.get("st-b"), { statement: "st-b", step: null, at: LATE });
  assert.deepEqual(got.get("st-c"), { statement: "st-c", step: null, at: LATER });
  assert.ok(got.has("st-only-here")); assert.equal(s.desk.recent()[0].statement, "st-c");
  /* only older items: the list is not rewritten */
  const t = mk(); t.desk.putRecent([{ statement: "st-b", step: null, at: LATER }, { statement: "st-a", step: STEP, at: LATE }]);
  leftAlone(t, M({ opened: [op("Demo.b", LATE), op("Demo.a", EARLY)] }), { opened: 2 });
  /* one instant spelled another way: nothing is older, and the stored step stays with it */
  const u = mk(); u.desk.putRecent([{ statement: "st-a", step: STEP, at: SAME[2] }]);
  const q = AP(u, M({ opened: [op("Demo.a", SAME[0])] })); assert.deepEqual(q.keptNewer, ZERO); assert.deepEqual(u.desk.recent(), [{ statement: "st-a", step: STEP, at: SAME[0] }]);
});

test("E4 opened: the limit of 20 holds, the newest stay", () => {
  const time = (i) => new Date(Date.parse(EARLY) + 1000 * i).toISOString();
  const s = mk(); s.desk.putRecent(Array.from({ length: 20 }, (_, i) => ({ statement: "st-s" + (19 - i), step: STEP, at: time(119 - i) })));
  const r = AP(s, M({ opened: [op("Demo.new", time(200)), op("Demo.s19", time(1)), op("Demo.old", time(2))] }));
  assert.deepEqual(r.keptNewer, { ...ZERO, opened: 1 }); assert.equal(r.notPlaced.openedPastLimit, 2);
  const list = s.desk.recent(); assert.equal(list.length, 20); assert.equal(list[0].statement, "st-new"); assert.deepEqual(list[1], { statement: "st-s19", step: STEP, at: time(119) });
  assert.ok(!list.some((e) => e.statement === "st-old" || e.statement === "st-s0"));
});

/* ---- E5 ---- */
test("E5 a stale model: every kind left alone is counted, the rest applies, and `written` counts only what changed", () => {
  const s = mk();
  s.marks.putMark("Demo.a", "objected", LATER); s.marks.putMark("Demo.b", "objected", LATER); s.marks.putBookmark("Demo.a", EARLY);
  s.desk.putNote(note(1, "newer 1", LATER)); s.desk.putNote(note(2, "newer 2", LATER)); s.desk.putNote(note(3, "newer 3", LATER));
  s.desk.putRecent([{ statement: "st-a", step: STEP, at: LATER }]); s.desk.putStopped({ statement: "st-a", pin: "p1", step: null, at: LATER });
  const r = AP(s, M({
    marks: [mark("Demo.a", "followed", EARLY), mark("Demo.b", "followed", EARLY), mark("Demo.fresh", "followed", EARLY)],
    bookmarks: [bm("Demo.a", LATE), bm("Demo.fresh", LATE)],
    notes: [note(1, "old 1", EARLY), note(2, "old 2", EARLY), note(3, "old 3", EARLY), note(4, "fresh", EARLY)],
    opened: [op("Demo.a", EARLY), op("Demo.fresh", EARLY)],
    stopped: stop("Demo.fresh", EARLY)
  }));
  assert.deepEqual(r.keptNewer, { marks: 2, bookmarks: 1, notes: 3, opened: 1, stopped: 1 });
  assert.deepEqual(r.written, { ...NONE_WRITTEN, marks: 1, bookmarks: 1, notes: 1, opened: 1 });
  assert.deepEqual(markAt(s, "Demo.a"), ["objected", LATER]); assert.deepEqual([1, 2, 3, 4].map((n) => s.desk.getNote(ID(n)).text), ["newer 1", "newer 2", "newer 3", "fresh"]);
  assert.equal(s.desk.stopped().statement, "st-a"); assert.deepEqual(s.desk.recent().map((e) => [e.statement, e.at]), [["st-a", LATER], ["st-fresh", EARLY]]);
});

test("E5 the room probe counts only what will be written: a long old note that stays out needs no room", () => {
  const model = M({ marks: [mark("Demo.fresh", "followed", EARLY)], notes: [note(1, "o".repeat(15000), EARLY)] });
  const s = mk(); s.desk.putNote(note(1, "short and newer", LATER));
  s.storage.limit = s.storage.size() + 500;
  const r = AP(s, model); assert.equal(r.written.marks, 1); assert.equal(r.keptNewer.notes, 1); assert.ok(r.probed > 0 && r.probed < 500, String(r.probed));
  /* control: where the long note would be written, the same room is too small */
  const t = mk(); t.storage.limit = s.storage.limit;
  assert.equal(t.store.apply(model).code, "too-big-for-this-browser");
});

/* ---- E6, and the whole flow ---- */
const OLD_STORE = () => {
  const s = mk();
  s.marks.putMark("Demo.a", "objected", EARLY); s.marks.putMark("Demo.tie", "followed", EARLY); s.marks.putBookmark("Demo.a", LATE);
  s.desk.putNote(note(1, "my old text", EARLY)); s.desk.putNote(note(2, "mine at one time", LATE));
  s.desk.putRecent([{ statement: "st-a", step: STEP, at: EARLY }]); s.desk.putStopped({ statement: "st-a", pin: "p1", step: null, at: EARLY });
  return s;
};
const NEWER_FILE = () => M({
  marks: [mark("Demo.a", "followed", LATE), mark("Demo.tie", "not sure", SAME[2])], bookmarks: [bm("Demo.a", EARLY)],
  notes: [note(1, "the file's newer text", LATE), note(2, "theirs at the same time", LATE)], opened: [op("Demo.a", LATE)], stopped: stop("Demo.b", LATE)
});
test("E6 toModel, merge, apply with nothing in between: nothing is held back, and the file's newer mark and note DO replace the stored ones", async () => {
  const s = OLD_STORE();
  const merged = await MG(TM(s), NEWER_FILE());
  const r = AP(s, merged);
  assert.deepEqual(r.keptNewer, ZERO);
  /* two notes: the replaced one and the copy merge made of the loser; one more for the tie's copy */
  assert.deepEqual(r.written, { ...NONE_WRITTEN, marks: 2, bookmarks: 1, notes: 3, opened: 1, stopped: 1 });
  assert.deepEqual(markAt(s, "Demo.a"), ["followed", LATE]); assert.deepEqual(markAt(s, "Demo.tie"), ["unsure", SAME[2]]);
  assert.equal(s.desk.getNote(ID(1)).text, "the file's newer text"); assert.equal(s.desk.getNote(ID(2)).text, "mine at one time");
  assert.deepEqual(TM(s).sections.notes.items.map((n) => n.text).sort(), ["mine at one time", "my old text", "the file's newer text", "theirs at the same time"]);
  assert.equal(s.desk.stopped().statement, "st-b"); assert.deepEqual(s.desk.recent(), [{ statement: "st-a", step: null, at: LATE }]);
  const again = AP(s, await MG(TM(s), NEWER_FILE())); assert.deepEqual(again.keptNewer, ZERO);
});

test("E1 E2 E4 another tab writes while the preview waits: what it wrote stays, in every kind", async () => {
  const storage = OLD_STORE().storage;
  const tabA = mk(storage), tabB = mk(storage);
  const preview = await MG(TM(tabA), NEWER_FILE());
  tabB.marks.putMark("Demo.a", "objected", LATER); tabB.desk.putNote(note(1, "typed in the other tab", LATER));
  tabB.desk.markOpened({ statement: "st-a", step: STEP }); tabB.desk.putStopped({ statement: "st-other", pin: "p1", step: null, at: LATER });
  const r = AP(tabA, preview);
  assert.deepEqual(r.keptNewer, { marks: 1, bookmarks: 0, notes: 1, opened: 1, stopped: 1 });
  assert.deepEqual(markAt(tabA, "Demo.a"), ["objected", LATER]); assert.equal(tabA.desk.getNote(ID(1)).text, "typed in the other tab");
  assert.deepEqual(tabA.desk.recent(), [{ statement: "st-a", step: STEP, at: LATER }]); assert.equal(tabA.desk.stopped().statement, "st-other");
});

test("E4 a stored stopped place this build cannot name is not in the model; an older one from a file does not replace it", async () => {
  const s = mk(); s.desk.putStopped({ statement: "unknown-here", pin: "p1", step: null, at: LATER });
  const merged = await MG(TM(s), M({ stopped: stop("Demo.b", EARLY) }));
  leftAlone(s, merged, { stopped: 1 });
});

test("NOT COVERED, as the header says: what another tab removed is written back", async () => {
  const storage = OLD_STORE().storage;
  const tabA = mk(storage), tabB = mk(storage);
  const preview = await MG(TM(tabA), M({}));
  tabB.marks.clearMark("Demo.a"); tabB.desk.deleteNote(ID(1));
  const r = AP(tabA, preview);
  assert.deepEqual(r.keptNewer, ZERO); assert.equal(r.written.marks, 1); assert.equal(r.written.notes, 1);
  assert.notEqual(tabA.storage.getItem(MARK_PREFIX + "Demo.a"), null); assert.notEqual(tabA.storage.getItem(NOTE_PREFIX + ID(1)), null);
});
