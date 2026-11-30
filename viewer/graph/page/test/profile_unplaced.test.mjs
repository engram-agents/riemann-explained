/* The profile section `unplaced_sky_marks` (profile design v1.5d; Ariadne 43694 A and 43723). Written BEFORE the code (contract-first).
   Shape: sections.unplaced_sky_marks = null | { v:1, node_order_sha256: 64 lower-case hex | null, marks: { <key 1 to 6 digits>: <string of at most 32 code points> } }, a single-value section like `stopped` (null when absent).
   CONTRACT
     U1  SECTION_VERSIONS.unplaced_sky_marks is 1; the writer puts the member after `settings`; a null or absent section is not written at all (like `stopped`).
     U2  readProfile: a good section is read as it is (a null hash and a hex hash both), is NOT also listed in profile.kept, and report.unplacedSkyMarks is the number of keys.
     U3  an absent section reads as null with report.unplacedSkyMarks 0 (every older file).
     U4  a value of the wrong shape (a key that is not 1 to 6 digits, a value that is not a string or is over 32 code points, a hash that is not 64 lower-case hex or null, marks not a plain object, a missing marks or hash member) makes THAT section unreadable: it reads as null, report.unreadable counts it, report.unplacedSkyMarks is 0, and the rest of the file loads untouched. An extra member inside the section is dropped and counted in report.dropped.fields.
     U5  caps: 12,000 keys are allowed and 12,001 are not; the section's raw value text may be at most 262,144 UTF-8 bytes and one byte more is not. Over a cap: that section only is unreadable and counted; the file loads.
     U6  writeProfile: a section that reads back exactly is written and round-trips; one that does not (any U4 shape, over a U5 cap, v other than 1) is refused as bad-model.
     U7  mergeProfile: the current model's section wins when it has one; else the incoming one is taken; never merged key by key. */
import test from "node:test";
import assert from "node:assert/strict";
import { readProfile, writeProfile, SECTION_VERSIONS } from "../profile.js";
import { mergeProfile } from "../profilemerge.js";

const T0 = "2026-11-29T10:00:00.000Z";
const HEX = "0123456789abcdef".repeat(4);
const baseSections = () => ({ marks: { v: 1, items: [{ star: "Name.a", step: null, mark: "followed", updated: T0 }] }, notes: { v: 1, items: [] }, bookmarks: { v: 1, items: [] }, opened: { v: 1, items: [] }, settings: { v: 1, values: {} } });
const fileText = (unplaced, extra = {}) => JSON.stringify({ format: "rdesk-profile", v: 1, saved: T0, sections: { ...baseSections(), ...(unplaced === undefined ? {} : { unplaced_sky_marks: unplaced }), ...extra } });
const sec = (marks, hash = null, more = {}) => ({ v: 1, node_order_sha256: hash, marks, ...more });
const rd = (unplaced) => readProfile(fileText(unplaced));
const model = (unplaced) => { const r = rd(unplaced); assert.equal(r.ok, true, r.ok ? "" : r.code); return r.profile; };
const wr = (profile) => writeProfile(profile, { saved: T0 });

test("U1 the section has version 1 and is written after settings; null or absent is not written", () => {
  assert.equal(SECTION_VERSIONS.unplaced_sky_marks, 1);
  const m = model(sec({ 3: "in progress" })); const w = wr(m); assert.equal(w.ok, true, w.code);
  const order = [...w.text.matchAll(/^"(marks|notes|bookmarks|opened|stopped|settings|unplaced_sky_marks)":/gm)].map((x) => x[1]); assert.deepEqual(order, ["marks", "notes", "bookmarks", "opened", "settings", "unplaced_sky_marks"]);
  const none = wr(model(undefined)); assert.equal(none.ok, true); assert.ok(!none.text.includes("unplaced_sky_marks"));
  const asNull = model(undefined); asNull.sections.unplaced_sky_marks = null; const nw = wr(asNull); assert.equal(nw.ok, true); assert.ok(!nw.text.includes("unplaced_sky_marks"));
  const undef = model(undefined); delete undef.sections.unplaced_sky_marks; assert.equal(wr(undef).ok, true);
});

