
/* The reader's side of the proofs page: a private preview (2026-11-29).
   Marks: the step-reactions design v1.2 (one rotating button; the reader's verb is "follow"; keyed by statement and step-text hash).
   Notes: privatenotes.js (store, placement) and noteeditor.js (the editor), through dom.js's closed element factories. Nothing leaves the browser. */
// The feedback links come first, so a later start-up error cannot leave them without an address.
fillFeedback(document, "read", location);
const { createDesk, browserStorage, placeNotes, firstWords, NotesError } = __privatenotes;
const { el, formEl, setValue } = __dom;
const { createNoteEditor } = __noteeditor;
const { MarksError } = __marks;
const { openMarks } = __skymigrate;
const { startMap, addStar, listMaps } = __maps;
const PIN = "__PIN__";

const mem = () => { const m = new Map(); return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; };
function usable() {
  const s = browserStorage(window);
  if (!s) return null;
  try { s.setItem("rdesk.v1.probe", "1"); s.removeItem("rdesk.v1.probe"); return s; } catch (_e) { return null; }
}
const real = usable();
const storage = real || mem();          // no browser storage: marks and notes still work, until the page is closed, and the desk says so
const desk = createDesk({ storage });
/* The marks and bookmarks live in the profile store (one storage key each). The store is opened at once, WITHOUT the star names: the page paints
   its marks synchronously and the star file (2.4 MB) loads lazily in loadSky, which opens the store again with the names and the file's hash.
   Known limit: until then the sky's old marks are not copied (the sky part of the open waits). It is not closed by waiting for the file.
   The reports of both opens (page records, sky marks) are kept for the Save and Load report. */
let store = null, opens = null;
function openStore(names, sky) {
  const o = openMarks(openOptions(storage, names, sky));
  store = o.marks; opens = { pageMigration: o.pageMigration, skyMigration: o.skyMigration };
}
openStore(undefined, null);

const S_ED = { save: "Save", keepMine: "Keep mine", loadOther: "Load the other", changedElsewhere: "This note was changed in another tab", overLimit: "This note is longer than 20,000 characters. It was not saved.", notSaved: "Not saved: this browser refused to store it. Copy your text or export.", blocked: "This browser is not letting this page keep notes. A private window often does this.", empty: "A note cannot be empty.",
  /* new with the later note editor: the words are the strings of design v1.2/v1.3, except deleteFailed (a placeholder, not yet worded) */
  unreadableAtOpen: "This note is stored but this page cannot read it. It has not been changed. You can download it as it is from My notes.", saved: "Saved in this browser.", deleteButton: "Delete", deleteConfirm: "Press again to delete this note", deleteFailed: "The note was not deleted: this browser would not remove it." };
const S = {
  kept: "Kept in this browser only. Clearing site data removes them.",
  notKept: "This browser cannot keep your marks and notes; they last until you close the page.",
  /* Copy my notes puts the notes' text on the clipboard. Under it, one sentence: on the site and in the downloaded copy it points to Home's Save and Load; in the artifact preview
     (the viewer that blocks downloads, where there is no Load) the old sentence stays. The two are told apart as Home tells them apart: "claude" in the host name. */
  preview: "This copies your notes as text. To keep all your marks, notes and bookmarks, use Save profile to file on Home.",
  previewArtifact: "This page is a preview. On this page a copy of your notes goes to the clipboard, because this viewer blocks downloads; on the site it will be a file. It cannot be loaded back here.",
};

/* ---- the page's index: proofs and their steps ---- */
const cards = [...document.querySelectorAll("article.card[data-s]")].map((a) => ({
  a, s: a.dataset.s, name: a.querySelector("h2").textContent,
  steps: [...a.querySelectorAll("li.step")].map((li) => ({ li, key: li.dataset.k, h: li.dataset.h })),
}));
const byS = new Map(cards.map((c) => [c.s, c]));
const byArt = new Map(cards.map((c) => [c.a, c]));
const live = (t) => { const n = document.getElementById("live"); n.textContent = ""; n.textContent = t; };

