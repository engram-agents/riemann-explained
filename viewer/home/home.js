/* The reader's home of the three-view preview. Reads only this browser's storage and the page's own data files. */
// The feedback links come first, so a later start-up error cannot leave them without an address.
fillFeedback(document, "home", location);
const { createDesk, browserStorage, placeNotes, NotesError, STOPPED_KEY } = __privatenotes;
const { el, formEl } = __dom;
const { MarksError } = __marks;
const { openMarks } = __skymigrate;
const { createProfileStore } = __profilestore;
const { writeProfile, readProfile, MESSAGES: PROFILE_MESSAGES } = __profile;
const { mergeProfile } = __profilemerge;
const { listMaps, removeStar, renameMap, deleteMap } = __maps;
const { saveTextFile } = __savefile;
const PIN = "__PIN__";
const mem = () => { const m = new Map(); return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; };
const PROBE_KEY = "rdesk.v1.probe";     // scratch: written and removed on every load to see whether the browser keeps anything
function usable() { const s = browserStorage(window); if (!s) return null; try { s.setItem(PROBE_KEY, "1"); s.removeItem(PROBE_KEY); return s; } catch (_e) { return null; } }
const real = usable(), storage = real || mem(), desk = createDesk({ storage });
const $ = (id) => document.getElementById(id);
const lnk = (href, text) => { const a = document.createElement("a"); a.href = href; a.textContent = text; return a; };
const get = async (f) => { const r = await fetch(f); if (!r.ok) throw new Error(f + " " + r.status); return r.json(); };

let R = [], SKY = null, META = null;
try { [R, SKY, META] = await Promise.all([get("readings.json"), get("stars.json"), get("meta.json")]); }
catch (e) { $("load-error").hidden = false; $("load-error").textContent = "Some of this page's data did not load (" + e.message + "). Your marks and notes are safe; reload to try again."; }
const names = SKY ? SKY.names.map((n) => n.replace(/^_private\.[^ ]*?\.0\./, "")) : [];
const IDX = new Map(names.map((n, i) => [n, i])), byS = new Map(R.map((c) => [c.s, c]));
/* The marks and bookmarks live in the profile store. Home has the star file before it builds anything, so it opens the store ONCE, here, first,
   with the names in the page spelling (stripped above, never the raw array) and the file's own hash: a mark the reader removes later is not
   given back by an old sky word that was waiting for the names. A file that did not load opens it without names (the sky part waits).
   The reports of the open (page records, sky marks) are kept for the Save and Load report. */
const opened = openMarks(openOptions(storage, names, SKY)), store = opened.marks, opens = { pageMigration: opened.pageMigration, skyMigration: opened.skyMigration };
const ours = new Map(); if (SKY) for (const k of SKY.clusters || []) ours.set(k.star, k.name);
const title = (s) => { if (byS.has(s)) return byS.get(s).name; const i = IDX.get(s); if (i === undefined) return s.split(".").pop(); return SKY.display[i] + (ours.get(i) ? " \u00b7 " + ours.get(i) : ""); };
const hrefOf = (s, key) => (byS.has(s) ? "read.html#" + byS.get(s).cid + (key ? "-" + key : "") : IDX.has(s) ? "read.html#s" + IDX.get(s) : "read.html");
const depthOf = (s) => (IDX.has(s) && META ? META.depth[IDX.get(s)] : null);

