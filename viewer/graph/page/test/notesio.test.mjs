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
       countConflicts {n}, countOlder {n}), then buttons: strings.importConfirm (class notes-confirm) and strings.importCancel (class notes-cancel). When added, newer and conflicts are all zero it shows strings.importNothing instead of the Confirm button (Cancel stays).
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
import { createDesk, NOTE_PREFIX } from "../privatenotes.js";
import { createNotesIO } from "../notesio.js";

const KEYS = ["exportButton", "importButton", "importTrust", "countAdded", "countNewer", "countUnchanged", "countConflicts", "countOlder", "importNothing", "importConfirm", "importCancel", "importDone",
  "importStopped", "stoppedWhyFull", "stoppedWhyOther", "stoppedKept", "stoppedRecent", "stoppedRetry", "stoppedListSaved", "stoppedListNotSaved",
  "refuseTooBig", "refuseNotText", "refuseNotJson", "refuseNotObject", "refuseFormat", "refuseUnreadableFile", "refuseVersion", "refuseNoList", "refuseField", "refuseRepeat", "refuseRecent", "refuseEmpty", "refuseTooLong", "refuseTail", "blocked", "exportFailed"];
const TOK = { countAdded: " {n}", countNewer: " {n}", countUnchanged: " {n}", countConflicts: " {n}", countOlder: " {n}", importStopped: " {saved}/{total}", refuseFormat: " {found}", refuseVersion: " {found}", refuseField: " {n}/{field}", refuseRepeat: " {n}", refuseEmpty: " {n}", refuseTooLong: " {n}" };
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
