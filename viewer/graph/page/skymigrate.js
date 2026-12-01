/* skymigrate.js: migration "v0" of the sky page's own marks (key sky.marks, keyed by star INDEX) into the Reader's Desk marks store, and openMarks, the one entry point that runs the page-record migration (pagemigrate.js) and then this one. A plain ES module: it imports marks.js and pagemigrate.js; no timers.
   What it touches: the storage object it is GIVEN, nothing else; no network door and no page access. A migration decides once, when it is made, whether it was given its data (a NON-EMPTY array of names and a 64-hex hash string; an empty array is what a page holds when its star data did not load): if not, run() waits (reads and writes nothing) and never re-reads its options, so a page that gets its data later makes a NEW migration (openMarks does, on every call). It reads sky.marks and never changes or removes it. That is load-bearing: an entry that is not kept (a shape the sky never writes, an over-cap map, a record the store already holds) survives only in sky.marks, so nothing else may clear sky.marks.
   EVERY CALL RUNS (the sky page goes on writing sky.marks). The seen set of pagemigrate.js holds the (index, word) pairs already decided, apart from the page pairs; a recorded pair is never acted on again, so it cannot bring back a mark that the reader removed through marks.js (a pair not yet recorded can). KNOWN LIMIT, from the same rule: after a removal here, marking the star again on the sky page with the SAME word copies nothing, and no report counts it. SUNSET: the re-run stays until release 0.3, then becomes run-once.
   It writes only marks (through marks.js), UNPLACED_KEY and the seen set. A mark is written before its pair is recorded. First every pair that needs no put (its star holds a mark) is decided and the seen set is written with those pairs, the held ones listed in skyOwed too; then come the puts, then the unplaced record, then the seen set again. So a failed put, or one that leaves no room for the seen set, does not leave a held pair undecided (when the first write of the set fails as well, the last one tries again). A run with nothing new writes nothing.
   It places marks only when the build's node_order_sha256 is beta 0's (BETA0_SHA) and names is a non-empty array: index -> names[index], understood -> followed, not sure -> unsure, objected -> objected, time SKY_SENTINEL (older than every real mark and than SENTINEL, the time of a page-record mark: pagemigrate.js says how the two stamps meet), step null.
   NAMES MUST BE IN THE PAGE'S SPELLING, the one the pages key their records by: the live pages strip a private prefix from the star file's names, n.replace(/^_private\.[^ ]*?\.0\./, ""), before they use them. This module strips nothing and uses names as given, so with the file's spelling one star gets two marks under two names. The hash is judged from nodeOrderSha256 exactly as passed (the build's stored value) and is never computed from names, so stripped names beside that hash place correctly.
   A sky mark NEVER overwrites a mark the store already holds (a mark with the same word and the SKY_SENTINEL time counts as this migration's own work, unless the star is deferred, below; the same word with any other time, the page stamp included, is held). What it does not place it offers to the UNPLACED_KEY record exactly as read (raw key, raw value); "in progress" is never a mark, so it is offered raw too.
   KNOWN LIMIT: a losing sky word reaches that record only when its star already holds a mark as the sky pair is decided. When the sky placed the star in an EARLIER run and a page pair replaces that mark later, the sky word is offered to no record and no report counts it: it stays only in sky.marks.
   DECIDED, so recorded: a pair that was placed; a pair whose star holds a mark, whether or not the unplaced record can take it; any other pair once the unplaced record holds it. NOT recorded, so tried again on every run: every pair under a hash that does not match; a pair that is neither placed nor held and that the unplaced record cannot take.
   THE UNPLACED RECORD is written only when the key is missing or holds a record with no marks. A record with marks is never changed (it may be another browser's, loaded from a file). An entry counts as kept by such a record only when the record is usable, names the same build, and holds that index with that word. "in progress" is never placed under any build, so for it a usable record with no build hash, or with beta 0's, counts too. This holds also when the entries offered are over a cap and nothing can be written. In a report, unplaced counts the entries offered in this run that the record holds when the offer ends; notKept counts the offered ones that the record does not keep, and the entries of a shape the sky never writes. While a pair is deferred nothing is offered. A failed run reports neither count. A recorded pair is looked at no more and is in neither count, except a held one still owed (next line); an entry that stays undecided is counted again by every run that offers it (one of a wrong shape, by every run).
   skyOwed: a held pair is recorded before the unplaced record has been offered it, so the seen set lists it as owed (from the write before the puts; it stays listed when a put fails or a pair is deferred). The first run with the right data that completes an offer, and writes the seen set after it, takes every owed pair off the list WHETHER OR NOT the record keeps it: it is offered once and then dropped. One the record cannot keep is counted in that run's notKept; after that no record the store reads holds it, and no report counts it: it is only in sky.marks, or nowhere if the sky page has changed that star's word since. (If that run cannot write the seen set, the pair stays listed and is offered and counted again.)
   openMarks passes the page migration's pending addresses as defer: a sky pair for one of them whose star holds NO mark is left undecided (one whose star holds a mark is decided as held, never as the sky's own work, since a page mark is still to come there), and the unplaced record waits with a deferred pair, so the sky's word does not stand where a page mark whose put failed is still to come, and the pair can still reach the record once that mark is there.
   Every storage call that can throw is guarded; run() never throws: a failed run answers { ok:false, code, message, notRecorded }. Every answer, a waiting one too, has notRecorded: the pairs this run newly decided that are not in the stored seen set when it ends (all of them when the set cannot be read back), else 0. A skyOwed entry that could not be cleared is not one of them: its pair is already recorded. */
