/* maps.js: the Reader's Desk star maps (star maps v1.3, sections 2 and 5) on one browser store. A plain ES module: no page, no network, no timers, no clock, no module state.
   What it touches: the storage object it is GIVEN, only the keys rdesk.v1.map.<id>, one key per map. The functions are pure in that sense: store and time come in as arguments.
   A map is { id, destination, name, stars, created, updated }: id equals destination (a star key), stars holds the destination and up to 199 others in the order they were added, name is 1 to 60 code points. The profile reader (profile.js) is the one judge of what a valid map is: every record written or read here is checked by readProfile on a one-map profile text, so these rules exist once.
   A star key is the public Lean name: a private name's prefix (_private.<module>.0.) is stripped here, as the pages strip it, so a private star is stored and matched by its public key.
   Every function returns an answer and never throws: { ok:true, ... } or { ok:false, code, message } with a sentence. A stored map that cannot be read is never overwritten or removed. Every write and every removal is read back; a write that does not stick is undone. */
import { readProfile, compareTimes } from "./profile.js";

export const MAP_PREFIX = "rdesk.v1.map.";
const STARS_MAX = 200;
const MAPS_MAX = 50;
const NAME_MAX = 60;

const SAY = Object.freeze({
  "too-many-stars": "A map holds at most 200 stars.",
  "too-many-maps": "You can keep at most 50 maps.",
  "bad-star": "That is not a star a map can hold, so nothing was saved.",
  "bad-name": "A map's name needs 1 to 60 characters and no control character, so nothing was saved.",
  "bad-time": "The time given is not valid, so nothing was saved.",
  "no-such-map": "There is no map for that star here, so nothing was changed.",
  "destination": "The star a map was started from cannot be taken out of it.",
  "unreadable": "The stored map here cannot be read, so it was left as it is.",
  "storage-unavailable": "This browser is not letting the page keep maps, so nothing was saved or read.",
  "storage-full": "The browser's storage for this page is full. The map was not saved.",
  "not-saved": "The browser did not keep what was written, so the map was not saved."
});
class Stop extends Error { constructor(code) { super(code); this.code = code; } }
const stop = (code) => new Stop(code);
const isQuota = (e) => !!e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014);

/* ---- what a valid map is: asked of the profile reader, never decided here ---- */
const JUDGE_HEAD = '{"format":"rdesk-profile","v":1,"saved":"2026-01-01T00:00:00.000Z","sections":{"maps":{"v":1,"maps":[';
const JUDGE_TAIL = "]}}}";
/* the loaded map when the reader takes the record whole (loaded, nothing dropped, nothing unreadable), else null */
function judged(rec) {
  let text;
  try { text = JUDGE_HEAD + JSON.stringify(rec) + JUDGE_TAIL; } catch (_e) { return null; }
  if (typeof text !== "string") return null;
  const r = readProfile(text);
  if (!r.ok || r.report.unreadable !== 0 || r.report.dropped.fields !== 0 || !r.profile.sections.maps || r.profile.sections.maps.maps.length !== 1) return null;
  return r.profile.sections.maps.maps[0];
}
const GOOD = Object.freeze({ id: "A.a", destination: "A.a", name: "n", stars: ["A.a"], created: "2026-01-01T00:00:00.000Z", updated: "2026-01-01T00:00:00.000Z" });
const goodWith = (patch) => judged({ ...GOOD, ...patch }) !== null;
const isStarKey = (s) => typeof s === "string" && goodWith({ id: s, destination: s, stars: [s] });
const isName = (n) => goodWith({ name: n });
const isTime = (t) => goodWith({ created: t, updated: t });
/* the public key of a star: a private name loses its prefix */
const publicKey = (s) => (typeof s === "string" ? s.replace(/^_private\.[^ ]*?\.0\./, "") : s);
const keyName = (key) => Array.from(key).slice(0, NAME_MAX).join("");

