/* marks.js: the Reader's Desk marks (Followed / Not sure / Objected) and bookmarks, on one browser store. A plain ES module: a leaf, no dependencies, no build step, no timers.
   What it touches: the storage object it is GIVEN (createMarks({storage})), nothing else. It has no network door and no page access.
   One storage key per mark (MARK_PREFIX + address) and per bookmark (BM_PREFIX + address); it writes and removes only those two kinds of key.
   The store key is the durable Lean name (it survives a rebuild); the page keeps its route ids for links only. An address is a name, or for a step a name plus "~" and 12 lower-case hex (hash12).
   A name is 1 to 300 characters counted in code points, with no control character (U+0000-U+001F, U+007F-U+009F), no "~" and no lone surrogate. Everything else is allowed. isAddress checks this before any storage call.
   A stored name is data: this module returns plain strings and never builds markup or a link from one. A bookmark takes a name only (no step hash).
   Every write is read back and compared as exact text. A record that cannot be read is never changed and never called "none": it is counted.
   listMarks and listBookmarks sort by address in UTF-16 code-unit order (upper-case names sort before lower-case ones; characters above U+FFFF sort before U+E000 to U+FFFF), not in code-point order.
   The tally depthOf callback now receives the store key (a Lean name or name~hash12), so the page that wires it maps names to depths, and a name it cannot place counts as unplaced.
   Every failure is a thrown MarksError with a stable .code and a human .message. "In progress" is derived by the page, never stored here. */

export const MARK_PREFIX = "rdesk.v1.mark.";
export const BM_PREFIX = "rdesk.v1.bm.";
export const MARK_STATES = Object.freeze(["followed", "unsure", "objected"]);
export const ADDRESS_MAX = 300;
const HASH12_RE = /^[0-9a-f]{12}$/;

/* a name: 1..ADDRESS_MAX code points, no control character, no "~", well-formed (no lone surrogate). Iterates code points; no regex. */
function isName(name) {
  let n = 0;
  for (const ch of name) {
    n += 1;
    if (n > ADDRESS_MAX) return false;
    const c = ch.charCodeAt(0);
    /* ch.length === 1 guards the checks: for...of yields a lone surrogate as a one-unit string, while a valid pair is one two-unit string. */
    if (ch.length === 1) {
      if (c <= 0x1f || (c >= 0x7f && c <= 0x9f) || c === 0x7e) return false;
      if (c >= 0xd800 && c <= 0xdfff) return false;
    }
  }
  return n >= 1;
}
export function isAddress(value) {
  if (typeof value !== "string") return false;
  const i = value.lastIndexOf("~");
  if (i < 0) return isName(value);
  return HASH12_RE.test(value.slice(i + 1)) && isName(value.slice(0, i));
}

export class MarksError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "MarksError";
    this.code = code;
  }
}
const fail = (code, message) => new MarksError(code, message);

const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const sameKeys = (o, keys) => {
  const have = Object.keys(o).sort();
  const want = keys.slice().sort();
  return have.length === want.length && have.every((k, i) => k === want[i]);
};
const nonEmpty = (x) => typeof x === "string" && x.length > 0;
const isQuota = (e) => !!e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014);

function checkAddress(address) {
  if (!isAddress(address)) throw fail("bad-address", "That address is not valid, so nothing was read or saved.");
  return address;
}
function checkStatement(address) {
  checkAddress(address);
  if (address.includes("~")) throw fail("bad-address", "A bookmark takes a statement address, not a step address.");
  return address;
}
/* a stored text -> the record if it is a readable mark for this address, else null */
function parseMark(text, address) {
  if (typeof text !== "string") return null;
  let o;
  try { o = JSON.parse(text); } catch (_e) { return null; }
  if (!isObj(o) || !sameKeys(o, ["v", "at", "state", "updated"])) return null;
  if (o.v !== 1 || o.at !== address || !MARK_STATES.includes(o.state) || !nonEmpty(o.updated)) return null;
  return { v: 1, at: o.at, state: o.state, updated: o.updated };
}
function parseBookmark(text, address) {
  if (typeof text !== "string") return null;
  let o;
  try { o = JSON.parse(text); } catch (_e) { return null; }
  if (!isObj(o) || !sameKeys(o, ["v", "at", "created"])) return null;
  if (o.v !== 1 || o.at !== address || !nonEmpty(o.created)) return null;
  return { v: 1, at: o.at, created: o.created };
}

