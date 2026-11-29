/* noteshome.js: the READ-ONLY half of the Reader's Desk home page, /review/notes/. The contract is the header of test/noteshome.test.mjs.
   It creates no element itself and holds no sentence: the page injects the desk, el, makeLink, the view and every sentence.
   Every value from storage reaches the page only as a plain string child of the injected el (a text node). */
import { placeNotes, placeAnchor, NotesError } from "./privatenotes.js";

const KEYS = ["storageLine", "storageWarning", "stoppedHeading", "stoppedNone", "recentHeading", "recentNone", "notesHeading", "notesNone", "goneHeading", "goneLine", "importedCopy",
  "slotStatement", "slotStep", "markAmbiguous", "markSuggested", "markStepGone", "headUnreadable", "unreadableLine", "unreadableLineOne", "downloadUnreadable", "blocked", "noIndex", "rowOpen"];
const FIRST_LINE_MAX = 80;

export function createNotesHome(opts = {}) {
  const { desk, el, makeLink, view, strings, onDownloadUnreadable, signal } = opts;
  if (!strings || typeof strings !== "object" || KEYS.some((k) => typeof strings[k] !== "string")) {
    throw new TypeError("strings must hold a string for each of: " + KEYS.join(", "));
  }

  const fill = (template, token, value) => template.split("{" + token + "}").join(String(value));
  const onMap = new Set(view && Array.isArray(view.statements) ? view.statements : []);
  const label = (id) => {
    const l = view && typeof view.label === "function" ? view.label(id) : undefined;
    return typeof l === "string" && l !== "" ? l : String(id);
  };
  // a statement id from storage becomes a link only when it is on the map; otherwise its label is a plain string child
  const linkOrLabel = (id, hash) => (onMap.has(id) ? makeLink(id, label(id), hash) : label(id));
  const firstLine = (text) => {
    const first = String(text).split(/\r\n|\n|\r/).map((l) => l.trim()).find((l) => l !== "") || "";
    return Array.from(first).slice(0, FIRST_LINE_MAX).join("");
  };
  const isBadView = (e) => e instanceof NotesError && e.code === "bad-view";

  const root = el("div", { class: "notes-root" }, []);
  const storageLine = () => el("p", { class: "notes-storage" }, [strings.storageLine]);
  const warning = () => el("p", { class: "notes-warning" }, [strings.storageWarning]);
  const section = (heading, kids) => el("div", { class: "notes-section" }, [el("h2", {}, [heading]), ...kids]);

  function stoppedSection(stopped) {
    if (!stopped) return section(strings.stoppedHeading, [el("p", {}, [strings.stoppedNone])]);
    let placed = null;
    try { placed = placeAnchor(stopped, view); } catch (e) { if (!isBadView(e)) throw e; }
    // no usable index (bad-view) or a statement no longer on the map: the same rule, a link only for an id on the map
    if (!placed || placed.gone) return section(strings.stoppedHeading, [el("p", {}, [linkOrLabel(stopped.statement)])]);
    if (!placed.mark && placed.slot.kind === "step") {
      return section(strings.stoppedHeading, [el("p", {}, [makeLink(placed.statement, label(placed.statement) + " " + fill(strings.slotStep, "key", placed.slot.key), stopped.step.text_sha256)])]);
    }
    return section(strings.stoppedHeading, [el("p", {}, [linkOrLabel(placed.statement, stopped.step ? stopped.step.text_sha256 : undefined)])]);
  }

  function recentSection(recent) {
    if (!recent.length) return section(strings.recentHeading, [el("p", {}, [strings.recentNone])]);
    return section(strings.recentHeading, [el("ul", {}, recent.map((r) => el("li", {}, [linkOrLabel(r.statement)])))]);
  }

  function noteItem(p) {
    // the row: the first line ALONE, a quiet meta line (the slot, then the imported-copy word, then the mark, each in its own span), then the link, labelled by strings.rowOpen
    const meta = [el("span", {}, [p.slot.kind === "step" ? fill(strings.slotStep, "key", p.slot.key) : strings.slotStatement])];
    if (p.note.copy_of) meta.push(el("span", {}, [strings.importedCopy]));
    const mark = p.mark === "ambiguous" ? strings.markAmbiguous : p.mark === "suggested" ? fill(strings.markSuggested, "key", p.suggestedKey) : p.mark === "step-gone" ? strings.markStepGone : null;
    if (mark !== null) meta.push(el("span", {}, [mark]));
    // the stored step hash goes along whenever the note has a step anchor, marked or not: the map says what a hash that matches none or several means (Kepler 42042); a statement note sends none. A step KEY is never passed.
    const hash = p.note.anchor.step ? p.note.anchor.step.text_sha256 : undefined;
    return el("li", {}, [el("p", { class: "note-first" }, [firstLine(p.note.text)]), el("p", { class: "note-meta" }, meta), makeLink(p.statement, strings.rowOpen, hash)]);
  }

  function notesSection(notes) {
    let res;
    try { res = placeNotes(notes, view); } catch (e) {
      if (!isBadView(e)) throw e;
      return section(strings.notesHeading, [el("p", {}, [strings.noIndex])]);
    }
    if (!res.placed.length && !res.gone.length) return section(strings.notesHeading, [el("p", {}, [strings.notesNone])]);
    const kids = [];
    const groups = [];   // consecutive placed notes of one statement, in the order placeNotes returned them
    for (const p of res.placed) {
      const last = groups[groups.length - 1];
      if (last && last.statement === p.statement) last.items.push(noteItem(p));
      else groups.push({ statement: p.statement, items: [noteItem(p)] });
    }
    for (const g of groups) kids.push(el("div", { class: "notes-group" }, [el("h3", {}, [label(g.statement)]), el("ul", {}, g.items)]));
    if (res.gone.length) {
      kids.push(el("div", { class: "notes-gone" }, [el("h3", {}, [strings.goneHeading]), el("p", {}, [strings.goneLine]),
        el("ul", {}, res.gone.map((g) => el("li", {}, [firstLine(g.note.text)])))]));
    }
    return section(strings.notesHeading, kids);
  }

  function refresh() {
    let data;
    try {
      const listed = desk.listNotes();
      data = { notes: listed.notes, unreadable: listed.unreadable, stopped: desk.stopped(), recent: desk.recent() };
    } catch (e) {
      if (!(e instanceof NotesError)) throw e;
      root.replaceChildren(storageLine(), warning(), el("p", {}, [strings.blocked]));
      return;
    }
    const kids = [storageLine(), warning(), stoppedSection(data.stopped), recentSection(data.recent), notesSection(data.notes)];
    if (data.unreadable > 0) {
      const btn = el("button", { type: "button", class: "notes-download-unreadable" }, [strings.downloadUnreadable]);
      if (typeof btn.addEventListener === "function" && typeof onDownloadUnreadable === "function") btn.addEventListener("click", () => onDownloadUnreadable(), { signal });
      const line = data.unreadable === 1 ? strings.unreadableLineOne : fill(strings.unreadableLine, "n", data.unreadable);
      kids.push(el("div", { class: "notes-unreadable" }, [el("h3", {}, [strings.headUnreadable]), el("p", {}, [line]), btn]));
    }
    root.replaceChildren(...kids);
  }

  refresh();
  return { root, refresh };
}