/* ---- marks ---- */
const ORDER = ["none", "follow", "question", "object"];
const GLYPH = { none: "", follow: "✓", question: "?", object: "!" };
const NAME = { none: "no mark", follow: "you follow this step", question: "you are not sure about this step", object: "you think this step is wrong" };
const NEXT = { none: "follow", follow: "not sure", question: "object", object: "clear the mark" };
let marks = {};
function loadMarks() {
  try { marks = marksFromList(store.listMarks().marks); }
  catch (e) { if (!(e instanceof MarksError)) throw e; marks = {}; }
}
/* One mark, one key: the store is asked to set or clear THAT address (m is "none" to clear). The pages' record changes only if the store kept it. */
function saveMark(key, m) {
  try {
    const address = addressOfKey(key);
    if (address === null) throw new MarksError("bad-address", "not a mark of this page");
    if (m === "none") store.clearMark(address); else store.setMark(address, STATE_OF_PAGE[m]);
  } catch (e) { if (!(e instanceof MarksError)) throw e; live("This browser did not keep your mark."); return false; }
  if (m === "none") delete marks[key]; else marks[key] = m;
  return true;
}
const mkey = (s, h) => s + "|" + h.slice(0, 12);
const markOf = (c, st) => marks[mkey(c.s, st.h)] || "none";
function paint(c, st) {
  const b = st.li.querySelector(":scope > .line > .rm"), m = markOf(c, st);
  b.dataset.m = m; b.textContent = GLYPH[m];
  const label = "Step " + st.key + ": " + NAME[m] + ". Tap: " + NEXT[m] + ".";
  b.setAttribute("aria-label", label); b.title = label;
}
const tally = (c, list) => { const t = { follow: 0, question: 0, object: 0, n: list.length }; for (const st of list) { const m = markOf(c, st); if (m !== "none") t[m] += 1; } return t; };
const words = (t, lead) => {
  const out = [];
  if (lead) { if (t.follow) out.push(t.follow + " of " + t.n + " steps followed"); if (t.question) out.push(t.question + " not sure"); if (t.object) out.push(t.object + " objected"); }
  else { if (t.object) out.push(t.object + " objected"); if (t.question) out.push(t.question + " not sure"); if (t.follow) out.push(t.follow + " followed"); }
  return out.join(" · ");
};
/* A whole-result mark is set on the page of a result with no reading. A card is a reading, so there the mark sets and
   seeds nothing: it is kept as stored, and the card says so. */
const WHOLE_WORD = { follow: "followed", question: "not sure", object: "objected" };
const wholeLine = (word) => "Before this result had a reading, you marked the whole result as " + word + ". That mark is kept, but your step marks now set its status.";
function refreshCard(c) {
  const agg = c.a.querySelector(":scope > .agg");
  const t = tally(c, c.steps);
  agg.textContent = words(t, true);
  const revised = orphanedMarks(marks, c.s, c.steps.map((st) => st.h));
  const unmarked = t.follow + t.question + t.object < t.n;
  const due = revised && unmarked;        // the line asks for new marks: there only while a current step still has none
  let line = c.a.querySelector(":scope > .revised");
  if (line && !due) line.remove();
  if (due) { if (!line) { line = el("p", { class: "small revised" }, []); agg.after(line); } line.textContent = revisedLine(revised); }
  const stored = marks[c.s + "|node"];      // the line is for the three values only (Home's set); a name every object has, such as "constructor", is not one
  const whole = typeof stored === "string" && Object.prototype.hasOwnProperty.call(WHOLE_WORD, stored) ? stored : null;
  let kept = c.a.querySelector(":scope > .wholemark");
  if (kept && !whole) kept.remove();
  if (whole) { if (!kept) { kept = el("p", { class: "small wholemark" }, []); (c.a.querySelector(":scope > .revised") || agg).after(kept); } kept.textContent = wholeLine(WHOLE_WORD[whole]); }
  for (const d of c.a.querySelectorAll("details.sub")) {       // a mark inside closed sub-steps shows on the closed line
    const sum = d.querySelector(":scope > summary");
    if (!sum.dataset.base) sum.dataset.base = sum.textContent;
    const inside = c.steps.filter((st) => d.contains(st.li));
    const w = words(tally(c, inside), false);
    sum.textContent = sum.dataset.base + (w ? " · " + w : "");
  }
}

