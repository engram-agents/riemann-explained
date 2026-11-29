/* noteshome.js: the READ-ONLY half of the Reader's Desk home page, /review/notes/ (design v1.5 D4, A3, A4, A6, C1). Written BEFORE the code (contract-first).
   Export, Import and the download buttons' behaviour are a SEPARATE module (notesio.js); this one only draws what is stored and hands the unreadable-download button to a callback.
   It creates no element itself and holds no sentence: the page passes the desk, el, makeLink, the view, an optional onDownloadUnreadable callback and every sentence (strings; the page's words are Ariadne's).
   CONTRACT
     createNotesHome({ desk, el, makeLink, view, strings, onDownloadUnreadable, signal }) -> { root, refresh() }
       strings: string values for EXACTLY the keys storageLine, storageWarning, stoppedHeading, stoppedNone, recentHeading, recentNone, notesHeading, notesNone, goneHeading, goneLine, importedCopy, slotStatement, slotStep, markAmbiguous, markSuggested,
         markStepGone, headUnreadable, unreadableLine, unreadableLineOne, downloadUnreadable, blocked, noIndex (a missing or non-string one THROWS TypeError /strings/).
         Three are TEMPLATES the module fills: {key} in slotStep and markSuggested (the step key), {n} in unreadableLine (the count). The filled value is only ever a step key from the map or digits.
       view: { statements: [ids in map order], steps(statement, lang) -> [{key, text_sha256}], digest?(statement, lang), label?(statement) -> string } (privatenotes.js placeNotes' view, plus the optional label).
       makeLink(id, label) -> an element: the page's link to a place: a statement id, plus the stored 64-hex text_sha256 as a third argument for EVERY note or stop that has a step anchor, marked or not (Kepler 42024/42042: the link is '#<statement>~<hash12>', built by the page's factory; the MAP says what a hash that matches none or several means; a step KEY is never passed); a statement note or a Recently opened row gets no third argument (undefined); the module never builds an href.
     root is a div that holds, in this order: the storage line (p, class notes-storage) and directly under it strings.storageWarning (p, class notes-warning), BOTH always present, even when blocked, then three sections, each a div with class notes-section: Where I stopped, Recently opened, My notes (each an h2 of its injected heading).
     Where I stopped: desk.stopped() placed with placeAnchor; none -> p strings.stoppedNone; else makeLink(statement, label, text_sha256) for a note or stop with a step anchor, marked or not (the stored hash; the label adds the step only when the step is placed) and makeLink(statement, label) for a statement note (a step key is never passed), labelled by the place label (view.label or the id; a step slot adds the filled strings.slotStep).
       A statement id that is NOT in view.statements (a statement that left the map, a hand-edited or imported record) is NEVER passed to makeLink: it is shown as a plain text label, no link; the same for Recently opened. Nothing from storage can make the page throw.
     Recently opened: desk.recent(), newest first as stored; none -> strings.recentNone; each is a makeLink to its statement (or a plain label when the statement is not on the map).
     My notes: desk.listNotes() placed with placeNotes, grouped by statement in view.statements order; a group is a div class notes-group with an h3 (the statement's label) then one li per note, three children (cells N2-N4): a p class note-first holding the note's FIRST NON-BLANK LINE, trimmed, as one text node (up to its line break, at most 80 code points) and nothing else; a p class note-meta with, each in a span, its slot (strings.slotStatement, or the filled strings.slotStep), strings.importedCopy for a note with copy_of, and the mark sentence (strings.markAmbiguous | the filled strings.markSuggested (key = the suggested step) | markStepGone) for a note with a mark; then a link made by makeLink(statement, strings.rowOpen, hash). No notes -> p strings.notesNone (a sentence, never a blank section).
       Notes whose statement is no longer on the map (placeNotes' gone) go in their own div class notes-gone under an h3 strings.goneHeading then a p strings.goneLine, with their first line and NO link. unreadable > 0 -> a div class notes-unreadable: an h3 strings.headUnreadable, a p (strings.unreadableLineOne when the count is 1, else strings.unreadableLine with {n} filled), and a button (class notes-download-unreadable, text strings.downloadUnreadable) whose click calls onDownloadUnreadable(); with none, none of these appear.
     label(statement) = view.label(statement) when that is a non-empty string, else the id (never "undefined", an object, or an empty heading); a label function that throws is the page's bug and propagates.
     Blocked storage (the desk throws on read): root holds the storage line, the warning and one p strings.blocked; no sections, no throw. A view with no usable index (placement throws bad-view): the storage line, Where I stopped and Recently opened still show; My notes shows one p strings.noIndex instead of the list.
     refresh() redraws everything from storage (the page calls it from the storage event). C1: every value from storage reaches the page ONLY as a text node; the module has no textContent, innerHTML, document, window, network or storage door; its only imports are ./privatenotes.js. Every listener carries { signal }. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { makeFakeDoc } from "./fakedoc.mjs";
import * as dom from "../dom.js";
import { createDesk, NOTE_PREFIX } from "../privatenotes.js";
import { createNotesHome } from "../noteshome.js";

class Store {
  constructor() { this.m = new Map(); this.failGet = null; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { if (this.failGet) throw this.failGet; return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}
const S = { storageLine: "S-STORAGE", storageWarning: "S-WARN", stoppedHeading: "S-H-STOPPED", stoppedNone: "S-STOPPED-NONE", recentHeading: "S-H-RECENT", recentNone: "S-RECENT-NONE", notesHeading: "S-H-NOTES", notesNone: "S-NOTES-NONE", goneHeading: "S-H-GONE", goneLine: "S-GONE-LINE",
  importedCopy: "S-COPY", slotStatement: "S-SLOT-ST", slotStep: "S-SLOT-STEP {key}", markAmbiguous: "S-M-AMB", markSuggested: "S-M-SUG {key}", markStepGone: "S-M-GONE", headUnreadable: "S-H-UNREADABLE", unreadableLine: "S-UNREADABLE {n}", unreadableLineOne: "S-UNREADABLE-ONE", downloadUnreadable: "S-DL", blocked: "S-BLOCKED", noIndex: "S-NOINDEX", rowOpen: "S-OPEN" };
let tick = 0, idn = 0;
const now = () => new Date(Date.UTC(2026, 10, 29, 10, 0, 0) + 1000 * ++tick).toISOString();
const rid = () => String(++idn).padStart(32, "0");
const H = (c) => String(c).repeat(64).slice(0, 64);
const mkDesk = (st) => createDesk({ storage: st, now, randomId: rid });
const stAnchor = (statement) => ({ statement, pin: "pin1", step: null });
const stepAnchor = (statement, key, hash, words = "words of the step") => ({ statement, pin: "pin1", step: { lang: "en", key, text_sha256: H(hash), first_words: words } });
const VIEW = { statements: ["st-a", "st-b", "st-c"], steps: (s, lang) => (s === "st-a" && lang === "en" ? [{ key: "1.1", text_sha256: H("a") }, { key: "1.2", text_sha256: H("b") }] : []), label: (s) => "L:" + s };
function mkDoc() {
  const doc = makeFakeDoc(); const base = doc.createElement;
  doc.createElement = (t) => { const n = base(t); n.replaceChildren = function (...k) { this.children = k; }; n.listeners = []; n.addEventListener = function (type, fn, o) { this.listeners.push({ type, fn, o }); }; return n; };
  return doc;
}
function mk(st, extra = {}) {
  const doc = mkDoc(); const el = dom.makeEl(doc); const desk = extra.desk || mkDesk(st); const links = [];
  const makeLink = (id, label, hash) => { links.push({ id, label, hash }); return el("a", { href: dom.hashFor(id) }, [label]); };
  const calls = { dl: 0 };
  const home = createNotesHome({ desk, el, makeLink, view: VIEW, strings: S, onDownloadUnreadable: () => { calls.dl += 1; }, ...extra.opts });
  return { doc, home, desk, links, calls };
}
const walk = (n, f) => { f(n); for (const c of n.children || []) walk(c, f); };
const all = (root) => { const out = []; walk(root, (n) => out.push(n)); return out; };
const cls = (root, c) => all(root).filter((n) => n.nodeType === 1 && (n.attrs.class || "").split(" ").includes(c));
const textOf = (n) => (n.nodeType === 3 ? n.textContent : (n.children || []).map(textOf).join(""));
const texts = (root) => all(root).filter((n) => n.nodeType === 3).map((n) => n.textContent);
const step = (key) => S.slotStep.replace("{key}", key);
const section = (root, heading) => cls(root, "notes-section").find((s) => textOf(s.children[0]) === heading);

test("H1 an empty desk: the storage line, three headed sections in order, and a sentence in each instead of a blank", () => {
  const st = new Store(); const { home } = mk(st);
  assert.equal(textOf(cls(home.root, "notes-storage")[0]), S.storageLine);
  assert.equal(textOf(cls(home.root, "notes-warning")[0]), S.storageWarning); assert.equal(all(home.root).filter((n) => n.tagName === "P").indexOf(cls(home.root, "notes-warning")[0]), 1);
  assert.deepEqual(cls(home.root, "notes-section").map((s) => textOf(s.children[0])), [S.stoppedHeading, S.recentHeading, S.notesHeading]);
  assert.equal(textOf(section(home.root, S.stoppedHeading)), S.stoppedHeading + S.stoppedNone);
  assert.equal(textOf(section(home.root, S.recentHeading)), S.recentHeading + S.recentNone);
  assert.equal(textOf(section(home.root, S.notesHeading)), S.notesHeading + S.notesNone);
  assert.equal(all(home.root).filter((n) => n.tagName === "LI").length, 0);
  assert.equal(cls(home.root, "notes-unreadable").length + cls(home.root, "notes-gone").length, 0); assert.ok(!textOf(home.root).includes("S-UNREADABLE"));
});

test("H2 notes are grouped by statement in map order; each item shows its first line, its slot, and a link to the place", () => {
  const st = new Store(); const d = mkDesk(st);
  d.addNote(stAnchor("st-b"), "second statement note\nmore lines that are not shown");
  d.addNote(stepAnchor("st-a", "1.2", "b"), "a note on step one-two");
  d.addNote(stAnchor("st-a"), "first statement note");
  const { home, links } = mk(st); const sec = section(home.root, S.notesHeading);
  const groups = cls(sec, "notes-group");
  assert.deepEqual(groups.map((g) => textOf(g.children[0])), ["L:st-a", "L:st-b"]);
  const items = (g) => all(g).filter((n) => n.tagName === "LI").map(textOf);
  assert.equal(items(groups[0]).length, 2); assert.ok(items(groups[0])[0].includes("first statement note") && items(groups[0])[0].includes(S.slotStatement));
  assert.ok(items(groups[0])[1].includes("a note on step one-two") && items(groups[0])[1].includes(step("1.2")));
  assert.ok(items(groups[1])[0].includes("second statement note") && !items(groups[1])[0].includes("more lines"));
  assert.ok(links.some((l) => l.id === "st-a" && l.hash === H("b")) && links.some((l) => l.id === "st-b" && l.hash === undefined)); assert.ok(!links.some((l) => l.id === "1.2"), "a step key is never handed to makeLink (Kepler 42024)");
});

test("H3 a first line is cut at 80 code points", () => {
  const st = new Store(); mkDesk(st).addNote(stAnchor("st-a"), "\u{1F600}".repeat(200));
  const { home } = mk(st); const li = all(home.root).find((n) => n.tagName === "LI");
  assert.equal(Array.from(texts(li).find((t) => t.includes("\u{1F600}"))).length, 80);
});

test("H4 marks: a displaced step note says why; a note whose statement left the map goes in its own section with no link", () => {
  const st = new Store(); const d = mkDesk(st);
  d.addNote(stepAnchor("st-a", "9.9", "f", "orphaned"), "step vanished");
  d.addNote(stAnchor("st-gone"), "statement left the map");
  const { home, links } = mk(st);
  assert.ok(textOf(section(home.root, S.notesHeading)).includes(S.markStepGone));
  const gone = cls(home.root, "notes-gone")[0]; assert.equal(textOf(gone.children[0]), S.goneHeading); assert.equal(textOf(gone.children[1]), S.goneLine);
  assert.ok(textOf(gone).includes("statement left the map")); assert.equal(all(gone).filter((n) => n.tagName === "A").length, 0);
  assert.ok(!links.some((l) => l.id === "st-gone"));
});

test("H5 an imported copy carries its label", () => {
  const st = new Store(); const d = mkDesk(st); const n = d.addNote(stAnchor("st-a"), "orig");
  const copy = { ...JSON.parse(st.getItem(NOTE_PREFIX + n.id)), id: "c".repeat(32), copy_of: n.id }; st.setItem(NOTE_PREFIX + copy.id, JSON.stringify(copy));
  const { home } = mk(st); const lis = all(home.root).filter((x) => x.tagName === "LI").map(textOf);
  assert.equal(lis.filter((t) => t.includes(S.importedCopy)).length, 1);
});

test("H6 Recently opened lists statements newest first with links; Where I stopped links to the step, and a detour does not move it", () => {
  const st = new Store(); const d = mkDesk(st);
  d.setStopped(stepAnchor("st-a", "1.2", "b")); d.markOpened({ statement: "st-a", step: null }); d.markOpened({ statement: "st-b", step: null });
  const { home, links } = mk(st);
  const recent = section(home.root, S.recentHeading); const ids = all(recent).filter((n) => n.tagName === "A").map(textOf);
  assert.deepEqual(ids, ["L:st-b", "L:st-a"]);
  const stopped = section(home.root, S.stoppedHeading); assert.ok(textOf(stopped).includes(step("1.2")));
  assert.ok(links.some((l) => l.id === "st-a" && l.hash === H("b"))); assert.ok(!links.some((l) => l.id === "1.2"), "a step key is never handed to makeLink (Kepler 42024)");
});

test("H7 a stopped place whose step is gone falls back to its statement", () => {
  const st = new Store(); mkDesk(st).setStopped(stepAnchor("st-a", "9.9", "f", "gone step"));
  const { home, links } = mk(st); assert.ok(links.some((l) => l.id === "st-a")); assert.ok(!links.some((l) => l.id === "9.9"));
  assert.ok(!textOf(section(home.root, S.stoppedHeading)).includes(S.stoppedNone));
});

test("H8 unreadable records: the count and a button that calls the callback; the raw strings never appear", () => {
  const st = new Store(); st.setItem(NOTE_PREFIX + "d".repeat(32), "{not json <img src=x onerror=alert(1)>"); st.setItem(NOTE_PREFIX + "e".repeat(32), "garbage");
  const { home, calls } = mk(st); const sec = textOf(home.root);
  assert.ok(sec.includes(S.unreadableLine.replace("{n}", "2")) && !sec.includes("{n}")); assert.ok(!sec.includes("onerror") && !sec.includes("garbage"));
  const b = cls(home.root, "notes-download-unreadable")[0]; assert.equal(textOf(b), S.downloadUnreadable);
  b.listeners.find((l) => l.type === "click").fn({}); assert.equal(calls.dl, 1);
  assert.equal(textOf(cls(home.root, "notes-unreadable")[0].children[0]), S.headUnreadable);
});

test("H9 (C1) hostile text, first words and ids appear only as text nodes, and no tag outside the table is made", () => {
  const HOSTILE = "<img src=x onerror=alert(1)> </textarea><script>alert(1)</script> $x^2$";
  const st = new Store(); const d = mkDesk(st); d.addNote(stAnchor("st-a"), HOSTILE); d.addNote(stepAnchor("st-a", "1.1", "a", HOSTILE.slice(0, 40)), HOSTILE);
  const { doc, home } = mk(st);
  assert.ok(texts(home.root).some((t) => t.includes("<img src=x onerror=alert(1)>")));
  assert.ok(doc.made.every((n) => ["DIV", "P", "H2", "H3", "UL", "LI", "A", "SPAN", "BUTTON", "OL"].includes(n.tagName)), doc.made.map((n) => n.tagName).join());
  assert.ok(!doc.made.some((n) => ["IMG", "SCRIPT", "TEXTAREA"].includes(n.tagName)));
});

test("H10 blocked storage: the storage line and the blocked sentence, nothing else, no throw", () => {
  const st = new Store(); st.failGet = new Error("blocked"); const { home } = mk(st);
  assert.equal(textOf(cls(home.root, "notes-storage")[0]), S.storageLine); assert.equal(textOf(cls(home.root, "notes-warning")[0]), S.storageWarning); assert.equal(cls(home.root, "notes-section").length, 0);
  assert.ok(textOf(home.root).includes(S.blocked));
  const none = createDesk({ storage: null, now, randomId: rid }); const m = mk(new Store(), { desk: none }); assert.ok(textOf(m.home.root).includes(S.blocked));
});

test("H11 a view with no usable index: the other sections still show; My notes says there is no index", () => {
  const st = new Store(); mkDesk(st).addNote(stAnchor("st-a"), "n");
  const { home } = mk(st, { opts: { view: { statements: "nope", steps: () => [] } } });
  assert.equal(cls(home.root, "notes-section").length, 3); assert.equal(textOf(section(home.root, S.notesHeading)), S.notesHeading + S.noIndex);
});

test("H12 refresh() redraws from storage: a note added elsewhere appears, a deleted one goes", () => {
  const st = new Store(); const d = mkDesk(st); const { home } = mk(st);
  assert.ok(textOf(home.root).includes(S.notesNone));
  const n = d.addNote(stAnchor("st-a"), "added later"); home.refresh(); assert.ok(textOf(home.root).includes("added later")); assert.ok(!textOf(home.root).includes(S.notesNone));
  d.deleteNote(n.id); home.refresh(); assert.ok(!textOf(home.root).includes("added later"));
});

test("H13 the strings are required; every listener carries the page's signal", () => {
  const st = new Store(); const doc = mkDoc(); const base = { desk: mkDesk(st), el: dom.makeEl(doc), makeLink: () => dom.makeEl(doc)("span", {}, []), view: VIEW };
  for (const k of Object.keys(S)) { assert.throws(() => createNotesHome({ ...base, strings: { ...S, [k]: undefined } }), /strings/i, k); assert.throws(() => createNotesHome({ ...base, strings: { ...S, [k]: 3 } }), /strings/i, k); }
  const sig = { aborted: false }; st.setItem(NOTE_PREFIX + "d".repeat(32), "garbage");
  const { home } = mk(st, { opts: { signal: sig } });
  const ls = all(home.root).flatMap((n) => n.listeners || []); assert.ok(ls.length >= 1); for (const l of ls) assert.deepEqual(l.o, { signal: sig });
});

test("H14 the source: no element creation, no document/window, no network or storage door, one import", () => {
  const src = readFileSync(fileURLToPath(new URL("../noteshome.js", import.meta.url)), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  for (const bad of ["createElement", "createTextNode", "innerHTML", "outerHTML", "insertAdjacentHTML", "document", "window", "globalThis", "location", "fetch", "XMLHttpRequest", "sendBeacon", "WebSocket", "localStorage", "sessionStorage", "eval(", "Function(", "import(", "textContent =", "href"])
    assert.ok(!src.includes(bad), "found " + bad);
  assert.deepEqual([...src.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]).filter((p) => p !== "./privatenotes.js"), []);
});

test("H15 a note's first line is shown once, not once as text and again as its own link label; the link is the word Open (strings.rowOpen), the row's meta line says which place", () => {
  const st = new Store(); const d = mkDesk(st); d.addNote(stAnchor("st-b"), "UNIQUE-FIRST-LINE-xyz"); d.addNote(stepAnchor("st-a", "1.2", "b"), "STEP-NOTE-LINE-abc");
  const { home, links } = mk(st);
  for (const needle of ["UNIQUE-FIRST-LINE-xyz", "STEP-NOTE-LINE-abc"]) assert.equal(texts(home.root).filter((t) => t.includes(needle)).length, 1, needle);
  const noteLinks = links.filter((l) => l.label === S.rowOpen); assert.deepEqual(noteLinks.map((l) => [l.id, l.hash]), [["st-a", H("b")], ["st-b", undefined]]); assert.ok(!links.some((l) => l.id === "1.2"));
});

/* ---- pins for the mutants my own run left alive ---- */
test("H16 a first line ends at a carriage return as well as a line feed", () => {
  const st = new Store(); const d = mkDesk(st); d.addNote(stAnchor("st-a"), "cr-first\rcr-second"); d.addNote(stAnchor("st-b"), "crlf-first\r\ncrlf-second");
  const { home } = mk(st); const t = texts(home.root).join("|");
  assert.ok(t.includes("cr-first") && t.includes("crlf-first")); assert.ok(!t.includes("cr-second") && !t.includes("crlf-second"));
});

