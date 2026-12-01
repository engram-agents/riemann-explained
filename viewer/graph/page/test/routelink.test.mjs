/* dom.js makeRouteLink: the page's ONE link to the map from the Reader's Desk (the My notes page). Written BEFORE the code (contract-first).
   Rulings: Kepler 42016 (route '/review/files/', an absolute path on our own origin, same tab only, a plain link) and 42024 (the step form, ruled by Ariadne, step-reactions design v1.5: a statement is '/review/files/#<id>', a step is '/review/files/#<id>~<hash12>', hash12 = the first 12 hex of the note's text_sha256; one closed rule on the fragment ^[a-z0-9][a-z0-9._-]*(~[0-9a-f]{12})?$). Zephyr reads it (security). The two addresses quoted in this line are the ones of those rulings; the map has since moved, and the route is now the L1 string below, with the same two forms.
   The page's element creator `el` is NOT changed: its `a` still takes only '#' + id, and refuses this route.
   CONTRACT
     L1  ROUTE_FILES is the string "/riemann-galaxy/lean/" and nothing else; routeHref(id) is ROUTE_FILES + "#" + id for a valid id, and routeHref(id, textSha256) is ROUTE_FILES + "#" + id + "~" + the first 12 hex of textSha256, where textSha256 is exactly 64 lower-case hex characters.
         A bad id THROWS (TypeError, /id/; the same rule as hashFor: isId). A hash that is present but not 64 lower-case hex (wrong length, upper case, non-hex, a non-string, null, an empty string) THROWS (TypeError, /hash/). Only `undefined` means "no hash": the statement form.
     L2  makeRouteLink(doc) -> routeLink(id, children, textSha256): returns an `a` element (doc.createElement("a")) whose ONLY attribute is href, exactly routeHref(id, textSha256). No class, target, rel, download, id, role, on* handler, nothing else. Same tab: no target.
     L3  an id that fails isId THROWS (TypeError, /id/): non-strings, empty, upper case, a slash, '#', '?', '&', '=', a space, a scheme ('javascript:x', 'https://x'), '..', a leading dot or hyphen, non-ASCII, a newline, an id of 'a/../b'.
         No href is ever built from a value that did not pass; no element is created before the id and the hash passed.
     L4  the label: children is a NON-EMPTY real Array of strings, finite numbers, and element or text nodes (el's rule); a missing, empty or non-array list THROWS (TypeError, /child/); any other child THROWS (/child/).
         A string label stays one text node (createTextNode): '<b>x</b>' is text, never markup. The list is copied once (Array.from) and the copy is what is checked and appended.
     L5  the href written is always exactly ROUTE_FILES + "#" + id (+ "~" + 12 hex), with no host or scheme: for every valid id and hash it matches /^\/riemann-galaxy\/lean\/#[a-z0-9][a-z0-9._-]*(~[0-9a-f]{12})?$/ (Ariadne's fragment rule, behind the route).
     L6  the factory makes elements only through doc.createElement, sets attributes only through setAttribute and text only through createTextNode; dom.js holds no innerHTML, outerHTML, insertAdjacentHTML, srcdoc, createElementNS, eval, document.write, Function( , location or window.open.
     L7  el is untouched: el("a", { href: "/riemann-galaxy/lean/#x" }) still THROWS (/href/), TAGS is unchanged, hashFor is unchanged ('#' + id), and `a` is not added to FORM_TAGS.
     L8  the default routeLink (made with the real document) exists and is the one the page imports; makeRouteLink(doc) with a stand-in document behaves identically. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { makeFakeDoc } from "./fakedoc.mjs";
import * as dom from "../dom.js";

const mk = () => { const doc = makeFakeDoc(); return { doc, link: dom.makeRouteLink(doc) }; };
const BAD_IDS = [undefined, null, 5, {}, ["a"], "", " ", "A", "St-A", "a/b", "a#b", "a?b", "a&b", "a=b", "a b", "javascript:x", "https://x", "//x", "..", "a/../b", ".a", "-a", "_a", "é", "a\nb", "a\u0000b", "<img src=x>", "a\\b", "%2e", "a%23b", "~", "a~b", "a~0123456789ab", "~0123456789ab"];
const HASH = "0123456789abcdef".repeat(4);
const BAD_HASHES = [null, "", " ", 5, {}, ["a"], HASH.slice(1), HASH + "0", HASH.toUpperCase(), HASH.replace("0", "g"), HASH.slice(0, 12), "~" + HASH, HASH + "\n", "../" + HASH.slice(3)];
const GOOD_IDS = ["st-a", "1.2", "a", "0", "abc.def_ghi-1", "x".repeat(200)];

test("L1 ROUTE_FILES is exactly '/riemann-galaxy/lean/'; routeHref adds '#' and a valid id and refuses every other", () => {
  assert.equal(dom.ROUTE_FILES, "/riemann-galaxy/lean/");
  for (const id of GOOD_IDS) assert.equal(dom.routeHref(id), "/riemann-galaxy/lean/#" + id);
  for (const bad of BAD_IDS) assert.throws(() => dom.routeHref(bad), /id/i, JSON.stringify(bad));
  assert.equal(dom.routeHref("st-a", HASH), "/riemann-galaxy/lean/#st-a~" + HASH.slice(0, 12)); assert.equal(dom.routeHref("st-a", undefined), "/riemann-galaxy/lean/#st-a");
  for (const bad of BAD_HASHES) assert.throws(() => dom.routeHref("st-a", bad), /hash/i, JSON.stringify(bad));
  for (const bad of BAD_IDS) assert.throws(() => dom.routeHref(bad, HASH), /id/i, "id first: " + JSON.stringify(bad));
});

test("L2 the link is an a element with exactly one attribute, href, and no target (same tab)", () => {
  const { link } = mk();
  const a = link("st-a", ["Statement A"]);
  assert.equal(a.tagName, "A"); assert.deepEqual(Object.keys(a.attrs), ["href"]); assert.equal(a.attrs.href, "/riemann-galaxy/lean/#st-a");
  for (const k of ["target", "rel", "class", "download", "id", "role", "onclick"]) assert.ok(!(k in a.attrs), k);
  const s = link("st-a", ["Step 2.1"], HASH); assert.deepEqual(Object.keys(s.attrs), ["href"]); assert.equal(s.attrs.href, "/riemann-galaxy/lean/#st-a~" + HASH.slice(0, 12));
});

test("L3 a bad id THROWS and nothing is created first", () => {
  for (const bad of BAD_IDS) { const { doc, link } = mk(); assert.throws(() => link(bad, ["x"]), /id/i, JSON.stringify(bad)); assert.equal(doc.made.length, 0, "created before the id passed: " + JSON.stringify(bad)); }
});

test("L3b a bad hash THROWS and nothing is created first", () => {
  for (const bad of BAD_HASHES) { const { doc, link } = mk(); assert.throws(() => link("st-a", ["x"], bad), /hash/i, JSON.stringify(bad)); assert.equal(doc.made.length, 0, JSON.stringify(bad)); }
});

test("L4 the label is a non-empty array of strings, finite numbers and nodes; anything else THROWS; markup in a string stays text", () => {
  const { doc, link } = mk();
  const a = link("st-a", ["<b>x</b>", 7, doc.createTextNode("t")]);
  assert.equal(a.children.length, 3); assert.deepEqual(a.children.map((c) => c.nodeType), [3, 3, 3]); assert.equal(a.children[0].textContent, "<b>x</b>"); assert.equal(a.children[1].textContent, "7");
  const span = doc.createElement("span"); assert.equal(link("st-a", [span]).children[0], span);
  for (const bad of [undefined, null, [], "text", 5, {}, { length: 1, 0: "x" }, new Set(["x"])]) assert.throws(() => link("st-a", bad), /child/i, JSON.stringify(bad));
  for (const c of [null, undefined, NaN, Infinity, {}, [], () => {}, { nodeType: 9 }, true]) assert.throws(() => link("st-a", ["ok", c]), /child/i);
});

test("L4b a label item is read exactly once: a getter that answers differently on a second read cannot get past the check", () => {
  const { link } = mk(); const kids = ["pad"]; let reads = 0;
  Object.defineProperty(kids, "0", { get() { reads += 1; return reads === 1 ? "first" : { nodeType: 9 }; }, enumerable: true });
  const a = link("st-a", kids); assert.equal(reads, 1); assert.equal(a.children.length, 1); assert.equal(a.children[0].textContent, "first");
});

test("L5 every valid id gives an href that is a path on our own origin and nothing else", () => {
  const { link } = mk();
  for (const id of GOOD_IDS) { assert.match(link(id, ["x"]).attrs.href, /^\/riemann-galaxy\/lean\/#[a-z0-9][a-z0-9._-]*$/); assert.match(link(id, ["x"], HASH).attrs.href, /^\/riemann-galaxy\/lean\/#[a-z0-9][a-z0-9._-]*~[0-9a-f]{12}$/); }
});

test("L6 the factory uses only createElement, setAttribute and createTextNode; dom.js holds none of the forbidden sinks", () => {
  const src = readFileSync(fileURLToPath(new URL("../dom.js", import.meta.url)), "utf8");
  for (const bad of ["innerHTML", "outerHTML", "insertAdjacentHTML", "srcdoc", "createElementNS", "eval(", "document.write", "Function(", "location", "window.open"]) assert.ok(!src.includes(bad), bad);
  const { doc, link } = mk(); const used = new Set();
  const orig = doc.createElement; doc.createElement = (t) => { used.add("createElement:" + t); return orig(t); };
  link("st-a", ["x"]); assert.deepEqual([...used], ["createElement:a"]);
});

test("L7 el is untouched: it still refuses the route; hashFor and TAGS are as before; FORM_TAGS has no a", () => {
  const el = dom.makeEl(makeFakeDoc());
  assert.throws(() => el("a", { href: "/riemann-galaxy/lean/#x" }), /href/i);
  assert.throws(() => el("a", { href: "https://x/" }), /href/i);
  assert.equal(el("a", { href: "#x" }).attrs.href, "#x"); assert.equal(dom.hashFor("x"), "#x");
  assert.ok(dom.TAGS.includes("a")); assert.ok(!dom.FORM_TAGS.includes("a"));
});

test("L8 the default routeLink is exported and a function; the factory form behaves the same on a stand-in document", () => {
  assert.equal(typeof dom.routeLink, "function"); assert.equal(typeof dom.makeRouteLink, "function");
  assert.throws(() => dom.routeLink("A", ["x"]), /id/i);
  const { link } = mk(); assert.equal(link("st-a", ["x"]).attrs.href, dom.routeHref("st-a"));
});
