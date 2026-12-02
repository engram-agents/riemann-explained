"""Mutants of the sky page (explorer.html): each is ONE exact-once text replacement, run against the cells named for it in test_explorer.py.
A mutant is KILLED only when its run prints a FAIL line other than "FAIL page start" (a page that is merely slow under load looks the same as a page the mutant broke). A run that stops without such a line (a crash, a timeout, only a page-start line) is STOPPED, which is
not a kill and makes the exit status 1: the number this file reports is the number of FAIL-line kills. A mutant whose target is not in the page exactly once is REFUSED.
Nothing is written inside the repository: each mutated page is a file in a temporary folder, handed to the cells as SKY_PAGE.

    python3 viewer/sky/test/mutants.py            # all of them, three at a time (MUT_WORKERS)
    MUT_FROM=10 MUT_TO=13 python3 viewer/sky/test/mutants.py        # a range, by position in the list

Run it on an idle machine and wait for its last line ("killed N of N"); never kill processes by pattern while it runs (the cells' browsers are its workers).
Real Chrome through Playwright, no CI here: the author runs it by hand and the PR states the count.
"""
import concurrent.futures as cf
import os, re, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); PAGE = os.path.join(os.path.dirname(HERE), "explorer.html"); CELLS = os.path.join(HERE, "test_explorer.py")
M = [
 ("the line does not follow the camera", "if (XP) updateOrient(); needDraw = false;", "needDraw = false;", "zoomed in on a cloud"),
 ("FIND puts Lean names first", "return [...tn, ...t0, ...t1, ...t2].slice(0, 20)", "return [...tn, ...t2, ...t0, ...t1].slice(0, 20)", "v5 FIND"),
 ("Rests on in citation order again", 'if (X.tab === "rests" && V3) ord.sort(', 'if (false) ord.sort(', "v5 Rests on"),
 ("no keepChosenVisible", "function keepChosenVisible() { if (!XP", "function keepChosenVisible() { return; if (!XP", "after a jump"),
 ("the draft banner stays a bar", "body.xp #made:not([data-warn]) { display:none; } ", "", "v5 banner"),
 ("no draft line in the Key", 'if (!$("made").hidden && !$("made").dataset.warn && $("made").textContent) {', 'if (false) {', "v5 banner"),
 ("the page's own edges key ignored", 'else if ((!PUBLISHED && q.get("edges")) || CONFIG.edges) {', 'else if (!PUBLISHED && q.get("edges")) {', "v5 edges"),
 ("base64 blocks decoded wrongly", '.replace(/\\s+/g, ""), bin = atob(txt)', '.replace(/\\s+/g, "").slice(4), bin = atob(txt)', "v5 edges"),
 ("the left finger tracks from the pinch's start", "    else if (ptrs.size === 1) { const r = [...ptrs.values()][0]; last = { x: r.x, y: r.y }; }", "    else if (false) {}", "v5 F7"),
 ("F8: a bigger star wins within 300 px again", "const tie = dmin + 3 / cam.k", "const tie = dmin + 300 / cam.k", "v5.1 F8"),
 ("F3: no plates", "if (!plateOff) { const w = fgx.measureText", "if (false) { const w = fgx.measureText", "v5.1 F3"),
 ("F4: a choose leaves the tray shut", 'if (!matchMedia("(min-width:1024px)").matches && X.tray < 1) X.tray = 1;', "", "v5.1 F4"),
 ("F6: In view in citation order again", "(V3 ? RESTS_RANK[S.kindname[a]] - RESTS_RANK[S.kindname[b]] : 0) || ", "", "v5.1 F6"),
 ("the line puts the name first again", 'orient_line: "Zoom {z}× · {name}"', 'orient_line: "{name} · zoom {z}×"', "zoomed in on a cloud"),
 ("the layout sentences left out of the Key", 'for (const t of KEY_LAYOUT) { const p = document.createElement("p");', 'for (const t of []) { const p = document.createElement("p");', "layout Key"),
 ("v6 the home button says Home again", 'btn_home: "Path to the final theorem"', 'btn_home: "Home"', "v7.5 labels"),
 ("the chosen star named twice again", "if (txt === nameOf(X.chosen) && Math.hypot(tx - ccx, ty - ccy) < 40 * DPR) continue;", "", "v5.1: the chosen star's name"),
 ("the long name pushes the mark up again", ".xname { font-weight:600; min-width:0; flex:1 1 6rem;", ".xname { font-weight:600; min-width:0;", "v5.1 row"),
 ("the Key button under the side panel again", " body.xp #tools { right:372px; }", "", "v5.1 Key button"),
 ("the pulse runs a to b again", "return [bx + (ax - bx) * pu, by + (ay - by) * pu]; }", "return [ax + (bx - ax) * pu, ay + (by - ay) * pu]; }", "v5.1 pulse"),
 ("the tray leaves the line-style words out again", 'if (on("O5") && lst) about.appendChild(mk("p", { class: "xnote", "data-keyline": "1", text: STR.key_sky_use_where }));', "", "v5.1 tray"),
 ("the sky draws the pulse its old way", "[px, py] = pulseDot(ax, ay, bx, by, pu); fgx.beginPath(); fgx.arc(px, py, 1.8 * DPR", "[px, py] = [ax + (bx - ax) * pu, ay + (by - ay) * pu]; fgx.beginPath(); fgx.arc(px, py, 1.8 * DPR", "v5.1 pulse"),

 ("v6 Open does not go to the star's page", 'if (CONFIG.open) location.href = CONFIG.open.replace("{i}", String(i)); else', 'if (false) location.href = CONFIG.open.replace("{i}", String(i)); else', "v6 open"),
 ("v6 display field ignored", "const nameOf = (i) => (D.display ?", "const nameOf = (i) => (false ?", "v6 display"),
 ("v6 a display list of the wrong length is used", "Array.isArray(raw.display) && raw.display.length === nStars ? raw.display : null", "Array.isArray(raw.display) ? raw.display : null", "v6 display"),
 ("v6 the address can swap the registry in the published form", 'const reg = PUBLISHED ? null : q.get("registry");', 'const reg = q.get("registry");', "v6 published"),
 ("v6 the address can swap the edge folder in the published form", 'else if ((!PUBLISHED && q.get("edges")) || CONFIG.edges) { Edges.base = ((!PUBLISHED && q.get("edges")) || CONFIG.edges)', 'else if (q.get("edges") || CONFIG.edges) { Edges.base = (q.get("edges") || CONFIG.edges)', "v6 published"),
 ("v6 hover without the data guard", 'if (!D || type === "touch") return;', 'if (type === "touch") return;', "v6 guard"),
 ("v6 tap without the data guard", "function tap(x, y, type) {\n    if (!D) return;\n", "function tap(x, y, type) {\n", "v6 guard"),
 ("v6 the mark reads 'understood' again", 'mark_understood: "Followed"', 'mark_understood: "understood"', "v6 marks"),
 ("v7 the Key line for the rings is the old one", "Rings are your own marks: solid followed, dashed not sure, double objected, half in progress.", "Rings: your own marks (followed, not sure, objected, in progress).", "v7 Key"),
 ("v6 no pill", "if (CONFIG.nav) {", "if (false) {", "v6 pill"),
 ("v6 no arrival at a star on load", "window.__star.xp = xpApi; arrive(); showIntro(); });", "window.__star.xp = xpApi; showIntro(); });", "v6 arrive"),
 ("v6 no arrival when the hash changes", 'addEventListener("hashchange", arrive);', "", "v6 arrive"),
 ("v6 the Open button says Open again", 'btn_open: "Open this result"', 'btn_open: "Open"', "v7.5 labels"),
 ("v7 followed drawn dashed", 'c.setLineDash(mark === "not sure" ? [4 * dpr, 3 * dpr] : []);', 'c.setLineDash([4 * dpr, 3 * dpr]);', "v7 rings"),
 ("v7 objected drawn as one ring", 'if (mark === "objected") { c.arc(x, y, r * 0.8', 'if (false) { c.arc(x, y, r * 0.8', "v7 rings"),
 ("v7 in progress drawn as a full ring", 'else if (mark === "in progress") c.arc(x, y, r, Math.PI, 2 * Math.PI);', 'else if (false) c.arc(x, y, r, Math.PI, 2 * Math.PI);', "v7 rings"),
 ("v7 objected not red", 'c.strokeStyle = mark === "objected" ? RING_RED : RING_INK;', 'c.strokeStyle = RING_INK;', "v7 rings"),
 ("v7 the lens draws a plain ring again", "markRing(fgx, p[0], p[1], 8 * DPR, v, DPR); } },", 'fgx.strokeStyle = "#fff"; fgx.lineWidth = 2 * DPR; fgx.beginPath(); fgx.arc(p[0], p[1], 8 * DPR, 0, 6.2832); fgx.stroke(); } },', "v7 rings"),
 ("v7 the pill is a fixed box again", '{ text: ".sitepill{display:flex;flex-wrap:wrap;', '{ text: ".sitepill{position:fixed;z-index:50;top:64px;right:12px;display:flex;flex-wrap:wrap;', "v7 pill"),
 ("v7 the intro ignores the flag", "&& !introSeen()) {      // v7", ") {      // v7", "v7 intro"),
 ("v7 the intro shows on a star's own page", "!/^#s[0-9]+$/.test(location.hash) && !introSeen()", "!introSeen()", "v7 intro"),
 ("v7 the intro dismiss stores nothing", 'try { localStorage.setItem("sky.intro", "1"); } catch (_e) {} box.remove();', "box.remove();", "v7 intro"),
 ("v7 Escape does not close the intro", 'esc = (e) => { if (e.key === "Escape") gone(); };', "esc = (e) => {};", "v7 intro"),
 ("v7 a download value is not checked", 'typeof raw.download === "string" && /^[A-Za-z0-9._\\/-]+$/.test(raw.download) && ', 'typeof raw.download === "string" && ', "v7 intro"),
 ("v7 a start star is not range-checked", "Number.isInteger(raw.start) && raw.start >= 0 && raw.start < nStars ? raw.start : -1", 'typeof raw.start === "number" ? raw.start : -1', "v7 intro"),
 ("v7 the Start button points at an index not the start field", 'href: CONFIG.introRead.replace("{i}", String(D.start))', 'href: CONFIG.introRead.replace("{i}", "0")', "v7 intro"),
 ("v7 no page title", "if (CONFIG.title) document.title = CONFIG.title;", "", "v7 title"),
 ("v7 the distance line says routes again", 'route_home_line: "{n} dependency steps from the final theorem"', 'route_home_line: "One of the shortest routes: {n} steps to the final theorem"', "HOME"),
 ("v7 the final theorem has no own line", "i === 0 ? STR.dist_final :", "false ? STR.dist_final :", "v7 card"),
 ("v7.1 star 0 is named the final theorem again", '(S.kind[i] === 2 ? SUN_NAME : "A result")', '(S.kind[i] === 2 ? "The final theorem" : "A result")', "v7 star 0"),
 ("v7 the facts line says cited by again", 'fill(nUse === 1 ? STR.card_used_by_one : STR.card_used_by, { m: nUse })', '"cited by " + nUse + " results"', "v7.5 card: the top of the card"),
 ("v7.2 stars.depth is ignored", "const known = D.depth ? D.depth[i] :", "const known = false ? D.depth[i] :", "v7.2 depth"),
 ("v7.2 a depth list of the wrong length is used", "raw.stars.depth.length === nStars && ", "", "v7.2 depth"),
 ("v7.2 depth entries are not validated", "raw.stars.depth.every((d) => Number.isInteger(d) && d >= -1) && ", "", "v7.2 depth"),
 ("v7.2 star 0 depth is not checked", " && raw.stars.depth[0] === 0 ? raw.stars.depth : null", " ? raw.stars.depth : null", "v7.2 depth"),
 ("v7.2 a star outside the proof shows steps", "known < 0 ? STR.dist_outside :", "false ? STR.dist_outside :", "v7.2 depth"),
 ("v7.3 a list for another build is used", 'if (!D.orderSha || j.build !== D.orderSha) { X.wanted.status = "stale"; return; }', 'if (false) { X.wanted.status = "stale"; return; }', "v7.3 filter"),
 ("v7.3 more than 20 stars are lit", "X.wanted.top = top.slice(0, 20);", "X.wanted.top = top.slice(0, 30);", "v7.3 filter"),
 ("v7.3 a want below 1 is accepted", "!Number.isInteger(it.want) || it.want < 1", "!Number.isInteger(it.want)", "v7.3 filter"),
 ("v7.3 a star with a reading is lit", "|| (D.S.read && D.S.read[i])) continue;", ") continue;", "v7.3 filter"),
 ("v7.3 a doubled name is listed twice", "|| i < 0 || n.has(i) ||", "|| i < 0 ||", "v7.3 filter"),
 ("v7.3 the private prefix is not stripped for the list", "const i = at.get(wantedKey(it.s));", "const i = at.get(it.s);", "v7.3 filter"),
 ("v7.3 the brackets are in the mark ink", "c.strokeStyle = SITE_INK; c.lineWidth = 1.5 * dpr;", "c.strokeStyle = RING_INK; c.lineWidth = 1.5 * dpr;", "v7.3 brackets"),
 ("v7.3 the brackets have three corners", "[[-1, -1], [1, -1], [1, 1], [-1, 1]]", "[[-1, -1], [1, -1], [1, 1]]", "v7.3 brackets"),
 ("v7.3 a star with no requests reads 0", ': "—") + (have ? ""', ': "0") + (have ? ""', "v7.3 card"),
 ("v7.3 a star with a reading gets a Readers row", "if (CONFIG.wanted && !D.S.read[i]) {", "if (CONFIG.wanted) {", "v7.3 card"),
 ("v7.3 the filter is on by default", "wantedOn: false,", "wantedOn: true,", "v7.3 published form"),
 ("v7.3 the brackets show while the filter is off", 'if (!X.wantedOn || X.wanted.status !== "ok") return;', 'if (X.wanted.status !== "ok") return;', "v7.3 brackets on the sky"),
 ("v7.3 an error is not said", 'if (X.wantedOn && X.wanted.status === "error") notes.push(STR.wanted_error);', "", "v7.3 filter"),
 ("v7.3 a stale list is not said", 'if (X.wantedOn && X.wanted.status === "stale") notes.push(STR.wanted_stale);', "", "v7.3 filter"),
 ("v7.3 the request count is not shown", 'fill(X.wanted.n.get(i) === 1 ? STR.req_one : STR.req_many, { n: X.wanted.n.get(i) })', '"x"', "v7.3 card"),
 ("v7.4 the handle does nothing", '$("xgrip").addEventListener("click", () => { X.tray = (X.tray + 1) % 3; render(); });', '$("xgrip").addEventListener("click", () => {});', "v7.4 handle"),
 ("v7.4 the handle is not centred", "#xgrip { flex:none; display:flex; align-items:center; justify-content:center;", "#xgrip { flex:none; display:flex; align-items:center; justify-content:flex-start;", "v7.4 handle"),
 ("v7.4 the chevron never turns", 'X.tray >= 2 ? "M5 5 L17 13 L29 5" : "M5 13 L17 5 L29 13"', '"M5 13 L17 5 L29 13"', "v7.4 handle"),
 ("v7.4 the handle never says less", "X.tray >= 2 ? STR.grip_less : STR.grip_more", "STR.grip_more", "v7.4 handle"),
 ("v7.4 the handle shows on a wide window", "@media (min-width:1024px) { #xgrip { display:none; } }", "", "v7.4 handle: on a wide"),
 ("v7.4 the details are remembered across stars", "X.chosen = i; X.open = false; X.about = false;", "X.chosen = i; X.open = false;", "v7.4 card"),
 ("v7.4 the details are always shown", "if (X.about) sec.appendChild(about); return sec;", "sec.appendChild(about); return sec;", "v7.4 card"),
 ("v7.4 Fly is the first button again", 'slots: ["card_button"], order: { card_button: 50 }', 'slots: ["card_button"], order: { card_button: 10 }', "v7.4 card"),
 ("v7.4 the tap does not say it is open", '"aria-expanded": String(X.about)', '"aria-expanded": "false"', "v7.4 card"),
 ("v7.4 the Mark button does not say whose mark", 'if (X.marks[i]) sel_.setAttribute("aria-label"', 'if (false) sel_.setAttribute("aria-label"', "v7.4 card"),
 ("v7.5 no sparkle on the Open button", 'if (D.S.read[i]) ob_.insertAdjacentHTML("afterbegin", SPARKLE_SVG); return ob_;', "return ob_;", "v7.5 sparkle"),
 ("v7.5 the sparkle on every Open button", 'if (D.S.read[i]) ob_.insertAdjacentHTML("afterbegin", SPARKLE_SVG);', 'if (true) ob_.insertAdjacentHTML("afterbegin", SPARKLE_SVG);', "v7.5 card"),
 ("v7.5 no sparkle in the list rows", 'if (D.S.read[i]) nm_.insertAdjacentHTML("beforeend", SPARKLE_SVG);', "", "v7.5 path"),
 ("v7.5 the sparkle is not in the AI colour", ".xsparkle { color:#e8c27a;", ".xsparkle { color:#ff0000;", "v7.5 sparkle"),
 ("v7.5 the Key does not tie the white point to the sparkle", '["White point or sparkle: we have read it; an AI reading exists.",', '["White point: we have read it.",', "Key legend"),
 ("v7.5 the reading line is back on top", 'sec.appendChild(mk("h3", { text: nameOf(i) }));', 'sec.appendChild(mk("h3", { text: nameOf(i) })); sec.appendChild(mk("p", { class: "xinfo xreading", "data-reading": "1", text: D.S.read[i] ? "Has a reading" : "No reading yet" }));', "v7.5 card"),
 ("v7.5 no Path tab", '...(rtP ? [["path", STR.tab_path]] : [])', "...[]", "v7.5 path"),
 ("v7.5 the Path tab zooms in", "const k = Math.min(cam.k, 0.82 * Math.min(", "const k = Math.min(1e9, 0.82 * Math.min(", "v7.5 path"),
 ("v7.5 the Path tab moves the camera when the path is in view", "if (inView) return;      // the whole path", "      // the whole path", "v7.5 path"),
 ("v7.5 the fit uses the whole window height", "(H / DPR) / Math.max(y1 - y0, 1e-6)", "(innerHeight * 3) / Math.max(y1 - y0, 1e-6)", "v7.5 path"),
 ("v7.5 leaving the Path tab keeps the highlight", 'X.route = id === "path" ? routeOf(X.chosen).path : null;', 'X.route = id === "path" ? routeOf(X.chosen).path : X.route;', "v7.5 path"),
 ("v7.5 the path list runs backwards", "rtP.path.forEach((q) =>", "[...rtP.path].reverse().forEach((q) =>", "v7.5 path"),
 ("v7.5 the path heading says the path", 'path_heading: "A shortest path to the final theorem: {n} steps"', 'path_heading: "The path to the final theorem: {n} steps"', "v7.5 path"),
 ('v7.6 the bar never moves into the card', 'if (cardEl) { cardEl.appendChild(barEl);', 'if (false) { cardEl.appendChild(barEl);', 'v7.6 tray'),
 ('v7.6 the made-up line stays above the body when a star is chosen', 'cardEl.appendChild(barEl); trayEl.appendChild($("made"));', 'cardEl.appendChild(barEl);', 'v7.6 tray'),
 ('v7.6 clearing puts the bar after the body again', 'else { trayEl.insertBefore($("made"), notesEl); trayEl.insertBefore(barEl, $("made")); }', 'else { trayEl.insertBefore(barEl, $("made")); trayEl.insertBefore($("made"), notesEl); }', 'v7.6 tray'),
 ('v7.6 the whole-sky line says Whole sky again', 'return z <= 1.05 ? "" :', 'return z <= 1.05 ? STR.orient_whole :', 'v5 ORIENT'),
 ('v7.6 an empty orient line still takes room', '.xline:empty { display:none; } ', '', 'v5 ORIENT'),
 ('v7.6 the Path tab leaves the tray where it was', 'if (id === "path" && !matchMedia("(min-width:1024px)").matches) X.tray = 1; ', '', 'v7.6 path'),
 ('v7.6 the final theorem shows the raw Lean name', '(i === 0 ? SUN_NAME : ourName(i) || repoName(i))', '(ourName(i) || repoName(i))', 'v7.6 names'),
 ('v7.6 the sparkle is keyed on the final theorem, not the flag', 'if (D.S.read[i]) ob_.insertAdjacentHTML("afterbegin", SPARKLE_SVG)', 'if (i === 0) ob_.insertAdjacentHTML("afterbegin", SPARKLE_SVG)', 'v7.6 sparkle'),
 ('v7.6 the navigation row is indented inside the card', '.xchosen #xbar { padding-left:0; padding-right:0; } ', '', 'v7.6 tray'),
 ('v7.7 the pill is not cleared when the panel is laid out', 'function sizeStage() { clearPill(); const wide', 'function sizeStage() { const wide', 'v7.7 pill'),
 ('v7.7 a pill added late is not cleared', 'new MutationObserver(() => { if (XP) clearPill(); }).observe(document.body, { childList: true });', '', 'v7.7 pill'),
 ("v7.7 the clearance stops short of the pill's bottom edge", 'Math.ceil(r.bottom + 8 - t.top)', 'Math.ceil(r.bottom - 40 - t.top)', 'v7.7 pill'),
 ('v7.7 the padding stays when there is no pill', 'trayEl.style.paddingTop = pad > 0 ? pad + "px" : "";', 'trayEl.style.paddingTop = pad > 0 ? pad + "px" : "106px";', 'v7.7 pill'),
 ('v7.7 the Lean line shows with no result page', 'if (CONFIG.open) about.appendChild(mk("p", { class: "xnote", "data-lean-note"', 'if (true) about.appendChild(mk("p", { class: "xnote", "data-lean-note"', 'v7.7 Lean line'),
 ('v7.7 the Lean line has other words', 'lean_note: "The statement in Lean is on this result\'s page."', 'lean_note: "The Lean statement is on its page."', 'v7.7 Lean line'),
 ('v7.7 the facts line repeats a phrase again', 'let info = joinFacts([', 'let info = ((a) => a.join(" \\u00b7 "))([', 'v7.7 facts line'),
 ('v7.7 the facts join does not fold case or spacing', 'const k = String(t).toLowerCase().replace(/\\s+/g, " ").trim();', 'const k = String(t).trim();', 'v7.7 facts line'),
 ('v7.7 the facts join keeps empty parts', 'if (!k || seen.has(k)) return false;', 'if (seen.has(k)) return false;', 'v7.7 facts line'),
 ('v7.7 a number prefix matches without the dot boundary', 'v.startsWith(num + ".")', 'v.startsWith(num)', 'v7.7 search by number'),
 ('v7.7 prefix matches come in index order, not number order', 'pre.sort((a, b) => natCmp(D.numbers[a], D.numbers[b]));', 'pre.sort((a, b) => a - b);', 'v7.7 search by number'),
 ('v7.7 a repeated number is accepted', '|| idx.has(v)) { ok = false; break; }', ') { ok = false; break; }', 'v7.7 search by number'),
 ('v7.7 a number with a letter is accepted', '|| !/^\\d+(\\.\\d+)*$/.test(v)', '', 'v7.7 search by number'),
 ('v7.7 a refused numbers field is not announced', 'if (D.numbersRefused) notes.push(STR.numbers_refused); ', '', 'v7.7 search by number'),
 ('v7.7 the Path tab does not scroll to its list', 'if (id === "path") { fitPath(X.route); showPathList(); } }', 'if (id === "path") { fitPath(X.route); } }', 'v7.7 path list'),
 ('v7.7 the desktop panel scrolls to the list too', 'function showPathList() { if (matchMedia("(min-width:1024px)").matches) return;', 'function showPathList() {', 'v7.7 path list'),
 ("v7.8 the facts line says 'read by us' again", 'D.S.read[i] ? "" : "no reading yet"]);', 'D.S.read[i] ? "read by us" : "no reading yet"]);', 'v7.8 facts line'),
 ("v7.8 the facts line says 'not read yet' again", 'D.S.read[i] ? "" : "no reading yet"]);', 'D.S.read[i] ? "" : "not read yet"]);', 'v7.8 facts line'),
 ('v7.8 the Path scroll goes to the tabs, not the Find box', 'bodyEl.querySelector(".xfind") || bodyEl.querySelector(".xtabs")', 'bodyEl.querySelector(".xtabs")', 'v7.7 path list'),
 ('v7.8 the made-up line is fixed over the tray bottom', 'body.xp #made[data-warn] { position:static;', 'body.xp #made[data-warn] { position:fixed; bottom:0;', 'v7.8 controls'),
 ('v7.10 feedback: the values are not percent-encoded', 'encodeURIComponent(v).replace(/[!\'()*]/g, (ch) => "%" + ch.charCodeAt(0).toString(16).toUpperCase())', 'v', 'feedback cells 1'),
 ('v7.10 feedback: the parentheses are left literal', '.replace(/[!\'()*]/g, (ch) => "%" + ch.charCodeAt(0).toString(16).toUpperCase())', '', 'feedback cells 1'),
 ('v7.10 feedback: the address is the whole location', 'const address = live ? here.origin + here.pathname : FEEDBACK.disk;', 'const address = live ? location.href : FEEDBACK.disk;', 'feedback cell 1 (deployed)'),
 ('v7.10 feedback: the hash is added to the address', 'const address = live ? here.origin + here.pathname : FEEDBACK.disk;', 'const address = live ? here.origin + here.pathname + location.hash : FEEDBACK.disk;', 'feedback cell 1 (deployed)'),
 ('v7.10 feedback: a stored mark is added to the address', 'const address = live ? here.origin + here.pathname : FEEDBACK.disk;', 'const address = live ? here.origin + here.pathname + (localStorage.getItem("sky.marks") || "") : FEEDBACK.disk;', 'feedback cell 3: the two hrefs'),
 ('v7.10 feedback: the location is spread into the wish parameters', 'fbQuery({ template: "4-wish.yml", component: FEEDBACK.component })', 'fbQuery({ template: "4-wish.yml", component: FEEDBACK.component, ...location })', 'feedback cell 2 (live)'),
 ('v7.10 feedback: a title key is added', 'fbQuery({ template: "1-broken.yml", component: FEEDBACK.component, address })', 'fbQuery({ template: "1-broken.yml", component: FEEDBACK.component, address, title: "x" })', 'feedback cell 2 (live)'),
 ('v7.10 feedback: a copy from disk sends its path', 'const address = live ? here.origin + here.pathname : FEEDBACK.disk;', 'const address = here.origin + here.pathname;', 'feedback cells 1, 3a'),
 ('v7.10 feedback: any origin counts as the site', 'here.origin === FEEDBACK.site && ', '', 'feedback cells 1, 3a'),
 ('v7.10 feedback: the link keeps its opener and referrer', 'rel="noopener noreferrer">Report a problem', 'rel="noopener">Report a problem', 'feedback cell 5'),
 ('v7.10 feedback: the wish link opens in the same tab', '<a data-feedback="wish" target="_blank" rel', '<a data-feedback="wish" rel', 'feedback cell 5'),
 ('v7.10 feedback: a word changed', 'Report a problem</a>', 'Report a bug</a>', 'feedback cell 6'),
 ('v7.10 feedback: the escape set is narrowed to parentheses', '.replace(/[!\'()*]/g, (ch)', '.replace(/[()]/g, (ch)', 'feedback cell 3b (escape set)'),
 ('v7.10 feedback: any origin that starts with the site counts', 'here.origin === FEEDBACK.site && ', 'here.origin.startsWith(FEEDBACK.site) && ', 'feedback cell 3a (exact origin)'),
 ('v7.11 legend: the ring marker is drawn as a disc', 'kind === 1 ? smooth(0.2, 0, Math.abs(d - 0.62)) * 0.95', 'kind === 1 ? smooth(1, 0.5, d) * 0.4', 'Key legend: a filled marker'),
 ("v7.11 legend: the ring radius differs from the sky's", 'Math.abs(d - 0.62)', 'Math.abs(d - 0.5)', "Key legend: the legend's marker formulas"),
 ('v7.11 legend: the read marker loses its white centre', 'if (read && kind < 1.5) { const w', 'if (false && kind < 1.5) { const w', 'Key legend: a filled marker'),
 ('v7.11 legend: the four-ray marker is tiny', 'spike(14, 14, SPIKE_ARM, "rgba(255,244,214,0.95)", g, 3)', 'spike(14, 14, 3, "rgba(255,244,214,0.95)", g, 3)', 'Key legend: the four-ray marker'),
 ('v7.11 legend: the cloud does not fade', 'gr.addColorStop(1, `rgba(${c},0)`)', 'gr.addColorStop(1, `rgba(${c},0.75)`)', 'Key legend: the four-ray marker'),
 ('v7.11 legend: every colour marker has the first colour', 'KIND_HEX.map((h) => legendPoint(0, hex(h), 1, false, 13))', 'KIND_HEX.map((h) => legendPoint(0, hex(KIND_HEX[0]), 1, false, 13))', 'Key legend: the five colour markers'),
 ('v7.11 legend: the markers leave their rows', '#keypanel .kmark { position:static; inset:auto; ', '#keypanel .kmark { ', 'Key legend: seven rows'),
 ('v7.11 legend: the layout tray is open', 'd.appendChild(sm); texts.push(sm.textContent);', 'd.open = true; d.appendChild(sm); texts.push(sm.textContent);', 'Key legend: at 390 x 800'),
 ('v7.11 legend: a legend row says other words', '"Four rays: the main result of its part."', '"Four rays: the biggest result."', 'Key legend: seven rows'),
 ('v7.11 legend: the white-point row loses its sparkle', 'true, 26), legendSparkle()]],', 'true, 26)]],', 'v7.5 sparkle: never on the sky'),
 ('v7.11 legend: the dim and the bright marker are equally bright', 'legendPoint(0, hex(KIND_HEX[1]), BRIGHT[0], false, 12)', 'legendPoint(0, hex(KIND_HEX[1]), BRIGHT[3], false, 12)', "Key legend: the 'bigger, brighter' pair"),
 ('v7.11 legend: the cloud row is gone', '    ["A cloud is one part, named on the sky.", () => [legendCloud()]],\n', '', 'Key legend: seven rows'),
]

