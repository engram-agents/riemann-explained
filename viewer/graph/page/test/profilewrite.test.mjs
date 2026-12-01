/* profile.js, PART B: WRITING a profile file (profile design v1.3, rules 1-5 and 9: kept sections come back byte for byte, round trip). Written BEFORE the code (contract-first).
   Stacked on part A (readProfile). Merge (C) and the store bridge (D) come later.
   CONTRACT
     writeProfile(profile, opts) -> { ok:true, text, bytes }  or  { ok:false, code, message }.   It NEVER throws, for any input.
       profile = the model readProfile gives (profile.sections, profile.kept; profile.proof is kept; profile.order, profile.unreadable, profile.saved, profile.written_by, profile.v and every other field are IGNORED).
       opts.saved (required): an ISO time (YYYY-MM-DDTHH:MM:SS, optional .1-3 fraction digits, final Z, a real calendar date): it is the file's "saved". opts.writtenBy (optional): a string of at most 80 code points; absent or "" writes no written_by.
     WP1  EXPORTS: the exports of part A plus writeProfile, exactly. MESSAGES gains "bad-model" and "too-big-to-save" ("bad-input" is already there for the reader); these three are the only codes a refusal of writeProfile has. An unexpected internal error is answered "bad-model", never thrown.
     WP2  THE TEXT. Members one per line, separated by ",\n", the whole file ending with "\n". In this order: "format":"rdesk-profile", "v":1, "saved":<opts.saved>, "written_by":<opts.writtenBy> (only when non-empty), "proof":{"repo":..,"commit":..} (only when profile.proof is not null), then "sections":{ ... } with one member per line:
          the KNOWN sections in this fixed order: marks, notes, bookmarks, opened, stopped (only when not null), settings; each value is JSON.stringify of the section (compact, keys in the order readProfile builds them: marks item star, step, mark, updated; notes: the store's record order v, id, created, updated, anchor, text (copy_of last when present); bookmarks star, added; opened star, last; stopped v, star, step, at; settings v, values);
          then the KEPT sections, in profile.kept order, each as "<name>":<raw> where raw is the kept entry's text EXACTLY as given (byte for byte; not re-serialised, not trimmed). A known section whose name is also a kept name (a NEWER version kept raw) is NOT written as a known one: never two members of one name.
     WP3  ROUND TRIP (design rule 9): for every text the reader accepts, readProfile(writeProfile(readProfile(text).profile).text) gives the same sections, the same kept entries (same raw, same order), the same proof and report.dropped all zero; writing that again gives the SAME text (idempotent). Unreadable items are not written (they are not part of the profile). Unknown top-level fields are not written.
     WP4  A MODEL THAT THE READER WOULD NOT TAKE BACK CLEAN is refused: writeProfile builds the text, then reads it with readProfile; if that read is not ok, or drops or lists anything (report.dropped.* not all zero, unreadable not empty), or the sections or kept entries differ from the input's, the answer is code "bad-model" and no text. This catches a bad star, a duplicate, a missing step, an invalid note, an opened list over 20, a kept entry that is not valid JSON, a kept entry whose name is a known name while that known section is not empty, kept sections over the bounds, a bad proof, and so on, with ONE rule.
     WP5  "bad-input" (nothing built): profile is not a plain object, profile.sections is not a plain object, or profile.kept is not an array, opts is not a plain object, opts.saved is not an ISO time, opts.writtenBy is present and not a string of at most 80 code points.
     WP6  "too-big-to-save": a text over MAX_BYTES (10 MiB, the scanner's limit, in UTF-8 bytes) is refused with this code, checked before the read-back.
     WP7  Pure: the model is not mutated (a deep copy compared after), the same inputs give the same text, no module state.
     WP8  profile.js still has the part-A hygiene (imports exactly marks.js, privatenotes.js, profilescan.js; no JSON.parse; none of the banned substrings of RP10b). */
import test from "node:test";
import assert from "node:assert/strict";
import * as pr from "../profile.js";
import { scanProfile, MAX_BYTES } from "../profilescan.js";