export function createMarks(options) {
  const opts = options || {};
  const storage = opts.storage || null;
  const now = typeof opts.now === "function" ? opts.now : () => new Date().toISOString();

  const unavailable = (why) => fail("storage-unavailable", "This browser is not letting the page keep marks" + (why ? " (" + why + ")" : "") + ". Marks cannot be saved or read here.");
  const need = () => { if (!storage) throw unavailable(); };
  function readItem(key) {
    need();
    try { return storage.getItem(key); } catch (_e) { throw unavailable("reading failed"); }
  }
  /* prev = the text that was stored before (null when none); isReadable(text) says whether a stored text is a readable record for this address.
     When the read-back differs: a readable record now stored (another tab won a race) is left alone; anything else (a damaged or truncated write) is undone best-effort,
     so a failed write never leaves bytes that this module would then refuse to touch for ever. An error while undoing is swallowed: the answer is still not-saved. */
  function writeVerified(key, text, prev, isReadable) {
    need();
    try { storage.setItem(key, text); } catch (e) {
      if (isQuota(e)) throw fail("storage-full", "The browser's storage for this page is full. The mark was not saved.");
      throw unavailable("writing failed");
    }
    const back = readItem(key);
    if (back === text) return;
    if (!(typeof back === "string" && isReadable(back))) {
      try {
        if (prev === null || prev === undefined) storage.removeItem(key);
        else {
          storage.setItem(key, prev);
          /* a store that keeps damaging writes damages the undo too: if the previous text did not come back, drop the key, so the reader is never left with bytes this module refuses to touch (the old record is lost in that case, which is better than a lockout) */
          if (storage.getItem(key) !== prev) storage.removeItem(key);
        }
      } catch (_e) { /* best effort */ }
    }
    throw fail("not-saved", "The browser did not keep what was written, so the mark was not saved.");
  }
  function removeItem(key) {
    need();
    try { storage.removeItem(key); } catch (_e) { throw unavailable("removing failed"); }
  }
  const clock = () => {
    let t;
    try { t = now(); } catch (_e) { throw fail("bad-time", "The clock failed, so nothing was saved."); }
    if (!nonEmpty(t)) throw fail("bad-time", "The clock gave no time, so nothing was saved.");
    return t;
  };
  /* the keys of one kind; first a plain read of the bare prefix, so a store that refuses reads is reported even when it is empty */
  function keysWith(prefix) {
    readItem(prefix);
    const keys = [];
    try {
      const n = storage.length;
      for (let i = 0; i < n; i++) { const k = storage.key(i); if (typeof k === "string" && k.startsWith(prefix)) keys.push(k); }
    } catch (_e) { throw unavailable("listing failed"); }
    return keys;
  }
  const byAddress = (a, b) => (a.address < b.address ? -1 : a.address > b.address ? 1 : 0);

  /* ---- marks ---- */
  function markState(address) {
    checkAddress(address);
    const raw = readItem(MARK_PREFIX + address);
    if (raw === null || raw === undefined) return "none";
    const rec = parseMark(raw, address);
    return rec ? rec.state : "unreadable";
  }
  function setMark(address, state) {
    checkAddress(address);
    if (typeof state !== "string" || !MARK_STATES.includes(state)) throw fail("bad-state", "A mark must be followed, unsure or objected.");
    const key = MARK_PREFIX + address;
    const raw = readItem(key);
    if (raw !== null && raw !== undefined) {
      const cur = parseMark(raw, address);
      if (!cur) throw fail("unreadable", "The stored mark here cannot be read, so it was left as it is.");
      if (cur.state === state) return cur;
    }
    const rec = { v: 1, at: address, state, updated: clock() };
    writeVerified(key, JSON.stringify(rec), raw, (t) => parseMark(t, address) !== null);
    return rec;
  }
  /* the caller has decided the state and the time: a stored different readable record is replaced exactly; an unreadable one is never touched */
  function putMark(address, state, updated) {
    checkAddress(address);
    if (typeof state !== "string" || !MARK_STATES.includes(state)) throw fail("bad-state", "A mark must be followed, unsure or objected.");
    if (!nonEmpty(updated)) throw fail("bad-time", "A mark needs a time, so nothing was saved.");
    const key = MARK_PREFIX + address;
    const raw = readItem(key);
    if (raw !== null && raw !== undefined) {
      const cur = parseMark(raw, address);
      if (!cur) throw fail("unreadable", "The stored mark here cannot be read, so it was left as it is.");
      if (cur.state === state && cur.updated === updated) return cur;
    }
    const rec = { v: 1, at: address, state, updated };
    writeVerified(key, JSON.stringify(rec), raw, (t) => parseMark(t, address) !== null);
    return rec;
  }
  function clearMark(address) {
    checkAddress(address);
    const key = MARK_PREFIX + address;
    const raw = readItem(key);
    if (raw === null || raw === undefined) return false;
    if (!parseMark(raw, address)) throw fail("unreadable", "The stored mark here cannot be read, so it was left as it is.");
    removeItem(key);
    return true;
  }
  function listMarks() {
    const marks = [];
    let unreadable = 0;
    for (const key of keysWith(MARK_PREFIX)) {
      const address = key.slice(MARK_PREFIX.length);
      if (!isAddress(address)) { unreadable += 1; continue; }
      const raw = readItem(key);
      if (raw === null || raw === undefined) continue; /* removed meanwhile: not a record */
      const rec = parseMark(raw, address);
      if (rec) marks.push({ address, state: rec.state, updated: rec.updated }); else unreadable += 1;
    }
    marks.sort(byAddress);
    return { marks, unreadable };
  }

  /* ---- bookmarks ---- */
  function bookmarkState(address) {
    checkStatement(address);
    const raw = readItem(BM_PREFIX + address);
    if (raw === null || raw === undefined) return "none";
    return parseBookmark(raw, address) ? "set" : "unreadable";
  }
  function setBookmark(address) {
    checkStatement(address);
    const key = BM_PREFIX + address;
    const raw = readItem(key);
    if (raw !== null && raw !== undefined) {
      const cur = parseBookmark(raw, address);
      if (!cur) throw fail("unreadable", "The stored bookmark here cannot be read, so it was left as it is.");
      return cur;
    }
    const rec = { v: 1, at: address, created: clock() };
    writeVerified(key, JSON.stringify(rec), raw, (t) => parseBookmark(t, address) !== null);
    return rec;
  }
  function putBookmark(address, created) {
    checkStatement(address);
    if (!nonEmpty(created)) throw fail("bad-time", "A bookmark needs a time, so nothing was saved.");
    const key = BM_PREFIX + address;
    const raw = readItem(key);
    if (raw !== null && raw !== undefined) {
      const cur = parseBookmark(raw, address);
      if (!cur) throw fail("unreadable", "The stored bookmark here cannot be read, so it was left as it is.");
      if (cur.created === created) return cur;
    }
    const rec = { v: 1, at: address, created };
    writeVerified(key, JSON.stringify(rec), raw, (t) => parseBookmark(t, address) !== null);
    return rec;
  }
  function clearBookmark(address) {
    checkStatement(address);
    const key = BM_PREFIX + address;
    const raw = readItem(key);
    if (raw === null || raw === undefined) return false;
    if (!parseBookmark(raw, address)) throw fail("unreadable", "The stored bookmark here cannot be read, so it was left as it is.");
    removeItem(key);
    return true;
  }
  function listBookmarks() {
    const bookmarks = [];
    let unreadable = 0;
    for (const key of keysWith(BM_PREFIX)) {
      const address = key.slice(BM_PREFIX.length);
      if (!isAddress(address) || address.includes("~")) { unreadable += 1; continue; }
      const raw = readItem(key);
      if (raw === null || raw === undefined) continue;
      const rec = parseBookmark(raw, address);
      if (rec) bookmarks.push({ address, created: rec.created }); else unreadable += 1;
    }
    bookmarks.sort(byAddress);
    return { bookmarks, unreadable };
  }

  return { markState, setMark, putMark, clearMark, listMarks, bookmarkState, setBookmark, putBookmark, clearBookmark, listBookmarks };
}

/* ---- the pure count: by state, by distance from the final theorem, and the marks whose distance is not known ---- */
export function tally(marks, depthOf) {
  if (typeof depthOf !== "function") throw new TypeError("tally needs a depthOf function.");
  const zero = () => ({ followed: 0, unsure: 0, objected: 0 });
  const total = zero();
  const byDepth = {};
  let unplaced = 0;
  for (const m of marks) {
    if (!MARK_STATES.includes(m.state)) continue;   /* a state outside the enum is counted nowhere, and its distance is not asked about */
    total[m.state] += 1;
    const d = depthOf(m.address);
    if (Number.isInteger(d) && d >= 0) {
      if (!byDepth[d]) byDepth[d] = zero();
      byDepth[d][m.state] += 1;
    } else {
      unplaced += 1;
    }
  }
  return { total, byDepth, unplaced };
}