M = M[int(os.environ.get("MUT_FROM", "0")):int(os.environ.get("MUT_TO", str(len(M))))]
if os.environ.get("MUT_MATCH"): M = [e for e in M if re.search(os.environ["MUT_MATCH"], e[0] + " " + e[3], re.I)]      # only the mutants whose name or cell filter matches this regex
def run(args):
    k, (name, old, new, only) = args
    s = open(PAGE, encoding="utf-8").read()
    if s.count(old) != 1: return ("REFUSED", name, f"target occurs {s.count(old)} times")
    with tempfile.TemporaryDirectory(prefix="sky-mut-") as d:
        page = os.path.join(d, "explorer.html"); open(page, "w", encoding="utf-8").write(s.replace(old, new))
        pr = subprocess.run([sys.executable, CELLS, "--only", only], capture_output=True, text=True, env={**os.environ, "SKY_PAGE": page})
    red = [l for l in pr.stdout.splitlines() if l.startswith("FAIL")]
    real = [l for l in red if not l.startswith("FAIL page start")]
    if real: return ("KILLED", name, real[0][:90])
    if red: return ("STOPPED", name, "only a 'page start' FAIL line (the page did not start in time: re-run it alone on an idle machine)")
    if pr.returncode != 0: return ("STOPPED", name, "no FAIL line; the run stopped: " + (pr.stderr.strip().splitlines() or ["?"])[-1][:70])
    return ("SURVIVED", name, "")
kills = bad = 0
with cf.ThreadPoolExecutor(max_workers=int(os.environ.get("MUT_WORKERS", "3"))) as ex:
    for status, name, why in ex.map(run, list(enumerate(M))):
        print(status.ljust(8), name, "|", why, flush=True); kills += status == "KILLED"; bad += status != "KILLED"
print(f"killed {kills} of {len(M)} by a FAIL line; survivors, stopped or refused: {bad}"); sys.exit(1 if bad else 0)
