/* noteshome.js: the READ-ONLY half of the Reader's Desk home page, /review/notes/. The contract is the header of test/noteshome.test.mjs.
   It creates no element itself and holds no sentence: the page injects the desk, el, makeLink, the view and every sentence.
   Every value from storage reaches the page only as a plain string child of the injected el (a text node). */
import { placeNotes, placeAnchor, NotesError } from "./privatenotes.js";

const KEYS = ["storageLine", "stoppedHeading", "stoppedNone", "recentHeading", "recentNone", "notesHeading", "notesNone", "goneHeading", "importedCopy",
  "slotStatement", "slotStep", "markAmbiguous", "markSuggested", "markStepGone", "unreadableLine", "downloadUnreadable", "blocked", "noIndex"];
const FIRST_LINE_MAX = 80;

export function createNotesHome(opts = {}) {
  const { desk, el, makeLink, view, strings, onDownloadUnreadable, signal } = opts;
  if (!strings || typeof strings !== "object" || KEYS.some((k) => typeof strings[k] !== "string")) {
    throw new TypeError("strings must hold a string for each of: " + KEYS.join(", "));
  }

  const label = (id) => (view && typeof view.label === "function" ? String(view.label(id)) : String(id));
  const firstLine = (text) => {
    const s = String(text);
    const cut = s.search(/[\r\n]/);
    return Array.from(cut === -1 ? s : s.slice(0, cut)).slice(0, FIRST_LINE_MAX).join("");
  };
  const isBadView = (e) => e instanceof NotesError && e.code === "bad-view";
  const MARKS = { ambiguous: strings.markAmbiguous, suggested: strings.markSuggested, "step-gone": strings.markStepGone };

  const root = el("div", { class: "notes-root" }, []);
  const storageLine = () => el("p", { class: "notes-storage" }, [strings.storageLine]);
  const section = (heading, kids) => el("div", { class: "notes-section" }, [el("h2", {}, [heading]), ...kids]);

  function stoppedSection(stopped) {
    if (!stopped) return section(strings.stoppedHeading, [el("p", {}, [strings.stoppedNone])]);
    let placed = null;
    try { placed = placeAnchor(stopped, view); } catch (e) { if (!isBadView(e)) throw e; }
    // no usable index (bad-view): the statement link alone; a statement no longer on the map: the same
    if (!placed || placed.gone) return section(strings.stoppedHeading, [el("p", {}, [makeLink(stopped.statement, label(stopped.statement))])]);
    if (!placed.mark && placed.slot.kind === "step") {
      return section(strings.stoppedHeading, [el("p", {}, [makeLink(placed.slot.key, label(placed.statement) + " " + strings.slotStep + " " + placed.slot.key)])]);
    }
    return section(strings.stoppedHeading, [el("p", {}, [makeLink(placed.statement, label(placed.statement))])]);
  }

  function recentSection(recent) {
    if (!recent.length) return section(strings.recentHeading, [el("p", {}, [strings.recentNone])]);
    return section(strings.recentHeading, [el("ul", {}, recent.map((r) => el("li", {}, [makeLink(r.statement, label(r.statement))])))]);
  }

  function noteItem(p) {
    const line = firstLine(p.note.text);
    const kids = [line, " "];
    kids.push(el("span", {}, [p.slot.kind === "step" ? strings.slotStep + " " + p.slot.key : strings.slotStatement]));
    if (p.note.copy_of) kids.push(" ", el("span", {}, [strings.importedCopy]));
    if (p.mark && MARKS[p.mark]) kids.push(" ", el("span", {}, [MARKS[p.mark]]));
    kids.push(" ", makeLink(p.slot.kind === "step" ? p.slot.key : p.statement, p.slot.kind === "step" ? label(p.statement) + " " + strings.slotStep + " " + p.slot.key : label(p.statement)));
    return el("li", {}, kids);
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
      kids.push(el("div", { class: "notes-gone" }, [el("h3", {}, [strings.goneHeading]),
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
      root.replaceChildren(storageLine(), el("p", {}, [strings.blocked]));
      return;
    }
    const kids = [storageLine(), stoppedSection(data.stopped), recentSection(data.recent), notesSection(data.notes)];
    if (data.unreadable > 0) {
      const btn = el("button", { type: "button", class: "notes-download-unreadable" }, [strings.downloadUnreadable]);
      if (typeof btn.addEventListener === "function" && typeof onDownloadUnreadable === "function") btn.addEventListener("click", () => onDownloadUnreadable(), { signal });
      kids.push(el("p", {}, [strings.unreadableLine + " " + String(data.unreadable)]), btn);
    }
    root.replaceChildren(...kids);
  }

  refresh();
  return { root, refresh };
}
