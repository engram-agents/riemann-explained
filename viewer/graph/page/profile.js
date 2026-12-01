/* profile.js, PART A: reading a profile file (profile design v1.3, sections 2 and 4). A plain ES module: a leaf, no build step, no timers, no module state.
   It reads one string and touches nothing else: no storage, no network, no page. readProfile(text, opts) never throws. A refusal is { ok:false, code, message, section?, index? }; a success is { ok:true, profile, report }.
   The contract and its cells live in test/profile.test.mjs. Writing a profile, merging, and the bridge to the store are later parts.
   The text is parsed once, by scanProfile (profilescan.js). This module works on that parsed value and on each member's raw slice, and parses nothing itself.
   The section `maps` (star maps v1.3, section 5) is a list whose array is named `maps`, with its own limits (2 MiB of raw text, 200 stars, 50 maps held at a Load). It is OPTIONAL: it is in a model, and written, only when it holds a map, so a file with none reads and writes as it did before. Maps are held in id order. Cells: test/maps_profile.test.mjs.
   One known section is RESERVED, local_readings (a later feature stores a reader's own readings there): this build neither shows it nor reads it for meaning. It must be a versioned object like any known section, and is then carried like a kept section (its raw text, written back byte-equal) with reason "reserved" ("newer" when its v is above the current one). It has its own limit, LOCAL_READINGS_MAX: neither KEPT_MAX_EACH nor KEPT_MAX_TOTAL applies to it, it takes nothing from that total, and it is never listed as unknown. Its cells live in test/profile_fixtures.test.mjs. */
import { isAddress } from "./marks.js";
import { parseNoteRecord, MAX_NOTE_CHARS } from "./privatenotes.js";
import { scanProfile, MAX_BYTES } from "./profilescan.js";

export const ENVELOPE_V = 1;
export const KEPT_MAX_EACH = 262144;
export const KEPT_MAX_TOTAL = 1048576;
/* the limit of the local_readings section's raw text, in UTF-8 bytes */
export const LOCAL_READINGS_MAX = 2097152;
/* each released version of a section has a fixture in test/fixtures/profile/ that is never edited */
export const SECTION_VERSIONS = Object.freeze({ marks: 1, notes: 1, bookmarks: 1, opened: 1, stopped: 1, settings: 1, unplaced_sky_marks: 1, maps: 1, local_readings: 1 });
/* one source for every refusal sentence; none holds file text, a path or a stack */
export const MESSAGES = Object.freeze({
  "bad-input": "The profile input is not in the expected form: reading needs the text as a string and a whole number of bytes; saving needs a profile object, a list of kept sections, and a valid save time.",
  "bad-model": "This profile cannot be saved because it would not read back exactly as it is, so nothing was written.",
  "too-big-to-save": "The profile is larger than the 10 MiB limit, so it was not saved.",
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
  "wrong-format": "This is not a Reader's Desk profile file, or its format marker is missing or wrong.",
  "newer-envelope": "This file uses a newer profile format. Update the reader and try again. Nothing in this browser or in the file was changed.",
  "bad-section": "A section of the profile file has a missing or invalid version, or is not an object.",
  "missing-migration": "A section of the profile file is older than this reader knows, and it cannot be brought up to date.",
  "kept-too-big": "The profile file carries sections this reader does not know, and they are too large to keep safely.",
  "local-readings-too-big": "The local readings in this profile file are too large to keep, so the file was not read.",
  "internal": "The profile file could not be read because of an internal error."
});

