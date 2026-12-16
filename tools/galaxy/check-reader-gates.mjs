// The reader's build gates, over a built folder (public/riemann-galaxy, or its copy in dist/).
//
//   gate 1  absolute URLs only in an <a href="https://..."> or in the footer's licence notice
//   gate 2  every data file is one __atlasData(<its own path>, <JSON>); statement
//   gate 3  no network API except the reader's loading of its own data; no eval, Function or document.write
//   types   a closed list of file types, so nothing ships unscanned; every .html, .js and .txt is strict UTF-8
//           with no byte-order mark, no NUL byte and no ESC byte; every page's first bytes are one of two exact
//           openings that hold the utf-8 declaration
//   code    no inline script; a page's script is a plain relative .js path to a file in the scanned set, with no
//           attribute but src and defer; no element or script call that loads another file as code or a page
//   referrer a page's own referrer setting beats the response header, so no page or script may loosen it (gate 1). The
//           only values allowed are strict-origin-when-cross-origin, strict-origin, same-origin and no-referrer. In a
//           page, read as parsed markup: a <meta> whose name, white space around it removed and ASCII letter case
//           ignored, is referrer, unless its content is exactly one of the four, ASCII letter case ignored and NOTHING
//           removed or split (so a missing or empty content, white space around a value, a comma list and a legacy
//           keyword fail); in any namespace and anywhere in the page, a template included, and every such tag is
//           judged. A referrerpolicy attribute on any element, by the same rule for its value. In a script, whatever
//           is done with it and with any value, allowed ones included: the name, or a whole string (white space around
//           it removed), referrer or referrerPolicy in any ASCII letter case (a member name, an object key, a string
//           key, the first name of setAttribute, a template literal, an identifier; so reading document.referrer
//           fails too); the same name joined from literal pieces ("referr" + "erPolicy"), and the same markup joined from literal pieces; and a call of createElement
//           or createElementNS given "meta"; and a string that holds both "<meta" and "referrer" (a tag written as markup). A prefixed
//           attribute name is judged by its last part, as the Lean gate does. rel is not judged. Not caught (stated, not
//           guaranteed): a name built from a value known only at run time (a computed key or a setAttribute name held in a
//           variable, a piece that is a variable), a name built by other means than + or a template (an array join, concat,
//           base64), an options object built elsewhere, and a referrer meta tag made by a script that writes neither name
//           nor "meta".
//   pins    every pinned case below is used as often as it is pinned, so no entry outlives what it was read for
//   zip     the download holds exactly the folder's files, byte for byte; its .sha256 matches; the gates pass
//           over its contents too
//   size    no file of the folder is over 23 MiB (MAX_FILE_BYTES), the zip and handed-off folders included: the host
//           refuses a file over 25 MiB
//   panels  data/panels/ holds the side panels of read.html (panels.py): index.json.js and NNN.json.js, each of the one
//           shape panels.py writes. A chunk's bodies are the panels' HTML, which the page parses into a <template> and
//           shows. THE CLOSED SHAPE (panel-tags): every "<" of a body begins a start tag <p>, <pre>, <span>, <sup> or
//           <sub>, with no attribute or with exactly one class="..." of ASCII letters, digits, space, _ and -, or the
//           end tag of one of those. It is judged on the string itself, not on a parser's tree (this parser drops an
//           <img> inside <select> that Chromium keeps). So a panel holds no link, no picture, no style, no handler and no
//           comment, and nothing in it names an address that a browser follows or loads. Each body is also judged by
//           every rule above that reads a page's markup, parsed as a template's content; and, as when the panels stood
//           in the page: no script element (move-scripts.mjs), no meta policy (tools/csp/check-csp.mjs), nothing
//           tools/check-no-foreign-script.mjs reports, nothing tools/check-zh-link-font.mjs reports of its text (a CJK
//           character: read.html links no font), and no NUL, ESC, carriage return or unpaired surrogate. Being strings
//           of a script too, the bodies are also under the rules for those, so an address written out in a body's text
//           fails; one spelled with character references is only text there, there being no element to hold it.
//   panel set  A panel is found by its position, so read.html, the index and the chunks must be of one build. The
//           digest is computed again from the data files (panelDigest): read.html says it once, in the element
//           id="panel-set" (panel-digest-page), and the index (panel-digest-index) and every chunk (panel-digest-chunk)
//           carry it. Every chunk the index names is there (panel-chunk-missing) and there is no other
//           (panel-chunk-extra). Every data-p in read.html names a template of the page, or a panel of the data that has
//           a title and a body (panel-button).
//
// ROOTS ANOTHER GATE JUDGES. In dist/, the folder lean/ of the served reader holds the Lean files, a second population of
// served bytes (a source tree: ES modules, stylesheets, JSON) that these rules do not fit. tools/galaxy/check-lean-gate.mjs
// judges it. The list is HANDED_OFF_ROOTS below. It applies only when the caller asks (--hand-off-lean, which npm run build
// passes for dist/riemann-galaxy): over any other folder lean/ is judged here like everything else. An entry is a whole
// folder at the top of the folder given, matched by its name and the "/" after it, so leanx/, data/lean/, Lean/, and a
// file or a symlink named lean stay here. The download zip has no hand-off: a lean/ entry in it fails.
//
// Every violation fails the run. THE BOUND: this is a static check of literal strings and syntax. A page script
// that builds an API name or a URL at run time (window["fet" + "ch"], a URL from variables, data or the address
// bar, Reflect.get, .constructor, the .source of a regular expression, an alias such as
// const d = document; d.write, or an element name held in a variable) is outside it. Page scripts that can build
// a URL are read, not scanned.
//
// Usage: node tools/galaxy/check-reader-gates.mjs <reader folder> [--hand-off-lean]
//   exit 0 pass, 1 violation, 2 cannot check
import { createHash } from "node:crypto";
import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as acorn from "acorn";
import * as csstree from "css-tree";
import * as parse5 from "parse5";
import { scanPageFindings } from "./check-no-foreign-script.mjs";
import { analyzePage as analyzeZhFont } from "./check-zh-link-font.mjs";
import { SHA_NAME, ZIP_NAME, ZIP_PREFIX, impliedDirs, readFolder, readZip, shaLine } from "./zip.mjs";

export { readFolder };

// ---------------------------------------------------------------- pinned cases (each one is for security review)