/* ---- notes ---- */
let nodeC = null, atlasReady = false, SKY = null, META = null, IDX = null;      // every variable the preview part shares is declared HERE: the desk runs once at load, before that part                 // set by the three-view preview part of this module
let starTitle = (s) => s.split(".").pop();          // the three-view preview replaces this once the star data is loaded
const view = { statements: cards.map((c) => c.s), steps: (s, lang) => { const c = byS.get(s); return c && lang === "en" ? c.steps.map((st) => ({ key: st.key, text_sha256: st.h })) : []; }, label: (s) => (byS.get(s) ? byS.get(s).name : starTitle(s)) };
let placed = { placed: [], gone: [] }, blocked = false;
function readNotes() {
  try {
    const all = desk.listNotes().notes;           // a note may sit on a result that has no reading on this page: it is still a known statement
    view.statements = cards.map((c) => c.s).concat([...new Set(all.map((n) => n.anchor.statement).filter((s) => !byS.has(s)))]);
    placed = placeNotes(all, view); blocked = false;
  }
  catch (e) { if (!(e instanceof NotesError)) throw e; placed = { placed: [], gone: [] }; blocked = true; }
}
const notesFor = (s, key) => placed.placed.filter((p) => p.statement === s && !p.mark && (key === null ? p.slot.kind === "statement" : p.slot.kind === "step" && p.slot.key === key)).map((p) => p.note);
const slotOf = (c, li) => (li ? li.querySelector(":scope > .noteslot") : c.a.querySelector(":scope > .noteslot"));
const chipOf = (c, li) => (li ? li.querySelector(":scope > .line .nt") : c.a.querySelector(":scope > .whole > .nt"));
/* The panel of one slot (design D1, D3): every note that lands on the slot, oldest first, each in its own editor; an empty slot has one
   editor for a new note. An editor for a new note never takes in another note: a second note on the slot gets its own editor. */
const panels = new Map();   // slot element -> { c, li, key, blocks: [{ ed, root, ok }] }
function block(panel, slot, note) {
  const { c, li, key } = panel;
  const anchor = { statement: c.s, pin: PIN, step: li ? { lang: "en", key, text_sha256: li.dataset.h, first_words: firstWords(li.querySelector(":scope > .line > .tx").textContent) } : null };
  let b = null;
  /* The editor of main owns Save, Keep mine, Load the other and Delete (it asks once, re-reads before it deletes, refuses to delete a newer version): this page only reacts when a note is gone. */
  const ed = createNoteEditor({
    desk, el, formEl, setValue, strings: S_ED, anchor, noteId: note ? note.id : undefined,
    confirm: () => window.confirm("Replace what you typed here with the version saved in the other tab?"),   // asked once; the editor keeps the draft unless this answers true
    later: (fn, ms) => setTimeout(fn, ms),                                                                  // clears the 'Saved in this browser.' line
    onDeleted: () => {
      live("Note deleted.");
      if (b) { panel.blocks.splice(panel.blocks.indexOf(b), 1); b.root.remove(); }
      if (!panel.blocks.length) add(panel, slot, null);
      refreshNotes(); refreshDesk();
    },
  });
  const ok = el("p", { class: "note-ok", role: "status" }, [""]);
  b = { ed, ok, root: el("div", { class: "note-block" }, [ed.root, ok]) };
  return b;
}
function add(panel, slot, note) {            // a note's editor goes before the new-note editor, if there is one
  const b = block(panel, slot, note), at = note ? panel.blocks.findIndex((x) => x.ed.state().noteId === null) : -1;
  if (at < 0) { panel.blocks.push(b); slot.appendChild(b.root); } else { slot.insertBefore(b.root, panel.blocks[at].root); panel.blocks.splice(at, 0, b); }
}
function mount(slot, c, li) {
  const key = li ? li.dataset.k : null, panel = { c, li, key, blocks: [] };
  slot.replaceChildren(el("p", { class: "note-head" }, [li ? "Your note on step " + key + ". Only you can see it." : "Your note on this statement. Only you can see it."]));
  const notes = notesFor(c.s, key);
  for (const n of notes) add(panel, slot, n);
  if (!notes.length) add(panel, slot, null);
  panels.set(slot, panel);
}
function sync(slot, panel) {                  // another tab changed the store
  for (const b of panel.blocks) if (b.ed.state().noteId !== null) b.ed.onStorage();
  const shown = new Set(panel.blocks.map((b) => b.ed.state().noteId).filter((id) => id !== null));
  for (const n of notesFor(panel.c.s, panel.key)) if (!shown.has(n.id)) add(panel, slot, n);
  for (const b of panel.blocks.filter((x) => x.ed.state().noteId === null && !x.ed.state().dirty)) {   // an untouched new-note editor is dropped once the slot holds a note
    if (panel.blocks.length > 1) { panel.blocks.splice(panel.blocks.indexOf(b), 1); b.root.remove(); }
  }
}
function refreshNotes() {
  readNotes();
  for (const c of cards) {
    const set = (btn, n, what) => { btn.classList.toggle("has", n > 0); btn.textContent = n > 0 ? "Your note" : "Note"; btn.setAttribute("aria-label", (n > 0 ? "Open your note on " : "Write a note on ") + what); };
    set(chipOf(c, null), notesFor(c.s, null).length, "this statement");
    for (const st of c.steps) set(chipOf(c, st.li), notesFor(c.s, st.key).length, "step " + st.key);
  }
  if (atlasReady) atlasRefresh();
}

