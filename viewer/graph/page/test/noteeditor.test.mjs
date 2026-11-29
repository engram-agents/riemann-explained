/* noteeditor.js: the editor for ONE note slot of the Reader's Desk (design v1.5 section B and C1). Written BEFORE the code (contract-first).
   It owns no element creation and no storage: the page passes it the desk (privatenotes.js createDesk), the element factories (dom.js el, formEl, setValue)
   and every sentence it may show (strings, copy by Ariadne). It does not wire itself into a page.
   CONTRACT
     createNoteEditor({ desk, el, formEl, setValue, strings, anchor, noteId, confirm }) -> editor
       strings: a plain object with string values for EXACTLY the keys save, keepMine, loadOther, changedElsewhere, overLimit, notSaved, blocked, empty, unreadableAtOpen, saved, deleteButton, deleteConfirm, deleteFailed (a missing or non-string one THROWS TypeError /strings/ at construction).
     Delete (design D1, asks once; the design owner's words): a button class note-delete, text strings.deleteButton, exists ONLY for an open stored note in mode clean, dirty or error (never for a new slot, blocked, unreadable or conflict). First press: its text becomes strings.deleteConfirm IN PLACE (the same element, so focus stays) and nothing is deleted; a second press deletes (desk.deleteNote, then a read-back that the note is gone): the editor becomes a new empty slot (noteId null, empty textarea, clean, no message) and the optional onDeleted() is called once. Typing, a save, a storage refresh or editor.cancelDelete() put the text back to strings.deleteButton. A refused delete (storage error, or the note still reads back) shows strings.deleteFailed (mode error), keeps the text and the noteId; a note already gone elsewhere is simply cleared.
     Saved: after a save or Keep mine that WROTE the note, the sentence strings.saved shows in the note-msg line (mode clean); the next edit, a storage refresh or any other message clears it; it is never shown for an unchanged save, a refusal, a conflict, or Load the other. Changing only the message never rebuilds the buttons.
     Verified (design owner, strings v1.3): a save is claimed only after the editor READS THE NOTE BACK (desk.noteState(id): state ok and the same text); a write that did not store, or stored something else, is a refusal (mode error, strings.notSaved, text kept, false). Timed: an optional `later(fn, ms)` option (the page's timer, ms between 1 and 10000) is called once after a saved line is shown; when fn runs it clears the line ONLY if that same saved line is still on screen (a newer message or an edit is never cleared by an old timer); no `later` means no timer.
     Unreadable at open: a noteId whose stored value exists but cannot be read (desk.noteState says unreadable) opens in mode "unreadable": the sentence strings.unreadableAtOpen, NO textarea, NO Save, NO Keep mine, NO Load the other; save, keepMine and edit do nothing and write nothing; onStorage leaves it as it is. A noteId with no stored value (state none) still opens as an empty new slot.
       noteId: optional. With it the editor opens that stored note; without it the slot is new. confirm: optional function (sync or async) asked once by loadOther.
     editor.root           the one container element: [ the textarea, an actions container ]. The textarea exists unless blocked or unreadable (then there is none).
     editor.state()        -> { mode, noteId, dirty }.  mode: "clean" | "dirty" | "conflict" | "error" | "blocked" | "unreadable".
     editor.edit(value)    what the textarea's input event calls: sets the textarea text through setValue, dirty = (value differs from the last saved or loaded text); mode "dirty" (or "clean" if equal), clears an error message.
     editor.save()         -> boolean. New slot: desk.addNote(anchor, text); open note: desk.updateNote(noteId, text, { ifUpdated: the updated value this editor last loaded or saved }).
                              Never writes when text is unchanged (true, no write). Whitespace-only: no write, mode "error", message strings.empty. Over 20,000 CHARACTERS (code points): no write, mode "error", strings.overLimit, text NOT truncated.
                              The desk's "changed" refusal: mode "conflict", draft kept, nothing overwritten. A refused write (storage full or refused): mode "error", strings.notSaved, text kept on screen. Returns false when blocked.
     editor.onStorage()    what the page's storage listener calls. Clean editor: reloads the stored text silently (a note deleted elsewhere: empty text, noteId null). Dirty editor: mode "conflict", the draft stays, nothing is written.
     editor.keepMine()     in conflict: saves the draft over the other tab's version (re-reading its updated first; a note deleted elsewhere is added again). editor.loadOther() -> Promise<boolean>: asks confirm() once; true: reload the stored text, discard the draft; not true: stays in conflict, draft kept.
     Messages: the actions container shows the injected sentence for the mode in a p with class note-msg (role status); the conflict shows changedElsewhere plus two buttons (class note-keep text strings.keepMine, class note-load text strings.loadOther); a Save button (class note-save, text strings.save) exists in every mode except blocked.
     Blocked (B4): storage unusable at open (desk throws on read, or none): no throw, mode "blocked", strings.blocked shown, no textarea, no Save, save() false, no write attempted.
     C1/B1: note text reaches the page only through setValue on the textarea; never a text node, never a message. The module creates no element itself, reads no document or window, and has no network or storage door; its only import is ./privatenotes.js. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { makeFakeDoc } from "./fakedoc.mjs";
import * as dom from "../dom.js";
import { createDesk, NOTE_PREFIX, MAX_NOTE_CHARS } from "../privatenotes.js";
import { createNoteEditor } from "../noteeditor.js";

class Store {
  constructor() { this.m = new Map(); this.writes = 0; this.failSet = null; this.failGet = null; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { if (this.failGet) throw this.failGet; return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { if (this.failSet) throw this.failSet; this.writes += 1; this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}
const quota = () => { const e = new Error("quota"); e.name = "QuotaExceededError"; return e; };
const S = { save: "S-SAVE", keepMine: "S-KEEP", loadOther: "S-LOAD", changedElsewhere: "S-CHANGED", overLimit: "S-OVER", notSaved: "S-NOTSAVED", blocked: "S-BLOCKED", empty: "S-EMPTY", unreadableAtOpen: "S-UNREADABLE-OPEN", saved: "S-SAVED", deleteButton: "S-DELETE", deleteConfirm: "S-DELETE-CONFIRM", deleteFailed: "S-DELETE-FAILED" };
const A = { statement: "st-a", pin: "pin1", step: null };
let tick = 0, idn = 0;
const now = () => new Date(Date.UTC(2026, 10, 29, 10, 0, 0) + 1000 * ++tick).toISOString();
const rid = () => String(++idn).padStart(32, "0");
const mkDesk = (storage) => createDesk({ storage, now, randomId: rid });
function mkDoc() {
  const doc = makeFakeDoc(); const base = doc.createElement;
  doc.createElement = (t) => { const n = base(t); n.replaceChildren = function (...k) { this.children = k; }; n.listeners = []; n.addEventListener = function (type, fn, o) { this.listeners.push({ type, fn, o }); }; return n; };
  return doc;
}
function mk(storage, desk, extra = {}) {
  const doc = mkDoc();
  const ed = createNoteEditor({ desk, el: dom.makeEl(doc), formEl: dom.makeFormEl(doc), setValue: dom.setValue, strings: S, anchor: A, ...extra });
  return { doc, ed };
}
const walk = (n, f) => { f(n); for (const c of n.children || []) walk(c, f); };
const all = (root) => { const out = []; walk(root, (n) => out.push(n)); return out; };
const byClass = (root, cls) => all(root).filter((n) => n.nodeType === 1 && (n.attrs.class || "").split(" ").includes(cls));
const textOf = (n) => (n.nodeType === 3 ? n.textContent : (n.children || []).map(textOf).join(""));
const area = (ed) => all(ed.root).find((n) => n.tagName === "TEXTAREA");
const msg = (ed) => byClass(ed.root, "note-msg").map(textOf).join("|");
const stored = (storage, id) => JSON.parse(storage.getItem(NOTE_PREFIX + id));
const noteKeys = (storage) => [...storage.m.keys()].filter((k) => k.startsWith(NOTE_PREFIX));

test("E1 a new slot: empty textarea, clean, a Save button, no conflict controls, no message", () => {
  const st = new Store(); const { ed } = mk(st, mkDesk(st));
  assert.equal(area(ed).value ?? "", "");
  assert.deepEqual(ed.state(), { mode: "clean", noteId: null, dirty: false });
  assert.equal(byClass(ed.root, "note-save").length, 1); assert.equal(textOf(byClass(ed.root, "note-save")[0]), S.save);
  assert.equal(byClass(ed.root, "note-keep").length + byClass(ed.root, "note-load").length, 0);
  assert.equal(msg(ed), "");
});

test("E2 an open note: the textarea holds the stored text", () => {
  const st = new Store(); const desk = mkDesk(st); const n = desk.addNote(A, "stored words");
  const { ed } = mk(st, desk, { noteId: n.id });
  assert.equal(area(ed).value, "stored words"); assert.deepEqual(ed.state(), { mode: "clean", noteId: n.id, dirty: false });
});

test("E3 save a new note adds one anchored record; editing and saving again updates the same one", () => {
  const st = new Store(); const { ed } = mk(st, mkDesk(st));
  ed.edit("hello"); assert.deepEqual([ed.state().mode, ed.state().dirty], ["dirty", true]);
  assert.equal(ed.save(), true);
  const id = ed.state().noteId; assert.ok(id); assert.equal(noteKeys(st).length, 1);
  assert.deepEqual([stored(st, id).text, stored(st, id).anchor], ["hello", A]); assert.equal(ed.state().mode, "clean");
  ed.edit("hello again"); assert.equal(ed.save(), true);
  assert.equal(noteKeys(st).length, 1); assert.equal(stored(st, id).text, "hello again");
});

test("E4 (B2) two tabs editing two different notes keep both", () => {
  const st = new Store(); const d1 = mkDesk(st), d2 = mkDesk(st);
  const a = mk(st, d1), b = mk(st, d2, { anchor: { statement: "st-b", pin: "pin1", step: null } });
  a.ed.edit("one"); a.ed.save(); b.ed.edit("two"); b.ed.save();
  assert.equal(noteKeys(st).length, 2);
  assert.deepEqual(noteKeys(st).map((k) => JSON.parse(st.m.get(k)).text).sort(), ["one", "two"]);
});

test("E5 (B2b) an unsaved draft meets a change from another tab: the draft stays, the two choices show, nothing is written", () => {
  const st = new Store(); const d1 = mkDesk(st), d2 = mkDesk(st); const n = d1.addNote(A, "orig");
  const { ed } = mk(st, d1, { noteId: n.id }); ed.edit("my draft");
  d2.updateNote(n.id, "theirs"); const w = st.writes;
  ed.onStorage();
  assert.equal(ed.state().mode, "conflict"); assert.equal(area(ed).value, "my draft"); assert.equal(st.writes, w);
  assert.equal(msg(ed), S.changedElsewhere);
  assert.deepEqual([textOf(byClass(ed.root, "note-keep")[0]), textOf(byClass(ed.root, "note-load")[0])], [S.keepMine, S.loadOther]);
  assert.equal(stored(st, n.id).text, "theirs");
});

test("E6 Keep mine saves the draft; Load the other asks confirm once and discards the draft, or stays in conflict", async () => {
  const st = new Store(); const d1 = mkDesk(st), d2 = mkDesk(st); const n = d1.addNote(A, "orig");
  let asked = 0; const { ed } = mk(st, d1, { noteId: n.id, confirm: async () => { asked += 1; return false; } });
  ed.edit("my draft"); d2.updateNote(n.id, "theirs"); ed.onStorage();
  assert.equal(await ed.loadOther(), false); assert.equal(asked, 1);
  assert.deepEqual([ed.state().mode, area(ed).value], ["conflict", "my draft"]);
  assert.equal(ed.keepMine(), true); assert.equal(stored(st, n.id).text, "my draft"); assert.deepEqual([ed.state().mode, ed.state().dirty], ["clean", false]);
  const st2 = new Store(); const e1 = mkDesk(st2), e2 = mkDesk(st2); const m = e1.addNote(A, "orig"); let asked2 = 0;
  const b = mk(st2, e1, { noteId: m.id, confirm: () => { asked2 += 1; return true; } });
  b.ed.edit("draft"); e2.updateNote(m.id, "theirs"); b.ed.onStorage(); const w = st2.writes;
  assert.equal(await b.ed.loadOther(), true); assert.equal(asked2, 1);
  assert.deepEqual([b.ed.state().mode, area(b.ed).value, st2.writes], ["clean", "theirs", w]);
  assert.equal(msg(b.ed), "");
});

test("E7 a clean editor refreshes silently on a storage event; a note deleted elsewhere empties it and frees the slot", () => {
  const st = new Store(); const d1 = mkDesk(st), d2 = mkDesk(st); const n = d1.addNote(A, "orig");
  const { ed } = mk(st, d1, { noteId: n.id });
  d2.updateNote(n.id, "newer"); ed.onStorage(); assert.deepEqual([ed.state().mode, area(ed).value, msg(ed)], ["clean", "newer", ""]);
  d2.deleteNote(n.id); ed.onStorage(); assert.deepEqual([ed.state().mode, area(ed).value ?? "", ed.state().noteId], ["clean", "", null]);
});

test("E8 (B3) over 20,000 characters: not saved, not truncated, the limit sentence shows; exactly 20,000 code points saves", () => {
  const st = new Store(); const { ed } = mk(st, mkDesk(st));
  const big = "x".repeat(MAX_NOTE_CHARS + 1); ed.edit(big); const w = st.writes;
  assert.equal(ed.save(), false); assert.equal(st.writes, w);
  assert.deepEqual([ed.state().mode, area(ed).value.length, msg(ed)], ["error", big.length, S.overLimit]);
  const wide = "\u{1F600}".repeat(MAX_NOTE_CHARS); ed.edit(wide); assert.equal(ed.save(), true); assert.equal(stored(st, ed.state().noteId).text, wide);
});

test("E9 (B3) a refused write keeps the text on screen, says so, stores nothing; a later save works", () => {
  const st = new Store(); const { ed } = mk(st, mkDesk(st)); ed.edit("keep me"); st.failSet = quota();
  assert.equal(ed.save(), false); assert.deepEqual([ed.state().mode, area(ed).value, msg(ed), noteKeys(st).length], ["error", "keep me", S.notSaved, 0]);
  st.failSet = null; assert.equal(ed.save(), true); assert.equal(noteKeys(st).length, 1);
  const st2 = new Store(); const b = mk(st2, mkDesk(st2)); b.ed.edit("x"); st2.failSet = new Error("SecurityError");
  assert.equal(b.ed.save(), false); assert.equal(msg(b.ed), S.notSaved);
});

test("E10 (B4) storage that throws on read, or no storage: no crash, plain message, no textarea, no Save, save() false, no write", () => {
  for (const make of [() => { const st = new Store(); st.failGet = new Error("blocked"); return { st, desk: mkDesk(st) }; }, () => ({ st: new Store(), desk: createDesk({ storage: null, now, randomId: rid }) })]) {
    const { st, desk } = make(); const { ed } = mk(st, desk);
    assert.equal(ed.state().mode, "blocked"); assert.equal(msg(ed), S.blocked);
    assert.equal(area(ed), undefined); assert.equal(byClass(ed.root, "note-save").length, 0);
    assert.equal(ed.save(), false); assert.equal(st.writes, 0);
  }
});

test("E11 (C1) hostile text stays in the textarea value: no text node, no message, no tag outside the table", () => {
  const HOSTILE = ["<img src=x onerror=alert(1)>", "</textarea><script>alert(1)</script>", "$x^2$ & <b>bold</b>"];
  for (const h of HOSTILE) {
    const st = new Store(); const { doc, ed } = mk(st, mkDesk(st)); ed.edit(h); assert.equal(ed.save(), true);
    assert.equal(area(ed).value, h);
    for (const n of all(ed.root)) if (n.nodeType === 3) assert.ok(!n.textContent.includes(h), "text node holds the note");
    assert.ok(doc.made.every((n) => ["DIV", "P", "BUTTON", "TEXTAREA", "SPAN"].includes(n.tagName)), doc.made.map((n) => n.tagName).join());
    assert.equal(doc.made.filter((n) => n.tagName === "TEXTAREA").length, 1);
  }
});

test("E12 the strings are required and are the only words shown", () => {
  const st = new Store(); const doc = mkDoc(); const base = { desk: mkDesk(st), el: dom.makeEl(doc), formEl: dom.makeFormEl(doc), setValue: dom.setValue, anchor: A };
  for (const k of Object.keys(S)) {
    assert.throws(() => createNoteEditor({ ...base, strings: { ...S, [k]: undefined } }), /strings/i, k);
    assert.throws(() => createNoteEditor({ ...base, strings: { ...S, [k]: 5 } }), /strings/i, k);
  }
  assert.throws(() => createNoteEditor({ ...base }), /strings/i);
  const { ed } = mk(st, mkDesk(st)); const words = all(ed.root).filter((n) => n.nodeType === 3).map((n) => n.textContent);
  assert.ok(words.every((w) => Object.values(S).includes(w)), words.join("|"));
});

test("E13 nothing to save: an unchanged note is not rewritten; whitespace-only is refused with the empty sentence", () => {
  const st = new Store(); const desk = mkDesk(st); const n = desk.addNote(A, "same"); const { ed } = mk(st, desk, { noteId: n.id });
  const w = st.writes; assert.equal(ed.save(), true); assert.equal(st.writes, w);
  const b = mk(st, mkDesk(st)); b.ed.edit("  \n "); assert.equal(b.ed.save(), false);
  assert.deepEqual([b.ed.state().mode, msg(b.ed), noteKeys(st).length], ["error", S.empty, 1]);
});

test("E14 a save made on a stale copy never overwrites: the other tab's change makes it a conflict", () => {
  const st = new Store(); const d1 = mkDesk(st), d2 = mkDesk(st); const n = d1.addNote(A, "orig");
  const { ed } = mk(st, d1, { noteId: n.id }); d2.updateNote(n.id, "theirs");
  ed.edit("mine, no storage event seen"); assert.equal(ed.save(), false);
  assert.deepEqual([ed.state().mode, area(ed).value, stored(st, n.id).text, msg(ed)], ["conflict", "mine, no storage event seen", "theirs", S.changedElsewhere]);
});

test("E15 Keep mine after the note was deleted elsewhere adds it again, once", () => {
  const st = new Store(); const d1 = mkDesk(st), d2 = mkDesk(st); const n = d1.addNote(A, "orig");
  const { ed } = mk(st, d1, { noteId: n.id }); ed.edit("draft"); d2.deleteNote(n.id); ed.onStorage();
  assert.equal(ed.state().mode, "conflict"); assert.equal(ed.keepMine(), true);
  assert.equal(noteKeys(st).length, 1); assert.equal(stored(st, ed.state().noteId).text, "draft");
});

test("E16 (B1, C1) the source: no element creation, no document/window, no network or storage door, one import", () => {
  const src = readFileSync(fileURLToPath(new URL("../noteeditor.js", import.meta.url)), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  for (const bad of ["createElement", "createTextNode", "innerHTML", "outerHTML", "insertAdjacentHTML", "document", "window", "globalThis", "location", "fetch", "XMLHttpRequest", "sendBeacon", "WebSocket", "localStorage", "sessionStorage", "eval(", "Function(", "import(", "textContent =", ".value ="])
    assert.ok(!src.includes(bad), "found " + bad);
  const imports = [...src.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
  assert.deepEqual(imports.filter((p) => p !== "./privatenotes.js"), []);
});

test("E17 (B2) a storage event that did not change THIS note is not a conflict: a dirty editor stays dirty, new slot or open note", () => {
  const st = new Store(); const d1 = mkDesk(st), d2 = mkDesk(st); const n = d1.addNote(A, "orig");
  const open = mk(st, d1, { noteId: n.id }); open.ed.edit("draft");
  const fresh = mk(st, d1, { anchor: { statement: "st-z", pin: "pin1", step: null } }); fresh.ed.edit("new draft");
  d2.addNote({ statement: "st-b", pin: "pin1", step: null }, "someone else's note");   /* another note, and the recent list, change */
  for (const e of [open.ed, fresh.ed]) { e.onStorage(); assert.deepEqual([e.state().mode, e.state().dirty, msg(e)], ["dirty", true, ""]); }
  assert.equal(area(open.ed).value, "draft"); assert.equal(area(fresh.ed).value, "new draft");
  d2.updateNote(n.id, "now changed"); open.ed.onStorage(); assert.equal(open.ed.state().mode, "conflict");   /* the same cell still catches a real change */
  fresh.ed.onStorage(); assert.equal(fresh.ed.state().mode, "dirty");
});