/* the known sections that are read into model.sections; the reserved one is not among them */
const SECTION_NAMES = ["marks", "notes", "bookmarks", "opened", "stopped", "settings", "unplaced_sky_marks", "maps"];
/* a section that is in a model only when it holds something: with none it is absent, so a file with no maps reads exactly as it did before maps existed */
const OPTIONAL = ["maps"];
const MAPS_MAX_BYTES = 2097152;
const MAPS_MAX_STARS = 200;
const MAPS_NAME_MAX = 60;
const RESERVED = "local_readings";
const OPENED_MAX = 20;
const NOTE_KEYS = ["v", "id", "created", "updated", "anchor", "text", "copy_of"];
const TOP_KEYS = ["format", "v", "saved", "written_by", "proof", "sections"];
/* the mark words, from least to most doubtful: merge and the store both settle a tie by this order */
export const MARK_WORDS = Object.freeze(["followed", "not sure", "objected"]);
const HEX12 = /^[0-9a-f]{12}$/;
const HEX64 = /^[0-9a-f]{64}$/;
const SKY_KEY = /^[0-9]{1,6}$/;
const SKY_MAX_KEYS = 12000;
const SKY_MAX_BYTES = 262144;
const SKY_MAX_WORD = 32;
const ISO = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(\.\d{1,3})?Z$/;

const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isPlain = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const isWhole = (x) => typeof x === "number" && Number.isInteger(x) && x >= 1;
/* written_by and proof are shown to a person: a C0 or C1 control character (LF and TAB aside) makes the string unusable */
const CONTROL_RE = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/;
const shownText = (s, max) => typeof s === "string" && cpLen(s) <= max && !CONTROL_RE.test(s);
const cpLen = (s) => { let n = 0; for (const _c of s) n += 1; return n; };
const extraKeys = (o, allowed) => Object.keys(o).filter((k) => !allowed.includes(k)).length;

/* the UTF-8 length of a string by code point (Buffer does not exist in a browser); a lone surrogate counts 3 like the encoder's U+FFFD */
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

/* an ISO time: the text shape AND a real calendar date, checked by hand (no Date parsing) */
function isTime(x) {
  if (typeof x !== "string") return false;
  const m = ISO.exec(x);
  if (!m) return false;
  const [y, mo, d, h, mi, sec] = m.slice(1, 7).map(Number);
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  if (mo < 1 || mo > 12) return false;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1];
  return d >= 1 && d <= days && h <= 23 && mi <= 59 && sec <= 59;
}
const isStar = (s) => isAddress(s) && !s.includes("~");
const isStep = (s) => s === null || (typeof s === "string" && HEX12.test(s));

/* a failure inside a section walk; caught once in readProfile and turned into a refusal */
class Refuse extends Error {
  constructor(code, section) { super(code); this.code = code; this.section = section; }
}
const refuseAt = (code, section) => new Refuse(code, section);

/* a time as a comparable text, for any number of fraction digits: the part before the fraction has a fixed width, and the fraction keeps no trailing zeros, so text order is time order and "…:00Z", "…:00.0Z" and "…:00.000Z" are equal */
const timeKey = (t) => t.replace(/(?:\.(\d+))?Z$/, (_m, f) => "." + (f || "").replace(/0+$/, ""));
/* -1, 0 or 1 as a is earlier than, the same instant as, or later than b. THE comparison of two times: merge and the store use it too */
export function compareTimes(a, b) {
  const x = timeKey(String(a)), y = timeKey(String(b));
  return x < y ? -1 : x > y ? 1 : 0;
}
/* an item the reader could not load: it is listed, with its data spelled canonically, and nothing else is affected. The original spacing of an item is not kept. */
/* maps in id order (UTF-16 code-unit order, the order the stores list by) */
const byId = (items) => items.slice().sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
const unreadableItem = (section, index, reason, item) => ({ section, index, reason, text: JSON.stringify(item) });

