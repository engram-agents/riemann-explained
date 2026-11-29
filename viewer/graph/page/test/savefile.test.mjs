/* page/savefile.js: the ONE audited place where the page hands a text file to the reader's download folder (the notes export and the unreadable-records file).
   Written BEFORE the code (contract-first). Rulings: Kepler 41725, Ariadne 41734, Zephyr 41730 (security conditions, quoted below where they bind a cell).
   CONTRACT
     S1  one exported function saveTextFile({ doc, kind, date, text, url, Blob }) -> { name }. `kind` is exactly "notes" or "unreadable"; `date` is exactly YYYY-MM-DD digits; `text` is a string. The file name is a
         FIXED literal prefix by kind plus the date plus ".json": "reader-notes-<date>.json" and "reader-notes-unreadable-<date>.json". `url` (default: globalThis.URL) and `Blob` (default globalThis.Blob) are injectable.
     S2  the Blob is built ONLY from the text it was given, as one part, with type "application/json".
     S3  the anchor is created through doc.createElement("a") in THIS file only; its href is exactly what url.createObjectURL(blob) returned; its download is exactly the fixed name; it is clicked exactly once; it never
         remains in the document (if it is appended at all, it is removed again inside the same call, even when the click throws).
     S4  url.revokeObjectURL(thatUrl) is called after the click, in a finally: also when the click throws and the error propagates; if createObjectURL throws nothing is clicked and nothing is revoked.
     S5  nothing from the text reaches a file name, an href, an attribute or any other node: a text that looks like a path or a URL changes nothing but the Blob's content.
     S6  bad arguments (an unknown kind, a date that is not YYYY-MM-DD digits, a non-string text, a missing doc) THROW a TypeError BEFORE anything is created (doc.createElement and createObjectURL are not called).
     S7  the source of savefile.js holds no literal URL scheme for blobs (the gate's scheme rule stays on everywhere), no innerHTML, outerHTML, insertAdjacentHTML, srcdoc, eval(, Function(, and no network word.
     S9  (reviewer round 1 on 185) the href must be a STRING from createObjectURL: anything else THROWS TypeError before the anchor is made; a url or Blob that is not usable (null, missing functions, not a constructor) THROWS
         TypeError before anything (the Blob included) is created; objects with a toString and Symbols are not accepted for kind or date; extra arguments (prefix, name, filename, href) never reach the name.
     S10 a revoke that throws never replaces the click's error and never turns a successful save into a failure (the save already happened): the revoke error is swallowed.
     S8  (Zephyr: "a mechanical cell that refuses createElement-plus-href outside savefile.js") no other shipped .js file under viewer/graph/ makes an anchor itself: none contains createElement("a"), an assignment to
         .href or .download, or setAttribute("href"|"download"); the scan is itself shown to refuse planted offenders. It is a TRIPWIRE for these literal shapes
         (case-insensitive, compound assignment, bracket-string names, setAttributeNS, window.open, location navigation), not a proof that no file makes an anchor. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";
import { saveTextFile } from "../savefile.js";

const TRICKY = ["/etc/passwd", "../../../x", "https://evil.example/x.js", "javascript:alert(1)", "a\"b'c<d>e&f", "C:\\Windows\\x", "x".repeat(100000), "", "\u0000", "😀 中文"];
function rig({ clickThrows = false, createThrows = false } = {}) {
  const log = []; let n = 0;
  const anchor = { tagName: "A", attrs: {}, props: {}, setAttribute(k, v) { log.push(["setAttribute", k, v]); this.attrs[k] = v; }, click() { log.push(["click"]); if (clickThrows) throw new Error("click failed"); },
    remove() { log.push(["remove"]); }, set href(v) { log.push(["href=", v]); this.props.href = v; }, get href() { return this.props.href; }, set download(v) { log.push(["download=", v]); this.props.download = v; }, get download() { return this.props.download; } };
  const body = { appended: [], appendChild(c) { log.push(["body.appendChild"]); this.appended.push(c); return c; }, removeChild(c) { log.push(["body.removeChild"]); this.appended = this.appended.filter((x) => x !== c); return c; } };
  const doc = { body, createElement(t) { log.push(["createElement", t]); return anchor; } };
  const blobs = [];
  class FakeBlob { constructor(parts, opts) { log.push(["Blob"]); this.parts = parts; this.opts = opts; blobs.push(this); } }
  const url = { createObjectURL(b) { log.push(["createObjectURL"]); if (createThrows) throw new Error("no url"); n += 1; return "blob-handle-" + n; }, revokeObjectURL(u) { log.push(["revokeObjectURL", u]); } };
  return { log, doc, anchor, body, blobs, url, Blob: FakeBlob };
}
const ok = (r, over = {}) => ({ doc: r.doc, kind: "notes", date: "2026-11-29", text: "{}", url: r.url, Blob: r.Blob, ...over });

test("S1 the file name is a fixed prefix by kind, the date, and .json; the result carries it", () => {
  for (const [kind, want] of [["notes", "reader-notes-2026-11-29.json"], ["unreadable", "reader-notes-unreadable-2026-11-29.json"]]) {
    const r = rig();
    assert.deepEqual(saveTextFile(ok(r, { kind })), { name: want });
    assert.equal(r.anchor.download, want);
  }
});

test("S2 the Blob holds exactly the text, as one part, type application/json", () => {
  for (const text of TRICKY) {
    const r = rig(); saveTextFile(ok(r, { text }));
    assert.equal(r.blobs.length, 1); assert.deepEqual(r.blobs[0].parts, [text]); assert.deepEqual(r.blobs[0].opts, { type: "application/json" });
  }
});

test("S3 the anchor: made with createElement('a'), href exactly the object URL, download exactly the fixed name, clicked once, and never left in the document", () => {
  const r = rig(); saveTextFile(ok(r));
  assert.deepEqual(r.log.filter((e) => e[0] === "createElement"), [["createElement", "a"]]);
  assert.equal(r.anchor.href, "blob-handle-1"); assert.equal(r.anchor.download, "reader-notes-2026-11-29.json");
  assert.equal(r.log.filter((e) => e[0] === "click").length, 1);
  assert.equal(r.body.appended.length, 0, "nothing is left in the document");
  const added = r.log.filter((e) => e[0] === "body.appendChild").length, removed = r.log.filter((e) => e[0] === "body.removeChild" || e[0] === "remove").length;
  assert.ok(added === 0 || removed >= added, "if it was appended it was removed again");
  assert.ok(r.log.findIndex((e) => e[0] === "createObjectURL") < r.log.findIndex((e) => e[0] === "click"), "the URL exists before the click");
});

test("S4 revokeObjectURL runs after the click, in a finally: also when the click throws (the error propagates); a failing createObjectURL clicks and revokes nothing", () => {
  let r = rig(); saveTextFile(ok(r));
  const names = r.log.map((e) => e[0]);
  assert.ok(names.indexOf("click") < names.indexOf("revokeObjectURL")); assert.deepEqual(r.log.find((e) => e[0] === "revokeObjectURL"), ["revokeObjectURL", "blob-handle-1"]);
  r = rig({ clickThrows: true });
  assert.throws(() => saveTextFile(ok(r)), /click failed/);
  assert.deepEqual(r.log.find((e) => e[0] === "revokeObjectURL"), ["revokeObjectURL", "blob-handle-1"]);
  assert.equal(r.body.appended.length, 0, "no anchor left behind after a failed click");
  r = rig({ createThrows: true });
  assert.throws(() => saveTextFile(ok(r)), /no url/);
  assert.equal(r.log.filter((e) => e[0] === "click" || e[0] === "revokeObjectURL").length, 0);
});

test("S5 nothing from the text reaches a name, an href, an attribute or a node: a path- or URL-looking text changes nothing but the Blob's content", () => {
  const base = rig(); saveTextFile(ok(base, { text: "plain" }));
  for (const text of TRICKY) {
    const r = rig(); saveTextFile(ok(r, { text }));
    assert.equal(r.anchor.download, "reader-notes-2026-11-29.json"); assert.equal(r.anchor.href, "blob-handle-1");
    const strip = (log) => JSON.stringify(log.filter((e) => e[0] !== "createObjectURL"));
    assert.equal(strip(r.log), strip(base.log), "same operations for " + JSON.stringify(text.slice(0, 20)));
    for (const e of r.log) for (const v of e.slice(1)) if (typeof v === "string" && text.length > 3) assert.ok(!v.includes(text), "text appears in " + e[0]);
  }
});

test("S6 bad arguments throw a TypeError before anything is created", () => {
  const bad = [{ kind: "export" }, { kind: "" }, { kind: "Notes" }, { kind: "../x" }, { kind: undefined }, { date: "2026-1-5" }, { date: "26-11-29" }, { date: "2026-11-29 " }, { date: "2026-11-29/../x" }, { date: "" }, { date: undefined }, { date: 20261129 },
    { date: "2026-11-29\n" }, { date: "\u0662026-11-29" }, { kind: { toString() { return "notes"; } } }, { date: { toString() { return "2026-11-29"; } } }, { kind: Symbol("x") }, { date: Symbol("x") },
    { kind: "__proto__" }, { kind: "constructor" }, { kind: "toString" }, { kind: "hasOwnProperty" }, { url: null }, { url: {} }, { url: { createObjectURL() { return "h"; } } }, { url: { revokeObjectURL() {} } }, { Blob: null }, { Blob: {} }, { Blob: 5 }, { text: undefined }, { text: null }, { text: 5 }, { text: {} }, { doc: null }, { doc: undefined }, { doc: {} }];
  for (const over of bad) {
    const r = rig();
    assert.throws(() => saveTextFile(ok(r, over)), TypeError, JSON.stringify(over));
    assert.equal(r.log.length, 0, "nothing was created for " + JSON.stringify(over));
  }
  assert.throws(() => saveTextFile(), TypeError); assert.throws(() => saveTextFile(null), TypeError);
});

test("S7 the source names no blob scheme literal, no markup building and no network word", () => {
  const src = readFileSync(fileURLToPath(new URL("../savefile.js", import.meta.url)), "utf8");
  for (const w of ["blob:", "data:", "javascript:", "innerHTML", "outerHTML", "insertAdjacentHTML", "srcdoc", "eval(", "Function(", "fetch", "XMLHttpRequest", "sendBeacon", "WebSocket", "import(", "document.write", "cookie", "localStorage", "sessionStorage"])
    assert.ok(!src.includes(w), "savefile.js must not contain " + w);
});

test("S9 the href must be a string from createObjectURL: a number, an object with toString, undefined and null THROW TypeError before the anchor is made (and nothing is clicked)", () => {
  for (const bad of [42, { toString() { return "javascript:1"; } }, undefined, null, true, ["x"]]) {
    const r = rig(); r.url.createObjectURL = (b) => { r.log.push(["createObjectURL"]); return bad; };
    assert.throws(() => saveTextFile(ok(r)), TypeError, JSON.stringify(String(bad)));
    assert.equal(r.log.filter((e) => e[0] === "createElement" || e[0] === "click").length, 0, "no anchor for " + String(bad));
  }
});
test("S9 extra arguments (prefix, name, filename, href, download) never reach the name or the href", () => {
  const r = rig(); saveTextFile({ ...ok(r), prefix: "x-", name: "y.json", filename: "z.json", href: "w", download: "v" });
  assert.equal(r.anchor.download, "reader-notes-2026-11-29.json"); assert.equal(r.anchor.href, "blob-handle-1");
});
test("S10 a revoke that throws never replaces the click's error and never turns a successful save into a failure", () => {
  let r = rig({ clickThrows: true }); r.url.revokeObjectURL = () => { throw new Error("REVOKE"); };
  assert.throws(() => saveTextFile(ok(r)), /click failed/);
  r = rig(); r.url.revokeObjectURL = () => { throw new Error("REVOKE"); };
  assert.deepEqual(saveTextFile(ok(r)), { name: "reader-notes-2026-11-29.json" });
});

/* S8: the per-file exception. A scan over every shipped .js file under viewer/graph/ (not under a `test` folder). */
const ROOT = fileURLToPath(new URL("../../", import.meta.url));
function shipped(dir = ROOT, out = []) {
  for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) { if (f !== "test" && f !== "__pycache__") shipped(p, out); } else if (f.endsWith(".js") || f.endsWith(".mjs")) out.push(p); }
  return out;
}
/* A TRIPWIRE, not a proof (reviewer round 1 on 185): it refuses these literal shapes: case-insensitive, compound assignment, bracket-string names, setAttributeNS, window.open, location navigation. */
const MAKES_ANCHOR = [/createElement\s*\(\s*["'`]a["'`]\s*\)/i, /\.\s*(?:href|download)\s*(?:\|\||&&|\?\?|[-+*])?=(?!=)/i, /\[\s*["'`](?:href|download)["'`]\s*\]\s*(?:\|\||&&|\?\?|[-+*])?=(?!=)/i,
  /setAttribute(?:NS)?\s*\([^)]*["'`](?:href|download)["'`]/i, /\bwindow\s*\.\s*open\s*\(/, /\blocation\s*\.\s*(?:assign|replace)\s*\(/, /\blocation\s*=(?!=)/, /createElement\s*\(\s*["'`]a["'`]\s*\+/i];
