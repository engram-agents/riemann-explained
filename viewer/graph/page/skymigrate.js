/* skymigrate.js: migration "v0" of the sky page's own marks (key sky.marks, keyed by star INDEX) into the Reader's Desk marks store. A plain ES module: a leaf, its only import is marks.js; no timers.
   What it touches: the storage object it is GIVEN, nothing else; no network door and no page access. A migration decides once, when it is made, whether it was given its data (an array of names and a 64-hex hash string): if not, run() waits (writes nothing, flag unset) and never re-reads its options, so a page that gets its data later makes a NEW migration (openMarks does, on every call). It reads sky.marks and never changes or removes it. That is load-bearing: an entry that is not kept (a shape the sky never writes, an over-cap map, a record the store already holds) survives only in sky.marks, and the flag stops a retry, so nothing else may clear sky.marks.
   It writes only marks (through marks.js), UNPLACED_KEY and MIGRATED_KEY. The flag MIGRATED_KEY is written LAST, only after every put landed, so a failed run is simply run again.
   It places marks only when the build's node_order_sha256 is beta 0's (BETA0_SHA) and names is an array: index -> names[index], understood -> followed, not sure -> unsure, objected -> objected, time SENTINEL (older than every real mark), step null.
   Everything it cannot place goes into UNPLACED_KEY exactly as read (raw key, raw value), and is never dropped. A sky mark never overwrites a mark the store already holds, except that a mark this migration placed earlier counts as its own work.
   Every storage call that can throw is guarded; run() never throws: it answers { ok:false, code, message } and leaves the flag unset. "in progress" is never a mark, so it is kept raw too. */
import { createMarks, isAddress } from "./marks.js";

export const SKY_KEY = "sky.marks";
export const UNPLACED_KEY = "rdesk.v1.unplaced_sky_marks";
export const MIGRATED_KEY = "rdesk.v1.migrated";
export const SENTINEL = "1970-01-01T00:00:00Z";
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
/* a stored record that the store bridge reads as having NO marks carries nothing to protect: version 1, the hash member present and null or 64 lower-case hex, marks a plain object with no keys. A record that is unreadable by those rules is never replaced. */
const HEX64 = /^[0-9a-f]{64}$/;
function isEmptyRecord(text) {
  try {
    const o = JSON.parse(text);
    if (o === null || typeof o !== "object" || Array.isArray(o) || o.v !== 1) return false;
    if (!Object.prototype.hasOwnProperty.call(o, "node_order_sha256") || !(o.node_order_sha256 === null || (typeof o.node_order_sha256 === "string" && HEX64.test(o.node_order_sha256)))) return false;
    return o.marks !== null && typeof o.marks === "object" && !Array.isArray(o.marks) && Object.keys(o.marks).length === 0;
  } catch (_e) { return false; }
}
const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const isQuota = (e) => !!e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014);

/* one failure, as a plain answer: storage-full for a quota error (also as marks.js reports it), else storage-unavailable */
function failure(e) {
  const full = isQuota(e) || (!!e && e.code === "storage-full");
  return {
    ok: false,
    code: full ? "storage-full" : "storage-unavailable",
    message: full ? "The browser's storage for this page is full, so the earlier marks were not moved yet." : "This browser is not letting the page read or keep its marks, so the earlier marks were not moved yet.",
  };
}