/* Each known section is REBUILT field by field from a whitelist, never copied: an unknown field, or anything the file smuggled in beside the known ones, cannot reach the model. */
function itemsOf(value, name, key = "items") {
  if (!hasOwn(value, key) || !Array.isArray(value[key])) throw refuseAt("bad-section", name);
  return value[key];
}
/* shape(it) returns the rebuilt item, null for an "in progress" mark (dropped, counted apart) or undefined for a malformed one (unreadable) */
function eachItem(value, name, fields, shape, report, unreadable, key = "items") {
  const out = [];
  const items = itemsOf(value, name, key);
  report.dropped.fields += extraKeys(value, ["v", key]);
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const kept = isPlain(it) ? shape(it) : undefined;
    if (kept === null) continue;
    if (kept === undefined) { unreadable.push(unreadableItem(name, i, "bad-item", it)); continue; }
    // unknown fields are counted later, only for an item that ends up loaded (see place)
    out.push({ rec: kept, index: i, orig: it, extra: extraKeys(it, fields) });
  }
  return out;
}
/* The same entry twice: the later time survives; equal times load neither (the reader cannot tell which is right). The survivor keeps its own place. */
function resolveDuplicates(entries, keyOf, timeOf, name, unreadable) {
  const groups = new Map();
  for (const e of entries) {
    const k = keyOf(e.rec);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(e);
  }
  const lost = [];
  const survivors = new Set(entries);
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const best = g.reduce((m, e) => (timeKey(timeOf(e.rec)) > m ? timeKey(timeOf(e.rec)) : m), "");
    const top = g.filter((e) => timeKey(timeOf(e.rec)) === best);
    for (const e of g) if (top.length > 1 || e !== top[0]) { survivors.delete(e); lost.push(e); }
  }
  lost.sort((x, y) => x.index - y.index);
  for (const e of lost) unreadable.push(unreadableItem(name, e.index, "duplicate", e.orig));
  return entries.filter((e) => survivors.has(e));
}
/* the final loaded list: only now are an item's unknown fields counted, so a duplicate loser, a bad item or an item cut by a cap adds nothing */
function place(entries, report) {
  for (const e of entries) report.dropped.fields += e.extra;
  return entries.map((e) => e.rec);
}
const FIELDS = {
  marks: ["star", "step", "mark", "updated"],
  bookmarks: ["star", "added"],
  opened: ["star", "last"],
  maps: ["id", "destination", "name", "stars", "created", "updated"]
};
const BUILDERS = {
  marks(value, report, cur, un) {
    const entries = eachItem(value, "marks", FIELDS.marks, (it) => {
      if (it.mark === "in progress") { report.dropped.inProgress += 1; return null; }
      if (!isStar(it.star) || !isStep(it.step) || !MARK_WORDS.includes(it.mark) || !isTime(it.updated)) return undefined;
      return { star: it.star, step: it.step, mark: it.mark, updated: it.updated };
    }, report, un);
    return { v: cur, items: place(resolveDuplicates(entries, (m) => m.star + "\u0000" + (m.step === null ? "" : m.step), (m) => m.updated, "marks", un), report) };
  },
  notes(value, report, cur, un) {
    const entries = eachItem(value, "notes", NOTE_KEYS, (it) => {
      try {
        const rec = parseNoteRecord(it);
        /* the notes rules hold for a loaded note: not blank, at most MAX_NOTE_CHARS code points */
        if (/^\s*$/.test(rec.text) || cpLen(rec.text) > MAX_NOTE_CHARS) return undefined;
        return rec;
      } catch (_e) { return undefined; }
    }, report, un);
    return { v: cur, items: place(resolveDuplicates(entries, (n) => n.id, (n) => n.updated, "notes", un), report) };
  },
  bookmarks(value, report, cur, un) {
    const entries = eachItem(value, "bookmarks", FIELDS.bookmarks, (it) => {
      if (!isStar(it.star) || !isTime(it.added)) return undefined;
      return { star: it.star, added: it.added };
    }, report, un);
    return { v: cur, items: place(resolveDuplicates(entries, (b) => b.star, (b) => b.added, "bookmarks", un), report) };
  },
  opened(value, report, cur, un) {
    const entries = eachItem(value, "opened", FIELDS.opened, (it) => {
      if (!isStar(it.star) || !isTime(it.last)) return undefined;
      return { star: it.star, last: it.last };
    }, report, un);
    const items = resolveDuplicates(entries, (o) => o.star, (o) => o.last, "opened", un);
    // an over-long list loses only its tail, and says so
    if (items.length > OPENED_MAX) { report.dropped.items += items.length - OPENED_MAX; items.length = OPENED_MAX; }
    return { v: cur, items: place(items, report) };
  },
  stopped(value, report, cur, un) {
    if (!isStar(value.star) || !isStep(value.step) || !isTime(value.at)) { un.push(unreadableItem("stopped", -1, "bad-item", value)); return null; }
    report.dropped.fields += extraKeys(value, ["v", "star", "step", "at"]);
    return { v: cur, star: value.star, step: value.step, at: value.at };
  },
  /* a single value like stopped; raw is the member's own text, so the byte cap is measured on the text as it stands in the file. Any fault makes only this section unreadable (null, listed). */
  unplaced_sky_marks(value, report, cur, un, raw) {
    const unreadable = () => { un.push(unreadableItem("unplaced_sky_marks", -1, "bad-item", value)); return null; };
    const marks = value.marks, hash = value.node_order_sha256;
    if (utf8Length(raw) > SKY_MAX_BYTES) return unreadable();
    if (!hasOwn(value, "marks") || !isPlain(marks) || !hasOwn(value, "node_order_sha256")) return unreadable();
    if (hash !== null && !(typeof hash === "string" && HEX64.test(hash))) return unreadable();
    const keys = Object.keys(marks);
    if (keys.length > SKY_MAX_KEYS) return unreadable();
    const out = {};
    for (const k of keys) {
      if (!SKY_KEY.test(k) || typeof marks[k] !== "string" || cpLen(marks[k]) > SKY_MAX_WORD) return unreadable();
      out[k] = marks[k];
    }
    /* a section with no marks has nothing to keep: it reads as null (readable, counted 0), so an empty section never exists in a model */
    if (keys.length === 0) return null;
    report.dropped.fields += extraKeys(value, ["v", "node_order_sha256", "marks"]);
    return { v: cur, node_order_sha256: hash, marks: out };
  },
  /* a list like bookmarks whose array is named `maps`; raw is the member's own text, so the byte cap is measured on the text as it stands in the file. Over the cap, only this section is unreadable (null, listed). With no map loaded it reads as null: the section is then absent from the model. */
  maps(value, report, cur, un, raw) {
    if (utf8Length(raw) > MAPS_MAX_BYTES) { un.push(unreadableItem("maps", -1, "bad-item", value)); return null; }
    const entries = eachItem(value, "maps", FIELDS.maps, (it) => {
      if (typeof it.id !== "string" || it.id !== it.destination || !isStar(it.destination)) return undefined;
      const stars = it.stars;
      if (!Array.isArray(stars) || stars.length > MAPS_MAX_STARS || !stars.every(isStar) || new Set(stars).size !== stars.length || !stars.includes(it.destination)) return undefined;
      if (!shownText(it.name, MAPS_NAME_MAX) || it.name === "" || !isTime(it.created) || !isTime(it.updated)) return undefined;
      return { id: it.id, destination: it.destination, name: it.name, stars: stars.slice(), created: it.created, updated: it.updated };
    }, report, un, "maps");
    const items = place(resolveDuplicates(entries, (m) => m.id, (m) => m.updated, "maps", un), report);
    if (items.length === 0) return null;
    return { v: cur, maps: byId(items) };
  },
  settings(value, report, cur) {
    if (!hasOwn(value, "values") || !isPlain(value.values)) throw refuseAt("bad-section", "settings");
    // no setting exists yet: every key inside values is an unknown field
    report.dropped.fields += extraKeys(value, ["v", "values"]) + Object.keys(value.values).length;
    return { v: cur, values: {} };
  }
};
const emptySection = (name, cur) => (name === "stopped" || name === "unplaced_sky_marks" ? null : name === "settings" ? { v: cur, values: {} } : { v: cur, items: [] });

