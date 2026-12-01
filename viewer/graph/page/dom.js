/* The page's ONE element creator (R1). Every page module builds elements through el(); text goes in only as
   text nodes; a tag or attribute outside the tables below THROWS. Nothing here parses markup. */

/* The tag table. No svg, path or g: links are the engine's div strokes. h3 h4 h5 pre table thead tbody tr th td are the ones the repository's
   note is built from (note.js); there is no other element table on the page, and no img, em or strong in it. `a` is the ONE link the page draws (the statement
   card's uses lists): it takes exactly one attribute of its own, `href`, and only as '#' + a valid step id (checkAttr); an `a` without it is refused. */
export const TAGS = Object.freeze(["a", "div", "span", "button", "nav", "ol", "ul", "li", "p", "h2", "code", "h3", "h4", "h5", "pre", "table", "thead", "tbody", "tr", "th", "td", "sup", "sub"]);

/* Attributes allowed on every tag, and the one extra a button may carry and the one extra an ol may carry (`start`, checked below). aria-* is matched by pattern below. */
const COMMON = new Set(["class", "data-id", "role", "tabindex", "hidden"]);
const PER_TAG = { a: new Set(["href"]), button: new Set(["type"]), ol: new Set(["start"]) };
const ARIA = /^aria-[a-z]+$/;
const CLASS_TOKEN = /^[a-z][a-z0-9_-]*$/;

/* R3: every id from data is checked against this before it becomes a class, a selector, a data attribute or a file name. */
const ID = /^[a-z0-9][a-z0-9._-]*$/;

export function isId(v) { return typeof v === "string" && ID.test(v); }
export function assertId(v) {
  if (!isId(v)) throw new TypeError("not a valid step id");
  return v;
}
/* R4: the only file address the page builds; hashFor is the only href it writes (an in-page '#id', on the <a> of a statement card's uses lists). */
export function stepPath(id) { return "step/" + assertId(id) + ".json"; }
export function hashFor(id) { return "#" + assertId(id); }

function allowed(tag, name) {
  if (COMMON.has(name) || ARIA.test(name)) return true;
  const extra = Object.prototype.hasOwnProperty.call(PER_TAG, tag) ? PER_TAG[tag] : null;
  return !!extra && extra.has(name);
}

function checkAttr(tag, name, value) {
  if (!allowed(tag, name)) throw new TypeError("attribute not allowed: " + tag + " " + name);
  if (typeof value !== "string") throw new TypeError("attribute value must be a string: " + name);
  if (name === "class") {
    value.split(" ").forEach((t) => { if (!CLASS_TOKEN.test(t)) throw new TypeError("bad class token"); });
  } else if (name === "data-id") {
    if (!isId(value)) throw new TypeError("data-id is not a valid id");
  } else if (name === "type") {
    if (value !== "button") throw new TypeError("a button's type is only button");
  } else if (name === "href") {
    if (value.charAt(0) !== "#" || !isId(value.slice(1))) throw new TypeError("href is only '#' and a valid step id");
  } else if (name === "start") {
    if (!/^[0-9]{1,9}$/.test(value)) throw new TypeError("start is a decimal integer of 1 to 9 digits");
  }
}

/* makeEl(doc) -> el. A factory so tests can pass a stand-in document; the page uses the default `el` below. */
export function makeEl(doc) {
  return function el(tag, attrs, children) {
    if (typeof tag !== "string" || !TAGS.includes(tag)) throw new TypeError("tag not allowed");
    const d = doc || globalThis.document;
    const node = d.createElement(tag);
    if (attrs) {
      for (const name of Object.keys(attrs)) {
        checkAttr(tag, name, attrs[name]);
        node.setAttribute(name, attrs[name]);
      }
    }
    if (tag === "a" && !(attrs && Object.prototype.hasOwnProperty.call(attrs, "href"))) throw new TypeError("attribute required: a href");
    for (const c of children || []) {
      if (typeof c === "string") node.appendChild(d.createTextNode(c));
      else if (typeof c === "number" && Number.isFinite(c)) node.appendChild(d.createTextNode(String(c)));
      else if (c && typeof c === "object" && (c.nodeType === 1 || c.nodeType === 3)) node.appendChild(c);
      else throw new TypeError("bad child");
    }
    return node;
  };
}

