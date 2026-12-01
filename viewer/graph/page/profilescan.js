/* profilescan.js: the span scanner of the user profile file (profile design v1.2, section 2; Zephyr's design read: "the one component that carries real risk").
   A plain ES module: a leaf, no dependencies, no build step, no timers, no module state. It reads one string and touches nothing else.
   WHY IT EXISTS. A kept (unknown) section must be written back as the SAME BYTES it was read as, so the store keeps each section's raw text sliced from the file.
   Something must therefore find where each member of the file's "sections" object starts and ends. That is a real JSON tokenizer, never a brace counter or a text search.
   scanProfile never throws: every refusal is { ok:false, code, message }. The checks run in a fixed order and the first failing one decides the code.
   The contract and its cells live in test/profilescan.test.mjs. */

export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_DEPTH = 512;
export const NAME_RE = /^[a-z][a-z0-9_]{0,31}$/;
export const FORBIDDEN_KEYS = Object.freeze(["__proto__", "constructor", "prototype"]);

const FORBIDDEN_SET = new Set(FORBIDDEN_KEYS);
const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isPlain = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

const MESSAGES = {
  "bad-input": "The profile text must be a string, and a given size must be a whole number of bytes.",
  "too-big": "The profile file is larger than the 10 MiB limit, so it was not read.",
  "bom": "The profile file starts with a byte-order mark, which is not allowed.",
  "not-json": "The profile file is not valid JSON.",
  "too-deep": "The profile file is nested too deeply.",
  "not-object": "The profile file is not a JSON object.",
  "no-sections": "The profile file has no \"sections\" object.",
  "duplicate-key": "The profile file repeats a member name, which is not allowed.",
  "forbidden-key": "The profile file uses a member name that is not allowed.",
  "bad-section-name": "A section name in the profile file is not a valid name.",
  "scanner-disagree": "The profile file could not be read safely: two readers disagreed about its sections.",
  "internal": "The profile file could not be read because of an internal error."
};
const refuse = (code) => ({ ok: false, code, message: MESSAGES[code] });

/* the UTF-8 length of a string, counted by code point so a huge string never becomes a huge buffer; a lone surrogate counts 3 like the encoder's U+FFFD */
function utf8Length(s) {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length && s.charCodeAt(i + 1) >= 0xdc00 && s.charCodeAt(i + 1) <= 0xdfff) { n += 4; i += 1; }
    else n += 3;
  }
  return n;
}

