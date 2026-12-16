/* ---- dependency navigation (riemann-explained issue 640, contract v3): a result a reading cites opens in a window over the reading ----
   The window is the page's one sheet (#sheet, shell.html) holding a stack of levels, one per link followed, at most NAV_MAX. Each level adds one
   history entry with the address unchanged (pushState), so Back, Escape and the browser's or the phone's own back each pop one level; Close (x)
   removes them all with history.go(-depth). A level is made by the code that makes the page's own views, never by a second renderer: an unread
   star's level is nodeView(i) (atlas.js); a read star's is a copy of its card's parts on this page, taken when the level opens.
   With a fine pointer, resting 300 ms on a link, or keyboard focus on it, shows a small preview of the result it names.

   THE ONE NAME this part shares with the sheet's own script in shell.html: window.readerSheet. That script makes it; this part sets
   readerSheet.stack to { active, escape, closeAll } (at the end), and the sheet's script asks it before it closes the sheet (Close, the shade,
   Escape) or opens a panel. */
(() => {
  // The link places: ONE list. Every link in one of them whose href is #s<star index> opens the window.
  // #639 adds its two places here: the step inputs line and the Setting/Definitions blocks.
  const NAV_PLACES = ["a.useref", "details.rests ul.uses a"];
  const NAV_LINK = NAV_PLACES.join(", ");
  const NAV_MAX = 20;                        // levels; at the deepest one its links open nothing and a line says so
  const PREVIEW_MS = 300, PREVIEW_LINES = 8;
  const ID_REFS = ["for", "aria-controls", "aria-labelledby", "aria-describedby"];      // attributes that name an id: a copy keeps none of them

  const sheet = document.getElementById("sheet"), shade = document.getElementById("shade"), body = document.getElementById("sheet-body"), title = document.getElementById("sheet-title");
  const back = sheet && sheet.querySelector("header > button.back");
  if (!back || !shade || !body || !title || !window.readerSheet) return;      // a page without the sheet (the stand-in pages of the tests) has no window to open
  const byI = new Map(cards.filter((c) => c.a.dataset.i).map((c) => [Number(c.a.dataset.i), c]));      // the read stars: their cards on this page

  const stack = [];          // depth 1 first: { n, i, name, art, card, top (the sheet's scroll when it was left), via (the link followed from it) }
  let opener = null;         // the link that opened depth 1: focus goes back to it when the window closes
  let token = "";            // this stack's mark in history.state, so an entry of an earlier stack (before a reload, or after a Close) is not taken for its own
  let closing = null;        // a Close is under way: its history.go is pending, and { then } runs when its popstate lands
  let pending = 0;           // Back/Escape pops whose popstate has not landed yet: presses meanwhile pop no second entry
  let opened = 0;            // counts the opens: a level's late answer fills it only while that open is still on the stack (the sheet's `wanted` rule)
  let restoring = false;     // focus this part gives back to a link shows no preview

  const starOf = (a) => { const m = /^#s([0-9]+)$/.exec(a.getAttribute("href") || ""); return m ? Number(m[1]) : null; };
  const linkOf = (t) => { const a = t && t.closest ? t.closest(NAV_LINK) : null; return a && starOf(a) !== null ? a : null; };
  const known = (i) => !!SKY && i < SKY.names.length;
  const nameOf = (i) => (byI.has(i) ? byI.get(i).name.trim() : starTitle(SKY.names[i]));
  function quietFocus(e) { if (!e || !e.isConnected) return; restoring = true; try { e.focus({ preventScroll: true }); } finally { restoring = false; } }
  function ownPage(href) { const a = document.createElement("a"); a.className = "ownpage"; a.href = href; a.textContent = "Open its own page"; return a; }

  /* A copy of a part of a card: no id, no attribute that names an id, and no panel button (Q2: the Lean and AI panels open from the result's own
     page). It carries no listener: the page's handlers are delegated and find the star through closest("article.card"). */
  function copyOf(part) {
    const c = part.cloneNode(true);
    for (const b of c.querySelectorAll("button.mk[data-p]")) b.remove();
    for (const e of [c, ...c.querySelectorAll("*")]) { e.removeAttribute("id"); for (const a of ID_REFS) e.removeAttribute(a); }
    return c;
  }

  /* ---- levels ---- */
  function levelOf(i, s, name, own) {
    const art = document.createElement("article"); art.className = "card win"; art.dataset.s = s; art.dataset.i = String(i);
    const lv = { n: ++opened, i, name, art, card: { a: art, s, name, steps: [] }, top: 0, via: null };
    if (stack.length + 1 >= NAV_MAX) art.append(el("p", { class: "deepest status" }, ["This window has reached its deepest level: its links open nothing more here. ", ownPage(own)]));
    art.append(el("div", { class: "insight", hidden: "" }, []));      // the insight block that is coming: under the header, above the statement
    return lv;
  }
  // A read star: its card's statement, then (once #639 puts them on the cards) its Setting and Definitions blocks, then its uses list.
  function readLevel(i, c) {
    const own = "#" + c.a.id, lv = levelOf(i, c.s, c.name.trim(), own);
    const stmt = c.a.querySelector(":scope > .stmt");
    if (stmt) lv.art.append(copyOf(stmt));
    // #639: the card's Setting and Definitions blocks go HERE, copied as the statement is, when the cards carry them.
    const uses = [...c.a.querySelectorAll(":scope > details.foot:not(.rests)")].find((d) => d.querySelector(":scope > ul.uses"));
    if (uses) { const u = copyOf(uses); u.open = true; lv.art.append(u); }
    lv.art.append(restsBox(i), el("p", { class: "whole tools" }, [el("button", { type: "button", class: "mk bm", "aria-pressed": "false" }, ["Bookmark"])]),
      el("p", { class: "said small", role: "status" }, [""]), el("p", { class: "whole" }, [ownPage(own)]));
    paintMaps(lv.card);
    return lv;
  }
  // An unread star: its own view, made by nodeView. The window keeps no whole-result mark and no note (both live on the result's own page).
  function unreadLevel(i) {
    const s = SKY.names[i], own = "#s" + i, lv = levelOf(i, s, starTitle(s), own);
    const wait = el("p", { class: "small" }, ["Loading…"]);
    lv.art.append(wait);
    const live = () => stack.some((x) => x.n === lv.n);      // a late answer for a level that was closed changes nothing
    nodeView(i).then((view) => {
      if (!live()) return;
      const h = view.querySelector(":scope > h2"); if (h) h.remove();      // the header carries the name
      const rm = view.querySelector(":scope > .tools > button.rm");
      if (rm) { const label = rm.nextElementSibling; rm.remove(); if (label && label.tagName === "SPAN") label.remove(); }
      for (const p of view.querySelectorAll(":scope > .whole")) if (p.querySelector("button.nt")) p.remove();
      for (const slot of view.querySelectorAll(":scope > .noteslot")) slot.remove();
      for (const k of ["f", "a", "b"]) if (view.dataset[k] !== undefined) lv.art.dataset[k] = view.dataset[k];
      wait.replaceWith(...[...view.childNodes]);
      lv.art.append(el("p", { class: "whole" }, [ownPage(own)]));
      paintMaps(lv.card); paintBM();
    }, () => { if (live()) wait.textContent = "This result could not be loaded just now. Reload the page to try again."; });
    return lv;
  }

  /* ---- the stack ---- */
  function show(lv, focus) {
    body.replaceChildren(lv.art);
    title.textContent = lv.name;
    back.textContent = stack.length > 1 ? "Back to " + stack[stack.length - 2].name : "Back to the reading";
    back.hidden = false; sheet.classList.add("stack"); sheet.hidden = false; shade.hidden = false;
    sheet.scrollTop = lv.top;
    paintBM();
    quietFocus(focus && focus.isConnected ? focus : back);
  }
  function open(i, link) {
    if (closing || stack.length >= NAV_MAX) return;      // at the deepest level, links open nothing
    hidePreview();
    if (stack.length) { const cur = stack.at(-1); cur.top = sheet.scrollTop; cur.via = link; }
    else { opener = link; token = Date.now().toString(36) + "." + opened; }
    const lv = byI.has(i) ? readLevel(i, byI.get(i)) : unreadLevel(i);
    stack.push(lv);
    history.pushState({ nav640: token, depth: stack.length }, "");      // same address: one entry per level
    show(lv, null);
  }
  function shut() {
    stack.length = 0; closing = null; hidePreview();
    body.replaceChildren(); title.textContent = ""; back.hidden = true; sheet.classList.remove("stack"); sheet.hidden = true; shade.hidden = true;
    const o = opener; opener = null; quietFocus(o);
  }
  // Back, Escape: one level, through the history, so the browser's own back and these stay one count
  function stepBack() { if (closing || pending || !stack.length) return; hidePreview(); pending++; history.back(); }
  // Close: every level and every entry they added; then(), if given, runs once the entries are gone
  function closeAll(then) {
    if (!stack.length) { if (then) then(); return; }
    if (closing) { if (then) closing.then = then; return; }      // presses while the pop is pending change nothing
    hidePreview(); closing = { then: then || null, waits: pending > 0 };
    if (!closing.waits) history.go(-stack.length);      // else: once the pending Back's pop lands, the rest of the entries go
  }
  window.addEventListener("popstate", (e) => {
    if (pending) pending--;
    if (!stack.length) return;      // no live level: an entry of a stack already gone (a reload, Forward after Close) opens nothing
    const st = e.state, d = st && st.nav640 === token ? st.depth : 0;
    if (closing) {
      if (closing.waits) {      // the pending Back's pop has landed: now remove every entry the stack still has above the reading's
        if (pending) return;
        closing.waits = false;
        if (d) { history.go(-d); return; }
      }
      const then = closing.then; shut(); if (then) then(); return;
    }
    if (d > stack.length) { history.go(stack.length - d); return; }      // Forward: nothing opens again; back to the level shown
    if (d === stack.length) return;
    stack.length = d;
    if (!d) { shut(); return; }
    const lv = stack.at(-1), via = lv.via; lv.via = null;
    show(lv, via);
  });
  back.addEventListener("click", stepBack);

  document.addEventListener("click", (e) => {
    const own = e.target.closest && e.target.closest("#sheet a.ownpage");
    if (own) {      // "Open its own page": the window closes, then the page goes to that address (the one navigation of the window)
      e.preventDefault();
      const to = own.getAttribute("href");
      closeAll(() => { if (location.hash === to) handleHash(); else location.hash = to; });
      return;
    }
    const a = linkOf(e.target);
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;      // a new tab or window is the browser's
    const i = starOf(a);
    if (SKY && !known(i)) return;
    e.preventDefault();
    if (SKY) open(i, a);
    else loadSky().then((ok) => { if (ok && known(i)) open(i, a); else location.href = a.href; });      // no window to open: the link goes to its own address, as without this part
  });

  /* ---- maps: a change made anywhere repaints the window's levels and the own view (the page's cards repaint through paintAllMaps) ---- */
  function repaintMaps() { for (const lv of stack) paintMaps(lv.card); if (nodeC && nodeC.a.isConnected && nodeC.a.querySelector(":scope > .maps")) paintMaps(nodeC); }
  const inMaps = (e, tag) => e.composedPath().some((n) => n.tagName === tag && !!n.closest && !!n.closest("p.maps"));      // the path: the pressed button may be gone already
  document.addEventListener("click", (e) => { if (inMaps(e, "BUTTON")) repaintMaps(); });
  document.addEventListener("change", (e) => { if (inMaps(e, "SELECT")) repaintMaps(); });
  window.addEventListener("storage", repaintMaps);

  /* ---- the preview: fine pointer only; nothing is fetched before PREVIEW_MS ---- */
  const FINE = matchMedia("(hover: hover) and (pointer: fine)");
  const tip = el("div", { role: "tooltip", hidden: "" }, []);
  tip.id = "preview"; document.body.append(tip);
  let tipFor = null, tipTimer = 0, tipN = 0;
  function hidePreview() { clearTimeout(tipTimer); tipTimer = 0; tipFor = null; tipN++; tip.hidden = true; tip.replaceChildren(); }
  function schedule(a) {
    if (!FINE.matches || tipFor === a) return;
    hidePreview(); tipFor = a;
    tipTimer = setTimeout(() => { tipTimer = 0; showPreview(a); }, PREVIEW_MS);
  }
  function place(a) {
    const r = a.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + "px";
    tip.style.top = (r.bottom + 6 + h <= innerHeight - 8 ? r.bottom + 6 : Math.max(8, r.top - 6 - h)) + "px";
  }
  function leanLines(text) {
    const lines = text.split("\n");
    return el("pre", { class: "lean" }, [lines.slice(0, PREVIEW_LINES).join("\n") + (lines.length > PREVIEW_LINES ? "\n…" : "")]);
  }
  function showPreview(a) {
    const i = starOf(a), n = tipN;
    if (!a.isConnected) { hidePreview(); return; }
    if (!SKY) { loadSky().then((ok) => { if (ok && n === tipN) showPreview(a); }); return; }
    if (!known(i)) return;
    const c = byI.get(i), kids = [el("p", { class: "pv-name" }, [nameOf(i)]), el("p", { class: "small" }, [KIND_NAMES[SKY.stars.kindname[i]] || ""])];
    if (c) {
      const said = c.a.querySelector(":scope > .stmt > .line > .tx, :scope > .stmt > .line > .none");
      if (said) kids.push(el("p", {}, [copyOf(said)]));
    } else {
      const lean = el("p", { class: "small" }, ["Loading the Lean statement…"]);
      kids.push(el("p", { class: "small" }, ["No AI reading yet."]), lean);
      leanOf(i).then(({ rec, failed }) => {
        if (n !== tipN) return;      // a late answer: the preview was hidden or moved on
        lean.replaceWith(rec ? leanLines(rec[3]) : el("p", { class: "small" }, [failed ? "Its Lean statement could not be loaded just now." : "Its place in the source was not found, so its Lean statement is not shown."]));
        place(a);
      });
    }
    tip.replaceChildren(...kids); tip.hidden = false; place(a);
  }
  document.addEventListener("mouseover", (e) => { const a = linkOf(e.target); if (a) schedule(a); });
  document.addEventListener("mouseout", (e) => { const a = linkOf(e.target); if (a && a === tipFor && !(e.relatedTarget && a.contains(e.relatedTarget))) hidePreview(); });
  document.addEventListener("focusin", (e) => { if (restoring) return; const a = linkOf(e.target); if (a) schedule(a); });
  document.addEventListener("focusout", (e) => { const a = linkOf(e.target); if (a && a === tipFor) hidePreview(); });
  // Escape over the page hides the preview; over the window the sheet's script calls readerSheet.stack.escape, which hides it first (Q3)
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !stack.length && tipFor) hidePreview(); });

  window.readerSheet.stack = {
    active: () => stack.length > 0,
    escape() { if (!tip.hidden) { hidePreview(); return; } stepBack(); },      // Q3: a preview showing is hidden first; the next Escape pops a level
    closeAll,
  };
})();