test("H17 only a NotesError means blocked: any other error from the desk is not swallowed", () => {
  const st = new Store(); const desk = mkDesk(st); const boom = new TypeError("not a notes error");
  desk.listNotes = () => { throw boom; };
  assert.throws(() => mk(st, { desk }), (e) => e === boom);
});

test("H18 Where I stopped on a displaced step (two steps share its text) links to the statement with the stored hash (the map marks each match), never to a guessed step key", () => {
  const st = new Store(); mkDesk(st).setStopped(stepAnchor("st-a", "1.1", "a"));
  const twin = { ...VIEW, steps: (s, l) => (s === "st-a" && l === "en" ? [{ key: "1.1", text_sha256: H("a") }, { key: "1.2", text_sha256: H("a") }] : []) };
  const { links } = mk(st, { opts: { view: twin } });
  assert.deepEqual(links.map((l) => [l.id, l.hash]), [["st-a", H("a")]]);
});


/* ---- folded from reviewer round 1 and Ariadne's strings v1.2 ---- */
test("H19 a statement id from storage that is not on the map is never handed to makeLink: no throw, a plain label, in Recently opened and Where I stopped", () => {
  const st = new Store(); const hostile = "<img src=x onerror=1> Not Valid";
  st.setItem("rdesk.v1.recent", JSON.stringify([{ statement: hostile, step: null, at: "2026-11-29T10:00:00.000Z" }, { statement: "st-offmap", step: null, at: "2026-11-29T09:00:00.000Z" }, { statement: "st-a", step: null, at: "2026-11-29T08:00:00.000Z" }]));
  st.setItem("rdesk.v1.stopped", JSON.stringify({ statement: hostile, pin: "p", step: null, at: "2026-11-29T10:00:00.000Z" }));
  const { home, links } = mk(st);
  assert.deepEqual(links.map((l) => l.id), ["st-a"]);
  assert.ok(texts(home.root).some((t) => t.includes(hostile))); assert.ok(texts(home.root).some((t) => t.includes("st-offmap")));
  const st2 = new Store(); st2.setItem("rdesk.v1.stopped", JSON.stringify({ statement: "st-offmap", pin: "p", step: null, at: "2026-11-29T10:00:00.000Z" }));
  const m = mk(st2); assert.equal(m.links.length, 0); assert.ok(textOf(section(m.home.root, S.stoppedHeading)).includes("st-offmap"));
});