test("U2 a good section is read as it is, is not also kept as unknown, and is counted by its keys", () => {
  for (const hash of [null, HEX]) {
    const r = rd(sec({ 3: "in progress", 12: "understood", "000": "objected" }, hash)); assert.equal(r.ok, true);
    assert.deepEqual(r.profile.sections.unplaced_sky_marks, { v: 1, node_order_sha256: hash, marks: { 3: "in progress", 12: "understood", "000": "objected" } });
    assert.equal(r.report.unplacedSkyMarks, 3); assert.equal(r.profile.kept.length, 0); assert.equal(r.report.unreadable, 0);
  }
  const empty = rd(sec({})); assert.equal(empty.ok, true); assert.equal(empty.report.unplacedSkyMarks, 0); assert.equal(empty.profile.sections.unplaced_sky_marks, null, "a valid section with no marks reads as null (Ariadne: nothing to keep)"); assert.equal(empty.report.unreadable, 0, "readable, not unreadable"); assert.equal(empty.profile.kept.length, 0);
  assert.equal(rd(sec({}, HEX)).profile.sections.unplaced_sky_marks, null); assert.equal(rd({ v: 1, node_order_sha256: "ABC", marks: {} }).report.unreadable, 1, "an empty section of the wrong shape is still unreadable");
  const w = "x".repeat(32); assert.equal(rd(sec({ 1: w })).report.unplacedSkyMarks, 1, "32 code points is allowed"); assert.equal(rd(sec({ 1: "\u{1F600}".repeat(32) })).report.unplacedSkyMarks, 1, "32 code points of 4 bytes each is allowed");
});

test("U3 an absent section reads as null with a count of 0", () => {
  const r = rd(undefined); assert.equal(r.ok, true); assert.equal(r.profile.sections.unplaced_sky_marks, null); assert.equal(r.report.unplacedSkyMarks, 0); assert.equal(r.report.unreadable, 0);
});

test("U4 a wrong shape makes the section unreadable (null, counted); the rest of the file loads; an extra member is dropped and counted", () => {
  const bad = [sec({ abc: "a" }), sec({ 1234567: "a" }), sec({ "-1": "a" }), sec({ "1.5": "a" }), sec({ "": "a" }), sec({ 1: 5 }), sec({ 1: { a: 1 } }), sec({ 1: ["x"] }), sec({ 1: null }), sec({ 1: "x".repeat(33) }), sec({ 1: "\u{1F600}".repeat(33) }),
    sec({ 1: "a" }, "ABC"), sec({ 1: "a" }, HEX.toUpperCase()), sec({ 1: "a" }, HEX + "0"), sec({ 1: "a" }, 5), { v: 1, marks: { 1: "a" } }, sec([]), sec("x"), sec(null), { v: 1, node_order_sha256: null }, { v: 1, marks: {} }];
  for (const b of bad) {
    const r = readProfile(JSON.stringify({ format: "rdesk-profile", v: 1, saved: T0, sections: { ...baseSections(), unplaced_sky_marks: b } })); assert.equal(r.ok, true, JSON.stringify(b));
    assert.equal(r.profile.sections.unplaced_sky_marks, null, JSON.stringify(b)); assert.equal(r.report.unreadable, 1, JSON.stringify(b)); assert.equal(r.report.unplacedSkyMarks, 0);
    assert.equal(r.profile.sections.marks.items.length, 1, "the rest of the file loads");
  }
  const extra = rd(sec({ 1: "a" }, null, { more: 1 })); assert.equal(extra.ok, true); assert.deepEqual(extra.profile.sections.unplaced_sky_marks.marks, { 1: "a" }); assert.equal(extra.report.dropped.fields, 1); assert.equal(extra.report.unreadable, 0);
});

/* a section text of exactly `bytes` UTF-8 bytes: 6-digit keys with 32-character words, the last word shortened or lengthened to land on the size */
function sectionOfBytes(bytes) {
  const marks = {}; let n = 0;
  const text = () => JSON.stringify(sec(marks)); const size = () => Buffer.byteLength(text(), "utf8");
  while (size() + 6 + 32 + 6 < bytes && n < 11000) { marks[100000 + n] = "x".repeat(32); n += 1; }
  const gap = bytes - size(); const key = String(100000 + n); marks[key] = "y".repeat(Math.max(1, gap - (key.length + 6)));
  assert.equal(Buffer.byteLength(JSON.stringify(sec(marks)), "utf8"), bytes, "fixture lands on the size"); return marks;
}

