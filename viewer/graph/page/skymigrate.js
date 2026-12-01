/* skymigrate.js: migration "v0" of the sky page's own marks (key sky.marks, keyed by star INDEX) into the Reader's Desk marks store, and openMarks, the one entry point that runs the page-record migration (pagemigrate.js) and then this one. A plain ES module: it imports marks.js and pagemigrate.js; no timers.
   What it touches: the storage object it is GIVEN, nothing else; no network door and no page access. A migration decides once, when it is made, whether it was given its data (an array of names and a 64-hex hash string): if not, run() waits (reads and writes nothing) and never re-reads its options, so a page that gets its data later makes a NEW migration (openMarks does, on every call). It reads sky.marks and never changes or removes it. That is load-bearing: an entry that is not kept (a shape the sky never writes, an over-cap map, a record the store already holds) survives only in sky.marks, so nothing else may clear sky.marks.
   EVERY CALL RUNS (the sky page goes on writing sky.marks). The seen set of pagemigrate.js holds the (index, word) pairs already decided, apart from the page pairs; a decided pair is never acted on again, so a mark removed through marks.js stays removed. SUNSET: the re-run stays until release 0.3, then becomes run-once.
   It writes only marks (through marks.js), UNPLACED_KEY and the seen set. A mark is written before its pair is recorded. A run with nothing new writes nothing.
   It places marks only when the build's node_order_sha256 is beta 0's (BETA0_SHA) and names is an array: index -> names[index], understood -> followed, not sure -> unsure, objected -> objected, time SENTINEL (older than every real mark), step null.
   A sky mark NEVER overwrites a mark the store already holds (a mark with the same word and the SENTINEL time counts as this migration's own work). Everything it cannot place goes into UNPLACED_KEY exactly as read (raw key, raw value); "in progress" is never a mark, so it is kept raw too.
   DECIDED, so recorded: a pair that was placed; a pair whose star holds a mark, whether or not the unplaced record can take it; any other pair once the unplaced record holds it. NOT recorded, so tried again on every run: every pair under a hash that does not match; a pair that is neither placed nor held and that the unplaced record cannot take.
   THE UNPLACED RECORD is written only when the key is missing or holds a record with no marks. A record with marks is never changed (it may be another browser's, loaded from a file). An entry counts as kept by such a record only when the record is usable, names the same build, and holds that index with that word. Any other entry stays only in sky.marks and is counted in notKept; a held one is counted by the one run that decides it.
   If a held pair is recorded before the unplaced record could be written (a failed put), it is listed in skyOwed and a later run with the right data still offers it to the record.
   openMarks passes the page migration's pending addresses as defer: a sky pair for one of them is left undecided, and the unplaced record waits with it, so a page mark whose put failed is not replaced by the sky's word.
   Every storage call that can throw is guarded; run() never throws: it answers { ok:false, code, message }. */
import { createMarks, isAddress } from "./marks.js";
import { createPageMigration, readSeen, recordSeen, pairKey, failure, SENTINEL } from "./pagemigrate.js";

export { SENTINEL };
export const SKY_KEY = "sky.marks";
export const UNPLACED_KEY = "rdesk.v1.unplaced_sky_marks";
export const BETA0_SHA = "35b218050b12f188b0b9f582d292e35dffaa8f32244e90d8f107a8e6a83b4795";

