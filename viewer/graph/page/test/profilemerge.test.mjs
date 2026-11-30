/* profilemerge.js, PART C: the MERGE PLAN of loading a profile file (profile design v1.5, sections 1 and 2; Ariadne's rulings on the eight merge answers, crossing 43289). Written BEFORE the code (contract-first).
   Stacked on parts A (readProfile) and B (writeProfile), both merged. No storage, no page, no clock: a pure function of two models.
   CONTRACT
     mergeProfile(current, incoming) -> Promise<{ ok:true, model, counts }  or  { ok:false, code, message }>.   It NEVER throws, for any input.
       current, incoming = the models readProfile gives (sections, kept, proof, unreadable). model = { sections, kept, proof, unreadable }: what writeProfile takes. current and incoming are never changed.
       Codes: "bad-input" (either argument is not a plain object with plain sections and a kept array), "bad-model" (anything else that goes wrong inside). Both with a sentence in MESSAGES (exported by profile.js).
     WM1  EXPORTS: profilemerge.js exports exactly mergeProfile.
     WM2  MARKS (Ariadne, 43315: the result is the same in ANY order of loading). Key = star + step (step may be null). Incoming key absent: ADDED. Present: the newer `updated` wins whatever the word. The same word with a newer time only moves the time and counts as unchanged; a different word that is newer is UPDATED and counted in markValueChanges; a different word that is older is unchanged. EQUAL time and different word: the more doubtful mark wins, objected > not sure > followed, whichever side it is on, and the item is counted in marksSameTime (not in unchanged, not in update).
     WM3  BOOKMARKS. Key = star. Absent: added. Present: the EARLIER `added` is kept (incoming earlier: updated; otherwise unchanged).
     WM4  NOTES. Key = id. Absent: added. Same id and same text and same anchor: unchanged when incoming is not newer, UPDATED (current takes the newer `updated`) when incoming is newer. Same id and a different text or anchor: a CONFLICT, nothing is dropped: the record with the newer `updated` stays under the id (equal time: current stays), and the other record is added as a copy: { ...other, id: copyId, copy_of: other.id }, copyId = the first 32 hex of sha256("conflict:" + other.id + ":" + other.updated + ":" + sha256(other.text)), the SAME id the notes import (privatenotes.js copyIdFor) gives, so one conflict loaded through both paths is one copy. If a note with that copy id is already in the result, nothing is added and the item counts as unchanged (loading twice adds nothing). A conflict counts in noteConflicts, not in add.
     WM5  OPENED. Key = star; the newer `last` wins; the list is newest first (equal time: star ascending), cut to 20 after merging; counts.openedCut = how many the cut dropped.
     WM6  STOPPED. current null and incoming set: added. Both set: the newer `at` wins (incoming newer and different: updated; otherwise unchanged). incoming null: nothing. SETTINGS: current is kept, nothing counted.
     WM7  KEPT sections (unknown, or a newer version than this build knows; read as raw text only, never merged). Current's kept entries stay as they are. An incoming kept entry whose name current has neither as a kept entry nor as a NON-EMPTY known section is added unchanged (counts.keptAdded). Otherwise current wins and the incoming entry is dropped (counts.keptSkipped). An incoming known section with content whose name current holds as a kept entry is not loaded either, and counts in keptSkipped. (An empty known section counts as "lacking".)
     WM8  UNREADABLE items: the result's unreadable list is current's; incoming's are not merged (counts.unreadableLeft = how many incoming items were left).
     WM9  COUNTS: counts = { add, update, unchanged, noteConflicts, marksSameTime, markValueChanges, openedCut, keptAdded, keptSkipped, unreadableLeft, bySection: { marks, notes, bookmarks, opened, stopped, unplaced_sky_marks: { add, update, unchanged } } }; add, update and unchanged are the sums over bySection. Counted per INCOMING item.
     WM10 LOADING TWICE: mergeProfile(result.model, incoming) changes nothing (same sections and kept, no add, no update, no noteConflicts), and merging a model with itself is all unchanged.
     WM11 ORDER: results keep current's order (replaced items in place), then added items in incoming order, then conflict copies; opened is sorted as WM5.
     WM12 THE RESULT IS WRITABLE: writeProfile(result.model) is ok and reading it back gives the same sections and kept entries.
     WM13 PURE and ASYNC-SAFE: neither argument is changed (deep copy compared after), the same inputs give the same result, no module state; nothing is keyed by a star in a plain object (a star named __proto__ or constructor is just a star).
     WM14 profilemerge.js has the part-A hygiene: imports only privatenotes.js, profile.js and marks.js if any; no JSON.parse, innerHTML, href, fetch, createElement. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as pm from "../profilemerge.js";
import { readProfile, writeProfile, MESSAGES } from "../profile.js";
import { createDesk, NOTE_PREFIX } from "../privatenotes.js";

const { mergeProfile } = pm;
const sha = (s) => createHash("sha256").update(s, "utf8").digest("hex");
const T0 = "2026-11-29T10:00:00.000Z", T1 = "2026-11-29T11:00:00.000Z", T2 = "2026-11-29T12:00:00.000Z", T3 = "2026-11-29T13:00:00.000Z", SAVED = "2026-12-01T08:00:00.000Z";
const H12 = "0123456789ab", H12b = "ba9876543210";
const id = (n) => String(n).padStart(32, "0");
const note = (n, text = "hello", updated = T1, extra = {}) => ({ v: 1, id: id(n), created: T0, updated, anchor: { statement: "New.grh", pin: "p1", step: null }, text, ...extra });
const mark = (star, word = "followed", updated = T1, step = null) => ({ star, step, mark: word, updated });
const bm = (star, added = T1) => ({ star, added });
const op = (star, last = T1) => ({ star, last });
const stoppedAt = (star, at) => ({ v: 1, star, step: null, at });
/* a reader model from sections and kept raw sections */
function M({ marks = [], notes = [], bookmarks = [], opened = [], stopped = null, kept = {}, extra = {}, proof } = {}) {
  const sections = { marks: { v: 1, items: marks }, notes: { v: 1, items: notes }, bookmarks: { v: 1, items: bookmarks }, opened: { v: 1, items: opened }, settings: { v: 1, values: {} } };
  if (stopped) sections.stopped = stopped;
  const text = JSON.stringify({ format: "rdesk-profile", v: 1, saved: T0, ...(proof ? { proof } : {}), sections: { ...sections, ...kept } });
  const r = readProfile(text); assert.equal(r.ok, true, r.ok ? "" : r.code + (r.section ? " " + r.section : "")); return r.profile;
}
const clone = (x) => JSON.parse(JSON.stringify(x));
const MG = async (a, b) => { const r = await mergeProfile(a, b); assert.equal(r.ok, true, r.ok ? "" : r.code + ": " + r.message); return r; };
const items = (r, s) => r.model.sections[s].items;
const copyId = (rec) => sha(`conflict:${rec.id}:${rec.updated}:${sha(rec.text)}`).slice(0, 32);