const offends = (src) => MAKES_ANCHOR.some((re) => re.test(src));
test("S8 no shipped file other than savefile.js (and, pinned by S8c, dom.js's one routeLink) makes an anchor itself (createElement('a'), .href=, .download=, setAttribute of href or download)", () => {
  const files = shipped(); assert.ok(files.length > 15, "the scan found the shipped files: " + files.length);
  const names = files.map((f) => relative(ROOT, f));
  assert.ok(names.includes("page/savefile.js"), "savefile.js is among the scanned files");
  for (const f of files) if (!f.endsWith("savefile.js") && relative(ROOT, f) !== "page/dom.js") assert.ok(!offends(readFileSync(f, "utf8")), relative(ROOT, f) + " makes an anchor itself");
});
/* S8c: the ONE exception, dom.js's routeLink (Kepler 42016/42024: the map link is an a element with a single href). Exactly one createElement("a") and exactly one setAttribute("href", href), both inside makeRouteLink,
   and nothing else in dom.js offends once those two statements are taken out. A second anchor, a property assignment, a window.open or a location change anywhere in dom.js is refused IN ITS LITERAL SPELLINGS ONLY: a computed tag name or a concatenated attribute name is a tripwire limit (S8 has the same one for every file); review is the gate for those. */
test("S8c dom.js makes an anchor in exactly one place: makeRouteLink's createElement and its one setAttribute of href; everything else in dom.js is clean under the S8 patterns", () => {
  const src = readFileSync(join(ROOT, "page/dom.js"), "utf8");
  const MAKE = 'const node = d.createElement("a");', SET = 'node.setAttribute("href", href);';
  assert.equal(src.split(MAKE).length - 1, 1, "one createElement a"); assert.equal(src.split(SET).length - 1, 1, "one setAttribute href");
  const body = src.slice(src.indexOf("export function makeRouteLink"), src.indexOf("export const routeLink"));
  assert.ok(body.includes(MAKE) && body.includes(SET), "both statements are inside makeRouteLink");
  assert.ok(!offends(src.replace(MAKE, "").replace(SET, "")), "dom.js is clean outside those two statements");
  assert.ok(offends(src.replace(SET, 'node.setAttribute("href", href); x.href = u;')), "the check can fail: an added property assignment is refused");
  assert.ok(offends(src + '\nconst b = d.createElement("a");'), "the check can fail: a second anchor is refused");
});
test("S8b the scan can fail: it flags each planted offender and passes a clean source", () => {
  for (const planted of ['const a = doc.createElement("a");', "const a = doc.createElement('a');", "x.href = u;", "x.download = n;", 'x.setAttribute("href", u);', "x.setAttribute('download', n)", "node . href  = y;",
    'doc.createElement("A")', "x.href += u;", "x.href ||= u;", "x.href\n  = u;", 'x["href"] = u;', "x['download']=n", 'a.setAttributeNS(null, "href", u)', 'a.setAttribute("HREF", u)', "window.open(u)", "window . open (u)", "location.assign(u)", "location.replace(u)", "location = u", 'doc.createElement("a" + "")'])
    assert.ok(offends(planted), planted);
  for (const clean of ['doc.createElement(tag)', "const href = 1;", "a.hrefLang", "if (x.href === y) {}", 'node.setAttribute(name, value)', 'checkAttr("a", "href", v)', 'new Set(["href"])', "if (location.hash) {}", "win.location.hash", "x.href !== y", "const { href } = u;"]) assert.ok(!offends(clean), clean);
});