test("E18 (B2) an editor in the error state that gets an unrelated storage event keeps its error and its text", () => {
  const st = new Store(); const d1 = mkDesk(st), d2 = mkDesk(st); const { ed } = mk(st, d1); ed.edit("x".repeat(MAX_NOTE_CHARS + 1)); ed.save();
  d2.addNote({ statement: "st-b", pin: "pin1", step: null }, "other"); ed.onStorage();
  assert.deepEqual([ed.state().mode, msg(ed)], ["error", S.overLimit]);
});

test("E19 Load the other needs confirm to return exactly true; a truthy non-true stays in conflict", async () => {
  const st = new Store(); const d1 = mkDesk(st), d2 = mkDesk(st); const n = d1.addNote(A, "orig");
  const { ed } = mk(st, d1, { noteId: n.id, confirm: () => "yes" }); ed.edit("draft"); d2.updateNote(n.id, "theirs"); ed.onStorage();
  assert.equal(await ed.loadOther(), false); assert.deepEqual([ed.state().mode, area(ed).value], ["conflict", "draft"]);
});

test("E20 (B4) a blocked editor stays blocked after save() and after a storage event, with its sentence", () => {
  const st = new Store(); st.failGet = new Error("blocked"); const { ed } = mk(st, mkDesk(st));
  ed.save(); ed.onStorage(); ed.edit("typed"); assert.equal(ed.keepMine(), false);
  assert.deepEqual([ed.state().mode, msg(ed)], ["blocked", S.blocked]);
});