const WORDS = Object.freeze({ understood: "followed", "not sure": "unsure", objected: "objected" });
const KEY_RE = /^[0-9]{1,6}$/;
const WORD_MAX = 32;
const UNPLACED_MAX_KEYS = 12000;
const UNPLACED_MAX_BYTES = 262144;
const INDEX_RE = /^(0|[1-9][0-9]*)$/;
const cpLen = (s) => { let n = 0; for (const _c of s) n += 1; return n; };
/* the UTF-8 length of a string by code point (no Buffer or TextEncoder needed) */
function utf8Length(s) {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1; else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length && s.charCodeAt(i + 1) >= 0xdc00 && s.charCodeAt(i + 1) <= 0xdfff) { n += 4; i += 1; } else n += 3;
  }
  return n;
}
const HEX64 = /^[0-9a-f]{64}$/;
const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
/* what the sky could have written: a key of 1 to 6 digits and a string word of at most 32 code points */
const isKeepable = (k, v) => KEY_RE.test(k) && typeof v === "string" && cpLen(v) <= WORD_MAX;
/* a stored unplaced record -> { hash, marks }, or null: version 1, the hash member present and null or 64 lower-case hex, marks a plain object. A record that is unreadable by those rules is never replaced. */
function readRecord(text) {
  try {
    const o = JSON.parse(text);
    if (!isObj(o) || o.v !== 1) return null;
    if (!Object.prototype.hasOwnProperty.call(o, "node_order_sha256") || !(o.node_order_sha256 === null || (typeof o.node_order_sha256 === "string" && HEX64.test(o.node_order_sha256)))) return null;
    return isObj(o.marks) ? { hash: o.node_order_sha256, marks: o.marks } : null;
  } catch (_e) { return null; }
}
/* a record with no marks carries nothing to protect */
const isEmptyRecord = (text) => { const r = readRecord(text); return r !== null && Object.keys(r.marks).length === 0; };
/* which entries a stored text keeps. Only a record the profile store can use counts (within the caps, every entry of the sky's shape), and only for the same build */
function keeperOf(text, hash) {
  const r = utf8Length(text) > UNPLACED_MAX_BYTES ? null : readRecord(text);
  const keys = r === null ? [] : Object.keys(r.marks);
  const usable = r !== null && r.hash === hash && keys.length <= UNPLACED_MAX_KEYS && keys.every((k) => isKeepable(k, r.marks[k]));
  return (k, v) => usable && Object.hasOwn(r.marks, k) && r.marks[k] === v;
}