test("U5 caps: 12,000 keys fit and 12,001 do not; 262,144 bytes fit and 262,145 do not; over a cap only that section is lost", () => {
  const keys = (n) => { const m = {}; for (let i = 0; i < n; i++) m[i] = "a"; return m; };
  const ok12 = rd(sec(keys(12000))); assert.equal(ok12.ok, true); assert.equal(ok12.report.unplacedSkyMarks, 12000); assert.equal(ok12.report.unreadable, 0);
  const over = rd(sec(keys(12001))); assert.equal(over.ok, true); assert.equal(over.profile.sections.unplaced_sky_marks, null); assert.equal(over.report.unreadable, 1); assert.equal(over.profile.sections.marks.items.length, 1);
  const fit = sectionOfBytes(262144); const f = rd(sec(fit)); assert.equal(f.ok, true); assert.equal(f.report.unreadable, 0, "262,144 bytes is allowed"); assert.ok(f.report.unplacedSkyMarks > 5000);
  const one = sectionOfBytes(262145); const o = rd(sec(one)); assert.equal(o.ok, true); assert.equal(o.profile.sections.unplaced_sky_marks, null); assert.equal(o.report.unreadable, 1, "262,145 bytes is not"); assert.equal(o.profile.sections.marks.items.length, 1);
});

test("U6 the writer writes what reads back exactly and refuses the rest as bad-model", () => {
  for (const hash of [null, HEX]) {
    const m = model(sec({ 3: "in progress", 12: "understood" }, hash)); const w = wr(m); assert.equal(w.ok, true, w.code);
    const back = readProfile(w.text); assert.equal(back.ok, true); assert.deepEqual(back.profile.sections.unplaced_sky_marks, m.sections.unplaced_sky_marks); assert.equal(wr(back.profile).text, w.text, "idempotent");
  }
  const badValues = [sec({ abc: "a" }), sec({ 1234567: "a" }), sec({ 1: 5 }), sec({ 1: "x".repeat(33) }), sec({ 1: "a" }, "ABC"), { v: 1, marks: { 1: "a" } }, sec([]), { v: 2, node_order_sha256: null, marks: {} }, sec({ 1: "a" }, null, { more: 1 })];
  for (const b of badValues) { const m = model(undefined); m.sections.unplaced_sky_marks = b; const r = wr(m); assert.equal(r.ok, false, JSON.stringify(b)); assert.equal(r.code, "bad-model", JSON.stringify(b)); }
  for (const e of [sec({}), sec({}, HEX)]) { const m = model(undefined); m.sections.unplaced_sky_marks = e; const w = wr(m); assert.equal(w.ok, true, "an empty section is not an error"); assert.ok(!w.text.includes("unplaced_sky_marks"), "and it is never written"); }
  for (const e of [{ v: 1, node_order_sha256: "ABC", marks: {} }, { v: 1, marks: {} }, { v: 2, node_order_sha256: null, marks: {} }, { v: 1, node_order_sha256: null, marks: {}, more: 1 }]) { const m = model(undefined); m.sections.unplaced_sky_marks = e; const w = wr(m); assert.equal(w.ok, false, "a malformed empty section is refused, not silently omitted: " + JSON.stringify(e)); assert.equal(w.code, "bad-model"); }
  const keys = {}; for (let i = 0; i < 12001; i++) keys[i] = "a"; const big = model(undefined); big.sections.unplaced_sky_marks = sec(keys); assert.equal(wr(big).code, "bad-model");
  const bytes = model(undefined); bytes.sections.unplaced_sky_marks = sec(sectionOfBytes(262145)); assert.equal(wr(bytes).code, "bad-model");
  const edge = model(undefined); edge.sections.unplaced_sky_marks = sec(sectionOfBytes(262144)); assert.equal(wr(edge).ok, true);
});

test("U7 merge: the current section wins when it has one, else the incoming one is taken; never merged key by key", async () => {
  const A = sec({ 1: "objected", 2: "in progress" }, HEX), B = sec({ 2: "understood", 3: "not sure" }, null);
  const cur = (x) => model(x);
  let r = await mergeProfile(cur(A), cur(B)); assert.equal(r.ok, true); assert.deepEqual(r.model.sections.unplaced_sky_marks, A);
  r = await mergeProfile(cur(undefined), cur(B)); assert.equal(r.ok, true); assert.deepEqual(r.model.sections.unplaced_sky_marks, B);
  r = await mergeProfile(cur(A), cur(undefined)); assert.equal(r.ok, true); assert.deepEqual(r.model.sections.unplaced_sky_marks, A);
  r = await mergeProfile(cur(undefined), cur(undefined)); assert.equal(r.ok, true); assert.equal(r.model.sections.unplaced_sky_marks, null);
  const w = wr(r.model); assert.equal(w.ok, true);
});