test("H20 a label that is not a non-empty string falls back to the id; a label that throws propagates", () => {
  const st = new Store(); mkDesk(st).addNote(stAnchor("st-a"), "n"); const mkv = (label) => ({ ...VIEW, label });
  for (const bad of [() => undefined, () => ({}), () => "", () => 5, () => null]) {
    const { home } = mk(st, { opts: { view: mkv(bad) } }); const h3 = all(home.root).filter((n) => n.tagName === "H3").map(textOf);
    assert.deepEqual(h3, ["st-a"], String(bad)); assert.ok(!textOf(home.root).includes("undefined") && !textOf(home.root).includes("[object"));
  }
  const boom = new Error("label bug"); assert.throws(() => mk(st, { opts: { view: mkv(() => { throw boom; }) } }), (e) => e === boom);
});

test("H21 a note that starts with blank lines shows its first non-blank line, trimmed", () => {
  const st = new Store(); const d = mkDesk(st); d.addNote(stAnchor("st-a"), "\n   \n   real first line  \nsecond"); d.addNote(stAnchor("st-b"), "  \r\n\r\nCRLF-real");
  const { home } = mk(st); const t = texts(home.root).join("|");
  assert.ok(t.includes("real first line") && !t.includes("real first line  ") && !t.includes("second")); assert.ok(t.includes("CRLF-real"));
  assert.ok(!texts(home.root).some((x) => x === ""));
});