// Absolute URLs the real reader holds outside the two allowed places. Each is pinned to one file, one kind of
// position, the exact text (the whole string or comment; in a .txt file, the URL) and how many times. A new
// URL, a changed text or a second copy fails. Adding a line here is a security decision.
export const PINNED_URL_TEXT = [
  { file: "loader.js", where: "comment", value: " atlas loader: data without network requests (works from file://).", count: 1 },
  { file: "loader.js", where: "comment", value: " relative URL: file:// and http both work", count: 1 },
  // The prefix of the "Open the Lean text" link: the script sets it as the href of an <a>.
  { file: "read.script-2.js", where: "string", value: "https://github.com/lsernau/grh-lean/blob/", count: 1 },
  // A line of plain text in the question a reader can copy; it is not loaded or followed.
  { file: "read.script-2.js", where: "string", value: "repository https://github.com/lsernau/grh-lean , folder grh/, commit ", count: 1 },
  // The feedback links (feedback.js, filled into both pages). The issue-form base is only the base of a new URL() whose result is
  // set as the href of an <a target="_blank" rel="noopener noreferrer">; it is never fetched. The site origin is only compared with
  // location.origin; it is never loaded. Reviewed and ruled by the security seat; the same two values are in fixtures/feedback-hrefs.json.
  { file: "home.script-1.js", where: "string", value: "https://github.com/engram-agents/riemann-explained/issues/new", count: 1 },
  { file: "read.script-2.js", where: "string", value: "https://github.com/engram-agents/riemann-explained/issues/new", count: 1 },
  { file: "home.script-1.js", where: "string", value: "https://engram-agents.org", count: 1 },
  { file: "read.script-2.js", where: "string", value: "https://engram-agents.org", count: 1 },
  // The sky page's two feedback links (sky/explorer.html v7.10, filled by the page's own script): the same two values, used the same way as
  // in the pages above: the origin is only compared with location.origin, the issue-form base is only the start of an href; neither is fetched.
  // The reading form lives in riemann-readings (website issue 150): the builder in the Home and reading scripts holds that base too, used the same way (the start of an href, never fetched).
  // The sky has no reading link and holds no such base.
  { file: "home.script-1.js", where: "string", value: "https://github.com/engram-agents/riemann-readings/issues/new", count: 1 },
  { file: "read.script-2.js", where: "string", value: "https://github.com/engram-agents/riemann-readings/issues/new", count: 1 },
  { file: "index.script-1.js", where: "string", value: "https://github.com/engram-agents/riemann-explained/issues/new", count: 1 },
  { file: "index.script-1.js", where: "string", value: "https://engram-agents.org", count: 1 },
  // The email links (website issue 150): the word "mailto:" starts the href of an <a> that the builder sets when the page opens (feedbackMailto in
  // feedback.js, built into the Home and reading scripts; feedbackMails in the sky page). The reader's own mail program is opened by a click; nothing
  // is fetched, loaded or sent by the page. One use in each of the three scripts.
  { file: "home.script-1.js", where: "string", value: "mailto:", count: 1 },
  { file: "read.script-2.js", where: "string", value: "mailto:", count: 1 },
  { file: "index.script-1.js", where: "string", value: "mailto:", count: 1 },
  // The two addresses of the question a reader can copy ("Discuss with your agent"): the reading's file and the team's guide to writing a reading, both at the readings' commit.
  // Only the stable base of each is pinned (a whole string with a commit in it cannot be pinned); the commit is the build's own validated 40 hex. Both are put into text the reader copies; the page never loads or follows them.
  { file: "read.script-2.js", where: "string", value: "https://raw.githubusercontent.com/engram-agents/riemann-readings/", count: 1 },
  { file: "read.script-2.js", where: "string", value: "https://github.com/engram-agents/riemann-readings/blob/", count: 1 },
  { file: "README.txt", where: "text", value: "https://github.com/lsernau/grh-lean", count: 1 },
  { file: "LICENCE-LEAN-TEXT.txt", where: "text", value: "https://github.com/lsernau/grh-lean", count: 1 },
  { file: "LICENCE-LEAN-TEXT.txt", where: "text", value: "https://www.apache.org/licenses/LICENSE-2.0", count: 1 },
];

// Every call of atlasFetch / fetchFn whose argument is not a relative string literal, by file and exact
// argument text. These are NOT proven relative by this check: they were read. At run time loader.js refuses a
// scheme, a leading slash and "..", and always loads "data/" + path + ".js".
export const PINNED_FETCH_SITES = [
  { file: "index.script-1.js", arg: "Edges.base + name", count: 1 },
  { file: "index.script-1.js", arg: 'Edges.base + name + ".b64.txt"', count: 1 },
  { file: "index.script-1.js", arg: "reg", count: 1 },
  { file: "index.script-1.js", arg: 'Edges.base + "header.json"', count: 1 },
  { file: "index.script-1.js", arg: "q", count: 1 },
  { file: "home.script-1.js", arg: "f", count: 1 },
  { file: "read.script-2.js", arg: "p", count: 1 },
  { file: "read.script-2.js", arg: '"lean/" + String(Math.floor(i / META.chunk)).padStart(3, "0") + ".json"', count: 1 },
  // A chunk of the side panels (reader/shell.html): c is a position in the list of chunks of the panels' index.
  { file: "read.script-1.js", arg: '"panels/" + String(c).padStart(3, "0") + ".json"', count: 1 },
];

// The folders of the served reader that another gate judges (see the head of this file). Adding a line is a security decision.
export const HANDED_OFF_ROOTS = [{ under: "lean/", gate: "tools/galaxy/check-lean-gate.mjs" }];

// The largest file the build may put out: 23 MiB. The host refuses a file over 25 MiB.
export const MAX_FILE_BYTES = 23 * 1024 * 1024;

// The only file in which the browser's own fetch may be called, and only with a relative string literal.
const NATIVE_FETCH_FILE = "loader.js";
const FILE_TYPES = /\.(html|js|txt|jpg)$/;
const REQUIRED = ["index.html", "home.html", "read.html", "loader.js"];

// ---------------------------------------------------------------- encoding

// A browser lets a byte-order mark override every declared encoding, so text that is read here as UTF-8 could run
// as something else. Text files must be strict UTF-8 with no byte-order mark and no NUL byte (UTF-16 and UTF-32
// have one or both). No ESC byte either: ISO-2022-JP is plain bytes, so it passes as UTF-8, and its ESC sequences
// change where an attribute ends. Returns the text, or null when the file must not be read as text.
//
// A PAGE can pick its own decoder from inside the file: a browser scans the raw bytes for a declaration, apart
// from the HTML parser. See PAGE_OPENINGS below.
// SCRIPTS take the page's encoding, so the page rule covers .js (seen in headless Chrome 156 from file://, for
// parser-inserted, deferred and script-added classic scripts: a two-byte letter was one character in a utf-8
// page and two in a windows-1252 page, and a declaration written inside a script changed nothing).
// These rules do not guarantee how a .txt is displayed. Firefox and Safari are untested. A charset in a
// server's Content-Type header is not part of the files and is not checked.
const BYTE_ORDER_MARKS = [[0xef, 0xbb, 0xbf], [0xff, 0xfe], [0xfe, 0xff], [0x00, 0x00, 0xfe, 0xff]];
export function decodeStrict(ctx, file, bytes) {
  let text = null;
  let good = true;
  const refuse = (rule, why) => { good = false; ctx.add("types", rule, file, why); };
  if (BYTE_ORDER_MARKS.some((mark) => mark.every((b, i) => bytes[i] === b))) refuse("encoding-bom", "starts with a byte-order mark");
  if (bytes.includes(0)) refuse("encoding-nul", "has a NUL byte");
  // Reported without stopping: the text still decodes, so the other rules read it and report on their own.
  if (bytes.includes(0x1b)) ctx.add("types", "encoding-esc", file, "has an ESC byte, which another decoder reads as a change of character set");
  try { text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); } catch { refuse("encoding-utf8", "is not valid UTF-8"); }
  return good ? text : null;
}

// ---------------------------------------------------------------- the opening bytes of a page

// THIS DECIDES the page's encoding rule. Chrome chose another decoder for pages in which this HTML parser sees no
// declaration at all (a CDATA section in svg or math inside a <template>, before the real <meta>; an XML
// declaration), so the gate does not try to predict the browser's byte scan, and nothing the parser reports about
// a <meta> is taken as the browser's choice. Instead, from byte 0, a page is exactly one of these two strings and
// then anything: nothing can stand before the declaration they hold.
// The loader tag stands before the declaration in two pages. It cannot hold a declaration: every byte of it is
// fixed here, they contain no "<meta", no "charset" and no "<?", and nothing is between its two tags. The file it
// names is not part of the page's bytes. Both openings are far shorter than 1024 bytes.
export const PAGE_OPENINGS = [
  '<!doctype html>\n<html lang="en"><head><meta charset="utf-8">',
  '<!doctype html>\n<html lang="en"><head><script src="loader.js"></script><meta charset="utf-8">',
].map((opening) => Buffer.from(opening, "ascii"));

function checkOpening(ctx, file, bytes) {
  if (PAGE_OPENINGS.some((opening) => bytes.subarray(0, opening.length).equals(opening))) return;
  ctx.add("types", "html-opening", file, `does not start with one of the exact openings; it starts ${JSON.stringify(bytes.subarray(0, 110).toString("latin1"))}`);
}

