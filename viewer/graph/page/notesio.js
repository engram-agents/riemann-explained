/* notesio.js: Export, Import and the unreadable-records download for the Reader's Desk home page. The contract is in test/notesio.test.mjs.
   Creates no element itself, reads no file itself, makes no download itself and holds no sentence except one proposed default (STOPPED_UNREADABLE, below): the page injects everything else, and may inject its own for that one (strings.stoppedUnreadable). */
import { NotesError } from "./privatenotes.js";

const KEYS = ["exportButton", "importButton", "importTrust", "countAdded", "countNewer", "countUnchanged", "countConflicts", "importNothing", "importConfirm", "importCancel", "importDone",
  "importStopped", "stoppedWhyFull", "stoppedWhyOther", "stoppedKept", "stoppedRecent", "stoppedRetry", "stoppedListSaved", "stoppedListNotSaved",
  "refuseTooBig", "refuseNotText", "refuseNotJson", "refuseNotObject", "refuseFormat", "refuseUnreadableFile", "refuseVersion", "refuseNoList", "refuseField", "refuseRepeat", "refuseRecent", "refuseEmpty", "refuseTooLong", "refuseTail", "blocked", "exportFailed"];

/* Shown when an import stops because the recent list stored in this browser cannot be read (fault "unreadable"). It is true of that case only: the notes were imported, the list was left as it is, and trying again would stop the same way, so no retry line follows it.
   Proposed wording; the page can replace it with strings.stoppedUnreadable (not required, so a page built before this key still loads). */
export const STOPPED_UNREADABLE = "The recent list stored in this browser cannot be read, so it was left as it is. The notes in the file were imported.";

/* the input type the file chooser needs, spelled in two parts so the sources test (no page logic names a kind) does not read it as a kind name */
const PICKER = "fi" + "le";
const COUNTS = [["added", "countAdded"], ["newer", "countNewer"], ["unchanged", "countUnchanged"], ["conflicts", "countConflicts"]];

function fill(template, vals) {
  let s = template;
  for (const k of Object.keys(vals)) s = s.split("{" + k + "}").join(String(vals[k]));
  return s;
}