import { createMarks, isAddress } from "./marks.js";
import { createPageMigration, readSeen, recordSeen, countUnrecorded, pairKey, failure, SENTINEL, SKY_SENTINEL } from "./pagemigrate.js";

export { SENTINEL, SKY_SENTINEL };
export const SKY_KEY = "sky.marks";
export const UNPLACED_KEY = "rdesk.v1.unplaced_sky_marks";
export const BETA0_SHA = "35b218050b12f188b0b9f582d292e35dffaa8f32244e90d8f107a8e6a83b4795";

const WORDS = Object.freeze({ understood: "followed", "not sure": "unsure", objected: "objected" });
const KEY_RE = /^[0-9]{1,6}$/;
const WORD_MAX = 32;
const IN_PROGRESS = "in progress";   /* the sky's word that is never a mark, under any build */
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
/* which entries a stored text keeps. Only a record the profile store can use counts (within the caps, every entry of the sky's shape), and only for the same build; "in progress" is kept as well by a record with no build hash or with beta 0's */
function keeperOf(text, hash) {
  const r = typeof text !== "string" || utf8Length(text) > UNPLACED_MAX_BYTES ? null : readRecord(text);
  const keys = r === null ? [] : Object.keys(r.marks);
  const usable = r !== null && keys.length <= UNPLACED_MAX_KEYS && keys.every((k) => isKeepable(k, r.marks[k]));
  const buildFits = (v) => r.hash === hash || (v === IN_PROGRESS && (r.hash === null || r.hash === BETA0_SHA));
  return (k, v) => usable && buildFits(v) && Object.hasOwn(r.marks, k) && r.marks[k] === v;
}

