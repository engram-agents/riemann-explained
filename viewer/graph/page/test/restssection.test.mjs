/* Page B, the reading block (Ariadne 40822): the text's own "What it rests on" section is replaced by the structured list; splitRestsSection says where the section is, and answers null whenever
   drawing the replacement could drop prose (then the page draws the text whole and the list after it). */
import test from "node:test";
import assert from "node:assert/strict";
import { splitRestsSection } from "../statement.js";

const H = "What it rests on";
const T = (...lines) => lines.join("\n");

test("a section of bullets between two headings: the text above and the text from the next heading on", () => {
  const r = splitRestsSection(T("preface", "", "## What it rests on", "", "- a: b", "- c: d", "", "## What it states", "", "body"), H);
  assert.deepEqual(r, { before: "preface\n", after: "## What it states\n\nbody" });
});

test("the section may be the first thing and may run to the end of the text", () => {
  assert.deepEqual(splitRestsSection(T("## What it rests on", "- a: b"), H), { before: "", after: "" });
  assert.deepEqual(splitRestsSection(T("x", "## What it rests on", "- a: b", "", "- c: d", ""), H), { before: "x", after: "" });
});

test("trailing spaces after the heading are cut, as the builder cuts them; any other difference is not the heading", () => {
  assert.notEqual(splitRestsSection(T("## What it rests on   ", "- a: b"), H), null);
  assert.equal(splitRestsSection(T("## What it rests on and", "- a: b"), H), null);
  assert.equal(splitRestsSection(T("##  What it rests on", "- a: b"), H), null, "two spaces");
  assert.equal(splitRestsSection(T("### What it rests on", "- a: b"), H), null, "another level");
  assert.equal(splitRestsSection(T("## what it rests on", "- a: b"), H), null, "another case");
});

test("a line that is not a bullet (and not blank) inside the section: null, so no prose is ever eaten", () => {
  assert.equal(splitRestsSection(T("## What it rests on", "- a: b", "A sentence.", "- c: d"), H), null);
  assert.equal(splitRestsSection(T("## What it rests on", "  - indented: b"), H), null);
  assert.equal(splitRestsSection(T("## What it rests on", "-no space: b"), H), null);
});

test("CRLF line endings are read as line endings (the renderer reads them so)", () => {
  assert.deepEqual(splitRestsSection("x\r\n## What it rests on\r\n- a: b\r\n## Next\r\ny", H), { before: "x", after: "## Next\ny" });
});

test("an absent heading is null; so is an empty text", () => {
  assert.equal(splitRestsSection("just prose", H), null);
  assert.equal(splitRestsSection("", H), null);
});

test("the section ends at ANY heading line, whatever its level", () => {
  assert.deepEqual(splitRestsSection(T("## What it rests on", "- a: b", "# Top", "x"), H), { before: "", after: "# Top\nx" });
  assert.deepEqual(splitRestsSection(T("## What it rests on", "- a: b", "###### six", "x"), H), { before: "", after: "###### six\nx" });
});

test("the heading word is passed in, never named by the page", () => {
  assert.notEqual(splitRestsSection(T("## Was es voraussetzt", "- a: b"), "Was es voraussetzt"), null);
  assert.equal(splitRestsSection(T("## Was es voraussetzt", "- a: b"), H), null);
});