export function createSkyMigration(options) {
  const opts = options || {};
  const storage = opts.storage || null;
  const names = opts.names;
  /* a page that has not given its data yet (no names array, or no 64-hex hash string) is not evidence of a different build: it waits and retries on the next open; only a present 64-hex hash that differs from beta 0's is a mismatch (Ariadne 43855) */
  const hash = opts.nodeOrderSha256; /* read once: the decision is made from one snapshot */
  const dataGiven = Array.isArray(names) && typeof hash === "string" && HEX64.test(hash);
  const hashOk = dataGiven && hash === BETA0_SHA;

  /* a write that does not read back as the same text is a failure: the raw marks must never be lost behind a flag that says they were kept */
  function writeChecked(key, text) {
    storage.setItem(key, text);
    if (storage.getItem(key) !== text) { const e = new Error("write did not stick"); e.code = "storage-unavailable"; throw e; }
  }

  function run() {
    if (!storage) return failure(null);
    /* a caller that has not given the build's names or hash yet must not burn the one run: it waits, writing nothing */
    if (!dataGiven) return { ok: true, ran: false, waiting: true };
    try {
      if (storage.getItem(MIGRATED_KEY) != null) return { ok: true, ran: false };
      const rawText = storage.getItem(SKY_KEY);
      let sky = null;
      let skyUnreadable = false;
      if (rawText !== null && rawText !== undefined) {
        try { sky = JSON.parse(rawText); } catch (_e) { sky = undefined; }
        if (!isObj(sky)) { sky = null; skyUnreadable = true; }
      }
      const keys = sky ? Object.keys(sky) : [];
      const unplacedMap = new Map();
      let notKept = 0;
      /* only what the sky could have written is kept: a key of 1 to 6 digits and a string word of at most 32 code points; anything else stays in sky.marks, counted */
      const keep = (k, v) => { if (KEY_RE.test(k) && typeof v === "string" && cpLen(v) <= WORD_MAX) unplacedMap.set(k, v); else notKept += 1; };
      let placed = 0;
      const counted = new Set();
      if (!hashOk) {
        for (const k of keys) keep(k, sky[k]);
      } else {
        const marks = createMarks({ storage });
        const held = new Map(marks.listMarks().marks.map((m) => [m.address, m]));
        const valid = [];
        for (const k of keys) {
          if (INDEX_RE.test(k) && Number(k) < names.length && typeof sky[k] === "string" && Object.hasOwn(WORDS, sky[k]) && isAddress(names[Number(k)]) && !names[Number(k)].includes("~")) valid.push(k);
          else keep(k, sky[k]);
        }
        valid.sort((a, b) => Number(a) - Number(b));
        for (const k of valid) {
          const address = names[Number(k)];
          const state = WORDS[sky[k]];
          const cur = held.get(address);
          if (cur) {
            if (cur.state === state && cur.updated === SENTINEL) { if (!counted.has(address)) { counted.add(address); placed += 1; } } else keep(k, sky[k]);
          } else if (marks.markState(address) !== "none") {
            keep(k, sky[k]); /* a stored mark that cannot be read is never touched */
          } else {
            marks.putMark(address, state, SENTINEL);
            held.set(address, { address, state, updated: SENTINEL });
            counted.add(address);
            placed += 1;
          }
        }
      }
      let kept = unplacedMap.size;
      if (kept > 0) {
        /* the key count is compared first, so a map over the cap is never serialised; then the text; then what the store already holds */
        if (kept > UNPLACED_MAX_KEYS) { notKept += kept; kept = 0; } else {
          const text = JSON.stringify({ v: 1, node_order_sha256: hashOk ? BETA0_SHA : null, marks: Object.fromEntries(unplacedMap) });
          if (utf8Length(text) > UNPLACED_MAX_BYTES) { notKept += kept; kept = 0; } else {
            /* the migration never overwrites a record the store already holds (Load may have put the other browser's there): only a missing key, a record with no marks, or its own earlier identical write is written */
            const have = storage.getItem(UNPLACED_KEY);
            if (have === null || have === undefined || isEmptyRecord(have)) writeChecked(UNPLACED_KEY, text);
            else if (have !== text) { notKept += kept; kept = 0; }
          }
        }
      }
      writeChecked(MIGRATED_KEY, JSON.stringify({ v: 1 }));
      return { ok: true, ran: true, placed, unplaced: kept, notKept, mismatch: !hashOk, skyUnreadable };
    } catch (e) {
      return failure(e);
    }
  }
  return { run };
}

/* the marks store the star page uses, after the migration has had its one chance; a failed migration is reported in .migration, never thrown */
export function openMarks(options) {
  const opts = options || {};
  const migration = createSkyMigration(opts).run();
  return { marks: createMarks({ storage: opts.storage || null }), migration };
}