/* ---- the desk at the top: progress and the list of notes ---- */
/* One result's page opens at the first of the two keys, so both are on the screen with the panel under them. */
const arrivalTop = (panel) => document.querySelector(".wrap > p.key") || panel;
/* arriving: the address names the page being opened (atlas.js), not a jump on the page that is open (the desk's links) */
function go(id, arriving) {
  if (/^s[0-9]+$/.test(id)) { location.hash = "#" + id; return; }      // a result without a reading: its own view
  const t = document.getElementById(id); if (!t) return;
  for (let d = t.parentElement; d; d = d.parentElement) if (d.tagName === "DETAILS") d.open = true;
  (arriving && t.tagName === "ARTICLE" ? arrivalTop(t) : t).scrollIntoView({ block: t.tagName === "ARTICLE" || t.id === "contents" ? "start" : "center" }); t.classList.add("flash"); setTimeout(() => t.classList.remove("flash"), 1600);
}
const link = (id, label) => el("a", { href: "#" + id }, [label]);
const firstLine = (text) => Array.from(String(text).split(/\r\n|\n|\r/).map((l) => l.trim()).find((l) => l !== "") || "").slice(0, 80).join("");
function refreshDesk() {
  const all = { follow: 0, question: 0, object: 0 }, lists = { object: [], question: [], progress: [] };
  let whole = 0;
  for (const c of cards) {
    const t = tally(c, c.steps);
    for (const k of ["follow", "question", "object"]) all[k] += t[k];
    for (const st of c.steps) { const m = markOf(c, st); if (m === "question" || m === "object") lists[m].push(el("li", {}, [link(st.li.id, c.name + ", step " + st.key)])); }
    if (t.follow === t.n) whole += 1;
    else if (!t.question && !t.object) {         // in progress, so some current step has no mark
      // as on Home: marks on revised steps keep a result listed
      const revised = orphanedMarks(marks, c.s, c.steps.map((st) => st.h));
      if (t.follow || revised) {
        const row = el("li", {}, [link(c.a.id, c.name), el("span", { class: "row2" }, [t.follow + " of " + t.n + " steps followed"])]);
        if (revised) row.appendChild(el("span", { class: "row2 revised" }, [revisedLine(revised)]));
        lists.progress.push(row);
      }
    }
  }
  const nNotes = placed.placed.length + placed.gone.length;
  const bits = [];
  if (all.follow) bits.push(all.follow + " step" + (all.follow === 1 ? "" : "s") + " followed");
  if (all.question) bits.push(all.question + " not sure");
  if (all.object) bits.push(all.object + " objected");
  if (nNotes) bits.push(nNotes + " note" + (nNotes === 1 ? "" : "s"));
  document.getElementById("desk-sum").textContent = (document.querySelector(".atlasnav") ? "Your marks and notes on this page" : "Your desk") + (bits.length ? ": " + bits.join(" · ") : " (your marks and notes will be listed here)");

  const kids = [el("p", { class: "small" }, [real ? S.kept : S.notKept])];
  kids.push(el("h3", {}, ["My progress"]), el("p", {}, [whole + " of " + cards.length + " proofs followed in every step"]));
  const sec = (h, items) => { if (items.length) kids.push(el("h3", {}, [h]), el("ul", {}, items)); };
  sec("Objected", lists.object); sec("Not sure", lists.question); sec("In progress", lists.progress);
  kids.push(el("h3", {}, ["My notes"]));
  if (!blocked && nNotes) {                    // the backup (design G1): the module's own export, as text
    const copy = el("button", { type: "button", class: "note-del" }, ["Copy my notes"]), said = el("span", { class: "small", role: "status" }, [""]);
    copy.addEventListener("click", () => {
      let file; try { file = desk.exportAll().file; } catch (e) { if (!(e instanceof NotesError)) throw e; said.textContent = " " + S_ED.blocked; return; }
      const fallback = () => { const ta = formEl("textarea", { class: "note-text", rows: "6" }); setValue(ta, file); said.replaceChildren(" Select and copy this text:", ta); ta.focus(); ta.select(); };
      try { navigator.clipboard.writeText(file).then(() => { said.textContent = " Copied. Paste it somewhere safe."; }, fallback); } catch (_e) { fallback(); }
    });
    kids.push(el("p", {}, [copy, said]), el("p", { class: "small" }, [/claude/.test(location.hostname) ? S.previewArtifact : S.preview]));
  }
  if (blocked) kids.push(el("p", {}, [S_ED.blocked]));
  else if (!nNotes) kids.push(el("p", {}, ["You have no notes yet. To write one, press Note on a step or under a proof."]));
  else {
    let last = null, ul = null;
    for (const p of placed.placed) {              // one group per proof, in the order the notes module placed them
      if (p.statement !== last) { last = p.statement; ul = el("ul", {}, []); kids.push(el("p", {}, [view.label(p.statement)]), ul); }
      const c = byS.get(p.statement), st = c && p.slot.kind === "step" ? c.steps.find((x) => x.key === p.slot.key) : null;
      const where = p.mark === "ambiguous" ? "step ambiguous" : p.mark === "suggested" ? "this step has changed since your note; suggested place: step " + p.suggestedKey : p.mark === "step-gone" ? lostNoteWords(!!c, p.note.anchor.step.lang) : st ? "step " + st.key : "on the statement";
      ul.appendChild(el("li", {}, [firstLine(p.note.text), el("span", { class: "row2" }, [where + " · ", link(st ? st.li.id : c ? c.a.id : (typeof atlasId === "function" ? atlasId(p.statement) : "desk"), "Open")])]));
    }
    if (placed.gone.length) kids.push(el("p", {}, ["Notes on proofs no longer on this page"]), el("ul", {}, placed.gone.map((g) => el("li", {}, [firstLine(g.note.text)]))));
  }
  document.getElementById("desk-body").replaceChildren(...kids);
  refreshContents();
}