test("E21 (B2) a change to this note that leaves its text alone still counts: only `updated` differs", () => {
  const st = new Store(); const d1 = mkDesk(st), d2 = mkDesk(st); const n = d1.addNote(A, "same text");
  const { ed } = mk(st, d1, { noteId: n.id }); ed.edit("draft"); d2.updateNote(n.id, "same text"); ed.onStorage();
  assert.equal(ed.state().mode, "conflict");
});

const fire = (node, type) => { const ls = node.listeners.filter((l) => l.type === type); assert.ok(ls.length >= 1, "no " + type + " listener on " + node.tagName + " " + (node.attrs.class || "")); for (const l of ls) l.fn({ type }); };

test("E22 the editor wires its own events: typing, Save, Keep mine and Load the other work from the elements alone, and every listener carries the page's signal", async () => {
  const st = new Store(); const d1 = mkDesk(st), d2 = mkDesk(st); const sig = { aborted: false };
  const { ed } = mk(st, d1, { signal: sig, confirm: () => true });
  const ta = area(ed); ta.value = "typed by hand"; fire(ta, "input");
  assert.deepEqual([ed.state().mode, ed.state().dirty], ["dirty", true]);
  fire(byClass(ed.root, "note-save")[0], "click"); const id = ed.state().noteId; assert.equal(stored(st, id).text, "typed by hand");
  ta.value = "my draft"; fire(ta, "input"); d2.updateNote(id, "theirs"); ed.onStorage(); assert.equal(ed.state().mode, "conflict");
  fire(byClass(ed.root, "note-keep")[0], "click"); assert.equal(stored(st, id).text, "my draft");
  ta.value = "another draft"; fire(ta, "input"); d2.updateNote(id, "theirs again"); ed.onStorage();
  fire(byClass(ed.root, "note-load")[0], "click"); await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual([ed.state().mode, ta.value], ["clean", "theirs again"]);
  for (const n of all(ed.root)) for (const l of n.listeners || []) assert.deepEqual(l.o, { signal: sig }, n.tagName);
  const wired = all(ed.root).filter((n) => (n.listeners || []).length);
  assert.ok(wired.length >= 2);
});