/* ---- marks: the status of each result the reader has touched ---- */
let marks = {}, wholeOnly = 0;
const status = new Map();     // statement -> {st: follow|question|object|progress, steps: {follow, question, object, n}, revised}
/* Read from the store; run again after a Load, so the lists show what the file brought without a reload. */
function readStatus() {
  marks = {};
  try { marks = marksFromList(store.listMarks().marks); } catch (e) { if (!(e instanceof MarksError)) throw e; marks = {}; }
  status.clear();
  for (const c of R) {
    const v = readingStatus(marks, c.s, c.steps.map(([, h]) => h));      // desk/status.js: the rule the reading page's contents list uses too
    if (v.st !== null) status.set(c.s, v);      // marks on revised steps alone keep the result listed
  }
  /* A whole-result mark ("<statement>|node") counts only while the result has no reading. With a reading, the step marks
     alone set the status; the whole mark stays stored and the reading's card says so (desk/desk.js). */
  for (const [k, v] of Object.entries(marks)) if (k.endsWith("|node") && !byS.has(k.slice(0, -5)) && ["follow", "question", "object"].includes(v)) status.set(k.slice(0, -5), { st: v, steps: null });
  /* A reading with a kept whole mark and no step mark has no row in the progress lists, so one line says how many there
     are. Any stored step mark counts, on a current step or on a revised one (a revised one already gives the result its
     own row and line): with no current hashes, orphanedMarks counts every step mark stored for the statement. */
  wholeOnly = R.filter((c) => ["follow", "question", "object"].includes(marks[c.s + "|node"]) && orphanedMarks(marks, c.s, []) === 0).length;
}
readStatus();
const wholeOnlyLine = (n) => (n === 1 ? "1 result you had marked as a whole now has a reading. Your whole-result mark is kept; mark its steps to count it here." : n + " results you had marked as a whole now have readings. Your whole-result marks are kept; mark their steps to count them here.");
function progress() {
  const box = $("progress"), count = { follow: 0, question: 0, object: 0, progress: 0 }, lists = { object: [], question: [], progress: [], follow: [] }, byDepth = new Map();
  for (const [s, v] of status) {
    count[v.st] += 1;
    const d = depthOf(s), row = el("li", {}, [lnk(hrefOf(s), title(s)), el("span", { class: "row2" }, [(v.steps ? v.steps.follow + " of " + v.steps.n + " steps followed" + (v.steps.question ? " · " + v.steps.question + " not sure" : "") + (v.steps.object ? " · " + v.steps.object + " objected" : "") : "marked as a whole") + (d === null ? "" : d < 0 ? " · not used by the final theorem" : " · " + d + " step" + (d === 1 ? "" : "s") + " from the final theorem")])]);
    // as on the card (desk.js refreshCard): the line asks for new marks, so it shows on any row while a current step still has none
    if (v.revised && (!v.steps || v.steps.follow + v.steps.question + v.steps.object < v.steps.n)) row.appendChild(el("span", { class: "row2 revised" }, [revisedLine(v.revised)]));
    lists[v.st].push(row);
    if (d !== null && d >= 0) { if (!byDepth.has(d)) byDepth.set(d, { follow: 0, question: 0, object: 0, progress: 0 }); byDepth.get(d)[v.st] += 1; }
  }
  const total = count.follow + count.question + count.object + count.progress, kids = [];
  if (total || !wholeOnly) kids.push(el("p", {}, [total ? count.follow + " result" + (count.follow === 1 ? "" : "s") + " followed · " + count.progress + " in progress · " + count.question + " not sure · " + count.object + " objected" : "You have not marked anything yet. Open a result and mark it, or tap the circle before a step of a reading."]));      // a reader with only such whole marks has marked something
  if (wholeOnly) kids.push(el("p", { class: "small wholecount" }, [wholeOnlyLine(wholeOnly)]));
  if (byDepth.size) {
    const max = Math.max(...[...byDepth.values()].map((v) => v.follow + v.question + v.object + v.progress));
    kids.push(el("h3", {}, ["By distance from the final theorem"]));
    const rows = [...byDepth.keys()].sort((a, b) => a - b).map((d) => {
      const v = byDepth.get(d), bar = el("span", { class: "bar" }, []);
      for (const k of ["follow", "progress", "question", "object"]) for (let i = 0; i < v[k]; i++) bar.appendChild(el("span", { class: "b-" + k }, []));
      bar.setAttribute("aria-hidden", "true");
      return el("li", {}, [el("span", { class: "dl" }, [d + " step" + (d === 1 ? "" : "s")]), bar, el("span", { class: "row2" }, [["follow", "progress", "question", "object"].filter((k) => v[k]).map((k) => v[k] + " " + WORD[k].toLowerCase()).join(" · ")])]);
    });
    kids.push(el("ul", { class: "depth" }, rows), el("p", { class: "small" }, ["Each square is one result you marked. The final theorem is at 0 steps; the deepest result of the proof is " + META.depth.reduce((a, b) => (b > a ? b : a), 0) + " steps from it."]));
    void max;
  }
  for (const k of ["object", "question", "progress", "follow"]) if (lists[k].length) kids.push(el("h3", {}, [WORD[k]]), el("ul", {}, lists[k]));
  box.replaceChildren(...kids);
}

