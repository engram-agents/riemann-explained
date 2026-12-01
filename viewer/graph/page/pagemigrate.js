/* pagemigrate.js: the SEEN SET that guards both "v0" migrations, and the migration of the live pages' two records into the Reader's Desk marks store. A plain ES module: its only import is marks.js; no timers.
   What it touches: the storage object it is GIVEN, nothing else; no network door and no page access. It reads rdesk.v1.marks and rdesk.v1.bookmarks and never changes or removes them. It writes only marks and bookmarks (through marks.js) and SEEN_KEY.
   THE LIVE RECORDS. rdesk.v1.marks is one JSON object: "<statement>|<hash12>" (a step) or "<statement>|node" (a whole result) -> "follow" | "question" | "object". The key is split at its LAST "|". rdesk.v1.bookmarks is one JSON array of statement names.
   EVERY CALL RUNS (the old pages, and a stale tab of them, go on writing). The seen set says what is already decided: every (address, old word) pair and every bookmarked star. A run acts only on what is not in it, then adds it. A PAIR RECORDED ONCE IS NEVER ACTED ON AGAIN, however it comes to be in the old record again, so it cannot bring back a mark or bookmark that the reader removed through marks.js. A pair that is not yet recorded can (ORDER OF WRITES says when one is left so).
   KNOWN LIMIT, from the same rule: after a removal here, setting the SAME word again on an old page (a bookmark switched off and on again included) copies nothing, and no report counts it. This is ordinary use of an old page, not only of a stale tab. An old page that goes back to an earlier word changes nothing here. So an old page adds doubt to a mark only with a word not yet recorded for that address; it lowers a mark only when that mark carries SKY_SENTINEL (below); and it removes nothing.
   SUNSET: the re-run stays until release 0.3, then becomes run-once.
   THE TWO STAMPS. What is copied here gets the time SENTINEL; what skymigrate.js copies from sky.marks gets SKY_SENTINEL, one day earlier. Both are older than every real mark, so a real mark beats both; and SKY_SENTINEL is older than SENTINEL, so between the two a page mark beats a sky mark whatever the order of the runs, and also in a merge or a load, which compare times.
   A new page pair meeting a stored mark: with the SKY_SENTINEL time, the page word replaces it whatever the two words are, and the mark gets SENTINEL (so it is written also when the words are the same); with the SENTINEL time and another word, the more doubtful word wins (objected, then unsure, then followed), so the order of two page words does not matter; with any other time, it stays. Both stamps are matched as exact text. A copied bookmark gets SENTINEL; a stored bookmark stays as it is. A stored mark or bookmark that marks.js cannot read is never touched and its pair stays undecided.
   An old record that does not parse or has the wrong shape gives nothing and is reported. An entry that cannot become a mark is counted on every run and never recorded.
   THE SEEN SET is {"v":1,"page":[[address,word]],"bookmarks":[name],"sky":[[index,word]],"skyOwed":[[index,word]]}, each list sorted. It is this browser's bookkeeping and no part of a profile. "sky" and "skyOwed" belong to skymigrate.js. A stored value that is not exactly this is NOT an empty set: nothing is copied and it is never overwritten.
   ORDER OF WRITES: first every pair and bookmarked star that needs no put is decided, and the seen set is written with them; then come the puts, marks before bookmarks; a pair that needs a put is decided only when its put has landed; the seen set is written again at the end. So a failed put, or a put that leaves no room for the seen set, does not leave a pair that needed none undecided (when the first write of the set fails as well, the last one tries again). The first failed put ends the puts: a pair still waiting for one stays undecided, and is new again to the next run even if the reader has meanwhile removed the mark it was to replace. After a failed put, the pairs already decided are still recorded when that can be done. When a run ends with decided pairs that are not in the stored set, its report counts them in notRecorded and the next run takes them as new: a mark that is still there is not written again, but one the reader removed in between is put back, also by a run that cannot record it either. It then stays: only a removal made after its pair has been recorded lasts. One run in which the marks fit and the larger seen set does not is enough to leave pairs unrecorded.
   A seen-set write is read back. A damaged first write is removed; a damaged later write is undone by putting the earlier set back, and if that fails too the damaged value stays, which stops both migrations (better than forgetting what was removed).
   run() never throws: it answers { ok, marks, bookmarks, pending, notRecorded } (and code, message when ok is false). notRecorded is the number of pairs and bookmarked stars that this run decided and that are not in the stored seen set when it ends (all of them when the set cannot be read back); it is 0 when all were recorded or nothing was new. A decided pair counts whether or not it needed a put. marks and bookmarks are { copied, skipped, unreadableStored, recordUnreadable }; copied counts the puts of this run. An unreadable old record does NOT make ok false: the caller reads recordUnreadable. pending lists the addresses of new page marks that this run did not get decided. */
import { createMarks, isAddress } from "./marks.js";