test("H22 Where I stopped on a statement-slot anchor links to the statement", () => {
  const st = new Store(); mkDesk(st).setStopped(stAnchor("st-b")); const { links } = mk(st); assert.deepEqual(links.map((l) => l.id), ["st-b"]);
});

test("H23 with no unreadable record there is no unreadable block; with exactly one the singular sentence shows and a count of three fills {n}", () => {
  const st = new Store(); const { home } = mk(st); assert.equal(cls(home.root, "notes-unreadable").length, 0);
  const one = new Store(); one.setItem(NOTE_PREFIX + "d".repeat(32), "junk"); const a = mk(one);
  assert.ok(textOf(cls(a.home.root, "notes-unreadable")[0]).includes(S.unreadableLineOne)); assert.ok(!textOf(a.home.root).includes("S-UNREADABLE 1"));
  const three = new Store(); for (const c of "def") three.setItem(NOTE_PREFIX + c.repeat(32), "junk"); const b = mk(three);
  assert.ok(textOf(b.home.root).includes("S-UNREADABLE 3")); assert.ok(!textOf(b.home.root).includes(S.unreadableLineOne));
});

test("H24 the ambiguous and suggested marks are told apart, and the suggested one names its step", () => {
  const stA = new Store(); mkDesk(stA).addNote(stepAnchor("st-a", "1.1", "a"), "twin-note");
  const twin = { ...VIEW, steps: (s, l) => (s === "st-a" && l === "en" ? [{ key: "1.1", text_sha256: H("a") }, { key: "1.2", text_sha256: H("a") }] : []) };
  const amb = textOf(mk(stA, { opts: { view: twin } }).home.root); assert.ok(amb.includes(S.markAmbiguous) && !amb.includes("S-M-SUG"));
  const stS = new Store(); mkDesk(stS).addNote(stepAnchor("st-a", "1.2", "c"), "moved-note");
  const sug = textOf(mk(stS).home.root); assert.ok(sug.includes("S-M-SUG 1.2") && !sug.includes(S.markAmbiguous) && !sug.includes("{key}"));
});

