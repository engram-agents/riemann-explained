/* Page B, piece 1: the maths-first words (Ariadne's word proposal and the settled list). The page-first rule: the page ACCEPTS a key before the builder writes it. It ACCEPTS eleven words as one all-or-none group and one optional word (in piece 1 it drew nothing from them; piece 3 draws the control and the card, see test_page_browser.py).
   The fixture is the made-up maths-first sample (fixtures/mathsfirst, the maths sample plus the words): its index carries the statement words and the eleven; `base()` takes them out; fixtures/maths carries none. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { DataError, validateIndex, MATHS_STRINGS, MATHS_OPTIONAL, STATEMENT_STRINGS, USES_LIBRARY_STRINGS, READING_STRINGS, CUE_STRINGS, READING_NONE, mathsWordsOn } from "../data.js";

const FIX = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures");
const fixture = () => JSON.parse(readFileSync(path.join(FIX, "mathsfirst", "index.json"), "utf8"));
const base = () => { const i = fixture(); for (const k of MATHS_STRINGS) delete i.strings[k]; return i; };      // the maths fixture holds the eleven words; the cases start without them
const WORDS = {
  lean_sources_show: "Show the Lean sources", lean_sources_hide: "Hide the Lean sources", decl_number_tag: "{kind} {number}", reading_rests_on_heading: "What it rests on",
  reading_sources_heading: "Sources", file_notation_heading: "Notation",
  key_names_ours_text: "Names are ours.", key_statement_ours_text: "Statements are ours.", key_file_summary_ours_text: "Summaries are ours.",
  key_file_title_ours_text: "Some titles are ours.", key_lean_sources_text: "Nothing is deleted.",
};
const withWords = (extra = {}) => { const i = base(); Object.assign(i.strings, WORDS, extra); return i; };
const refuses = (fn, code, mention) => assert.throws(fn, (e) => {
  assert.ok(e instanceof DataError, "not a DataError: " + e);
  assert.equal(e.code, code);
  if (mention !== undefined) assert.ok(e.reason.includes(mention), "the reason " + JSON.stringify(e.reason) + " does not name " + mention);
  return true;
});

test("the group is these eleven words, the optional one is file_summary_label, and the fixture index holds all eleven as made-up English", () => {
  assert.deepEqual([...MATHS_STRINGS], Object.keys(WORDS));
  assert.equal(MATHS_OPTIONAL, "file_summary_label");
  assert.equal(mathsWordsOn(base().strings), false);
  validateIndex(base());
  assert.equal(mathsWordsOn(fixture().strings), true);
  assert.deepEqual(MATHS_STRINGS.filter((k) => typeof fixture().strings[k] !== "string"), []);
  validateIndex(fixture());
  const plain = JSON.parse(readFileSync(path.join(FIX, "maths", "index.json"), "utf8"));
  assert.equal(mathsWordsOn(plain.strings), false, "fixtures/maths carries the data keys and none of the words");
});

test("the eleven words together validate, and the strings carry them as given", () => {
  const v = validateIndex(withWords());
  for (const k of MATHS_STRINGS) assert.equal(v.strings[k], WORDS[k]);
});

test("all-or-none: any one missing or empty beside the others is bad-maths-strings naming it", () => {
  for (const k of MATHS_STRINGS) {
    const a = withWords(); delete a.strings[k];
    refuses(() => validateIndex(a), "bad-maths-strings", k);
    const b = withWords(); b.strings[k] = "";
    refuses(() => validateIndex(b), "bad-maths-strings", k);
  }
});

test("one word alone is refused too (a partly written group does not load)", () => {
  const i = base(); i.strings.lean_sources_show = "Show the Lean sources";
  refuses(() => validateIndex(i), "bad-maths-strings", "lean_sources_hide");
});

test("decl_number_tag must hold {kind} and {number}", () => {
  refuses(() => validateIndex(withWords({ decl_number_tag: "{number}" })), "bad-maths-strings", "{kind}");
  refuses(() => validateIndex(withWords({ decl_number_tag: "{kind}" })), "bad-maths-strings", "{number}");
  validateIndex(withWords({ decl_number_tag: "{number} {kind}" }));
});

test("without the statement words every one of the eleven is an extra-string, named", () => {
  for (const k of MATHS_STRINGS) {
    const i = base();
    for (const o of [...STATEMENT_STRINGS, ...USES_LIBRARY_STRINGS, ...READING_STRINGS, ...CUE_STRINGS, READING_NONE]) delete i.strings[o];
    i.strings = { [k]: WORDS[k], ...i.strings };      // the first leftover key is then k itself (the kind words stay: the symbol rows may name them)
    refuses(() => validateIndex(i), "extra-string", k);
  }
});

test("file_summary_label is optional outside the group: absent, present, and empty (empty-string)", () => {
  validateIndex(withWords());
  const a = withWords({ file_summary_label: "In short" });
  assert.equal(validateIndex(a).strings.file_summary_label, "In short");
  const alone = base(); alone.strings.file_summary_label = "In short";
  validateIndex(alone);
  refuses(() => validateIndex(withWords({ file_summary_label: "" })), "empty-string", "file_summary_label");
});

test("a word the page does not know is still an extra-string beside the group", () => {
  refuses(() => validateIndex(withWords({ lean_sources_toggle: "x" })), "extra-string", "lean_sources_toggle");
});