test("WM1 exports exactly mergeProfile; the new codes have sentences", () => {
  assert.deepEqual(Object.keys(pm).sort(), ["mergeProfile"]);
  for (const c of ["bad-input", "bad-model"]) assert.ok(typeof MESSAGES[c] === "string" && MESSAGES[c].length > 10, c);
});

test("WM2 marks: added, the newer time wins (same word: only the time moves, unchanged), an older word is ignored, equal time takes the more doubtful word and is counted apart", async () => {
  const cur = M({ marks: [mark("A", "followed", T1), mark("B", "followed", T1), mark("C", "followed", T1), mark("D", "followed", T1), mark("E", "followed", T1, H12)] });
  const inc = M({ marks: [mark("A", "objected", T2), mark("B", "objected", T0), mark("C", "objected", T1), mark("D", "followed", T2), mark("F", "not sure", T0), mark("E", "objected", T2, H12b)] });
  const r = await MG(cur, inc), by = r.counts.bySection.marks;
  const get = (s, st = null) => items(r, "marks").find((m) => m.star === s && m.step === st);
  assert.equal(get("A").mark, "objected"); assert.equal(get("A").updated, T2);
  assert.equal(get("B").mark, "followed"); assert.equal(get("C").mark, "objected", "equal time: the more doubtful word wins");
  assert.equal(get("D").updated, T2, "same word: the newer time is taken, the word did not change");
  assert.equal(get("F").mark, "not sure"); assert.equal(get("E", H12).mark, "followed", "the step is part of the key"); assert.equal(get("E", H12b).mark, "objected");
  assert.deepEqual(by, { add: 2, update: 1, unchanged: 2 });
  assert.equal(r.counts.markValueChanges, 1); assert.equal(r.counts.marksSameTime, 1);
});

test("WM3 bookmarks: the earlier added stays", async () => {
  const r = await MG(M({ bookmarks: [bm("A", T1), bm("B", T1)] }), M({ bookmarks: [bm("A", T0), bm("B", T2), bm("C", T2)] }));
  assert.deepEqual(items(r, "bookmarks"), [bm("A", T0), bm("B", T1), bm("C", T2)]);
  assert.deepEqual(r.counts.bySection.bookmarks, { add: 1, update: 1, unchanged: 1 });
});