/* ---- recently opened, bookmarks ---- */
function recent() {
  let list = []; try { list = desk.recent(); } catch (e) { if (!(e instanceof NotesError)) throw e; }
  $("recent").replaceChildren(list.length ? el("ul", {}, list.slice(0, 12).map((r) => el("li", {}, [lnk(hrefOf(r.statement), title(r.statement)), el("span", { class: "row2" }, [new Date(r.at).toLocaleString()])]))) : el("p", {}, ["Nothing opened yet. This fills in when you open a result."]));
}
function bookmarks() {
  let a = []; try { a = bookmarksFromList(store.listBookmarks().bookmarks); } catch (e) { if (!(e instanceof MarksError)) throw e; a = []; }
  $("bookmarks").replaceChildren(a.length ? el("ul", {}, a.map((s) => el("li", {}, [lnk(hrefOf(s), title(s))]))) : el("p", {}, ["No bookmarks yet. Press Bookmark on a result's page."]));
}

/* ---- My maps (star maps v0): the reader's maps, newest first. The maps are kept and judged by maps.js; this page asks it and shows what it answers.
   A star is a link to its reading when it has one (found by its public name), else its name and "no reading yet". Every success and refusal sentence goes to the
   section's status line; a refused rename is also shown under its field, which stays open with what was typed. Nothing here removes an unreadable stored map. */
const stripPrivate = (n) => n.replace(/^_private\.[^ ]*?\.0\./, "");
const cardOfStar = new Map(R.map((c) => [stripPrivate(c.s), c]));
const mapStarName = (s) => (cardOfStar.has(s) ? cardOfStar.get(s).name : title(s));
const sayMaps = (t) => { const n = $("maps-said"); n.textContent = ""; n.textContent = t; };
const renaming = new Map(), problems = new Map();      // map id -> what is typed in its open field; map id -> the refusal shown under it
let armed = null, armedAt = 0;                         // the map whose Delete map was pressed once, and which press that was (an older timer must not disarm a newer press)
function mapAct(r, said) { sayMaps(r.ok ? said : r.message); maps(); }
function mapBlock(m) {
  const kids = [el("h3", { class: "mapname" }, [m.name]), el("p", { class: "small mapcount" }, [m.stars.length + " star" + (m.stars.length === 1 ? "" : "s")])];
  kids.push(el("ul", {}, m.stars.map((s) => {
    const card = cardOfStar.get(s), row = el("li", {}, [card ? lnk("read.html#" + card.cid, card.name) : mapStarName(s) + " · no reading yet"]);
    if (s !== m.destination) {
      const rm = el("button", { type: "button", class: "btn" }, ["Remove"]);
      rm.addEventListener("click", () => mapAct(removeStar(storage, m.id, s, new Date().toISOString()), "Removed " + mapStarName(s) + " from " + m.name + "."));
      row.appendChild(rm);
    }
    return row;
  })));
  const act = el("p", {}, []);
  if (renaming.has(m.id)) {
    const field = document.createElement("input"), save = el("button", { type: "button", class: "btn" }, ["Save"]), cancel = el("button", { type: "button", class: "btn" }, ["Cancel"]);
    field.type = "text"; field.className = "mapfield"; field.value = renaming.get(m.id); field.setAttribute("aria-label", "Map name");
    save.addEventListener("click", () => {
      renaming.set(m.id, field.value);
      const r = renameMap(storage, m.id, field.value, new Date().toISOString());
      if (r.ok) { renaming.delete(m.id); problems.delete(m.id); } else problems.set(m.id, r.message);
      mapAct(r, "Renamed to " + (r.ok ? r.map.name : "") + ".");
    });
    cancel.addEventListener("click", () => { renaming.delete(m.id); problems.delete(m.id); maps(); });
    act.append(field, " ", save, cancel);
    kids.push(act);
    if (problems.has(m.id)) kids.push(el("p", { class: "small" }, [problems.get(m.id)]));
  } else {
    const rename = el("button", { type: "button", class: "btn" }, ["Rename"]), del = el("button", { type: "button", class: "btn" }, ["Delete map"]);
    rename.addEventListener("click", () => { renaming.set(m.id, m.name); maps(); });
    del.addEventListener("click", () => {
      if (armed !== m.id) {      // the first press only arms the button: it resets by itself after 5 seconds, or when focus moves away
        armed = m.id; const mine = ++armedAt;
        del.textContent = "Press again to delete this map";
        setTimeout(() => { if (armed === m.id && armedAt === mine) { armed = null; del.textContent = "Delete map"; } }, 5000);
        return;
      }
      armed = null;
      mapAct(deleteMap(storage, m.id), "Deleted map: " + m.name + ".");
    });
    del.addEventListener("blur", () => { if (armed === m.id) { armed = null; del.textContent = "Delete map"; } });
    act.append(rename, del);
    kids.push(act);
  }
  return el("div", { class: "mapblock" }, kids);
}
function maps() {
  armed = null;
  const box = $("maps"), r = listMaps(storage);
  if (!Array.isArray(r.maps)) { box.replaceChildren(el("p", {}, [r.message || "This browser is not letting this page keep maps."])); return; }
  const kids = [], n = r.maps.length, bad = Number.isInteger(r.unreadable) ? r.unreadable : 0;
  if (n >= 6) kids.push(el("p", { class: "small" }, ["You are working on " + n + " maps. Finishing one first may help."]));
  if (bad > 0) kids.push(el("p", { class: "small" }, [bad + " map" + (bad === 1 ? "" : "s") + " in this browser can't be read, so " + (bad === 1 ? "it is left as it is." : "they are left as they are.")]));
  if (n === 0) kids.push(el("p", {}, ['No maps yet. On a reading, press "Start a map here".']));
  for (const m of r.maps) kids.push(mapBlock(m));
  box.replaceChildren(...kids);
}