/* an older section goes up one version at a time through pure steps; a missing, throwing or non-object step leaves no way up */
function migrate(value, name, from, to, migrations, report) {
  let v = value;
  for (let f = from; f < to; f++) {
    const table = migrations && hasOwn(migrations, name) ? migrations[name] : null;
    const step = table && hasOwn(table, f) ? table[f] : null;
    if (typeof step !== "function") throw refuseAt("missing-migration", name);
    let next;
    try { next = step(v); } catch (_e) { throw refuseAt("missing-migration", name); }
    if (!isPlain(next)) throw refuseAt("missing-migration", name);
    v = next;
  }
  report.migrated.push({ section: name, from, to });
  return v;
}

function readEnvelope(parsed, report) {
  if (parsed.format !== "rdesk-profile" || !isWhole(parsed.v)) throw refuseAt("wrong-format");
  if (parsed.v > ENVELOPE_V) throw refuseAt("newer-envelope");
  report.dropped.fields += extraKeys(parsed, TOP_KEYS);
  let saved = null, writtenBy = "", proof = null;
  if (hasOwn(parsed, "saved")) { if (isTime(parsed.saved)) saved = parsed.saved; else report.dropped.fields += 1; }
  if (hasOwn(parsed, "written_by")) { if (shownText(parsed.written_by, 80)) writtenBy = parsed.written_by; else report.dropped.fields += 1; }
  if (hasOwn(parsed, "proof")) {
    const p = parsed.proof;
    const good = isPlain(p) && shownText(p.repo, 200) && shownText(p.commit, 200);
    if (good) { proof = { repo: p.repo, commit: p.commit }; report.dropped.fields += extraKeys(p, ["repo", "commit"]); } else report.dropped.fields += 1;
  }
  return { saved, writtenBy, proof };
}