/* ---- the tokenizer: iterative, string-aware. It runs only on text JSON.parse already accepted, so it can be small; a surprise still throws and ends as "internal". ---- */
const isWs = (c) => c === 32 || c === 9 || c === 10 || c === 13;
function skipWs(t, i) {
  while (i < t.length && isWs(t.charCodeAt(i))) i += 1;
  return i;
}
/* i is at an opening quote; returns the index just after the closing quote. A backslash makes the next character part of the string (so \" and \\ and the 6 characters of \uXXXX are all safe). */
function skipString(t, i) {
  i += 1;
  while (i < t.length) {
    const c = t.charCodeAt(i);
    if (c === 34) return i + 1;
    i += c === 92 ? 2 : 1;
  }
  throw new Error("unterminated string");
}
/* i is at the first character of a value; returns the index just after it. The depth counter moves only on brackets seen OUTSIDE strings. */
function skipValue(t, i) {
  const c = t.charCodeAt(i);
  if (c === 34) return skipString(t, i);
  if (c === 123 || c === 91) {
    let depth = 0;
    while (i < t.length) {
      const d = t.charCodeAt(i);
      if (d === 34) { i = skipString(t, i); continue; }
      if (d === 123 || d === 91) depth += 1;
      else if (d === 125 || d === 93) depth -= 1;
      i += 1;
      if (depth === 0) return i;
    }
    throw new Error("unterminated container");
  }
  while (i < t.length) {
    const d = t.charCodeAt(i);
    if (d === 44 || d === 125 || d === 93 || isWs(d)) break;
    i += 1;
  }
  return i;
}
const hexVal = (c) => (c >= 48 && c <= 57 ? c - 48 : c >= 97 && c <= 102 ? c - 87 : c >= 65 && c <= 70 ? c - 55 : -1);
const SIMPLE_ESC = { 34: "\"", 92: "\\", 47: "/", 98: "\b", 102: "\f", 110: "\n", 114: "\r", 116: "\t" };
/* A member name is decoded here, exactly as JSON.parse would, never by calling JSON.parse on it: the name-level checks must not depend on the parser they are cross-checking, and the parse count stays predictable. a and b are the indexes just inside the quotes. */
function decodeName(t, a, b) {
  let out = "";
  let run = a;
  let i = a;
  while (i < b) {
    if (t.charCodeAt(i) !== 92) { i += 1; continue; }
    out += t.slice(run, i);
    const e = t.charCodeAt(i + 1);
    if (e === 117) {
      let v = 0;
      for (let k = 2; k < 6; k++) {
        const h = hexVal(t.charCodeAt(i + k));
        if (h < 0) throw new Error("bad escape");
        v = v * 16 + h;
      }
      out += String.fromCharCode(v);
      i += 6;
    } else {
      const s = SIMPLE_ESC[e];
      if (s === undefined) throw new Error("bad escape");
      out += s;
      i += 2;
    }
    run = i;
  }
  return out + t.slice(run, b);
}
/* i is at a "{". Returns every member { name, valueStart, valueEnd } in file order, and the index just after the closing "}". Values are skipped, not read. */
function readMembers(t, i) {
  const members = [];
  i = skipWs(t, i + 1);
  if (t.charCodeAt(i) === 125) return { members, end: i + 1 };
  for (;;) {
    i = skipWs(t, i);
    if (t.charCodeAt(i) !== 34) throw new Error("expected a name");
    const keyEnd = skipString(t, i);
    const name = decodeName(t, i + 1, keyEnd - 1);
    i = skipWs(t, keyEnd);
    if (t.charCodeAt(i) !== 58) throw new Error("expected a colon");
    i = skipWs(t, i + 1);
    const valueStart = i;
    const valueEnd = skipValue(t, i);
    members.push({ name, valueStart, valueEnd });
    i = skipWs(t, valueEnd);
    const c = t.charCodeAt(i);
    if (c === 44) { i += 1; continue; }
    if (c === 125) return { members, end: i + 1 };
    throw new Error("expected a comma or a brace");
  }
}
function hasDuplicate(members) {
  const seen = new Set();
  for (const m of members) {
    if (seen.has(m.name)) return true;
    seen.add(m.name);
  }
  return false;
}

/* ---- one pass over the RAW TOKENS of the whole text. Explicit stack, never recursion, so a very deep value cannot overflow.
   WHY RAW TOKENS, NOT THE PARSED VALUE: JSON.parse keeps only the last of a repeated name, so a walk over its result never sees what the repeat discarded, yet that discarded text is still in the file we write back. Depth counts from the top-level object as 1; a container deeper than MAX_DEPTH is refused, depth exactly MAX_DEPTH is accepted.
   It records the facts { names, containers, maxDepth, forbidden, duplicate }: names = the object member names visited, containers = the objects and arrays seen (the top object counts), maxDepth, forbidden (some decoded name is a FORBIDDEN_KEYS name), duplicate (some object repeats a decoded name). If a container is deeper than MAX_DEPTH the pass stops there with deep:true (the counts are then partial and never used). One Set per open object, dropped when the object closes, so the pass stays linear. ---- */