test("WM4a notes: added, unchanged, a newer same-text note updates the time, an older one is unchanged", async () => {
  const cur = M({ notes: [note(1, "a", T1), note(2, "b", T1), note(3, "c", T1)] });
  const inc = M({ notes: [note(1, "a", T1), note(2, "b", T2), note(3, "c", T0), note(4, "d", T1)] });
  const r = await MG(cur, inc);
  assert.deepEqual(items(r, "notes").map((n) => [n.id, n.text, n.updated]), [[id(1), "a", T1], [id(2), "b", T2], [id(3), "c", T1], [id(4), "d", T1]]);
  assert.deepEqual(r.counts.bySection.notes, { add: 1, update: 1, unchanged: 2 }); assert.equal(r.counts.noteConflicts, 0);
});

test("WM4b notes in conflict: both kept; the newer stays under the id, the other becomes a copy_of copy with the derived id; equal time keeps current", async () => {
  for (const [curT, incT, stayText, copyText] of [[T1, T2, "incoming", "current"], [T2, T1, "current", "incoming"], [T1, T1, "current", "incoming"]]) {
    const cur = M({ notes: [note(1, "current", curT)] }), inc = M({ notes: [note(1, "incoming", incT)] });
    const r = await MG(cur, inc), ns = items(r, "notes");
    assert.equal(ns.length, 2, curT + incT); assert.equal(ns[0].id, id(1)); assert.equal(ns[0].text, stayText);
    const loser = copyText === "incoming" ? inc.sections.notes.items[0] : cur.sections.notes.items[0];
    assert.equal(ns[1].text, copyText); assert.equal(ns[1].id, copyId(loser)); assert.equal(ns[1].copy_of, id(1)); assert.equal(ns[1].updated, loser.updated);
    assert.equal(r.counts.noteConflicts, 1); assert.deepEqual(r.counts.bySection.notes, { add: 0, update: 0, unchanged: 0 });
  }
  { const r = await MG(M({ notes: [note(1, "same", T1)] }), M({ notes: [note(1, "same", T1, { anchor: { statement: "Other.grh", pin: "p1", step: null } })] })); assert.equal(items(r, "notes").length, 2, "a different anchor is a conflict too"); assert.equal(r.counts.noteConflicts, 1); }
});

test("WM4c loading a conflict twice adds nothing: the second load finds the copy and counts it unchanged", async () => {
  const cur = M({ notes: [note(1, "current", T1)] }), inc = M({ notes: [note(1, "incoming", T2)] });
  const once = await MG(cur, inc), twice = await MG(once.model, inc);
  assert.equal(items(twice, "notes").length, 2); assert.equal(twice.counts.noteConflicts, 0); assert.equal(twice.counts.add + twice.counts.update, 0);
  assert.deepEqual(items(twice, "notes"), items(once, "notes"));
});

test("WM4d one conflict loaded through the profile path and through the older notes import gives the SAME copy (id and copy_of)", async () => {
  const cur = note(1, "current", T1), inc = note(1, "incoming", T1);   /* equal time: the case the older import turns into a copy */
  const store = new Map([[NOTE_PREFIX + cur.id, JSON.stringify(cur)]]);
  const storage = { get length() { return store.size; }, key: (i) => [...store.keys()][i] ?? null, getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: (k) => { store.delete(k); } };
  const desk = createDesk({ storage, now: () => T3 });
  await desk.importFile(JSON.stringify({ format: "rdesk-export", v: 1, exported: T3, notes: [inc], recent: [] }), { confirm: () => true });
  const viaImport = [...store.entries()].filter(([k]) => k.startsWith(NOTE_PREFIX) && k !== NOTE_PREFIX + cur.id).map(([, v]) => JSON.parse(v));
  assert.equal(viaImport.length, 1);
  const r = await MG(M({ notes: [cur] }), M({ notes: [inc] })), copy = items(r, "notes")[1];
  assert.equal(copy.id, viaImport[0].id); assert.equal(copy.copy_of, viaImport[0].copy_of); assert.equal(copy.text, viaImport[0].text);
});

test("WM5 opened: newer last wins, newest first, equal time by star, cut to 20, the cut is counted", async () => {
  const a = Array.from({ length: 15 }, (_, i) => op("A" + String(i).padStart(2, "0"), new Date(Date.parse(T0) + i * 1000).toISOString()));
  const b = [op("A00", T3), ...Array.from({ length: 10 }, (_, i) => op("B" + String(i).padStart(2, "0"), new Date(Date.parse(T0) + (100 + i) * 1000).toISOString()))];
  const r = await MG(M({ opened: a }), M({ opened: b })), o = items(r, "opened");
  assert.equal(o.length, 20); assert.equal(o[0].star, "A00"); assert.equal(o[0].last, T3);
  for (let i = 1; i < o.length; i++) assert.ok(Date.parse(o[i - 1].last) >= Date.parse(o[i].last));
  assert.equal(r.counts.openedCut, 25 - 20); assert.equal(r.counts.bySection.opened.add, 10); assert.equal(r.counts.bySection.opened.update, 1);
  const tie = await MG(M({ opened: [op("Z", T1)] }), M({ opened: [op("M", T1)] })); assert.deepEqual(items(tie, "opened").map((x) => x.star), ["M", "Z"]);
});