function read(text, opts) {
  const scan = scanProfile(text, opts && opts.byteLength !== undefined ? { byteLength: opts.byteLength } : undefined);
  if (!scan.ok) return { ok: false, code: scan.code, message: MESSAGES[scan.code] || MESSAGES.internal };
  const versions = opts && isPlain(opts.versions) ? opts.versions : null;
  const migrations = opts && isPlain(opts.migrations) ? opts.migrations : null;
  const report = { dropped: { fields: 0, items: 0, inProgress: 0 }, unknownSections: [], newerSections: [], migrated: [] };
  try {
    const env = readEnvelope(scan.parsed, report);
    const sections = {};
    for (const n of SECTION_NAMES) if (!OPTIONAL.includes(n)) sections[n] = emptySection(n, versions && hasOwn(versions, n) ? versions[n] : SECTION_VERSIONS[n]);
    const kept = [];
    const order = [];
    const unreadable = [];
    let keptTotal = 0;
    // a kept section is carried as the member's raw text and never read again, so what it holds cannot change the model or fail the file
    const keep = (name, reason, raw) => {
      const bytes = utf8Length(raw);
      if (name === RESERVED) {
        /* its own limit only: it takes nothing from the total of the others */
        if (bytes > LOCAL_READINGS_MAX) throw refuseAt("local-readings-too-big", name);
      } else {
        if (bytes > KEPT_MAX_EACH) throw refuseAt("kept-too-big", name);
        keptTotal += bytes;
        if (keptTotal > KEPT_MAX_TOTAL) throw refuseAt("kept-too-big", name);
      }
      kept.push({ name, reason, raw, bytes });
    };
    for (const m of scan.members) {
      order.push(m.name);
      if (m.name !== RESERVED && !SECTION_NAMES.includes(m.name)) { report.unknownSections.push(m.name); keep(m.name, "unknown", m.raw); continue; }
      const cur = versions && hasOwn(versions, m.name) ? versions[m.name] : SECTION_VERSIONS[m.name];
      let value = scan.parsed.sections[m.name];
      if (!isPlain(value) || !isWhole(value.v)) throw refuseAt("bad-section", m.name);
      /* the reserved section is never migrated: nothing here reads its content, so its text stays as it is */
      if (m.name === RESERVED && value.v <= cur) { keep(m.name, "reserved", m.raw); continue; }
      if (value.v > cur) { report.newerSections.push(m.name); keep(m.name, "newer", m.raw); continue; }
      if (value.v < cur) value = migrate(value, m.name, value.v, cur, migrations, report);
      const un = [];
      const built = BUILDERS[m.name](value, report, cur, un, m.raw);
      if (OPTIONAL.includes(m.name) && built === null) delete sections[m.name]; else sections[m.name] = built;
      // file order: this section's entries by position (bad items and duplicate losers interleave); sort is stable
      un.sort((x, y) => x.index - y.index);
      unreadable.push(...un);
    }
    report.unreadable = unreadable.length;
    report.unplacedSkyMarks = sections.unplaced_sky_marks === null ? 0 : Object.keys(sections.unplaced_sky_marks.marks).length;
    return { ok: true, profile: { v: ENVELOPE_V, saved: env.saved, written_by: env.writtenBy, proof: env.proof, sections, kept, order, unreadable }, report };
  } catch (e) {
    if (e instanceof Refuse) {
      const r = { ok: false, code: e.code, message: MESSAGES[e.code] };
      if (e.section !== undefined) r.section = e.section;
      return r;
    }
    throw e;
  }
}