function rawScan(t) {
  const frames = [];   // per open container: a Set of the names seen (an object) or null (an array)
  const wantKey = [];  // per open container: true while the next string is a member name
  let forbidden = false;
  let dup = false;
  let names = 0;
  let containers = 0;
  let maxDepth = 0;
  let i = 0;
  while (i < t.length) {
    const c = t.charCodeAt(i);
    if (c === 34) {
      const top = frames.length - 1;
      if (top >= 0 && frames[top] !== null && wantKey[top]) {
        const end = skipString(t, i);
        const name = decodeName(t, i + 1, end - 1);
        names += 1;
        if (FORBIDDEN_SET.has(name)) forbidden = true;
        if (frames[top].has(name)) dup = true;
        else frames[top].add(name);
        wantKey[top] = false;
        i = end;
      } else {
        i = skipString(t, i);
      }
      continue;
    }
    if (c === 123 || c === 91) {
      frames.push(c === 123 ? new Set() : null);
      wantKey.push(c === 123);
      containers += 1;
      if (frames.length > maxDepth) maxDepth = frames.length;
      if (frames.length > MAX_DEPTH) return { deep: true, names, containers, maxDepth, forbidden, duplicate: dup };
    } else if (c === 125 || c === 93) {
      frames.pop();
      wantKey.pop();
    } else if (c === 44) {
      const top = frames.length - 1;
      if (top >= 0 && frames[top] !== null) wantKey[top] = true;
    }
    i += 1;
  }
  return { deep: false, names, containers, maxDepth, forbidden, duplicate: dup };
}
/* the parser's own totals, by an independent iterative walk of JSON.parse's result: names = every object's keys, containers = every object and array (the top included) */
function parsedTotals(root) {
  let names = 0;
  let containers = 0;
  const stack = [root];
  while (stack.length > 0) {
    const v = stack.pop();
    if (v === null || typeof v !== "object") continue;
    containers += 1;
    if (Array.isArray(v)) {
      for (let i = 0; i < v.length; i++) stack.push(v[i]);
    } else {
      const keys = Object.keys(v);
      names += keys.length;
      for (let i = 0; i < keys.length; i++) stack.push(v[keys[i]]);
    }
  }
  return { names, containers };
}
const isCount = (x) => Number.isInteger(x) && x >= 0;
function deepEqual(a, b) {
  const sa = [a];
  const sb = [b];
  while (sa.length > 0) {
    const x = sa.pop();
    const y = sb.pop();
    if (x === null || y === null || typeof x !== "object" || typeof y !== "object") {
      if (!Object.is(x, y)) return false;
      continue;
    }
    const ax = Array.isArray(x);
    if (ax !== Array.isArray(y)) return false;
    if (ax) {
      if (x.length !== y.length) return false;
      for (let i = 0; i < x.length; i++) { sa.push(x[i]); sb.push(y[i]); }
    } else {
      const kx = Object.keys(x);
      if (kx.length !== Object.keys(y).length) return false;
      for (let i = 0; i < kx.length; i++) {
        if (!hasOwn(y, kx[i])) return false;
        sa.push(x[kx[i]]);
        sb.push(y[kx[i]]);
      }
    }
  }
  return true;
}

/* The members to check in step 9: the built-in scan, or (test-only) the injected tokenizer's answer. null means the answer is unusable, which is a disagreement. */
function takeEntries(text, tk, builtIn, lo, hi) {
  if (typeof tk !== "function") return builtIn;
  let got;
  try { got = tk(text); } catch (_e) { return null; }
  if (!Array.isArray(got)) return null;
  const out = [];
  let prev = lo;
  for (const e of got) {
    if (e === null || typeof e !== "object" || typeof e.name !== "string") return null;
    const { valueStart, valueEnd } = e;
    if (!Number.isInteger(valueStart) || !Number.isInteger(valueEnd) || valueStart > valueEnd || valueStart < prev || valueEnd > hi) return null;
    out.push({ name: e.name, valueStart, valueEnd });
    prev = valueEnd;
  }
  return out;
}