test("H25 only gone notes: the gone block shows, and the empty-notes sentence does not", () => {
  const st = new Store(); mkDesk(st).addNote(stAnchor("st-gone"), "only gone"); const { home } = mk(st);
  assert.equal(cls(home.root, "notes-gone").length, 1); assert.ok(!textOf(section(home.root, S.notesHeading)).includes(S.notesNone));
});

/* ---- pins for round 2's two surviving mutants ---- */
test("H26 the slot label is its own element: a step note's slot span holds the filled step text, a statement note's holds the statement word", () => {
  const st = new Store(); const d = mkDesk(st); d.addNote(stepAnchor("st-a", "1.2", "b"), "step note"); d.addNote(stAnchor("st-b"), "statement note");
  const { home } = mk(st); const spans = all(home.root).filter((n) => n.tagName === "SPAN").map(textOf);
  assert.ok(spans.includes(step("1.2")), spans.join("|")); assert.ok(spans.includes(S.slotStatement), spans.join("|"));
  const li = all(home.root).filter((n) => n.tagName === "LI").find((n) => textOf(n).includes("step note")); assert.ok(!all(li).filter((n) => n.tagName === "SPAN").map(textOf).includes(S.slotStatement));
});

test("H27 a template is filled by value, never by pattern: a doubled {key} fills both, and a key that looks like a replacement pattern comes out literally", () => {
  const st = new Store(); mkDesk(st).addNote(stepAnchor("st-a", "$&", "b"), "pattern-key note");
  const view = { ...VIEW, steps: (s, l) => (s === "st-a" && l === "en" ? [{ key: "$&", text_sha256: H("b") }] : []) };
  const strings = { ...S, slotStep: "{key}/{key}" };
  const el = dom.makeEl(mkDoc()); const { home } = mk(st, { opts: { view, strings, el, makeLink: (id, label) => el("span", {}, [label]) } });
  const t = textOf(home.root); assert.ok(t.includes("$&/$&"), t); assert.ok(!t.includes("{key}"));
});