/* ---- the contents list at the top: a row per reading with its status in words, and filters that hide rows ----
   The rows are in the page as built (make.contents); the status is desk/status.js's, the rule Home uses. A filter hides rows only, never a
   reading's text. The chosen filter and "Show all" last as long as the page: nothing is stored, and every visit starts at All.
   On a narrow screen the rows marked "over" (past the tenth of those the filter shows) are hidden until "Show all" (desk.css). */
const FILTERS = ["all", "none", "progress", "question", "object", "follow"];
const filterWord = (f) => (f === "all" ? "All" : f === "none" ? "Not started" : WORD[f]);
const PHONE_ROWS = 10;
let filter = "all";
const toc = document.getElementById("contents");
const cardById = new Map(cards.map((c) => [c.a.id, c]));
const tocRows = toc ? [...toc.querySelectorAll("li")].map((li) => ({ li, c: cardById.get(li.querySelector("a").getAttribute("href").slice(1)) })) : [];
const filterButtons = new Map();
if (toc) {
  for (const f of FILTERS) {
    const b = el("button", { type: "button", class: "mk tf" }, []);
    b.addEventListener("click", () => { filter = f; refreshContents(); });
    filterButtons.set(f, b); toc.querySelector(".toc-filters").appendChild(b);
  }
  toc.querySelector(".toc-more button").addEventListener("click", () => { toc.classList.add("open"); refreshContents(); });
}
function rowWords(c, v) {
  if (v.st === null) return ORPHAN_VALUES.includes(marks[c.s + "|node"]) ? "not started \u00b7 marked as a whole" : "not started";
  const t = v.steps;
  const earlier = v.revised && t.follow + t.question + t.object < t.n;      // as on Home (desk/orphans.js counts): said only while a current step still has no mark
  return t.follow + " of " + t.n + " followed" + (t.question ? " \u00b7 not sure: " + t.question : "") + (t.object ? " \u00b7 objected: " + t.object : "") + (earlier ? " \u00b7 marks on an earlier version" : "");
}
function refreshContents() {
  if (!toc) return;
  const count = { all: 0, none: 0, progress: 0, question: 0, object: 0, follow: 0 };
  const state = tocRows.map(({ li, c }) => {
    const v = readingStatus(marks, c.s, c.steps.map((st) => st.h)), f = v.st || "none";
    count.all += 1; count[f] += 1;
    li.querySelector(".toc-st").textContent = rowWords(c, v);
    return f;
  });
  if (filter === "object" && !count.object) filter = "all";       // its button goes away with its last reading
  for (const [f, b] of filterButtons) { b.textContent = filterWord(f) + " (" + count[f] + ")"; b.setAttribute("aria-pressed", String(f === filter)); b.hidden = f === "object" && !count.object; }
  let shown = 0;
  tocRows.forEach(({ li }, k) => {
    li.hidden = filter !== "all" && state[k] !== filter;
    if (!li.hidden) shown += 1;
    li.classList.toggle("over", !li.hidden && shown > PHONE_ROWS);
  });
  toc.querySelector(".toc-empty").hidden = shown > 0;      // no row passes the filter: the list says so
  for (const sentence of [".toc-order", ".toc-nonum"].map((s) => toc.querySelector(s))) {
    if (!sentence) continue;
    const first = [...sentence.nextElementSibling.children].find((li) => !li.hidden);      // it stands with the rows under it
    sentence.hidden = !first; sentence.classList.toggle("over", !!first && first.classList.contains("over"));
  }
  const more = toc.querySelector(".toc-more");
  more.hidden = shown <= PHONE_ROWS || toc.classList.contains("open");
  more.querySelector("button").textContent = "Show all " + shown;
}