test("WM6 stopped: added when current has none, the newer at wins, an empty incoming changes nothing; settings stay current's", async () => {
  const none = M({}), a = M({ stopped: stoppedAt("A", T1) }), b = M({ stopped: stoppedAt("B", T2) });
  let r = await MG(none, a); assert.equal(r.model.sections.stopped.star, "A"); assert.deepEqual(r.counts.bySection.stopped, { add: 1, update: 0, unchanged: 0 });
  r = await MG(a, b); assert.equal(r.model.sections.stopped.star, "B"); assert.deepEqual(r.counts.bySection.stopped, { add: 0, update: 1, unchanged: 0 });
  r = await MG(b, a); assert.equal(r.model.sections.stopped.star, "B"); assert.deepEqual(r.counts.bySection.stopped, { add: 0, update: 0, unchanged: 1 });
  r = await MG(a, none); assert.equal(r.model.sections.stopped.star, "A"); assert.deepEqual(r.counts.bySection.stopped, { add: 0, update: 0, unchanged: 0 });
  assert.deepEqual(r.model.sections.settings, { v: 1, values: {} });
});

test("WM7 kept sections: current's stay, a name current lacks is added, a name current holds is skipped and counted, an empty known section counts as lacking", async () => {
  const cur = M({ kept: { zz_mine: { a: 1 }, marks: { v: 99, items: "newer" } } }), inc = M({ kept: { zz_mine: { a: 2 }, zz_new: [1, 2], opened: { v: 99, rows: 1 } } });
  const r = await MG(cur, inc);
  const names = r.model.kept.map((k) => k.name);
  assert.ok(names.includes("zz_mine") && names.includes("zz_new") && names.includes("opened") && names.includes("marks"), names.join());
  assert.equal(r.model.kept.find((k) => k.name === "zz_mine").raw, cur.kept.find((k) => k.name === "zz_mine").raw, "current's raw text is untouched");
  assert.equal(r.model.kept.find((k) => k.name === "zz_new").raw, inc.kept.find((k) => k.name === "zz_new").raw);
  assert.equal(r.counts.keptAdded, 2); assert.equal(r.counts.keptSkipped, 1);
  /* current holds a readable marks section with content; an incoming kept marks (newer version) is skipped */
  const c2 = M({ marks: [mark("A")] }), i2 = M({ kept: { marks: { v: 99, x: 1 } } }); const r2 = await MG(c2, i2);
  assert.equal(r2.counts.keptSkipped, 1); assert.equal(r2.model.kept.length, 0); assert.equal(items(r2, "marks").length, 1);
  /* current holds marks as a kept (newer) section; incoming has readable marks with content: not loaded, counted */
  const c3 = M({ kept: { marks: { v: 99, x: 1 } } }), i3 = M({ marks: [mark("A")] }); const r3 = await MG(c3, i3);
  assert.equal(r3.counts.keptSkipped, 1); assert.equal(r3.model.kept.length, 1); assert.equal(items(r3, "marks").length, 0, "the file's marks were not loaded");
  /* ... but an incoming known section with nothing in it loses nothing */
  const r4 = await MG(c3, M({})); assert.equal(r4.counts.keptSkipped, 0);
});

test("WM8 unreadable items stay current's; the incoming ones are left and counted", async () => {
  const text = (items) => JSON.stringify({ format: "rdesk-profile", v: 1, saved: T0, sections: { marks: { v: 1, items }, notes: { v: 1, items: [] }, bookmarks: { v: 1, items: [] }, opened: { v: 1, items: [] }, settings: { v: 1, values: {} } } });
  const withBad = (n) => { const r = readProfile(text([mark("A"), ...Array.from({ length: n }, (_, i) => ({ star: 5, step: null, mark: "followed", updated: T1 + i }))])); assert.equal(r.ok, true); assert.equal(r.profile.unreadable.length, n); return r.profile; };
  const cur = withBad(1), inc = withBad(2), r = await MG(cur, inc);
  assert.deepEqual(r.model.unreadable, cur.unreadable); assert.equal(r.counts.unreadableLeft, 2);
});