/* ---- Zephyr's security read of PR 191 and Aleph's suggestion ---- */
test("H28 Where I stopped links the statement with the step's text hash, never a step key: a record whose stored step key was renumbered (same text, another key) still links st-a with that hash", () => {
  const st = new Store(); mkDesk(st).setStopped(stepAnchor("st-a", "7.7", "b", "renumbered"));
  const { links } = mk(st); assert.deepEqual(links.map((l) => [l.id, l.hash]), [["st-a", H("b")]]);
});

test("H29 a view with no usable index and a stored stopped record: no id reaches makeLink, no throw, the statement shows as plain text", () => {
  const st = new Store(); mkDesk(st).setStopped(stAnchor("st-a")); const view = { statements: "nope", steps: () => [] };
  const { home, links } = mk(st, { opts: { view } }); assert.equal(links.length, 0); assert.ok(textOf(section(home.root, S.stoppedHeading)).includes("st-a"));
  const st2 = new Store(); mkDesk(st2).setStopped(stepAnchor("st-a", "1.2", "b")); const m = mk(st2, { opts: { view } }); assert.equal(m.links.length, 0);
});

test("H30 a note on a step whose stored key is off the map but whose text matches a map step links the statement with the text hash (note row), and the stopped record does the same: makeLink never sees a step key", () => {
  const st = new Store(); const d = mkDesk(st); d.addNote(stepAnchor("st-a", "7.7", "b", "renumbered"), "note on a renumbered step"); d.setStopped(stepAnchor("st-a", "7.7", "b", "renumbered"));
  const { links } = mk(st); assert.deepEqual(links.map((l) => [l.id, l.hash]), [["st-a", H("b")], ["st-a", H("b")]]); assert.ok(!links.some((l) => l.id === "7.7" || l.id === "1.2"));
});