/* ---- folded from reviewer round 1 (async confirm window, unpinned guards, focus) ---- */
const gate = () => { let go; const p = new Promise((r) => { go = r; }); return { p, go }; };
const within = (p, ms = 200) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("still pending after " + ms + "ms")), ms))]);
function conflicted(extra = {}) {
  const st = new Store(); const d1 = mkDesk(st), d2 = mkDesk(st); const n = d1.addNote(A, "orig");
  const m = mk(st, d1, { noteId: n.id, ...extra }); m.ed.edit("draft"); d2.updateNote(n.id, "theirs"); m.ed.onStorage();
  return { st, d1, d2, n, ...m };
}

test("E23 Load the other: typing or saving while the confirm is open cancels the discard; a second click while one is open is ignored", async () => {
  const g = gate(); let asked = 0;
  const c = conflicted({ confirm: () => { asked += 1; return g.p; } });
  const first = c.ed.loadOther(); const second = c.ed.loadOther();
  assert.equal(await within(second), false); assert.equal(asked, 1);
  c.ed.keepMine(); c.ed.edit("draft plus precious new typing"); g.go(true);
  assert.equal(await first, false);
  assert.deepEqual([area(c.ed).value, c.ed.state().mode], ["draft plus precious new typing", "dirty"]);
  assert.equal(stored(c.st, c.n.id).text, "draft");
  const g2 = gate(); const d = conflicted({ confirm: () => g2.p }); const p2 = d.ed.loadOther(); d.ed.edit("changed my mind"); g2.go(true);
  assert.equal(await p2, false); assert.deepEqual([area(d.ed).value, d.ed.state().mode], ["changed my mind", "conflict"]);
});