export function createSkyMigration(options) {
  const opts = options || {};
  const storage = opts.storage || null;
  const names = opts.names;
  const defer = new Set(Array.isArray(opts.defer) ? opts.defer : []);
  /* a page that has not given its data yet (no names array, or no 64-hex hash string) is not evidence of a different build: it waits and retries on the next open; only a present 64-hex hash that differs from beta 0's is a mismatch */
  const hash = opts.nodeOrderSha256; /* read once: the decision is made from one snapshot */
  const dataGiven = Array.isArray(names) && typeof hash === "string" && HEX64.test(hash);
  const hashOk = dataGiven && hash === BETA0_SHA;
  const recordHash = hashOk ? BETA0_SHA : null;

  /* a write that does not read back as the same text is a failure: a pair must never be recorded as kept when the raw mark is not */
  function writeChecked(key, text) {
    storage.setItem(key, text);
    if (storage.getItem(key) !== text) { const e = new Error("write did not stick"); e.code = "storage-unavailable"; throw e; }
  }

  /* offers the entries (a Map index -> word) to the unplaced record; answers the ones it keeps */
  function offer(entries) {
    /* the key count is compared first, so a map over the cap is never serialised; then the text; then what the store already holds */
    const kept = entries.size;
    if (kept === 0 || kept > UNPLACED_MAX_KEYS) return [];
    const sorted = [...entries].sort((a, b) => Number(a[0]) - Number(b[0]) || (a[0] < b[0] ? -1 : 1));
    const text = JSON.stringify({ v: 1, node_order_sha256: recordHash, marks: Object.fromEntries(sorted) });
    if (utf8Length(text) > UNPLACED_MAX_BYTES) return [];
    /* the migration never overwrites a record with marks (Load may have put the other browser's there) */
    const have = storage.getItem(UNPLACED_KEY);
    if (have === null || have === undefined || isEmptyRecord(have)) { writeChecked(UNPLACED_KEY, text); return sorted; }
    const keeps = keeperOf(have, recordHash);
    return sorted.filter(([k, v]) => keeps(k, v));
  }

  function run() {
    if (!storage) return failure(null);
    /* a caller that has not given the build's names or hash yet waits, reading and writing nothing */
    if (!dataGiven) return { ok: true, ran: false, waiting: true };
    try {
      const seen = readSeen(storage).sets;
      const rawText = storage.getItem(SKY_KEY);
      let sky = null;
      let skyUnreadable = false;
      if (rawText !== null && rawText !== undefined) {
        try { sky = JSON.parse(rawText); } catch (_e) { sky = undefined; }
        if (!isObj(sky)) { sky = null; skyUnreadable = true; }
      }
      const unplacedMap = new Map();
      let notKept = 0;
      /* only what the sky could have written is kept; anything else stays in sky.marks, counted */
      const keep = (k, v) => { if (isKeepable(k, v)) unplacedMap.set(k, v); else notKept += 1; };
      const valid = [];
      for (const k of sky ? Object.keys(sky) : []) {
        const word = sky[k];
        if (typeof word === "string" && seen.sky.has(pairKey(k, word))) continue; /* decided */
        if (hashOk && INDEX_RE.test(k) && Number(k) < names.length && typeof word === "string" && Object.hasOwn(WORDS, word) && isAddress(names[Number(k)]) && !names[Number(k)].includes("~")) valid.push({ k, word, address: names[Number(k)] });
        else keep(k, word);
      }
      valid.sort((a, b) => Number(a.k) - Number(b.k));

      const decided = [];       /* the pair keys to record */
      const heldNow = [];       /* the held pairs of this run: owed to the unplaced record until its step is done */
      let paid = [];
      let settled = false;
      let placed = 0;
      let deferred = 0;
      let unplaced = 0;
      let error = null;
      try {
        if (valid.length > 0) {
          const marks = createMarks({ storage });
          const held = new Map(marks.listMarks().marks.map((m) => [m.address, m]));
          const counted = new Set();
          for (const { k, word, address } of valid) {
            if (defer.has(address)) { deferred += 1; continue; }
            const state = WORDS[word];
            const cur = held.get(address);
            const pair = pairKey(k, word);
            if (cur ? cur.state === state && cur.updated === SENTINEL : marks.markState(address) === "none") {
              if (!cur) { marks.putMark(address, state, SENTINEL); held.set(address, { address, state, updated: SENTINEL }); }
              if (!counted.has(address)) { counted.add(address); placed += 1; }
            } else {
              keep(k, word); /* a held mark, readable or not, is never touched */
              heldNow.push(pair);
            }
            decided.push(pair);
          }
        }
        /* the unplaced record. While a pair is deferred it is not written: written now, it could not take that pair later */
        if (deferred === 0) {
          /* what is owed from an earlier run comes first, as it would have in the record that run meant to write; an owed index means beta 0's star, so it waits for that build */
          const owed = hashOk ? [...seen.skyOwed] : [];
          const entries = new Map(owed.map((t) => JSON.parse(t)).filter(([k, v]) => isKeepable(k, v)));
          for (const [k, v] of unplacedMap) {
            if (entries.has(k) && entries.get(k) !== v) notKept += 1; else entries.set(k, v);
          }
          const keptEntries = offer(entries);
          unplaced = keptEntries.length;
          notKept += entries.size - unplaced;
          /* under another build nothing is recorded: those pairs stay open for a call with the right data */
          if (hashOk) { for (const [k, v] of keptEntries) decided.push(pairKey(k, v)); paid = owed; }
          settled = true;
        }
      } catch (e) {
        error = e;
      }
      /* after the puts, and also after a failed one: only what was decided is recorded */
      try { recordSeen(storage, { sky: decided, skyOwed: settled ? [] : heldNow }, paid); } catch (e) { if (error === null) error = e; }
      if (error !== null) return failure(error);
      return { ok: true, ran: true, placed, unplaced, notKept, deferred, mismatch: !hashOk, skyUnreadable };
    } catch (e) {
      return failure(e);
    }
  }
  return { run };
}

/* THE ONE ENTRY POINT of the pages: the page records first, then sky.marks (so when both name one star, the star page's mark is the one kept), then the marks store. Safe to call at any time (the page calls it again before it builds a profile to save). Neither migration's failure stops the other, and nothing is thrown: each report says what happened. */
export function openMarks(options) {
  const opts = options || {};
  const storage = opts.storage || null;
  const guarded = (f) => { try { return f(); } catch (e) { return failure(e); } };
  const pageMigration = guarded(() => createPageMigration({ storage }).run());
  const skyMigration = guarded(() => createSkyMigration({ storage, names: opts.names, nodeOrderSha256: opts.nodeOrderSha256, defer: pageMigration.pending }).run());
  return { marks: createMarks({ storage }), pageMigration, skyMigration };
}
