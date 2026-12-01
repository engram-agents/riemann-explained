/* notesio.js: Export, Import and the unreadable-records download for the Reader's Desk home page (design v1.5 section E, A6; page strings v1.2). Written BEFORE the code (contract-first).
   It builds on the desk's import/export (privatenotes.js) and on the error FIELDS added by PR 190 (reason, found, n, field, total, recentOnly). It creates no element itself, reads no file itself, makes no download itself and
   holds no sentence: the page injects the desk, el, formEl, save, readText, strings and (optionally) onChanged and signal.
   CONTRACT
     createNotesIO({ desk, el, formEl, save, readText, strings, onChanged, signal }) -> { root, downloadUnreadable() }
       save({ kind, text }) -> { name }: the page's bound call of savefile.js (kind "notes" or "unreadable"; the page supplies doc and the date). readText(file) -> Promise<string>: the page's file reader.
       strings: string values for EXACTLY the keys listed in KEYS below (a missing or non-string one THROWS TypeError /strings/).
     root is a div class notes-io holding: a button class notes-export (text strings.exportButton); a label class notes-import (formEl) that wraps the text strings.importButton and one input of type file accepting .json; a div class notes-io-status (the one place any
       result or question is shown, replaced each time).
     Export (click): desk.exportAll(); save({ kind: "notes", text: <the file> }); nothing is shown on success. A desk that cannot read (NotesError storage-unavailable) shows strings.blocked and saves nothing; a save() that throws shows strings.exportFailed (never rethrown).
     Import: choosing a file (the input's change event) reads it with readText(file) and runs desk.previewImport(text). Nothing is written yet. The status shows strings.importTrust, then one p per count that is not zero (strings.countAdded {n}, countNewer {n}, countUnchanged {n},
       countConflicts {n}), then buttons: strings.importConfirm (class notes-confirm) and strings.importCancel (class notes-cancel). When added, newer and conflicts are all zero it shows strings.importNothing instead of the Confirm button (Cancel stays).
       Confirm runs desk.importFile(text, { confirm: () => true }): on success the status shows strings.importDone and onChanged() is called once; on an import-stopped NotesError it shows strings.importStopped ({saved} of {total}), then strings.stoppedWhyFull when fault is storage-full else
       strings.stoppedWhyOther, then strings.stoppedRecent when recentOnly else strings.stoppedKept, then strings.stoppedRetry, then strings.stoppedListSaved with the first words of each saved note and strings.stoppedListNotSaved with the first words of each not-saved note (looked up in the chosen file by id; first words =
       the first non-blank line of the note's text, at most 40 code points; an id the file does not hold is shown as a bare id), and onChanged() is called when anything was saved. Cancel empties the status and replaces the input element with a fresh one (so the same file can be chosen again); the old input leaves root.
     Refusals write nothing and show ONE line plus strings.refuseTail: too-big -> refuseTooBig; bad-file -> reason not-text refuseNotText, not-json refuseNotJson, not-object refuseNotObject, format refuseFormat {found}, unreadable-file refuseUnreadableFile; wrong-version -> refuseVersion {found};
       bad-shape -> reason no-list refuseNoList, field refuseField {n} {field}, repeat refuseRepeat {n}, recent refuseRecent; empty -> refuseEmpty {n}; too-long -> refuseTooLong {n}; storage-unavailable -> strings.blocked. A readText that rejects counts as not-text. Any other error propagates.
     Templates: {n}, {saved}, {total}, {found}, {field} are filled by plain value replacement (a value may look like a replacement pattern). Every value that came from a file or storage reaches the page only as a plain string child of el (a text node).
     downloadUnreadable(): desk.exportUnreadable(); save({ kind: "unreadable", text: <its file> }); storage-unavailable shows strings.blocked; a throwing save shows strings.exportFailed.
     Every listener carries { signal }. The module has no document, window, textContent, innerHTML, network or storage door; its only import is ./privatenotes.js (NotesError). */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { makeFakeDoc } from "./fakedoc.mjs";
import * as dom from "../dom.js";
import { createDesk, NOTE_PREFIX, NotesError } from "../privatenotes.js";
import { createNotesIO, STOPPED_UNREADABLE } from "../notesio.js";

const KEYS = ["exportButton", "importButton", "importTrust", "countAdded", "countNewer", "countUnchanged", "countConflicts", "importNothing", "importConfirm", "importCancel", "importDone",
  "importStopped", "stoppedWhyFull", "stoppedWhyOther", "stoppedKept", "stoppedRecent", "stoppedRetry", "stoppedListSaved", "stoppedListNotSaved",
  "refuseTooBig", "refuseNotText", "refuseNotJson", "refuseNotObject", "refuseFormat", "refuseUnreadableFile", "refuseVersion", "refuseNoList", "refuseField", "refuseRepeat", "refuseRecent", "refuseEmpty", "refuseTooLong", "refuseTail", "blocked", "exportFailed"];