export function createSkyMigration(options) {
  const opts = options || {};
  const storage = opts.storage || null;
  const names = opts.names;
  const defer = new Set(Array.isArray(opts.defer) ? opts.defer : []);
  /* a page that has not given its data yet (no names array or an empty one, or no 64-hex hash string) is not evidence of a different build: it waits and retries on the next open; only a present 64-hex hash that differs from beta 0's is a mismatch */
  const hash = opts.nodeOrderSha256; /* read once: the decision is made from one snapshot */
  const dataGiven = Array.isArray(names) && names.length > 0 && typeof hash === "string" && HEX64.test(hash);
  const hashOk = dataGiven && hash === BETA0_SHA;
  const recordHash = hashOk ? BETA0_SHA : null;

  /* a write that does not read back as the same text is a failure: a pair must never be recorded as kept when the raw mark is not */
  function writeChecked(key, text) {
    storage.setItem(key, text);
    if (storage.getItem(key) !== text) { const e = new Error("write did not stick"); e.code = "storage-unavailable"; throw e; }
  }

  /* the text of a record with these entries (a Map index -> word), or null when it would be over a cap */
  function recordText(entries) {
    /* the key count is compared first, so a map over the cap is never serialised; then the text */
    const kept = entries.size;
    if (kept > UNPLACED_MAX_KEYS) return null;
    const text = JSON.stringify({ v: 1, node_order_sha256: recordHash, marks: Object.fromEntries(entries) });
    return utf8Length(text) > UNPLACED_MAX_BYTES ? null : text;
  }

  /* offers the pairs [index, word] to the unplaced record; answers the ones it holds afterwards. Where two share an index, the first is the one written */
  function offer(pairs) {
    if (pairs.length === 0) return [];
    const entries = new Map();
    for (const [k, v] of pairs) if (!entries.has(k)) entries.set(k, v);
    const text = recordText(entries);
    const have = storage.getItem(UNPLACED_KEY);
    /* the migration never overwrites a record with marks (Load may have put the other browser's there) */
    if (text !== null && (have === null || have === undefined || isEmptyRecord(have))) {
      writeChecked(UNPLACED_KEY, text);
      return pairs.filter(([k, v]) => entries.get(k) === v);
    }
    const keeps = keeperOf(have, recordHash);
    return pairs.filter(([k, v]) => keeps(k, v));
  }

  function run() {
    if (!storage) return { ...failure(null), notRecorded: 0 };
    /* a caller that has not given the build's names or hash yet waits, reading and writing nothing */
    if (!dataGiven) return { ok: true, ran: false, waiting: true, notRecorded: 0 };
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
          /* a pair whose star holds a mark (own: the sky's own work) or has just been given one */
          const decide = ({ k, word, address }, own) => {
            const pair = pairKey(k, word);
            if (own) { if (!counted.has(address)) { counted.add(address); placed += 1; } } else { keep(k, word); heldNow.push(pair); } /* a held mark, readable or not, is never touched */
            decided.push(pair);
          };
          /* first, everything that needs no put is decided: every pair whose star holds a mark, deferred or not. Only a pair whose star holds nothing is deferred, or waits for a put */
          const puts = new Map();   /* address -> the pairs that wait for its put, the lowest index first */
          for (const x of valid) {
            const cur = held.get(x.address);
            if (cur || marks.markState(x.address) !== "none") decide(x, !!cur && cur.state === WORDS[x.word] && cur.updated === SKY_SENTINEL && !defer.has(x.address));
            else if (defer.has(x.address)) deferred += 1;
            else if (puts.has(x.address)) puts.get(x.address).push(x);
            else puts.set(x.address, [x]);
          }
          /* and recorded before the first put, the held ones as owed; if this write fails, the one at the end tries again and reports */
          if (puts.size > 0 && decided.length > 0) {
            try { recordSeen(storage, { sky: decided, skyOwed: heldNow }); } catch (_e) { /* reported by the last write */ }
          }
          for (const [address, waiting] of puts) {
            const state = WORDS[waiting[0].word];
            marks.putMark(address, state, SKY_SENTINEL);
            for (const x of waiting) decide(x, WORDS[x.word] === state);
          }
        }
        /* the unplaced record. While a pair is deferred it is not written: written now, it could not take that pair later */
        if (deferred === 0) {
          /* what is owed from an earlier run comes first, as it would have in the record that run meant to write; an owed index means beta 0's star, so it waits for that build */
          const owed = hashOk ? [...seen.skyOwed] : [];
          const pairs = [...owed.map((t) => JSON.parse(t)).filter(([k, v]) => isKeepable(k, v)), ...unplacedMap];
          const keptEntries = offer(pairs);
          unplaced = keptEntries.length;
          notKept += pairs.length - unplaced;
          /* under another build nothing is recorded: those pairs stay open for a call with the right data */
          if (hashOk) { for (const [k, v] of keptEntries) decided.push(pairKey(k, v)); paid = [...owed, ...heldNow]; } /* this run's held pairs were listed as owed if they were recorded early */
          settled = true;
        }
      } catch (e) {
        error = e;
      }
      /* after the puts, and also after a failed one: only what was decided is recorded */
      let notRecorded = 0;
      try { recordSeen(storage, { sky: decided, skyOwed: settled ? [] : heldNow }, paid); } catch (e) {
        /* each pair once, and not the owed pairs that an earlier run recorded */
        notRecorded = countUnrecorded(storage, { sky: [...new Set(decided)].filter((pair) => !seen.sky.has(pair)) });
        if (error === null) error = e;
      }
      if (error !== null) return { ...failure(error), notRecorded };
      return { ok: true, ran: true, placed, unplaced, notKept, deferred, mismatch: !hashOk, skyUnreadable, notRecorded };
    } catch (e) {
      return { ...failure(e), notRecorded: 0 }; /* nothing was decided: what follows a decision is caught above */
    }
  }
  return { run };
}

/* THE ONE ENTRY POINT of the pages: the page records first, then sky.marks, then the marks store. Within one call, when both are new for a star that holds nothing, the page mark is placed and the sky pair finds the star held, so the sky word is offered to the unplaced record. Across calls, when the sky placed the star earlier, a later new page pair still replaces that mark, by its later stamp, but the sky word is then offered to no record (the known limit in the header). Safe to call at any time (the page calls it again before it builds a profile to save). Neither migration's failure stops the other, and nothing is thrown: each report says what happened. */
export function openMarks(options) {
  const opts = options || {};
  const storage = opts.storage || null;
  const guarded = (f) => { try { return f(); } catch (e) { return { ...failure(e), notRecorded: 0 }; } };
  const pageMigration = guarded(() => createPageMigration({ storage }).run());
  const skyMigration = guarded(() => createSkyMigration({ storage, names: opts.names, nodeOrderSha256: opts.nodeOrderSha256, defer: pageMigration.pending }).run());
  return { marks: createMarks({ storage }), pageMigration, skyMigration };
}