// ---------------------------------------------------------------- what counts as an absolute URL

const HTML_NS = "http://www.w3.org/1999/xhtml";
const SCHEME_SLASHES = /[a-z][a-z0-9+.-]*:\/\//i;
// In running text: "//" followed by something shaped like a host, after a delimiter.
const PROTOCOL_RELATIVE_IN_TEXT = /(?:^|[\s"'`(=,;<>[{])\/\/(?=(?:[a-z0-9-]+\.)+[a-z]{2,}|localhost\b|\[[0-9a-f:]+\]|(?:\d{1,3}\.){3}\d)/i;
const ANY_SCHEME = /^[a-z][a-z0-9+.-]*:/i;
// Schemes that count at the start of a script string or a non-URL attribute (a general "word:" would match prose).
const LISTED_SCHEME = /^(https?|wss?|ftp|file|data|blob|javascript|vbscript|mailto|tel):/i;
// Inside a string that holds CSS or markup: after url(, src= or href=, a protocol-relative target or a listed
// scheme, with or without slashes. Tested after backslashes are turned into slashes, as a browser reads them.
const URL_INSIDE_MARKUP = /(?:\burl\(|\b(?:src|href)\s*=)\s*["']?\s*(?:\/{2,}(?=[^/\s"')>])|(?:https?|wss?|ftp|file|data|blob|javascript|vbscript|mailto|tel):)/i;
export const URL_ATTRIBUTES = new Set(["src", "href", "xlink:href", "srcset", "imagesrcset", "poster", "action", "formaction", "data", "background", "cite", "manifest", "ping", "longdesc", "usemap", "codebase", "archive", "classid", "profile"]);
export const LIST_ATTRIBUTES = new Set(["srcset", "imagesrcset", "ping", "archive"]);

// As a browser reads a URL value: tabs and newlines removed, leading and trailing controls and spaces dropped.
export const normalise = (s) => s.replace(/[\t\n\r]/g, "").replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, "");
// Two or more slashes or backslashes before a host.
export const startsProtocolRelative = (s) => /^[/\\]{2,}(?=[^/\\\s])/.test(s);
export const urlInText = (s) => SCHEME_SLASHES.test(s) || PROTOCOL_RELATIVE_IN_TEXT.test(s);
// A value in a place where the browser reads a URL.
export const absoluteInUrlPosition = (s) => { const n = normalise(s); return ANY_SCHEME.test(n) || startsProtocolRelative(n); };
export const urlInScriptString = (s) => {
  const n = normalise(s);
  return urlInText(s) || LISTED_SCHEME.test(n) || startsProtocolRelative(n) || URL_INSIDE_MARKUP.test(s.replace(/\\/g, "/"));
};
const isRelativeDataPath = (s) => s !== "" && s === normalise(s) && !ANY_SCHEME.test(s) && !/^\//.test(s) && !/[\\%]/.test(s) && !s.split("/").includes("..");
export const short = (s) => JSON.stringify(s.length > 120 ? `${s.slice(0, 117)}...` : s);

// ---------------------------------------------------------------- files that run as code

// A plain relative path ending .js: no query, fragment, backslash, percent, "..", leading slash, scheme or space.
const PLAIN_SCRIPT_PATH = /^(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\.js$/;
// True when path, as written in the file from, is such a path and names a file that is scanned.
const isScannedScript = (ctx, from, path) => PLAIN_SCRIPT_PATH.test(path) && !path.includes("..") && ctx.files.has(from.slice(0, from.lastIndexOf("/") + 1) + path);
// Elements that load or hold another file as code or as a page. The reader uses none of them.
export const LOADER_ELEMENTS = new Set(["link", "iframe", "frame", "frameset", "object", "embed", "applet", "portal", "fencedframe"]);
export const CREATED_LOADERS = new Set(["script", ...LOADER_ELEMENTS]);
// Names that run a file as code from a script. (importScripts is a banned API below.)
export const LOADER_NAMES = new Set(["Worker", "SharedWorker", "addModule"]);
// loader.js adds data/<path>.js as a script element: the one place a script may create one.
const SCRIPT_CREATOR_FILE = "loader.js";

// ---------------------------------------------------------------- scripts (gates 1 and 3)

export const NETWORK_NAMES = new Set(["XMLHttpRequest", "WebSocket", "EventSource", "sendBeacon", "importScripts", "RTCPeerConnection", "webkitRTCPeerConnection", "serviceWorker"]);
export const EXEC_NAMES = new Set(["eval", "Function"]);
const WRAPPERS = new Set(["atlasFetch", "fetchFn"]);

export const constantString = (n) => {
  if (n?.type === "Literal" && typeof n.value === "string") return n.value;
  if (n?.type === "TemplateLiteral" && n.expressions.length === 0) return n.quasis[0].value.cooked ?? n.quasis[0].value.raw;
  return null;
};
const propertyName = (m) => (m.computed ? constantString(m.property) : m.property.type === "Identifier" ? m.property.name : null);

// The only referrer settings a page may make: none of them can send a full address to another site.
const REFERRER_ALLOWED = new Set(["strict-origin-when-cross-origin", "strict-origin", "same-origin", "no-referrer"]);
const REFERRER_NAMES = new Set(["referrer", "referrerpolicy"]);
// ASCII letters only, as HTML compares these names and keywords.
const asciiLower = (text) => text.replace(/[A-Z]/g, (c) => c.toLowerCase());
// A name in a script is a referrer setting's, however it is spelled.
const isReferrerName = (text) => typeof text === "string" && REFERRER_NAMES.has(asciiLower(text.trim()));
// A string that holds a meta tag as markup and the word referrer: a script could insert it with innerHTML, insertAdjacentHTML or DOMParser.
const isReferrerMarkup = (text) => typeof text === "string" && /<meta/i.test(text) && /referrer/i.test(text);

export function walkJs(node, ancestors, visit) {
  if (!node || typeof node.type !== "string") return;
  visit(node, ancestors);
  ancestors.push(node);
  for (const v of Object.values(node)) {
    if (Array.isArray(v)) for (const c of v) walkJs(c, ancestors, visit);
    else if (v && typeof v.type === "string") walkJs(v, ancestors, visit);
  }
  ancestors.pop();
}

// The parts of a + chain or a template, in order: a string for a constant part, null for anything else.
function stringParts(n, out) {
  if (n.type === "BinaryExpression" && n.operator === "+") { stringParts(n.left, out); stringParts(n.right, out); }
  else if (n.type === "TemplateLiteral") {
    n.quasis.forEach((q, i) => { out.push(q.value.cooked ?? q.value.raw); if (i < n.expressions.length) stringParts(n.expressions[i], out); });
  } else if (n.type === "Literal" && (typeof n.value === "string" || typeof n.value === "number")) out.push(String(n.value));
  else out.push(null);
  return out;
}

export function checkConcatenation(node, report) {
  const parts = stringParts(node, []).filter((p) => p !== "");
  if (parts.length < 2) return;
  if (parts[0] !== null && /^[/\\]{2,}$/.test(normalise(parts[0])) && parts.includes(null)) report(1, "js-concat-url", `a protocol-relative URL is built from ${short(parts[0])} and a value`);
  let run = [];
  for (const p of [...parts, null]) {
    if (p !== null) { run.push(p); continue; }
    if (run.length > 1 && !run.some(urlInScriptString) && urlInScriptString(run.join(""))) report(1, "js-concat-url", `literal strings join into ${short(run.join(""))}`);
    run = [];
  }
}

// base64At: where the one base64 value of an edge block starts (from gate 2), which is not read as a URL.
function checkScript(ctx, file, source, sourceType = "script", base64At = -1) {
  const report = (gate, rule, detail) => ctx.add(gate, rule, file, detail);
  const comments = [];
  let ast;
  try {
    ast = acorn.parse(source, { ecmaVersion: "latest", sourceType, onComment: (block, text) => comments.push(text) });
  } catch (e) {
    report(3, "js-parse", `does not parse as a ${sourceType}, so it cannot be checked: ${e.message}`);
    return;
  }
  for (const c of comments) if (urlInText(c) && !ctx.pinnedUrl(file, "comment", c)) report(1, "js-url", `absolute URL in a comment: ${short(c)}`);
  walkJs(ast, [], (n, up) => {
    const parent = up.at(-1);
    const literal = n.type === "Literal" && typeof n.value === "string" ? n.value : n.type === "TemplateElement" ? n.value.cooked ?? n.value.raw : null;
    if (literal !== null && n.start !== base64At && urlInScriptString(literal) && !ctx.pinnedUrl(file, "string", literal)) report(1, "js-url", `absolute URL in a string: ${short(literal)}`);
    const isPlus = (x) => x?.type === "BinaryExpression" && x.operator === "+";
    if ((isPlus(n) || n.type === "TemplateLiteral") && !isPlus(parent)) {
      checkConcatenation(n, report);
      // A name joined from literal pieces ("referr" + "erPolicy") is the name: each run of constant pieces is judged joined.
      let run = [];
      for (const p of [...stringParts(n, []), null]) {
        if (p !== null) { run.push(p); continue; }
        if (run.length > 1 && (isReferrerName(run.join("")) || isReferrerMarkup(run.join("")))) report(1, "referrer", `a referrer setting's name, or a referrer meta tag as markup, is joined from literal pieces: ${short(source.slice(n.start, n.end).replace(/\s+/g, " "))}`);
        run = [];
      }
    }

    // A name used as an identifier, or spelled as a literal member or property name.
    let name = null;
    if (n.type === "Identifier") name = n.name;
    else if (n.type === "MemberExpression" && n.computed) name = constantString(n.property);
    else if (n.type === "Property" && n.key.type === "Literal") name = String(n.key.value);
    if (isReferrerName(name) || isReferrerName(literal) || isReferrerMarkup(literal)) report(1, "referrer", `names a referrer setting, which a script of the reader may not set or read: ${short(source.slice((parent ?? n).start, (parent ?? n).end).replace(/\s+/g, " "))}`);
    if (NETWORK_NAMES.has(name)) report(3, "banned-api", `uses ${name}`);
    if (EXEC_NAMES.has(name)) report(3, "exec", `uses ${name}`);
    if (LOADER_NAMES.has(name)) report(3, "code-loader", `uses ${name}, which runs a file as code`);
    if (name === "fetch") {
      // The node that stands for the function itself: fetch, or window.fetch / self.fetch / globalThis.fetch.
      let fn = n, holder = parent, above = up.at(-2);
      if (n.type === "Identifier" && holder?.type === "MemberExpression" && holder.property === n && !holder.computed) { fn = holder; holder = above; }
      const onGlobal = fn.type !== "MemberExpression" || (fn.object.type === "Identifier" && ["window", "self", "globalThis"].includes(fn.object.name));
      const arg = holder?.type === "CallExpression" && holder.callee === fn ? constantString(holder.arguments[0]) : null;
      if (!(file === NATIVE_FETCH_FILE && onGlobal && arg !== null && isRelativeDataPath(arg))) {
        report(3, "fetch", `the browser's fetch is allowed only as a call in ${NATIVE_FETCH_FILE} with a relative literal path: ${short(source.slice((holder ?? fn).start, (holder ?? fn).end))}`);
      }
    }
    if (n.type === "MemberExpression" && ["write", "writeln"].includes(propertyName(n))) {
      const o = n.object;
      if ((o.type === "Identifier" && o.name === "document") || (o.type === "MemberExpression" && propertyName(o) === "document")) report(3, "document-write", `uses document.${propertyName(n)}`);
    }
    if (n.type === "CallExpression") {
      const callee = n.callee.type === "Identifier" ? n.callee.name : n.callee.type === "MemberExpression" ? propertyName(n.callee) : null;
      if (callee === "createElement" || callee === "createElementNS") {
        const made = constantString(n.arguments[callee === "createElement" ? 0 : 1])?.toLowerCase().split(":").pop();
        if (CREATED_LOADERS.has(made) && !(file === SCRIPT_CREATOR_FILE && made === "script")) report(3, "code-loader", `creates a <${made}> element`);
        if (made === "meta") report(1, "referrer", `creates a <meta> element, which can set the page's referrer policy: ${short(source.slice(n.start, n.end).replace(/\s+/g, " "))}`);
      }
      if (WRAPPERS.has(callee)) {
        const first = n.arguments[0];
        const value = constantString(first);
        if (value !== null) {
          if (!isRelativeDataPath(value)) report(3, "atlasfetch-site", `${callee} with a path that is not a relative data path: ${short(value)}`);
        } else {
          const text = first ? source.slice(first.start, first.end) : "";
          if (!ctx.pinnedSite(file, text)) report(3, "atlasfetch-site", `${callee} with a computed path that is not in the reviewed list: ${short(text)}`);
        }
      }
    }
    if (n.type === "ImportExpression") {
      const from = constantString(n.source);
      if (from === null || !from.startsWith("./") || !isScannedScript(ctx, file, from.slice(2))) report(3, "import", `import() of something that is not a literal ./ path to a scanned .js file: ${short(source.slice(n.start, n.end))}`);
    }
  });
}

// ---------------------------------------------------------------- CSS (gate 1)

export const decodeCss = (s) => s.replace(/\\([0-9a-f]{1,6})[ \t\r\n\f]?|\\(\r\n|[\s\S])/gi, (all, hex, ch) => {
  if (hex) { const c = parseInt(hex, 16); return c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : "\ufffd"; }
  return /[\r\n\f]/.test(ch) ? "" : ch;
});

function checkCss(ctx, file, css) {
  const decoded = decodeCss(css);
  let found = urlInText(decoded) ? decoded.match(SCHEME_SLASHES)?.[0] ?? "//" : null;
  // Tokenised as written and with escapes decoded: an escaped "url" must not hide its argument.
  for (const text of [css, decoded]) {
    csstree.tokenize(text, (type, start, end) => {
      const token = text.slice(start, end);
      if (type === csstree.tokenTypes.Url && absoluteInUrlPosition(csstree.url.decode(token))) found ??= token;
      if (type === csstree.tokenTypes.BadUrl) found ??= token;
      if (type === csstree.tokenTypes.String) {
        const v = normalise(csstree.string.decode(token));
        if (/^[a-z][a-z0-9+.-]*:(?!\s|$)/i.test(v) || startsProtocolRelative(v)) found ??= token;
      }
    });
  }
  if (found !== null) ctx.add(1, "css-url", file, `absolute URL in CSS: ${short(found)}`);
}

// ---------------------------------------------------------------- HTML (gate 1, and no inline script)

const isHtml = (node, tag) => node?.tagName === tag && node.namespaceURI === HTML_NS;
// The next three rules (html-prolog, meta-utf8-required and, in checkHtml, meta-charset) are further refusals of
// what this PARSER sees. They are not what protects the encoding: PAGE_OPENINGS is. A page with the exact opening
// always satisfies the first two, so neither can be the only finding on a page. A declaration that the parser
// does not see is not refused by any of them.
const PAGE_START = /^<!doctype html>/i;
const UTF8_META = /^<meta[\t\n\f\r ]+charset[\t\n\f\r ]*=[\t\n\f\r ]*(?:"utf-8"|'utf-8'|utf-8)[\t\n\f\r ]*\/?>$/i;
const ENCODING_WINDOW = 1024; // bytes

const parseOptions = (ctx, file) => ({
  sourceCodeLocationInfo: true,
  onParseError: (e) => {
    if (e.code === "duplicate-attribute" || e.code === "end-tag-with-attributes") ctx.add(1, "html-parse", file, `${e.code} at line ${e.startLine}: the parser drops it, so it would go unread`);
  },
});

function checkHtml(ctx, file, source) {
  if (!PAGE_START.test(source)) ctx.add("types", "html-prolog", file, `does not begin with <!doctype html>, with nothing before it: ${short(source.slice(0, 60))}`);
  const root = parse5.parse(source, parseOptions(ctx, file));
  const declaresUtf8 = checkMarkup(ctx, file, source, root);
  if (!declaresUtf8) ctx.add("types", "meta-utf8-required", file, `has no <meta charset="utf-8"> tag in <head> that ends within the first ${ENCODING_WINDOW} bytes`);
  return root;
}

// The rules over parsed markup, a page's or a panel's. True when a <meta charset="utf-8"> stands early in a <head>.
function checkMarkup(ctx, file, source, root) {
  let declaresUtf8 = false;
  // chain: the element ancestors, nearest last. A template's content belongs to the template.
  const walk = (node, chain) => {
    const parent = chain.at(-1);
    if (node.nodeName === "#documentType") {
      if (urlInText(`"${node.publicId}" "${node.systemId}"`)) ctx.add(1, "html-doctype", file, "absolute URL in the doctype");
    } else if (node.nodeName === "#comment") {
      if (urlInText(node.data)) ctx.add(1, "html-comment-url", file, `absolute URL in a comment: ${short(node.data)}`);
    } else if (node.nodeName === "#text") {
      if (parent?.tagName === "script") return; // judged with its element
      if (parent?.tagName === "style") { checkCss(ctx, file, node.value); return; }
      // The licence notice: text directly in footer > details > pre. Only http and https there.
      const notice = isHtml(parent, "pre") && isHtml(chain.at(-2), "details") && isHtml(chain.at(-3), "footer");
      const rest = notice ? node.value.replace(/\bhttps?:\/\//gi, " ") : node.value;
      if (urlInText(rest)) ctx.add(1, "html-text-url", file, `absolute URL in page text outside the footer notice: ${short(rest.slice(Math.max(0, rest.search(/\/\//) - 40)))}`);
    } else if (node.tagName) {
      const tag = node.tagName;
      if (tag === "base") ctx.add(1, "html-base", file, "has a <base> element");
      if (tag === "noscript") ctx.add(1, "html-noscript", file, "has <noscript>, whose content is not parsed as elements here");
      if (tag === "meta" && node.attrs.some((a) => a.name === "http-equiv" && normalise(a.value).toLowerCase() === "refresh")) ctx.add(1, "html-meta-refresh", file, "has a meta refresh");
      if (isHtml(node, "meta") && isHtml(parent, "head")) {
        const at = node.sourceCodeLocation;
        if (at && UTF8_META.test(source.slice(at.startOffset, at.endOffset)) && Buffer.byteLength(source.slice(0, at.endOffset)) <= ENCODING_WINDOW) declaresUtf8 = true;
      }
      if (tag === "meta") {
        const attr = (n) => node.attrs.find((a) => a.name === n)?.value;
        const declared = attr("charset");
        if (declared !== undefined && declared.toLowerCase() !== "utf-8") ctx.add(1, "meta-charset", file, `declares the encoding ${short(declared)}, not utf-8`);
        if (normalise(attr("http-equiv") ?? "").toLowerCase() === "content-type" && !/^text\/html;\s*charset=utf-8$/i.test(attr("content") ?? "")) ctx.add(1, "meta-charset", file, `a content-type that does not say utf-8: ${short(attr("content") ?? "")}`);
      }
      if (LOADER_ELEMENTS.has(tag)) ctx.add(3, "html-loader-element", file, `has a <${tag}> element, which can load another file as code or as a page`);
      // A page's own referrer setting beats the response header: only the four allowed values, exactly.
      const allowedReferrer = (value) => value !== undefined && REFERRER_ALLOWED.has(asciiLower(value));
      const seen = () => short(`<${tag}${node.attrs.map((a) => ` ${a.prefix ? `${a.prefix}:` : ""}${a.name}="${a.value}"`).join("")}>`);
      const metaName = node.attrs.find((a) => a.name === "name")?.value;
      if (asciiLower(tag) === "meta" && asciiLower(metaName?.trim() ?? "") === "referrer" && !allowedReferrer(node.attrs.find((a) => a.name === "content")?.value)) {
        ctx.add(1, "referrer", file, `a referrer meta tag whose content is not exactly one of ${[...REFERRER_ALLOWED].join(", ")}: ${seen()}`);
      }
      for (const a of node.attrs) {
        const name = a.prefix ? `${a.prefix}:${a.name}` : a.name;
        if (asciiLower(a.name.split(":").pop()) === "referrerpolicy" && !allowedReferrer(a.value)) ctx.add(1, "referrer", file, `a referrerpolicy attribute whose value is not exactly one of ${[...REFERRER_ALLOWED].join(", ")}: ${seen()}`);
        if (/^on/i.test(name)) ctx.add(3, "inline-handler", file, `event handler attribute ${name} on <${tag}>`);
        if (name === "srcdoc") ctx.add(1, "html-srcdoc", file, "has srcdoc, a page inside a page");
        if (name === "style") { checkCss(ctx, file, a.value); continue; }
        // Allowed place 1: the target of a link the reader chooses to follow.
        if (isHtml(node, "a") && name === "href" && /^https:\/\//i.test(normalise(a.value))) continue;
        const value = normalise(a.value);
        const candidates = LIST_ATTRIBUTES.has(name) ? [a.value, ...a.value.split(/[\s,]+/)] : [a.value];
        const bad = (URL_ATTRIBUTES.has(name) && candidates.some(absoluteInUrlPosition)) || urlInText(value) || LISTED_SCHEME.test(value) || startsProtocolRelative(value);
        if (bad) ctx.add(1, "html-url-attr", file, `absolute URL in ${name} of <${tag}>: ${short(a.value)}`);
      }
      if (tag === "script") {
        const body = node.childNodes.map((c) => c.value ?? "").join("");
        // An HTML script loads its src; an svg script loads href or xlink:href.
        const html = node.namespaceURI === HTML_NS;
        const loads = html ? ["src"] : ["href", "xlink:href"];
        let targets = 0;
        for (const a of node.attrs) {
          const name = a.prefix ? `${a.prefix}:${a.name}` : a.name;
          if (loads.includes(name)) {
            targets += 1;
            if (!isScannedScript(ctx, file, a.value)) ctx.add(3, "script-src", file, `a script ${name} that is not a plain relative path to a scanned .js file: ${short(a.value)}`);
          } else if (!(html && name === "defer")) ctx.add(3, "script-attr", file, `a script with the attribute ${name}=${short(a.value)}; only src and defer are known`);
        }
        if (targets === 0 && body === "") ctx.add(3, "script-src", file, "a script element that names no file");
        if (body !== "") {
          ctx.add(3, "inline-script", file, `an inline script body: ${short(body.trim())}`);
          checkScript(ctx, file, body, node.attrs.some((a) => a.name === "type" && a.value === "module") ? "module" : "script");
        }
      }
    }
    const next = node.tagName ? [...chain, node] : chain;
    for (const c of node.childNodes || []) walk(c, next);
    if (node.content) walk(node.content, next);
  };
  walk(root, []);
  return declaresUtf8;
}

// ---------------------------------------------------------------- the side panels (data/panels/)

// What a "<" in a panel's body may begin (the closed shape, at the head of this file). Sticky: it is tried at that "<" and nowhere else.
const PANEL_TAG = /<(?:\/(?:p|pre|span|sup|sub)|(?:p|pre|span|sup|sub)(?: class="[A-Za-z0-9 _-]*")?)>/y;

// A panel's body: HTML that the page parses into a <template> and then shows.
function checkPanel(ctx, file, body) {
  for (let at = body.indexOf("<"); at >= 0; at = body.indexOf("<", at + 1)) {
    PANEL_TAG.lastIndex = at;
    if (PANEL_TAG.test(body)) continue;
    ctx.add("panels", "panel-tags", file, `a "<" that begins no allowed tag: ${short(body.slice(at, at + 80))}`);
    break;
  }
  if (/[\0\u001b\r]/.test(body) || !body.isWellFormed()) ctx.add("panels", "panel-text", file, "holds a NUL, an ESC, a carriage return or half a surrogate pair");
  const fragment = parse5.parseFragment(body, parseOptions(ctx, file)); // the context is a <template>
  checkMarkup(ctx, file, body, fragment);
  const walk = (node) => {
    if (node.tagName === "script") ctx.add("panels", "panel-script", file, "has a <script> element; a panel holds none");
    if (node.tagName === "meta" && node.attrs.some((a) => a.name === "http-equiv" && normalise(a.value).toLowerCase() === "content-security-policy")) ctx.add("panels", "panel-meta-csp", file, "has a meta Content-Security-Policy");
    for (const c of node.childNodes || []) walk(c);
    if (node.content) walk(node.content);
  };
  walk(fragment);
  for (const f of scanPageFindings(body)) ctx.add("panels", "panel-scan", file, `the no-foreign-script scan reports ${f.kind}: ${short(f.value)}`);
  // The CJK font check reads the text of a built page, and read.html links no font: a panel is read as such a page.
  for (const f of analyzeZhFont(`<body>${body}</body>`, "riemann-galaxy/read.html", () => null).failures) ctx.add("panels", "panel-zh-font", file, `the zh font check reports: ${f.message}`);
}

const PANEL_INDEX = "data/panels/index.json.js";
const panelChunk = (c) => `data/panels/${String(c).padStart(3, "0")}.json.js`;
// The members of an object other than its digest, which has rules of its own.
const membersBesideDigest = (v) => (v !== null && typeof v === "object" && !Array.isArray(v) ? Object.keys(v).filter((k) => k !== "digest").join() : null);
const isCounts = (v) => Array.isArray(v) && v.every((n) => Number.isInteger(n) && n >= 0);
const isPanelIndex = (v) => membersBesideDigest(v) === "titles,starts,title,body" && isCounts(v.starts) && isCounts(v.title) && isCounts(v.body)
  && Array.isArray(v.titles) && v.titles.every((pair) => Array.isArray(pair) && pair.length === 2 && pair.every((s) => typeof s === "string" && s !== ""));
const isPanelChunk = (v) => membersBesideDigest(v) === "bodies" && Array.isArray(v.bodies) && v.bodies.every((s) => typeof s === "string" && s !== "");

// Judges one file of data/panels/ and gives its value, or undefined when it is not of a known shape.
function checkPanelData(ctx, file, bytes) {
  const shape = (why) => ctx.add("panels", "panel-shape", file, why);
  const text = bytes.toString("utf8");
  let value;
  try { value = JSON.parse(text.slice(text.indexOf(", ") + 2, text.lastIndexOf(");"))); } catch { shape("its value cannot be read as JSON"); return; }
  if (file === PANEL_INDEX) { if (isPanelIndex(value)) return value; shape("is not an index of titles, starts, title and body"); return; }
  if (!/^data\/panels\/[0-9]{3}\.json\.js$/.test(file)) { shape("is neither the index nor a chunk NNN.json.js"); return; }
  if (!isPanelChunk(value)) { shape("is not a chunk: a list of non-empty strings under bodies"); return; }
  value.bodies.forEach((body, k) => checkPanel({ ...ctx, add: (gate, rule, at, detail) => ctx.add(gate, rule, at, `body ${k}: ${detail}`) }, file, body));
  return value;
}

// The digest of a set of panels, as panels.py computes it: over everything that decides what any pN shows.
const panelDigest = (index, chunks) => sha256(Buffer.from(JSON.stringify([index.titles, index.starts, index.title, index.body, chunks.map((c) => c.bodies)]), "utf8")).slice(0, 32);

// What read.html says about panels: the ids its data-p attributes name, the templates it holds itself, and the digests it carries.
function panelsOfPage(root) {
  const named = [], held = new Set(), marks = [];
  const walk = (node) => {
    const attr = (n) => node.attrs?.find((a) => a.name === n)?.value;
    if (attr("data-p") !== undefined) named.push(attr("data-p"));
    if (isHtml(node, "template") && attr("data-title") && node.content.childNodes.length > 0) held.add(attr("id"));
    if (attr("id") === "panel-set") marks.push(attr("data-digest"));
    for (const c of node.childNodes || []) walk(c);
    if (node.content) walk(node.content);
  };
  walk(root);
  return { named, held, marks };
}

// True when the panel pid is in the data, found the way the page's script finds it.
function resolves(pid, index, values) {
  if (!/^p(0|[1-9][0-9]*)$/.test(pid)) return false;
  const n = Number(pid.slice(1)), b = index.body[n];
  if (b === undefined || index.titles[index.title[n]] === undefined) return false;
  let c = index.starts.length - 1;
  while (index.starts[c] > b) c--;
  return c >= 0 && values.get(panelChunk(c))?.bodies[b - index.starts[c]] !== undefined;
}

// The rules over the page and the data together. values: the value of each file of data/panels/ that has a known shape.
function checkPanelSet(ctx, page, values) {
  const stored = [...ctx.files.keys()].filter((n) => n.startsWith("data/panels/"));
  const { named, held, marks } = page;
  const wanted = named.filter((pid) => !held.has(pid));
  if (stored.length === 0 && wanted.length === 0) return; // a page that holds its panels, or has none
  const unresolved = (list, why) => { if (list.length > 0) ctx.add("panels", "panel-button", "read.html", `${list.length} data-p name no panel with a title and a body (${why}): ${short(list.slice(0, 5).join(" "))}`); };
  if (!ctx.files.has(PANEL_INDEX)) {
    ctx.add("panels", "panel-chunk-missing", PANEL_INDEX, "is missing");
    unresolved(wanted, "there is no index");
    return;
  }
  const index = values.get(PANEL_INDEX);
  if (index === undefined) return; // refused for its shape
  const chunks = index.starts.map((_s, c) => panelChunk(c));
  for (const file of chunks) if (!ctx.files.has(file)) ctx.add("panels", "panel-chunk-missing", file, "is named by the index and is missing");
  for (const file of stored) if (file !== PANEL_INDEX && !chunks.includes(file)) ctx.add("panels", "panel-chunk-extra", file, "is not a chunk the index names");
  unresolved(wanted.filter((pid) => !resolves(pid, index, values)), "not in the data");
  if (!chunks.every((file) => values.has(file))) return; // no digest without every chunk; the run has failed already
  const digest = panelDigest(index, chunks.map((file) => values.get(file)));
  const differs = (rule, file, said) => ctx.add("panels", rule, file, `${said}, but the digest of the panel data is ${digest}`);
  if (marks.length !== 1 || marks[0] !== digest) differs("panel-digest-page", "read.html", `says the digest of its panels ${marks.length} time(s): ${short(marks.map(String).join(" "))}`);
  if (index.digest !== digest) differs("panel-digest-index", PANEL_INDEX, `carries the digest ${short(String(index.digest))}`);
  for (const file of chunks) if (values.get(file).digest !== digest) differs("panel-digest-chunk", file, `carries the digest ${short(String(values.get(file).digest))}`);
}

// ---------------------------------------------------------------- text, images, data

function checkText(ctx, file, text) {
  for (const m of text.matchAll(/[a-z][a-z0-9+.-]*:\/\/[^\s"'<>()[\],]*/gi)) {
    const url = m[0].replace(/[.;:]+$/, "");
    if (!ctx.pinnedUrl(file, "text", url)) ctx.add(1, "text-url", file, `absolute URL: ${short(url)}`);
  }
  if (PROTOCOL_RELATIVE_IN_TEXT.test(text)) ctx.add(1, "text-url", file, "a protocol-relative URL");
}

function checkImage(ctx, file, bytes) {
  if (!(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)) ctx.add(1, "image-magic", file, "is not a JPEG file");
  const found = /(https?|wss?|ftp|file):\/\/[!-~]{0,80}/i.exec(bytes.toString("latin1"));
  if (found) ctx.add(1, "image-url", file, `absolute URL in the image's bytes: ${short(found[0])}`);
}

// ---------------------------------------------------------------- the one exempted value: an edge binary as text

// Bytes of 0xff make base64 begin with "//", which in any other string would be a protocol-relative URL.
// THE LIMIT OF READING THE CHARACTERS: the alphabet has no "." and no ":", but that does not stop such a string
// from naming a host ("//localhost/x", or a number a browser reads as an IPv4 address, as in
// "//2130706433/collect"). So the exemption is for CONTENT, and holds only when all of these do:
//   1. the file is data/edges/routes.bin.b64.txt.js or data/edges/edges-NNN.bin.b64.txt.js;
//   2. the value is canonical base64 (decoding and encoding it again gives the same string);
//   3. data/edges/header.json.js OF THE SAME SET OF FILES (the folder's own, and for the download the zip's own)
//      has exactly one files[] entry named after that file, and the decoded bytes have its length and sha256.
//      A header that is missing, is not that one statement, is not JSON or has no such entry gives no exemption;
//   4. the readers of the edge text are the reviewed ones (EDGE_CONSUMER_PINS below).
// Otherwise the value is judged like any other string. OUTSIDE THIS RULE: someone who edits the edge file and
// header.json together; and, for point 4, a script that assembles the path at run time.
//
// The readers, as read: edgeBytes() in index.script-1.js (every edge binary, routes.bin included) and, through
// get() and getBlock(), decode() in rests.js (the edges-NNN blocks; it never reads routes.bin). Each only strips
// white space from the text and passes it to atob(). Each file is pinned WHOLE, by its sha256, so any edit to it
// ends the exemption until it has been read again and the hash updated; and no other script in the set may name
// "routes.bin" or "b64.txt", in its raw text or in the value of a string or template literal (so an escape does
// not hide it). A name put together at run time is not seen. Changing a hash here is a security decision.
// These reader pins bite only while some edge file still needs the exemption. When none does, a changed reader
// or a new script that names the files raises nothing.
export const EDGE_CONSUMER_PINS = [
  { file: "index.script-1.js", sha256: "d4189d19519e3b6e2db7a6f478588894f5fb9912b851f35d3c791424f322bb2f" },
  { file: "rests.js", sha256: "7155f7457a483101faa7e96b3d525de79ba469ea51789864228519ad82e1e556" },
];
const EDGE_NAME = /^data\/edges\/(routes\.bin|edges-\d{3}\.bin)\.b64\.txt\.js$/;
const EDGE_HEADER = "data/edges/header.json.js";
const EDGE_HEADER_LEAD = '__atlasData("edges/header.json", ';
const NAMES_EDGE_TEXT = /routes\.bin|b64\.txt/;
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

function edgeConsumersAsReviewed(files) {
  if (!EDGE_CONSUMER_PINS.every((pin) => files.has(pin.file) && sha256(files.get(pin.file)) === pin.sha256)) return false;
  const reviewed = new Set(EDGE_CONSUMER_PINS.map((pin) => pin.file));
  return [...files].every(([name, bytes]) => !name.endsWith(".js") || name.startsWith("data/") || reviewed.has(name) || !namesEdgeText(bytes));
}

// True also for a script that does not parse: what it names cannot be read.
function namesEdgeText(bytes) {
  const source = bytes.toString("utf8");
  if (NAMES_EDGE_TEXT.test(source)) return true;
  let ast;
  try { ast = acorn.parse(source, { ecmaVersion: "latest", sourceType: "script" }); } catch { return true; }
  let found = false;
  walkJs(ast, [], (n) => {
    const value = n.type === "Literal" && typeof n.value === "string" ? n.value : n.type === "TemplateElement" ? n.value.cooked : null;
    if (value != null && NAMES_EDGE_TEXT.test(value)) found = true;
  });
  return found;
}

// The files[] list of the set's own header.json, or null when it cannot be read as exactly that.
function edgeHeaderEntries(files) {
  if (!files.has(EDGE_HEADER)) return null;
  const statement = files.get(EDGE_HEADER).toString("utf8").replace(/\n$/, "");
  if (!statement.startsWith(EDGE_HEADER_LEAD) || !statement.endsWith(");")) return null;
  try {
    const list = JSON.parse(statement.slice(EDGE_HEADER_LEAD.length, -2))?.files;
    return Array.isArray(list) ? list : null;
  } catch { return null; }
}

function isRecordedEdgeBinary(files, file, value) {
  const name = EDGE_NAME.exec(file)?.[1];
  if (name === undefined) return false;
  const bytes = Buffer.from(value, "base64");
  if (bytes.toString("base64") !== value) return false;
  const entries = (edgeHeaderEntries(files) ?? []).filter((e) => e?.file === name);
  return entries.length === 1 && entries[0].bytes === bytes.length && entries[0].sha256 === sha256(bytes);
}

// Gate 2. The data file must be exactly: __atlasData("<own path>", <JSON>);  on one line.
// Returns where an edge block's base64 value starts, or -1.
function checkData(ctx, file, bytes) {
  const shape = (why) => ctx.add(2, "data-shape", file, why);
  let source;
  try { source = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); } catch { shape("is not UTF-8"); return; }
  let comments = 0, ast;
  try { ast = acorn.parse(source, { ecmaVersion: "latest", sourceType: "script", onComment: () => { comments += 1; } }); } catch (e) { shape(`does not parse: ${e.message}`); return; }
  if (comments > 0) shape("has a comment");
  if (ast.body.length !== 1) { shape(`has ${ast.body.length} statements, not 1`); return; }
  const call = ast.body[0].type === "ExpressionStatement" ? ast.body[0].expression : null;
  if (call?.type !== "CallExpression" || call.optional || call.callee.type !== "Identifier" || call.callee.name !== "__atlasData") { shape("is not a plain __atlasData(...) call"); return; }
  if (call.arguments.length !== 2) { shape(`__atlasData has ${call.arguments.length} arguments, not 2`); return; }
  const [first, second] = call.arguments;
  if (first.type !== "Literal" || typeof first.value !== "string") { shape("the first argument is not a string literal"); return; }
  const path = source.slice(first.start, first.end), value = source.slice(second.start, second.end);
  try { JSON.parse(path); JSON.parse(value); } catch { shape("an argument is not a JSON literal"); return; }
  // In a JavaScript object literal this key sets the prototype instead of making a property.
  walkJs(second, [], (n) => { if (n.type === "Property" && (n.key.value ?? n.key.name) === "__proto__") shape('the value has a "__proto__" key'); });
  if (source !== `__atlasData(${path}, ${value});${source.endsWith("\n") ? "\n" : ""}`) shape("has text outside the single statement (a semicolon missing or doubled, brackets or extra space)");
  if (/[\r\n\u2028\u2029]/.test(source.replace(/\n$/, ""))) shape("is more than one line");
  const own = file.slice("data/".length, -".js".length);
  if (first.value !== own) ctx.add(2, "data-path", file, `registers ${short(first.value)}, but its own path is ${short(own)}`);
  return typeof second.value === "string" && isRecordedEdgeBinary(ctx.files, file, second.value) && ctx.readersAsReviewed() ? second.start : -1;
}

// ---------------------------------------------------------------- the whole set of files

// files: Map of relative path -> Buffer. Returns { violations, unusedPins, counts }.
export function checkFiles(files) {
  const violations = [];
  const used = new Map();
  const take = (pin) => {
    if (!pin || (used.get(pin) ?? 0) >= pin.count) return false;
    used.set(pin, (used.get(pin) ?? 0) + 1);
    return true;
  };
  let readers;
  const ctx = {
    files,
    readersAsReviewed: () => (readers ??= edgeConsumersAsReviewed(files)), // one answer for the whole set
    add: (gate, rule, file, detail) => violations.push({ gate, rule, file, detail }),
    pinnedUrl: (file, where, value) => take(PINNED_URL_TEXT.find((p) => p.file === file && p.where === where && p.value === value)),
    pinnedSite: (file, arg) => take(PINNED_FETCH_SITES.find((p) => p.file === file && p.arg === arg)),
  };
  const counts = { files: files.size, html: 0, js: 0, data: 0 };
  for (const name of REQUIRED) if (!files.has(name)) ctx.add("types", "required-missing", name, "is missing");
  const panelValues = new Map();
  let readPage = null; // what read.html says about panels, when it could be read as text
  for (const [file, bytes] of files) {
    if (file === ZIP_NAME || file === SHA_NAME) continue; // judged by checkFolder
    let base64At = -1;
    if (file.startsWith("data/")) {
      if (file.endsWith(".js")) {
        counts.data += 1;
        base64At = checkData(ctx, file, bytes) ?? -1;
        if (file.startsWith("data/panels/")) {
          const value = checkPanelData(ctx, file, bytes);
          if (value !== undefined) panelValues.set(file, value);
        }
      } else ctx.add(2, "data-name", file, "is under data/ but is not a .js data file");
    }
    if (!FILE_TYPES.test(file) || file.split("/").some((s) => s.startsWith("."))) {
      ctx.add("types", "unknown-type", file, "is not a file type the gates know (.html, .js, .txt, .jpg, and the zip pair), so nothing would scan it");
      continue;
    }
    if (file.endsWith(".jpg")) { checkImage(ctx, file, bytes); continue; }
    if (file.endsWith(".html")) checkOpening(ctx, file, bytes); // the raw bytes, whatever the decoding says
    const source = decodeStrict(ctx, file, bytes);
    if (source === null) continue; // already a failure; reading it another way would check the wrong text
    if (file.endsWith(".html")) {
      counts.html += 1;
      const root = checkHtml(ctx, file, source);
      if (file === "read.html") readPage = panelsOfPage(root);
    }
    else if (file.endsWith(".js")) { counts.js += 1; checkScript(ctx, file, source, "script", base64At); }
    else checkText(ctx, file, source);
  }
  if (readPage !== null) checkPanelSet(ctx, readPage, panelValues);
  if (counts.data === 0) ctx.add(2, "data-empty", "data/", "there is no data file, so gate 2 would pass by checking nothing");
  const unusedPins = [...PINNED_URL_TEXT, ...PINNED_FETCH_SITES].filter((p) => (used.get(p) ?? 0) < p.count);
  return { violations, unusedPins, counts };
}

// With handOff, the files under HANDED_OFF_ROOTS are taken out of this gate's set and counted in result.handedOff.
export function checkFolder(dir, { handOff = false } = {}) {
  const { files, irregular: allIrregular } = readFolder(dir);
  const tooLarge = [...files].filter(([, bytes]) => bytes.length > MAX_FILE_BYTES); // every file, before any is set aside
  const handedOff = (handOff ? HANDED_OFF_ROOTS : []).map((root) => ({ ...root, files: 0 }));
  const rootOf = (name) => handedOff.find((root) => name.startsWith(root.under));
  for (const name of [...files.keys()]) {
    const root = rootOf(name);
    if (root) {
      root.files += 1;
      files.delete(name);
    }
  }
  // What is not a regular file under a handed-off folder is that gate's to refuse; the folder's own name is not under it.
  const irregular = allIrregular.filter((name) => !rootOf(name));
  const zip = files.get(ZIP_NAME), sha = files.get(SHA_NAME);
  files.delete(ZIP_NAME);
  files.delete(SHA_NAME);
  const result = checkFiles(files);
  result.handedOff = handedOff;
  const add = (gate, rule, file, detail) => result.violations.push({ gate, rule, file, detail });
  for (const [f, bytes] of tooLarge) add("size", "file-size", f, `is ${bytes.length} bytes, over the limit of ${MAX_FILE_BYTES} (23 MiB)`);
  for (const f of irregular) add("types", "not-regular", f, "is not a regular file");
  for (const p of result.unusedPins) add("pins", "unused-pin", p.file, `a pinned case is used fewer than ${p.count} time(s): ${short(p.value ?? `atlasFetch(${p.arg})`)}. Remove or update the pin after a review.`);
  if (!zip) add("zip", "zip-missing", ZIP_NAME, "is missing");
  if (!sha) add("zip", "zip-missing", SHA_NAME, "is missing");
  if (zip && sha && sha.toString("utf8") !== shaLine(zip)) add("zip", "zip-sha", SHA_NAME, `is not the line ${short(shaLine(zip))}`);
  if (!zip) return result;
  let entries;
  try { entries = readZip(zip); } catch (e) { add("zip", "zip-structure", ZIP_NAME, e.message); return result; }
  const inZip = new Map(), dirs = [];
  for (const { name, data } of entries) {
    if (!name.startsWith(ZIP_PREFIX)) add("zip", "zip-structure", ZIP_NAME, `${name} is outside ${ZIP_PREFIX}`);
    else if (name.endsWith("/")) dirs.push(name);
    else inZip.set(name.slice(ZIP_PREFIX.length), data);
  }
  const wanted = [...impliedDirs(inZip.keys())].sort();
  if (JSON.stringify(dirs.sort()) !== JSON.stringify(wanted)) add("zip", "zip-structure", ZIP_NAME, "its folder entries are not exactly the folders of its files");
  for (const [n, bytes] of files) {
    if (!inZip.has(n)) add("zip", "zip-content", n, "is in the folder but not in the zip");
    else if (!inZip.get(n).equals(bytes)) add("zip", "zip-content", n, "differs between the folder and the zip");
  }
  for (const n of inZip.keys()) if (!files.has(n)) add("zip", "zip-content", n, "is in the zip but not in the folder");
  // The same gates over what the reader actually downloads. A finding already made on the folder is not repeated.
  const key = (v) => JSON.stringify([v.gate, v.rule, v.file, v.detail]);
  const seen = new Set(result.violations.map(key));
  for (const v of checkFiles(inZip).violations) if (!seen.has(key(v))) result.violations.push({ ...v, file: `zip:${v.file}` });
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [dir, flag, ...rest] = process.argv.slice(2);
  const known = rest.length === 0 && (flag === undefined || flag === "--hand-off-lean");
  if (!known || !dir || !existsSync(dir) || !statSync(dir).isDirectory()) {
    console.error(`check-reader-gates: ${known && dir ? `${dir} is not a folder` : "usage: node tools/galaxy/check-reader-gates.mjs <reader folder> [--hand-off-lean]"}`);
    process.exit(2);
  }
  const { violations, counts, handedOff } = checkFolder(dir, { handOff: flag === "--hand-off-lean" });
  for (const v of violations) console.error(`check-reader-gates: FAIL gate ${v.gate} [${v.rule}] ${v.file}: ${v.detail}`);
  if (violations.length > 0) {
    console.error(`check-reader-gates: ${violations.length} violation(s) in ${dir}`);
    process.exit(1);
  }
  console.log(`check-reader-gates: ${dir} passes: ${counts.files} files (${counts.html} pages, ${counts.js} scripts, ${counts.data} of them data), zip and sha256 match`);
  for (const root of handedOff) console.log(`check-reader-gates: ${root.files} files under ${root.under} are not judged here: ${root.gate} judges them`);
}