test("WM9 counts: add, update and unchanged are the sums over the sections, and every key is a number", async () => {
  const cur = M({ marks: [mark("A")], bookmarks: [bm("A")], notes: [note(1, "a")], opened: [op("A")] });
  const inc = M({ marks: [mark("A", "objected", T2), mark("B")], bookmarks: [bm("A"), bm("B")], notes: [note(1, "a"), note(2, "b")], opened: [op("A", T2), op("B")], stopped: stoppedAt("A", T1) });
  const r = await MG(cur, inc), c = r.counts, S = Object.values(c.bySection);
  for (const k of ["add", "update", "unchanged"]) assert.equal(c[k], S.reduce((n, s) => n + s[k], 0), k);
  for (const k of ["add", "update", "unchanged", "noteConflicts", "marksSameTime", "markValueChanges", "openedCut", "keptAdded", "keptSkipped", "unreadableLeft"]) assert.ok(Number.isInteger(c[k]) && c[k] >= 0, k);
  assert.deepEqual(Object.keys(c.bySection).sort(), ["bookmarks", "marks", "notes", "opened", "stopped", "unplaced_sky_marks"]);
  assert.equal(c.add, 5); assert.equal(c.update, 2); assert.equal(c.unchanged, 2);
});

test("WM10 loading twice changes nothing; a profile merged with itself is all unchanged", async () => {
  const cur = M({ marks: [mark("A"), mark("B", "objected", T2)], notes: [note(1, "x", T1), note(2, "y", T2)], bookmarks: [bm("A")], opened: [op("A")], stopped: stoppedAt("A", T1), kept: { zz_k: { q: 1 } } });
  const inc = M({ marks: [mark("A", "objected", T2), mark("C")], notes: [note(1, "other", T3), note(3, "z")], bookmarks: [bm("B")], opened: [op("B", T3)], stopped: stoppedAt("B", T3), kept: { zz_n: [1] } });
  const once = await MG(cur, inc), twice = await MG(once.model, inc);
  assert.deepEqual(twice.model.sections, once.model.sections); assert.deepEqual(twice.model.kept, once.model.kept);
  assert.equal(twice.counts.add + twice.counts.update + twice.counts.noteConflicts + twice.counts.keptAdded, 0);
  const self = await MG(cur, cur);
  assert.deepEqual(self.model.sections, cur.sections); assert.equal(self.counts.add + self.counts.update + self.counts.noteConflicts + self.counts.marksSameTime, 0);
  assert.ok(self.counts.unchanged > 0);
});

test("WM11 order: current's order with replacements in place, then the added items in incoming order, then the copies", async () => {
  const cur = M({ marks: [mark("A"), mark("B"), mark("C")], notes: [note(1, "a", T1), note(2, "b", T1)] });
  const inc = M({ marks: [mark("Z"), mark("B", "objected", T2), mark("Y")], notes: [note(9, "n"), note(1, "other", T2)] });
  const r = await MG(cur, inc);
  assert.deepEqual(items(r, "marks").map((m) => m.star + ":" + m.mark), ["A:followed", "B:objected", "C:followed", "Z:followed", "Y:followed"]);
  assert.deepEqual(items(r, "notes").map((n) => n.id), [id(1), id(2), id(9), copyId(cur.sections.notes.items[0])]);
});

test("WM12 the result is writable: writeProfile takes it and reading it back gives the same sections and kept entries", async () => {
  const cur = M({ marks: [mark("A")], notes: [note(1, "current", T1)], kept: { zz_k: { q: [1, 2] } }, proof: { repo: "lsernau/grh-lean", commit: "abc" } });
  const inc = M({ marks: [mark("B")], notes: [note(1, "incoming", T2), note(2, "second")], opened: [op("B")], stopped: stoppedAt("B", T1), kept: { zz_n: "x" } });
  const r = await MG(cur, inc), w = writeProfile(r.model, { saved: SAVED });
  assert.equal(w.ok, true, w.ok ? "" : w.code); const back = readProfile(w.text); assert.equal(back.ok, true);
  assert.deepEqual(back.profile.sections, r.model.sections); assert.deepEqual(back.profile.kept.map((k) => [k.name, k.raw]), r.model.kept.map((k) => [k.name, k.raw]));
  assert.deepEqual(back.profile.proof, cur.proof);
});