/* ---- Zephyr's blocker on 185: the DEFAULT url (globalThis.URL, a FUNCTION with static methods) must work, and a function-shaped url must be accepted like an object-shaped one ---- */
test("S11 a url that is a CLASS (a function) with static createObjectURL and revokeObjectURL is accepted exactly like a plain object: the same operations, the same result", () => {
  const r = rig();
  const calls = [];
  class UrlClass { static createObjectURL(b) { calls.push("create"); return r.url.createObjectURL(b); } static revokeObjectURL(u) { calls.push("revoke"); return r.url.revokeObjectURL(u); } }
  assert.equal(typeof UrlClass, "function");
  assert.deepEqual(saveTextFile({ ...ok(r), url: UrlClass }), { name: "reader-notes-2026-11-29.json" });
  assert.deepEqual(calls, ["create", "revoke"]); assert.equal(r.anchor.href, "blob-handle-1");
});
test("S11 the DEFAULT path runs: with no url and no Blob injected, the helper uses globalThis.URL and globalThis.Blob (present in Node and in every browser) and finishes with a string href on the anchor", () => {
  assert.equal(typeof globalThis.URL, "function", "the premise: URL is a function in this runtime");
  const r = rig();
  const res = saveTextFile({ doc: r.doc, kind: "notes", date: "2026-11-29", text: '{"probe":1}' });
  assert.deepEqual(res, { name: "reader-notes-2026-11-29.json" });
  assert.equal(typeof r.anchor.href, "string"); assert.ok(r.anchor.href.length > 0);
  assert.equal(r.anchor.download, "reader-notes-2026-11-29.json");
  assert.equal(r.log.filter((e) => e[0] === "click").length, 1);
});
test("S11 an unusable url is still refused: null, a number, a string, and a function or object missing either method", () => {
  for (const bad of [null, 5, "URL", true, function () {}, Object.assign(function () {}, { createObjectURL() { return "h"; } }), Object.assign(function () {}, { revokeObjectURL() {} })]) {
    const r = rig(); assert.throws(() => saveTextFile({ ...ok(r), url: bad }), TypeError, String(bad));
    assert.equal(r.log.length, 0);
  }
});