/* ---- a MARKED step note (its step changed, is gone or is ambiguous) still sends its stored hash (Kepler 42042, from Ariadne 42021 parts 3 and 4): one link form everywhere, and the MAP says what happened when the hash matches none or several; a statement note sends none ---- */
test("H31 a step note whose text matches no step on the map (marked) links the statement WITH its stored hash, like an unmarked step note; a statement note sends no hash", () => {
  const st = new Store(); const d = mkDesk(st);
  d.addNote(stepAnchor("st-a", "9.9", "e", "a step that changed"), "note on a changed step"); d.addNote(stepAnchor("st-a", "1.2", "b"), "note on a live step"); d.addNote(stAnchor("st-a"), "note on the statement");
  const { links } = mk(st);
  assert.deepEqual(links.filter((l) => l.id === "st-a").map((l) => l.hash).sort(), [H("b"), H("e"), undefined].sort());
  assert.ok(!links.some((l) => l.id === "9.9" || l.id === "1.2"));
});


/* ---- the My notes ROW layout (Kepler's ruling, design v1.6 + strings v1.3 rowOpen = "Open"): the first line ALONE, a quiet meta line under it, and a link whose label is the word Open ---- */
/* CONTRACT (rows, the notes under My notes; the gone notes are unchanged)
     N1  strings needs a tenth-plus required key `rowOpen` (a string): a strings object without it THROWS (TypeError naming the keys), like every other key.
     N2  a note row is an li with exactly three children, in this order: (a) a p class note-first holding the note's first line as ONE text node and nothing else; (b) a p class note-meta holding, each in its own span in this order, the slot (slotStatement or the filled slotStep), then strings.importedCopy when the note is a copy, then the mark sentence when the note has a mark; no first line, no link, no other text;
         (c) the link. The meta p is always present (the slot is always there).
     N3  the link is the LAST child of the li (not inside the meta or first-line p), made by makeLink(statement, strings.rowOpen, hash): its label is exactly strings.rowOpen for every note (statement, step, marked, copy); hash as before (stored hash for a step anchor, undefined for a statement note).
     N4  the first-line p holds nothing but the first line: the slot, copy and mark words never appear in it, and the first line never appears in the meta p.
     N5  the gone notes (first line, no link, no Open) and the links in Where I stopped and Recently opened (they keep the place label) do not change. (A non-regression pin: N5 passes on the old layout too. The grouping, the h3 label and the 80 code point cut are pinned by H2, H3 and H21, not by N5.) */
