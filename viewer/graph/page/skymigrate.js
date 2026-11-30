/* skymigrate.js: migration "v0" of the sky page's own marks (key sky.marks, keyed by star INDEX) into the Reader's Desk marks store. A plain ES module: a leaf, its only import is marks.js; no timers.
   What it touches: the storage object it is GIVEN, nothing else; no network door and no page access. It reads sky.marks and never changes or removes it.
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
const INDEX_RE = /^(0|[1-9][0-9]*)$/;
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
  const hashOk = opts.nodeOrderSha256 === BETA0_SHA && Array.isArray(names);

  /* a write that does not read back as the same text is a failure: the raw marks must never be lost behind a flag that says they were kept */
  function writeChecked(key, text) {
    storage.setItem(key, text);
    if (storage.getItem(key) !== text) { const e = new Error("write did not stick"); e.code = "storage-unavailable"; throw e; }
  }

  function run() {
    if (!storage) return failure(null);
    /* a caller that has not given the build's names or hash yet must not burn the one run: it waits, writing nothing */
    if (names === undefined || opts.nodeOrderSha256 === undefined) return { ok: true, ran: false, waiting: true };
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
      let placed = 0;
      const counted = new Set();
      if (!hashOk) {
        for (const k of keys) unplacedMap.set(k, sky[k]);
      } else {
        const marks = createMarks({ storage });
        const held = new Map(marks.listMarks().marks.map((m) => [m.address, m]));
        const valid = [];
        for (const k of keys) {
          if (INDEX_RE.test(k) && Number(k) < names.length && typeof sky[k] === "string" && Object.hasOwn(WORDS, sky[k]) && isAddress(names[Number(k)]) && !names[Number(k)].includes("~")) valid.push(k);
          else unplacedMap.set(k, sky[k]);
        }
        valid.sort((a, b) => Number(a) - Number(b));
        for (const k of valid) {
          const address = names[Number(k)];
          const state = WORDS[sky[k]];
          const cur = held.get(address);
          if (cur) {
            if (cur.state === state && cur.updated === SENTINEL) { if (!counted.has(address)) { counted.add(address); placed += 1; } } else unplacedMap.set(k, sky[k]);
          } else if (marks.markState(address) !== "none") {
            unplacedMap.set(k, sky[k]); /* a stored mark that cannot be read is never touched */
          } else {
            marks.putMark(address, state, SENTINEL);
            held.set(address, { address, state, updated: SENTINEL });
            counted.add(address);
            placed += 1;
          }
        }
      }
      if (unplacedMap.size > 0) {
        let text;
        try { text = JSON.stringify({ v: 1, node_order_sha256: hashOk ? BETA0_SHA : null, marks: Object.fromEntries(unplacedMap) }); } catch (_e) {
          return { ok: false, code: "too-complex", message: "The earlier marks on the sky page are too tangled to move, so they were left where they are." };
        }
        writeChecked(UNPLACED_KEY, text);
      }
      writeChecked(MIGRATED_KEY, JSON.stringify({ v: 1 }));
      return { ok: true, ran: true, placed, unplaced: unplacedMap.size, mismatch: !hashOk, skyUnreadable };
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