test("WM13 pure: neither argument changes, the same inputs give the same result, a star named __proto__ or constructor is just a star", async () => {
  const stars = ["__proto__", "constructor", "toString", "hasOwnProperty", "valueOf"];
  const cur = M({ marks: stars.map((s) => mark(s)), bookmarks: stars.map((s) => bm(s)), opened: stars.map((s) => op(s)), notes: [note(1, "a")] });
  const inc = M({ marks: stars.map((s) => mark(s, "objected", T2)), bookmarks: stars.map((s) => bm(s, T0)), opened: stars.map((s) => op(s, T2)), notes: [note(1, "b", T2), note(2)] });
  const a = clone(cur), b = clone(inc);
  const r1 = await MG(cur, inc), r2 = await MG(cur, inc);
  assert.deepEqual(cur, a); assert.deepEqual(inc, b); assert.deepEqual(r1, r2);
  assert.equal(items(r1, "marks").length, 5); assert.ok(items(r1, "marks").every((m) => m.mark === "objected"));
  assert.equal(items(r1, "bookmarks").length, 5); assert.equal(items(r1, "opened").length, 5);
  assert.equal(Object.getPrototypeOf({}), Object.prototype, "nothing leaked onto Object.prototype"); assert.equal({}.mark, undefined);
  const frozen = await mergeProfile(Object.freeze(clone(cur)), Object.freeze(clone(inc))); assert.equal(frozen.ok, true);
});

test("WM14 bad input is refused with a code, never a throw; no result model comes with a refusal", async () => {
  const good = M({});
  for (const bad of [undefined, null, 5, "x", [], {}, { sections: 1, kept: [] }, { sections: {}, kept: "x" }, { sections: {}, kept: null }]) {
    for (const args of [[bad, good], [good, bad]]) { const r = await mergeProfile(...args); assert.equal(r.ok, false, JSON.stringify(bad)); assert.equal(r.code, "bad-input", JSON.stringify(bad)); assert.ok(typeof r.message === "string" && r.message.length > 0); assert.ok(!("model" in r)); }
  }
  const evil = clone(good); Object.defineProperty(evil.sections, "marks", { get() { throw new Error("boom"); } });
  const r = await mergeProfile(evil, good); assert.equal(r.ok, false); assert.ok(["bad-input", "bad-model"].includes(r.code));
  const junk = clone(good); junk.sections.marks.items = "nope"; const r2 = await mergeProfile(junk, good); assert.equal(r2.ok, false); assert.equal(r2.code, "bad-model");
});

test("WM15 for models with no equal times the merge does not depend on the order of the arguments (as sets), over 200 deterministic cases", async () => {
  let s = 12345; const rnd = (n) => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s % n; };
  const time = (i) => new Date(Date.parse(T0) + i * 1000).toISOString();
  const words = ["followed", "not sure", "objected"]; let tick = 0;
  const side = () => ({
    marks: Array.from({ length: rnd(5) }, (_, i) => mark("S" + rnd(5), words[rnd(3)], time(++tick))).filter((m, i, a) => a.findIndex((x) => x.star === m.star) === i),
    bookmarks: Array.from({ length: rnd(4) }, () => bm("S" + rnd(5), time(++tick))).filter((m, i, a) => a.findIndex((x) => x.star === m.star) === i),
    opened: Array.from({ length: rnd(5) }, () => op("S" + rnd(6), time(++tick))).filter((m, i, a) => a.findIndex((x) => x.star === m.star) === i),
  });
  const key = (r) => JSON.stringify({ m: items(r, "marks").map((x) => [x.star, x.mark, x.updated]).sort(), b: items(r, "bookmarks").map((x) => [x.star, x.added]).sort(), o: items(r, "opened").map((x) => [x.star, x.last]) });
  for (let i = 0; i < 200; i++) { const a = M(side()), b = M(side()); assert.equal(key(await MG(a, b)), key(await MG(b, a)), "case " + i); }
});

test("WM16 hygiene: profilemerge.js imports only known modules and holds no JSON.parse, markup, link, fetch or element creation", () => {
  const src = readFileSync(fileURLToPath(new URL("../profilemerge.js", import.meta.url)), "utf8");
  const imports = [...src.matchAll(/^import .* from "([^"]+)";?$/gm)].map((m) => m[1]).sort();
  for (const i of imports) assert.ok(["./profile.js", "./privatenotes.js", "./marks.js"].includes(i), i);
  for (const bad of ["JSON.parse", "innerHTML", "outerHTML", "insertAdjacentHTML", "srcdoc", "createElement", "href", "fetch(", "XMLHttpRequest", "eval(", "Function(", "document.", "window.", "localStorage", "location"]) assert.ok(!src.includes(bad), bad);
});

/* ---- cells added after my own mutants (M12, M27) ---- */
test("WM4e a conflict whose copy is ALREADY in current adds nothing and counts as unchanged (not as a new conflict)", async () => {
  const other = note(1, "B", T1), cur = M({ notes: [note(1, "A", T2), { ...other, id: copyId(other), copy_of: id(1) }] });
  const r = await MG(cur, M({ notes: [other] }));
  assert.equal(items(r, "notes").length, 2); assert.equal(r.counts.noteConflicts, 0); assert.deepEqual(r.counts.bySection.notes, { add: 0, update: 0, unchanged: 1 });
});