/* ---- star maps (v0): one line of map controls under each card's whole-result controls ----
   The maps are kept by maps.js (one storage key each); this page only asks it and shows what it answers. The star is the card's data-s, in its public spelling (a
   private name loses its prefix, as everywhere on the page); maps.js strips it too, so the page and the store agree on one key. A refusal is the module's own sentence. */
const publicKey = (s) => s.replace(/^_private\.[^ ]*?\.0\./, "");
const nowIso = () => new Date().toISOString();
const saidMap = new Map();      // card -> { id, text } when its status line is about a map ("Map started: X." or "Added to X."): the map's id and the words written; a status about anything else (a refusal) has none
const saidLine = (c) => c.a.querySelector(":scope > .said");
const sayCard = (c, t, mapId) => { const n = saidLine(c); if (n) { n.textContent = ""; n.textContent = t; } if (typeof mapId === "string") saidMap.set(c, { id: mapId, text: t }); else saidMap.delete(c); };
/* another tab deleted a map: a card whose status line is about that map says nothing now (the button and the "In your maps" line already follow the store).
   Others write into the same line without sayCard (Discuss, in atlas.js), so the line is looked at here: unless it still shows exactly the map status, it is not ours to empty.
   When the maps cannot be read, no map is known to be gone: nothing is emptied and the ties wait for a later read. */
function clearGoneStatus() {
  const r = listMaps(storage);
  if (!r || !Array.isArray(r.maps)) return;
  const held = new Set(r.maps.map((m) => m.id));
  for (const [c, tie] of [...saidMap]) {
    const n = saidLine(c);
    if (!n || n.textContent !== tie.text || n.children.length) saidMap.delete(c);
    else if (!held.has(tie.id)) sayCard(c, "");
  }
}
const mapsHeld = () => { const r = listMaps(storage); return r && Array.isArray(r.maps) ? r.maps : []; };
function paintMaps(c) {
  const key = publicKey(c.s), all = mapsHeld();
  let line = c.a.querySelector(":scope > .maps"), mine = c.a.querySelector(":scope > .inmaps");
  if (!line) { line = el("p", { class: "whole maps" }, []); const said = c.a.querySelector(":scope > .said"); if (said) c.a.insertBefore(line, said); else c.a.appendChild(line); }
  const kids = [];
  if (all.some((m) => m.destination === key)) {
    const a = document.createElement("a"); a.className = "mk"; a.href = "home.html#my-maps"; a.textContent = "Open my map"; kids.push(a);
  } else {
    const b = el("button", { type: "button", class: "mk" }, ["Start a map here"]);
    b.addEventListener("click", () => startHere(c));
    kids.push(b);
  }
  const open = all.filter((m) => !m.stars.includes(key));
  if (open.length) {
    const sel = document.createElement("select"), first = document.createElement("option");
    sel.setAttribute("aria-label", "Add to map");
    first.value = ""; first.textContent = "Add to map…"; sel.appendChild(first);
    for (const m of open) { const o = document.createElement("option"); o.value = m.id; o.textContent = m.name; sel.appendChild(o); }
    sel.value = "";
    sel.addEventListener("change", () => { if (sel.value !== "") addHere(c, sel.value); });
    kids.push(" ", sel);
  }
  line.replaceChildren(...kids);
  const names = all.filter((m) => m.stars.includes(key)).map((m) => m.name);
  if (!names.length) { if (mine) mine.remove(); return; }
  if (!mine) { mine = el("p", { class: "small inmaps" }, []); line.after(mine); }
  mine.textContent = "In your maps: " + names.join(", ");
}
const paintAllMaps = () => { for (const c of cards) paintMaps(c); };
function startHere(c) {
  const r = startMap(storage, c.s, nowIso(), Array.from(c.name).slice(0, 60).join(""));
  paintAllMaps();
  sayCard(c, r.ok ? "Map started: " + r.map.name + "." : r.message, r.ok ? r.map.id : undefined);
}
function addHere(c, id) {
  const r = addStar(storage, id, c.s, nowIso());
  paintAllMaps();
  sayCard(c, r.ok ? "Added to " + r.map.name + "." : r.message, r.ok ? r.map.id : undefined);
}