export function readProfile(text, opts) {
  try {
    return read(text, opts);
  } catch (_e) {
    return { ok: false, code: "internal", message: MESSAGES.internal };
  }
}

/* ---- PART B: writing a profile file. The text is built, then read back with readProfile; anything that does not come back exactly is refused. ---- */
const KNOWN_ORDER = ["marks", "notes", "bookmarks", "maps", "opened", "stopped", "settings", "unplaced_sky_marks"];
/* single-value sections: null or absent writes no member */
const SINGLE = ["stopped", "unplaced_sky_marks"];
/* a well-formed unplaced_sky_marks with no marks is never written (it reads back as null): the writer treats it as absent */
const isEmptyUnplaced = (v) => isPlain(v) && v.v === 1 && hasOwn(v, "marks") && isPlain(v.marks) && Object.keys(v.marks).length === 0 && hasOwn(v, "node_order_sha256") && (v.node_order_sha256 === null || (typeof v.node_order_sha256 === "string" && HEX64.test(v.node_order_sha256))) && extraKeys(v, ["v", "node_order_sha256", "marks"]) === 0;

/* a maps section with no map is never written (it reads back as absent): the writer treats it as absent. A written section lists its maps by id. */
const isEmptyMaps = (v) => isPlain(v) && v.v === 1 && Array.isArray(v.maps) && v.maps.length === 0 && extraKeys(v, ["v", "maps"]) === 0;
const absentMaps = (v) => v === undefined || v === null || isEmptyMaps(v);
const inIdOrder = (v) => (isPlain(v) && Array.isArray(v.maps) ? { ...v, maps: byId(v.maps) } : v);

const LONE_SURROGATE = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;
/* plain data: an object or array with the ordinary prototype (or none); a Map, Set, RegExp, Date or class instance is not */
const isPlainData = (o) => { const p = Object.getPrototypeOf(o); return p === null || p === Object.prototype || p === Array.prototype; };

/* structural equality of two JSON-like values, iterative (no recursion on depth) */
function sameValue(a, b) {
  const stack = [[a, b]];
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x === null || y === null || typeof x !== "object" || typeof y !== "object") { if (!Object.is(x, y)) return false; continue; }
    if (!isPlainData(x) || !isPlainData(y)) return false;
    if (Array.isArray(x) !== Array.isArray(y)) return false;
    const kx = Object.keys(x);
    if (kx.length !== Object.keys(y).length) return false;
    for (const k of kx) {
      if (!hasOwn(y, k)) return false;
      stack.push([x[k], y[k]]);
    }
  }
  return true;
}

const refuseWrite = (code) => ({ ok: false, code, message: MESSAGES[code] });