const { readProfile, writeProfile, MESSAGES } = pr;
const T = "2026-11-29T12:00:00.000Z", T2 = "2026-11-30T09:30:00Z", SAVED = "2026-12-01T08:00:00.000Z", H12 = "0123456789ab";
const NOTE = { v: 1, id: "0123456789abcdef0123456789abcdef", created: T, updated: T, anchor: { statement: "New.grh", pin: "p1", step: null }, text: "hello" };
const NOTE2 = { ...NOTE, id: "fedcba9876543210fedcba9876543210", text: "two é \u{1F600}" };
const MARK = { star: "New.grh", step: null, mark: "followed", updated: T };
const file = (sections, extra = {}) => JSON.stringify({ format: "rdesk-profile", v: 1, saved: T, written_by: "Riemann reader beta 1", proof: { repo: "lsernau/grh-lean", commit: "abc123" }, ...extra, sections });
const rawFile = (sectionsText) => `{"format":"rdesk-profile","v":1,"saved":"${T}","sections":${sectionsText}}`;
const RICH = file({ marks: { v: 1, items: [MARK, { star: "Nat.Prime.two_le", step: H12, mark: "not sure", updated: T2 }] }, notes: { v: 1, items: [NOTE, NOTE2] }, bookmarks: { v: 1, items: [{ star: "New.grh", added: T }] }, opened: { v: 1, items: [{ star: "New.grh", last: T2 }] }, stopped: { v: 1, star: "New.grh", step: H12, at: T }, settings: { v: 1, values: {} } });
const read = (t) => { const r = readProfile(t); assert.equal(r.ok, true, r.ok ? "" : r.code); return r.profile; };
const W = (p, o = { saved: SAVED }) => { const r = writeProfile(p, o); assert.equal(r.ok, true, r.ok ? "" : r.code + ": " + r.message); return r; };
const BADW = (p, code, o = { saved: SAVED }) => { const r = writeProfile(p, o); assert.equal(r.ok, false, "expected a refusal: " + code); assert.equal(r.code, code, r.message); assert.ok(typeof r.message === "string" && r.message.length > 0); assert.ok(!("text" in r)); assert.ok(!/\n\s+at /.test(r.message)); return r; };
const clone = (x) => JSON.parse(JSON.stringify(x));

test("WP1 exports: part A's plus writeProfile; the new refusal codes have sentences", () => {
  assert.deepEqual(Object.keys(pr).sort(), ["ENVELOPE_V", "KEPT_MAX_EACH", "KEPT_MAX_TOTAL", "LOCAL_READINGS_MAX", "MARK_WORDS", "MESSAGES", "SECTION_VERSIONS", "compareTimes", "readProfile", "writeProfile"]);
  for (const c of ["bad-input", "bad-model", "too-big-to-save"]) assert.ok(typeof MESSAGES[c] === "string" && MESSAGES[c].length > 10, c);
});

test("WP2 the exact text: member order, one member per line, compact sections, kept raw last, a trailing newline", () => {
  const model = read(rawFile('{"future_thing":{ "b" :[1 , 2 ],\r\n "a":"x" },"marks":{"v":1,"items":[{"star":"A","step":null,"mark":"objected","updated":"' + T + '"}]},"zz_other":[ true,null ]}'));
  model.proof = { repo: "lsernau/grh-lean", commit: "abc123" };
  const r = W(model, { saved: SAVED, writtenBy: "Riemann reader beta 1" });
  const want = '{\n"format":"rdesk-profile",\n"v":1,\n"saved":"' + SAVED + '",\n"written_by":"Riemann reader beta 1",\n"proof":{"repo":"lsernau/grh-lean","commit":"abc123"},\n"sections":{\n'
    + '"marks":{"v":1,"items":[{"star":"A","step":null,"mark":"objected","updated":"' + T + '"}]},\n"notes":{"v":1,"items":[]},\n"bookmarks":{"v":1,"items":[]},\n"opened":{"v":1,"items":[]},\n"settings":{"v":1,"values":{}},\n'
    + '"future_thing":{ "b" :[1 , 2 ],\r\n "a":"x" },\n"zz_other":[ true,null ]\n}\n}\n';
  assert.equal(r.text, want); assert.equal(r.bytes, Buffer.byteLength(want));
  const noOpt = W(read(rawFile("{}")), { saved: SAVED }); assert.ok(!noOpt.text.includes("written_by") && !noOpt.text.includes('"proof"') && !noOpt.text.includes('"stopped"'));
  const withStopped = W(read(file({ stopped: { v: 1, star: "A", step: null, at: T } }))).text; assert.ok(withStopped.includes('"stopped":{"v":1,"star":"A","step":null,"at":"' + T + '"}'));
});