test("WM2b times compare as times, not as text: the same instant with and without fraction digits is equal, and 0.5 s is later than 0.25 s", async () => {
  const same = await MG(M({ marks: [mark("A", "followed", "2026-11-29T11:00:00.000Z")] }), M({ marks: [mark("A", "objected", "2026-11-29T11:00:00Z")] }));
  assert.equal(same.counts.marksSameTime, 1); assert.equal(items(same, "marks")[0].mark, "objected", "the same instant: the more doubtful word wins");
  const later = await MG(M({ marks: [mark("A", "followed", "2026-11-29T11:00:00.25Z")] }), M({ marks: [mark("A", "objected", "2026-11-29T11:00:00.5Z")] }));
  assert.equal(items(later, "marks")[0].mark, "objected");
  const earlier = await MG(M({ marks: [mark("A", "followed", "2026-11-29T11:00:00.5Z")] }), M({ marks: [mark("A", "objected", "2026-11-29T11:00:00.25Z")] }));
  assert.equal(items(earlier, "marks")[0].mark, "followed");
});

test("WM2c ANY order of loading gives the same marks: the three-computer case in all 6 orders, the three-word tie, and loading twice", async () => {
  const mk = (word, t) => M({ marks: [mark("A", word, t)] });
  const T15 = "2026-11-29T11:30:00.000Z";
  const files = [mk("followed", T1), mk("followed", T2), mk("objected", T15)];
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const seen = new Set();
  for (const [x, y, z] of perms) { const r1 = await MG(files[x], files[y]); const r2 = await MG(r1.model, files[z]); seen.add(JSON.stringify(items(r2, "marks"))); }
  assert.equal(seen.size, 1, [...seen].join(" | ")); assert.deepEqual(JSON.parse([...seen][0]), [mark("A", "followed", T2)], "the newest mark wins, whatever the word");
  const tie = [mk("followed", T1), mk("not sure", T1), mk("objected", T1)]; const seen2 = new Set();
  for (const [x, y, z] of perms) { const r1 = await MG(tie[x], tie[y]); const r2 = await MG(r1.model, tie[z]); seen2.add(JSON.stringify(items(r2, "marks"))); }
  assert.equal(seen2.size, 1); assert.equal(JSON.parse([...seen2][0])[0].mark, "objected");
  const ab = await MG(tie[0], tie[1]), ba = await MG(tie[1], tie[0]); assert.equal(items(ab, "marks")[0].mark, "not sure"); assert.deepEqual(items(ab, "marks"), items(ba, "marks"));
  const once = await MG(files[0], files[2]), twice = await MG(once.model, files[2]); assert.deepEqual(items(twice, "marks"), items(once, "marks")); assert.equal(twice.counts.update + twice.counts.add + twice.counts.marksSameTime, 0);
});

/* ---- reviewer-fairy round 1 on b446aa6 (folded cells first) ---- */
test("WM7b the kept total cap: an incoming kept entry that would pass the reader's 1 MiB total is not added, is counted in keptOverCap, and the result is still writable", async () => {
  const big = (n) => Object.fromEntries(["a", "b", "c"].map((c) => ["zz_" + n + c, { p: "x".repeat(200000) }]));
  const cur = M({ kept: big("c") }), inc = M({ kept: big("i") });
  const r = await MG(cur, inc);
  const total = r.model.kept.reduce((n, k) => n + k.bytes, 0);
  assert.ok(total <= 1048576, "kept total " + total);
  assert.equal(r.counts.keptAdded, 2); assert.equal(r.counts.keptOverCap, 1); assert.equal(r.model.kept.length, 5);
  const w = writeProfile(r.model, { saved: SAVED }); assert.equal(w.ok, true, w.ok ? "" : w.code);
  const small = await MG(M({ kept: { zz_a: [1] } }), M({ kept: { zz_b: [2] } })); assert.equal(small.counts.keptOverCap, 0); assert.equal(small.counts.keptAdded, 1);
});

test("WM10b loading twice with an opened list that was cut: the model is unchanged and the second load counts no add and no update (only the items that survive the cut are counted)", async () => {
  const t = (i) => new Date(Date.parse(T0) + i * 1000).toISOString();
  const A = M({ opened: Array.from({ length: 15 }, (_, i) => op("A" + String(i).padStart(2, "0"), t(100 + i))) });
  const B = M({ opened: Array.from({ length: 15 }, (_, i) => op("B" + String(i).padStart(2, "0"), t(i))) });
  const once = await MG(A, B);
  assert.equal(items(once, "opened").length, 20); assert.equal(once.counts.openedCut, 10); assert.deepEqual(once.counts.bySection.opened, { add: 5, update: 0, unchanged: 0 });
  const twice = await MG(once.model, B);
  assert.deepEqual(items(twice, "opened"), items(once, "opened")); assert.deepEqual(twice.counts.bySection.opened, { add: 0, update: 0, unchanged: 5 });
});

