/* dom.js makeFormEl: the page's SECOND, tiny element factory, for exactly the three form elements the Reader's Desk needs (textarea for a note, a file input for Import, a label that wraps it).
   Written BEFORE the code (contract-first). Rulings: Kepler 41725 (design), Ariadne 41734 (design owner: "keep it out of el()"), Zephyr 41730 (security: the factory is CLOSED).
   The page's one element creator `el` is NOT changed: TAGS stays exactly as it is (dom.test.mjs pins it), and `el` still refuses all three.
   CONTRACT
     F1  makeFormEl(doc) -> formEl(tag, attrs, children): tag is exactly "textarea", "input" or "label" (case-sensitive); any other tag, a non-string or an upper-case spelling THROWS (TypeError, /tag/).
     F2  the factory is CLOSED. textarea takes ONLY: class (tokens as el's rule), rows and maxlength (each 1-5 decimal digits), aria-label and aria-describedby (the only aria names). input takes ONLY: type (exactly "file",
         REQUIRED), accept (exactly ".json", optional), class. label takes ONLY class and WRAPS its control (no `for`, no id: nothing enters the page's id space). Anything else THROWS (TypeError, /attribute/): value,
         placeholder, name, id, for, data-id, role, tabindex, hidden, any other aria-* name, style, src, href, srcdoc, autofocus, readonly, disabled, form, any on* handler. A non-string value THROWS.
     F3  content: a textarea and an input take NO children (any child THROWS); a label takes children by el's rule (strings, finite numbers, element and text nodes; anything else THROWS). A textarea's text is set ONLY through
         setValue(node, text): it assigns a string to the node's .value property and nothing else (never markup, never a child node, never textContent or innerHTML); a non-string, or a node that is not a textarea, THROWS.
     F4  formEl makes elements only through doc.createElement and sets attributes only through setAttribute; dom.js holds no innerHTML, outerHTML, insertAdjacentHTML, srcdoc, createElementNS, eval, document.write or Function( .
     F5  FORM_TAGS is the frozen list ["input","label","textarea"]; TAGS (the `el` table) holds none of them and `el` still throws for each. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { makeFakeDoc } from "./fakedoc.mjs";
import * as dom from "../dom.js";

const HOSTILE = ["<img src=x onerror=alert(1)>", "</textarea><script>alert(1)</script>", "javascript:alert(1)", '" onmouseover="x', "a b", "x".repeat(10000), "", " "];
const mk = () => { const doc = makeFakeDoc(); return { doc, formEl: dom.makeFormEl(doc) }; };

test("F5 FORM_TAGS is exactly input, label, textarea and frozen; the el table has none of them and el still refuses them", () => {
  assert.deepEqual([...dom.FORM_TAGS], ["input", "label", "textarea"]);
  assert.ok(Object.isFrozen(dom.FORM_TAGS));
  for (const t of dom.FORM_TAGS) { assert.ok(!dom.TAGS.includes(t), t); assert.throws(() => dom.makeEl(makeFakeDoc())(t), /tag/i, "el " + t); }
});

test("F1 only textarea, input and label are made; every other tag, an upper-case spelling and a non-string THROW", () => {
  const { formEl } = mk();
  assert.equal(formEl("textarea").tagName, "TEXTAREA"); assert.equal(formEl("input", { type: "file" }).tagName, "INPUT"); assert.equal(formEl("label").tagName, "LABEL");
  for (const bad of ["div", "select", "option", "form", "button", "iframe", "script", "style", "img", "a", "TEXTAREA", "Input", "LABEL", "", " textarea", "textarea ", null, undefined, 5, {}, ["textarea"]])
    assert.throws(() => formEl(bad), /tag/i, JSON.stringify(bad));
});

test("F2 textarea: class, rows, maxlength (1-5 digits), aria-label and aria-describedby; everything else, and every bad value, THROWS", () => {
  const { formEl } = mk();
  const t = formEl("textarea", { class: "note-text", "aria-label": "Your note", "aria-describedby": "x", maxlength: "20000", rows: "6" });
  assert.deepEqual([t.attrs.class, t.attrs.maxlength, t.attrs.rows, t.attrs["aria-label"], t.attrs["aria-describedby"]], ["note-text", "20000", "6", "Your note", "x"]);
  for (const ok of ["1", "20000", "99999"]) { assert.equal(formEl("textarea", { maxlength: ok }).attrs.maxlength, ok); assert.equal(formEl("textarea", { rows: ok }).attrs.rows, ok); }
  for (const bad of ["", "0x10", "-1", "1.5", "100000", " 1", "1 ", "1a", "١", "1\n", "1e3"]) {
    assert.throws(() => formEl("textarea", { maxlength: bad }), /maxlength|attribute/i, "maxlength " + JSON.stringify(bad));
    assert.throws(() => formEl("textarea", { rows: bad }), /rows|attribute/i, "rows " + JSON.stringify(bad));
  }
  assert.throws(() => formEl("textarea", { maxlength: 20000 }), /string|maxlength|attribute/i, "a number is not a string");
  for (const name of ["value", "placeholder", "name", "id", "for", "style", "src", "href", "srcdoc", "autofocus", "readonly", "disabled", "form", "type", "accept", "onclick", "onfocus", "oninput", "onerror", "cols", "wrap", "title",
    "data-id", "role", "tabindex", "hidden", "aria-hidden", "aria-live", "aria-labelledby", "aria-invalid", "ARIA-LABEL", "Class"])
    assert.throws(() => formEl("textarea", { [name]: "x" }), /attribute/i, "textarea " + name);
  for (const h of HOSTILE.filter((h) => !/^[a-z][a-z0-9_-]*$/.test(h))) assert.throws(() => formEl("textarea", { class: h }), /class|token|attribute/i, "class " + JSON.stringify(h.slice(0, 20)));
});

test("F2 input: type is REQUIRED and exactly 'file'; accept optional and exactly '.json'; class; nothing else", () => {
  const { formEl } = mk();
  const i = formEl("input", { type: "file", accept: ".json", class: "notes-import" });
  assert.deepEqual([i.attrs.type, i.attrs.accept, i.attrs.class], ["file", ".json", "notes-import"]);
  assert.equal(formEl("input", { type: "file" }).attrs.accept, undefined);
  assert.throws(() => formEl("input"), /type|attribute/i); assert.throws(() => formEl("input", {}), /type|attribute/i);
  for (const bad of ["text", "button", "submit", "password", "hidden", "image", "FILE", "file ", "", "checkbox", "email"]) assert.throws(() => formEl("input", { type: bad }), /type|attribute/i, "type " + JSON.stringify(bad));
  for (const bad of [".txt", "application/json", "application/json,.json", "*", "", ".JSON", ".json,.txt", "image/*"]) assert.throws(() => formEl("input", { type: "file", accept: bad }), /accept|attribute/i, "accept " + JSON.stringify(bad));
  for (const name of ["value", "name", "id", "multiple", "capture", "webkitdirectory", "src", "formaction", "onchange", "maxlength", "rows", "checked", "placeholder", "aria-label", "aria-describedby", "data-id", "role", "tabindex", "hidden"])
    assert.throws(() => formEl("input", { type: "file", [name]: "x" }), /attribute/i, "input " + name);
});

test("F2 label takes class only (it wraps its control: no for, no id)", () => {
  const { formEl } = mk();
  assert.equal(formEl("label", { class: "tool" }).attrs.class, "tool");
  for (const name of ["for", "id", "form", "type", "maxlength", "rows", "accept", "onclick", "style", "href", "aria-label", "aria-describedby", "data-id", "role", "tabindex", "hidden"])
    assert.throws(() => formEl("label", { [name]: "x" }), /attribute/i, "label " + name);
});

test("F3 a textarea and an input take no children; a label takes strings, numbers and nodes like el and refuses anything else", () => {
  const { doc, formEl } = mk();
  for (const kids of [["x"], [doc.createTextNode("x")], [1]]) {
    assert.throws(() => formEl("textarea", {}, kids), /child|content/i);
    assert.throws(() => formEl("input", { type: "file" }, kids), /child|content/i);
  }
  assert.doesNotThrow(() => formEl("textarea", {}, [])); assert.doesNotThrow(() => formEl("textarea", {}, undefined));
  const input = formEl("input", { type: "file" });
  const label = formEl("label", { class: "l" }, ["Import ", 3, input, doc.createTextNode("!")]);
  assert.deepEqual(label.children.map((c) => (c.nodeType === 3 ? c.textContent : c.tagName)), ["Import ", "3", "INPUT", "!"]);
  for (const bad of [null, undefined, {}, [], true, NaN, Infinity, () => 1, { nodeType: 2 }, { nodeType: 9 }]) assert.throws(() => formEl("label", {}, [bad]), /child/i, JSON.stringify(bad));
});

test("F3 setValue assigns the text to .value only: markup stays text, no child, no textContent, no innerHTML; non-strings and non-textareas are refused", () => {
  const { formEl } = mk();
  for (const h of HOSTILE) {
    const t = formEl("textarea"); t.textContent = "UNTOUCHED"; t.innerHTML = "UNTOUCHED-HTML";
    dom.setValue(t, h);
    assert.equal(t.value, h); assert.equal(t.children.length, 0); assert.equal(t.textContent, "UNTOUCHED"); assert.equal(t.innerHTML, "UNTOUCHED-HTML");
  }
  const t = formEl("textarea"); dom.setValue(t, "a\r\nb\u0000c d😀"); assert.equal(t.value, "a\r\nb\u0000c d😀");
  for (const bad of [null, undefined, 5, {}, [], true]) assert.throws(() => dom.setValue(formEl("textarea"), bad), /string|value/i, JSON.stringify(bad));
  assert.throws(() => dom.setValue(formEl("label"), "x"), /textarea|value/i, "setValue is for a textarea only");
  assert.throws(() => dom.setValue(formEl("input", { type: "file" }), "x"), /textarea|value/i, "an input is refused too");
  assert.throws(() => dom.setValue(null, "x"), /textarea|value/i);
});

test("F4 formEl goes through doc.createElement and setAttribute only, and dom.js holds none of the markup-building or code-loading words", () => {
  const seen = []; const doc = makeFakeDoc(); const real = doc.createElement;
  doc.createElement = (t) => { seen.push(t); return real(t); };
  const formEl = dom.makeFormEl(doc);
  formEl("textarea", { maxlength: "10" }); formEl("input", { type: "file" }); formEl("label", {}, ["x"]);
  assert.deepEqual(seen, ["textarea", "input", "label"]);
  const src = readFileSync(fileURLToPath(new URL("../dom.js", import.meta.url)), "utf8");
  for (const w of ["innerHTML", "outerHTML", "insertAdjacentHTML", "srcdoc", "createElementNS", "eval(", "document.write", "Function("]) assert.ok(!src.includes(w), "dom.js must not contain " + w);
});

test("F2 every hostile attribute value is refused (never stored) on every tag where it is checked, and no attribute outside the closed list is stored by any value", () => {
  const { formEl } = mk();
  for (const h of HOSTILE) {
    for (const [tag, base] of [["textarea", {}], ["input", { type: "file" }], ["label", {}]]) {
      for (const name of ["id", "for", "name", "value", "data-id", "role", "href", "style", "onclick"]) assert.throws(() => formEl(tag, { ...base, [name]: h }), TypeError, tag + " " + name + " " + JSON.stringify(h.slice(0, 20)));
    }
    for (const name of ["maxlength", "rows"]) assert.throws(() => formEl("textarea", { [name]: h }), TypeError, name + " " + JSON.stringify(h.slice(0, 20)));
    assert.throws(() => formEl("input", { type: "file", accept: h }), TypeError);
    assert.throws(() => formEl("input", { type: h }), TypeError);
  }
});

/* ---- reviewer round 1 (PR 184): the factory must read every attribute value ONCE and every children list ONCE, so an object that is not plain data cannot pass a check and store something else ---- */
test("F6 (blocker) an attrs object with a getter cannot pass a check on its first read and store a different value on its second: each value is read exactly once", () => {
  const { formEl } = mk();
  for (const [tag, name, good, bad, extra] of [["textarea", "class", "ok", "x onclick=1", {}], ["input", "type", "file", "text", {}], ["textarea", "maxlength", "5", "<x>", {}], ["input", "accept", ".json", "image/*", { type: "file" }], ["textarea", "aria-label", "fine", "also fine", {}]]) {
    let reads = 0; const attrs = { ...extra }; Object.defineProperty(attrs, name, { enumerable: true, get() { reads += 1; return reads === 1 ? good : bad; } });
    let node = null, threw = false; try { node = formEl(tag, attrs); } catch (e) { threw = true; assert.ok(e instanceof TypeError); }
    assert.ok(reads <= 1, tag + " " + name + " read " + reads + " times");
    if (!threw) assert.equal(node.attrs[name], good, tag + " " + name + " stored what was checked");
  }
});
test("F6 a non-enumerable or inherited 'type' cannot satisfy the 'input needs type' rule: the required type is the one that was checked and stored", () => {
  const { formEl } = mk();
  const hidden = Object.defineProperty({}, "type", { value: "text", enumerable: false });
  assert.throws(() => formEl("input", hidden), /type|attribute/i);
  const inherited = Object.create({ type: "file" });
  assert.throws(() => formEl("input", inherited), /type|attribute/i);
});
test("F6 children are read once and must be a real array: an iterable whose length says 0 cannot smuggle a child onto a textarea or an input; a non-array children argument THROWS", () => {
  const { formEl } = mk();
  const sneaky = () => ({ length: 0, *[Symbol.iterator]() { yield "SMUGGLED"; } });
  assert.throws(() => formEl("textarea", {}, sneaky()), /child/i);
  assert.throws(() => formEl("input", { type: "file" }, sneaky()), /child/i);
  assert.throws(() => formEl("label", {}, sneaky()), /child/i);
  for (const bad of ["x", 5, {}, new Set(["x"]), { length: 1, 0: "x" }]) assert.throws(() => formEl("label", {}, bad), /child/i, JSON.stringify(bad));
  assert.doesNotThrow(() => formEl("textarea", {}, [])); assert.doesNotThrow(() => formEl("label", {}, undefined)); assert.doesNotThrow(() => formEl("label", {}, null));
});
test("F6 setValue accepts a real textarea element only: a plain object that claims tagName TEXTAREA is refused, and nothing is written to it", () => {
  const { formEl } = mk();
  const fake = { tagName: "TEXTAREA" };
  assert.throws(() => dom.setValue(fake, "x"), /textarea|value/i);
  assert.equal(fake.value, undefined);
  const real = formEl("textarea"); dom.setValue(real, "ok"); assert.equal(real.value, "ok");
});
test("F6b (round 2) the children copy is a REAL array: an array with its own slice that returns an iterable with length 0, and a proxy of an array whose length reads 0 then 1, cannot smuggle a child onto a textarea or an input", () => {
  const { formEl } = mk();
  const ownSlice = () => Object.assign([], { slice() { return { length: 0, *[Symbol.iterator]() { yield "SMUGGLED"; } }; } });
  assert.doesNotThrow(() => formEl("textarea", {}, ownSlice()), "an empty array is no child, whatever its slice returns");
  assert.equal(formEl("textarea", {}, ownSlice()).children.length, 0);
  assert.equal(formEl("input", { type: "file" }, ownSlice()).children.length, 0);
  assert.equal(formEl("label", {}, ownSlice()).children.length, 0, "a label shows no smuggled child either");
  let reads = 0; const flip = new Proxy(["x"], { get(target, prop, recv) { if (prop === "length") { reads += 1; return reads === 1 ? 0 : 1; } return Reflect.get(target, prop, recv); } });
  let node = null, threw = false; try { node = formEl("textarea", {}, flip); } catch (e) { threw = true; assert.ok(e instanceof TypeError); }
  assert.ok(threw || node.children.length === 0, "a flipping length cannot put a child on a textarea");
  const lbl = formEl("label", {}, ["a", "b"]); assert.deepEqual(lbl.children.map((c) => c.textContent), ["a", "b"]);
});