test("E24 Load the other is only for a conflict, and with no confirm function it never discards", async () => {
  let asked = 0; const st = new Store(); const desk = mkDesk(st); const n = desk.addNote(A, "orig");
  const { ed } = mk(st, desk, { noteId: n.id, confirm: () => { asked += 1; return true; } }); ed.edit("draft");
  assert.equal(await ed.loadOther(), false); assert.deepEqual([asked, area(ed).value], [0, "draft"]);
  const c = conflicted(); assert.equal(await c.ed.loadOther(), false); assert.deepEqual([c.ed.state().mode, area(c.ed).value], ["conflict", "draft"]);
});

test("E25 Save after the note was deleted elsewhere (no storage event seen) is a conflict, and Keep mine adds it again", () => {
  const st = new Store(); const d1 = mkDesk(st), d2 = mkDesk(st); const n = d1.addNote(A, "orig");
  const { ed } = mk(st, d1, { noteId: n.id }); d2.deleteNote(n.id); ed.edit("draft");
  assert.equal(ed.save(), false); assert.deepEqual([ed.state().mode, msg(ed), noteKeys(st).length], ["conflict", S.changedElsewhere, 0]);
  assert.equal(ed.keepMine(), true); assert.deepEqual([noteKeys(st).length, stored(st, ed.state().noteId).text], [1, "draft"]);
});

test("E26 Keep mine in a conflict refuses an empty draft and an over-limit draft with their own sentences", () => {
  const e = conflicted(); e.ed.edit("   "); assert.equal(e.ed.keepMine(), false); assert.deepEqual([e.ed.state().mode, msg(e.ed)], ["error", S.empty]);
  const o = conflicted(); o.ed.edit("x".repeat(MAX_NOTE_CHARS + 1)); assert.equal(o.ed.keepMine(), false); assert.deepEqual([o.ed.state().mode, msg(o.ed)], ["error", S.overLimit]);
  assert.equal(stored(o.st, o.n.id).text, "theirs");
});

test("E27 typing does not rebuild the buttons: the Save element stays the same node while the text changes", () => {
  const st = new Store(); const { ed } = mk(st, mkDesk(st)); const before = byClass(ed.root, "note-save")[0];
  ed.edit("a"); ed.edit("ab"); ed.edit("abc"); assert.equal(byClass(ed.root, "note-save")[0], before);
  ed.save(); assert.equal(byClass(ed.root, "note-save")[0], before);
});

/* ---- folded from reviewer round 2 (unpinned finally, unpinned mode re-check) ---- */
test("E28 a confirm that throws or rejects leaves the draft and does not wedge Load the other: the next click asks again and works", async () => {
  for (const failer of [() => { throw new Error("sync boom"); }, () => Promise.reject(new Error("async boom"))]) {
    let calls = 0; let ok = false;
    const c = conflicted({ confirm: () => { calls += 1; return calls === 1 ? failer() : true; } });
    await assert.rejects(() => c.ed.loadOther(), /boom/);
    assert.deepEqual([c.ed.state().mode, area(c.ed).value], ["conflict", "draft"]);
    ok = await within(c.ed.loadOther()); assert.equal(ok, true); assert.equal(calls, 2); assert.deepEqual([c.ed.state().mode, area(c.ed).value], ["clean", "theirs"]);
  }
});

test("E29 a confirm given in a conflict does not license a discard after the mode moved on: Keep mine failing during the confirm leaves the draft in the error state", async () => {
  const g = gate(); const c = conflicted({ confirm: () => g.p });
  const pending = c.ed.loadOther(); c.st.failSet = quota();
  assert.equal(c.ed.keepMine(), false); assert.equal(c.ed.state().mode, "error"); g.go(true);
  assert.equal(await pending, false);
  assert.deepEqual([c.ed.state().mode, area(c.ed).value, msg(c.ed)], ["error", "draft", S.notSaved]);
});