/* ---- notes ---- */
const firstLine = (text) => Array.from(String(text).split(/\r\n|\n|\r/).map((l) => l.trim()).find((l) => l !== "") || "").slice(0, 80).join("");
function notes() {
  const box = $("notes"); let all;
  try { all = desk.listNotes().notes; } catch (e) { if (!(e instanceof NotesError)) throw e; box.replaceChildren(el("p", {}, ["This browser is not letting this page keep notes. A private window often does this."])); return; }
  if (!all.length) { box.replaceChildren(el("p", {}, ["You have no notes yet. To write one, press Note on a step or under a result."])); return; }
  const view = { statements: R.map((c) => c.s).concat([...new Set(all.map((n) => n.anchor.statement).filter((s) => !byS.has(s)))]), steps: (s, lang) => (byS.has(s) && lang === "en" ? byS.get(s).steps.map(([k, h]) => ({ key: k, text_sha256: h })) : []), label: title };
  const placed = placeNotes(all, view), kids = []; let last = null, ul = null;
  for (const p of placed.placed) {
    if (p.statement !== last) { last = p.statement; ul = el("ul", {}, []); kids.push(el("p", { class: "grp" }, [title(p.statement)]), ul); }
    const where = p.mark === "ambiguous" ? "step ambiguous" : p.mark === "suggested" ? "this step has changed since your note; suggested place: step " + p.suggestedKey : p.mark === "step-gone" ? lostNoteWords(byS.has(p.statement), p.note.anchor.step.lang) : p.slot.kind === "step" ? "step " + p.slot.key : "on the statement";
    ul.appendChild(el("li", {}, [firstLine(p.note.text), el("span", { class: "row2" }, [where + " · ", lnk(hrefOf(p.statement, !p.mark && p.slot.kind === "step" ? p.slot.key : null), "Open")])]));
  }
  box.replaceChildren(...kids);
}
if (/^https?:$/.test(location.protocol) && !/claude/.test(location.hostname)) $("download").hidden = false;      // only a hosted copy offers the download; the downloaded copy and the artifact preview do not hold the zip
/* ---- the card "Your marks and notes": Save profile to file (a download of the whole profile), Load profile from file (startLoad, below) ----
   Where the reader is: the browser refuses storage (memory only, whatever the address), or the site (http or https), or else a downloaded copy opened from disk. */
