/* profile.js, PART A: READING a profile file (profile design v1.3, sections 2 and 4; Ariadne's rulings 42871 and 42875). Written BEFORE the code (contract-first).
   Stacked on profilescan.js (the span scanner). Part B (writing, byte-equal round trip), C (merge plan), D (store bridge, migration v0) come in later PRs and later cells.
   CONTRACT
     readProfile(text, opts?) -> { ok:true, profile, report }  or  { ok:false, code, message, section?, index? }.   It NEVER throws, for any input.
       opts.byteLength passes through to scanProfile. opts.versions and opts.migrations are TEST-ONLY seams (see RP9): versions = { <section>: <current version> }, migrations = { <section>: { <from>: (value) => value-at-from+1 } }.
     RP1  Every refusal of scanProfile (bad-input, too-big, bom, not-json, too-deep, not-object, no-sections, duplicate-key, forbidden-key, bad-section-name, scanner-disagree) is passed on with the SAME code. Beyond those: "wrong-format" (top "format" is not the string "rdesk-profile", or "v" is not a whole number >= 1), "newer-envelope" (top v above ENVELOPE_V = 1),
          "bad-section" (a KNOWN section whose "v" is not a whole number >= 1, that is not an object, whose "items" is not an array (settings: whose "values" is not an object), see RP5), "missing-migration" (a known section older than the current version with no migration step on the way), "kept-too-big" (see RP8). A bad ITEM never refuses the file (Ariadne 42917): see RP5 and RP6.
          Every message is a non-empty plain sentence taken from the frozen map MESSAGES[code] (one source for Mira's words); it holds no file text, no path, no stack. MESSAGES["newer-envelope"] is EXACTLY: "This file uses a newer profile format. Update the reader and try again. Nothing in this browser or in the file was changed."
          A refusal leaves nothing changed: the function is pure.
     RP2  Known sections and their version-1 shapes (SECTION_VERSIONS = { marks:1, notes:1, bookmarks:1, opened:1, stopped:1, settings:1, maps:1 }); each is REBUILT field by field from a whitelist, never copied:
            marks     { v, items:[ { star, step, mark, updated } ] }   star = a Lean name (marks.js isAddress(star) is true and star has no "~"), step = null or exactly 12 lower-case hex, mark = "followed" | "not sure" | "objected", updated = an ISO time
            notes     { v, items:[ <the store's note record> ] }       each item must pass the STORE's own validator (privatenotes.js export parseNoteRecord; unknown fields inside a note record are the store's business and are dropped by it)
            bookmarks { v, items:[ { star, added } ] }
            opened    { v, items:[ { star, last } ] }                  newest first; at most 20 kept
            stopped   { v, star, step, at }                            one place, or the section is absent (the model gives null)
            settings  { v, values:{} }                                 no setting exists in v1: every key inside values is an unknown field
          An ISO time is the text YYYY-MM-DDTHH:MM:SS with optional .1-3 fraction digits and a final Z, a real calendar date. The model: profile = { v:1, saved, written_by, proof, sections:{ marks, notes, bookmarks, opened, stopped, settings }, kept:[...], order:[section names in file order] }; a known section absent from the file is present in the model empty ({v:1, items:[]}, stopped null, settings {v:1, values:{}}).
     RP3  UNKNOWN FIELDS inside a known section's version are DROPPED and counted: report.dropped.fields (a field of an item, a field of the section next to v and items, a key of settings.values, an unknown top-level field). The item "mark":"in progress" is not a stored mark: that ITEM is dropped and counted in report.dropped.inProgress (not in fields, not in items); every other item that fails its shape is RP5.
          written_by is kept only if it is a string of at most 80 characters, else it is "" and counted as a dropped field; proof is kept only as { repo, commit } of two strings of at most 200 characters each, else null and counted. saved must be an ISO time, else null (counted).
     RP4  UNKNOWN SECTIONS (a name this build does not know) and KNOWN sections whose v is ABOVE the current version are KEPT, not read: model.kept = [ { name, reason: "unknown" | "newer", raw, bytes } ] where raw is the member's raw text exactly as the scanner sliced it (byte for byte, odd spacing and key order included) and bytes its UTF-8 length. They are never parsed again by profile.js (JSON.parse is called by scanProfile only), never rendered, never used to build anything.
          report.unknownSections and report.newerSections list the names. A newer known section does not appear in model.sections (it is empty there) and is never half-shown.
     RP5  A MALFORMED ITEM in a known section (not an object; a star that is not a valid name, e.g. a number; a step that is not null or 12 lower-case hex; a mark word other than followed / not sure / objected / (in progress, RP3); a time that is not an ISO time; a note the store's validator refuses) makes THAT ITEM unreadable and nothing else: it is not loaded, the rest of the file loads, and it is listed in profile.unreadable as { section, index, reason:"bad-item", text } in file order, with index = its position in its section's items array and text = JSON.stringify(item) (the item's data, spelled canonically; the original spacing is not kept for an item; unknown SECTIONS keep their exact raw text, RP4). report.unreadable = the count. A malformed stopped record is { section:"stopped", index:-1, reason:"bad-item", text }, and the model's stopped is null.
          STRUCTURE faults still refuse the file with "bad-section": a known section that is not an object, whose items is missing or not an array (settings: values missing or not an object), or whose v is bad.
     RP6  A DUPLICATE inside one section (same star+step in marks, same note id in notes, same star in bookmarks or in opened) keeps the one with the LATER time (marks and notes: updated; bookmarks: added; opened: last) and lists each other as unreadable with reason "duplicate"; when the times are EQUAL both go to unreadable (reason "duplicate") and neither is loaded. The kept item holds its own place in file order among the loaded items.
     RP5c (reviewer round 1) UNREADABLE ORDER: profile.unreadable lists sections in file order and, inside a section, items by INDEX (bad items and duplicate losers interleaved by position), never "bad items, then duplicates".
     RP6b (reviewer round 1) A GROUP of three or more with the same key: if ONE entry has the strictly latest time it loads and every other entry of the group is listed (reason "duplicate"); if the latest time is SHARED, the whole group is listed and none loads, older entries included.
     RP2e (reviewer round 1) A marks item and a stopped record must carry the key `step` (null or 12 lower-case hex): an absent `step` is a malformed item, not null. Notes ARE checked for the store's text rules (not blank, at most 20,000 code points), see RP2f (Aleph's colleague read of D1 found the reader took notes the import and putNote refuse).
     RP2f (Aleph, colleague read of D1) A note whose text is blank or longer than 20,000 code points is an unreadable item, not loaded; exactly 20,000 code points loads; every note the reader loads is one the notes import accepts.
     RP3d (reviewer round 1) report.dropped.fields counts the unknown fields that were DROPPED FROM THE MODEL: those of LOADED items, of sections beside v/items, of settings.values, of the top level. An item that is listed as unreadable (bad, duplicate loser) or cut by the opened cap keeps ALL its data in the list or is gone as a whole item, so its fields are not counted.
     RP7  An opened list longer than 20 keeps the first 20 and counts the rest in report.dropped.items. Nothing else drops whole items except RP3 and RP7.
     RP8  BOUNDS ON KEPT SECTIONS: each kept section's raw text may be at most 256 KiB (262144 bytes) and all kept sections together at most 1 MiB (1048576 bytes); above either the file is refused: code "kept-too-big", never truncated. Exactly at the limit is accepted.
     RP9  Versions. A known section with v BELOW its current version is migrated step by step through opts.migrations[section][from] (each a pure function value -> value at from+1), then validated at the current shape; a missing step is "missing-migration"; report.migrated lists { section, from, to }. A migration that throws, or returns a non-object, is "missing-migration" too (never a throw). With the default tables nothing is older than v1, so a v:0 known section is "bad-section".
     RP10 Hygiene of the source: profile.js imports only profilescan.js, marks.js (isAddress) and privatenotes.js (parseNoteRecord); it holds none of: JSON.parse, eval(, Function(, innerHTML, document, window, localStorage, fetch(, import(, require(, href, createElement, setAttribute, "<a ", "src=". Exports exactly: readProfile, SECTION_VERSIONS (frozen), ENVELOPE_V, MESSAGES (frozen), KEPT_MAX_EACH, KEPT_MAX_TOTAL, LOCAL_READINGS_MAX (the reserved section local_readings: its contract and cells are in profile_fixtures.test.mjs), and MARK_WORDS (frozen) with compareTimes, which merge and the store share. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as pr from "../profile.js";
import { parseNoteRecord, createDesk } from "../privatenotes.js";
class FakeStore { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }

const { readProfile, SECTION_VERSIONS, ENVELOPE_V, MESSAGES, KEPT_MAX_EACH, KEPT_MAX_TOTAL } = pr;
const T = "2026-11-29T12:00:00.000Z", T2 = "2026-11-30T09:30:00Z", H12 = "0123456789ab";
const NOTE = { v: 1, id: "0123456789abcdef0123456789abcdef", created: T, updated: T, anchor: { statement: "New.grh", pin: "p1", step: null }, text: "hello" };
const NOTE2 = { ...NOTE, id: "fedcba9876543210fedcba9876543210", text: "two" };
const MARK = { star: "New.grh", step: null, mark: "followed", updated: T };
const top = (sections, extra = {}) => JSON.stringify({ format: "rdesk-profile", v: 1, saved: T, written_by: "Riemann reader beta 1", proof: { repo: "lsernau/grh-lean", commit: "abc123" }, ...extra, sections });
const rawFile = (sectionsText, extra = "") => `{"format":"rdesk-profile","v":1,"saved":"${T}"${extra},"sections":${sectionsText}}`;
const OK = (text, opts) => { const r = readProfile(text, opts); assert.equal(r.ok, true, r.ok ? "" : r.code + ": " + r.message); return r; };
const BAD = (text, code, opts) => { const r = readProfile(text, opts); assert.equal(r.ok, false, "expected a refusal: " + code); assert.equal(r.code, code, r.message); assert.ok(typeof r.message === "string" && r.message.length > 0); assert.ok(!/\n\s+at /.test(r.message)); return r; };
const secs = (o) => JSON.stringify(o);

test("RP10a exports: exactly the contract's names (part B adds writeProfile); SECTION_VERSIONS, MESSAGES frozen; the newer-envelope sentence is verbatim", () => {
  assert.deepEqual(Object.keys(pr).sort(), ["ENVELOPE_V", "KEPT_MAX_EACH", "KEPT_MAX_TOTAL", "LOCAL_READINGS_MAX", "MARK_WORDS", "MESSAGES", "SECTION_VERSIONS", "compareTimes", "readProfile", "writeProfile"]);
  assert.equal(ENVELOPE_V, 1); assert.equal(KEPT_MAX_EACH, 262144); assert.equal(KEPT_MAX_TOTAL, 1048576);
  assert.deepEqual({ ...SECTION_VERSIONS }, { marks: 1, notes: 1, bookmarks: 1, opened: 1, stopped: 1, settings: 1, unplaced_sky_marks: 1, maps: 1, local_readings: 1 }); assert.ok(Object.isFrozen(SECTION_VERSIONS)); assert.ok(Object.isFrozen(MESSAGES));
  assert.equal(MESSAGES["newer-envelope"], "This file uses a newer profile format. Update the reader and try again. Nothing in this browser or in the file was changed.");
  for (const c of ["bad-input", "too-big", "bom", "not-json", "too-deep", "not-object", "no-sections", "duplicate-key", "forbidden-key", "bad-section-name", "scanner-disagree", "wrong-format", "newer-envelope", "bad-section", "missing-migration", "kept-too-big"]) assert.ok(typeof MESSAGES[c] === "string" && MESSAGES[c].length > 10, c);
});

test("RP1a the scanner's refusals pass on with the same code and a MESSAGES sentence; a refusal is never a throw", () => {
  const cases = [[5, "bad-input"], ["﻿{}", "bom"], ["{", "not-json"], ["[]", "not-object"], ["{}", "no-sections"], ['{"sections":{},"sections":{}}', "duplicate-key"], [rawFile('{"__proto__":1}'), "forbidden-key"], [rawFile('{"Bad":1}'), "bad-section-name"]];
  for (const [t, code] of cases) { const r = BAD(t, code); assert.equal(r.message, MESSAGES[code]); }
  assert.equal(readProfile("x".repeat(2 ** 20), { byteLength: 10 * 1024 * 1024 + 1 }).code, "too-big");
});

test("RP1b envelope: wrong format, wrong or missing v, a newer envelope", () => {
  for (const f of [undefined, null, 5, "rdesk-export", "RDESK-PROFILE", ""]) { const o = { format: f, v: 1, sections: {} }; if (f === undefined) delete o.format; BAD(JSON.stringify(o), "wrong-format"); }
  for (const v of [undefined, 0, -1, 1.5, "1", null, true]) { const o = { format: "rdesk-profile", v, sections: {} }; if (v === undefined) delete o.v; BAD(JSON.stringify(o), "wrong-format"); }
  const r = BAD(JSON.stringify({ format: "rdesk-profile", v: 2, sections: {} }), "newer-envelope"); assert.equal(r.message, MESSAGES["newer-envelope"]);
  BAD(JSON.stringify({ format: "rdesk-profile", v: 99, sections: { marks: { v: 1, items: [] } } }), "newer-envelope");
});

test("RP2a a full valid file: every known section is rebuilt, the model has the documented shape and nothing is dropped", () => {
  const t = top({ marks: { v: 1, items: [MARK, { star: "Nat.Prime.two_le", step: H12, mark: "not sure", updated: T2 }] }, notes: { v: 1, items: [NOTE] }, bookmarks: { v: 1, items: [{ star: "New.grh", added: T }] },
    opened: { v: 1, items: [{ star: "New.grh", last: T2 }, { star: "Nat.Prime.two_le", last: T }] }, stopped: { v: 1, star: "New.grh", step: H12, at: T }, settings: { v: 1, values: {} } });
  const { profile: p, report } = OK(t);
  assert.equal(p.v, 1); assert.equal(p.saved, T); assert.equal(p.written_by, "Riemann reader beta 1"); assert.deepEqual(p.proof, { repo: "lsernau/grh-lean", commit: "abc123" });
  assert.deepEqual(p.order, ["marks", "notes", "bookmarks", "opened", "stopped", "settings"]); assert.deepEqual(p.kept, []);
  assert.deepEqual(p.sections.marks, { v: 1, items: [MARK, { star: "Nat.Prime.two_le", step: H12, mark: "not sure", updated: T2 }] });
  assert.deepEqual(p.sections.notes, { v: 1, items: [parseNoteRecord(NOTE)] }); assert.deepEqual(p.sections.bookmarks.items, [{ star: "New.grh", added: T }]);
  assert.deepEqual(p.sections.opened.items.map((x) => x.star), ["New.grh", "Nat.Prime.two_le"]); assert.deepEqual(p.sections.stopped, { v: 1, star: "New.grh", step: H12, at: T }); assert.deepEqual(p.sections.settings, { v: 1, values: {} });
  assert.deepEqual(report.dropped, { fields: 0, items: 0, inProgress: 0 }); assert.deepEqual(report.unknownSections, []); assert.deepEqual(report.newerSections, []); assert.deepEqual(report.migrated, []); assert.deepEqual(p.unreadable, []); assert.equal(report.unreadable, 0);
});

test("RP2b absent known sections are empty in the model; an empty sections object is a valid empty profile", () => {
  const { profile: p } = OK(rawFile("{}")); for (const n of ["marks", "notes", "bookmarks", "opened"]) assert.deepEqual(p.sections[n], { v: 1, items: [] }, n);
  assert.equal(p.sections.stopped, null); assert.deepEqual(p.sections.settings, { v: 1, values: {} }); assert.deepEqual(p.order, []); assert.deepEqual(p.kept, []);
});

test("RP2c names: a Lean name with dots, an apostrophe, a Greek letter and 300 characters is a valid star; '~' or a control character is not", () => {
  const stars = ["Nat.Prime.two_le", "Foo.bar'", "α.β", "a".repeat(300), "\u{1F600}".repeat(300)];
  const r = OK(top({ bookmarks: { v: 1, items: stars.map((s) => ({ star: s, added: T })) } })); assert.deepEqual(r.profile.sections.bookmarks.items.map((x) => x.star), stars);
  for (const s of ["a~b", "a\u0000", "a\n", "", "a".repeat(301), "a\ud800"]) { const x = OK(top({ bookmarks: { v: 1, items: [{ star: "Good", added: T }, { star: s, added: T }] } })); assert.deepEqual(x.profile.sections.bookmarks.items, [{ star: "Good", added: T }]); assert.deepEqual(x.profile.unreadable.map((u) => [u.section, u.index, u.reason]), [["bookmarks", 1, "bad-item"]]); assert.equal(x.report.unreadable, 1); }
});

test("RP2d times are checked as real calendar times: day of month, leap years, 24:00, seconds 60; a star with a step suffix is not a name", () => {
  const bad = ["2026-02-30T00:00:00Z", "2026-13-01T00:00:00Z", "2026-00-10T00:00:00Z", "2026-04-31T00:00:00Z", "2026-06-31T12:00:00Z", "2100-02-29T00:00:00Z", "2026-01-01T24:00:00Z", "2026-01-01T23:60:00Z", "2026-01-01T23:59:60Z", "2026-01-32T00:00:00Z", "2026-1-1T00:00:00Z", "2026-01-01 00:00:00Z", "2026-01-01T00:00:00+00:00", "2026-01-01T00:00:00.1234Z", "2026-01-01T00:00:00"];
  const good = ["2024-02-29T00:00:00Z", "2000-02-29T00:00:00.5Z", "2026-02-28T23:59:59.999Z", "2026-12-31T23:59:59Z", "2026-04-30T00:00:00.01Z", "2026-01-31T00:00:00Z"];
  for (const t of bad) { const r = OK(top({ bookmarks: { v: 1, items: [{ star: "A", added: t }] } })); assert.equal(r.profile.sections.bookmarks.items.length, 0, t); assert.equal(r.profile.unreadable.length, 1, t); }
  for (const t of good) { const r = OK(top({ bookmarks: { v: 1, items: [{ star: "A", added: t }] } })); assert.equal(r.profile.sections.bookmarks.items.length, 1, t); }
  const withStep = OK(top({ bookmarks: { v: 1, items: [{ star: "Nat.two~" + H12, added: T }, { star: "Nat.two", added: T }] }, opened: { v: 1, items: [{ star: "X~" + H12, last: T }] }, stopped: { v: 1, star: "Y~" + H12, step: null, at: T } }));
  assert.deepEqual(withStep.profile.sections.bookmarks.items.map((x) => x.star), ["Nat.two"]); assert.equal(withStep.profile.sections.opened.items.length, 0); assert.equal(withStep.profile.sections.stopped, null); assert.equal(withStep.report.unreadable, 3);
});

test("RP3a unknown fields inside a known version are dropped and counted: items, the section itself, settings values, the top level", () => {
  const t = JSON.stringify({ format: "rdesk-profile", v: 1, saved: T, surprise: 1, sections: { marks: { v: 1, items: [{ ...MARK, extra: 1, more: [2] }], flavour: "x" }, bookmarks: { v: 1, items: [{ star: "A", added: T, note: "y" }] }, settings: { v: 1, values: { dark: true, size: 3 } } } });
  const { profile: p, report } = OK(t); assert.deepEqual(p.sections.marks.items, [MARK]); assert.deepEqual(p.sections.bookmarks.items, [{ star: "A", added: T }]); assert.deepEqual(p.sections.settings.values, {});
  assert.equal(report.dropped.fields, 1 + 2 + 1 + 1 + 2 + 0 - 0, "surprise(1) + extra,more(2) + flavour(1) + note(1) + dark,size(2)"); assert.equal(report.dropped.items, 0); assert.equal(report.dropped.inProgress, 0);
  assert.ok(!JSON.stringify(p).includes("surprise") && !JSON.stringify(p).includes("flavour"));
});

test("RP3b 'in progress' is not a stored mark: that item is dropped and counted apart; other items stay", () => {
  const { profile: p, report } = OK(top({ marks: { v: 1, items: [MARK, { star: "B", step: null, mark: "in progress", updated: T }, { star: "C", step: H12, mark: "objected", updated: T }] } }));
  assert.deepEqual(p.sections.marks.items.map((x) => x.star), ["New.grh", "C"]); assert.deepEqual(report.dropped, { fields: 0, items: 0, inProgress: 1 });
  const cap = OK(top({ marks: { v: 1, items: [{ star: "B", step: null, mark: "In progress", updated: T }] } })); assert.deepEqual(cap.profile.sections.marks.items, []); assert.deepEqual(cap.profile.unreadable.map((u) => u.reason), ["bad-item"]); assert.equal(cap.report.dropped.inProgress, 0);
});

test("RP3c written_by, proof and saved: kept only when well-formed, else emptied and counted", () => {
  const long = "x".repeat(81), ok80 = "x".repeat(80);
  const a = OK(top({}, { written_by: ok80 })); assert.equal(a.profile.written_by, ok80);
  const b = OK(top({}, { written_by: long, proof: { repo: "r", commit: "c", extra: 1 }, saved: "yesterday" })); assert.equal(b.profile.written_by, ""); assert.equal(b.profile.saved, null); assert.deepEqual(b.profile.proof, { repo: "r", commit: "c" }); assert.equal(b.report.dropped.fields, 3);
  const c = OK(top({}, { written_by: 5, proof: "x" })); assert.equal(c.profile.written_by, ""); assert.equal(c.profile.proof, null); assert.equal(c.report.dropped.fields, 2);
  const d = OK(rawFile("{}").replace('"saved":"' + T + '",', "")); assert.equal(d.profile.saved, null);
});

test("RP5c unreadable items come in file order: sections in file order, items by index inside a section, bad items and duplicate losers interleaved", () => {
  const E = "2027-01-01T00:00:00.000Z";
  const r = OK(top({ bookmarks: { v: 1, items: [{ star: "B", added: 5 }] }, marks: { v: 1, items: [{ ...MARK, updated: T }, { ...MARK, mark: "objected", updated: E }, 5, { ...MARK, star: "B" }, null, { ...MARK, star: "C", mark: "nope" }] } }));
  assert.deepEqual(r.profile.unreadable.map((u) => [u.section, u.index, u.reason]), [["bookmarks", 0, "bad-item"], ["marks", 0, "duplicate"], ["marks", 2, "bad-item"], ["marks", 4, "bad-item"], ["marks", 5, "bad-item"]], "bookmarks come first in the file");
  const r2 = OK(top({ marks: { v: 1, items: [{ ...MARK, star: "Z", mark: "x" }, MARK, { ...MARK, mark: "objected", updated: "2027-01-01T00:00:00Z" }, { ...MARK, star: "Y", step: "bad" }] } }));
  assert.deepEqual(r2.profile.unreadable.map((u) => u.index), [0, 1, 3]);
});

test("RP6b a group of three or more: the strictly latest loads and all others are listed; a shared latest time lists the whole group", () => {
  const t = (d) => "2026-0" + d + "-01T00:00:00Z";
  let r = OK(top({ marks: { v: 1, items: [{ ...MARK, updated: t(1) }, { ...MARK, mark: "objected", updated: t(2) }, { ...MARK, mark: "not sure", updated: t(3) }] } }));
  assert.deepEqual(r.profile.sections.marks.items.map((m) => m.mark), ["not sure"]); assert.deepEqual(r.profile.unreadable.map((u) => [u.index, u.reason]), [[0, "duplicate"], [1, "duplicate"]]);
  r = OK(top({ marks: { v: 1, items: [{ ...MARK, updated: t(1) }, { ...MARK, mark: "objected", updated: t(2) }, { ...MARK, mark: "not sure", updated: t(2) }] } }));
  assert.deepEqual(r.profile.sections.marks.items, []); assert.deepEqual(r.profile.unreadable.map((u) => u.index), [0, 1, 2]);
  r = OK(top({ marks: { v: 1, items: [{ ...MARK, updated: t(3) }, { ...MARK, mark: "objected", updated: t(2) }, { ...MARK, mark: "not sure", updated: t(1) }, { ...MARK, star: "Other" }] } }));
  assert.deepEqual(r.profile.sections.marks.items.map((m) => m.star), ["New.grh", "Other"]); assert.deepEqual(r.profile.unreadable.map((u) => u.index), [1, 2]);
});

test("RP2e a marks item or a stopped record without the key `step` is a malformed item (not null); a blank note is NOT loaded (RP2f)", () => {
  const noStep = { star: "A", mark: "followed", updated: T };
  let r = OK(top({ marks: { v: 1, items: [noStep, MARK] } })); assert.equal(r.profile.sections.marks.items.length, 1); assert.deepEqual(r.profile.unreadable.map((u) => [u.section, u.index]), [["marks", 0]]);
  r = OK(top({ stopped: { v: 1, star: "A", at: T } })); assert.equal(r.profile.sections.stopped, null); assert.deepEqual(r.profile.unreadable.map((u) => [u.section, u.index]), [["stopped", -1]]);
  const blank = OK(top({ notes: { v: 1, items: [{ ...NOTE, text: "   " }] } })); assert.equal(blank.profile.sections.notes.items.length, 0, "a blank note is not loaded (RP2f)"); assert.deepEqual(blank.profile.unreadable.map((u) => [u.section, u.index]), [["notes", 0]]);
});

test("RP3d unknown fields are counted only for items that LOAD: a duplicate loser, a bad item and an item cut by the opened cap add nothing", () => {
  const E = "2027-01-01T00:00:00.000Z";
  let r = OK(top({ bookmarks: { v: 1, items: [{ star: "A", added: T, x: 1 }, { star: "A", added: E, y: 2 }, { star: "B", added: 7, z: 3 }] } }));
  assert.equal(r.profile.sections.bookmarks.items.length, 1); assert.equal(r.report.dropped.fields, 1, "only the survivor's y; the loser's x and the bad item's z are not counted");
  const items = Array.from({ length: 22 }, (_, i) => ({ star: "S" + i, last: T, extra: i }));
  r = OK(top({ opened: { v: 1, items } })); assert.equal(r.report.dropped.items, 2); assert.equal(r.report.dropped.fields, 20, "the 2 cut items add no fields");
  r = OK(top({ marks: { v: 1, items: [{ ...MARK, junk: 1 }, { ...MARK, mark: "objected", junk: 2, junk2: 3 }] } })); assert.equal(r.report.dropped.fields, 0, "equal times: both listed, none loaded, none counted");
});

test("RP3e displayed strings (written_by, proof.repo, proof.commit) carrying a C0 or C1 control character other than LF and TAB are treated as ABSENT and counted, like a bad saved (Zephyr's read of 243)", () => {
  const ctl = ["\u0000", "\u0001", "\u001b[31m", "\u007f", "\u0085", "\u009f", "a\rb", "\u0008", "\u000b", "\u000c", "\u001f"];
  for (const c of ctl) {
    const a = OK(top({}, { written_by: "reader " + c + " beta" })); assert.equal(a.profile.written_by, "", JSON.stringify(c)); assert.equal(a.report.dropped.fields, 1, JSON.stringify(c));
    const b = OK(top({}, { proof: { repo: "lsernau/" + c, commit: "abc" } })); assert.equal(b.profile.proof, null, JSON.stringify(c)); assert.equal(b.report.dropped.fields, 1);
    const d = OK(top({}, { proof: { repo: "r", commit: c + "abc" } })); assert.equal(d.profile.proof, null); assert.equal(d.report.dropped.fields, 1);
  }
  const both = OK(top({}, { written_by: "x\u0000", proof: { repo: "r\u001b", commit: "c" } })); assert.equal(both.profile.written_by, ""); assert.equal(both.profile.proof, null); assert.equal(both.report.dropped.fields, 2);
  const fine = OK(top({}, { written_by: "line one\nline\ttwo \u00e9 \u{1F600}", proof: { repo: "a/b\nc", commit: "d\te" } })); assert.equal(fine.profile.written_by, "line one\nline\ttwo \u00e9 \u{1F600}"); assert.deepEqual(fine.profile.proof, { repo: "a/b\nc", commit: "d\te" }); assert.equal(fine.report.dropped.fields, 0);
});

test("RP4a unknown sections are kept as RAW text, byte for byte, odd spacing and key order included, and listed", () => {
  const raw1 = '{ "b" :[1 , 2 ],\r\n\t"a":"x\\"}" }', raw2 = '[ true,null , {"k" :1} ]';
  const t = rawFile('{"future_thing":' + raw1 + ',"marks":{"v":1,"items":[]},"zz_other":' + raw2 + "}");
  const { profile: p, report } = OK(t); assert.deepEqual(p.kept.map((k) => [k.name, k.reason, k.raw]), [["future_thing", "unknown", raw1], ["zz_other", "unknown", raw2]]);
  assert.deepEqual(p.kept.map((k) => k.bytes), [Buffer.byteLength(raw1), Buffer.byteLength(raw2)]); assert.deepEqual(report.unknownSections, ["future_thing", "zz_other"]); assert.deepEqual(p.order, ["future_thing", "marks", "zz_other"]);
  assert.ok(!("future_thing" in p.sections));
});

test("RP4b a known section with a version ABOVE ours is kept raw, not shown, not half-read; in the model it is empty", () => {
  const raw = '{"v":99,"items":[{"star":"1234","weird":true}],"new":1}';
  const { profile: p, report } = OK(rawFile('{"marks":' + raw + ',"bookmarks":{"v":1,"items":[{"star":"A","added":"' + T + '"}]}}'));
  assert.deepEqual(p.kept.map((k) => [k.name, k.reason, k.raw]), [["marks", "newer", raw]]); assert.deepEqual(report.newerSections, ["marks"]); assert.deepEqual(p.sections.marks, { v: 1, items: [] }); assert.equal(p.sections.bookmarks.items.length, 1);
  assert.deepEqual(report.dropped, { fields: 0, items: 0, inProgress: 0 });
});

test("RP4c a kept section's content is never read: nothing inside it can make the file fail or change the model", () => {
  const evil = '{"__not_a_key__":"</script><img src=x onerror=alert(1)>","star":5,"mark":"in progress","v":"x"}';
  const { profile: p } = OK(rawFile('{"future_thing":' + evil + "}")); assert.equal(p.kept[0].raw, evil);
  const strict = OK(rawFile("{}")).profile; assert.deepEqual({ ...p.sections }, { ...strict.sections });
});

test("RP5 a malformed item is unreadable, not a refusal: it is not loaded, everything else is, and exactly that item is listed with its section, index and text", () => {
  const cases = [
    ["marks", { star: 5, step: null, mark: "followed", updated: T }], ["marks", { star: "A", step: "xyz", mark: "followed", updated: T }], ["marks", { star: "A", step: H12.toUpperCase(), mark: "followed", updated: T }],
    ["marks", { star: "A", step: null, mark: "maybe", updated: T }], ["marks", { star: "A", step: null, mark: "followed", updated: "yesterday" }], ["marks", { star: "A", step: null, mark: "followed" }], ["marks", 5], ["marks", null], ["marks", []],
    ["bookmarks", { star: "A", added: 5 }], ["bookmarks", { added: T }], ["opened", { star: "A", last: "x" }], ["notes", { ...NOTE, id: "short" }], ["notes", { ...NOTE, text: 5 }], ["notes", "text"], ["notes", { ...NOTE, anchor: { statement: 5 } }],
  ];
  const goodOf = { marks: MARK, bookmarks: { star: "G", added: T }, opened: { star: "G", last: T }, notes: NOTE2 };
  for (const [name, bad] of cases) {
    const r = OK(top({ [name]: { v: 1, items: [goodOf[name], bad, { ...goodOf[name], ...(name === "marks" ? { star: "G2" } : name === "notes" ? { id: "00000000000000000000000000000001" } : { star: "G2" }) }] } }));
    assert.equal(r.profile.sections[name].items.length, 2, name + " " + JSON.stringify(bad)); assert.equal(r.profile.unreadable.length, 1); const u = r.profile.unreadable[0];
    assert.deepEqual([u.section, u.index, u.reason, u.text], [name, 1, "bad-item", JSON.stringify(bad)]); assert.equal(r.report.unreadable, 1);
  }
  const two = OK(top({ marks: { v: 1, items: [{ ...MARK, star: 7 }, MARK, { ...MARK, star: "B", mark: "no" }] }, bookmarks: { v: 1, items: [{ star: "A", added: 1 }] } }));
  assert.deepEqual(two.profile.unreadable.map((u) => [u.section, u.index]), [["marks", 0], ["marks", 2], ["bookmarks", 0]]); assert.equal(two.report.unreadable, 3); assert.equal(two.profile.sections.marks.items.length, 1);
  const st = OK(top({ stopped: { v: 1, star: 5, step: null, at: T }, marks: { v: 1, items: [MARK] } })); assert.equal(st.profile.sections.stopped, null); assert.deepEqual(st.profile.unreadable.map((u) => [u.section, u.index, u.reason]), [["stopped", -1, "bad-item"]]); assert.equal(st.profile.sections.marks.items.length, 1);
  OK(top({ stopped: { v: 1, star: "A", step: "nope", at: T } })).profile.unreadable.length === 1 || assert.fail("bad step in stopped");
  // a number's spelling is the canonical one in an unreadable item's text; the data is the same
  assert.equal(OK(top({ marks: { v: 1, items: [{ star: 5, x: 1.0, mark: "followed" }] } })).profile.unreadable[0].text, JSON.stringify({ star: 5, x: 1, mark: "followed" }));
});

test("RP5b STRUCTURE faults still refuse the file with bad-section: a section that is not an object, items missing or not an array, settings values not an object", () => {
  for (const bad of [{ v: 1, items: "x" }, { v: 1, items: {} }, { v: 1 }, { v: 1, items: null }]) { const r = BAD(top({ marks: bad }), "bad-section"); assert.equal(r.section, "marks"); }
  for (const name of ["notes", "bookmarks", "opened"]) { const r = BAD(top({ [name]: { v: 1, items: 5 } }), "bad-section"); assert.equal(r.section, name); }
  BAD(top({ settings: { v: 1, values: [] } }), "bad-section"); BAD(top({ settings: { v: 1 } }), "bad-section");
  BAD(top({ stopped: [] }), "bad-section"); BAD(top({ stopped: "x" }), "bad-section"); BAD(top({ stopped: null }), "bad-section");
});

test("RP6 a duplicate keeps the one with the later time and lists the others as unreadable; equal times send both to unreadable; the same star with another step is not a duplicate", () => {
  const E = "2027-01-01T00:00:00.000Z", L = "2026-01-01T00:00:00.000Z";
  let r = OK(top({ marks: { v: 1, items: [{ ...MARK, updated: L }, { ...MARK, mark: "objected", updated: E }] } })); assert.deepEqual(r.profile.sections.marks.items, [{ ...MARK, mark: "objected", updated: E }]); assert.deepEqual(r.profile.unreadable.map((u) => [u.section, u.index, u.reason]), [["marks", 0, "duplicate"]]);
  r = OK(top({ marks: { v: 1, items: [{ ...MARK, updated: E }, { ...MARK, mark: "objected", updated: L }] } })); assert.equal(r.profile.sections.marks.items[0].updated, E); assert.deepEqual(r.profile.unreadable.map((u) => u.index), [1]);
  r = OK(top({ marks: { v: 1, items: [MARK, { ...MARK, mark: "objected" }] } })); assert.deepEqual(r.profile.sections.marks.items, []); assert.deepEqual(r.profile.unreadable.map((u) => [u.index, u.reason]), [[0, "duplicate"], [1, "duplicate"]]); assert.equal(r.report.unreadable, 2);
  OK(top({ marks: { v: 1, items: [MARK, { ...MARK, step: H12 }] } })).profile.sections.marks.items.length === 2 || assert.fail("another step");
  r = OK(top({ notes: { v: 1, items: [NOTE, NOTE2, { ...NOTE, text: "again", updated: E }] } })); assert.deepEqual(r.profile.sections.notes.items.map((n) => n.text), ["two", "again"]); assert.deepEqual(r.profile.unreadable.map((u) => [u.section, u.index]), [["notes", 0]]);
  r = OK(top({ bookmarks: { v: 1, items: [{ star: "A", added: T }, { star: "A", added: E }, { star: "B", added: T }] } })); assert.deepEqual(r.profile.sections.bookmarks.items.map((x) => [x.star, x.added]), [["A", E], ["B", T]]);
  r = OK(top({ opened: { v: 1, items: [{ star: "A", last: L }, { star: "B", last: T }, { star: "A", last: E }] } })); assert.deepEqual(r.profile.sections.opened.items.map((x) => x.star), ["B", "A"]); assert.deepEqual(r.profile.unreadable.map((u) => u.index), [0]);
  r = OK(top({ opened: { v: 1, items: [{ star: "A", last: T }, { star: "A", last: T }] } })); assert.deepEqual(r.profile.sections.opened.items, []);
  const z = OK(top({ marks: { v: 1, items: [{ ...MARK, updated: "2026-01-01T00:00:00Z" }, { ...MARK, mark: "objected", updated: "2026-01-01T00:00:00.000Z" }] } })); assert.deepEqual(z.profile.sections.marks.items, [], "the same instant spelled with and without a fraction is EQUAL"); assert.equal(z.report.unreadable, 2);
  const f = OK(top({ marks: { v: 1, items: [{ ...MARK, updated: "2026-01-01T00:00:00.5Z" }, { ...MARK, mark: "objected", updated: "2026-01-01T00:00:00.25Z" }] } })); assert.equal(f.profile.sections.marks.items[0].updated, "2026-01-01T00:00:00.5Z", ".5 is later than .25");
});

test("RP6c note times may carry ANY number of fraction digits (the store's validator takes them): equal and later are judged by value, not by text (Aleph's finding on 243)", () => {
  const at = (f) => "2026-11-29T12:00:00." + f + "Z";
  const pair = (a, b) => OK(top({ notes: { v: 1, items: [{ ...NOTE, updated: at(a), text: "A" }, { ...NOTE, updated: at(b), text: "B" }] } }));
  let r = pair("123", "1231"); assert.deepEqual(r.profile.sections.notes.items.map((n) => n.text), ["B"], ".1231 is later than .123"); assert.deepEqual(r.profile.unreadable.map((u) => [u.index, u.reason]), [[0, "duplicate"]]);
  r = pair("1231", "123"); assert.deepEqual(r.profile.sections.notes.items.map((n) => n.text), ["A"]);
  r = pair("123", "1230"); assert.deepEqual(r.profile.sections.notes.items, [], ".1230 equals .123: neither loads"); assert.equal(r.report.unreadable, 2);
  r = pair("1", "1000000"); assert.deepEqual(r.profile.sections.notes.items, [], "seven digits, equal value");
  r = pair("12", "1200001"); assert.deepEqual(r.profile.sections.notes.items.map((n) => n.text), ["B"]);
  r = pair("999", "9990000000001"); assert.deepEqual(r.profile.sections.notes.items.map((n) => n.text), ["B"], "a long fraction decides by its last digit");
  const noFrac = OK(top({ notes: { v: 1, items: [{ ...NOTE, updated: "2026-11-29T12:00:00Z", text: "A" }, { ...NOTE, updated: "2026-11-29T12:00:00.000Z", text: "B" }] } })); assert.deepEqual(noFrac.profile.sections.notes.items, [], "no fraction equals .000");
});

test("RP7 an opened list over 20 keeps the first 20 and counts the rest", () => {
  const items = Array.from({ length: 23 }, (_, i) => ({ star: "S" + i, last: T }));
  const { profile: p, report } = OK(top({ opened: { v: 1, items } })); assert.deepEqual(p.sections.opened.items.map((x) => x.star), items.slice(0, 20).map((x) => x.star)); assert.equal(report.dropped.items, 3);
  assert.equal(OK(top({ opened: { v: 1, items: items.slice(0, 20) } })).report.dropped.items, 0);
});

test("RP8 kept sections: exactly 256 KiB each is accepted, one byte more refuses; 1 MiB in total is accepted, one byte more refuses; never truncated", () => {
  const sized = (n) => '"' + "x".repeat(n - 2) + '"';           // a JSON string of exactly n bytes of raw text
  const one = (n) => rawFile('{"future_thing":' + sized(n) + "}");
  const a = OK(one(KEPT_MAX_EACH)); assert.equal(a.profile.kept[0].bytes, KEPT_MAX_EACH); assert.equal(a.profile.kept[0].raw.length, KEPT_MAX_EACH);
  const b = BAD(one(KEPT_MAX_EACH + 1), "kept-too-big"); assert.equal(b.message, MESSAGES["kept-too-big"]);
  const four = (n4) => rawFile("{" + ["aa_one", "bb_two", "cc_three", "dd_four"].map((k, i) => '"' + k + '":' + sized(i < 3 ? KEPT_MAX_EACH : n4)).join(",") + "}");
  OK(four(KEPT_MAX_EACH)); BAD(four(KEPT_MAX_EACH + 1), "kept-too-big");
  const mixed = rawFile('{"aa_one":' + sized(KEPT_MAX_EACH) + ',"bb_two":' + sized(KEPT_MAX_EACH) + ',"cc_three":' + sized(KEPT_MAX_EACH) + ',"dd_four":' + sized(KEPT_MAX_EACH - 1) + ',"ee_five":"x"}'); BAD(mixed, "kept-too-big");
  const multi = rawFile('{"future_thing":"' + "é".repeat(KEPT_MAX_EACH / 2) + '"}'); BAD(multi, "kept-too-big");     // the limit is BYTES: this is 262146 bytes of text
  const newer = rawFile('{"marks":{"v":9,"pad":"' + "x".repeat(KEPT_MAX_EACH) + '"}}'); BAD(newer, "kept-too-big");
});

test("RP9 versions: an older known section is migrated step by step; a missing or failing step is missing-migration; v 0 or a non-number is bad-section", () => {
  const versions = { marks: 3 }, mig = { marks: { 1: (v) => ({ ...v, v: 2, items: v.items.map((i) => ({ ...i, updated: T })) }), 2: (v) => ({ ...v, v: 3 }) } };
  const old = top({ marks: { v: 1, items: [{ star: "A", step: null, mark: "followed", updated: "old" }] } });
  const { profile: p, report } = OK(old, { versions, migrations: mig }); assert.deepEqual(p.sections.marks.items, [{ star: "A", step: null, mark: "followed", updated: T }]); assert.deepEqual(report.migrated, [{ section: "marks", from: 1, to: 3 }]);
  assert.equal(OK(top({ marks: { v: 2, items: [] } }), { versions, migrations: mig }).report.migrated[0].from, 2);
  BAD(old, "missing-migration", { versions, migrations: { marks: { 2: mig.marks[2] } } });
  BAD(old, "missing-migration", { versions, migrations: { marks: { 1: () => { throw new Error("boom"); }, 2: mig.marks[2] } } });
  BAD(old, "missing-migration", { versions, migrations: { marks: { 1: () => 5, 2: mig.marks[2] } } });
  BAD(old, "missing-migration", { versions });
  for (const v of [0, -1, 1.5, "1", null, undefined]) { const body = { items: [] }; if (v !== undefined) body.v = v; const r = BAD(top({ marks: body }), "bad-section"); assert.equal(r.section, "marks"); }
  BAD(top({ marks: [] }), "bad-section"); BAD(top({ marks: "x" }), "bad-section"); BAD(top({ marks: null }), "bad-section");
  assert.equal(OK(top({ marks: { v: 2, items: [] } }), { versions: { marks: 1 } }).report.newerSections[0], "marks");
});

test("RP11 refusals change nothing and the same text gives the same answer (pure); the model does not alias the input", () => {
  const t = top({ marks: { v: 1, items: [MARK] } }); const a = readProfile(t), b = readProfile(t); assert.deepEqual(a, b); assert.notEqual(a.profile, b.profile); a.profile.sections.marks.items.push("x"); assert.equal(readProfile(t).profile.sections.marks.items.length, 1);
  assert.deepEqual(readProfile("nope"), readProfile("nope"));
});

test("RP12 never throws: 300 deterministic mutations of a rich valid file give an answer with a code or a model", () => {
  const base = top({ marks: { v: 1, items: [MARK] }, notes: { v: 1, items: [NOTE] }, bookmarks: { v: 1, items: [{ star: "A", added: T }] }, opened: { v: 1, items: [{ star: "A", last: T }] }, stopped: { v: 1, star: "A", step: H12, at: T }, future_thing: { a: [1, "}"] } });
  let seed = 4242; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; const alpha = '{}[]",:\\ 01abé'; let oks = 0, bads = 0;
  for (let i = 0; i < 300; i++) { let t = base; for (let j = 0, k = 1 + Math.floor(rnd() * 3); j < k; j++) { const p = Math.floor(rnd() * t.length), op = Math.floor(rnd() * 3), ch = alpha[Math.floor(rnd() * alpha.length)]; t = op === 0 ? t.slice(0, p) + ch + t.slice(p) : op === 1 ? t.slice(0, p) + t.slice(p + 1) : t.slice(0, p) + ch + t.slice(p + 1); }
    const r = readProfile(t); assert.equal(typeof r.ok, "boolean"); if (r.ok) { oks += 1; assert.ok(r.profile && r.report); } else { bads += 1; assert.ok(typeof r.code === "string" && r.message.length > 0); } }
  assert.ok(oks > 5 && bads > 5, oks + " ok, " + bads + " refused");
});

test("RP10b source hygiene and imports: profile.js imports only profilescan, marks and privatenotes, calls no JSON.parse, builds no markup or link", () => {
  const src = readFileSync(fileURLToPath(new URL("../profile.js", import.meta.url)), "utf8");
  const imports = [...src.matchAll(/^import .* from "([^"]+)";?$/gm)].map((m) => m[1]).sort(); assert.deepEqual(imports, ["./marks.js", "./privatenotes.js", "./profilescan.js"]);
  for (const bad of ["JSON.parse", "eval(", "Function(", "innerHTML", "document", "window", "localStorage", "fetch(", "import(", "require(", "href", "createElement", "setAttribute", "<a ", "src="]) assert.ok(!src.includes(bad), bad);
});

test("RP13 the note validator is the store's: parseNoteRecord is exported by privatenotes.js and keeps its behaviour", () => {
  assert.deepEqual(parseNoteRecord(NOTE), { v: 1, id: NOTE.id, created: T, updated: T, anchor: { statement: "New.grh", pin: "p1", step: null }, text: "hello" });
  assert.deepEqual(parseNoteRecord({ ...NOTE, extra: 1 }), parseNoteRecord(NOTE));
  for (const bad of [null, 5, "x", [], { ...NOTE, v: 2 }, { ...NOTE, id: "x" }, { ...NOTE, created: "x" }, { ...NOTE, text: 5 }, { ...NOTE, anchor: null }]) assert.throws(() => parseNoteRecord(bad));
});

test("RP2f a note the store would refuse is listed as unreadable, not loaded: empty or blank text, more than 20,000 code points; exactly 20,000 loads (code points, not UTF-16 units); every note the reader loads is one the notes import accepts", async () => {
  const items = (texts) => texts.map((text, i) => ({ ...NOTE, id: String(i + 1).padStart(32, "0"), text }));
  const bad = ["", " ", "   ", "\n", "\t \r\n ", "x".repeat(20001), "\u{1F600}".repeat(20001), "a".repeat(20000) + "\u{1F600}"];
  const good = ["x", " x ", "x".repeat(20000), "\u{1F600}".repeat(20000), "a\nb"];
  const r = OK(top({ notes: { v: 1, items: items([...bad, ...good]) } }));
  assert.deepEqual(r.profile.unreadable.map((u) => [u.section, u.index]), bad.map((_, i) => ["notes", i]));
  assert.deepEqual(r.profile.sections.notes.items.map((n) => n.text), good); assert.equal(r.report.unreadable, bad.length);
  for (const n of r.profile.sections.notes.items) { const desk = createDesk({ storage: new FakeStore(), now: () => T }); const imp = await desk.importFile(JSON.stringify({ format: "rdesk-export", v: 1, exported: T, notes: [n], recent: [] }), { confirm: () => true }); assert.equal(imp.added, 1, "the notes import takes every note the reader loaded"); assert.deepEqual(desk.getNote(n.id), n); }
  const w = pr.writeProfile({ ...r.profile, sections: { ...r.profile.sections, notes: { v: 1, items: items(["   "]) } } }, { saved: T }); assert.equal(w.ok, false); assert.equal(w.code, "bad-model", "the writer's read-back refuses such a note too");
});
