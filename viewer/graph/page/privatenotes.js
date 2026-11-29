/* privatenotes.js: STUB. The contract tests (test/privatenotes.test.mjs) were written first and fail against this file on purpose.
   The implementation replaces this stub. */
export const MAX_NOTE_CHARS = 0;
export const FORMAT = "";
export const FORMAT_VERSION = 0;
export class NotesError extends Error {}
const no = () => { throw new Error("not implemented"); };
export function createNotes() { return { save: no, read: no, remove: no, list: no, exportAll: no, importFile: no }; }
export function browserStorage() { return no(); }
