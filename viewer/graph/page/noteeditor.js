/* noteeditor.js: the editor for ONE note slot of the Reader's Desk. The contract is the header of test/noteeditor.test.mjs.
   It creates no element and touches no storage itself: the page injects the desk, the element factories and every sentence.
   Note text enters the page only through the injected setValue on the textarea, never as a text node or a message. */
import { MAX_NOTE_CHARS, NotesError } from "./privatenotes.js";

const KEYS = ["save", "keepMine", "loadOther", "changedElsewhere", "overLimit", "notSaved", "blocked", "empty", "unreadableAtOpen", "saved", "deleteButton", "deleteConfirm", "deleteFailed"];

export function createNoteEditor(opts = {}) {
  const { desk, el, formEl, setValue, strings, anchor, confirm, signal } = opts;   // signal: the page's shared teardown signal (optional)
  if (!strings || typeof strings !== "object" || KEYS.some((k) => typeof strings[k] !== "string")) {
    throw new TypeError("strings must hold a string for each of: " + KEYS.join(", "));
  }

  let mode = "clean";            // clean | dirty | conflict | error | blocked | unreadable
  let noteId = null;
  let loadedText = "";           // the text of the last record this editor loaded or saved
  let loadedUpdated = null;      // that record's updated value: the guard for the next write
  let draft = "";                // what the textarea holds now
  let message = "";              // the injected sentence shown for the mode ("" = none)
  let textarea = null;

  /* Open: read the slot. A desk that cannot read (or has no storage) blocks the editor. An unreadable stored note opens read-only (never shown as empty, never written over). A new slot is probed with a read of an id nothing uses. */
  try {
    if (typeof opts.noteId === "string") {
      const s = desk.noteState(opts.noteId);
      if (s.state === "ok") { noteId = s.note.id; loadedText = s.note.text; loadedUpdated = s.note.updated; draft = s.note.text; }
      else if (s.state === "unreadable") { mode = "unreadable"; message = strings.unreadableAtOpen; noteId = opts.noteId; }
    } else desk.getNote("0");
  } catch (e) {
    if (!(e instanceof NotesError)) throw e;
    mode = "blocked"; message = strings.blocked;
  }

  const msgSlot = el("div", { class: "note-msg-slot", role: "status" }, []);
  const btnSlot = el("div", { class: "note-buttons" }, []);
  const actions = el("div", { class: "note-actions" }, [msgSlot, btnSlot]);
  const kids = [];
  if (mode !== "blocked" && mode !== "unreadable") {
    textarea = formEl("textarea", { class: "note-text", rows: "6" });
    setValue(textarea, draft);
    // a real textarea reports typing through its input event; the test fake has no listeners
    if (typeof textarea.addEventListener === "function") textarea.addEventListener("input", () => edit(textarea.value), { signal });
    kids.push(textarea);
  }
  kids.push(actions);
  const root = el("div", { class: "note-editor" }, kids);

  // wire a button's click to its handler on the shared teardown signal (the test fake has no listeners)
  const wire = (btn, handler) => {
    if (typeof btn.addEventListener === "function") btn.addEventListener("click", handler, { signal });
    return btn;
  };

  let deleteArmed = false;       // the first press asked; the second deletes
  let deleteBtn = null;
  const deletePresent = () => noteId !== null && (mode === "clean" || mode === "dirty" || mode === "error");
  // put the Delete text back, in place (the same element, so keyboard focus stays)
  const setDeleteText = (t) => {
    // the label is swapped inside the same button element (el makes the text node), so keyboard focus stays
    if (deleteBtn) deleteBtn.replaceChildren(el("span", {}, [t]));
  };
  const disarm = () => {
    if (!deleteArmed) return;
    deleteArmed = false;
    setDeleteText(strings.deleteButton);
  };
  let saveBtn = null;            // one Save element for the editor's life: a new slot's first save must not replace it
  let renderedSig = null;        // the SHAPE of the buttons slot; rebuilding it on every keystroke would drop button focus
  let renderedMsg = null;        // what the message slot shows now
  const shapeSig = () => JSON.stringify([mode === "blocked" || mode === "unreadable", mode === "conflict", deletePresent()]);
  function render() {
    if (renderedMsg !== message) {
      renderedMsg = message;
      msgSlot.replaceChildren(...(message ? [el("p", { class: "note-msg" }, [message])] : []));
    }
    if (renderedSig === shapeSig()) return;
    renderedSig = shapeSig();
    const parts = [];
    deleteBtn = null;
    if (mode !== "blocked" && mode !== "unreadable") {
      if (!saveBtn) saveBtn = wire(el("button", { type: "button", class: "note-save" }, [strings.save]), () => save());
      parts.push(saveBtn);
    }
    if (deletePresent()) {
      deleteBtn = wire(el("button", { type: "button", class: "note-delete" }, [deleteArmed ? strings.deleteConfirm : strings.deleteButton]), () => deleteNote());
      parts.push(deleteBtn);
    }
    if (mode === "conflict") {
      parts.push(wire(el("button", { type: "button", class: "note-keep" }, [strings.keepMine]), () => keepMine()));
      // loadOther() handles NotesError itself; an error thrown by the page's confirm is left to surface, not swallowed
      parts.push(wire(el("button", { type: "button", class: "note-load" }, [strings.loadOther]), () => { void loadOther(); }));
    }
    btnSlot.replaceChildren(...parts);
  }
  render();

  const dirty = () => draft !== loadedText;
  const state = () => ({ mode, noteId, dirty: dirty() });
  let savedToken = 0;            // bumped by every show(); a saved line's timer clears it only if the token is unchanged
  const show = (m, msg) => {
    mode = m; message = msg; savedToken++;
    render();
  };
  // after a verified save: show the saved line, and ask the page's timer (if any) to clear that same line later
  const showSaved = () => {
    show("clean", strings.saved);
    if (typeof opts.later !== "function") return;
    const token = savedToken;
    opts.later(() => { if (message === strings.saved && savedToken === token) show("clean", ""); }, 4000);
  };
  // a write is claimed only after the stored note reads back as ok with the saved text; null = it did not store
  const verified = (rec, text) => {
    const s = desk.noteState(rec.id);
    return s.state === "ok" && s.note.text === text ? rec : null;
  };
  const fail = (e) => {
    if (!(e instanceof NotesError)) throw e;
    if (e.code === "changed" || e.code === "no-such-note") { show("conflict", strings.changedElsewhere); return false; }
    show("error", strings.notSaved); return false;
  };
  const adopt = (rec) => { noteId = rec.id; loadedText = rec.text; loadedUpdated = rec.updated; };
  const put = (text, existing) => (existing ? desk.updateNote(noteId, text, { ifUpdated: loadedUpdated }) : desk.addNote(anchor, text));

  function edit(value) {
    disarm();
    if (mode === "blocked" || mode === "unreadable") return;
    draft = String(value);
    setValue(textarea, draft);
    // a conflict stays a conflict until the writer chooses; any other mode follows the text
    if (mode !== "conflict") show(dirty() ? "dirty" : "clean", "");
  }

  function save() {
    disarm();
    if (mode === "blocked" || mode === "unreadable") return false;
    // unchanged and stored: nothing to write (not in conflict, where the stored copy is no longer the one loaded)
    if (mode !== "conflict" && noteId !== null && !dirty()) return true;
    if (draft.trim() === "") { show("error", strings.empty); return false; }
    if (Array.from(draft).length > MAX_NOTE_CHARS) { show("error", strings.overLimit); return false; }
    try {
      const rec = verified(put(draft, noteId !== null), draft);
      if (!rec) { show("error", strings.notSaved); return false; }
      adopt(rec);
    } catch (e) { return fail(e); }
    showSaved();
    return true;
  }

  function onStorage() {
    disarm();
    if (mode === "blocked" || mode === "unreadable") return;
    if (mode === "clean") {
      if (noteId === null) return;
      try {
        const rec = desk.getNote(noteId);
        if (rec) adopt(rec); else { noteId = null; loadedText = ""; loadedUpdated = null; }
      } catch (e) { fail(e); return; }
      draft = loadedText; setValue(textarea, draft); show("clean", "");
      return;
    }
    // dirty, conflict or error: storage fires for any key, so only a change to THIS slot's note is a conflict
    let elsewhere = false;
    if (noteId !== null) {
      try {
        const rec = desk.getNote(noteId);
        elsewhere = !rec || rec.updated !== loadedUpdated;
      } catch (e) { fail(e); return; }
    }
    if (elsewhere) show("conflict", strings.changedElsewhere);   // keep the draft, write nothing
  }

  function keepMine() {
    disarm();
    if (mode !== "conflict") return false;
    if (draft.trim() === "") { show("error", strings.empty); return false; }
    if (Array.from(draft).length > MAX_NOTE_CHARS) { show("error", strings.overLimit); return false; }
    try {
      // take the other tab's updated value as the guard, or add the note again if it is gone
      const cur = noteId === null ? null : desk.getNote(noteId);
      if (cur) loadedUpdated = cur.updated; else noteId = null;
      const rec = verified(put(draft, noteId !== null), draft);
      if (!rec) { show("error", strings.notSaved); return false; }
      adopt(rec);
    } catch (e) { return fail(e); }
    showSaved();
    return true;
  }

  let loadPending = false;
  async function loadOther() {
    disarm();
    if (mode !== "conflict" || loadPending) return false;
    loadPending = true;
    let ok = false;
    try {
      // the confirm may be async: remember what was on screen, and discard only if it is still exactly that
      const askedDraft = draft;
      ok = typeof confirm === "function" ? (await confirm()) === true : false;
      if (mode !== "conflict" || draft !== askedDraft) return false;
    } finally { loadPending = false; }
    if (!ok) return false;
    try {
      const rec = noteId === null ? null : desk.getNote(noteId);
      if (rec) adopt(rec); else { noteId = null; loadedText = ""; loadedUpdated = null; }
    } catch (e) { fail(e); return false; }
    draft = loadedText; setValue(textarea, draft); show("clean", "");
    return true;
  }

  // Delete asks once: the first press arms (text changes in place), the second deletes and reads back that the note is gone
  function deleteNote() {
    if (!deletePresent()) return false;
    if (!deleteArmed) {
      deleteArmed = true;
      setDeleteText(strings.deleteConfirm);
      return false;
    }
    disarm();
    let gone = false;
    try {
      const cur = desk.getNote(noteId);   // changed elsewhere since this editor loaded it: do not delete
      if (cur && cur.updated !== loadedUpdated) { show("conflict", strings.changedElsewhere); return false; }
      desk.deleteNote(noteId);   // false = already gone: the read-back decides
      gone = desk.noteState(noteId).state === "none";
    } catch (e) {
      if (!(e instanceof NotesError)) throw e;
    }
    if (!gone) { show("error", strings.deleteFailed); return false; }
    noteId = null; loadedText = ""; loadedUpdated = null; draft = "";
    setValue(textarea, "");
    show("clean", "");
    if (typeof opts.onDeleted === "function") opts.onDeleted();
    return true;
  }

  function cancelDelete() { disarm(); }

  return { root, state, edit, save, onStorage, keepMine, loadOther, cancelDelete };
}