function scan(text, opts) {
  // (1) the text must be a string
  if (typeof text !== "string") return refuse("bad-input");
  // opts must be absent, null or a plain object; each field is read ONCE, so a getter cannot answer differently the second time
  if (opts !== undefined && opts !== null) {
    if (typeof opts !== "object" || Array.isArray(opts)) return refuse("bad-input");
    const proto = Object.getPrototypeOf(opts);
    if (proto !== Object.prototype && proto !== null) return refuse("bad-input");
  }
  const bl = opts ? opts.byteLength : undefined;
  const tk = opts ? opts.tokenizer : undefined;
  const wk = opts ? opts.walker : undefined;
  // (2) size in bytes, before any parse; a given byteLength must be a whole, non-negative number
  let bytes;
  if (bl !== undefined) {
    if (!Number.isInteger(bl) || bl < 0) return refuse("bad-input");
    bytes = bl;
  } else {
    bytes = utf8Length(text);
  }
  if (bytes > MAX_BYTES) return refuse("too-big");
  // (3) a leading BOM
  if (text.charCodeAt(0) === 0xfeff) return refuse("bom");
  // (4) the parser, then (4b) the depth, from the raw tokens of the whole text
  let parsed;
  try { parsed = JSON.parse(text); } catch (_e) { return refuse("not-json"); }
  const w = rawScan(text);
  if (w.deep) return refuse("too-deep");
  // (5) the shape
  if (!isPlain(parsed)) return refuse("not-object");
  if (!hasOwn(parsed, "sections") || !isPlain(parsed.sections)) return refuse("no-sections");
  // (6) duplicate names, decoded, in ANY object of the file: JSON.parse alone keeps the last of two equal names and says nothing
  if (w.duplicate) return refuse("duplicate-key");
  const top = readMembers(text, skipWs(text, 0));
  if (hasDuplicate(top.members)) return refuse("duplicate-key");
  let sectionsMember = null;
  for (const m of top.members) if (m.name === "sections") sectionsMember = m;
  if (sectionsMember === null) return refuse("internal");
  const sectionsStart = sectionsMember.valueStart;
  const sectionsEnd = sectionsMember.valueEnd;
  const inner = readMembers(text, sectionsStart);
  if (inner.end !== sectionsEnd) return refuse("internal");
  if (hasDuplicate(inner.members)) return refuse("duplicate-key");
  // (7) forbidden names at any depth
  if (w.forbidden) return refuse("forbidden-key");
  // (8) section names
  for (const m of inner.members) if (m.name.length > 32 || !NAME_RE.test(m.name)) return refuse("bad-section-name");
  // (9a) the whole-file walk must count what the parser counts: a walk that drops or invents a member name or a container is a refusal. opts.walker (TEST-ONLY) supplies the numbers compared; it never changes a refusal the built-in facts decided above.
  const want0 = parsedTotals(parsed);
  let counts = w;
  if (typeof wk === "function") {
    try { counts = wk(text); } catch (_e) { return refuse("scanner-disagree"); }
    if (counts === null || typeof counts !== "object" || Array.isArray(counts) || !isCount(counts.names) || !isCount(counts.containers)) return refuse("scanner-disagree");
  }
  if (counts.names !== want0.names || counts.containers !== want0.containers) return refuse("scanner-disagree");
  // (9) the scanner and the parser must agree on the names, their order and each value. The raw text is cut by US from the offsets, never taken from a tokenizer.
  const entries = takeEntries(text, tk, inner.members, sectionsStart + 1, sectionsEnd - 1);
  if (entries === null) return refuse("scanner-disagree");
  const want = Object.keys(parsed.sections);
  if (entries.length !== want.length) return refuse("scanner-disagree");
  for (let i = 0; i < want.length; i++) if (entries[i].name !== want[i]) return refuse("scanner-disagree");
  const members = [];
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    // the hook may only refuse: JSON.parse ignores whitespace around a value, so an injected span must equal the built-in one exactly
    const b = inner.members[i];
    if (e.name !== b.name || e.valueStart !== b.valueStart || e.valueEnd !== b.valueEnd) return refuse("scanner-disagree");
    const raw = text.slice(e.valueStart, e.valueEnd);
    let again;
    try { again = JSON.parse(raw); } catch (_e) { return refuse("scanner-disagree"); }
    if (!deepEqual(again, parsed.sections[e.name])) return refuse("scanner-disagree");
    members.push({ name: e.name, valueStart: e.valueStart, valueEnd: e.valueEnd, raw });
  }
  return { ok: true, parsed, members, sectionsStart, sectionsEnd };
}

/* opts.byteLength: the file's size in bytes (default: the UTF-8 length of text). opts.tokenizer: TEST-ONLY, replaces the built-in tokenizer for the sections members so a test can inject a faulty one. opts.walker: TEST-ONLY, a callback taking the text and returning facts, that replaces the built-in whole-file walk for the COUNTS (names, containers) only; it can only add refusals, never remove one the built-in walk decided. */
export function scanProfile(text, opts) {
  try {
    return scan(text, opts);
  } catch (_e) {
    return refuse("internal");
  }
}