/* ---- wiring ---- */
document.addEventListener("click", (e) => {
  const rm = e.target.closest("li.step > .line > button.rm");
  if (rm) {
    const c = byArt.get(rm.closest("article.card")), li = rm.closest("li.step"), st = c.steps.find((x) => x.li === li);
    const m = ORDER[(ORDER.indexOf(markOf(c, st)) + 1) % ORDER.length];
    const kept = saveMark(mkey(c.s, st.h), m); paint(c, st); refreshCard(c); refreshDesk();
    if (kept) live("Step " + st.key + ": " + NAME[m] + ".");
    return;
  }
  const nt = e.target.closest("button.nt");
  if (nt) {
    const c = byArt.get(nt.closest("article.card")), li = nt.closest("li.step"), slot = slotOf(c, li), open = slot.hidden;
    if (open && !panels.has(slot)) { readNotes(); mount(slot, c, li); }
    slot.hidden = !open; nt.setAttribute("aria-expanded", String(open));
    if (open) { const ta = slot.querySelector("textarea"); if (ta) ta.focus(); }
    return;
  }
  const inSlot = e.target.closest(".noteslot");
  if (inSlot) {                                                                       // after Save, Keep mine, Load the other or Delete
    refreshNotes(); refreshDesk();
    const panel = panels.get(inSlot), blk = e.target.closest(".note-block"), bl = panel && blk && panel.blocks.find((x) => x.root === blk);
    if (bl && e.target.closest(".note-save, .note-keep")) {                           // say so when the note is stored (the editor itself only speaks on a refusal)
      const st = bl.ed.state(), saved = st.mode === "clean" && st.noteId !== null && !st.dirty;
      bl.ok.textContent = saved ? "Saved in this browser." : "";
      if (saved) { live("Note saved."); setTimeout(() => { if (bl.ok.isConnected) bl.ok.textContent = ""; }, 4000); }
    }
    return;
  }
  const a = e.target.closest(".desk a");
  if (a) { e.preventDefault(); go(a.getAttribute("href").slice(1)); }
});
window.addEventListener("storage", () => {                                           // another tab of this page changed something
  loadMarks(); for (const c of cards) { for (const st of c.steps) paint(c, st); refreshCard(c); }
  paintAllMaps(); clearGoneStatus();
  readNotes();
  for (const [slot, panel] of panels) sync(slot, panel);
  refreshNotes(); refreshDesk();
});
document.addEventListener("keydown", (e) => {                                      // Escape closes an open note that has nothing unsaved
  if (e.key !== "Escape") return;
  const slot = e.target.closest && e.target.closest(".noteslot"), panel = slot && panels.get(slot);
  if (!panel || panel.blocks.some((x) => x.ed.state().dirty)) return;
  slot.hidden = true;
  const nt = chipOf(panel.c, panel.li);
  nt.setAttribute("aria-expanded", "false"); nt.focus();
});
loadMarks();
for (const c of cards) { for (const st of c.steps) paint(c, st); refreshCard(c); }
paintAllMaps();
refreshNotes(); refreshDesk();