test("WM4f a conflict whose copy is already present, with the INCOMING note newer: it takes the id (counted as an update, not a conflict) and the copy stays", async () => {
  const curNote = note(1, "CUR", T1), copyOfCur = { ...curNote, id: copyId(curNote), copy_of: id(1) };
  const r = await MG(M({ notes: [curNote, copyOfCur] }), M({ notes: [note(1, "INC", T2)] }));
  assert.deepEqual(items(r, "notes").map((n) => n.text), ["INC", "CUR"]); assert.equal(r.counts.noteConflicts, 0); assert.deepEqual(r.counts.bySection.notes, { add: 0, update: 1, unchanged: 0 });
});

test("WM14b a model that did not come from the reader is refused as bad-input: a kept entry without a string name and raw, settings that is not an object", async () => {
  const good = M({});
  for (const k of [[5], [null], [{ name: "zz_a" }], [{ raw: "1" }], [{ name: 5, raw: "1" }], [{ name: "zz_a", raw: 5 }]]) {
    for (const side of ["cur", "inc"]) { const bad = clone(good); bad.kept = k; const r = side === "cur" ? await mergeProfile(bad, good) : await mergeProfile(good, bad); assert.equal(r.ok, false, JSON.stringify(k) + side); assert.equal(r.code, "bad-input", JSON.stringify(k) + side); }
  }
  for (const s of [undefined, null, 5, "x", []]) { const bad = clone(good); bad.sections.settings = s; const r = await mergeProfile(bad, good); assert.equal(r.ok, false, JSON.stringify(s)); assert.equal(r.code, "bad-input"); }
});

/* ---- Aleph's colleague read on b1322bb ---- */
test("WM7c the kept size is measured from the raw text, not trusted from a `bytes` field: hand-built entries that claim bytes: 1 cannot get past the 1 MiB cap", async () => {
  /* the reader would refuse these models (they are over its own cap), so they are built small and made big afterwards, as a hand-built model with a stale `bytes` would be */
  const handBuilt = (n, count) => { const m = M({ kept: Object.fromEntries(Array.from({ length: count }, (_, i) => ["zz_" + n + String.fromCharCode(97 + i), [1]])) }); for (const k of m.kept) { k.raw = '{"p":"' + "x".repeat(250000) + '"}'; k.bytes = 1; } return m; };
  const r = await MG(M({}), handBuilt("i", 5));
  const real = r.model.kept.reduce((n, k) => n + new TextEncoder().encode(k.raw).length, 0);
  assert.ok(real <= 1048576, "real kept bytes " + real); assert.equal(r.counts.keptAdded, 4); assert.equal(r.counts.keptOverCap, 1);
  const w = writeProfile(r.model, { saved: SAVED }); assert.equal(w.ok, true, w.ok ? "" : w.code);
  const r2 = await MG(handBuilt("c", 1), handBuilt("j", 5)); assert.equal(r2.counts.keptAdded, 3, "current's stale bytes do not count as 1 either");
});

test("WM17 (Ariadne 43324, A: refuse) two profiles that each fit the 10 MiB limit but merge over it give too-big-to-save, with no model and the inputs untouched; the check is the writer's own, so a pair that fits merges as before", async () => {
  const mkBig = (tag, n) => M({ notes: Array.from({ length: n }, (_, i) => note(tag * 1000 + i + 1, String.fromCharCode(97 + (i % 26)).repeat(20000), T1)) });
  const a = mkBig(1, 300), b = mkBig(2, 300), c = mkBig(3, 100);
  for (const m of [a, b]) { const w = writeProfile(m, { saved: SAVED }); assert.equal(w.ok, true, "each side alone is writable: " + (w.ok ? "" : w.code)); }
  const before = JSON.stringify([a, b]);
  const r = await mergeProfile(a, b);
  assert.equal(r.ok, false); assert.equal(r.code, "too-big-to-save"); assert.ok(typeof r.message === "string" && r.message.length > 10); assert.ok(!("model" in r) && !("counts" in r));
  assert.equal(JSON.stringify([a, b]), before, "nothing was changed");
  const fits = await mergeProfile(a, c); assert.equal(fits.ok, true, fits.ok ? "" : fits.code);
  assert.equal(writeProfile(fits.model, { saved: SAVED }).ok, true);
});