test("U5b the byte cap counts UTF-8 BYTES, not characters: a section of 4-byte words that is under 262,144 characters but over 262,144 bytes is unreadable; one under both is read", () => {
  const word = "\u{1F600}".repeat(8); /* 32 bytes, 16 UTF-16 units, 8 code points */
  const mk = (n) => { const m = {}; for (let i = 0; i < n; i++) m[100000 + i] = word; return m; };
  /* each entry is about 6+2+1+34+1 = 44 text chars (about 60 bytes with the emoji): 6000 entries is ~168,000 chars and ~264,000 bytes */
  const text = JSON.stringify(sec(mk(6000))); assert.ok(text.length < 262144 && Buffer.byteLength(text, "utf8") > 262144, "fixture: under in characters, over in bytes");
  const over = rd(sec(mk(6000))); assert.equal(over.ok, true); assert.equal(over.profile.sections.unplaced_sky_marks, null); assert.equal(over.report.unreadable, 1);
  const fine = rd(sec(mk(3000))); assert.equal(fine.report.unreadable, 0); assert.equal(fine.report.unplacedSkyMarks, 3000);
});

/* a section the current model holds as a NEWER version is kept raw; it blocks the incoming v1 section, and the other way round */
const newer = () => model({ v: 2, node_order_sha256: null, marks: { 1: "a" }, future: true });
test("U7b a newer-version unplaced_sky_marks held by the current model blocks the incoming section (kept unchanged, counted as kept-skipped)", async () => {
  const cur = newer(); assert.equal(cur.sections.unplaced_sky_marks, null); assert.equal(cur.kept.length, 1); assert.equal(cur.kept[0].name, "unplaced_sky_marks");
  const r = await mergeProfile(cur, model(sec({ 2: "understood" }))); assert.equal(r.ok, true);
  assert.equal(r.model.sections.unplaced_sky_marks, null, "the incoming v1 section is not taken over the newer one"); assert.deepEqual(r.model.kept.map((k) => k.name), ["unplaced_sky_marks"]); assert.equal(r.model.kept[0].raw, cur.kept[0].raw);
  assert.equal(r.counts.keptSkipped, 1);
});

test("U7c an incoming newer-version unplaced_sky_marks is skipped when the current model already has a v1 section; the current section stays", async () => {
  const A = sec({ 1: "objected" }); const r = await mergeProfile(model(A), newer()); assert.equal(r.ok, true);
  assert.deepEqual(r.model.sections.unplaced_sky_marks, A); assert.equal(r.model.kept.length, 0); assert.equal(r.counts.keptSkipped, 1);
});

/* reviewer-fairy round 1 on PR 298 */
test("U7d merge counts: bySection.unplaced_sky_marks says add when the incoming section was taken, unchanged when the current one stayed, and nothing otherwise; the totals include it", async () => {
  const A = sec({ 1: "objected" }), B = sec({ 2: "understood" });
  let r = await mergeProfile(model(undefined), model(B)); assert.equal(r.counts.unplacedSkyMarksSkipped, 0); assert.deepEqual(r.counts.bySection.unplaced_sky_marks, { add: 1, update: 0, unchanged: 0 }); const totalAdd = r.counts.add; assert.ok(totalAdd >= 1);
  r = await mergeProfile(model(A), model(B)); assert.deepEqual(r.counts.bySection.unplaced_sky_marks, { add: 0, update: 0, unchanged: 1 }); assert.equal(r.counts.unplacedSkyMarksSkipped, 1, "the incoming marks were not loaded, and the counts say so");
  r = await mergeProfile(model(A), model(undefined)); assert.deepEqual(r.counts.bySection.unplaced_sky_marks, { add: 0, update: 0, unchanged: 0 }); assert.equal(r.counts.unplacedSkyMarksSkipped, 0, "nothing incoming, nothing skipped");
  r = await mergeProfile(model(undefined), model(undefined)); assert.deepEqual(r.counts.bySection.unplaced_sky_marks, { add: 0, update: 0, unchanged: 0 });
  const base = await mergeProfile(model(undefined), model(undefined)); const withB = await mergeProfile(model(undefined), model(B)); assert.equal(withB.counts.add, base.counts.add + 1, "the total add count includes the section");
});