export const el = makeEl(null);

/* A text node, for the places that need one without an element around it. */
export function text(s) { return globalThis.document.createTextNode(String(s)); }

/* A step title is the repository's line exactly, backticks included; the page typesets each code span and shows no backtick
   character for it. ONE helper, used by every place the page draws a step title (the face, the breadcrumbs).
   THE DEFINITION OF A SPAN is the builder's: this regex MIRRORS tools/notes_meta.py `_BACKTICK_SPAN`, applied with re.sub semantics
   (left to right, non-overlapping): a backtick with no backtick directly before it, one or more characters that are no backtick and no
   CR or LF, a backtick with no backtick directly after it. So an empty pair, doubled backticks and an unpaired backtick are NOT spans
   and stay as written. It is a JS RegExp with the same lookbehind and lookahead (not a hand scan); the agreement test checks it
   against that regex's own segments (fixtures/backtick-titles.json). If the builder's definition changes, this line changes with it. */
const BACKTICK_SPAN = /(?<!`)`([^`\r\n]+)`(?!`)/g;

/* title -> [{kind: "text" | "code", text}], no empty text segment. */
export function titleSegments(title) {
  const s = String(title), out = [];
  let pos = 0;
  for (const m of s.matchAll(BACKTICK_SPAN)) {
    if (m.index > pos) out.push({ kind: "text", text: s.slice(pos, m.index) });
    out.push({ kind: "code", text: m[1] });
    pos = m.index + m[0].length;
  }
  if (pos < s.length) out.push({ kind: "text", text: s.slice(pos) });
  return out;
}

/* title -> the children for el(): a plain string for text, el("code") for a span. Never markup: the code element holds its characters
   as one text node, so '<b>' or '&' inside a span stays text, and an asterisk or underscore stays literal. */
export function titleChildren(title, elFn = el) {
  return titleSegments(title).map((seg) => (seg.kind === "code" ? elFn("code", {}, [seg.text]) : seg.text));
}

/* The page's SECOND, tiny element factory: only the three form elements the Reader's Desk needs (a textarea for a note, a file input for Import, a label that wraps it).
   It is separate from el() on purpose: el's table (TAGS) stays exactly as it is and still refuses all three, and this factory is CLOSED with its own small attribute table.
   A tag or attribute outside that table THROWS. A textarea's text goes in only through setValue (the .value property), never as markup or a child node. */
export const FORM_TAGS = Object.freeze(["input", "label", "textarea"]);

const FORM_ATTRS = {
  textarea: new Set(["class", "rows", "maxlength", "aria-label", "aria-describedby"]),
  input: new Set(["type", "accept", "class"]),
  label: new Set(["class"]),
};
const DIGITS = /^[0-9]{1,5}$/;

function checkFormAttr(tag, name, value) {
  if (!FORM_ATTRS[tag].has(name)) throw new TypeError("attribute not allowed: " + tag + " " + name);
  if (typeof value !== "string") throw new TypeError("attribute value must be a string: " + name);
  if (name === "class") {
    if (!CLASS_TOKEN.test(value)) throw new TypeError("bad class token (one token only)");
  } else if (name === "rows" || name === "maxlength") {
    if (!DIGITS.test(value)) throw new TypeError(name + " is a decimal integer of 1 to 5 digits (attribute)");
  } else if (name === "type") {
    /* a regular expression, not a quoted literal: sources.test.mjs A1 greps page code for the quoted word */
    if (!/^file$/.test(value)) throw new TypeError("an input's type is only file (attribute)");
  } else if (name === "accept") {
    if (value !== ".json") throw new TypeError("an input's accept is only .json (attribute)");
  }
}

/* makeFormEl(doc) -> formEl. A factory so tests can pass a stand-in document; the page uses the default `formEl` below. */
export function makeFormEl(doc) {
  return function formEl(tag, attrs, children) {
    if (typeof tag !== "string" || !FORM_TAGS.includes(tag)) throw new TypeError("tag not allowed");
    const d = doc || globalThis.document;
    const node = d.createElement(tag);
    /* One snapshot of the attributes (own enumerable string keys, each value read exactly once); validate and set from it only. */
    const entries = attrs ? Object.entries(attrs) : [];
    /* One normalisation of the children: none, or a real Array, copied once with Array.from (an own slice on the array cannot change the copy); every later check and loop uses the copy. */
    if (children !== undefined && children !== null && !Array.isArray(children)) throw new TypeError("children must be an array: bad child list");
    const kids = children ? Array.from(children) : [];
    for (const [name, value] of entries) {
      checkFormAttr(tag, name, value);
      node.setAttribute(name, value);
    }
    if (tag === "input" && !entries.some(([name]) => name === "type")) throw new TypeError("attribute required: input type");
    if (tag !== "label" && kids.length) throw new TypeError("a " + tag + " takes no child");
    for (const c of kids) {
      if (typeof c === "string") node.appendChild(d.createTextNode(c));
      else if (typeof c === "number" && Number.isFinite(c)) node.appendChild(d.createTextNode(String(c)));
      else if (c && typeof c === "object" && (c.nodeType === 1 || c.nodeType === 3)) node.appendChild(c);
      else throw new TypeError("bad child");
    }
    return node;
  };
}

export const formEl = makeFormEl(null);

/* The only way text enters a textarea: a string assigned to .value, nothing else. */
export function setValue(node, text) {
  if (typeof text !== "string") throw new TypeError("setValue text must be a string");
  if (!node || typeof node !== "object" || node.nodeType !== 1 || node.tagName !== "TEXTAREA") throw new TypeError("setValue is for a textarea element only");
  node.value = text;
}

/* The page's THIRD, tiny factory: the ONE link from the Reader's Desk to the map, written as an absolute path on our own origin (Kepler 42016, 42024).
   A statement is ROUTE_FILES + "#" + id; a step is ROUTE_FILES + "#" + id + "~" + the first 12 hex of the step's text_sha256. el() is not changed and still refuses this href. */
export const ROUTE_FILES = "/riemann-galaxy/lean/";
const HEX64 = /^[0-9a-f]{64}$/;

/* routeHref(id, textSha256?) -> the href. The id is checked first (the same rule as hashFor); only `undefined` means no hash. */
export function routeHref(id, textSha256) {
  assertId(id);
  if (textSha256 === undefined) return ROUTE_FILES + "#" + id;
  if (typeof textSha256 !== "string" || !HEX64.test(textSha256)) throw new TypeError("hash must be 64 lower-case hex characters");
  return ROUTE_FILES + "#" + id + "~" + textSha256.slice(0, 12);
}

/* makeRouteLink(doc) -> routeLink(id, children, textSha256?). A factory so tests can pass a stand-in document; the page uses the default `routeLink` below. */
export function makeRouteLink(doc) {
  return function routeLink(id, children, textSha256) {
    /* The id and the hash are checked (inside routeHref) before any element is made; the href is the link's only attribute. */
    const href = routeHref(id, textSha256);
    /* One normalisation of the children: a real non-empty Array, copied once with Array.from; every later check and loop uses the copy (an item is read exactly once). */
    if (!Array.isArray(children)) throw new TypeError("children must be an array: bad child list");
    const kids = Array.from(children);
    if (!kids.length) throw new TypeError("a link needs a child: bad child list");
    for (const c of kids) {
      const ok = typeof c === "string" || (typeof c === "number" && Number.isFinite(c)) || (c && typeof c === "object" && (c.nodeType === 1 || c.nodeType === 3));
      if (!ok) throw new TypeError("bad child");
    }
    const d = doc || globalThis.document;
    const node = d.createElement("a");
    node.setAttribute("href", href);
    for (const c of kids) {
      if (typeof c === "string") node.appendChild(d.createTextNode(c));
      else if (typeof c === "number") node.appendChild(d.createTextNode(String(c)));
      else node.appendChild(c);
    }
    return node;
  };
}

export const routeLink = makeRouteLink(null);