const TOK = { countAdded: " {n}", countNewer: " {n}", countUnchanged: " {n}", countConflicts: " {n}", importStopped: " {saved}/{total}", refuseFormat: " {found}", refuseVersion: " {found}", refuseField: " {n}/{field}", refuseRepeat: " {n}", refuseEmpty: " {n}", refuseTooLong: " {n}" };
const S = Object.fromEntries(KEYS.map((k) => [k, "S-" + k + (TOK[k] || "")]));
const fillS = (k, vals) => Object.entries(vals).reduce((s, [t, v]) => s.split("{" + t + "}").join(String(v)), S[k]);

class Store {
  constructor() { this.m = new Map(); this.writes = 0; this.failAfter = Infinity; this.failWith = null; this.failGet = null; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { if (this.failGet) throw this.failGet; return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { if (this.writes >= this.failAfter) { throw this.failWith || Object.assign(new Error("quota"), { name: "QuotaExceededError" }); } this.writes += 1; this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}
let t = 0, n = 0;
const now = () => new Date(Date.UTC(2026, 10, 29, 10, 0, 0) + 1000 * ++t).toISOString();
const rid = () => String(++n).padStart(32, "0");
const mkDesk = (st) => createDesk({ storage: st, now, randomId: rid });
const A = (s) => ({ statement: s, pin: "p", step: null });
function mkDoc() {
  const doc = makeFakeDoc(); const base = doc.createElement;
  doc.createElement = (tag) => { const x = base(tag); x.replaceChildren = function (...k) { this.children = k; }; x.listeners = []; x.addEventListener = function (type, fn, o) { this.listeners.push({ type, fn, o }); }; return x; };
  return doc;
}
function mk(st, extra = {}) {
  const doc = mkDoc(); const desk = extra.desk || mkDesk(st); const saves = []; const calls = { changed: 0 };
  const io = createNotesIO({ desk, el: dom.makeEl(doc), formEl: dom.makeFormEl(doc), save: (a) => { if (extra.saveThrows) throw new TypeError("boom"); saves.push(a); return { name: "x.json" }; },
    readText: extra.readText || ((f) => Promise.resolve(f.text)), strings: S, onChanged: () => { calls.changed += 1; }, ...extra.opts });
  return { doc, io, desk, saves, calls };
}
const walk = (x, f) => { f(x); for (const c of x.children || []) walk(c, f); };
const all = (r) => { const o = []; walk(r, (x) => o.push(x)); return o; };
const cls = (r, c) => all(r).filter((x) => x.nodeType === 1 && (x.attrs.class || "").split(" ").includes(c));
const textOf = (x) => (x.nodeType === 3 ? x.textContent : (x.children || []).map(textOf).join(""));
const ptexts = (r) => all(r).filter((x) => x.tagName === "P").map(textOf);
const status = (io) => cls(io.root, "notes-io-status")[0];
const fire = (x, type, ev = {}) => { const ls = x.listeners.filter((l) => l.type === type); assert.ok(ls.length >= 1, "no " + type + " listener on " + x.tagName + " " + (x.attrs.class || "")); return Promise.all(ls.map((l) => l.fn(ev))); };
const input = (io) => all(io.root).find((x) => x.tagName === "INPUT");
const choose = async (io, text) => { const inp = input(io); inp.files = [{ text }]; await fire(inp, "change"); await new Promise((r) => setTimeout(r, 0)); };
const exportOf = (count = 3, recent = false) => { const st = new Store(); const d = mkDesk(st); for (let i = 0; i < count; i++) d.addNote(A("st-" + i), "note number " + i); if (recent) d.markOpened({ statement: "st-0", step: null }); return JSON.parse(d.exportAll().file); };
const j = JSON.stringify;
const noteKeys = (st) => [...st.m.keys()].filter((k) => k.startsWith(NOTE_PREFIX));

test("N1 the layout: Export button, an Import label wrapping one file input (.json), an empty status area; every string key is required", () => {
  const st = new Store(); const { io } = mk(st);
  assert.equal(textOf(cls(io.root, "notes-export")[0]), S.exportButton);
  const lab = cls(io.root, "notes-import")[0]; assert.equal(lab.tagName, "LABEL"); assert.ok(textOf(lab).includes(S.importButton));
  const inp = input(io); assert.deepEqual([inp.attrs.type, inp.attrs.accept], ["file", ".json"]); assert.equal(all(io.root).filter((x) => x.tagName === "INPUT").length, 1);
  assert.equal(textOf(status(io)), "");
  const doc = mkDoc(); const base = { desk: mkDesk(st), el: dom.makeEl(doc), formEl: dom.makeFormEl(doc), save: () => ({}), readText: async () => "" };
  for (const k of KEYS) { assert.throws(() => createNotesIO({ ...base, strings: { ...S, [k]: undefined } }), /strings/i, k); assert.throws(() => createNotesIO({ ...base, strings: { ...S, [k]: 2 } }), /strings/i, k); }
});

test("N2 Export saves the desk's file as kind notes and shows nothing; blocked storage shows the blocked sentence; a throwing save shows exportFailed and is not rethrown", async () => {
  const st = new Store(); mkDesk(st).addNote(A("st-a"), "one"); st.m.set(NOTE_PREFIX + "d".repeat(32), "junk");
  const m = mk(st); await fire(cls(m.io.root, "notes-export")[0], "click");
  assert.equal(m.saves.length, 1); assert.equal(m.saves[0].kind, "notes"); assert.equal(JSON.parse(m.saves[0].text).format, "rdesk-export"); assert.equal(JSON.parse(m.saves[0].text).notes.length, 1); assert.equal(textOf(status(m.io)), "");
  const b = new Store(); b.failGet = new Error("blocked"); const mb = mk(b, { desk: createDesk({ storage: b, now, randomId: rid }) }); await fire(cls(mb.io.root, "notes-export")[0], "click");
  assert.equal(mb.saves.length, 0); assert.equal(textOf(status(mb.io)), S.blocked);
  const mt = mk(st, { saveThrows: true }); await fire(cls(mt.io.root, "notes-export")[0], "click"); assert.equal(textOf(status(mt.io)), S.exportFailed);
});

test("N3 choosing a file previews and writes nothing: the trust line, only the non-zero counts filled, then Import and Cancel", async () => {
  const f = exportOf(3); const st = new Store(); const m = mk(st); await choose(m.io, j(f));
  const p = ptexts(status(m.io)); assert.equal(p[0], S.importTrust);
  assert.deepEqual(p.slice(1), [fillS("countAdded", { n: 3 })]);
  assert.equal(textOf(cls(status(m.io), "notes-confirm")[0]), S.importConfirm); assert.equal(textOf(cls(status(m.io), "notes-cancel")[0]), S.importCancel);
  assert.equal(st.writes, 0); assert.equal(m.calls.changed, 0);
});

test("N4 a file that would change nothing shows the nothing sentence and the unchanged count, with Cancel but no Confirm", async () => {
  const f = exportOf(2); const st = new Store(); const m = mk(st); await choose(m.io, j(f)); await fire(cls(status(m.io), "notes-confirm")[0], "click");
  const m2 = mk(st, { desk: m.desk }); await choose(m2.io, j(f));
  const p = ptexts(status(m2.io)); assert.ok(p.includes(S.importNothing)); assert.ok(p.includes(fillS("countUnchanged", { n: 2 }))); assert.ok(!p.includes(fillS("countAdded", { n: 2 })));
  assert.equal(cls(status(m2.io), "notes-confirm").length, 0); assert.equal(cls(status(m2.io), "notes-cancel").length, 1);
});

test("N5 Confirm imports: the done line, onChanged once, the notes are in the desk, the question is gone", async () => {
  const f = exportOf(3); const st = new Store(); const m = mk(st); await choose(m.io, j(f)); await fire(cls(status(m.io), "notes-confirm")[0], "click"); await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(ptexts(status(m.io)), [S.importDone]); assert.equal(m.calls.changed, 1); assert.equal(noteKeys(st).length, 3); assert.equal(cls(status(m.io), "notes-confirm").length, 0);
});

test("N6 Cancel empties the status, writes nothing, and puts a fresh file input in place of the old one", async () => {
  const st = new Store(); const m = mk(st); const old = input(m.io); await choose(m.io, j(exportOf(2))); await fire(cls(status(m.io), "notes-cancel")[0], "click");
  assert.equal(textOf(status(m.io)), ""); assert.equal(st.writes, 0); assert.notEqual(input(m.io), old); assert.ok(!all(m.io.root).includes(old)); assert.equal(all(m.io.root).filter((x) => x.tagName === "INPUT").length, 1);
});

const REFUSALS = () => {
  const f = exportOf(3);
  const rec = (mut) => { const g = structuredClone(f); mut(g); return j(g); };
  return [
    ["too-big", "x".repeat(6 * 1024 * 1024), S.refuseTooBig],
    ["not-json", "{nope", S.refuseNotJson],
    ["not-object", "[1]", S.refuseNotObject],
    ["format", j({ ...f, format: "other" }), fillS("refuseFormat", { found: '"other"' })],
    ["format missing", rec((g) => { delete g.format; }), fillS("refuseFormat", { found: "missing" })],
    ["unreadable-file", j({ format: "rdesk-unreadable", v: 1, records: [] }), S.refuseUnreadableFile],
    ["version", j({ ...f, v: 2 }), fillS("refuseVersion", { found: "2" })],
    ["no-list", j({ ...f, notes: "nope" }), S.refuseNoList],
    ["field", rec((g) => { delete g.notes[1].created; }), null],
    ["repeat", rec((g) => { g.notes[2].id = g.notes[0].id; }), fillS("refuseRepeat", { n: 3 })],
    ["recent", j({ ...f, recent: "nope" }), S.refuseRecent],
    ["empty", rec((g) => { g.notes[1].text = "  "; }), fillS("refuseEmpty", { n: 2 })],
    ["too-long", rec((g) => { g.notes[2].text = "x".repeat(20001); }), fillS("refuseTooLong", { n: 3 })],
  ];
};
test("N7 every refusal shows its one filled line and the tail, and writes nothing", async () => {
  for (const [name, text, expected] of REFUSALS()) {
    const st = new Store(); const m = mk(st); await choose(m.io, text); const p = ptexts(status(m.io));
    if (expected !== null) assert.equal(p[0], expected, name); else assert.ok(p[0].startsWith("S-refuseField 2/") && p[0].includes("created"), p[0]);
    assert.deepEqual([p.length, p[1]], [2, S.refuseTail], name); assert.equal(st.writes, 0, name); assert.equal(cls(status(m.io), "notes-confirm").length, 0, name);
  }
});

test("N8 a file the reader cannot read (readText rejects or gives a non-string) counts as not text; a non-NotesError from the desk propagates", async () => {
  for (const readText of [() => Promise.reject(new Error("io")), () => Promise.resolve(5)]) {
    const st = new Store(); const m = mk(st, { readText }); await choose(m.io, "ignored"); assert.deepEqual(ptexts(status(m.io)), [S.refuseNotText, S.refuseTail]);
  }
  const st = new Store(); const desk = mkDesk(st); const boom = new TypeError("bug"); desk.previewImport = async () => { throw boom; }; const m = mk(st, { desk });
  const inp = input(m.io); inp.files = [{ text: "{}" }]; await assert.rejects(Promise.all(inp.listeners.filter((l) => l.type === "change").map((l) => l.fn({}))), (e) => e === boom);
});

test("N9 a stopped import: saved of total, the why, kept (or the recent-only line), retry, and the two lists with first words; onChanged because something was saved", async () => {
  const f = exportOf(3); const st = new Store(); st.failAfter = 1; const m = mk(st);
  await choose(m.io, j(f)); await fire(cls(status(m.io), "notes-confirm")[0], "click"); await new Promise((r) => setTimeout(r, 0));
  const p = ptexts(status(m.io)); assert.equal(p[0], fillS("importStopped", { saved: 1, total: 3 }));
  assert.deepEqual(p.slice(1, 4), [S.stoppedWhyFull, S.stoppedKept, S.stoppedRetry]);
  const t = textOf(status(m.io)); assert.ok(t.includes(S.stoppedListSaved) && t.includes(S.stoppedListNotSaved)); for (const x of f.notes) assert.ok(t.includes(x.text), x.text);
  assert.equal(m.calls.changed, 1);
  const g = exportOf(2, true); const st2 = new Store(); st2.failAfter = 2; const m2 = mk(st2); await choose(m2.io, j(g)); await fire(cls(status(m2.io), "notes-confirm")[0], "click"); await new Promise((r) => setTimeout(r, 0));
  const q = ptexts(status(m2.io)); assert.deepEqual([q[0], q[1], q[2], q[3]], [fillS("importStopped", { saved: 2, total: 2 }), S.stoppedWhyFull, S.stoppedRecent, S.stoppedRetry]); assert.ok(!q.includes(S.stoppedKept));
  const st3 = new Store(); st3.failAfter = 0; st3.failWith = new Error("weird"); const m3 = mk(st3); await choose(m3.io, j(f)); await fire(cls(status(m3.io), "notes-confirm")[0], "click"); await new Promise((r) => setTimeout(r, 0));
  assert.equal(ptexts(status(m3.io))[1], S.stoppedWhyOther); assert.equal(m3.calls.changed, 0);
});

test("N10 hostile values from a file are text only: a format that looks like markup, and hostile first words in the stop lists", async () => {
  const H = "<img src=x onerror=alert(1)> $& {n}";
  const f = exportOf(3); const st0 = new Store(); const m0 = mk(st0); await choose(m0.io, j({ ...f, format: H }));
  assert.equal(ptexts(status(m0.io))[0], fillS("refuseFormat", { found: j(H) }));
  const g = exportOf(3); g.notes[1].text = H + " second words"; const st = new Store(); st.failAfter = 0; const m = mk(st);
  await choose(m.io, j(g)); await fire(cls(status(m.io), "notes-confirm")[0], "click"); await new Promise((r) => setTimeout(r, 0));
  assert.ok(textOf(status(m.io)).includes("<img src=x onerror=alert(1)>"));
  for (const mm of [m0, m]) assert.ok(mm.doc.made.every((x) => ["DIV", "P", "BUTTON", "LABEL", "INPUT", "SPAN", "UL", "LI"].includes(x.tagName)), mm.doc.made.map((x) => x.tagName).join());
});

test("N11 downloadUnreadable saves kind unreadable with the desk's file; blocked and a throwing save show their sentences", async () => {
  const st = new Store(); st.m.set(NOTE_PREFIX + "d".repeat(32), "junk"); const m = mk(st); m.io.downloadUnreadable();
  assert.equal(m.saves.length, 1); assert.equal(m.saves[0].kind, "unreadable"); assert.equal(JSON.parse(m.saves[0].text).format, "rdesk-unreadable"); assert.equal(JSON.parse(m.saves[0].text).records.length, 1);
  const b = new Store(); b.m.set(NOTE_PREFIX + "d".repeat(32), "junk"); b.failGet = new Error("x"); const mb = mk(b, { desk: createDesk({ storage: b, now, randomId: rid }) }); mb.io.downloadUnreadable(); assert.equal(textOf(status(mb.io)), S.blocked); assert.equal(mb.saves.length, 0);
  const mt = mk(st, { saveThrows: true }); mt.io.downloadUnreadable(); assert.equal(textOf(mt.io.root.children ? status(mt.io) : mt.io.root), S.exportFailed);
});

test("N12 a second file replaces the first one's status; every listener carries the page's signal", async () => {
  const sig = { aborted: false }; const st = new Store(); const m = mk(st, { opts: { signal: sig } });
  await choose(m.io, "{nope"); assert.equal(ptexts(status(m.io))[0], S.refuseNotJson); await choose(m.io, j(exportOf(1))); assert.equal(ptexts(status(m.io))[0], S.importTrust);
  for (const x of all(m.io.root)) for (const l of x.listeners || []) assert.deepEqual(l.o, { signal: sig }, x.tagName);
  assert.ok(all(m.io.root).filter((x) => (x.listeners || []).length).length >= 3);
});

test("N13 the source: no element creation, no document/window, no network or storage door, no file reading, one import", () => {
  const src = readFileSync(fileURLToPath(new URL("../notesio.js", import.meta.url)), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  for (const bad of ["createElement", "createTextNode", "innerHTML", "outerHTML", "insertAdjacentHTML", "document", "window", "globalThis", "location", "fetch", "XMLHttpRequest", "sendBeacon", "WebSocket", "localStorage", "sessionStorage", "FileReader", "Blob", "URL", "eval(", "Function(", "import(", "textContent =", "href", ".value ="])
    assert.ok(!src.includes(bad), "found " + bad);
  assert.deepEqual([...src.matchAll(/from\s+["']([^"']+)["']/g)].map((x) => x[1]).filter((p) => p !== "./privatenotes.js"), []);
});

/* ---- pins for the mutants my own run left alive ---- */
test("N14 Confirm is offered when only newer notes or only conflicts would change (nothing is added), and the nothing sentence is then absent", async () => {
  const f = exportOf(2); const st = new Store(); const m = mk(st); await choose(m.io, j(f)); await fire(cls(status(m.io), "notes-confirm")[0], "click"); await new Promise((r) => setTimeout(r, 0));
  const newer = structuredClone(f); newer.notes[0].text = "edited later"; newer.notes[0].updated = "2030-01-01T00:00:00.000Z";
  const m1 = mk(st, { desk: m.desk }); await choose(m1.io, j(newer)); const p1 = ptexts(status(m1.io));
  assert.ok(p1.includes(fillS("countNewer", { n: 1 })) && !p1.includes(S.importNothing)); assert.equal(cls(status(m1.io), "notes-confirm").length, 1);
  const conflict = structuredClone(f); conflict.notes[1].text = "same time different words";
  const m2 = mk(st, { desk: m.desk }); await choose(m2.io, j(conflict)); const p2 = ptexts(status(m2.io));
  assert.ok(p2.includes(fillS("countConflicts", { n: 1 })) && !p2.includes(S.importNothing)); assert.equal(cls(status(m2.io), "notes-confirm").length, 1);
});

test("N15 first words in the stop lists: the first non-blank line, trimmed, cut at exactly 40 code points; an id the file does not hold shows as the bare id", async () => {
  const f = exportOf(3); f.notes[0].text = "\n   \n  spaced first line  \nsecond"; f.notes[1].text = "\u{1F600}".repeat(60); const st = new Store(); st.failAfter = 0; const m = mk(st);
  await choose(m.io, j(f)); await fire(cls(status(m.io), "notes-confirm")[0], "click"); await new Promise((r) => setTimeout(r, 0));
  const lis = all(status(m.io)).filter((x) => x.tagName === "LI").map(textOf);
  assert.ok(lis.includes("spaced first line")); assert.ok(lis.includes("\u{1F600}".repeat(40))); assert.ok(!lis.some((x) => x.includes("second")));
});

/* ---- folded from reviewer round 1 (retry instruction, double Confirm, stale results, headings) ---- */
const gate = () => { let go; const p = new Promise((r) => { go = r; }); return { p, go }; };
const settle = () => new Promise((r) => setTimeout(r, 0));

test("N16 after every outcome (done, stopped, a refusal) the file input is a fresh element and the status text stays, so 'import the same file again' can be done", async () => {
  const f = exportOf(3); const st = new Store(); const m = mk(st); let before = input(m.io);
  await choose(m.io, j(f)); await fire(cls(status(m.io), "notes-confirm")[0], "click"); await settle();
  assert.deepEqual(ptexts(status(m.io)), [S.importDone]); assert.notEqual(input(m.io), before); assert.equal(all(m.io.root).filter((x) => x.tagName === "INPUT").length, 1);
  const st2 = new Store(); st2.failAfter = 1; const m2 = mk(st2); before = input(m2.io); await choose(m2.io, j(f)); await fire(cls(status(m2.io), "notes-confirm")[0], "click"); await settle();
  assert.equal(ptexts(status(m2.io))[0], fillS("importStopped", { saved: 1, total: 3 })); assert.notEqual(input(m2.io), before);
  const m3 = mk(new Store()); before = input(m3.io); await choose(m3.io, "{nope"); assert.deepEqual(ptexts(status(m3.io)), [S.refuseNotJson, S.refuseTail]); assert.notEqual(input(m3.io), before);
  const m4 = mk(new Store()); before = input(m4.io); await choose(m4.io, j(f)); assert.equal(input(m4.io), before, "a preview keeps the chosen input until an outcome");
});

test("N17 a second Confirm click while the first import is running does nothing: one importFile, one onChanged", async () => {
  const f = exportOf(3); const st = new Store(); const m = mk(st); let calls = 0; const g = gate(); const orig = m.desk.importFile.bind(m.desk);
  m.desk.importFile = async (t, o) => { calls += 1; await g.p; return orig(t, o); };
  await choose(m.io, j(f)); const btn = cls(status(m.io), "notes-confirm")[0]; const a = fire(btn, "click"); const b = fire(btn, "click"); g.go(); await Promise.all([a, b]); await settle();
  assert.equal(calls, 1); assert.equal(m.calls.changed, 1); assert.deepEqual(ptexts(status(m.io)), [S.importDone]); assert.equal(noteKeys(st).length, 3);
});

test("N18 stale results never overwrite newer state: Cancel during a running Confirm keeps the status empty; choosing another file during it keeps that file's preview; of two overlapping choices the LAST chosen wins, and Confirm imports that one", async () => {
  const f = exportOf(3);
  { const st = new Store(); const m = mk(st); const g = gate(); const orig = m.desk.importFile.bind(m.desk); m.desk.importFile = async (t, o) => { await g.p; return orig(t, o); };
    await choose(m.io, j(f)); const run = fire(cls(status(m.io), "notes-confirm")[0], "click"); await fire(cls(status(m.io), "notes-cancel")[0], "click"); g.go(); await run; await settle();
    assert.equal(textOf(status(m.io)), ""); assert.equal(noteKeys(st).length, 3, "the running import still finishes"); assert.equal(m.calls.changed, 1); }
  { const st = new Store(); const m = mk(st); const g = gate(); const orig = m.desk.importFile.bind(m.desk); m.desk.importFile = async (t, o) => { await g.p; return orig(t, o); };
    await choose(m.io, j(f)); const run = fire(cls(status(m.io), "notes-confirm")[0], "click"); await choose(m.io, j(exportOf(1))); g.go(); await run; await settle();
    const p = ptexts(status(m.io)); assert.equal(p[0], S.importTrust); assert.ok(p.includes(fillS("countAdded", { n: 1 })) || p.includes(fillS("countUnchanged", { n: 1 }))); assert.ok(!p.includes(S.importDone)); }
  { const st = new Store(); const slow = gate(); const small = exportOf(1);
    const readText = (file) => (file.slow ? slow.p.then(() => file.text) : Promise.resolve(file.text));
    const m = mk(st, { readText }); const inp = input(m.io); inp.files = [{ text: j(exportOf(5)), slow: true }]; const first = fire(inp, "change"); await settle();
    inp.files = [{ text: j(small) }]; await fire(inp, "change"); await settle(); slow.go(); await first; await settle();
    assert.ok(ptexts(status(m.io)).includes(fillS("countAdded", { n: 1 })), ptexts(status(m.io)).join("|")); await fire(cls(status(m.io), "notes-confirm")[0], "click"); await settle(); assert.equal(noteKeys(st).length, 1); }
});

test("N19 the Saved and Not saved headings show only when their list is not empty", async () => {
  const g = exportOf(2, true); const st = new Store(); st.failAfter = 2; const m = mk(st); await choose(m.io, j(g)); await fire(cls(status(m.io), "notes-confirm")[0], "click"); await settle();
  const t = textOf(status(m.io)); assert.ok(t.includes(S.stoppedListSaved) && !t.includes(S.stoppedListNotSaved));
  const f = exportOf(3); const st2 = new Store(); st2.failAfter = 0; const m2 = mk(st2); await choose(m2.io, j(f)); await fire(cls(status(m2.io), "notes-confirm")[0], "click"); await settle();
  const u = textOf(status(m2.io)); assert.ok(u.includes(S.stoppedListNotSaved) && !u.includes(S.stoppedListSaved));
});

test("N20 the fresh input also follows a not-text refusal (a read that fails) and a refusal that only shows at Confirm (the file changed or the desk refused after the preview)", async () => {
  const m = mk(new Store(), { readText: () => Promise.reject(new Error("io")) }); const before = input(m.io); await choose(m.io, "x");
  assert.deepEqual(ptexts(status(m.io)), [S.refuseNotText, S.refuseTail]); assert.notEqual(input(m.io), before);
  const st = new Store(); const m2 = mk(st); const f = exportOf(2); await choose(m2.io, j(f)); const mid = input(m2.io);
  m2.desk.importFile = async () => { throw new NotesError("too-big", "late refusal"); };
  await fire(cls(status(m2.io), "notes-confirm")[0], "click"); await settle();
  assert.deepEqual(ptexts(status(m2.io)), [S.refuseTooBig, S.refuseTail]); assert.notEqual(input(m2.io), mid);
});

/* ---- folded from reviewer round 2: a stopped or refused import is a statement about STORED data, never dropped as stale ---- */
test("N21 a stopped import is ALWAYS reported, even when the reader pressed Cancel or chose another file while it ran; onChanged fires once; the input is fresh so the retry can be done", async () => {
  const f = exportOf(3);
  for (const interfere of ["cancel", "choose"]) {
    const st = new Store(); st.failAfter = 1; const m = mk(st); const g = gate(); const orig = m.desk.importFile.bind(m.desk); m.desk.importFile = async (t, o) => { await g.p; return orig(t, o); };
    await choose(m.io, j(f)); const run = fire(cls(status(m.io), "notes-confirm")[0], "click"); const mid = input(m.io);
    if (interfere === "cancel") await fire(cls(status(m.io), "notes-cancel")[0], "click"); else await choose(m.io, j(exportOf(1)));
    g.go(); await run; await settle();
    assert.equal(ptexts(status(m.io))[0], fillS("importStopped", { saved: 1, total: 3 }), interfere); assert.equal(m.calls.changed, 1, interfere); assert.equal(noteKeys(st).length, 1);
    assert.equal(all(m.io.root).filter((x) => x.tagName === "INPUT").length, 1); assert.notEqual(input(m.io), mid, interfere);
  }
});

test("N22 a refusal that only shows at Confirm is also always shown when the reader has moved on; a stale DONE still shows nothing", async () => {
  const f = exportOf(2); const st = new Store(); const m = mk(st); const g = gate(); m.desk.importFile = async () => { await g.p; throw new NotesError("too-big", "late"); };
  await choose(m.io, j(f)); const run = fire(cls(status(m.io), "notes-confirm")[0], "click"); await fire(cls(status(m.io), "notes-cancel")[0], "click"); g.go(); await run; await settle();
  assert.deepEqual(ptexts(status(m.io)), [S.refuseTooBig, S.refuseTail]);
  const st2 = new Store(); const m2 = mk(st2); const g2 = gate(); const orig = m2.desk.importFile.bind(m2.desk); m2.desk.importFile = async (t, o) => { await g2.p; return orig(t, o); };
  await choose(m2.io, j(f)); const run2 = fire(cls(status(m2.io), "notes-confirm")[0], "click"); await fire(cls(status(m2.io), "notes-cancel")[0], "click"); g2.go(); await run2; await settle();
  assert.equal(textOf(status(m2.io)), "");
});

test("N23 a slow preview of the first file never replaces the preview of the file chosen after it", async () => {
  const st = new Store(); const m = mk(st); const slow = gate(); const orig = m.desk.previewImport.bind(m.desk); let calls = 0;
  m.desk.previewImport = async (t) => { calls += 1; if (calls === 1) await slow.p; return orig(t); };
  const inp = input(m.io); inp.files = [{ text: j(exportOf(5)) }]; const first = fire(inp, "change"); await settle(); inp.files = [{ text: j(exportOf(1)) }]; await fire(inp, "change"); await settle();
  slow.go(); await first; await settle(); const p = ptexts(status(m.io)); assert.ok(p.includes(fillS("countAdded", { n: 1 })), p.join("|")); assert.ok(!p.includes(fillS("countAdded", { n: 5 })));
});

test("N24 Confirm works again after an import finished and after one that threw: the running flag is always cleared", async () => {
  const f = exportOf(2); const st = new Store(); const m = mk(st); let calls = 0; const orig = m.desk.importFile.bind(m.desk);
  m.desk.importFile = async (t, o) => { calls += 1; if (calls === 1) throw new TypeError("desk bug"); return orig(t, o); };
  await choose(m.io, j(f)); const btn = cls(status(m.io), "notes-confirm")[0]; await assert.rejects(fire(btn, "click"), /desk bug/);
  await fire(btn, "click"); await settle(); assert.equal(calls, 2); assert.deepEqual(ptexts(status(m.io)), [S.importDone]);
  await choose(m.io, j(exportOf(3))); await fire(cls(status(m.io), "notes-confirm")[0], "click"); await settle(); assert.equal(calls, 3);
});

/* ---- the import stop for an unreadable stored recent list (issue 400): its own sentence, true, and no retry ---- */
test("N15 an import stopped with fault unreadable shows the saved-of-total line, the unreadable sentence, then the saved list: no browser-would-not-store line, no kept / recent-only line, no retry line", async () => {
  const f = exportOf(2, true); const st = new Store(); st.m.set("rdesk.v1.recent", "[{not json"); const m = mk(st);
  await choose(m.io, j(f)); await fire(cls(status(m.io), "notes-confirm")[0], "click"); await new Promise((r) => setTimeout(r, 0));
  const p = ptexts(status(m.io)); assert.equal(p[0], fillS("importStopped", { saved: 2, total: 2 })); assert.equal(p[1], STOPPED_UNREADABLE); assert.equal(p[2], S.stoppedListSaved);
  for (const k of ["stoppedWhyFull", "stoppedWhyOther", "stoppedKept", "stoppedRecent", "stoppedRetry"]) assert.ok(!p.includes(S[k]), k);
  for (const x of f.notes) assert.ok(textOf(status(m.io)).includes(x.text), x.text);
  assert.equal(st.m.get("rdesk.v1.recent"), "[{not json"); assert.equal(m.calls.changed, 1, "the notes were imported");
});
test("N15 the sentence is plain and true: the recent list stored here cannot be read, it was left as it is, the notes in the file were imported; it does not say to try again", () => {
  assert.match(STOPPED_UNREADABLE, /recent list/); assert.match(STOPPED_UNREADABLE, /cannot be read/); assert.match(STOPPED_UNREADABLE, /left as it is/); assert.match(STOPPED_UNREADABLE, /notes in the file were imported/);
  assert.doesNotMatch(STOPPED_UNREADABLE, /again|retry|try/i);
});
test("N15 a page may inject its own sentence (strings.stoppedUnreadable); the other faults keep their sentences by fault", async () => {
  const f = exportOf(1, true); const st = new Store(); st.m.set("rdesk.v1.recent", "5"); const m = mk(st, { opts: { strings: { ...S, stoppedUnreadable: "PAGE-OWN-SENTENCE" } } });
  await choose(m.io, j(f)); await fire(cls(status(m.io), "notes-confirm")[0], "click"); await new Promise((r) => setTimeout(r, 0));
  assert.equal(ptexts(status(m.io))[1], "PAGE-OWN-SENTENCE");
  const st2 = new Store(); st2.failAfter = 1; const m2 = mk(st2); await choose(m2.io, j(exportOf(3))); await fire(cls(status(m2.io), "notes-confirm")[0], "click"); await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(ptexts(status(m2.io)).slice(1, 4), [S.stoppedWhyFull, S.stoppedKept, S.stoppedRetry]);
});