test("WP3a round trip: read, write, read gives the same sections, kept entries and proof, nothing dropped; the second write is the same text", () => {
  const raw = RICH.replace('"settings":', '"future_thing":{ "odd" : [1,\n2 ] },"settings":');
  const m1 = read(raw); const w1 = W(m1); const m2 = read(w1.text);
  assert.deepEqual(m2.sections, m1.sections); assert.deepEqual(m2.kept.map((k) => [k.name, k.reason, k.raw]), m1.kept.map((k) => [k.name, k.reason, k.raw])); assert.deepEqual(m2.proof, m1.proof);
  const rr = readProfile(w1.text); assert.deepEqual(rr.report.dropped, { fields: 0, items: 0, inProgress: 0 }); assert.equal(rr.report.unreadable, 0);
  assert.equal(W(m2).text, w1.text, "idempotent"); assert.equal(W(read(W(m2).text)).text, w1.text);
});

test("WP3b kept sections come back BYTE for byte, in order, after the known sections; the scanner agrees on their spans", () => {
  const raws = ['{ "b" :[1 , 2 ],\r\n\t"a":"x\\"}\\u0000é\u{1F600}" }', '[ true,null , {"k" :1} ]', '  "a string"'.trim(), "-0.50E+2"];
  const names = ["future_thing", "zz_other", "aa_third", "bb_fourth"];
  const raw = rawFile("{" + names.map((n, i) => '"' + n + '":' + raws[i]).join(",") + "}"); const m = read(raw); assert.deepEqual(m.kept.map((k) => k.raw), raws);
  const out = W(m).text; const s = scanProfile(out); assert.equal(s.ok, true, s.ok ? "" : s.code);
  assert.deepEqual(s.members.map((x) => x.name), ["marks", "notes", "bookmarks", "opened", "settings", ...names]); assert.deepEqual(s.members.slice(5).map((x) => x.raw), raws);
});

test("WP3c a NEWER version of a known section is kept raw and written once: never two members of one name", () => {
  const rawMarks = '{"v":99,"items":[{"star":"1234","weird":true}],"new":1}';
  const m = read(rawFile('{"marks":' + rawMarks + ',"bookmarks":{"v":1,"items":[{"star":"A","added":"' + T + '"}]}}')); assert.deepEqual(m.kept.map((k) => [k.name, k.reason]), [["marks", "newer"]]);
  const out = W(m).text; const s = scanProfile(out); assert.equal(s.ok, true, s.ok ? "" : s.code); assert.deepEqual(s.members.map((x) => x.name), ["notes", "bookmarks", "opened", "settings", "marks"]); assert.equal(s.members[4].raw, rawMarks);
  assert.equal(out.split('"marks"').length - 1, 1);
});

test("WP3d nothing outside the model is written: unreadable items, unknown top-level fields, order, the old saved and written_by", () => {
  const m = read(JSON.stringify({ format: "rdesk-profile", v: 1, saved: T, written_by: "old reader", surprise: { a: 1 }, sections: { marks: { v: 1, items: [MARK, { star: 5, step: null, mark: "followed", updated: T }] } } }));
  assert.equal(m.unreadable.length, 1); const out = W(m, { saved: SAVED }).text;
  assert.ok(!out.includes("surprise")); assert.ok(!out.includes("old reader"));
  assert.ok(out.includes('"saved":"' + SAVED + '"')); assert.ok(!out.includes('"saved":"' + T + '"')); assert.ok(!out.includes('"star":5')); assert.ok(!out.includes('"written_by"'));
  m.order = ["zzz"]; m.unreadable = [{ nonsense: 1 }]; m.saved = "yesterday"; m.written_by = "x".repeat(500); m.extra = 1; assert.equal(W(m).text, out);
});