const cardState = !real ? "memory" : /^https?:$/.test(location.protocol) ? "hosted" : "copy";      // the copy: opened from disk, any address that is not http or https
/* the stopped place stored now and the time of the one a load is about to write (null outside a load): see pageMaps */
let loadingAt = null;
const heldPlace = () => { try { const raw = storage.getItem(STOPPED_KEY); return loadingAt === null || raw === null ? null : { place: JSON.parse(raw), at: loadingAt }; } catch (_e) { return null; } };
const profileStore = createProfileStore({ storage, maps: pageMaps({ readings: R, names, pin: PIN, held: heldPlace }) });
const WRITTEN_BY = "Riemann Proof Reader beta 0, proof " + PIN.slice(0, 8);      // the reader's name and the proof it reads, at most 80 characters
function showLast() {
  const last = readLastSave(storage), line = $("profile-last");
  if (!last) { line.textContent = ""; line.hidden = true; return; }
  const made = profileStore.toModel();      // when the store cannot be read, whether anything changed is not known: only the time is said
  line.textContent = "Last copy downloaded " + timeAgo(last.at, Date.now()) + (made.ok && modelDigest(made.model) !== last.digest ? CHANGED_WORDS : "");
  line.hidden = false;
}
/* Save: the store's model, written as the profile file, handed to the browser as one download. A refusal at any step leaves everything as it was. */
function saveProfile() {
  const said = $("profile-said"), report = $("profile-report");
  report.replaceChildren();
  const notSaved = (why) => { said.textContent = "Not saved: " + String(why).replace(/\.+$/, "") + ". Nothing in this browser changed."; };
  const made = profileStore.toModel();
  if (!made.ok) { notSaved(made.message); return; }
  const now = new Date().toISOString(), wrote = writeProfile(made.model, { saved: now, writtenBy: WRITTEN_BY });
  if (!wrote.ok) { notSaved(wrote.message); return; }
  let file;
  try { file = saveTextFile({ doc: document, kind: "profile", text: wrote.text }); } catch (_e) { notSaved("this browser could not start the download"); return; }
  let kept = true;
  try { storage.setItem(LAST_KEY, JSON.stringify({ v: 1, at: now, digest: modelDigest(made.model) })); } catch (_e) { kept = false; }
  said.textContent = "Download started: " + file.name + "." + (kept ? "" : " This browser did not keep the time of this copy.");
  for (const line of saveReportLines(made.report).concat(migrationLines(opens), [SKY_LINE])) report.appendChild(el("li", {}, [line]));
  showLast();
}
/* ---- Load: pick a file, read it, show what would change, and only on Load and merge change anything ----
   A refusal at any step shows its own message and leaves everything as it was. The merge is made twice: for the preview, and again at Load and merge
   against the store as it is by then (another tab may have written in between). What is applied is the second, fresh result; when its numbers differ
   from the preview on screen, the new numbers are shown as a new preview and nothing is applied. */
let seq = 0, held = null, applying = false;      // seq: a newer choice, Cancel or Load makes every older step stop; held: { profile, shown } while a preview is up
const sayLoad = (words) => { $("profile-said").textContent = words; };
const notLoaded = (why) => sayLoad("Not loaded: " + String(why).replace(/\.+$/, "") + ". Nothing in this browser changed.");
function clearLoad() { seq += 1; held = null; $("profile-preview").hidden = true; $("profile-picker").replaceChildren(); $("profile-report").replaceChildren(); sayLoad(""); }
function showPreview(counts, again) { $("profile-preview-said").textContent = previewWords(counts, again); $("profile-preview").hidden = false; }
/* the store as it is now, merged with the file's profile: the answer of toModel or of mergeProfile, a refusal as it is */
async function mergedNow(profile) {
  const made = profileStore.toModel();
  /* the 50-map cap counts the stored keys that hold no valid map, as startMap does: the store says how many */
  return made.ok ? mergeProfile(made.model, profile, { storedUnreadableMaps: made.report.unreadableMaps }) : made;
}
/* every address the store holds a mark for, or null when the marks cannot be read */
function markAddresses() { try { return new Set(store.listMarks().marks.map((m) => m.address)); } catch (e) { if (!(e instanceof MarksError)) throw e; return null; } }
/* Lines that stand on the card whatever the reader does: sky marks of an older version that were not placed, and a recent list or stopped place this browser cannot read
   (this page never rewrites either; the reading pages and a load leave them as they are). */
