/* privatenotes.js: STUB. The contract tests (test/privatenotes.test.mjs) were written first and fail against this file on purpose.
   The implementation replaces this stub. */
export const MAX_NOTE_CHARS = 0;
export const MAX_IMPORT_BYTES = 0;
export const FORMAT = "";
export const FORMAT_VERSION = 0;
export const NOTE_PREFIX = "";
export const RECENT_KEY = "";
export const STOPPED_KEY = "";
export const RECENT_MAX = 0;
export class NotesError extends Error {}
const no = () => { throw new Error("not implemented"); };
export function createDesk() { return { addNote: no, updateNote: no, getNote: no, deleteNote: no, listNotes: no, markOpened: no, recent: no, setStopped: no, stopped: no, attachNote: no, exportAll: no, previewImport: no, importFile: no }; }
export function placeNotes() { return no(); }
export function placeAnchor() { return no(); }
export function readingDigest() { return no(); }
export function stepTextHash() { return no(); }
export function stepAnchor() { return no(); }
export function firstWords() { return no(); }
export function browserStorage() { return no(); }