export const PAGE_MARKS_KEY = "rdesk.v1.marks";
export const PAGE_BOOKMARKS_KEY = "rdesk.v1.bookmarks";
export const SEEN_KEY = "rdesk.v1.migrated_seen";
export const SENTINEL = "1970-01-01T00:00:00Z";          /* the time of what is copied from the page records */
export const SKY_SENTINEL = "1969-12-31T00:00:00Z";      /* the time of what skymigrate.js copies: older than SENTINEL */

/* Maps and Sets only: a word or a name such as "constructor" or "__proto__" is plain data */
const PAGE_WORDS = new Map([["follow", "followed"], ["question", "unsure"], ["object", "objected"]]);
const DOUBT = Object.freeze(["followed", "unsure", "objected"]);   /* from least to most doubtful */
const HASH12_RE = /^[0-9a-f]{12}$/;
const SEEN_LISTS = Object.freeze(["page", "bookmarks", "sky", "skyOwed"]);

const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const isQuota = (e) => !!e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014);
const coded = (code, message) => { const e = new Error(message); e.code = code; return e; };

/* one failure, as a plain answer: unreadable-seen; storage-full for a quota error (also as marks.js reports it); else storage-unavailable */
export function failure(e) {
  if (!!e && e.code === "unreadable-seen") return { ok: false, code: "unreadable-seen", message: "The record of which earlier marks were already moved cannot be read, so no more of them were moved." };
  const full = isQuota(e) || (!!e && e.code === "storage-full");
  return {
    ok: false,
    code: full ? "storage-full" : "storage-unavailable",
    message: full ? "The browser's storage for this page is full, so the earlier marks were not moved yet." : "This browser is not letting the page read or keep its marks, so the earlier marks were not moved yet.",
  };
}

/* ---- the seen set ---- */
export const pairKey = (first, word) => JSON.stringify([first, word]);
const emptySets = () => ({ page: new Set(), bookmarks: new Set(), sky: new Set(), skyOwed: new Set() });
const isPair = (x) => Array.isArray(x) && x.length === 2 && typeof x[0] === "string" && typeof x[1] === "string";

/* a stored text -> the four sets, or null when it is not exactly a seen set of version 1 */
function parseSeen(text) {
  let o;
  try { o = JSON.parse(text); } catch (_e) { return null; }
  if (!isObj(o) || o.v !== 1 || Object.keys(o).length !== SEEN_LISTS.length + 1) return null;
  const sets = emptySets();
  for (const list of SEEN_LISTS) {
    const items = o[list];
    if (!Array.isArray(items)) return null;
    for (const item of items) {
      if (list === "bookmarks") { if (typeof item !== "string") return null; sets[list].add(item); }
      else { if (!isPair(item)) return null; sets[list].add(pairKey(item[0], item[1])); }
    }
  }
  return sets;
}
function seenText(sets) {
  const o = { v: 1 };
  for (const list of SEEN_LISTS) {
    const items = [...sets[list]].sort();
    o[list] = list === "bookmarks" ? items : items.map((t) => JSON.parse(t));
  }
  return JSON.stringify(o);
}
const readText = (storage, key) => { const v = storage.getItem(key); return v === undefined ? null : v; };

/* { raw, sets }: an absent key is the empty set; a value that cannot be read throws "unreadable-seen" */
export function readSeen(storage) {
  const raw = readText(storage, SEEN_KEY);
  if (raw === null) return { raw, sets: emptySets() };
  const sets = parseSeen(raw);
  if (sets === null) throw coded("unreadable-seen", "the seen set cannot be read");
  return { raw, sets };
}

function writeSeen(storage, prev, text) {
  let thrown = null;
  try { storage.setItem(SEEN_KEY, text); } catch (e) { thrown = e; }
  const back = readText(storage, SEEN_KEY);
  if (thrown === null && back === text) return;
  /* undo only what is damaged or gone: a readable set (the old one, or another tab's) is left as it is */
  const damaged = back === null ? prev !== null : parseSeen(back) === null;
  if (damaged) {
    try {
      if (prev === null) storage.removeItem(SEEN_KEY);
      else storage.setItem(SEEN_KEY, prev);
    } catch (_e) { /* a value that stays damaged stops the migrations; an earlier set is never removed */ }
  }
  throw thrown !== null ? thrown : coded("not-saved", "the seen set did not read back");
}

/* adds to the stored set (read again here, so what was recorded meanwhile stays), drops the paid entries of skyOwed, and writes only when that changes something */
export function recordSeen(storage, add, paid = []) {
  const { raw, sets } = readSeen(storage);
  const before = seenText(sets);
  for (const list of SEEN_LISTS) for (const item of add[list] || []) sets[list].add(item);
  for (const item of paid) sets.skyOwed.delete(item);
  const text = seenText(sets);
  if (text !== before) writeSeen(storage, raw, text);
}

/* of the items a run decided, how many are not in the stored set now ({ list: [item] }); all of them when the set cannot be read */
export function countUnrecorded(storage, decided) {
  let sets = null;
  try { sets = readSeen(storage).sets; } catch (_e) { sets = null; }
  let n = 0;
  for (const list of Object.keys(decided)) for (const item of decided[list]) if (sets === null || !sets[list].has(item)) n += 1;
  return n;
}