test("U7e an empty section reads as null, so by construction it never beats one with marks: current-empty vs incoming-with-marks takes the incoming; two empties are null and count nothing; a non-empty current one still wins", async () => {
  const E = sec({}), B = sec({ 2: "understood" }, HEX), A = sec({ 1: "objected" });
  let r = await mergeProfile(model(E), model(B)); assert.deepEqual(r.model.sections.unplaced_sky_marks, B); assert.deepEqual(r.counts.bySection.unplaced_sky_marks, { add: 1, update: 0, unchanged: 0 });
  r = await mergeProfile(model(E), model(sec({}, HEX))); assert.equal(r.model.sections.unplaced_sky_marks, null); assert.deepEqual(r.counts.bySection.unplaced_sky_marks, { add: 0, update: 0, unchanged: 0 }, "two empty sections count nothing");
  r = await mergeProfile(model(A), model(B)); assert.deepEqual(r.model.sections.unplaced_sky_marks, A);
  r = await mergeProfile(model(B), model(E)); assert.deepEqual(r.model.sections.unplaced_sky_marks, B);
});

test("U8 three shapes are refused for the WHOLE file by the scanner, as for every section (not only this section): a __proto__ or constructor key in marks, a repeated key in marks, a null member", () => {
  const raw = (member) => '{"format":"rdesk-profile","v":1,"saved":"' + T0 + '","sections":{"marks":{"v":1,"items":[]},"notes":{"v":1,"items":[]},"bookmarks":{"v":1,"items":[]},"opened":{"v":1,"items":[]},"settings":{"v":1,"values":{}},"unplaced_sky_marks":' + member + "}}";
  const refusal = (text) => { const r = readProfile(text); assert.equal(r.ok, false, text); return r.code; };
  assert.equal(refusal(raw('{"v":1,"node_order_sha256":null,"marks":{"__proto__":"a"}}')), "forbidden-key");
  assert.equal(refusal(raw('{"v":1,"node_order_sha256":null,"marks":{"constructor":"a"}}')), "forbidden-key");
  assert.equal(refusal(raw('{"v":1,"node_order_sha256":null,"marks":{"1":"a","1":"b"}}')), "duplicate-key");
  assert.equal(refusal(raw('{"v":1,"node_order_sha256":null,"marks":{},"marks":{}}')), "duplicate-key");
  assert.equal(refusal(raw("null")), "bad-section");
});

test("U5c the byte cap is measured on the member's raw TEXT in the file, not on the value: a small section padded with whitespace past 262,144 bytes is unreadable, and the same section without the padding is read", () => {
  const compact = '{"v":1,"node_order_sha256":null,"marks":{"1":"a"}}';
  const file = (member) => '{"format":"rdesk-profile","v":1,"saved":"' + T0 + '","sections":{"marks":{"v":1,"items":[]},"notes":{"v":1,"items":[]},"bookmarks":{"v":1,"items":[]},"opened":{"v":1,"items":[]},"settings":{"v":1,"values":{}},"unplaced_sky_marks":' + member + "}}";
  const ok = readProfile(file(compact)); assert.equal(ok.ok, true); assert.equal(ok.report.unplacedSkyMarks, 1);
  const padded = readProfile(file(compact.slice(0, -1) + " ".repeat(262200) + "}")); assert.equal(padded.ok, true); assert.equal(padded.profile.sections.unplaced_sky_marks, null); assert.equal(padded.report.unreadable, 1);
  const edge = readProfile(file(compact.slice(0, -1) + " ".repeat(262144 - compact.length) + "}")); assert.equal(Buffer.byteLength(compact.slice(0, -1) + " ".repeat(262144 - compact.length) + "}", "utf8"), 262144); assert.equal(edge.report.unreadable, 0, "exactly 262,144 raw bytes is allowed");
});

test("U7f an EMPTY current section reads as null, so it does not block an incoming newer-version section: that one is added as kept (and the merge does not refuse)", async () => {
  const r = await mergeProfile(model(sec({})), newer()); assert.equal(r.ok, true, r.code);
  assert.equal(r.model.sections.unplaced_sky_marks, null); assert.deepEqual(r.model.kept.map((k) => k.name), ["unplaced_sky_marks"]); assert.equal(r.counts.keptSkipped, 0); assert.equal(r.counts.keptAdded, 1);
});