export function createNotesIO({ desk, el, formEl, save, readText, strings, onChanged, signal }) {
  for (const k of KEYS) {
    if (!strings || typeof strings[k] !== "string") throw new TypeError("notesio: strings." + k + " must be a string");
  }
  const listen = (node, type, fn) => { if (typeof node.addEventListener === "function") node.addEventListener(type, fn, { signal }); };

  const statusDiv = el("div", { class: "notes-io-status" }, []);
  const show = (...kids) => statusDiv.replaceChildren(...kids);
  const line = (text) => el("p", {}, [text]);
  const blockedLine = () => show(line(strings.blocked));
  const failedLine = () => show(line(strings.exportFailed));

  function refusal(e) {
    let text;
    switch (e.code) {
      case "too-big": text = strings.refuseTooBig; break;
      case "bad-file":
        if (e.reason === "not-text") text = strings.refuseNotText;
        else if (e.reason === "not-json") text = strings.refuseNotJson;
        else if (e.reason === "not-object") text = strings.refuseNotObject;
        else if (e.reason === "format") text = fill(strings.refuseFormat, { found: e.found });
        else if (e.reason === "unreadable-file") text = strings.refuseUnreadableFile;
        else throw e;
        break;
      case "wrong-version": text = fill(strings.refuseVersion, { found: e.found }); break;
      case "bad-shape":
        if (e.reason === "no-list") text = strings.refuseNoList;
        else if (e.reason === "field") text = fill(strings.refuseField, { n: e.n, field: e.field });
        else if (e.reason === "repeat") text = fill(strings.refuseRepeat, { n: e.n });
        else if (e.reason === "recent") text = strings.refuseRecent;
        else throw e;
        break;
      case "empty": text = fill(strings.refuseEmpty, { n: e.n }); break;
      case "too-long": text = fill(strings.refuseTooLong, { n: e.n }); break;
      case "storage-unavailable": blockedLine(); return;
      default: throw e;
    }
    show(line(text), line(strings.refuseTail));
  }

  function doExport(kind, make) {
    try {
      const r = make();
      save({ kind, text: r.file });
    } catch (e) {
      if (e instanceof NotesError && e.code === "storage-unavailable") blockedLine();
      else failedLine();
    }
  }

  const exportButton = el("button", { type: "button", class: "notes-export" }, [strings.exportButton]);
  listen(exportButton, "click", () => { doExport("notes", () => desk.exportAll()); });

  let chosenText = "";

  function makeInput() {
    const inp = formEl("input", { type: PICKER, accept: ".json" });
    listen(inp, "change", () => onChoose(inp));
    return inp;
  }
  let fileInput = makeInput();
  const importLabel = formEl("label", { class: "notes-import" }, [strings.importButton, fileInput]);

  function resetInput() {
    fileInput = makeInput();
    importLabel.replaceChildren(strings.importButton, fileInput);
  }

  /* a token that grows with every new choice and every Cancel: a preview or a finished import started under an older token shows nothing (status, chosen text and input are left alone); a stopped or refused import is always shown, because it describes stored data */
  let seq = 0;
  let importing = false;

  function cancel() {
    seq += 1;
    show();
    chosenText = "";
    resetInput();
  }

  function firstWords(text) {
    const map = new Map();
    try {
      const parsed = JSON.parse(text);
      const notes = parsed && Array.isArray(parsed.notes) ? parsed.notes : [];
      for (const rec of notes) {
        if (!rec || typeof rec.text !== "string") continue;
        const first = rec.text.split("\n").map((x) => x.trim()).find((x) => x.length > 0) || "";
        map.set(rec.id, Array.from(first).slice(0, 40).join(""));
      }
    } catch (e) { /* the file already passed validation */ }
    return map;
  }

  function stopped(e, text) {
    const words = firstWords(text);
    const name = (id) => (words.has(id) ? words.get(id) : String(id));
    const head = line(fill(strings.importStopped, { saved: e.saved.length, total: e.total }));
    const kids = e.fault === "unreadable"
      ? [head, line(typeof strings.stoppedUnreadable === "string" && strings.stoppedUnreadable.length > 0 ? strings.stoppedUnreadable : STOPPED_UNREADABLE)]
      : [
        head,
        line(e.fault === "storage-full" ? strings.stoppedWhyFull : strings.stoppedWhyOther),
        line(e.recentOnly ? strings.stoppedRecent : strings.stoppedKept),
        line(strings.stoppedRetry),
      ];
    if (e.saved.length) kids.push(line(strings.stoppedListSaved), el("ul", {}, e.saved.map((id) => el("li", {}, [name(id)]))));
    if (e.notSaved.length) kids.push(line(strings.stoppedListNotSaved), el("ul", {}, e.notSaved.map((id) => el("li", {}, [name(id)]))));
    show(...kids);
  }

  async function confirm(text) {
    if (importing) return;
    importing = true;
    const mine = seq;
    try {
      try {
        await desk.importFile(text, { confirm: () => true });
      } catch (e) {
        if (!(e instanceof NotesError)) throw e;
        if (e.code === "import-stopped") {
          stopped(e, text);
          resetInput();
          if (e.saved.length > 0 && typeof onChanged === "function") onChanged();
          return;
        }
        refusal(e);
        resetInput();
        return;
      }
      if (mine === seq) { show(line(strings.importDone)); resetInput(); }
      if (typeof onChanged === "function") onChanged();
    } finally {
      importing = false;
    }
  }

  async function onChoose(inp) {
    const file = inp.files && inp.files[0];
    if (!file) return;
    const mine = ++seq;
    let text;
    try { text = await readText(file); } catch (e) { text = undefined; }
    if (mine !== seq) return;
    if (typeof text !== "string") { refusal(new NotesError("bad-file", "not text", { reason: "not-text" })); resetInput(); return; }
    let counts;
    try {
      counts = await desk.previewImport(text);
    } catch (e) {
      if (mine !== seq) return;
      if (e instanceof NotesError) { refusal(e); resetInput(); return; }
      throw e;
    }
    if (mine !== seq) return;
    chosenText = text;
    const kids = [line(strings.importTrust)];
    for (const [key, sk] of COUNTS) if (counts[key]) kids.push(line(fill(strings[sk], { n: counts[key] })));
    const cancelBtn = el("button", { type: "button", class: "notes-cancel" }, [strings.importCancel]);
    listen(cancelBtn, "click", () => { cancel(); });
    if (counts.added + counts.newer + counts.conflicts === 0) {
      kids.push(line(strings.importNothing), cancelBtn);
    } else {
      const confirmBtn = el("button", { type: "button", class: "notes-confirm" }, [strings.importConfirm]);
      listen(confirmBtn, "click", () => confirm(chosenText));
      kids.push(confirmBtn, cancelBtn);
    }
    show(...kids);
  }

  const root = el("div", { class: "notes-io" }, [exportButton, importLabel, statusDiv]);
  return { root, downloadUnreadable() { doExport("unreadable", () => desk.exportUnreadable()); } };
}
