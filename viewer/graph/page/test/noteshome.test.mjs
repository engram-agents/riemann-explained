/* noteshome.js: the READ-ONLY half of the Reader's Desk home page, /review/notes/ (design v1.5 D4, A3, A4, A6, C1). Written BEFORE the code (contract-first).
   Export, Import and the download buttons' behaviour are a SEPARATE module (notesio.js); this one only draws what is stored and hands the unreadable-download button to a callback.
   It creates no element itself and holds no sentence: the page passes the desk, el, makeLink, the view, an optional onDownloadUnreadable callback and every sentence (strings; the page's words are Ariadne's).
   CONTRACT
     createNotesHome({ desk, el, makeLink, view, strings, onDownloadUnreadable, signal }) -> { root, refresh() }
       strings: string values for EXACTLY the keys storageLine, stoppedHeading, stoppedNone, recentHeading, recentNone, notesHeading, notesNone, goneHeading, importedCopy, slotStatement, slotStep, markAmbiguous, markSuggested,
         markStepGone, unreadableLine, downloadUnreadable, blocked, noIndex (a missing or non-string one THROWS TypeError /strings/).
       view: { statements: [ids in map order], steps(statement, lang) -> [{key, text_sha256}], digest?(statement, lang), label?(statement) -> string } (privatenotes.js placeNotes' view, plus the optional label).
       makeLink(id, label) -> an element: the page's link to a place (a statement id, or a step key); the module never builds an href.
     root is a div that holds, in this order: the storage line (p, class notes-storage, ALWAYS present, even when blocked), then three sections, each a div with class notes-section: Where I stopped, Recently opened, My notes (each an h2 of its injected heading).
     Where I stopped: desk.stopped() placed with placeAnchor; none -> p strings.stoppedNone; else makeLink to the step key (a step slot) or to the statement (a statement slot or a marked/displaced one), labelled by the place label (view.label or the id; a step slot adds strings.slotStep + " " + key).
     Recently opened: desk.recent(), newest first as stored; none -> strings.recentNone; each is a makeLink to its statement.
     My notes: desk.listNotes() placed with placeNotes, grouped by statement in view.statements order; a group is a div class notes-group with an h3 (the statement's label) then one li per note: the note's FIRST LINE as a text node (up to its first line break, at most 80 code points),
       its slot (strings.slotStatement, or strings.slotStep + " " + key), a note with copy_of carries strings.importedCopy, a note with a mark carries strings.markAmbiguous | markSuggested | markStepGone, and a link to the place. No notes -> p strings.notesNone (a sentence, never a blank section).
       Notes whose statement is no longer on the map (placeNotes' gone) go in their own div class notes-gone under an h3 strings.goneHeading, with their first line and NO link. unreadable > 0 -> p strings.unreadableLine plus the number as text, and a button (class notes-download-unreadable, text strings.downloadUnreadable) whose click calls onDownloadUnreadable().
     Blocked storage (the desk throws on read): root holds the storage line and one p strings.blocked; no sections, no throw. A view with no usable index (placement throws bad-view): the storage line, Where I stopped and Recently opened still show; My notes shows one p strings.noIndex instead of the list.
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
const S = { storageLine: "S-STORAGE", stoppedHeading: "S-H-STOPPED", stoppedNone: "S-STOPPED-NONE", recentHeading: "S-H-RECENT", recentNone: "S-RECENT-NONE", notesHeading: "S-H-NOTES", notesNone: "S-NOTES-NONE", goneHeading: "S-H-GONE",
  importedCopy: "S-COPY", slotStatement: "S-SLOT-ST", slotStep: "S-SLOT-STEP", markAmbiguous: "S-M-AMB", markSuggested: "S-M-SUG", markStepGone: "S-M-GONE", unreadableLine: "S-UNREADABLE", downloadUnreadable: "S-DL", blocked: "S-BLOCKED", noIndex: "S-NOINDEX" };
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
  const makeLink = (id, label) => { links.push({ id, label }); return el("a", { href: dom.hashFor(id) }, [label]); };
  const calls = { dl: 0 };
  const home = createNotesHome({ desk, el, makeLink, view: VIEW, strings: S, onDownloadUnreadable: () => { calls.dl += 1; }, ...extra.opts });
  return { doc, home, desk, links, calls };
}
const walk = (n, f) => { f(n); for (const c of n.children || []) walk(c, f); };
const all = (root) => { const out = []; walk(root, (n) => out.push(n)); return out; };
const cls = (root, c) => all(root).filter((n) => n.nodeType === 1 && (n.attrs.class || "").split(" ").includes(c));
const textOf = (n) => (n.nodeType === 3 ? n.textContent : (n.children || []).map(textOf).join(""));
const texts = (root) => all(root).filter((n) => n.nodeType === 3).map((n) => n.textContent);
const section = (root, heading) => cls(root, "notes-section").find((s) => textOf(s.children[0]) === heading);

test("H1 an empty desk: the storage line, three headed sections in order, and a sentence in each instead of a blank", () => {
  const st = new Store(); const { home } = mk(st);
  assert.equal(textOf(cls(home.root, "notes-storage")[0]), S.storageLine);
  assert.deepEqual(cls(home.root, "notes-section").map((s) => textOf(s.children[0])), [S.stoppedHeading, S.recentHeading, S.notesHeading]);
  assert.equal(textOf(section(home.root, S.stoppedHeading)), S.stoppedHeading + S.stoppedNone);
  assert.equal(textOf(section(home.root, S.recentHeading)), S.recentHeading + S.recentNone);
  assert.equal(textOf(section(home.root, S.notesHeading)), S.notesHeading + S.notesNone);
  assert.equal(all(home.root).filter((n) => n.tagName === "LI").length, 0);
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
  assert.ok(items(groups[0])[1].includes("a note on step one-two") && items(groups[0])[1].includes(S.slotStep + " 1.2"));
  assert.ok(items(groups[1])[0].includes("second statement note") && !items(groups[1])[0].includes("more lines"));
  assert.ok(links.some((l) => l.id === "1.2") && links.some((l) => l.id === "st-b"));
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
  const gone = cls(home.root, "notes-gone")[0]; assert.equal(textOf(gone.children[0]), S.goneHeading);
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
  const stopped = section(home.root, S.stoppedHeading); assert.ok(textOf(stopped).includes(S.slotStep + " 1.2"));
  assert.ok(links.some((l) => l.id === "1.2"));
});

test("H7 a stopped place whose step is gone falls back to its statement", () => {
  const st = new Store(); mkDesk(st).setStopped(stepAnchor("st-a", "9.9", "f", "gone step"));
  const { home, links } = mk(st); assert.ok(links.some((l) => l.id === "st-a")); assert.ok(!links.some((l) => l.id === "9.9"));
  assert.ok(!textOf(section(home.root, S.stoppedHeading)).includes(S.stoppedNone));
});

test("H8 unreadable records: the count and a button that calls the callback; the raw strings never appear", () => {
  const st = new Store(); st.setItem(NOTE_PREFIX + "d".repeat(32), "{not json <img src=x onerror=alert(1)>"); st.setItem(NOTE_PREFIX + "e".repeat(32), "garbage");
  const { home, calls } = mk(st); const sec = textOf(home.root);
  assert.ok(sec.includes(S.unreadableLine) && sec.includes("2")); assert.ok(!sec.includes("onerror") && !sec.includes("garbage"));
  const b = cls(home.root, "notes-download-unreadable")[0]; assert.equal(textOf(b), S.downloadUnreadable);
  b.listeners.find((l) => l.type === "click").fn({}); assert.equal(calls.dl, 1);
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
  assert.equal(textOf(cls(home.root, "notes-storage")[0]), S.storageLine); assert.equal(cls(home.root, "notes-section").length, 0);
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

test("H15 a note's first line is shown once, not once as text and again as its own link label; the link is labelled with the place", () => {
  const st = new Store(); const d = mkDesk(st); d.addNote(stAnchor("st-b"), "UNIQUE-FIRST-LINE-xyz"); d.addNote(stepAnchor("st-a", "1.2", "b"), "STEP-NOTE-LINE-abc");
  const { home, links } = mk(st);
  for (const needle of ["UNIQUE-FIRST-LINE-xyz", "STEP-NOTE-LINE-abc"]) assert.equal(texts(home.root).filter((t) => t.includes(needle)).length, 1, needle);
  assert.ok(links.some((l) => l.id === "st-b" && l.label === "L:st-b")); assert.ok(links.some((l) => l.id === "1.2" && l.label === "L:st-a " + S.slotStep + " 1.2"));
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

test("H18 Where I stopped on a displaced step (two steps share its text) links to the statement, never to a guessed step", () => {
  const st = new Store(); mkDesk(st).setStopped(stepAnchor("st-a", "1.1", "a"));
  const twin = { ...VIEW, steps: (s, l) => (s === "st-a" && l === "en" ? [{ key: "1.1", text_sha256: H("a") }, { key: "1.2", text_sha256: H("a") }] : []) };
  const { links } = mk(st, { opts: { view: twin } });
  assert.deepEqual(links.map((l) => l.id), ["st-a"]);
});