/* ---- the two page records ---- */
/* "<statement>|<hash12>" or "<statement>|node" -> a marks.js address, else null */
function addressOf(key) {
  const i = key.lastIndexOf("|");
  if (i < 0) return null;
  const star = key.slice(0, i), tail = key.slice(i + 1);
  if (!isAddress(star) || star.includes("~")) return null;
  if (tail === "node") return star;
  return HASH12_RE.test(tail) ? star + "~" + tail : null;
}
/* an old record: absent -> its empty value; one that does not parse or has the wrong shape -> its empty value, and reported */
function readOld(storage, key, rightShape, empty, report) {
  const raw = readText(storage, key);
  if (raw === null) return empty;
  let value;
  try { value = JSON.parse(raw); } catch (_e) { value = undefined; }
  if (value !== undefined && rightShape(value)) return value;
  report.recordUnreadable = true;
  return empty;
}
const counts = () => ({ copied: 0, skipped: 0, unreadableStored: 0, recordUnreadable: false });

export function createPageMigration(options) {
  const storage = (options && options.storage) || null;

  function run() {
    const report = { marks: counts(), bookmarks: counts() };
    let pending = new Set();
    let notRecorded = 0;
    const answer = (error) => ({ ...(error === null ? { ok: true } : failure(error)), ...report, pending: [...pending], notRecorded });
    if (!storage) return answer(coded("storage-unavailable", "no storage"));
    try {
      const { sets } = readSeen(storage);
      const oldMarks = readOld(storage, PAGE_MARKS_KEY, isObj, {}, report.marks);
      const oldBookmarks = readOld(storage, PAGE_BOOKMARKS_KEY, Array.isArray, [], report.bookmarks);

      const markWork = [];
      for (const key of Object.keys(oldMarks)) {
        const word = oldMarks[key];
        const address = addressOf(key);
        if (address === null || !PAGE_WORDS.has(word)) { report.marks.skipped += 1; continue; }
        const pair = pairKey(address, word);
        if (!sets.page.has(pair)) markWork.push({ address, state: PAGE_WORDS.get(word), pair });
      }
      const bookmarkWork = new Set();
      for (const name of oldBookmarks) {
        if (typeof name !== "string" || !isAddress(name) || name.includes("~")) { report.bookmarks.skipped += 1; continue; }
        if (!sets.bookmarks.has(name)) bookmarkWork.add(name);
      }
      pending = new Set(markWork.map((w) => w.address));

      const decidedMarks = [], decidedBookmarks = [];
      const decided = { page: decidedMarks, bookmarks: decidedBookmarks };
      let error = null;
      try {
        const marks = createMarks({ storage });
        const held = new Map(markWork.length > 0 ? marks.listMarks().marks.map((m) => [m.address, m]) : []);
        /* first, everything that needs no put is decided */
        const markPuts = [], bookmarkPuts = [];
        for (const w of markWork) {
          const now = marks.markState(w.address);
          if (now === "unreadable") { report.marks.unreadableStored += 1; pending.delete(w.address); continue; }
          const cur = held.get(w.address);
          /* a sky-stamped mark gives way to any page word; a page-stamped one only to a more doubtful word */
          if (now === "none" || (cur && (cur.updated === SKY_SENTINEL || (cur.updated === SENTINEL && DOUBT.indexOf(w.state) > DOUBT.indexOf(cur.state))))) markPuts.push(w);
          else { decidedMarks.push(w.pair); pending.delete(w.address); }
        }
        for (const name of bookmarkWork) {
          const now = marks.bookmarkState(name);
          if (now === "unreadable") { report.bookmarks.unreadableStored += 1; continue; }
          if (now === "none") bookmarkPuts.push(name); else decidedBookmarks.push(name);
        }
        /* and recorded before the first put; if this write fails, the one at the end tries again and reports */
        if (markPuts.length + bookmarkPuts.length > 0 && decidedMarks.length + decidedBookmarks.length > 0) {
          try { recordSeen(storage, decided); } catch (_e) { /* reported by the last write */ }
        }
        for (const w of markPuts) {
          marks.putMark(w.address, w.state, SENTINEL);
          report.marks.copied += 1;
          decidedMarks.push(w.pair);
          pending.delete(w.address);
        }
        for (const name of bookmarkPuts) {
          marks.putBookmark(name, SENTINEL);
          report.bookmarks.copied += 1;
          decidedBookmarks.push(name);
        }
      } catch (e) {
        error = e;
      }
      /* after the puts, and also after a failed one: only what was decided is recorded */
      try { recordSeen(storage, decided); } catch (e) { notRecorded = countUnrecorded(storage, decided); if (error === null) error = e; }
      return answer(error);
    } catch (e) {
      return answer(e);
    }
  }
  return { run };
}