test("WP3e odd text survives: lone surrogates, NUL, U+2028 inside a note round trip (written as JSON escapes where JSON says so)", () => {
  const note = { ...NOTE, text: "lone \ud800 hi, lone \udc00 lo, nul \u0000, sep   and  , tab \t, quote \" and \\ and emoji \u{1F600}" };
  const m = read(file({ notes: { v: 1, items: [note] } })); const out = W(m).text; const m2 = read(out); assert.equal(m2.sections.notes.items[0].text, note.text);
  assert.ok(!out.includes("\ud800") || out.includes("\\ud800"), "a lone surrogate is escaped, never raw");
});

test("WP4 a model the reader would not take back clean is refused with bad-model, and no text comes out", () => {
  const base = () => clone(read(RICH));
  const cases = {
    "bad star": (p) => { p.sections.marks.items[0].star = 5; }, "star with tilde": (p) => { p.sections.bookmarks.items[0].star = "a~b"; }, "bad step": (p) => { p.sections.marks.items[0].step = "xyz"; },
    "missing step": (p) => { delete p.sections.marks.items[0].step; }, "bad mark word": (p) => { p.sections.marks.items[0].mark = "unsure"; }, "in progress": (p) => { p.sections.marks.items[0].mark = "in progress"; },
    "bad time": (p) => { p.sections.marks.items[0].updated = "yesterday"; }, "duplicate marks": (p) => { p.sections.marks.items.push({ ...p.sections.marks.items[0] }); }, "duplicate note id": (p) => { p.sections.notes.items[1].id = p.sections.notes.items[0].id; },
    "invalid note": (p) => { p.sections.notes.items[0].id = "short"; }, "extra field in an item": (p) => { p.sections.marks.items[0].extra = 1; }, "opened over 20": (p) => { p.sections.opened.items = Array.from({ length: 21 }, (_, i) => ({ star: "S" + i, last: T })); },
    "bad proof": (p) => { p.proof = { repo: 5, commit: "c" }; }, "proof with an extra field": (p) => { p.proof = { repo: "r", commit: "c", extra: 1 }; }, "stopped bad": (p) => { p.sections.stopped = { v: 1, star: 5, step: null, at: T }; },
    "settings with a value": (p) => { p.sections.settings.values = { dark: true }; }, "wrong section version": (p) => { p.sections.marks.v = 2; },
    "kept raw not JSON": (p) => { p.kept = [{ name: "future_thing", reason: "unknown", raw: "{nope", bytes: 5 }]; }, "kept raw empty": (p) => { p.kept = [{ name: "future_thing", reason: "unknown", raw: "", bytes: 0 }]; },
    "kept name is a known non-empty section": (p) => { p.kept = [{ name: "notes", reason: "unknown", raw: '{"v":1}', bytes: 7 }]; }, "kept name repeated": (p) => { p.kept = [{ name: "aa_x", reason: "unknown", raw: "1", bytes: 1 }, { name: "aa_x", reason: "unknown", raw: "2", bytes: 1 }]; },
    "kept name bad": (p) => { p.kept = [{ name: "Bad Name", reason: "unknown", raw: "1", bytes: 1 }]; }, "kept name forbidden": (p) => { p.kept = [{ name: "__proto__", reason: "unknown", raw: "1", bytes: 1 }]; },
    "kept raw with a repeated name inside": (p) => { p.kept = [{ name: "aa_x", reason: "unknown", raw: '{"a":1,"a":2}', bytes: 13 }]; }, "kept raw not a string": (p) => { p.kept = [{ name: "aa_x", reason: "unknown", raw: 5, bytes: 1 }]; },
    "kept entry not an object": (p) => { p.kept = [5]; }, "kept section over 256 KiB": (p) => { const raw = '"' + "x".repeat(262144) + '"'; p.kept = [{ name: "aa_x", reason: "unknown", raw, bytes: raw.length }]; },
    "kept total over 1 MiB": (p) => { const raw = '"' + "x".repeat(262142) + '"'; p.kept = ["aa_a", "bb_b", "cc_c", "dd_d", "ee_e"].map((name) => ({ name, reason: "unknown", raw, bytes: raw.length })); },
  };
  for (const [name, mutate] of Object.entries(cases)) { const p = base(); mutate(p); BADW(p, "bad-model"); }
});

