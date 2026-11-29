/* Page B, the number tag (Ariadne 40695 section 1, 40713 D): `{kind} {number}` on the face's role line and before the title in a statement card's heading, only with the maths-first words on and a
   numbered card. The kind word is the one the kind row's card_words names (the page's own word, so a translated edition says it in its language); else the role as written; else the number alone. */
import test from "node:test";
import assert from "node:assert/strict";
import { numberTag, makeRenderFace } from "../face.js";
import { makeFakeDoc } from "./fakedoc.mjs";

const WORDS = { lean_sources_show: "a", lean_sources_hide: "b", decl_number_tag: "{kind} {number}", reading_rests_on_heading: "c", reading_sources_heading: "d", file_notation_heading: "e",
  key_names_ours_text: "f", key_statement_ours_text: "g", key_file_summary_ours_text: "h", key_file_title_ours_text: "i", key_lean_sources_text: "j" };
const CARD_WORDS = { theorem: "decl_kind_theorem", lemma: "decl_kind_lemma" };
const strings = { ...WORDS, decl_kind_theorem: "Theorem", decl_kind_lemma: "Lemma", parts_n: "{n} parts", part_one: "1 part" };

test("the tag is the template with the kind row's word and the number", () => {
  assert.equal(numberTag(strings, CARD_WORDS, "theorem", undefined, "2.1"), "Theorem 2.1");
  assert.equal(numberTag(strings, CARD_WORDS, "lemma", "ignored role", "1.12"), "Lemma 1.12", "the kind row wins over the role");
});

test("a translated kind word is used as the page has it (the zh edition says it in its own language)", () => {
  const zh = { ...strings, decl_kind_theorem: "定理" };
  assert.equal(numberTag(zh, CARD_WORDS, "theorem", "theorem", "2.1"), "定理 2.1");
});

test("a kind with no row falls back to the role as written, then to the number alone", () => {
  assert.equal(numberTag(strings, CARD_WORDS, "def", "definition", "1.3"), "definition 1.3");
  assert.equal(numberTag(strings, CARD_WORDS, "def", undefined, "1.3"), "1.3");
  assert.equal(numberTag(strings, {}, "theorem", undefined, "1.3"), "1.3");
});

test("null without the maths-first words, without a number, or with a number that is not a non-empty string", () => {
  const plain = { ...strings }; for (const k of Object.keys(WORDS)) delete plain[k];
  assert.equal(numberTag(plain, CARD_WORDS, "theorem", undefined, "2.1"), null);
  assert.equal(numberTag(strings, CARD_WORDS, "theorem", undefined, undefined), null);
  assert.equal(numberTag(strings, CARD_WORDS, "theorem", undefined, ""), null);
  assert.equal(numberTag(strings, CARD_WORDS, "theorem", undefined, 2.1), null);
});

test("the words are filled as TEXT: a pattern in a kind word or a number never acts", () => {
  const odd = { ...strings, decl_kind_theorem: "T$&$1$`", decl_number_tag: "{kind}|{number}" };
  assert.equal(numberTag(odd, CARD_WORDS, "theorem", undefined, "2.1"), "T$&$1$`|2.1");
});

test("one pass: a kind word or role that holds {number} or {kind} is not filled again, and a repeated placeholder is filled each time", () => {
  assert.equal(numberTag({ ...strings, decl_kind_theorem: "T{number}" }, CARD_WORDS, "theorem", undefined, "2.1"), "T{number} 2.1");
  assert.equal(numberTag(strings, {}, "def", "R{kind}", "1.3"), "R{kind} 1.3");
  assert.equal(numberTag({ ...strings, decl_number_tag: "{kind} {kind} {number}" }, CARD_WORDS, "lemma", undefined, "3.4"), "Lemma Lemma 3.4");
});

test("a kind that is a prototype key of the plain object is not a row: the role, else the number alone; a null cardWords is fine", () => {
  for (const k of ["constructor", "__proto__", "toString", "hasOwnProperty"]) {
    assert.equal(numberTag(strings, CARD_WORDS, k, undefined, "1.1"), "1.1", k);
    assert.equal(numberTag(strings, CARD_WORDS, k, "role", "1.1"), "role 1.1", k);
  }
  assert.equal(numberTag(strings, null, "theorem", undefined, "1.1"), "1.1");
});

test("a template that puts the number first still works", () => {
  assert.equal(numberTag({ ...strings, decl_number_tag: "{number} {kind}" }, CARD_WORDS, "lemma", undefined, "3.4"), "3.4 Lemma");
});

const textOf = (n) => (n.nodeType === 3 ? n.textContent : (n.children || []).map(textOf).join(""));
const cls = (n) => (n.attrs && n.attrs.class) || "";
const face = (str, data, cw = CARD_WORDS) => {
  const doc = makeFakeDoc();
  globalThis.document = doc;
  try { return makeRenderFace(str, {}, {}, cw)({ id: "x", childCount: 0, data: { title: "T", state: "none", ...data } }); } finally { delete globalThis.document; }
};
const roleOf = (f) => f.children.filter((c) => cls(c) === "face-role").map(textOf);

test("the face's role line holds the tag in place of the role when the card is numbered and the words are on", () => {
  assert.deepEqual(roleOf(face(strings, { kind: "theorem", role: "theorem", number: "2.1" })), ["Theorem 2.1"]);
  assert.deepEqual(roleOf(face(strings, { kind: "theorem", number: "2.1" })), ["Theorem 2.1"], "a card with no role still gets the tag line");
});

test("the face is as it was without the words, without a number, and for a role-only card", () => {
  const plain = { ...strings }; for (const k of Object.keys(WORDS)) delete plain[k];
  assert.deepEqual(roleOf(face(plain, { kind: "theorem", role: "Theorem", number: "2.1" })), ["Theorem"], "words off: the role, no tag");
  assert.deepEqual(roleOf(face(plain, { kind: "theorem", number: "2.1" })), [], "words off and no role: no line");
  assert.deepEqual(roleOf(face(strings, { kind: "theorem", role: "Part" })), ["Part"], "words on, no number: the role");
  assert.deepEqual(roleOf(face(strings, { kind: "theorem" })), []);
});