/* ---- the unreadable note at open (design owner's "needs from the code" 3; reviewer round 1 of PR 188) ---- */
const texts = (root) => all(root).filter((n) => n.nodeType === 3).map((n) => n.textContent);
const UNREADABLE = (st, id = "d".repeat(32)) => { st.setItem(NOTE_PREFIX + id, "{not json <img src=x onerror=1> RAW-STORED"); return id; };

test("E30 a note id whose stored value cannot be read opens as unreadable: the sentence, no textarea, no Save, no conflict buttons, nothing written, the stored value untouched", () => {
  const st = new Store(); const id = UNREADABLE(st); const raw = st.getItem(NOTE_PREFIX + id); const { ed } = mk(st, mkDesk(st), { noteId: id }); const w = st.writes;
  assert.deepEqual(ed.state(), { mode: "unreadable", noteId: id, dirty: false });
  assert.equal(msg(ed), S.unreadableAtOpen); assert.equal(area(ed), undefined);
  assert.equal(byClass(ed.root, "note-save").length + byClass(ed.root, "note-keep").length + byClass(ed.root, "note-load").length, 0);
  assert.equal(ed.save(), false); ed.edit("typed"); assert.equal(ed.keepMine(), false); ed.onStorage();
  assert.equal(ed.state().mode, "unreadable"); assert.equal(st.writes, w); assert.equal(st.getItem(NOTE_PREFIX + id), raw);
  assert.ok(!texts(ed.root).some((t) => t.includes("RAW-STORED")));
});

test("E31 a note id with NO stored value still opens as an empty new slot, not as unreadable", () => {
  const st = new Store(); const { ed } = mk(st, mkDesk(st), { noteId: "e".repeat(32) });
  assert.deepEqual(ed.state(), { mode: "clean", noteId: null, dirty: false }); assert.ok(area(ed));
});

test("E32 an unreadable stored note is never written over by a new slot's save either: a different slot's Save leaves it byte for byte", () => {
  const st = new Store(); const id = UNREADABLE(st); const raw = st.getItem(NOTE_PREFIX + id);
  const { ed } = mk(st, mkDesk(st)); ed.edit("a new note"); assert.equal(ed.save(), true); assert.equal(st.getItem(NOTE_PREFIX + id), raw);
});


/* ---- the word after a successful save (Kepler 41950, from Borges's browser pass) ---- */
test("E33 after a save or Keep mine that wrote the note the saved sentence shows; the next edit clears it; it is never shown for an unchanged save, a refusal, a conflict or Load the other", async () => {
  const st = new Store(); const d1 = mkDesk(st), d2 = mkDesk(st); const { ed } = mk(st, d1, { confirm: () => true });
  assert.equal(msg(ed), "");
  ed.edit("first"); assert.equal(ed.save(), true); assert.deepEqual([ed.state().mode, msg(ed)], ["clean", S.saved]);
  assert.equal(ed.save(), true); assert.equal(msg(ed), S.saved, "an unchanged save leaves things as they were");
  ed.edit("second"); assert.equal(msg(ed), ""); assert.equal(ed.save(), true); assert.equal(msg(ed), S.saved);
  ed.edit("third"); d2.updateNote(ed.state().noteId, "theirs"); ed.onStorage(); assert.equal(msg(ed), S.changedElsewhere);
  assert.equal(ed.keepMine(), true); assert.equal(msg(ed), S.saved);
  ed.edit("fourth"); d2.updateNote(ed.state().noteId, "theirs again"); ed.onStorage(); assert.equal(await ed.loadOther(), true); assert.equal(msg(ed), "");
  const e = mk(st, mkDesk(st)); e.ed.edit("x".repeat(MAX_NOTE_CHARS + 1)); e.ed.save(); assert.equal(msg(e.ed), S.overLimit);
  const u = new Store(); const f = mk(u, mkDesk(u)); f.ed.edit("keep"); u.failSet = quota(); f.ed.save(); assert.equal(msg(f.ed), S.notSaved);
});

test("E34 a storage refresh clears the saved sentence; the Save button stays the same element across a save that shows it and across the edit that clears it", () => {
  const st = new Store(); const d1 = mkDesk(st), d2 = mkDesk(st); const { ed } = mk(st, d1); ed.edit("a"); const btn = byClass(ed.root, "note-save")[0];
  ed.save(); assert.equal(msg(ed), S.saved); assert.equal(byClass(ed.root, "note-save")[0], btn);
  ed.edit("ab"); assert.equal(msg(ed), ""); assert.equal(byClass(ed.root, "note-save")[0], btn);
  ed.save(); assert.equal(msg(ed), S.saved); d2.updateNote(ed.state().noteId, "from the other tab"); ed.onStorage(); assert.deepEqual([msg(ed), area(ed).value], ["", "from the other tab"]);
  assert.equal(byClass(ed.root, "note-save")[0], btn);
});

/* ---- folded from reviewer round 1 ---- */
test("E35 pressing Save on a note that was only opened (nothing written) shows no saved sentence", () => {
  const st = new Store(); const d = mkDesk(st); const n = d.addNote(A, "stored"); const { ed } = mk(st, d, { noteId: n.id }); const w = st.writes;
  assert.equal(ed.save(), true); assert.equal(st.writes, w); assert.equal(msg(ed), "");
});

test("E36 a save that succeeds after a refused write (retry from the error state) shows the saved sentence", () => {
  const st = new Store(); const { ed } = mk(st, mkDesk(st)); ed.edit("keep me"); st.failSet = quota(); assert.equal(ed.save(), false); assert.equal(msg(ed), S.notSaved);
  st.failSet = null; assert.equal(ed.save(), true); assert.deepEqual([ed.state().mode, msg(ed)], ["clean", S.saved]);
});

test("E37 the message slot is the live region: it exists from the start with role status, so a message inserted later is announced; the paragraph inside carries no role of its own", () => {
  const st = new Store(); const { ed } = mk(st, mkDesk(st)); const slots = byClass(ed.root, "note-msg-slot");
  assert.equal(slots.length, 1); assert.equal(slots[0].attrs.role, "status"); ed.edit("x"); ed.save();
  assert.equal(byClass(ed.root, "note-msg-slot")[0], slots[0]); assert.ok(byClass(ed.root, "note-msg").length === 1 && byClass(ed.root, "note-msg")[0].attrs.role === undefined);
});


