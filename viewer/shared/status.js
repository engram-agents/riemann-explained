/* ---- a reading's status: one rule, built into both the reading page and Home ----
   Read from the step marks alone. A reading with no mark on a current step and none on a revised one is not started
   (st null). Otherwise: objected if any current step is, else not sure if any is, else followed if every current step
   is, else in progress. A whole-result mark ("<statement>|node") is not read here: it counts only while a result has
   no reading. */
const WORD = { follow: "Followed", question: "Not sure", object: "Objected", progress: "In progress" };
/* marks: the marks record as an object; statement: a reading's statement; hashes: the text hashes of ALL its current
   steps, nested ones included. Gives the status, the count of current steps by mark (n: of all of them) and the count
   of marks on revised steps (orphans.js). */
function readingStatus(marks, statement, hashes) {
  const steps = { follow: 0, question: 0, object: 0, n: hashes.length };
  for (const h of hashes) { const m = marks[statement + "|" + h.slice(0, 12)]; if (ORPHAN_VALUES.includes(m)) steps[m] += 1; }
  const revised = orphanedMarks(marks, statement, hashes);
  const st = steps.follow + steps.question + steps.object + revised === 0 ? null : steps.object ? "object" : steps.question ? "question" : steps.follow === steps.n ? "follow" : "progress";
  return { st, steps, revised };
}