const rows = (home) => cls(section(home.root, S.notesHeading), "notes-group").flatMap((g) => all(g).filter((n) => n.tagName === "LI"));
test("N1 strings without rowOpen is refused like any other missing key", () => {
  const st = new Store(); const doc = mkDoc(); const strings = { ...S }; delete strings.rowOpen;
  assert.throws(() => createNotesHome({ desk: mkDesk(st), el: dom.makeEl(doc), makeLink: () => dom.makeEl(doc)("span", {}, []), view: VIEW, strings }), (e) => e instanceof TypeError && e.message.includes("rowOpen"));
});

test("N2 a note row is the first line alone, then the meta line (slot, copy, mark each in a span, in that order), then the link", () => {
  const st = new Store(); const d = mkDesk(st);
  d.addNote(stAnchor("st-a"), "plain first\nsecond line"); d.addNote(stepAnchor("st-a", "1.2", "b"), "step note");
  const copy = d.addNote(stAnchor("st-b"), "copied note"); const raw = JSON.parse(st.getItem(NOTE_PREFIX + copy.id)); raw.copy_of = "d".repeat(32); st.setItem(NOTE_PREFIX + copy.id, JSON.stringify(raw));
  d.addNote(stepAnchor("st-a", "9.9", "e", "gone step"), "marked note");
  const { home } = mk(st); const lis = rows(home); assert.equal(lis.length, 4);
  for (const li of lis) {
    assert.equal(li.children.length, 3); const [first, meta, link] = li.children;
    assert.deepEqual([first.tagName, first.attrs.class, meta.tagName, meta.attrs.class, link.tagName], ["P", "note-first", "P", "note-meta", "A"]);
    assert.equal(first.children.length, 1); assert.equal(first.children[0].nodeType, 3);
    assert.ok(meta.children.length >= 1 && meta.children.every((c) => c.tagName === "SPAN"));
  }
  const byFirst = (t) => lis.find((li) => textOf(li.children[0]) === t);
  assert.deepEqual(byFirst("plain first").children[1].children.map(textOf), [S.slotStatement]);
  assert.deepEqual(byFirst("step note").children[1].children.map(textOf), [S["slotStep"].replace("{key}", "1.2")]);
  assert.deepEqual(byFirst("copied note").children[1].children.map(textOf), [S.slotStatement, S.importedCopy]);
  const marked = byFirst("marked note").children[1].children.map(textOf); assert.equal(marked.length, 2); assert.equal(marked[0], S.slotStatement); assert.ok(marked[1].startsWith("S-M-"), marked[1]);
});

test("N3 the link is the last child, labelled exactly rowOpen, for every kind of note, with the same id and hash as before", () => {
  const st = new Store(); const d = mkDesk(st);
  d.addNote(stAnchor("st-a"), "one"); d.addNote(stepAnchor("st-a", "1.2", "b"), "two"); d.addNote(stepAnchor("st-a", "9.9", "e", "gone step"), "three");
  const { home, links } = mk(st); const lis = rows(home);
  for (const li of lis) { const link = li.children[li.children.length - 1]; assert.equal(link.tagName, "A"); assert.equal(textOf(link), S.rowOpen); }
  assert.deepEqual(links.filter((l) => l.label === S.rowOpen).map((l) => [l.id, l.hash]).sort(), [["st-a", undefined], ["st-a", H("b")], ["st-a", H("e")]].sort());
});

test("N4 the first-line paragraph holds only the first line; the meta paragraph never holds it", () => {
  const st = new Store(); const d = mkDesk(st); d.addNote(stepAnchor("st-a", "1.2", "b"), "FIRSTLINE-xyz\nmore");
  const { home } = mk(st); const [li] = rows(home);
  assert.equal(textOf(li.children[0]), "FIRSTLINE-xyz"); assert.ok(!textOf(li.children[1]).includes("FIRSTLINE-xyz"));
  for (const w of [S.slotStatement, S.importedCopy, "S-SLOT-STEP", "S-M-"]) assert.ok(!textOf(li.children[0]).includes(w), w);
});

test("N5 the gone notes keep first line and no link; Where I stopped and Recently opened keep the place label", () => {
  const st = new Store(); const d = mkDesk(st); d.addNote(stAnchor("st-gone"), "GONE-NOTE"); d.markOpened({ statement: "st-b", step: null }); d.setStopped(stAnchor("st-a"));
  const { home, links } = mk(st);
  assert.ok(!links.some((l) => l.label === S.rowOpen)); assert.ok(textOf(cls(home.root, "notes-gone")[0]).includes("GONE-NOTE"));
  assert.deepEqual(links.map((l) => l.label).sort(), ["L:st-a", "L:st-b"]);
  assert.ok(links.every((l) => l.label !== S.rowOpen)); assert.ok(links.some((l) => l.id === "st-b") && links.some((l) => l.id === "st-a"));
});