/* ---- the design owner's strings v1.3: "shown after a verified save, cleared after a few seconds" ---- */
test("E38 a save is claimed only after a read-back: a write that does not store, or stores other text, is a refusal with the text kept; a real write still shows saved", () => {
  const st = new Store(); const real = st.setItem.bind(st); const { ed } = mk(st, mkDesk(st)); ed.edit("kept text");
  st.setItem = () => {}; assert.equal(ed.save(), false); assert.deepEqual([ed.state().mode, msg(ed), area(ed).value, noteKeys(st).length], ["error", S.notSaved, "kept text", 0]);
  st.setItem = (k, v) => real(k, String(v).replace("kept text", "changed text")); assert.equal(ed.save(), false); assert.equal(msg(ed), S.notSaved); assert.equal(area(ed).value, "kept text");
  st.setItem = real; assert.equal(ed.save(), true); assert.equal(msg(ed), S.saved);
  const st2 = new Store(); const w = mk(st2, mkDesk(st2)); w.ed.edit("a"); const real2 = st2.setItem.bind(st2); w.ed.save(); const id = w.ed.state().noteId; w.ed.edit("b"); st2.setItem = () => {};
  assert.equal(w.ed.save(), false); assert.equal(msg(w.ed), S.notSaved); assert.equal(w.ed.state().noteId, id); st2.setItem = real2;
});

test("E39 the saved line clears itself after the page's timer: once per shown line, only if it is still the one on screen; no timer option means no timer", () => {
  const st = new Store(); const timers = []; const later = (fn, ms) => { timers.push({ fn, ms }); };
  const d1 = mkDesk(st), d2 = mkDesk(st); const { ed } = mk(st, d1, { later });
  ed.edit("one"); ed.save(); assert.equal(timers.length, 1); assert.ok(timers[0].ms >= 1 && timers[0].ms <= 10000); assert.equal(msg(ed), S.saved);
  timers[0].fn(); assert.equal(msg(ed), ""); assert.equal(ed.state().mode, "clean");
  ed.edit("two"); ed.save(); assert.equal(msg(ed), S.saved); ed.edit("three"); assert.equal(msg(ed), ""); timers[1].fn(); assert.equal(msg(ed), "");
  ed.edit("four"); ed.save(); d2.updateNote(ed.state().noteId, "theirs"); ed.edit("five"); ed.onStorage(); assert.equal(msg(ed), S.changedElsewhere); timers[2].fn(); assert.equal(msg(ed), S.changedElsewhere);
  ed.edit("six"); ed.keepMine(); const n = timers.length; assert.equal(msg(ed), S.saved); const last = timers[n - 1]; ed.save(); timers[n - 1].fn(); assert.equal(msg(ed), "");
  const w = mk(new Store(), mkDesk(new Store())); w.ed.edit("x"); assert.doesNotThrow(() => w.ed.save());
});

test("E40 an old timer never clears a newer saved line: save, edit, save again, then the FIRST timer fires: the second line stays", () => {
  const st = new Store(); const timers = []; const { ed } = mk(st, mkDesk(st), { later: (fn) => { timers.push(fn); } });
  ed.edit("one"); ed.save(); ed.edit("two"); ed.save(); assert.equal(timers.length, 2); assert.equal(msg(ed), S.saved);
  timers[0](); assert.equal(msg(ed), S.saved, "the first timer must not clear the second saved line"); timers[1](); assert.equal(msg(ed), "");
});


/* ---- Delete (design D1, strings v1.3): asks once ---- */
const del = (ed) => byClass(ed.root, "note-delete")[0];
const openNote = (st, extra = {}) => { const d = mkDesk(st); const n = d.addNote(A, "stored words"); return { n, d, ...mk(st, d, { noteId: n.id, ...extra }) }; };

test("E41 the Delete button exists only for an open stored note in mode clean, dirty or error", () => {
  const st = new Store(); const o = openNote(st); assert.equal(textOf(del(o.ed)), S.deleteButton);
  o.ed.edit("typed"); assert.ok(del(o.ed), "dirty"); st.failSet = quota(); o.ed.save(); assert.equal(o.ed.state().mode, "error"); assert.ok(del(o.ed), "error");
  const fresh = mk(new Store(), mkDesk(new Store())); assert.equal(del(fresh.ed), undefined, "new slot");
  const b = new Store(); b.failGet = new Error("x"); assert.equal(del(mk(b, mkDesk(b), { noteId: "e".repeat(32) }).ed), undefined, "blocked");
  const u = new Store(); u.setItem(NOTE_PREFIX + "d".repeat(32), "junk"); assert.equal(del(mk(u, mkDesk(u), { noteId: "d".repeat(32) }).ed), undefined, "unreadable");
  const st2 = new Store(); const o2 = openNote(st2); o2.ed.edit("mine"); mkDesk(st2).updateNote(o2.n.id, "theirs"); o2.ed.onStorage(); assert.equal(o2.ed.state().mode, "conflict"); assert.equal(del(o2.ed), undefined, "conflict");
});

test("E42 asks once: the first press only changes the text, in place; the second press deletes, empties the editor and calls onDeleted once", () => {
  let gone = 0; const st = new Store(); const o = openNote(st, { onDeleted: () => { gone += 1; } }); const btn = del(o.ed); const id = o.n.id; const w = st.writes;
  fire(btn, "click"); assert.equal(textOf(del(o.ed)), S.deleteConfirm); assert.equal(del(o.ed), btn, "the same element"); assert.equal(st.getItem(NOTE_PREFIX + id) !== null, true); assert.equal(gone, 0);
  fire(btn, "click");
  assert.equal(st.getItem(NOTE_PREFIX + id), null); assert.deepEqual([o.ed.state(), area(o.ed).value, msg(o.ed), gone], [{ mode: "clean", noteId: null, dirty: false }, "", "", 1]); assert.equal(del(o.ed), undefined);
});