test("WP4b cases only one check can catch (found by my mutants): a kept raw padded with whitespace, a note with copy_of null, an empty writtenBy, a getter that throws", () => {
  const base = () => clone(read(RICH));
  // a kept raw is written EXACTLY as given, and the reader hands back the member's value text without surrounding whitespace: a padded raw cannot come back equal, so it is refused
  for (const raw of [' {"a":1}', '{"a":1} ', "\n[1]", "[1]\t", " 1 "]) { const p = base(); p.kept = [{ name: "aa_x", reason: "unknown", raw, bytes: raw.length }]; BADW(p, "bad-model"); }
  { const p = base(); p.kept = [{ name: "aa_x", reason: "unknown", raw: '{"a":1}', bytes: 7 }]; assert.equal(writeProfile(p, { saved: SAVED }).ok, true, "the same raw, not padded"); }
  // the reader's note record has no copy_of key when there is none: a model carrying copy_of:null would not come back equal
  { const p = base(); p.sections.notes.items[0].copy_of = null; BADW(p, "bad-model"); const q = base(); q.sections.notes.items[0].copy_of = "fedcba9876543210fedcba9876543210"; assert.equal(writeProfile(q, { saved: SAVED }).ok, true, "a real copy_of is a field of the record"); }
  // an empty writtenBy writes no written_by member, exactly like an absent one
  assert.equal(W(read(RICH), { saved: SAVED, writtenBy: "" }).text, W(read(RICH), { saved: SAVED }).text); assert.ok(!W(read(RICH), { saved: SAVED, writtenBy: "" }).text.includes("written_by"));
  // an internal error is a bad-model answer, never a throw
  { const p = base(); Object.defineProperty(p, "sections", { get() { throw new Error("boom"); } }); const r = writeProfile(p, { saved: SAVED }); assert.equal(r.ok, false); assert.equal(r.code, "bad-model"); }
  { const p = base(); p.kept = [{ get name() { throw new Error("boom"); }, raw: "1" }]; const r = writeProfile(p, { saved: SAVED }); assert.equal(r.ok, false); assert.equal(r.code, "bad-model"); }
  { const p = base(); Object.defineProperty(p.sections.marks, "items", { get() { throw new Error("boom"); } }); assert.equal(writeProfile(p, { saved: SAVED }).code, "bad-model"); }
});

test("WP5 bad input: nothing is built for a non-object, missing sections, a bad kept list, bad opts", () => {
  const ok = read(RICH);
  for (const p of [undefined, null, 5, "x", [], () => 1]) BADW(p, "bad-input");
  for (const s of [undefined, null, [], "x", 5]) BADW({ ...ok, sections: s }, "bad-input");
  for (const k of [undefined, null, {}, "x", 5]) BADW({ ...ok, kept: k }, "bad-input");
  { const r = writeProfile(ok, undefined); assert.equal(r.ok, false); assert.equal(r.code, "bad-input"); }   // an explicit undefined must not turn into the helper's default opts
  for (const o of [null, 5, "x", [], {}, { saved: "yesterday" }, { saved: 5 }, { saved: "2026-02-30T00:00:00Z" }, { saved: SAVED, writtenBy: 5 }, { saved: SAVED, writtenBy: "x".repeat(81) }, { saved: SAVED, writtenBy: "\u{1F600}".repeat(81) }]) BADW(ok, "bad-input", o);
  assert.equal(writeProfile(ok, { saved: SAVED, writtenBy: "\u{1F600}".repeat(80) }).ok, true); assert.equal(writeProfile(ok, { saved: SAVED, writtenBy: "" }).ok, true); assert.equal(writeProfile(ok, { saved: "2026-12-01T08:00:00Z" }).ok, true);
});

