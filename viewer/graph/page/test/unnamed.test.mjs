/* Page B, an unnamed statement (issue 161; Ariadne's note section 9, Kepler 40841): a numbered statement with no name has the number tag as its title. The builder writes NO title for it: `title` is a non-empty
   string or ABSENT, absent only on a card that carries `number`, only on a map that holds the maths-first words, and a parent's entry and the step's own card must agree. Fixture: mathsfirst, edited here. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { DataError, validateIndex, validateStep, createData } from "../data.js";
import { makeRenderFace } from "../face.js";
import { makeFakeDoc } from "./fakedoc.mjs";

const FIX = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures");
const read = (dir, ...p) => JSON.parse(readFileSync(path.join(FIX, dir, ...p), "utf8"));
const clone = (o) => JSON.parse(JSON.stringify(o));
const refuses = (fn, code, mention) => assert.throws(fn, (e) => {
  assert.ok(e instanceof DataError, "not a DataError: " + e);
  assert.equal(e.code, code);
  if (mention !== undefined) assert.ok(e.reason.includes(mention), "the reason " + JSON.stringify(e.reason) + " does not name " + mention);
  return true;
});
const ctxOf = (dir) => { const v = validateIndex(read(dir, "index.json")); return { commit: v.commit, strings: v.strings, symbols: v.symbols, ids: v.ids }; };
/* fx-lem-b made unnamed in its own step and in the file's entry for it */
const unnamedFile = (dir = "mathsfirst") => { const s = read(dir, "step", "fx-stmt-file.json"); for (const c of s.children) if (c.id === "fx-lem-b") delete c.title; return s; };
const unnamedStep = (dir = "mathsfirst") => { const s = read(dir, "step", "fx-lem-b.json"); delete s.card.title; return s; };

test("an absent title on a numbered card of a map with the words loads: the title is the number tag, and the card says it is unnamed", () => {
  const v = validateStep(unnamedStep(), ctxOf("mathsfirst"));
  assert.equal(v.card.title, "Lemma 1.2");
  assert.equal(v.card.unnamed, true);
  const f = validateStep(unnamedFile(), ctxOf("mathsfirst"));
  const k = f.children.find((c) => c.id === "fx-lem-b");
  assert.equal(k.title, "Lemma 1.2");
  assert.equal(k.unnamed, true);
  assert.equal(f.children.find((c) => c.id === "fx-thm-a").unnamed, undefined, "a named statement carries no flag");
});

test("an absent title without a number is bad-title, whatever the map", () => {
  const s = unnamedStep(); delete s.card.number;
  refuses(() => validateStep(s, ctxOf("mathsfirst")), "bad-title");
});

test("an absent title on a map WITHOUT the maths-first words is bad-title (the maths fixture holds the keys and no words)", () => {
  refuses(() => validateStep(unnamedStep("maths"), ctxOf("maths")), "bad-title");
});

test("an EMPTY title is refused as it always was; a non-string title too", () => {
  for (const bad of ["", null, 7, ["x"]]) {
    const s = read("mathsfirst", "step", "fx-lem-b.json"); s.card.title = bad;
    refuses(() => validateStep(s, ctxOf("mathsfirst")), "bad-title");
  }
});

test("a named statement is unchanged: its title as given, no flag", () => {
  const v = validateStep(read("mathsfirst", "step", "fx-lem-b.json"), ctxOf("mathsfirst"));
  assert.equal(v.card.title, "`baz`");
  assert.equal(v.card.unnamed, undefined);
});

test("createData: a parent's entry and the step's own card must agree about being named, in either load order", async () => {
  const mk = (editFile, editStep) => createData(async (address) => {
    let raw = address === "index.json" ? read("mathsfirst", "index.json") : read("mathsfirst", address.replace(/\.json$/, "") + ".json");
    if (address === "step/fx-stmt-file.json" && editFile) raw = unnamedFile();
    if (address === "step/fx-lem-b.json" && editStep) raw = unnamedStep();
    return { ok: true, status: 200, json: async () => clone(raw) };
  });
  // the file's entry says unnamed, the step's own card names it
  const a = mk(true, false);
  await a.loadChildren("fx-stmt-file");
  await assert.rejects(a.loadStep("fx-lem-b"), (e) => e instanceof DataError && e.code === "bad-title");
  // the other way round
  const b = mk(false, true);
  await b.loadStep("fx-lem-b");
  await assert.rejects(b.loadChildren("fx-stmt-file"), (e) => e instanceof DataError && e.code === "bad-title");
  // both agree: fine, and the engine's data says unnamed
  const c = mk(true, true);
  const kids = await c.loadChildren("fx-stmt-file");
  await c.loadStep("fx-lem-b");
  const k = kids.find((x) => x.id === "fx-lem-b");
  assert.equal(k.data.title, "Lemma 1.2");
  assert.equal(k.data.unnamed, true);
  assert.equal(c.meta("fx-lem-b").unnamed, true);
});

const textOf = (n) => (n.nodeType === 3 ? n.textContent : (n.children || []).map(textOf).join(""));
const cls = (n) => (n.attrs && n.attrs.class) || "";
test("the face of an unnamed statement says the tag once, as its title, with no role line; a named one keeps tag and title", () => {
  const v = validateIndex(read("mathsfirst", "index.json"));
  const doc = makeFakeDoc(); globalThis.document = doc;
  try {
    const face = makeRenderFace(v.strings, v.symbols.countWords, v.symbols.childCountWords, v.symbols.cardWords);
    const un = face({ id: "x", childCount: 0, data: { title: "Lemma 1.2", kind: "lemma", state: "none", number: "1.2", unnamed: true } });
    assert.deepEqual(un.children.map(cls), ["face-title"]);
    assert.equal(textOf(un.children[0]), "Lemma 1.2");
    const named = face({ id: "y", childCount: 0, data: { title: "`baz`", kind: "lemma", state: "none", number: "1.2" } });
    assert.deepEqual(named.children.map(cls), ["face-role", "face-title"]);
    assert.equal(textOf(named.children[0]), "Lemma 1.2");
  } finally { delete globalThis.document; }
});