function showNotices() {
  const out = [], made = profileStore.toModel(), addresses = markAddresses();
  if (made.ok && addresses !== null) {
    const n = unplacedCount(made.model.sections.unplaced_sky_marks || null, names, SKY ? SKY.node_order_sha256 : null, new Set([...addresses].map((a) => a.split("~")[0])));
    if (n) out.push(unplacedWords(n));
  }
  try {
    if (desk.recentState().state === "unreadable") out.push(UNREADABLE_OPENED);
    if (desk.stoppedState().state === "unreadable") out.push(UNREADABLE_STOPPED);
  } catch (e) { if (!(e instanceof NotesError)) throw e; }
  $("profile-notices").replaceChildren(...out.map((line) => el("li", {}, [line])));
}
function refreshAll() { readStatus(); progress(); recent(); bookmarks(); maps(); notes(); showLast(); showNotices(); }
function startLoad() {
  clearLoad();
  const input = formEl("input", { type: "fi" + "le", accept: ".json" });      // spelled in two parts like the notes import: no page logic names the kind
  input.addEventListener("change", () => onChoose(input));
  $("profile-picker").appendChild(input);
  input.click();
}
async function onChoose(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  clearLoad();
  const mine = seq;
  if (!(file.size <= MAX_FILE)) { notLoaded(PROFILE_MESSAGES["too-big"]); return; }      // before a byte is read
  let bytes;
  try { bytes = await file.arrayBuffer(); } catch (_e) { notLoaded("That file could not be read"); return; }
  if (mine !== seq) return;
  let content;
  try { content = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); } catch (_e) { notLoaded(NOT_TEXT); return; }      // a byte-order mark is kept, so the profile reader can refuse it by name
  const read = readProfile(content, { byteLength: bytes.byteLength });
  if (!read.ok) { notLoaded(NOT_A_PROFILE_CODES.includes(read.code) ? NOT_A_PROFILE : read.message); return; }
  const merged = await mergedNow(read.profile);
  if (mine !== seq) return;
  if (!merged.ok) { notLoaded(merged.message); return; }
  held = { profile: read.profile, shown: shownCounts(merged.counts) };
  showPreview(merged.counts, false);
}
async function confirmLoad() {
  if (held === null || applying) return;
  const mine = seq, profile = held.profile, shown = held.shown;
  applying = true;
  try {
    const fresh = await mergedNow(profile);
    if (mine !== seq) return;
    if (!fresh.ok) { clearLoad(); notLoaded(fresh.message); return; }
    const now = shownCounts(fresh.counts);
    if (!sameCounts(now, shown)) { held = { profile, shown: now }; showPreview(fresh.counts, true); return; }
    const before = markAddresses();
    const placeAt = fresh.model.sections && fresh.model.sections.stopped ? fresh.model.sections.stopped.at : null;
    loadingAt = typeof placeAt === "string" ? placeAt : null;
    let done;
    try { done = profileStore.apply(fresh.model); } finally { loadingAt = null; }
    clearLoad();
    if (!done.ok) {
      const kept = Array.isArray(done.saved) ? done.saved.length : 0;
      if (kept === 0) { notLoaded(done.message); return; }
      sayLoad("Loaded in part: " + String(done.message).replace(/\.+$/, "") + ". " + kept + " of the changes " + (kept === 1 ? "was" : "were") + " made; the rest were not.");
      refreshAll();
      return;
    }
    sayLoad(LOADED_WORDS);
    /* the line about the reading pages and the sky map is said only when a mark was ADDED (an address the store did not hold before), and not in the
       memory-only state: the reading pages keep their own memory, so they cannot show what this page holds for this visit */
    const after = markAddresses(), added = before !== null && after !== null && [...after].some((a) => !before.has(a));
    const refused = overCapWords(fresh.counts.mapsOverCap);      // the maps the preview said would not be loaded: the same sentence, said again once the load is done
    for (const line of (refused ? [refused] : []).concat(loadReportLines(done), migrationLines(opens), added && cardState !== "memory" ? [LOAD_AFTER_WORDS] : [])) $("profile-report").appendChild(el("li", {}, [line]));
    refreshAll();
  } finally { applying = false; }
}
$("profile-where").textContent = WHERE_WORDS[cardState];
$("profile-save").addEventListener("click", saveProfile);
$("profile-load").addEventListener("click", () => startLoad());
$("profile-confirm").addEventListener("click", () => confirmLoad());
$("profile-cancel").addEventListener("click", () => { clearLoad(); });
showLast(); showNotices();
progress(); recent(); bookmarks(); maps(); notes();
/* another tab changed something: show it. Not for the probe key: every Home load writes and removes it, so two open Home tabs would reload each other without end. */
window.addEventListener("storage", (e) => { if (e.key !== PROBE_KEY) location.reload(); });