/* ---- the store ---- */
const need = (store) => {
  if (!store || typeof store.getItem !== "function" || typeof store.setItem !== "function" || typeof store.removeItem !== "function") throw stop("storage-unavailable");
};
function readKey(store, key) {
  try { const v = store.getItem(key); return v === undefined ? null : v; } catch (_e) { throw stop("storage-unavailable"); }
}
function keysOf(store) {
  readKey(store, MAP_PREFIX);
  const keys = [];
  try {
    const n = store.length;
    for (let i = 0; i < n; i++) { const k = store.key(i); if (typeof k === "string" && k.startsWith(MAP_PREFIX)) keys.push(k); }
  } catch (_e) { throw stop("storage-unavailable"); }
  return keys;
}
/* the map a stored text holds for this id, or null */
function parse(raw, id) {
  let o;
  try { o = JSON.parse(raw); } catch (_e) { return null; }
  if (o === null || typeof o !== "object" || Array.isArray(o) || o.v !== 1 || o.id !== id) return null;
  const { v: _v, ...rest } = o;
  return judged(rest);
}
const textOf = (m) => JSON.stringify({ v: 1, id: m.id, destination: m.destination, name: m.name, stars: m.stars, created: m.created, updated: m.updated });
/* { state:"none" } | { state:"bad" } | { state:"ok", map } */
function load(store, id) {
  if (typeof id !== "string") return { state: "none" };
  const raw = readKey(store, MAP_PREFIX + id);
  if (raw === null) return { state: "none" };
  const map = parse(raw, id);
  return map === null ? { state: "bad" } : { state: "ok", map };
}
/* a verified write: the text is read back; one that did not stick is undone, so no damaged bytes stay */
function save(store, map) {
  const key = MAP_PREFIX + map.id, text = textOf(map);
  const prev = readKey(store, key);
  try { store.setItem(key, text); } catch (e) { throw stop(isQuota(e) ? "storage-full" : "storage-unavailable"); }
  let back = null;
  try { back = store.getItem(key); } catch (_e) { back = null; }
  if (back === text) return;
  try {
    if (prev === null) store.removeItem(key);
    else { store.setItem(key, prev); if (store.getItem(key) !== prev) store.removeItem(key); }
  } catch (_e) { /* best effort */ }
  throw stop("not-saved");
}

/* every function: judge the inputs, then the store; a Stop becomes an answer */
function run(fn) {
  try { return fn(); } catch (e) {
    if (e instanceof Stop) return { ok: false, code: e.code, message: SAY[e.code] };
    return { ok: false, code: "storage-unavailable", message: SAY["storage-unavailable"] };
  }
}
const mustTime = (t) => { if (!isTime(t)) throw stop("bad-time"); };
const mustStar = (s) => { const k = publicKey(s); if (!isStarKey(k)) throw stop("bad-star"); return k; };
/* the stored map for an id, or a Stop */
function held(store, id) {
  const k = publicKey(id), got = load(store, k);
  if (got.state === "none") throw stop("no-such-map");
  if (got.state === "bad") throw stop("unreadable");
  return got.map;
}

export function startMap(store, destination, now, name) {
  return run(() => {
    const dest = mustStar(destination);
    mustTime(now);
    const given = name !== undefined && name !== null;
    const label = given ? name : keyName(dest);
    if (!isName(label)) throw stop("bad-name");
    need(store);
    const got = load(store, dest);
    if (got.state === "bad") throw stop("unreadable");
    if (got.state === "ok") return { ok: true, map: got.map };
    if (keysOf(store).length >= MAPS_MAX) throw stop("too-many-maps");
    const map = { id: dest, destination: dest, name: label, stars: [dest], created: now, updated: now };
    save(store, map);
    return { ok: true, map };
  });
}

export function addStar(store, id, star, now) {
  return run(() => {
    const s = mustStar(star);
    mustTime(now);
    need(store);
    const map = held(store, id);
    if (map.stars.includes(s)) return { ok: true, map };
    if (map.stars.length >= STARS_MAX) throw stop("too-many-stars");
    const next = { ...map, stars: [...map.stars, s], updated: now };
    save(store, next);
    return { ok: true, map: next };
  });
}

export function removeStar(store, id, star, now) {
  return run(() => {
    const s = mustStar(star);
    mustTime(now);
    need(store);
    const map = held(store, id);
    if (s === map.destination) throw stop("destination");
    if (!map.stars.includes(s)) return { ok: true, map };
    const next = { ...map, stars: map.stars.filter((x) => x !== s), updated: now };
    save(store, next);
    return { ok: true, map: next };
  });
}

export function renameMap(store, id, name, now) {
  return run(() => {
    if (!isName(name)) throw stop("bad-name");
    mustTime(now);
    need(store);
    const map = held(store, id);
    if (map.name === name) return { ok: true, map };
    const next = { ...map, name, updated: now };
    save(store, next);
    return { ok: true, map: next };
  });
}

export function deleteMap(store, id) {
  return run(() => {
    need(store);
    const k = publicKey(id), got = load(store, k);
    if (got.state === "none") return { ok: true, deleted: false };
    if (got.state === "bad") throw stop("unreadable");
    try { store.removeItem(MAP_PREFIX + k); } catch (_e) { throw stop("storage-unavailable"); }
    if (readKey(store, MAP_PREFIX + k) !== null) throw stop("not-saved");
    return { ok: true, deleted: true };
  });
}

/* the readable maps, newest updated first (equal times by id), and how many keys could not be read */
export function listMaps(store) {
  return run(() => {
    need(store);
    const maps = [];
    let unreadable = 0;
    for (const key of keysOf(store)) {
      const id = key.slice(MAP_PREFIX.length), raw = readKey(store, key);
      if (raw === null) continue;
      const map = parse(raw, id);
      if (map === null) unreadable += 1; else maps.push(map);
    }
    maps.sort((a, b) => compareTimes(b.updated, a.updated) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    return { maps, unreadable };
  });
}