test("WP6 a text over 10 MiB is too-big-to-save, decided before any read-back; just under the bound it is saved", () => {
  const p = read(file({}));
  const noteText = "n".repeat(19999);   // under the note limit; many notes make a big file
  const mkNote = (i) => ({ ...NOTE, id: i.toString(16).padStart(32, "0"), text: noteText });
  const manyNotes = (n) => Array.from({ length: n }, (_, i) => mkNote(i + 1));
  const big = clone(p); big.sections.notes = { v: 1, items: manyNotes(540) };       // about 10.8 MB of text
  const r = BADW(big, "too-big-to-save"); assert.equal(r.message, MESSAGES["too-big-to-save"]);
  const small = clone(p); small.sections.notes = { v: 1, items: manyNotes(400) };     // about 8 MB
  const ok = W(small); assert.ok(ok.bytes > 7 * 1024 * 1024 && ok.bytes < MAX_BYTES); assert.equal(read(ok.text).sections.notes.items.length, 400);
});

test("WP7 pure: the model is never changed, the same input gives the same text, and the output does not alias the input", () => {
  const m = read(RICH); const before = JSON.stringify(m); const a = W(m).text, b = W(m).text; assert.equal(a, b); assert.equal(JSON.stringify(m), before);
  const frozen = JSON.parse(before); const deepFreeze = (o) => { Object.freeze(o); for (const v of Object.values(o)) if (v && typeof v === "object") deepFreeze(v); return o; }; assert.equal(W(deepFreeze(frozen)).text, a);
});

test("WP9 never throws: 300 deterministic mutations of a rich model give an answer with a code or a text the reader takes back", () => {
  const base = clone(read(RICH.replace('"settings":', '"future_thing":{"a":[1,"}"]},"settings":'))); let seed = 777; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const junk = [undefined, null, 0, -1, 1.5, "", "x", "a~b", [], {}, [1], { a: 1 }, true, NaN, "\ud800", "2026-02-30T00:00:00Z"]; let oks = 0, bads = 0;
  const paths = () => { const out = []; const walk = (o, p) => { if (o && typeof o === "object") for (const k of Object.keys(o)) { out.push(p.concat(k)); walk(o[k], p.concat(k)); } }; walk(base, []); return out; }; const all = paths();
  for (let i = 0; i < 300; i++) { const p = clone(base); const k = 1 + Math.floor(rnd() * 3); for (let j = 0; j < k; j++) { const path = all[Math.floor(rnd() * all.length)]; let o = p; for (let q = 0; q < path.length - 1 && o; q++) o = o[path[q]]; if (o && typeof o === "object") { if (rnd() < 0.2) delete o[path[path.length - 1]]; else o[path[path.length - 1]] = junk[Math.floor(rnd() * junk.length)]; } }
    const r = writeProfile(p, { saved: SAVED }); assert.equal(typeof r.ok, "boolean"); if (r.ok) { oks += 1; assert.equal(readProfile(r.text).ok, true); } else { bads += 1; assert.ok(["bad-input", "bad-model", "too-big-to-save"].includes(r.code), r.code); } }
  assert.ok(oks > 3 && bads > 30, oks + " ok, " + bads + " refused");
});

/* ---- round 1 of the reviewer-fairy on 95934c9 (folded cells first) ---- */
test("WP10a key order: a hand-built model with its keys in another order writes the SAME text as the reader-order model, and writing the read-back gives that text again (WP2, WP3)", () => {
  const canon = W(read(RICH)).text;
  const p = clone(read(RICH));
  const flip = (o) => Object.fromEntries(Object.entries(o).reverse());
  p.sections.marks = flip({ ...p.sections.marks, items: p.sections.marks.items.map(flip) });
  p.sections.notes = flip({ ...p.sections.notes, items: p.sections.notes.items.map((n) => flip({ ...n, anchor: flip(n.anchor) })) });
  p.sections.bookmarks = flip({ ...p.sections.bookmarks, items: p.sections.bookmarks.items.map(flip) });
  assert.notEqual(JSON.stringify(p.sections.marks), JSON.stringify(read(RICH).sections.marks), "the fixture really is in another order");
  const r = W(p); assert.equal(r.text, canon);
  assert.equal(W(read(r.text)).text, r.text, "idempotent");
});