test("E43 typing, a save, a storage refresh and cancelDelete() all put the Delete text back; one press then asks again, never deletes", () => {
  const st = new Store(); const o = openNote(st); const btn = del(o.ed); const id = o.n.id;
  for (const undo of [() => o.ed.edit("x"), () => o.ed.save(), () => o.ed.onStorage(), () => o.ed.cancelDelete()]) {
    fire(btn, "click"); assert.equal(textOf(del(o.ed)), S.deleteConfirm); undo(); assert.equal(textOf(del(o.ed)), S.deleteButton);
    fire(btn, "click"); assert.equal(textOf(del(o.ed)), S.deleteConfirm); assert.notEqual(st.getItem(NOTE_PREFIX + id), null); o.ed.cancelDelete();
  }
});

test("E44 a refused delete keeps the note, the text and the id and says so; a note already gone elsewhere is just cleared", () => {
  const st = new Store(); const o = openNote(st); const realRemove = st.removeItem.bind(st); st.removeItem = () => { throw new Error("refused"); };
  fire(del(o.ed), "click"); fire(del(o.ed), "click"); assert.deepEqual([o.ed.state().mode, msg(o.ed), area(o.ed).value, o.ed.state().noteId], ["error", S.deleteFailed, "stored words", o.n.id]); assert.notEqual(st.getItem(NOTE_PREFIX + o.n.id), null);
  st.removeItem = () => {}; fire(del(o.ed), "click"); fire(del(o.ed), "click"); assert.equal(msg(o.ed), S.deleteFailed, "a delete that did not remove the note reads back as refused");
  st.removeItem = realRemove; fire(del(o.ed), "click"); fire(del(o.ed), "click"); assert.equal(st.getItem(NOTE_PREFIX + o.n.id), null); assert.equal(o.ed.state().noteId, null);
  const st2 = new Store(); const o2 = openNote(st2); fire(del(o2.ed), "click"); o2.d.deleteNote(o2.n.id); fire(del(o2.ed), "click");
  assert.deepEqual([o2.ed.state(), msg(o2.ed), area(o2.ed).value], [{ mode: "clean", noteId: null, dirty: false }, "", ""]);
});

/* ---- folded from reviewer round 1 (the newer-version guard, the adopted note, the read-back edges) ---- */
test("E45 press 2 never deletes a newer version: another tab edited the note after press 1 and no storage event arrived yet -> the stored note stays, the editor goes to conflict", () => {
  const st = new Store(); const o = openNote(st); fire(del(o.ed), "click"); mkDesk(st).updateNote(o.n.id, "newer from the other tab");
  fire(del(o.ed), "click"); assert.deepEqual([o.ed.state().mode, msg(o.ed)], ["conflict", S.changedElsewhere]); assert.equal(JSON.parse(st.getItem(NOTE_PREFIX + o.n.id)).text, "newer from the other tab"); assert.equal(del(o.ed), undefined);
});

test("E46 a note saved from a new slot (adopted by the verified save) can be deleted like any open note", () => {
  const st = new Store(); const { ed } = mk(st, mkDesk(st)); ed.edit("fresh"); assert.equal(ed.save(), true); const id = ed.state().noteId; assert.ok(del(ed));
  fire(del(ed), "click"); fire(del(ed), "click"); assert.equal(st.getItem(NOTE_PREFIX + id), null); assert.deepEqual(ed.state(), { mode: "clean", noteId: null, dirty: false });
});

test("E47 a read-back that finds junk under the id is a refused delete, and an error that is not a NotesError is not swallowed", () => {
  const st = new Store(); const o = openNote(st); st.removeItem = (k) => { st.m.set(k, "junk"); };
  fire(del(o.ed), "click"); fire(del(o.ed), "click"); assert.deepEqual([o.ed.state().mode, msg(o.ed), o.ed.state().noteId], ["error", S.deleteFailed, o.n.id]);
  const st2 = new Store(); const o2 = openNote(st2); const boom = new TypeError("desk bug"); o2.d.deleteNote = () => { throw boom; }; fire(del(o2.ed), "click");
  assert.throws(() => fire(del(o2.ed), "click"), (e) => e === boom);
});

/* ---- Keep mine is a save site too: it claims success only after the read-back (PR 196's open ask) ---- */
test("E48 Keep mine claims a save only after a read-back: a write that does not store, or stores other text, is a refusal (error, the not-saved sentence, the draft kept, the other tab's version untouched); a real write still shows saved", () => {
  const a = conflicted(); const real = a.st.setItem.bind(a.st); a.st.setItem = () => {};
  assert.equal(a.ed.keepMine(), false);
  assert.deepEqual([a.ed.state().mode, msg(a.ed), area(a.ed).value, stored(a.st, a.n.id).text], ["error", S.notSaved, "draft", "theirs"]);
  const b = conflicted(); const realB = b.st.setItem.bind(b.st); b.st.setItem = (k, v) => realB(k, String(v).replace("draft", "changed"));
  assert.equal(b.ed.keepMine(), false); assert.deepEqual([b.ed.state().mode, msg(b.ed), area(b.ed).value], ["error", S.notSaved, "draft"]);
  const c = conflicted(); assert.equal(c.ed.keepMine(), true); assert.deepEqual([c.ed.state().mode, msg(c.ed), stored(c.st, c.n.id).text], ["clean", S.saved, "draft"]);
  /* the note was deleted elsewhere: Keep mine adds it again, and the add is read back too */
  const st = new Store(); const d1 = mkDesk(st), d2 = mkDesk(st); const n = d1.addNote(A, "orig"); const e = mk(st, d1, { noteId: n.id }); e.ed.edit("mine"); d2.deleteNote(n.id);
  e.ed.save(); assert.equal(e.ed.state().mode, "conflict"); st.setItem = () => {}; assert.equal(e.ed.keepMine(), false); assert.deepEqual([e.ed.state().mode, msg(e.ed), area(e.ed).value, noteKeys(st).length], ["error", S.notSaved, "mine", 0]);
});
