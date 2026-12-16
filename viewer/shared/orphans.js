/* ---- revised steps: one copy, built into both the reading page and Home ----
   A step's mark is kept under "<statement>|<first 12 hex of the step text's sha256>", so after a step is rewritten
   the old mark matches no step. Such an ORPHANED mark is only counted and reported: it is never deleted, rewritten
   or moved, and which new step replaced which old one is not guessed. */
const ORPHAN_SUFFIX = /^[0-9a-f]{12}$/;
const ORPHAN_VALUES = ["follow", "question", "object"];
/* marks: the marks record as an object; statement: a reading's statement; hashes: the text hashes of ALL its current
   steps, nested ones included. A whole-result mark ("<statement>|node") has no hash for a suffix and is never one. */
function orphanedMarks(marks, statement, hashes) {
  const current = new Set(hashes.map((h) => h.slice(0, 12)));
  let n = 0;
  for (const [k, v] of Object.entries(marks)) {
    const at = k.lastIndexOf("|"), suffix = k.slice(at + 1);
    if (at >= 0 && k.slice(0, at) === statement && ORPHAN_SUFFIX.test(suffix) && ORPHAN_VALUES.includes(v) && !current.has(suffix)) n += 1;
  }
  return n;
}
const revisedLine = (n) => (n === 1 ? "1 of your marks is on a step that has been revised since." : n + " of your marks are on steps that have been revised since.") + " Read the new steps to mark them again.";
/* A note whose step cannot be found. "Revised" is true only for an English anchor on a statement that has a reading
   here. A statement with no reading, and a step in another language, are not found for other reasons. */
const NOTE_REVISED = "The step this note was about has been revised.";
const NOTE_GONE = "the step this note was on is no longer in the reading";
const lostNoteWords = (hasReading, lang) => (hasReading && lang === "en" ? NOTE_REVISED : NOTE_GONE);