test("WP10b a lone surrogate written raw inside a kept raw is refused (a file write would turn it into U+FFFD); the escaped form and a real pair are written as given", () => {
  const base = () => clone(read(RICH));
  for (const ch of ["\ud800", "\udfff", "a\ud83dz"]) { const p = base(); const raw = '"' + ch + '"'; p.kept = [{ name: "aa_x", reason: "unknown", raw, bytes: raw.length }]; BADW(p, "bad-model"); }
  for (const raw of ['"\\ud800"', '"\u{1F600}"']) { const p = base(); p.kept = [{ name: "aa_x", reason: "unknown", raw, bytes: raw.length }]; const r = W(p); assert.ok(r.text.includes('"aa_x":' + raw)); }
  { const text = W(read(RICH)).text; assert.equal(new TextDecoder().decode(new TextEncoder().encode(text)), text, "every text written survives a real UTF-8 trip"); }
});

test("WP10c a writtenBy the reader would drop (a control character) is refused with bad-model, not written", () => {
  for (const wb of ["a\u0001b", "\u0000", "a\u001fb"]) { const r = writeProfile(clone(read(RICH)), { saved: SAVED, writtenBy: wb }); assert.equal(r.ok, false, JSON.stringify(wb)); assert.equal(r.code, "bad-model", JSON.stringify(wb)); }
  assert.equal(writeProfile(clone(read(RICH)), { saved: SAVED, writtenBy: "Riemann reader beta 1" }).ok, true);
});

test("WP10d a value that is not plain JSON data (a Map, Set, RegExp, class instance) cannot pass as the empty object it stringifies to", () => {
  class Box {}
  for (const v of [new Map([["a", 1]]), new Set([1]), /x/, new Box(), new Date(0)]) { const p = clone(read(RICH)); p.sections.settings.values = v; BADW(p, "bad-model"); }
  { const p = clone(read(RICH)); p.sections.settings.values = Object.create(null); assert.equal(writeProfile(p, { saved: SAVED }).ok, true, "a null-prototype empty object is plain data"); }
});

/* ---- follow-up from Aleph's colleague read of PR 254: a key in profile.sections that is not one of the six known names was dropped and the write said ok (WP4: a model that differs from its read-back is bad-model) ---- */
test("WP11 a key in profile.sections that is not a known section name is refused with bad-model (it would be silently dropped); the six known names and an absent stopped still write", () => {
  const base = () => clone(read(RICH));
  for (const key of ["extra", "future_thing", "Marks", "marks ", "constructor", "toString"]) { const p = base(); p.sections[key] = { v: 1, items: [] }; BADW(p, "bad-model"); }
  { const p = base(); Object.defineProperty(p.sections, "__proto__", { value: { v: 1 }, enumerable: true, configurable: true, writable: true }); BADW(p, "bad-model"); }
  { const p = base(); Object.defineProperty(p.sections, "hidden", { value: 1, enumerable: false }); assert.equal(writeProfile(p, { saved: SAVED }).ok, true, "a non-enumerable property is not a section of the model"); }
  { const p = base(); delete p.sections.stopped; assert.equal(writeProfile(p, { saved: SAVED }).ok, true); }
  { const p = base(); p.sections.stopped = null; assert.equal(writeProfile(p, { saved: SAVED }).ok, true); }
});

test("WP11b (reviewer round 1 on PR 258) a symbol key or an inherited enumerable key in profile.sections is refused too; an explicit stopped: undefined writes the same text as an absent one", () => {
  const base = () => clone(read(RICH));
  { const p = base(); p.sections[Symbol("x")] = { v: 1 }; BADW(p, "bad-model"); }
  { const p = base(); p.sections = Object.assign(Object.create({ extra: { v: 1 } }), p.sections); BADW(p, "bad-model"); }
  { const a = base(); a.sections.stopped = undefined; const b = base(); delete b.sections.stopped; assert.equal(W(a).text, W(b).text); assert.ok(!W(a).text.includes('"stopped"')); }
  { const p = base(); Object.defineProperty(p.sections, Symbol("hid"), { value: 1, enumerable: false }); assert.equal(writeProfile(p, { saved: SAVED }).ok, true, "a non-enumerable symbol is not a section of the model either"); }
});