function write(profile, opts) {
  if (!isPlain(profile) || !isPlain(profile.sections) || !Array.isArray(profile.kept) || !isPlain(opts)) return refuseWrite("bad-input");
  const saved = opts.saved, writtenBy = opts.writtenBy;
  if (!isTime(saved)) return refuseWrite("bad-input");
  if (writtenBy !== undefined && (typeof writtenBy !== "string" || cpLen(writtenBy) > 80)) return refuseWrite("bad-input");
  const sections = profile.sections, kept = profile.kept, proof = profile.proof;
  const keptNames = new Set();
  for (const k of kept) if (isPlain(k) && typeof k.name === "string") keptNames.add(k.name);
  const top = ['"format":"rdesk-profile"', '"v":' + ENVELOPE_V, '"saved":' + JSON.stringify(saved)];
  if (writtenBy !== undefined && writtenBy !== "") top.push('"written_by":' + JSON.stringify(writtenBy));
  if (proof !== null && proof !== undefined) {
    if (!isPlain(proof)) return refuseWrite("bad-model");
    top.push('"proof":{"repo":' + JSON.stringify(proof.repo) + ',"commit":' + JSON.stringify(proof.commit) + "}");
  }
  for (const k of kept) if (!isPlain(k) || typeof k.name !== "string" || typeof k.raw !== "string") return refuseWrite("bad-model");
  /* a section name the writer does not know would be dropped silently: refuse it */
  for (const n in sections) if (!KNOWN_ORDER.includes(n)) return refuseWrite("bad-model");
  for (const s of Object.getOwnPropertySymbols(sections)) if (Object.prototype.propertyIsEnumerable.call(sections, s)) return refuseWrite("bad-model");
  /* the text for a given source of known sections; null when a known section cannot be written */
  const build = (src) => {
    const members = [];
    for (const n of KNOWN_ORDER) {
      if (keptNames.has(n)) continue;
      const v = hasOwn(src, n) ? src[n] : undefined;
      if (SINGLE.includes(n) && (v === null || v === undefined || (n === "unplaced_sky_marks" && isEmptyUnplaced(v)))) continue;
      if (n === "maps" && absentMaps(v)) continue;
      const t = JSON.stringify(n === "maps" ? inIdOrder(v) : v);
      if (typeof t !== "string") return null;
      members.push(JSON.stringify(n) + ":" + t);
    }
    for (const k of kept) members.push(JSON.stringify(k.name) + ":" + k.raw);
    return "{\n" + top.join(",\n") + ',\n"sections":{\n' + members.join(",\n") + "\n}\n}\n";
  };
  const first = build(sections);
  if (first === null) return refuseWrite("bad-model");
  const bytes = utf8Length(first);
  if (bytes > MAX_BYTES) return refuseWrite("too-big-to-save");
  /* a lone surrogate would become U+FFFD in a file: refuse before reading back */
  if (LONE_SURROGATE.test(first)) return refuseWrite("bad-model");
  const back = readProfile(first);
  if (!back.ok) return refuseWrite("bad-model");
  const d = back.report.dropped;
  if (d.fields !== 0 || d.items !== 0 || d.inProgress !== 0 || back.report.unreadable !== 0 || back.profile.unreadable.length !== 0) return refuseWrite("bad-model");
  const bp = back.profile;
  if (bp.kept.length !== kept.length) return refuseWrite("bad-model");
  for (let i = 0; i < kept.length; i++) if (bp.kept[i].name !== kept[i].name || bp.kept[i].raw !== kept[i].raw) return refuseWrite("bad-model");
  for (const n of KNOWN_ORDER) {
    const given = hasOwn(sections, n) ? sections[n] : undefined;
    /* an absent single-value section means none, like null */
    const asRead = n === "maps" ? (absentMaps(given) ? undefined : inIdOrder(given)) : SINGLE.includes(n) && (given === undefined || (n === "unplaced_sky_marks" && isEmptyUnplaced(given))) ? null : given;
    if (!sameValue(asRead, bp.sections[n])) return refuseWrite("bad-model");
  }
  if (!sameValue(proof === undefined ? null : proof, bp.proof)) return refuseWrite("bad-model");
  /* the final text is what writing the read-back gives: known sections in the reader's key order (idempotent) */
  const text = build(bp.sections);
  if (text === null || utf8Length(text) !== bytes) return refuseWrite("bad-model");
  return { ok: true, text, bytes };
}

export function writeProfile(profile, opts) {
  try {
    return write(profile, opts);
  } catch (_e) {
    return refuseWrite("bad-model");
  }
}
