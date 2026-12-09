"""Cells for the sky explorer page, viewer/sky/explorer.html. Made-up sample data only; real Chrome through Playwright.

This repository has no CI and these cells need a browser, so the author runs them by hand and the PR states the counts (docs/LAYOUT.md, rule 3):

    python3 viewer/sky/test/test_explorer.py [--only TEXT]

Needs Playwright for Python and Chrome (set RH_PLAYWRIGHT_CHANNEL=chrome to use the installed Chrome; unset it for Playwright's own Chromium). Exit 0 and
"all N passed" on success, 1 and the FAIL lines otherwise. The page under test is explorer.html, or the file named by SKY_PAGE (the mutant harness,
mutants.py, sets it). Nothing is written inside the repository: the cells make a temporary folder (under TMPDIR, which must not sit inside a git work tree) holding
the page as index.html, the fixtures they generate in test/, and key-layout.txt one folder above, which is the layout they were written against, and delete it at exit.
"""
import atexit, functools, http.server, json, os, shutil, sys, tempfile, threading
from playwright.sync_api import sync_playwright, TimeoutError as PWTimeout

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = os.environ.get("SKY_PAGE") or os.path.join(os.path.dirname(HERE), "explorer.html")
MAKE_SKY = os.environ.get("SKY_MAKE") or os.path.join(os.path.dirname(HERE), "make_sky.py")      # the builder of the site's form of the page (a copy may be named here, to try a change to it)
_TMP = tempfile.mkdtemp(prefix="sky-cells-"); atexit.register(shutil.rmtree, _TMP, ignore_errors=True)
ROOT = os.path.join(_TMP, "site"); os.makedirs(os.path.join(ROOT, "test"))
shutil.copy(PAGE, os.path.join(ROOT, "index.html"))
shutil.copy(os.path.join(HERE, "fixtures", "key-layout.txt"), os.path.join(_TMP, "key-layout.txt"))
shutil.copy(os.path.join(HERE, "fixtures", "registry-unknown.json"), os.path.join(ROOT, "test", "registry-unknown.json"))
SHOTS = os.path.join(ROOT, "test", "shots"); os.makedirs(SHOTS, exist_ok=True)
ONLY = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None
fails, ran = [], 0
class PageDidNotStart(Exception): pass
def soft_wait(page, js, ms):
    """wait_for_function that answers False on a timeout, so the cell's own check goes red (a FAIL line) and the run goes on."""
    try: page.wait_for_function(js, timeout=ms); return True
    except PWTimeout: return False
def soft_click(page, sel, ms=3000):
    """click that answers False when the element never appears, so the cell's own check goes red (a FAIL line) and the run goes on."""
    try: page.click(sel, timeout=ms); return True
    except PWTimeout: return False
def check(name, ok, detail=""):
    global ran
    if ONLY and ONLY not in name: return
    ran += 1; print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail and not ok else ""));
    if not ok: fails.append(name)

H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT); H.log_message = lambda *a, **k: None
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{srv.server_address[1]}/index.html"
NOISE = ("GL Driver Message", "GPU stall", "willReadFrequently")

class Pg:
    def __init__(self, p, query, w=390, h=844, reduced=True, wait=True, path="index.html", pre=None):
        self.ctx = p.browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, has_touch=w < 1024, reduced_motion="reduce" if reduced else "no-preference")
        self.page = self.ctx.new_page(); self.errs = []
        self.page.on("pageerror", lambda e: self.errs.append("pageerror " + str(e)))
        self.page.on("console", lambda m: self.errs.append(m.type + " " + m.text) if m.type == "error" or (m.type == "warning" and not any(n in m.text for n in NOISE)) else None)
        self.w, self.h = w, h
        if pre: pre(self.ctx, self.page)
        elif "pub.html" in path: self.ctx.route("**/api/wanted", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps({"format": "galaxy-wanted", "v": 1, "build": "none", "items": []})))      # the static test server has no /api/wanted; a published page asks for it when a card opens
        self.page.goto(f"{BASE.rsplit('/', 1)[0]}/{path}?{query}")
        if wait:
            if not soft_wait(self.page, "window.__star && window.__star.xp", 20000):
                global ran
                ran += 1; fails.append("page start"); print(f"FAIL page start: {path}?{query} did not start within 20 s (window.__star.xp is missing)  [{self.errs[:2]}]", flush=True)
                raise PageDidNotStart(f"{path}?{query}")
            self.page.wait_for_timeout(500)
    def ev(self, js): return self.page.evaluate(js)
    def settle(self, ms=500): self.page.wait_for_timeout(ms)
    def close(self): self.ctx.close()

def open_about(pg_):
    if pg_.page.query_selector('#intro'): pg_.page.click('#intro button'); pg_.settle(150)
    if pg_.ev("document.querySelector('.xmoreabout') && document.querySelector('.xmoreabout').getAttribute('aria-expanded')") == "false": pg_.page.click(".xmoreabout"); pg_.settle(250)

def sizes_ok(pg):
    return pg.ev("""(() => { const bad = []; for (const e of document.querySelectorAll('#xtray button, #xtray input, #xtray select, #xtray .xrowbtn')) { const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && r.height < 39.5) bad.push([e.className, Math.round(r.height)]); } return bad; })()""")

with sync_playwright() as pw:
    class P: pass
    p = P(); p.browser = pw.chromium.launch(channel=os.environ.get("RH_PLAYWRIGHT_CHANNEL") or None, args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])

    # 1. boot at four window sizes: all ops but the lens, no errors, no sideways scroll, every control at least 40 px
    for w, h in ((390, 844), (360, 640), (320, 568), (1024, 768)):
        pg = Pg(p, "sample=v3", w, h)
        act = pg.ev("window.__star.xp.active"); check(f"{w}x{h}: boots with O1 to O10 and not the lens", act == ["O%d" % i for i in range(1, 11)], str(act))
        check(f"{w}x{h}: no console error", not pg.errs, "; ".join(pg.errs)[:200])
        check(f"{w}x{h}: no sideways scroll", pg.ev("document.documentElement.scrollWidth <= document.documentElement.clientWidth"))
        pg.ev("window.__star.xp.setTray(1)"); pg.ev("window.__star.xp.choose(window.__star.D.keys[0].star)"); pg.settle(600)
        bad = sizes_ok(pg); check(f"{w}x{h}: every button, field and row of the tray is at least 40 px tall", not bad, str(bad[:4]))
        tray = pg.ev("(() => { const r = document.getElementById('xtray').getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(); return { tw: r.width, tl: r.left, th: r.height, sw: s.width, sh: s.height, vw: innerWidth, vh: innerHeight }; })()")
        if w >= 1024: check(f"{w}x{h}: a side panel 360 wide at the right, the sky keeps the rest", abs(tray["tw"] - 360) < 1 and abs(tray["sw"] - (w - 360)) < 1.5, str(tray))
        else: check(f"{w}x{h}: one tray at the bottom, the map above it", abs(tray["tw"] - w) < 1 and tray["sh"] <= h - 90 and abs(tray["sh"] - (h - tray["th"])) < 2, str(tray))
        pg.page.screenshot(path=os.path.join(SHOTS, f"x-{w}x{h}.png")); pg.close()

    # 2. the three tray heights on a phone, and Whole sky
    pg = Pg(p, "sample=v3", 390, 844); hs = []
    for t in (0, 1, 2): pg.ev(f"window.__star.xp.setTray({t})"); pg.settle(150); hs.append(pg.ev("document.getElementById('xtray').getBoundingClientRect().height"))
    check("tray: collapsed is a short bar (the handle has its own 40 px row, so under 170 px, not 130), then 45 percent, then 85 percent of the window", hs[0] < 170 and abs(hs[1] - 0.45 * 844) < 3 and abs(hs[2] - 0.85 * 844) < 3, str(hs))
    pg.ev("window.__star.flyTo(0, 0, window.__star.cam.k * 5, 0)"); pg.settle(300); z = pg.ev("window.__star.z")
    pg.page.click(".xwhole"); pg.settle(500); check("ORIENT: Whole sky brings the zoom back to 1", z > 3 and abs(pg.ev("window.__star.z") - 1) < 0.05, f"{z} -> {pg.ev('window.__star.z')}"); pg.close()

    # 3. FIND, CHOOSE, the lists, the lines, JUMP, FLY, TRAIL, HOME, OPEN
    pg = Pg(p, "sample=v3", 390, 844); pg.ev("window.__star.xp.setTray(1)")
    res = pg.ev("window.__star.xp.find('Sample.Part3')"); check("FIND: a part of a repository name finds at most 20, with name, kind and part", 0 < len(res) <= 20 and all(k in res[0] for k in ("id", "name", "kind", "part")), str(res[:1]))
    res_our = pg.ev("window.__star.xp.find('Key result 3')"); check("FIND: our own names are found too", any("Key result 3" in r["name"] for r in res_our), str(res_our[:2]))
    pg.page.fill(".xfind", "Key result 4"); pg.settle(300); rows = pg.ev("[...document.querySelectorAll('#xbody .xrowbtn')].map(e => e.dataset.star)")
    check("FIND: typing in the field lists rows in the tray", len(rows) >= 1, str(rows)); pg.page.click("#xbody .xrowbtn"); pg.settle(500)
    ch = pg.ev("window.__star.xp.X.chosen"); check("CHOOSE: a row tap chooses the star and does not move the camera", ch == int(rows[0]) and abs(pg.ev("window.__star.z") - 1) < 0.01, f"{ch} z={pg.ev('window.__star.z')}")
    u = pg.ev("(() => { const x = window.__star.xp.X; return x.uses && [x.uses.out.t.length, x.uses.inn.t.length]; })()"); check("NEIGHBOURS: the star's uses are decoded from the EDG1 bytes", u is not None and u[0] >= 0 and u[1] >= 0, str(u))
    tabs = pg.ev("[...document.querySelectorAll('#xbody .xtab')].map(e => e.textContent)"); check("NEIGHBOURS: two tabs, Rests on (n) and Used by (m), with the counts of the lists", len(tabs) == 2 and tabs[0] == f"Rests on ({u[0]})" and tabs[1] == f"Used by ({u[1]})", str(tabs))
    # a star with a long list: capped at 20, then +n more
    big = pg.ev("(async () => { const xp = window.__star.xp; for (const i of [0, 1, 2, 3, 5, 8, 13]) { const x = await xp.usesOf(i); if (x.out.t.length > 25) return i; } return -1; })()")
    pg.ev(f"window.__star.xp.choose({big})"); pg.settle(700); n_rows = pg.ev("document.querySelectorAll('#xbody [data-list] .xrow').length"); more = pg.ev("(document.querySelector('#xbody .xmore') || {}).textContent")
    check("NEIGHBOURS: a hub's list shows 20 rows and '+n more'", n_rows == 20 and more and more.startswith("+"), f"{n_rows} {more}")
    # lines: a pixel of the first line is lit on the sky layer
    pg.ev("window.__star.xp.setTray(0)"); pg.settle(300); pg.ev(f"window.__star.xp.choose({big})"); pg.settle(600)
    px = pg.ev("""(() => { const xp = window.__star.xp, X = xp.X, fg = document.getElementById('fg'), g = fg.getContext('2d'), a = xp.screen(X.chosen), dpr = fg.width / innerWidth; let hit = 0, tot = 0;
      for (let k = 0; k < Math.min(X.uses.out.t.length, 60); k++) { const b = xp.screen(X.uses.out.t[k]); if (b[0] < 5 || b[0] > innerWidth - 5 || b[1] < 5 || b[1] > innerHeight - 5) continue; const mx = (a[0] * 2 + b[0]) / 3, my = (a[1] * 2 + b[1]) / 3; if (!(mx > 0 && my > 0)) continue; tot++; const d = g.getImageData(Math.round(mx * dpr) - 1, Math.round(my * dpr) - 1, 3, 3).data; let any = 0; for (let q = 3; q < d.length; q += 4) any = Math.max(any, d[q]); if (any > 20) hit++; }
      return [hit, tot]; })()""")
    check("NEIGHBOURS: the sky layer draws lines from the chosen star (pixels lit along them)", px[1] > 0 and px[0] >= px[1] * 0.5, str(px))
    # solid for statement, dashed for proof: both flags exist in the sample's lists
    fl = pg.ev("(() => { const f = new Set([...window.__star.xp.X.uses.out.f, ...window.__star.xp.X.uses.inn.f]); return [...f].sort(); })()"); check("NEIGHBOURS: the use flags are 1 statement, 2 proof or 3 both", set(fl) <= {1, 2, 3} and len(fl) >= 2, str(fl))
    # JUMP + TRAIL + FLY + HOME
    pg.ev("window.__star.xp.setTray(1)"); pg.settle(300); first = pg.ev("document.querySelector('#xbody [data-list] .xrowbtn').dataset.star"); before = pg.ev("window.__star.xp.X.trail.length")
    pg.page.click("#xbody [data-list] .xrowbtn"); pg.settle(500); check("JUMP: a row tap chooses the other end", pg.ev("window.__star.xp.X.chosen") == int(first), first)
    check("TRAIL: the trail grew, Back and Clear are on the bar", pg.ev("window.__star.xp.X.trail.length") == before + 1 and pg.ev("!!document.querySelector('.xback') && !!document.querySelector('.xclear')"))
    pg.page.click(".xback"); pg.settle(900); check("TRAIL: Back chooses the star before", pg.ev("window.__star.xp.X.chosen") == big, str(pg.ev("window.__star.xp.X.chosen")))
    pg.page.click(".xwhole"); pg.settle(500); pg.ev(f"window.__star.xp.choose({big})"); pg.settle(400); z0 = pg.ev("window.__star.z"); pg.page.click(".xfly"); pg.settle(1300); c = pg.ev("(() => { const xp = window.__star.xp, a = xp.screen(xp.X.chosen); return [window.__star.z, a[0], a[1], innerWidth, document.getElementById('stage').clientHeight]; })()")
    check("FLY: the camera goes to the chosen star (zoomed in, the star in the middle of the sky)", z0 < 1.1 and c[0] >= 8 and abs(c[1] - c[3] / 2) < 6 and abs(c[2] - c[4] / 2) < 6, f"{z0} -> {c}")
    target = pg.ev("(async () => { const xp = window.__star.xp; for (let i = 5; i < 400; i++) { if (xp.route(i) && xp.route(i).steps >= 2) return i; } return -1; })()"); pg.ev(f"window.__star.xp.choose({target})"); pg.settle(500)
    rt = pg.ev(f"window.__star.xp.route({target})"); line = pg.ev("[...document.querySelectorAll('#xbody .xinfo')].map(e => e.textContent).join(' | ')")
    check("HOME: the route home ends at the final theorem and the card says 'n dependency steps from the final theorem' (Lei's words, not 'one of the shortest routes')", rt and rt["path"][-1] == 0 and rt["steps"] == len(rt["path"]) - 1 and f"{rt['steps']} dependency steps from the final theorem" in line and "shortest routes" not in line, str(line)[:200])
    import re as _re
    infos = pg.ev("[...document.querySelectorAll('#xbody .xchosen > .xinfo')].map(e => e.textContent)")
    open_about(pg); facts = pg.ev("(document.querySelector('#xbody [data-facts]') || {}).textContent")
    check("v7.5 card: the top of the card is the distance alone ('{n} dependency steps from the final theorem'); the reading-state line is gone from the top (the sparkle on the button carries it); the facts line 'kind · part · Used by {m} results[ ({k} not used by the final theorem)][ · no reading yet]' is behind the tap (v7.8: no 'read by us'); 'cited by' is gone", infos == [f"{rt['steps']} dependency steps from the final theorem"] and not pg.ev("document.querySelector('#xbody [data-reading]')") and facts and _re.fullmatch(r"[^·]+ · [^·]+ · Used by \d+ results?( \(\d+ not used by the final theorem\))?( · no reading yet)?", facts) is not None and "cited by" not in (facts + " ".join(infos)), str((infos, facts)))
    fin = pg.ev("(() => { window.__star.xp.choose(0); return null; })()"); pg.settle(500)
    check("v7 card: the final theorem's distance line reads 'This is the final theorem.'", "This is the final theorem." in pg.ev("[...document.querySelectorAll('#xbody .xchosen .xinfo')].map(e => e.textContent)"), str(pg.ev("[...document.querySelectorAll('#xbody .xchosen .xinfo')].map(e => e.textContent)")))
    one = pg.ev("(() => { const xp = window.__star.xp; for (let i = 1; i < 2000; i++) { const r = xp.route(i); if (r && r.steps === 1) return i; } return -1; })()")
    if one > 0:
        pg.ev(f"window.__star.xp.choose({one})"); pg.settle(500); check("v7 card: a star one step from the final theorem reads '1 dependency step from the final theorem'", "1 dependency step from the final theorem" in pg.ev("[...document.querySelectorAll('#xbody .xchosen .xinfo')].map(e => e.textContent)"), str(pg.ev("[...document.querySelectorAll('#xbody .xchosen .xinfo')].map(e => e.textContent)")))
    out_ = pg.ev("(() => { const xp = window.__star.xp; for (let i = 1; i < 6000; i++) { if (xp.route(i) === null) return i; } return -1; })()")
    if out_ > 0:
        pg.ev(f"window.__star.xp.choose({out_})"); pg.settle(500); check("v7 card: a star outside the proof's closure reads 'Not used by the final theorem'", "Not used by the final theorem" in pg.ev("[...document.querySelectorAll('#xbody .xchosen .xinfo')].map(e => e.textContent)"), str(pg.ev("[...document.querySelectorAll('#xbody .xchosen .xinfo')].map(e => e.textContent)")))
    else: check("v7 card: a star outside the proof's closure reads 'Not used by the final theorem' (the sample has one)", False, "no such star found in the sample")
    pg.ev(f"window.__star.xp.choose({target})"); pg.settle(400)
    soft_click(pg.page, ".xtab[data-tab=path]"); pg.settle(400); check("HOME: the Path tab sets the route that the sky layer draws", pg.ev("window.__star.xp.X.route") and pg.ev("window.__star.xp.X.route[0]") == target)
    pg.page.click(".xopen"); pg.settle(300); check("OPEN: the card opens and says there is no reading yet", "No reading of this result yet." in pg.ev("document.getElementById('xbody').innerText"))
    # outside the tree: a user with no route home carries the tag
    out_star = pg.ev("(async () => { const xp = window.__star.xp, E = xp.Edges; for (let i = 1; i < 600; i++) { const u = await xp.usesOf(i); if (u.inn.t.length && [...u.inn.t].some((t) => E.routes[1][t] === 0xFFFFFFFF)) return i; } return -1; })()")
    pg.ev(f"window.__star.xp.choose({out_star})"); pg.settle(500); pg.page.click(".xtab[data-tab=used]"); pg.settle(300)
    txt = pg.ev("document.getElementById('xbody').innerText"); check("NEIGHBOURS: users outside the final theorem's tree are counted on the card and tagged in the list", "not used by the final theorem" in txt and "Used by" in txt and "(" in txt, txt[:300])
    check("explorer: no console error through all of that", not pg.errs, "; ".join(pg.errs)[:300]); pg.close()

    # 4. every optional operation off: the page boots, the others work, nothing of it is drawn
    def with_ops(flag, fn, name):
        pg = Pg(p, "sample=v3&ops=" + flag, 390, 844); pg.ev("window.__star.xp.setTray(1)")
        act = pg.ev("window.__star.xp.active"); fn(pg, act); check(f"{flag}: no console error", not pg.errs, "; ".join(pg.errs)[:200]); pg.close()
    def basic(pg, act, expect_off, still):
        check(f"ops {expect_off}: switched off, and what needs them with them", all(o not in act for o in expect_off) and all(o in act for o in still), str(act))
        pg.ev("window.__star.xp.choose(window.__star.D.keys[1].star)"); pg.settle(500); check(f"ops {expect_off}: choosing still works", pg.ev("window.__star.xp.X.chosen") == pg.ev("window.__star.D.keys[1].star"))
    def off_o3(pg, act): basic(pg, act, ["O3"], ["O1", "O2", "O4", "O5", "O10"]); check("O3 off: no find field is drawn", pg.ev("!document.querySelector('.xfind')"))
    with_ops("-O3", off_o3, "O3")
    def off_o5(pg, act): basic(pg, act, ["O5", "O6"], ["O1", "O2", "O3", "O4", "O7", "O10"]); check("O5 off (O6 with it): no tabs, no lines, no Key line, no neighbour list", pg.ev("!document.querySelector('.xtab') && !document.querySelector('.xuses') && !window.__star.xp.X.uses && ![...document.querySelectorAll('#keylist li')].some(l => l.dataset.xkey === 'O5')"))
    with_ops("-O5", off_o5, "O5")
    def off_o6(pg, act):
        basic(pg, act, ["O6"], ["O5", "O7"]); pg.ev("window.__star.xp.choose(window.__star.D.keys[2].star)"); pg.settle(600); c0 = pg.ev("window.__star.xp.X.chosen"); r = pg.ev("document.querySelector('#xbody [data-list] .xrowbtn')")
        check("O6 off: the neighbour rows are shown but cannot be tapped to jump", pg.ev("(() => { const e = document.querySelector('#xbody [data-list] .xrowbtn'); return !e || (e.tagName === 'DIV'); })()"))
    with_ops("-O6", off_o6, "O6")
    def off_o7(pg, act): basic(pg, act, ["O7"], ["O5", "O6", "O9"]); check("O7 off: no Fly button", pg.ev("!document.querySelector('.xfly')"))
    with_ops("-O7", off_o7, "O7")
    def off_o8(pg, act):
        basic(pg, act, ["O8"], ["O5", "O7"]); pg.ev("window.__star.xp.choose(window.__star.D.keys[2].star)"); pg.ev("window.__star.xp.choose(window.__star.D.keys[3].star)"); pg.settle(400)
        check("O8 off: no trail is kept, no Back or Clear is drawn", pg.ev("window.__star.xp.X.trail.length === 0 && !document.querySelector('.xback') && !document.querySelector('.xclear')"))
    with_ops("-O8", off_o8, "O8")
    def off_o9(pg, act): basic(pg, act, ["O9"], ["O5", "O7", "O8"]); check("O9 off: no Path tab, no route line in the card", pg.ev("!document.querySelector('.xtab[data-tab=path]') && !document.getElementById('xbody').innerText.includes('shortest routes')"))
    with_ops("-O9", off_o9, "O9")
    def off_all(pg, act): basic(pg, act, ["O3", "O5", "O6", "O7", "O8", "O9"], ["O1", "O2", "O4", "O10"]); check("all optional off: the four core ones carry the page (find absent, list of what is in view present)", pg.ev("!document.querySelector('.xfind') && document.getElementById('xbody').innerText.length > 0"))
    with_ops("-O3,-O5,-O6,-O7,-O8,-O9", off_all, "all")
    def core_stay(pg, act): check("the four core operations cannot be switched off", all(o in act for o in ["O1", "O2", "O4", "O10"]), str(act))
    with_ops("-O1,-O2,-O4,-O10", core_stay, "core")

    # 5. the lens: off by default, on with +O11; a mark is the reader's own act, kept in the browser
    pg = Pg(p, "sample=v3&ops=%2BO11", 390, 844); pg.ev("window.__star.xp.setTray(1)")
    check("O11: on with ?ops=+O11", "O11" in pg.ev("window.__star.xp.active")); pg.ev("window.__star.xp.choose(window.__star.D.keys[0].star)"); pg.settle(500)
    check("O11: a Mark selector is on the card, and the Key has a line for the rings", pg.ev("!!document.querySelector('.xmark') && [...document.querySelectorAll('#keylist li')].some(l => l.dataset.xkey === 'O11')"))
    pg.page.select_option(".xmark", "understood"); pg.settle(300); stored = pg.ev("localStorage.getItem('sky.marks')"); star = pg.ev("window.__star.D.keys[0].star")
    check("O11: a mark is stored in the browser only", stored == json.dumps({str(star): "understood"}, separators=(",", ":")), str(stored))
    ring = pg.ev("""(() => { const xp = window.__star.xp, fg = document.getElementById('fg'), g = fg.getContext('2d'), a = xp.screen(window.__star.xp.X.chosen), dpr = fg.width / innerWidth, d = g.getImageData(Math.round((a[0] + 8) * dpr) - 2, Math.round(a[1] * dpr) - 2, 5, 5).data; let best = 0; for (let q = 0; q < d.length; q += 4) if (d[q + 3] > best) best = d[q + 3]; return best; })()""")
    check("O11: the lens draws a ring at the marked star", ring > 40, str(ring))
    # v7 (Ariadne's cue table, section 5): a mark is told by the SHAPE of its ring
    r = pg.ev("""(() => { const calls = []; const c = { save() {}, restore() {}, beginPath() { calls.push(['begin']); }, moveTo() {}, stroke() { calls.push(['stroke', c.strokeStyle, c.dash.join(',')]); }, setLineDash(d) { c.dash = d; }, arc(x, y, r, a0, a1) { calls.push(['arc', Math.round(r * 100) / 100, Math.round((a1 - a0) * 100) / 100]); }, dash: [], strokeStyle: '', lineWidth: 0 }; const out = {}; for (const m of ['understood', 'not sure', 'objected', 'in progress']) { calls.length = 0; c.dash = []; window.__star.markRing(c, 0, 0, 10, m, 1); out[m] = JSON.parse(JSON.stringify(calls)); } return out; })()""")
    arcs = lambda m: [c for c in r[m] if c[0] == "arc"]; sty = lambda m: [c for c in r[m] if c[0] == "stroke"][0]
    check("v7 rings: followed is one solid full ring in ink; not sure is one dashed ring; objected is two full rings, red; in progress is one half ring (a half turn)",
          len(arcs("understood")) == 1 and arcs("understood")[0][2] == 6.28 and sty("understood")[2] == "" and sty("understood")[1] == "#e8ecff"
          and len(arcs("not sure")) == 1 and sty("not sure")[2] != "" and sty("not sure")[1] == "#e8ecff"
          and len(arcs("objected")) == 2 and arcs("objected")[0][1] != arcs("objected")[1][1] and sty("objected")[1] == "#f0a090" and all(a[2] == 6.28 for a in arcs("objected"))
          and len(arcs("in progress")) == 1 and arcs("in progress")[0][2] == 3.14 and sty("in progress")[2] == "", str(r)[:400])
    check("v7 rings: the lens draws the ring through markRing, and the old colour table is gone", "markRing(fgx, p[0], p[1], 8 * DPR, v, DPR)" in open(os.path.join(ROOT, "index.html"), encoding="utf-8").read() and "MARK_COLOUR" not in open(os.path.join(ROOT, "index.html"), encoding="utf-8").read())
    def shape(mark):
        # the pixels a mark adds around the chosen star: a snapshot without the mark against one with it (the star's own frame is in both and cancels)
        pg.page.select_option(".xmark", ""); pg.settle(250)
        return pg.ev("""(async (mark) => { const xp = window.__star.xp, fg = document.getElementById('fg'), g = fg.getContext('2d'), a = xp.screen(xp.X.chosen), dpr = fg.width / innerWidth, R = 18, x0 = Math.round(a[0] * dpr) - R * dpr, y0 = Math.round(a[1] * dpr) - R * dpr, w = 2 * R * dpr;
          const snap = () => g.getImageData(x0, y0, w, w).data, base = snap(); const sel = document.querySelector('.xmark'); sel.value = mark; sel.dispatchEvent(new Event('change')); await new Promise((r) => setTimeout(r, 300)); const now = snap(), pts = [];
          for (let q = 0; q < now.length; q += 4) if (Math.abs(now[q + 3] - base[q + 3]) > 60) { const px = (q / 4) % w, py = Math.floor(q / 4 / w); pts.push([(px - w / 2) / dpr, (py - w / 2) / dpr]); } return pts; })(MARKJSON)""".replace("MARKJSON", json.dumps(mark)))
    ring_zone = lambda pts: [(x, y) for x, y in pts if (x * x + y * y) ** 0.5 <= 12.5]      # the star's own frame and name plate sit further out and move a little when a mark is set
    pr = ring_zone(shape("in progress")); ob = ring_zone(shape("objected")); fo = ring_zone(shape("understood")); rr = lambda pts: [(x * x + y * y) ** 0.5 for x, y in pts]
    check("v7 rings: on the sky an in-progress mark adds a half ring: it adds pixels above the star's centre and almost none more than 3 px below it (a full ring would add dozens)", len(pr) > 10 and min(y for x, y in pr) < -7 and sum(1 for x, y in pr if y > 3) < 6 and sum(1 for x, y in pr if y < -3) > 40, str((len(pr), max(y for x, y in pr), min(y for x, y in pr), sum(1 for x, y in pr if y > 3), sorted(set(round(y) for x, y in pr)))))
    check("v7 rings: on the sky an objected mark adds a double ring (pixels inside 6.3 px and beyond 10.2 px of the centre), a followed mark one ring (all between 6.3 and 9.7 px)", len(ob) > 10 and min(rr(ob)) < 6.3 and max(rr(ob)) > 10.2 and len(fo) > 10 and min(rr(fo)) > 6.3 and max(rr(fo)) < 9.7, str((len(ob), min(rr(ob)), max(rr(ob)), len(fo), min(rr(fo)), max(rr(fo)))))
    check("v7 Key: the rings line reads 'Rings are your own marks: solid followed, dashed not sure, double objected, half in progress.'", pg.ev("[...document.querySelectorAll('#keylist li')].some(l => l.dataset.xkey === 'O11' && l.textContent.trim() === 'Rings are your own marks: solid followed, dashed not sure, double objected, half in progress.')"))
    pg.close()
    pg = Pg(p, "sample=v3", 390, 844); check("O11: off by default: no Mark selector", pg.ev("!document.querySelector('.xmark')") and "O11" not in pg.ev("window.__star.xp.active")); pg.close()

    # 6. the edge files must be about THIS star file; the page refuses loudly otherwise; a damaged block is an error line, not a wrong picture
    pg = Pg(p, "sample=v3&badorder=1", 390, 844); pg.ev("window.__star.xp.setTray(1)"); pg.settle(400)
    check("EDG1: a node_order_sha256 that differs from the star file's is REFUSED, loudly", pg.ev("window.__star.xp.Edges.status") == "refused" and "REFUSED" in pg.ev("document.getElementById('xnotes').innerText"), pg.ev("document.getElementById('xnotes').innerText")[:120])
    act = pg.ev("window.__star.xp.active"); check("EDG1: with the files refused, no operation that needs them is on and the core page works", all(o not in act for o in ("O5", "O6", "O9")) and all(o in act for o in ("O1", "O2", "O4", "O10")), str(act))
    pg.ev("window.__star.xp.choose(window.__star.D.keys[0].star)"); pg.settle(400); check("EDG1 refused: choosing still works and no use is shown", pg.ev("window.__star.xp.X.chosen") >= 0 and pg.ev("!window.__star.xp.X.uses && !document.querySelector('.xtab')")); pg.close()
    pg = Pg(p, "sample=v3&badhash=1", 390, 844); pg.ev("window.__star.xp.setTray(1)"); pg.ev("window.__star.xp.choose(window.__star.D.keys[0].star)"); pg.settle(700)
    check("EDG1: a block whose sha256 is not the header's is an error line, not a picture", "does not match its sha256" in pg.ev("document.getElementById('xbody').innerText") and pg.ev("!window.__star.xp.X.uses"), pg.ev("document.getElementById('xbody').innerText")[:160]); pg.close()
    pg = Pg(p, "sample=v3", 390, 844)
    bad = pg.ev("(() => { const out = {}; const dec = window.__star.xp.decodeBlock; const t = (label, buf) => { try { dec(buf); out[label] = 'no error'; } catch (e) { out[label] = String(e.message); } }; const good = new ArrayBuffer(12); new DataView(good).setUint32(0, 0x31474445, true); t('magic', new ArrayBuffer(16)); t('short', new ArrayBuffer(4)); t('trailing bytes', (() => { const b = new ArrayBuffer(24); new DataView(b).setUint32(0, 0x31474445, true); return b; })()); return out; })()")
    check("EDG1: a block with the wrong magic, a short one and one with bytes it does not account for are each an error", all(v != "no error" for v in bad.values()), str(bad)); pg.close()

    # 7. a registry row with an unknown data version, or with no code, hides only that operation, with one line
    pg = Pg(p, "sample=v3&registry=test/registry-unknown.json", 390, 844); pg.ev("window.__star.xp.setTray(1)"); pg.settle(300)
    act = pg.ev("window.__star.xp.active"); lines = pg.ev("window.__star.xp.hiddenLines")
    check("registry: an operation whose data version the page does not know is hidden (O5 rests_on@EDG2) and what needs it with it (O6)", "O5" not in act and "O6" not in act and "O7" in act and "O1" in act, str(act))
    check("registry: one line says so for each hidden row (the unknown version and the twelfth with no code)", len(lines) == 2 and any("EDG2" in l for l in lines) and any("A TWELFTH" in l for l in lines), str(lines))
    check("registry: the line is shown in the tray", "rests_on@EDG2" in pg.ev("document.getElementById('xnotes').innerText")); pg.ev("window.__star.xp.choose(window.__star.D.keys[0].star)"); pg.settle(400)
    check("registry: the rest keeps working (choose, no error)", pg.ev("window.__star.xp.X.chosen") >= 0 and not pg.errs, "; ".join(pg.errs)[:200]); pg.close()

    # 8. explorer off: the page is the sky of v3.2
    pg = Pg(p, "sample=v3&explorer=0", 390, 844, wait=False); pg.page.wait_for_function("window.__star && window.__star.stars > 0", timeout=20000); pg.settle(500)
    check("explorer=0: no tray, the chips and Whole sky are back", pg.ev("!document.body.classList.contains('xp') && getComputedStyle(document.getElementById('xtray')).display === 'none' && getComputedStyle(document.getElementById('chips')).display !== 'none'")); pg.close()

    # 9. v5: Kepler's five findings on the real proof, the page's own edges key, and edge files kept as base64 text
    pg = Pg(p, "sample=v3", 390, 844)
    check("v5 ORIENT (v7.6): at the whole sky the line says nothing (it is not shown; the 'Whole sky' button is the only place those words appear), and zoomed it gives the zoom and the name", pg.ev("(() => { const l = document.querySelector('.xline'); return l.textContent === '' && getComputedStyle(l).display === 'none' && [...document.querySelectorAll('#xtray button')].filter((b) => b.textContent.trim() === 'Whole sky').length === 1 && (document.getElementById('xtray').innerText.match(/Whole sky/g) || []).length === 1; })()"), pg.ev("document.getElementById('xtray').innerText")[:120])
    pg.ev("window.__star.flyTo(window.__star.D.parts.find(q => q.n).cx, window.__star.D.parts.find(q => q.n).cy, window.__star.cam.k * 4, 0)"); pg.settle(400)      # no render(): the line must follow the camera by itself (Borges F1)
    check("v5 ORIENT: zoomed in on a cloud the line gives the zoom first and then names the cloud", pg.ev("document.querySelector('.xline').textContent").startswith("Zoom "), pg.ev("document.querySelector('.xline').textContent")); pg.close()

    # FIND: our titles (key stars, clouds) before the Lean names, even when a Lean name belongs to a star that is cited more
    pg = Pg(p, "sample=v3", 390, 844)
    r = pg.ev("""(() => { const D = window.__star.D, xp = window.__star.xp, c = D.clusters.find(x => !D.keys.some(k => k.star === x.star)); if (!c) return null; const own = new Set([...D.keys.map(k => k.star), ...D.clusters.map(x => x.star)]);
      let big = -1; for (let i = 0; i < D.N; i++) if (!own.has(i) && (big < 0 || D.S.cites[i] > D.S.cites[big])) big = i; const word = 'qxvz'; c.name = c.name + ' qxvz'; D.names[big] = 'Zzz.qxvz.theorem';
      const res = xp.find(word); return { cluster: c.star, big, first: res.length ? res[0].id : null, ids: res.map(x => x.id), bigImp: D.S.cites[big], clImp: D.S.cites[c.star] }; })()""")
    check("v5 FIND: our title comes before a Lean name that matches too (and the Lean name is still there)", r is not None and r["first"] != r["big"] and r["big"] in r["ids"] and r["ids"].index(r["cluster"]) < r["ids"].index(r["big"]), str(r)); pg.close()

    # Rests on: theorems and lemmas first, definitions last; the citation order holds inside a rank
    pg = Pg(p, "sample=v3", 390, 844)
    r = pg.ev("""(async () => { const D = window.__star.D, xp = window.__star.xp; let pick = -1, raw = null;
      for (let i = 1; i < D.N && pick < 0; i++) { const u = await xp.usesOf(i); const ks = [...u.out.t].map(t => D.S.kindname[t]); if (ks.length >= 4 && ks.includes(2) && ks.some(k => k < 2) && ks.indexOf(2) < ks.findIndex(k => k < 2)) { pick = i; raw = ks; } }
      if (pick < 0) return { none: true }; xp.setTray(2); xp.choose(pick); await new Promise(r => setTimeout(r, 500));
      const shown = [...document.querySelectorAll('#xbody ul[data-list=rests] li')].map(li => li.dataset.star ? +li.dataset.star : null); return { pick, raw, shownN: shown.length, html: document.querySelector('#xbody ul[data-list=rests]').innerText.slice(0, 300) }; })()""")
    check("v5 Rests on: the sample has a star whose raw citation order puts a definition before a theorem or lemma", not r.get("none"), str(r)); 
    if not r.get("none"):
        kinds = pg.ev("""[...document.querySelectorAll('#xbody ul[data-list=rests] li')].map(li => (li.querySelector('.xkind') || li).textContent.toLowerCase())""")
        rank = lambda t: 0 if ("theorem" in t or "lemma" in t) else 3 if "definition" in t else 2 if "structure" in t else 1
        rs = [rank(k) for k in kinds]
        check("v5 Rests on: the list runs theorems and lemmas first, then others, structures, definitions last", len(rs) >= 4 and rs == sorted(rs), str(kinds[:12]))
    pg.close()

    # a jump must leave the chosen star in the visible map, whatever the tray's height
    for w, h in ((390, 844), (360, 640)):
        pg = Pg(p, "sample=v3", w, h)
        res = pg.ev("""(() => { const D = window.__star.D, xp = window.__star.xp; window.__star.flyTo(D.S.x[0], D.S.y[0], window.__star.cam.k * 6, 0); let far = 1, bd = -1; for (let i = 1; i < D.N; i++) { const d = Math.hypot(D.S.x[i] - D.S.x[0], D.S.y[i] - D.S.y[0]); if (d > bd) { bd = d; far = i; } } xp.setTray(1); xp.choose(far); return far; })()""")
        pg.settle(900)
        pos = pg.ev("""(() => { const xp = window.__star.xp, s = document.getElementById('stage').getBoundingClientRect(), t = document.getElementById('xtray').getBoundingClientRect(), c = xp.screen(xp.X.chosen); return { x: c[0], y: c[1], sw: s.width, sh: s.height, trayTop: t.top, stageBottom: s.bottom }; })()""")
        check(f"v5 {w}x{h}: after a jump with the tray at height 1 the chosen star is inside the map above the tray, at least 40 px from its edge", 40 <= pos["x"] <= pos["sw"] - 40 and 40 <= pos["y"] <= pos["sh"] - 40 and pos["stageBottom"] <= pos["trayTop"] + 1, str(pos)); pg.close()


    # F7 (Borges): after a pinch, lifting one finger, the other carries on from where it is: a 6 px move is a 6 px move
    for w, h in ((390, 844), (360, 640)):
        pg = Pg(p, "sample=v3", w, h); cdp = pg.ctx.new_cdp_session(pg.page)
        def touch(kind, pts): cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": pts})
        pg.settle(300); k0 = pg.ev("window.__star.cam.k")
        touch("touchStart", [{"x": 150, "y": 300, "id": 1}]); touch("touchStart", [{"x": 150, "y": 300, "id": 1}, {"x": 230, "y": 300, "id": 2}])
        for step in range(1, 8): touch("touchMove", [{"x": 150 - 10 * step, "y": 300, "id": 1}, {"x": 230 + 10 * step, "y": 300, "id": 2}]); pg.settle(30)
        touch("touchEnd", [{"x": 150 - 70, "y": 300, "id": 1}]); pg.settle(60)       # finger 1 lifted (a touchEnd names the points that are released); finger 2 stays at x=300
        c0 = pg.ev("({ x: window.__star.cam.x, y: window.__star.cam.y, k: window.__star.cam.k })")
        touch("touchMove", [{"x": 306, "y": 300, "id": 2}]); pg.settle(80); c1 = pg.ev("({ x: window.__star.cam.x, y: window.__star.cam.y })")
        moved = abs(c1["x"] - c0["x"]) * c0["k"]
        touch("touchEnd", []); pg.settle(100)
        check(f"v5 F7 {w}x{h}: a pinch zooms, then the finger left moves the sky by exactly its own 6 px", c0["k"] > k0 * 1.5 and abs(moved - 6) < 0.6, f"k {k0}->{c0['k']}, moved {moved:.2f} px"); pg.close()


    # v5.1 rulings: F8 the nearest star wins, F3 a plate behind every label, F4 the tray opens on a phone after a choose, F6 the In view list ranks kinds
    pg = Pg(p, "sample=v3", 390, 844)
    r = pg.ev("""(() => { const D = window.__star.D, S = D.S, st = window.__star, sz = (i) => (S.cites ? S.cites[i] : S.uses[i]), W = (i) => 1 + Math.log(1 + sz(i)) / 2;
      for (let a = 1; a < 600; a++) { st.flyTo(S.x[a], S.y[a], (st.cam.k / st.z) * 60, 0); const k = st.cam.k, scr = (i) => [(S.x[i] - S.x[a]) * k, -(S.y[i] - S.y[a]) * k];
        for (let j = 0; j < D.N; j++) { if (j === a) continue; const [dx, dy] = scr(j), d = Math.hypot(dx, dy); if (d < 9 || d > 12 || sz(j) < 3 * sz(a) + 2) continue;
          const ux = dx / d, uy = dy / d, qx = -6 * ux, qy = -6 * uy;       // the point is 6 px from the small star, on the side away from the bigger one: 6 + d px from it
          const dist = (i) => { const [x, y] = scr(i); return Math.hypot(x - qx, y - qy); }; const da = dist(a), dj = dist(j); let near = 1e9, ok = true;
          for (let m = 0; m < D.N; m++) { if (m === a) continue; const dm = dist(m); if (dm < da + 3.5) { ok = false; break; } }       // nobody else within 3.5 px of the small star's distance: the nearest is clear
          if (!ok) continue; if (!(dj / W(j) < da / W(a))) continue;       // the OLD weighting would have chosen the bigger star
          const cw = document.getElementById('stage').clientWidth, ch = document.getElementById('stage').clientHeight;
          return { a, j, da, dj, got: st.pick(cw / 2 + qx, ch / 2 + qy, 26), sizes: [sz(a), sz(j)] }; } }
      return null; })()""")
    check("v5.1 F8: a tap 6 px from a small star and about 16 px from a bigger one (where the old weighting chose the bigger) chooses the small, nearest star", r is not None and r["got"] == r["a"], str(r)); pg.close()

    pg = Pg(p, "sample=v3", 390, 844, reduced=True); pg.page.add_init_script("""(() => { const L = window.__log = []; const P = CanvasRenderingContext2D.prototype, ft = P.fillText, fr = P.fillRect;
      P.fillText = function (t, x, y) { L.push({ k: "t", t, x, y, a: this.textAlign }); return ft.apply(this, arguments); }; P.fillRect = function (x, y, w, h) { L.push({ k: "r", x, y, w, h, s: String(this.fillStyle) }); return fr.apply(this, arguments); }; })()""")
    pg.page.reload(); pg.page.wait_for_function("window.__star && window.__star.xp", timeout=20000); pg.settle(600)
    pg.ev("window.__star.xp.choose(window.__star.D.keys[0].star)"); pg.ev("window.__log.length = 0; window.__star.flyTo(window.__star.D.S.x[window.__star.D.keys[0].star], window.__star.D.S.y[window.__star.D.keys[0].star], window.__star.cam.k * 3, 0)"); pg.settle(500)
    bad = pg.ev("""(() => { const L = window.__log, bad = []; let n = 0; L.forEach((e, i) => { if (e.k !== "t" || !e.t) return; n++; const plated = L.slice(0, i).some(r => r.k === "r" && /^rgba\\(7, 11, 26/.test(r.s) && r.x <= e.x && e.x <= r.x + r.w && r.y <= e.y && e.y <= r.y + r.h); if (!plated) bad.push(e.t); }); return { n, bad: bad.slice(0, 5) }; })()""")
    check("v5.1 F3: every label the sky draws has a dark plate under its text", bad["n"] >= 3 and not bad["bad"], str(bad)); pg.close()

    pg = Pg(p, "sample=v3", 390, 844)
    h0 = pg.ev("window.__star.xp.X.tray"); pg.ev("window.__star.xp.choose(window.__star.D.keys[0].star)"); pg.settle(500)
    th = pg.ev("document.getElementById('xtray').getBoundingClientRect().height")
    check("v5.1 F4: on a phone a choose opens the tray to about half the window (it was collapsed)", h0 == 0 and abs(th - 0.45 * 844) < 4, f"{h0} {th}"); pg.close()
    pg = Pg(p, "sample=v3", 1280, 800); pg.ev("window.__star.xp.choose(window.__star.D.keys[0].star)"); pg.settle(300)
    check("v5.1 F4: on a wide window nothing changes (the side panel is always open)", pg.ev("window.__star.xp.X.tray") == 0); pg.close()

    pg = Pg(p, "sample=v3", 390, 844)
    rk = pg.ev("(() => { const D = window.__star.D, R = [0, 0, 3, 2, 1]; return window.__star.xp.inView().slice(0, 60).map(i => R[D.S.kindname[i]]); })()")
    check("v5.1 F6: the In view list runs theorems and lemmas first, then others, structures, definitions last", len(rk) >= 20 and rk == sorted(rk), str(rk[:30])); pg.close()


    pg = Pg(p, "sample=v3", 390, 844)
    SENT = [l.rstrip("\n") for l in open(os.path.join(os.path.dirname(ROOT), "key-layout.txt"), encoding="utf-8") if l.strip()]
    kl = pg.ev("window.__star.keyLines"); shown = pg.ev("[...document.querySelectorAll('#keylist li')].map(l => l.textContent)")
    check("v5.1 layout Key: Sol's three sentences, word for word from key-layout.txt, are in the Key", kl[-3:] == SENT and all(any(x in t for t in shown) for x in SENT), str(kl[-3:])[:160]); pg.close()


    # the chosen star's name once; a long name keeps the line-style mark beside it; the Key button is not under the side panel
    worst = []
    for w, h, ki in ((390, 844, 0), (390, 844, 1), (1280, 800, 0), (1280, 800, 1), (1280, 800, 2), (360, 640, 2)):
        pg = Pg(p, "sample=v3", w, h, reduced=True); pg.page.add_init_script("""(() => { const L = window.__log = []; const P = CanvasRenderingContext2D.prototype, ft = P.fillText, cr = P.clearRect; P.fillText = function (t) { L.push(t); return ft.apply(this, arguments); }; P.clearRect = function () { L.push("§"); return cr.apply(this, arguments); }; })()""")
        pg.page.reload(); pg.page.wait_for_function("window.__star && window.__star.xp", timeout=20000); pg.settle(600)
        r = pg.ev("""(async () => { const xp = window.__star.xp, D = window.__star.D, c = D.keys[%d].star, st = window.__star; xp.choose(c); await new Promise(r => setTimeout(r, 500));
          const side = xp.X.uses.out.t.length ? xp.X.uses.out : xp.X.uses.inn, t = side.t[0]; D.names[t] = D.keys[%d].name;
          for (const z of [1.3, 3, 8]) { st.flyTo(D.S.x[c], D.S.y[c], (st.cam.k / st.z) * z, 0); await new Promise(r => setTimeout(r, 250)); }
          const name = D.keys[%d].name; let frames_n = 0, worst = 0;
          for (const [ox, oy] of [[6, -3], [18, 10], [26, -14], [33, 20], [-24, 12]]) { D.S.x[t] = D.S.x[c] + ox / st.cam.k; D.S.y[t] = D.S.y[c] - oy / st.cam.k;      // a neighbour with the SAME name 6 to 33 px from the chosen star at this zoom (Kepler saw two labels, a few px apart)
            window.__log.length = 0; st.flyTo(D.S.x[c], D.S.y[c], st.cam.k * 1.001, 0); await new Promise(r => setTimeout(r, 250));
            const frames = window.__log.join("\u0001").split("§").filter(f => f.length); frames_n += frames.length; worst = Math.max(worst, ...frames.map(f => f.split("\u0001").filter(t => t === name).length)); }
          return { frames: frames_n, maxPerFrame: worst }; })()""" % (ki, ki, ki))
        worst.append((w, ki, r["maxPerFrame"])); pg.close()
    check("v5.1: the chosen star's name is written once in a frame, even with a neighbour of the same name a few px away (390, 1280, 360; three key stars)", all(m <= 1 for _, _, m in worst) and any(m == 1 for _, _, m in worst), str(worst))
    pg = Pg(p, "sample=v3", 390, 844)
    r = pg.ev("""(async () => { const xp = window.__star.xp, D = window.__star.D; let c = -1; for (let i = 1; i < D.N && c < 0; i++) { const u = await xp.usesOf(i); if (u.out.t.length) c = i; }
      D.names[xp.usesOf ? (await xp.usesOf(c)).out.t[0] : 0] = 'A very long name for a result that rests on another one, long enough to wrap onto a second line in the tray'; xp.setTray(2); xp.choose(c); await new Promise(r => setTimeout(r, 600));
      const li = document.querySelector('#xbody ul[data-list=rests] li'), g = li.querySelector('.xglyph'), nm = li.querySelector('.xname'); if (!g) return { noglyph: true }; const a = g.getBoundingClientRect(), b = nm.getBoundingClientRect(); return { glyphTop: a.top, nameTop: b.top, nameBottom: b.bottom, nameH: b.height }; })()""")
    check("v5.1 row: with a long name the line-style mark stays beside the name, not on a row above it", not r.get("noglyph") and r["nameH"] > 20 and r["nameTop"] <= r["glyphTop"] <= r["nameBottom"], str(r)); pg.close()
    pg = Pg(p, "sample=v3", 1280, 800)
    r = pg.ev("""(() => { const k = document.getElementById('keybtn').getBoundingClientRect(), t = document.getElementById('xtray').getBoundingClientRect(), top = document.elementFromPoint(k.left + k.width / 2, k.top + k.height / 2); return { kr: k.right, tl: t.left, hit: top === document.getElementById('keybtn') }; })()""")
    check("v5.1 Key button: at 1280 it sits left of the side panel and is the topmost thing at its centre", r["kr"] <= r["tl"] and r["hit"], str(r)); pg.close()

    # the pulse runs from the supporting star (edge end b) toward the star it supports (edge end a)
    pg = Pg(p, "sample=v3", 390, 844)
    r = pg.ev("""(() => { const f = window.__star.pulseDot; return { q: f(0, 0, 10, 0, 0.25), s: f(0, 0, 10, 0, 0), e: f(0, 0, 10, 20, 1) }; })()""")
    src_draw = "[px, py] = pulseDot(ax, ay, bx, by, pu)" in open(os.path.join(ROOT, "index.html"), encoding="utf-8").read() and "fgx.arc(px, py, 1.8 * DPR" in open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    check("v5.1 pulse: the dot starts on the supporting end (b), arrives on the supported end (a), and the sky draws it through that rule", r["q"] == [7.5, 0] and r["s"] == [10, 0] and r["e"] == [0, 0] and src_draw, str({k: r[k] for k in ("q", "s", "e")}) + " draw=" + str(src_draw)); pg.close()
    # with a star chosen and its lines drawn, the tray repeats the Key's blue/gold and solid/dashed words (one string); with nothing chosen it does not
    pg = Pg(p, "sample=v3", 390, 844)
    r = pg.ev("""(async () => { const xp = window.__star.xp, D = window.__star.D; let c = -1; for (let i = 1; i < D.N && c < 0; i++) { const u = await xp.usesOf(i); if (u.out.t.length) c = i; }
      const none = document.querySelectorAll('#xbody [data-keyline]').length; xp.setTray(2); xp.choose(c); await new Promise(r => setTimeout(r, 700)); const closed = document.querySelectorAll('#xbody [data-keyline]').length; document.querySelector('.xmoreabout').click(); await new Promise(r => setTimeout(r, 300));
      const el = document.querySelector('#xbody [data-keyline]'); return { c, none, closed, n: document.querySelectorAll('#xbody [data-keyline]').length, text: el && el.textContent, key: window.__star.keyLines.join(' | ') }; })()""")
    check("v5.1 tray (moved behind 'More about this result' by Lei's rule): a chosen star with lines shows the Key's line-style words once when the tap is open, not while it is closed; none chosen shows none", r["c"] > 0 and r["none"] == 0 and r["closed"] == 0 and r["n"] == 1 and r["text"] and "solid" in r["text"] and "dashed" in r["text"] and r["text"] == "Lines from the chosen star: blue = what it rests on, gold = what uses it; solid = used in the statement, dashed = used in the proof." and r["text"] in open(os.path.join(ROOT, "index.html"), encoding="utf-8").read(), str(r)[:300]); pg.close()
    # fixture on disk: the sample's star file, its edge files as bytes and as base64 text, a published copy of the page
    pg = Pg(p, "sample=v3", 390, 844)
    dump = pg.ev("""(() => { const D = window.__star.D, raw = JSON.parse(JSON.stringify(D.raw)); delete raw.__sample; raw.names = D.names; raw.node_order_sha256 = D.orderSha;
      const xp = window.__star.xp, files = {}; for (const [n, b] of xp.Edges.files) { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); files[n] = btoa(s); }
      return { raw, header: xp.Edges.header, files }; })()""")
    pg.close()
    import base64
    fx = os.path.join(ROOT, "test", "fx5"); os.makedirs(os.path.join(fx, "edges"), exist_ok=True); os.makedirs(os.path.join(fx, "edges64"), exist_ok=True)
    json.dump(dump["raw"], open(os.path.join(fx, "stars.json"), "w")); json.dump(dump["header"], open(os.path.join(fx, "edges", "header.json"), "w")); json.dump(dump["header"], open(os.path.join(fx, "edges64", "header.json"), "w"))
    for n, b64 in dump["files"].items():
        open(os.path.join(fx, "edges", n), "wb").write(base64.b64decode(b64)); open(os.path.join(fx, "edges64", n + ".b64.txt"), "w").write("\n".join(b64[i:i + 76] for i in range(0, len(b64), 76)))
    html = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    assert html.count("\n  const PUBLISHED = false;\n") == 1 and html.count('edges: "edges", edgesB64: true, open: "read.html#s{i}", nav: true') == 1
    pubhtml = html.replace("\n  const PUBLISHED = false;\n", "\n  const PUBLISHED = true;\n").replace('edges: "edges", edgesB64: true,', 'edges: "edges64/", edgesB64: true,')      # v6: one switch makes the published form; only the edge folder name is the fixture's own
    open(os.path.join(fx, "pub.html"), "w", encoding="utf-8").write(pubhtml)
    pg = Pg(p, "", 390, 844, path="test/fx5/pub.html"); pg.ev("window.__star.xp.setTray(1)"); pg.settle(500)
    check("v5 edges: the page's own config key finds the edge files, kept as base64 text, and the sha256 check passes on the decoded bytes", pg.ev("window.__star.xp.Edges.status") == "ok" and "O5" in pg.ev("window.__star.xp.active"), pg.ev("window.__star.xp.Edges.status + ' ' + window.__star.xp.Edges.why"))
    pg.ev("window.__star.xp.choose(window.__star.D.keys[0].star)"); pg.settle(600)
    check("v5 edges: a use list is drawn from the base64 blocks", pg.ev("document.querySelectorAll('#xbody ul[data-list] li').length") > 0 and not pg.errs, "; ".join(pg.errs)[:200])
    check("v5 banner: the draft line is one line in the Key, not a bar in the tray", pg.ev("getComputedStyle(document.getElementById('made')).display") == "none" and pg.ev("[...document.querySelectorAll('#keylist li')].some(l => l.dataset.xkey === 'draft' && /star names are working titles/.test(l.textContent))"), pg.ev("document.getElementById('made').textContent"))
    # v6: the one-site form (Kepler's patched copy, folded in as configuration of the one source)
    ks = pg.ev("window.__star.D.keys[0].star")
    pg.ev("window.__star.xp.setTray(2)"); pg.settle(300)
    check("v7.5 labels: the card says 'Open this result' (sparkle or not, the words are the same) and the Path tab reads 'Path' with the accessible name 'Path to the final theorem'; the old Path button is gone", pg.ev("[...document.querySelectorAll('#xbody button, #xtray button')].some(b => b.textContent.trim() === 'Open this result')") and pg.ev("(() => { const t = document.querySelector('.xtab[data-tab=path]'); return !!t && t.textContent.trim() === 'Path' && t.getAttribute('aria-label') === 'Path to the final theorem' && !document.querySelector('.xhome'); })()"), pg.ev("[...document.querySelectorAll('#xtray button')].map(b => b.textContent.trim()).join('|')"))
    pm = Pg(p, "sample=v3&ops=%2BO11", 390, 844); pm.ev("window.__star.xp.setTray(1)"); pm.ev("window.__star.xp.choose(window.__star.D.keys[0].star)"); pm.settle(500)
    opts = pm.ev("(() => { const s = document.querySelector('select.xmark'); return s && [...s.options].map(o => o.value + '=' + o.textContent).join('|'); })()")
    check("v6 marks: the choice reads 'Followed' but the stored value stays 'understood', so marks saved before keep their ring", opts == "=Mark…|understood=Followed|not sure=Not sure|objected=Objected|in progress=In progress", str(opts)); pm.close()
    check("v6 pill: the published form has three links out of the sky (Home, Readings, Final theorem), the plain form has none", pg.ev("[...document.querySelectorAll('nav.sitepill a')].map(a => a.textContent + '>' + a.getAttribute('href')).join('|')") == "Home>index.html|Readings>read.html|Final theorem>#s0", pg.ev("document.querySelectorAll('nav.sitepill').length")) and True
    for w, h in ((390, 844), (360, 640), (320, 568), (1280, 800)):
        pq = Pg(p, "", w, h, path="test/fx5/pub.html")
        bad = pq.ev("""(() => { const R = (e) => e.getBoundingClientRect(), pill = R(document.querySelector('nav.sitepill')), out = []; const others = [...document.querySelectorAll('header h1, header p, #tools button, #keybtn, .xfind')].filter((e) => e.offsetParent !== null || e.id === 'keybtn'); for (const e of others) { const r = R(e); if ((r.width && r.height || e.classList.contains('xfind')) && !(r.right <= pill.left || r.left >= pill.right || r.bottom <= pill.top || r.top >= pill.bottom)) out.push((e.id || e.tagName) + ':' + Math.round(r.left) + ',' + Math.round(r.top)); } if (pill.right > innerWidth + 0.5 || pill.left < -0.5) out.push('pill outside the window'); return out; })()""")
        check(f"v7 pill {w}x{h}: the site pill sits under the hint and overlaps nothing in the header, the tools or the 'Find a name' box (seen on the live site 2026-11-30), and stays inside the window", bad == [], str(bad))
        fb = pq.page.query_selector(".xfind"); (pq.page.click("#intro button") if pq.page.query_selector("#intro") else None); pq.page.click(".xfind", timeout=4000) if fb else None
        check(f"v7 pill {w}x{h}: the 'Find a name' box exists and takes a click (it gets the focus)", fb is not None and pq.ev("document.activeElement && document.activeElement.classList.contains('xfind')"), str(fb)); pq.close()
    # v7.9: the site's own pill, fixed at the top right of the BUILT page, may not lie over the header's words (seen on the live site and on a preview at 390 x 844)
    import importlib.util
    spec = importlib.util.spec_from_file_location("make_sky_under_test", MAKE_SKY); ms = importlib.util.module_from_spec(spec); spec.loader.exec_module(ms)
    fb_dir = os.path.join(ROOT, "test", "fx5b"); shutil.rmtree(fb_dir, ignore_errors=True); os.makedirs(fb_dir); shutil.copy(os.path.join(fx, "stars.json"), fb_dir); shutil.copytree(os.path.join(fx, "edges64"), os.path.join(fb_dir, "edges"))
    def slurp(path, **kw):
        with open(path, encoding="utf-8", **kw) as f: return f.read()
    try: built = ms.fill(slurp(PAGE), slurp(os.path.join(os.path.dirname(os.path.dirname(HERE)), "..", "data", "galaxy", "pill.html"), newline="")); built_err = None
    except ms.Refused as e: built, built_err = "", str(e)[:160]
    check("v7.9 pill: the built page can be made from the page under test (the builder's edits all find their targets)", built_err is None, str(built_err))
    with open(os.path.join(fb_dir, "built.html"), "w", encoding="utf-8") as f: f.write(built or "<!doctype html>")
    PILL_CLEAR_JS = """(() => { const R = (r) => [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], pill = document.querySelector('nav.atlaspill'); if (!pill) return ['no site pill']; const P = pill.getBoundingClientRect(), out = [], seen = []; const walker = document.createTreeWalker(document.querySelector('header'), NodeFilter.SHOW_TEXT); let n;
      while ((n = walker.nextNode())) { if (!n.textContent.trim()) continue; seen.push(n.textContent.trim().length); const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) { if (r.width && r.height && !(r.right <= P.left || r.left >= P.right || r.bottom <= P.top || r.top >= P.bottom)) out.push(n.textContent.trim().slice(0, 24) + ' ' + R(r) + ' vs pill ' + R(P)); } }
      if (P.right > innerWidth + 0.5 || P.left < -0.5) out.push('pill outside the window'); if (seen.length < (innerWidth <= 600 ? 1 : 2)) out.push('the header words are missing'); return out; })()"""
    HINT_SIZES = ((600, 800), (600, 640), (540, 640), (412, 640), (401, 640), (400, 640), (390, 844), (375, 667), (360, 640), (320, 568), (601, 480), (601, 640), (768, 1024), (1024, 600), (1280, 600), (1280, 800))
    for w, h in HINT_SIZES:
        pb = Pg(p, "", w, h, path="test/fx5b/built.html"); bad = pb.ev(PILL_CLEAR_JS)
        check(f"v7.9 pill {w}x{h}: on the built page no word of the header (the title and the hint) meets the site pill's box, and the pill stays inside the window", bad == [], str(bad))
        shown = pb.ev("getComputedStyle(document.querySelector('header p')).display") != "none"      # 600 px and narrower: the subtitle is not shown (moved below the pill it lies on the sky's labels); the Key carries its sentence
        key1 = pb.ev("(() => { const e = document.querySelector('#keypanel h2 + p.keyhint'); return e ? e.textContent : null; })()"); hint = pb.ev("document.querySelector('header p').textContent")
        check(f"v7.9 hint {w}x{h}: the Key's first line is the subtitle's sentence, word for word", key1 == hint and key1 == "Drag to move, pinch or scroll to zoom, tap a cloud or a star.", str(key1) + " | " + str(hint))
        if w <= 600: check(f"v7.9 hint {w}x{h}: at 600 px and narrower the subtitle is not shown (the Key carries it)", not shown, "shown")
        else:
            top = pb.ev("document.querySelector('header p').getBoundingClientRect().top")      # 601 px and wider: the subtitle stays where the page puts it, and the pill is not in its way
            check(f"v7.9 pill {w}x{h}: the hint is shown where the page puts it", shown and abs(top - 33) < 1.5, str(top))
    # v7.9 review fold (Luria's QA): the hint moved clear of the pill must not land on the labels the sky draws. The real star file, the first view, the built page: no word of the hint meets a label the sky drew in its last frame.
    fr_dir = os.path.join(ROOT, "test", "fx5r"); shutil.rmtree(fr_dir, ignore_errors=True); os.makedirs(fr_dir)
    gal = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))), "data", "galaxy")      # the repository's own star file
    check("v7.9 labels: the real star file and the built page are there to be measured", bool(built) and os.path.exists(os.path.join(gal, "stars.json")) and os.path.isdir(os.path.join(gal, "edges")), gal)
    if built and os.path.exists(os.path.join(gal, "stars.json")):
        shutil.copy(os.path.join(gal, "stars.json"), fr_dir); shutil.copytree(os.path.join(gal, "edges"), os.path.join(fr_dir, "edges")); shutil.copy(os.path.join(fb_dir, "built.html"), fr_dir)
        LABEL_SPY = """(() => { const c = CanvasRenderingContext2D.prototype, ft = c.fillText, cr = c.clearRect; window.__labels = [];
          c.clearRect = function (...a) { if (this.canvas && this.canvas.id === 'fg') window.__labels = []; return cr.apply(this, a); };
          c.fillText = function (txt, x, y, ...r) { if (this.canvas && this.canvas.id === 'fg') { const m = this.measureText(txt), s = parseFloat((/([0-9.]+)px/.exec(this.font) || [0, 12])[1]), d = this.canvas.width / innerWidth, al = this.textAlign, x0 = al === 'right' || al === 'end' ? x - m.width : al === 'center' ? x - m.width / 2 : x; window.__labels.push({ t: String(txt), b: [x0 / d, (y - s) / d, (x0 + m.width) / d, (y + s * 0.3) / d] }); } return ft.call(this, txt, x, y, ...r); }; })();"""
        HINT_OVER_LABELS_JS = """(() => { const out = [], seen = []; const L = window.__labels || [];
          for (const sel of ['header h1', 'header p']) { const walker = document.createTreeWalker(document.querySelector(sel), NodeFilter.SHOW_TEXT);      // the title, then the hint; only the hint's words are counted
          let n; while ((n = walker.nextNode())) { if (!n.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) { if (sel === 'header p') seen.push(1); for (const l of L) if (r.left < l.b[2] && r.right > l.b[0] && r.top < l.b[3] && r.bottom > l.b[1]) out.push(l.t); } } }
          return { labels: L.length, words: seen.length, over: [...new Set(out)] }; })()"""
        WIDER = LABEL_SPY + " document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'header, header p, header h1 { font-family: Verdana, \\'DejaVu Sans\\', sans-serif !important; }'; document.head.appendChild(s); });"      # the header in a wider face (the Linux page font, DejaVu Sans, is wider than a Mac's): the hint wraps lower, as it did in Kepler's gate
        for w, h, leg in [(w_, h_, "") for w_, h_ in HINT_SIZES] + [(w_, h_, " in a wider face") for w_, h_ in HINT_SIZES]:
            pr = Pg(p, "", w, h, path="test/fx5r/built.html", pre=lambda ctx, page, spy=(WIDER if leg else LABEL_SPY): ctx.add_init_script(spy)); pr.settle(1500); got = pr.ev(HINT_OVER_LABELS_JS)
            check(f"v7.9 labels {w}x{h}{leg}: on the built page with the real star file no word of the header (the title and the hint) is drawn over a label the sky draws in its first view", got["labels"] >= 3 and (got["words"] >= 1 or w <= 600) and not got["over"], str(got)); pr.close()
    pn = Pg(p, "sample=v3", 390, 844); check("v6 pill: the plain form has no pill", pn.ev("document.querySelectorAll('nav.sitepill').length") == 0, ""); pn.close()
    pg.ev("[...document.querySelectorAll('#xtray button')].find(b => b.textContent.trim() === 'Open this result').click()"); pg.settle(500)
    check("v6 open: the Open button goes to the star's own page (read.html#s<index>) and leaves no placeholder box", pg.page.url.endswith("read.html#s" + str(ks)) or pg.page.url.endswith("/read.html"), pg.page.url)
    pg.close()
    pg = Pg(p, "", 390, 844, path="test/fx5/pub.html"); url0 = pg.page.url.split("#")[0]
    pg.page.goto(url0 + "#s3"); pg.page.reload(); pg.page.wait_for_function("window.__star && window.__star.xp", timeout=20000); soft_wait(pg.page, "window.__star.xp.X.chosen === 3", 8000)
    check("v6 arrive: opening the page with #s<index> arrives with that star chosen and the tray open on its card", pg.ev("window.__star.xp.X.chosen") == 3 and pg.ev("document.getElementById('xtray').offsetHeight") > 60, str(pg.ev("window.__star.xp.X.chosen")))
    pg.ev("location.hash = '#s5'"); pg.settle(500)
    check("v6 arrive: a later change of the hash (the 'Final theorem' link) chooses that star too", pg.ev("window.__star.xp.X.chosen") == 5, str(pg.ev("window.__star.xp.X.chosen")))
    pg.close()
    ctxq = p.browser.new_context(viewport={"width": 390, "height": 844}); pgq = ctxq.new_page(); reqs = []; pgq.on("request", lambda r: reqs.append(r.url))
    pgq.goto(f"{BASE.rsplit('/', 1)[0]}/test/fx5/pub.html?edges=nowhere/&registry=nowhere.json"); pgq.wait_for_function("window.__star && window.__star.xp", timeout=20000); pgq.wait_for_timeout(600)
    check("v6 published: the address cannot swap the edge folder or the registry (the page's own config is used, and nothing named 'nowhere' is ever requested)", pgq.evaluate("window.__star.xp.Edges.status") == "ok" and not [u for u in reqs if "nowhere" in u.split("?")[0]], str([u for u in reqs if "nowhere" in u.split("?")[0]])); ctxq.close()
    # display names: one field of the star file names a star everywhere
    import shutil; fd = os.path.join(ROOT, "test", "fx5d"); shutil.rmtree(fd, ignore_errors=True); shutil.copytree(fx, fd)
    rawd = json.load(open(os.path.join(fx, "stars.json"))); nst = len(rawd["stars"]["x"]) if isinstance(rawd.get("stars"), dict) and "x" in rawd["stars"] else None
    pg = Pg(p, "", 390, 844, path="test/fx5/pub.html"); nst = pg.ev("window.__star.stars"); pg.close()
    rawd["display"] = [f"R{i + 1}. shown name {i}" for i in range(nst)]; json.dump(rawd, open(os.path.join(fd, "stars.json"), "w"))
    pg = Pg(p, "", 390, 844, path="test/fx5d/pub.html"); pg.ev("window.__star.xp.choose(window.__star.D.keys[0].star)"); pg.settle(500); k0 = pg.ev("window.__star.D.keys[0].star")
    check("v6 display: with a display field the star is named by it in the tray and the card", pg.ev("document.getElementById('xtray').innerText").count(f"R{k0 + 1}. shown name {k0}") >= 1, pg.ev("document.getElementById('xtray').innerText")[:200]); pg.close()
    pg = Pg(p, "", 390, 844, path="test/fx5d/pub.html"); pg.ev("window.__star.xp.setTray(1)"); pg.page.fill(".xfind", "Sample.Part1.lem_1"); pg.settle(400)
    rw = pg.ev("(() => { const b = document.querySelector('#xbody .xrowbtn'); if (!b) return null; const i = +b.dataset.star; return { i, repo: window.__star.D.names[i], name: b.querySelector('.xname').textContent, meta: b.querySelector('.xmeta').textContent, rows: document.querySelectorAll('#xbody .xrowbtn').length }; })()")
    check("v7.13 search rows (ruling B): a row is titled by the star's display and neither line carries the full Lean path", bool(rw) and rw["rows"] > 1 and rw["name"].startswith(f"R{rw['i'] + 1}. shown name {rw['i']}") and rw["repo"] not in rw["meta"] and rw["repo"] not in rw["name"], str(rw)); pg.close()
    rawd["display"] = rawd["display"][:-1]; json.dump(rawd, open(os.path.join(fd, "stars.json"), "w"))
    pg = Pg(p, "", 390, 844, path="test/fx5d/pub.html"); pg.ev("window.__star.xp.choose(window.__star.D.keys[0].star)"); pg.settle(400)
    check("v6 display: a display list of the wrong length is ignored (the old names stay), never half used", "shown name" not in pg.ev("document.getElementById('xtray').innerText") and not pg.errs, "; ".join(pg.errs)[:200]); pg.close()
    pt = Pg(p, "", 390, 844, path="test/fx5/pub.html"); check("v7 title: the published page is 'Sky · Riemann Proof Reader' (shell words, section 1)", pt.ev("document.title") == "Sky · Riemann Proof Reader", pt.ev("document.title")); pt.close()
    # 377 (the first screen of a shared link): what a link preview, a view-source and the Key show must not say "prototype"
    import re as re_
    src377 = open(PAGE, encoding="utf-8").read(); served = re_.search(r"<title>([^<]*)</title>", src377)
    pt = Pg(p, "", 390, 844, path="test/fx5/pub.html"); after = pt.ev("document.title")
    check("377 title: the served <title> equals the title the published page sets after load", bool(served) and served.group(1) == after, f"served {served.group(1) if served else None!r}, after load {after!r}")
    pt.ev("document.getElementById('keybtn').click()"); pt.settle(300)
    keyrows = pt.ev("[...document.querySelectorAll('#keylist li')].map((li) => li.textContent)"); seen = pt.ev("document.body.innerText")
    check("377 Key: after the data loads, no Key row and no shown text says 'prototype'", not any("prototype" in r.lower() for r in keyrows) and "prototype" not in seen.lower(), str([r for r in keyrows if "prototype" in r.lower()])[:200])
    check("377 Key: the draft row reads 'Real positions from the built proof; star names are working titles.'", "Real positions from the built proof; star names are working titles." in keyrows, str(keyrows)[:300]); pt.close()
    fw = os.path.join(ROOT, "test", "fx5w"); shutil.rmtree(fw, ignore_errors=True); shutil.copytree(fx, fw); os.remove(os.path.join(fw, "stars.json"))
    pt = Pg(p, "", 390, 844, path="test/fx5w/pub.html"); made = pt.ev("(() => { const m = document.getElementById('made'); return { warn: m.dataset.warn || '', text: m.textContent }; })()")
    check("377 warning: with no data file the published page still says 'the data file did not load: MADE-UP positions and names'", made["warn"] == "1" and made["text"] == "the data file did not load: MADE-UP positions and names", str(made)); pt.close()
    heads = re_.search(r"<head>(.*?)</head>", src377, re_.S); heads = heads.group(1) if heads else ""
    def meta(attr, key):
        m = re_.search(r'<meta\s+' + attr + r'="' + re_.escape(key) + r'"\s+content="([^"]*)"', heads); return m.group(1).strip() if m else ""
    check("377 head: a non-empty description, og:title and og:description in the served head", all([meta("name", "description"), meta("property", "og:title"), meta("property", "og:description")]),
          str({k: meta(a, k) for a, k in (("name", "description"), ("property", "og:title"), ("property", "og:description"))}))
    check("377 head: the served <head> says 'prototype' nowhere (any case), so no link preview can show it", "prototype" not in heads.lower(), re_.findall(r".{0,40}prototype.{0,40}", heads, re_.I)[:3])
    ruled = "A reader's map of a Lean proof of the Riemann hypothesis: a star for every result, in clouds by part of the proof. Tap a star to see what it uses and what uses it."      # Ariadne's ruled words
    check("377 head: the description is the ruled sentence, and og:description says the same", meta("name", "description") == ruled and meta("property", "og:description") == ruled,
          str((meta("name", "description"), meta("property", "og:description"))))
    check("377 head: og:title is the served title", meta("property", "og:title") == (served.group(1) if served else None), meta("property", "og:title"))
    SEATS = ("ariadne", "halley", "kepler", "borges", "luria", "clio", "zephyr", "mira", "aleph", "menard", "sol", "lei")      # whole words: "sol" must not fire on "console"
    seat_re = re_.compile(r"\b(" + "|".join(SEATS) + r")\b")
    comments = [c.lower() for c in re_.findall(r"<!--(.*?)-->", src377, re_.S)]
    check("377 source: the page holds no 'THROWAWAY' and no '(prototype)' (any case), and no HTML comment names an agent seat",
          "throwaway" not in src377.lower() and "(prototype)" not in src377.lower() and not any(seat_re.search(c) for c in comments),
          str([m.group(1) for c in comments for m in seat_re.finditer(c)] + (["THROWAWAY"] if "throwaway" in src377.lower() else []) + (["(prototype)"] if "(prototype)" in src377.lower() else [])))
    check("377 source: the made-up div is served empty (the script fills it)", re_.search(r'<div id="made"></div>', src377) is not None, (re_.search(r'<div id="made">[^<]*</div>', src377) or [""])[0])
    pt = Pg(p, "sample=v3&ops=%2BO11", 390, 844); pt.ev("window.__star.xp.setTray(1)"); k_ = pt.ev("window.__star.D.keys[0].star"); pt.ev(f"window.__star.xp.choose({k_})"); pt.settle(400)
    check("v7.4 card: with no mark the Mark button reads 'Mark…' and its name is 'Mark'", pt.ev("document.querySelector('.xmark').getAttribute('aria-label')") == "Mark" and pt.ev("document.querySelector('.xmark').selectedOptions[0].textContent") == "Mark…")
    got = {}
    for v_, w_ in (("understood", "Followed"), ("not sure", "Not sure"), ("objected", "Objected"), ("in progress", "In progress")):
        pt.page.select_option(".xmark", v_); pt.settle(250); got[v_] = pt.ev("[document.querySelector('.xmark').selectedOptions[0].textContent, document.querySelector('.xmark').getAttribute('aria-label')]"); foc = pt.ev("document.activeElement && document.activeElement.className")
    check("v7.4 card: with a mark the Mark button itself shows it ('Followed' / 'Not sure' / 'Objected' / 'In progress') and its name says 'Your mark: ...'; there is no separate Your-mark line; the choice keeps the keyboard focus", got == {"understood": ["Followed", "Your mark: Followed"], "not sure": ["Not sure", "Your mark: Not sure"], "objected": ["Objected", "Your mark: Objected"], "in progress": ["In progress", "Your mark: In progress"]} and foc == "xmark" and pt.ev("!document.querySelector('#xbody [data-mark]')"), str(got) + " focus=" + str(foc)); pt.close()
    # v7: the first-visit card (Ariadne, Where to start v1.1)
    fi = os.path.join(ROOT, "test", "fx5i"); shutil.rmtree(fi, ignore_errors=True); shutil.copytree(fx, fi)
    def intro_file(**kw):
        r_ = json.load(open(os.path.join(fx, "stars.json")))
        for k_, v_ in kw.items():
            if v_ is None: r_.pop(k_, None)
            else: r_[k_] = v_
        json.dump(r_, open(os.path.join(fi, "stars.json"), "w"))
    intro_file(start=3, download="riemann-proof-reader-beta-0.zip")
    for w, h in ((390, 844), (360, 640), (320, 568), (1280, 800)):
        pc = Pg(p, "", w, h, path="test/fx5i/pub.html"); pc.settle(300)
        info = pc.ev("""(() => { const b = document.getElementById('intro'); if (!b) return null; const r = b.getBoundingClientRect(); return { title: b.querySelector('h2').textContent, line: b.querySelector('p').textContent, links: [...b.querySelectorAll('a')].map((a) => a.textContent + '>' + a.getAttribute('href')), btn: b.querySelector('button').textContent, box: [r.left, r.top, r.right, r.bottom, innerWidth, innerHeight], tallest: Math.max(...[...b.querySelectorAll('a, button')].map((e) => e.getBoundingClientRect().height)) }; })()""")
        ok_ = info and info["title"] == "New here?" and info["line"] == "This is every result of one formal proof, as a sky. To read it, follow the guided path: it starts with a result the final theorem uses directly." and info["links"] == ["Start reading>read.html#s3", "What is this?>index.html", "Download the reader>riemann-proof-reader-beta-0.zip"] and info["btn"] == "Explore the sky"
        check(f"v7 intro {w}x{h}: a first visit shows the card with Ariadne's words and four ways on (start at the first reading by name, what is this, download, explore)", bool(ok_), str(info)[:300])
        bx = info and info["box"]
        check(f"v7 intro {w}x{h}: the card lies inside the window, its buttons are at least 44 px high, and it takes at most 70% of the window height" + (" (bottom sheet)" if w < 1024 else " (corner card, left of the side panel)"), bool(bx) and bx[0] >= -0.5 and bx[2] <= bx[4] + 0.5 and bx[3] <= bx[5] + 0.5 and bx[1] >= 0 and (bx[3] - bx[1]) <= 0.7 * bx[5] + 1 and info["tallest"] >= 43.5 and (w < 1024 and abs(bx[3] - bx[5]) < 2 and bx[0] < 2 and bx[2] > bx[4] - 2 or w >= 1024 and bx[2] <= 360 + 16), str(bx))
        if w == 390:
            pc.page.keyboard.press("Escape"); pc.settle(200)
            check("v7 intro: Escape closes the card and remembers it", pc.ev("!document.getElementById('intro')") and pc.ev("localStorage.getItem('sky.intro')") == "1", pc.ev("localStorage.getItem('sky.intro')"))
            pc.page.reload(); pc.page.wait_for_function("window.__star && window.__star.xp", timeout=20000); pc.settle(300)
            check("v7 intro: after it was closed, a new visit does not show it again", pc.ev("!document.getElementById('intro')"))
        pc.close()
    pc = Pg(p, "", 390, 844, path="test/fx5i/pub.html"); pc.page.click("#intro button"); pc.settle(200)
    check("v7 intro: 'Explore the sky' closes the card, sets the one flag and nothing else is stored", pc.ev("!document.getElementById('intro')") and pc.ev("Object.keys(localStorage).filter((k) => k.startsWith('sky.')).sort().join(',')") == "sky.intro", pc.ev("Object.keys(localStorage).join(',')")); pc.close()
    pc = Pg(p, "", 390, 844, path="test/fx5i/pub.html"); pc.page.goto(pc.page.url.split("#")[0] + "#s5"); pc.page.reload(); pc.page.wait_for_function("window.__star && window.__star.xp", timeout=20000); pc.settle(500)
    check("v7 intro: never on a star's own page (arriving with #s<index>)", pc.ev("!document.getElementById('intro')") and pc.ev("window.__star.xp.X.chosen") == 5, str(pc.ev("window.__star.xp.X.chosen"))); pc.close()
    pc = Pg(p, "sample=v3", 390, 844); pc.settle(300); check("v7 intro: the plain form never shows it", pc.ev("!document.getElementById('intro')")); pc.close()
    intro_file(start=None, download=None); pc = Pg(p, "", 390, 844, path="test/fx5i/pub.html"); pc.settle(300)
    check("v7 intro: with no start star and no download in the star file the card has no Start reading and no Download button (nothing points nowhere)", pc.ev("[...document.querySelectorAll('#intro a')].map((a) => a.textContent).join('|')") == "What is this?", pc.ev("[...document.querySelectorAll('#intro a')].map((a) => a.textContent).join('|')")); pc.close()
    for bad_ in ("https://example.org/x.zip", "../x.zip", "/x.zip", "javascript:alert(1)", "a b.zip"):
        intro_file(start=3, download=bad_); pc = Pg(p, "", 390, 844, path="test/fx5i/pub.html"); pc.settle(250)
        check(f"v7 intro: a download value that is not a plain relative file name ({bad_}) is ignored", "Download the reader" not in pc.ev("document.getElementById('intro').innerText") and not pc.errs, "; ".join(pc.errs)[:200]); pc.close()
    intro_file(start=999999, download=None); pc = Pg(p, "", 390, 844, path="test/fx5i/pub.html"); pc.settle(250)
    check("v7 intro: a start star outside the star file is ignored (no Start reading button)", "Start reading" not in pc.ev("document.getElementById('intro').innerText"), pc.ev("document.getElementById('intro').innerText")); pc.close()
    pz = Pg(p, "sample=v3&explorer=0", 390, 844, wait=False); pz.page.wait_for_function("!!(window.__star && window.__star.select)", timeout=20000); pz.ev("window.__star.select(0)"); pz.settle(300)
    check("v7 star 0: its card is named 'The Riemann hypothesis' and the sun's plate on the sky uses the same name", pz.ev("document.getElementById('cardtext').textContent").startswith("The Riemann hypothesis") and 'name: SUN_NAME' in open(os.path.join(ROOT, "index.html"), encoding="utf-8").read(), pz.ev("document.getElementById('cardtext').textContent")[:80]); pz.close()
    # v7.2: the card's distance from stars.depth, for every star, with no edge file loaded
    pd = Pg(p, "", 390, 844, path="test/fx5/pub.html")
    depth = pd.ev("(() => { const xp = window.__star.xp, n = window.__star.stars, out = []; for (let i = 0; i < n; i++) { if (i === 0) { out.push(0); continue; } const r = xp.route(i); out.push(r ? r.steps : -1); } return out; })()")
    pd.close()
    fe = os.path.join(ROOT, "test", "fx5e"); shutil.rmtree(fe, ignore_errors=True); shutil.copytree(fx, fe)
    open(os.path.join(fe, "pub.html"), "w", encoding="utf-8").write(pubhtml.replace('edges: "edges64/", edgesB64: true,', 'edges: "", edgesB64: false,'))      # the same published page with no edge files at all
    def depth_file(d_):
        r_ = json.load(open(os.path.join(fx, "stars.json")))
        if d_ is not None: r_["stars"]["depth"] = d_
        json.dump(r_, open(os.path.join(fe, "stars.json"), "w"))
    def dist_of(pg_, i_):
        pg_.ev(f"window.__star.xp.choose({i_})"); pg_.settle(350)
        return pg_.ev("(document.querySelector('#xbody [data-dist]') || {}).textContent || null")
    def word(d_, i_): return "This is the final theorem." if i_ == 0 else "Not used by the final theorem" if d_ < 0 else ("1 dependency step from the final theorem" if d_ == 1 else f"{d_} dependency steps from the final theorem")
    pick = {}
    for i_, d_ in enumerate(depth):
        if i_ == 0: pick[0] = 0
        elif d_ == 1 and 1 not in pick.values(): pick[i_] = 1
        elif d_ >= 3 and "deep" not in pick.values(): pick[i_] = "deep"
        elif d_ < 0 and -1 not in pick.values(): pick[i_] = -1
        if len(pick) >= 4: break
    stars_ = list(pick)
    depth_file(depth); pe = Pg(p, "", 390, 844, path="test/fx5e/pub.html")
    got = {i_: dist_of(pe, i_) for i_ in stars_}
    check("v7.2 depth: with no edge file at all, a star's card gives its distance from stars.depth (final theorem, 1 step, many steps, outside the proof)", len(stars_) >= 4 and all(got[i_] == word(depth[i_], i_) for i_ in stars_) and pe.ev("window.__star.xp.Edges.status") != "ok", str((stars_, [depth[i_] for i_ in stars_], got)))
    pe.close()
    pw = Pg(p, "", 390, 844, path="test/fx5/pub.html"); via_routes = {i_: dist_of(pw, i_) for i_ in stars_}; pw.close()
    check("v7.2 depth: the distance from stars.depth equals the distance from the edge files' routes on the same stars", via_routes == got and all(v for v in via_routes.values()), str((via_routes, got)))
    for label, bad_ in (("wrong length", depth[:-1]), ("a non-integer entry", [0, 1.5] + depth[2:]), ("an entry below -1", [0, -2] + depth[2:]), ("star 0 not 0", [1] + depth[1:])):
        depth_file(bad_); pe = Pg(p, "", 390, 844, path="test/fx5e/pub.html")
        check(f"v7.2 depth: a depth list with {label} is ignored (no distance line, no error)", dist_of(pe, stars_[1]) is None and not pe.errs, "; ".join(pe.errs)[:200]); pe.close()
    depth_file(None); pe = Pg(p, "", 390, 844, path="test/fx5e/pub.html")
    check("v7.2 depth: with no depth and no edge file the card has no distance line (a line with no value is left out)", dist_of(pe, stars_[1]) is None); pe.close()
    # v7.3: 'Light the most wanted' (Feedback v1.4): the list comes from ONE url (/api/wanted); my fixture is the browser's own route table
    raw5 = json.load(open(os.path.join(fx, "stars.json"))); sha5 = raw5["node_order_sha256"]; names5 = raw5["names"]; read5 = raw5["stars"]["read"]
    unread = [i for i in range(6, len(names5)) if not read5[i]][:60]; readstar = next(i for i in range(1, len(names5)) if read5[i])
    def listing(items, build=None, fmt="galaxy-wanted", v=1): return json.dumps({"format": fmt, "v": v, "build": sha5 if build is None else build, "items": items})
    def serve(body, status=200, hold=None):
        def pre(ctx, page):
            def h(route):
                if hold is not None: hold.append(route); return
                route.fulfill(status=status, content_type="application/json", body=body)
            ctx.route("**/api/wanted", h)
        return pre
    good = [{"s": names5[unread[0]], "want": 9}, {"s": "No.Such.Star", "want": 8}, {"s": names5[readstar], "want": 7}, {"s": names5[unread[1]], "want": 0}, {"s": names5[unread[2]], "want": 2.5}, {"s": names5[unread[3]], "want": 3}, {"s": names5[unread[3]], "want": 2}] + [{"s": names5[unread[k]], "want": 1} for k in range(4, 40)]
    def X_(pg_, js): return pg_.ev("window.__star.xp.X.wanted." + js)
    # K. the drawing function
    pk = Pg(p, "sample=v3", 390, 844)
    rk = pk.ev("""(() => { const calls = []; const c = { save() {}, restore() {}, beginPath() { calls.push(['begin']); }, moveTo(x, y) { calls.push(['m', Math.round(x), Math.round(y)]); }, lineTo(x, y) { calls.push(['l', Math.round(x), Math.round(y)]); }, stroke() { calls.push(['stroke', c.strokeStyle]); }, fill() { calls.push(['FILL']); }, setLineDash() {}, strokeStyle: '', lineWidth: 0 }; window.__star.markBrackets(c, 100, 100, 11, 4, 1); return calls; })()""")
    check("v7.3 brackets: four corners, each two short ticks (an L) of 4 px at 11 px from the centre, stroked once in the site grey #a09b90, never filled", [c[0] for c in rk].count("m") == 4 and [c[0] for c in rk].count("l") == 8 and [c for c in rk if c[0] == "stroke"] == [["stroke", "#a09b90"]] and not [c for c in rk if c[0] == "FILL"] and [c[1:] for c in rk if c[0] == "m"] == [[89, 93], [111, 93], [111, 107], [89, 107]], str(rk)[:300]); pk.close()
    # A/B. the plain form and the published form before any act
    reqs_ = []
    pa = Pg(p, "sample=v3", 390, 844); pa.ev("window.__star.xp.choose(window.__star.D.keys[0].star)"); pa.settle(300)
    check("v7.3 plain form: no 'Light the most wanted' button and no Readers row on a card", pa.ev("!document.getElementById('wantedbtn') && !document.querySelector('[data-readers]')")); pa.close()
    def spy(ctx, page): page.on("request", lambda r: reqs_.append(r.url)); serve(listing(good))(ctx, page)
    pb = Pg(p, "", 390, 844, path="test/fx5/pub.html", pre=spy); pb.settle(500)
    check("v7.3 published form: a 'Light the most wanted' button, off by default (aria-pressed false), and nothing asked of /api/wanted until a card or the button needs it", pb.ev("document.getElementById('wantedbtn') && document.getElementById('wantedbtn').getAttribute('aria-pressed')") == "false" and not [u for u in reqs_ if "api/wanted" in u] and pb.ev("window.__star.xp.X.wantedOn") is False, str([u for u in reqs_ if "api/wanted" in u]))
    # C. a good list: top 20 of the valid ones, in the list's own order
    pb.page.click("#intro button") if pb.page.query_selector("#intro") else None
    pb.page.click("#wantedbtn"); pb.settle(700)
    top = X_(pb, "top"); valid_first = [unread[0], unread[3]] + [unread[k] for k in range(4, 22)]
    check("v7.3 filter: on, it lights the first 20 VALID items in the list's order; an unknown name, a star that has a reading, want 0, a fractional want and a doubled name are all skipped", pb.ev("window.__star.xp.X.wantedOn") is True and X_(pb, "status") == "ok" and top == valid_first, str((X_(pb, "status"), top[:5], valid_first[:5])))
    # brackets on the sky: the pixels the toggle adds around a lit star
    li = unread[0]; pbk = Pg(p, "", 390, 844, path="test/fx5/pub.html", pre=serve(listing([{"s": names5[li], "want": 9}]))); pbk.page.click("#intro button") if pbk.page.query_selector("#intro") else None      # ONE lit star, so no other bracket falls in the window around it
    pbk.page.click("#wantedbtn"); pbk.settle(500); pbk.ev(f"(() => {{ const S = window.__star.D.S; window.__star.flyTo(S.x[{li}], S.y[{li}], window.__star.cam.k * 6, 1); }})()"); pbk.settle(1200)      # centred but NOT chosen, so no name plate lies over a corner
    def around(pg_, star):
        return pg_.ev("""(async (star) => { const xp = window.__star.xp, fg = document.getElementById('fg'), g = fg.getContext('2d'), a = xp.screen(star), dpr = fg.width / innerWidth, R = 22, x0 = Math.round(a[0] * dpr) - R * dpr, y0 = Math.round(a[1] * dpr) - R * dpr, w = 2 * R * dpr, snap = () => g.getImageData(x0, y0, w, w).data;
          const btn = document.getElementById('wantedbtn'), was = xp.X.wantedOn; if (was) btn.click(); await new Promise((r) => setTimeout(r, 300)); const a0 = xp.screen(star).slice(), off = snap(); btn.click(); await new Promise((r) => setTimeout(r, 300)); const a1 = xp.screen(star).slice(); window.__moved = [a0, a1]; const on = snap(), pts = [];
          for (let q = 0; q < on.length; q += 4) if (Math.abs(on[q + 3] - off[q + 3]) > 60) { const px = (q / 4) % w, py = Math.floor(q / 4 / w); pts.push([(px - w / 2) / dpr, (py - w / 2) / dpr]); } if (!was) btn.click(); return pts; })(STAR)""".replace("STAR", str(star)))
    pts = around(pbk, li); pbk.close(); quad = lambda sx, sy: sum(1 for x, y in pts if x * sx > 3 and y * sy > 3)
    check("v7.3 brackets on the sky: the toggle adds pixels in all four corners around a lit star (9 to 16 px out), none at its centre", len(pts) > 12 and all(quad(sx, sy) >= 3 for sx in (-1, 1) for sy in (-1, 1)) and not [1 for x, y in pts if abs(x) < 6 and abs(y) < 6], str((len(pts), [quad(sx, sy) for sx in (-1, 1) for sy in (-1, 1)], (min([x for x, y in pts] or [0]), max([x for x, y in pts] or [0]), min([y for x, y in pts] or [0]), max([y for x, y in pts] or [0])))))
    # F. the card
    pb.ev(f"window.__star.xp.choose({unread[0]})"); pb.settle(400); open_about(pb); t9 = pb.ev("(document.querySelector('#xbody [data-readers]') || {}).textContent")
    pb.ev(f"window.__star.xp.choose({unread[3]})"); pb.settle(400); open_about(pb); t3 = pb.ev("(document.querySelector('#xbody [data-readers]') || {}).textContent")
    pb.ev(f"window.__star.xp.choose({unread[5]})"); pb.settle(400); open_about(pb); t1 = pb.ev("(document.querySelector('#xbody [data-readers]') || {}).textContent")
    pb.ev(f"window.__star.xp.choose({unread[50]})"); pb.settle(400); open_about(pb); tn = pb.ev("(document.querySelector('#xbody [data-readers]') || {}).textContent")
    pb.ev(f"window.__star.xp.choose({readstar})"); pb.settle(400); open_about(pb); tr = pb.ev("document.querySelector('#xbody [data-readers]')")
    check("v7.3 card: a star without a reading shows 'Readers' with '9 requests' / '3 requests' / '1 request' as the list says; a star not on the list shows '—', never 0; a star with a reading has no Readers row", "9 requests" in t9 and "3 requests" in t3 and t1.strip().endswith("1 request") and "—" in tn and "0 request" not in tn and "not counted yet" not in tn and tr is None, str((t9, t3, t1, tn, tr)))
    pb.close()
    # the glyph, on a star without a reading
    pg_ = Pg(p, "", 390, 844, path="test/fx5/pub.html", pre=serve(listing(good))); pg_.ev(f"window.__star.xp.choose({unread[0]})"); pg_.settle(500); open_about(pg_)
    check("v7.3 card: the Readers row carries an outline glyph (svg, fill none) and no emoji", pg_.ev("(() => { const r = document.querySelector('#xbody [data-readers]'); const v = r && r.querySelector('svg'); return !!v && v.getAttribute('fill') === 'none' && ![...r.textContent].some((ch) => ch.codePointAt(0) >= 0x1F300 || ch.codePointAt(0) === 0x270B); })()")); pg_.close()
    # waiting: the answer is held back; then given
    held = []; pw_ = Pg(p, "", 390, 844, path="test/fx5/pub.html", pre=serve(None, hold=held)); pw_.page.click("#intro button") if pw_.page.query_selector("#intro") else None
    pw_.ev(f"window.__star.xp.choose({unread[0]})"); pw_.settle(600); open_about(pw_); wait_txt = pw_.ev("(document.querySelector('#xbody [data-readers]') || {}).textContent")
    held[0].fulfill(status=200, content_type="application/json", body=listing(good)); pw_.settle(700); done_txt = pw_.ev("(document.querySelector('#xbody [data-readers]') || {}).textContent")
    check("v7.3 card: before the list has answered the row reads '—' and 'not counted yet' (never 0); after it, '9 requests'", "—" in wait_txt and "not counted yet" in wait_txt and "0" not in wait_txt and "9 requests" in done_txt and "not counted yet" not in done_txt, str((wait_txt, done_txt))); pw_.close()
    # D/E. a list that cannot be used: nothing lit, one line, no throw
    for label, body_, status_, word in (("another build's list", listing(good, build="0" * 64), 200, "another build"), ("an HTTP 500", "{}", 500, "could not be loaded"), ("not JSON", "<html>", 200, "could not be loaded"), ("a wrong format", listing(good, fmt="other"), 200, "could not be loaded"), ("a wrong version", listing(good, v=2), 200, "could not be loaded"), ("items that are not a list", json.dumps({"format": "galaxy-wanted", "v": 1, "build": sha5, "items": {}}), 200, "could not be loaded")):
        pe = Pg(p, "", 390, 844, path="test/fx5/pub.html", pre=serve(body_, status_)); pe.page.click("#intro button") if pe.page.query_selector("#intro") else None
        pe.page.click("#wantedbtn"); pe.settle(700); notes_ = pe.ev("[...document.querySelectorAll('#xnotes p')].map(e => e.textContent)")
        check(f"v7.3 filter: {label}: nothing is lit, ONE line says so, and nothing throws", X_(pe, "top") == [] and len(notes_) == 1 and word in notes_[0] and not [e for e in pe.errs if "pageerror" in e], str((X_(pe, "status"), notes_, pe.errs[:2]))); pe.close()
    # toggle off removes the brackets
    po_ = Pg(p, "", 390, 844, path="test/fx5/pub.html", pre=serve(listing(good))); po_.page.click("#intro button") if po_.page.query_selector("#intro") else None
    po_.page.click("#wantedbtn"); po_.settle(600); po_.page.click("#wantedbtn"); po_.settle(400)
    check("v7.3 filter: pressing the button again turns it off (aria-pressed false and the state is off; that nothing is drawn then is proved by the bracket cell, which compares off with on)", po_.ev("document.getElementById('wantedbtn').getAttribute('aria-pressed')") == "false" and po_.ev("window.__star.xp.X.wantedOn") is False); po_.close()
    # J. a private-form star name is found by its plain name
    fw = os.path.join(ROOT, "test", "fx5w"); shutil.rmtree(fw, ignore_errors=True); shutil.copytree(fx, fw)
    rw = json.load(open(os.path.join(fx, "stars.json"))); k_ = unread[10]; plain = rw["names"][k_]; rw["names"][k_] = "_private.Mod.0." + plain; json.dump(rw, open(os.path.join(fw, "stars.json"), "w"))
    pj = Pg(p, "", 390, 844, path="test/fx5w/pub.html", pre=serve(listing([{"s": plain, "want": 4}]))); pj.page.click("#intro button") if pj.page.query_selector("#intro") else None
    pj.page.click("#wantedbtn"); pj.settle(600)
    check("v7.3 filter: a star the file lists as _private.<module>.0.<name> is found by the list's plain name", X_(pj, "top") == [k_], str(X_(pj, "top"))); pj.close()
    pj = Pg(p, "", 390, 844, path="test/fx5w/pub.html", pre=serve(listing([{"s": "_private.Other.0." + plain, "want": 4}]))); pj.page.click("#intro button") if pj.page.query_selector("#intro") else None
    pj.page.click("#wantedbtn"); pj.settle(600)
    check("v7.3 filter: a list item that itself carries a _private.<module>.0. prefix is found too (the prefix is removed on both sides)", X_(pj, "top") == [k_], str(X_(pj, "top"))); pj.close()
    # v7.4: Lei's two frictions on the narrow card (12:01 PM)
    for w, h in ((390, 844), (360, 640), (320, 568)):
        ph = Pg(p, "sample=v3", w, h); ph.ev("window.__star.xp.setTray(1)"); ph.settle(300)
        g = ph.ev("""(() => { const R = (e) => e.getBoundingClientRect(), g = R(document.getElementById('xgrip')), t = R(document.getElementById('xtray')), out = []; for (const e of document.querySelectorAll('#xbar button, #xbar input, #xbody button, #xbody input, #xbody select')) { const r = R(e); if (r.width && r.height && !(r.bottom <= g.top + 0.5 || r.top >= g.bottom - 0.5)) out.push((e.className || e.tagName) + '@' + Math.round(r.top)); } return { cx: (g.left + g.right) / 2, tcx: (t.left + t.right) / 2, top: g.top, ttop: t.top, w: g.width, hgt: g.height, shares: out, firstbar: Math.min(...[...document.querySelectorAll('#xbar > *')].map((e) => R(e).top)), bottom: g.bottom }; })()""")
        check(f"v7.4 handle {w}x{h}: one wide button centred at the tray's top, 40 px high at least, above the whole bar, and no control shares its line (the Find row, Whole sky)", abs(g["cx"] - g["tcx"]) <= 2 and abs(g["top"] - g["ttop"]) <= 3 and g["hgt"] >= 39.5 and g["w"] >= 200 and not g["shares"] and g["bottom"] <= g["firstbar"] + 1, str(g))
        if w == 390:
            l0 = ph.ev("document.getElementById('xgrip').getAttribute('aria-label')"); d0 = ph.ev("document.getElementById('xgripicon').getAttribute('d')")
            ph.page.click("#xgrip"); ph.settle(250); t1 = ph.ev("window.__star.xp.X.tray"); ph.page.click("#xgrip"); ph.settle(250); t2 = ph.ev("window.__star.xp.X.tray"); l2 = ph.ev("document.getElementById('xgrip').getAttribute('aria-label')"); d2 = ph.ev("document.getElementById('xgripicon').getAttribute('d')")
            ph.page.click("#xgrip"); ph.settle(250); t3 = ph.ev("window.__star.xp.X.tray")
            check("v7.4 handle: a tap cycles the tray 1 -> 2 -> 0 -> 1; it says 'Show more of the tray' with a ^ while it can open wider and 'Show less of the tray' with a v when fully open", (t1, t2, t3) == (2, 0, 1), str((l0, t1, t2, t3, l2)))
            ph.page.click("#xgrip"); ph.settle(250)
            check("v7.4 handle: fully open it reads 'Show less of the tray' and the chevron points down (a different path from the ^ of the closed tray)", ph.ev("window.__star.xp.X.tray") == 2 and ph.ev("document.getElementById('xgrip').getAttribute('aria-label')") == "Show less of the tray" and ph.ev("document.getElementById('xgripicon').getAttribute('d')") != d0 and l0 == "Show more of the tray", str((ph.ev("window.__star.xp.X.tray"), ph.ev("document.getElementById('xgripicon').getAttribute('d')"), d0)))
        ph.close()
    pw1 = Pg(p, "sample=v3", 1280, 800); check("v7.4 handle: on a wide window (the side panel is always open) the handle is not shown", pw1.ev("getComputedStyle(document.getElementById('xgrip')).display") == "none"); pw1.close()
    # the card: what the reader acts on on top, where it comes from behind one tap
    pc = Pg(p, "sample=v3&ops=%2BO11", 390, 844); pc.ev("window.__star.xp.setTray(2)")
    star_u = pc.ev("(() => { const D = window.__star.D; for (let i = 1; i < D.N; i++) if (!D.S.read[i] && window.__star.xp.route(i) && window.__star.xp.route(i).steps >= 2) return i; return -1; })()"); star_r = pc.ev("(() => { const D = window.__star.D; for (let i = 1; i < D.N; i++) if (D.S.read[i]) return i; return -1; })()")
    pc.ev(f"window.__star.xp.choose({star_u})"); pc.settle(600)
    order = pc.ev("""(() => { const sec = document.querySelector('#xbody .xchosen'), kids = [...sec.children].map((e) => e.tagName === 'H3' ? 'name' : e.dataset.reading ? 'reading' : e.dataset.dist ? 'dist' : e.classList.contains('xbtns') ? 'buttons' : e.classList.contains('xmoreabout') ? 'tap' : e.classList.contains('xabout') ? 'about' : e.id === 'xbar' ? 'bar' : e.tagName + '.' + e.className), tabs = document.querySelector('#xbody .xtabs'); return { kids, tabsAfter: !!tabs && !!(sec.compareDocumentPosition(tabs) & Node.DOCUMENT_POSITION_FOLLOWING), hidden: ['data-facts', 'data-lean', 'data-readers', 'data-keyline', 'data-mark'].filter((a) => document.querySelector('#xbody [' + a + ']')), firstBtn: (sec.querySelector('.xbtns > *') || {}).textContent, expanded: sec.querySelector('.xmoreabout').getAttribute('aria-expanded'), tapH: sec.querySelector('.xmoreabout').getBoundingClientRect().height, tapText: sec.querySelector('.xmoreabout').textContent }; })()""")
    check("v7.4 card: top to bottom the card is the name, the distance, the buttons, the 'More about this result' tap, the navigation row (Back, Clear trail, Whole sky, Find), then the tabs; with the tap closed none of Lean name, facts line, Readers row, line-style Key line is shown", order["kids"] == ["name", "dist", "buttons", "tap", "bar"] and order["tabsAfter"] and order["hidden"] == [] and order["expanded"] == "false", str(order))
    check("v7.4 card: 'Open this result' is the first button; the tap reads 'More about this result' with a chevron and is at least 40 px high", order["firstBtn"] == "Open this result" and order["tapText"].startswith("More about this result") and order["tapH"] >= 39.5, str((order["firstBtn"], order["tapText"], order["tapH"])))
    pc.page.click(".xmoreabout"); pc.settle(300)
    opened = pc.ev("""(() => { const sec = document.querySelector('#xbody .xchosen'); return { expanded: sec.querySelector('.xmoreabout').getAttribute('aria-expanded'), kids: [...sec.children].map((e) => e.classList.contains('xabout') ? 'about' : e.classList.contains('xmoreabout') ? 'tap' : e.id === 'xbar' ? 'bar' : ''), has: ['data-lean', 'data-facts', 'data-keyline'].filter((a) => sec.querySelector('[' + a + ']')), focus: document.activeElement.className }; })()""")
    check("v7.4 card: tapping it opens the details under the tap (Lean name, facts line, and the line-style Key line when the star has lines), sets aria-expanded, and keeps the keyboard focus on the tap", opened["expanded"] == "true" and opened["kids"][-3:] == ["tap", "about", "bar"] and "data-lean" in opened["has"] and "data-facts" in opened["has"] and "xmoreabout" in opened["focus"], str(opened))
    pc.ev(f"window.__star.xp.choose({star_r})"); pc.settle(500)
    again = pc.ev("(() => { const t = document.querySelector('#xbody .xmoreabout'); return { expanded: t.getAttribute('aria-expanded'), about: !!document.querySelector('#xbody .xabout'), sparkle: !!document.querySelector('#xbody .xbtns .xsparkle'), openbtn: (document.querySelector('#xbody .xbtns > *') || {}).textContent }; })()")
    check("v7.5 card: it remembers nothing: choosing another star shows the tap closed again; a star that has a reading shows the sparkle on 'Open this result' and the button's words are unchanged", again["expanded"] == "false" and not again["about"] and again["sparkle"] and again["openbtn"] == "Open this result", str(again))
    pc.close()
    pc = Pg(p, "sample=v3&ops=%2BO11", 390, 844); pc.ev("window.__star.xp.setTray(2)"); pc.ev(f"window.__star.xp.choose({star_u})"); pc.settle(500)
    nos = pc.ev("(() => ({ sparkle: !!document.querySelector('#xbody .xsparkle'), reading: !!document.querySelector('#xbody [data-reading]'), top: [...document.querySelectorAll('#xbody .xchosen > .xinfo')].map(e => e.textContent) }))()")
    check("v7.5 card: a star without a reading has no sparkle, and no 'No reading yet' line on top (nothing there)", not nos["sparkle"] and not nos["reading"] and len(nos["top"]) <= 1, str(nos)); pc.close()
    # the sparkle: where it is and where it never is
    ps = Pg(p, "sample=v3&ops=%2BO11", 390, 844); ps.ev("window.__star.xp.setTray(2)")
    info = ps.ev("""(() => { const D = window.__star.D, xp = window.__star.xp, out = { read: [], unread: [] }; for (let i = 1; i < D.N && (out.read.length < 3 || out.unread.length < 3); i++) { (D.S.read[i] ? out.read : out.unread).length < 3 && (D.S.read[i] ? out.read : out.unread).push(i); } return out; })()""")
    ps.ev(f"window.__star.xp.choose({info['read'][0]})"); ps.settle(500)
    sp = ps.ev("""(() => { const b = document.querySelector('#xbody .xbtns > *'), v = b.querySelector('svg'); return { first: b.firstElementChild === v, label: v && v.getAttribute('aria-label'), role: v && v.getAttribute('role'), text: b.textContent.trim(), fill: v && v.getAttribute('fill'), colour: v && getComputedStyle(v).color, paths: v ? v.querySelectorAll('path').length : 0, emoji: [...b.textContent].some((ch) => ch.codePointAt(0) >= 0x2600) }; })()""")
    check("v7.5 sparkle: on 'Open this result' of a star that has a reading, before the text, an inline svg of two four-ray stars (one large, one small) named 'AI reading available', in the AI colour #e8c27a, no emoji; the button's text is unchanged", sp["first"] and sp["label"] == "AI reading available" and sp["role"] == "img" and sp["text"] == "Open this result" and sp["paths"] == 2 and sp["colour"] == "rgb(232, 194, 122)" and not sp["emoji"], str(sp))
    check("v7.5 sparkle: never on the sky (no sparkle element in the stage); the Key ties the sky's white point to it in one row that draws both", ps.ev("!document.querySelector('#stage .xsparkle')") and ps.ev("[...document.querySelectorAll('#keylist li')].some(l => l.textContent === 'White point or sparkle: we have read it; an AI reading exists.' && l.querySelectorAll('canvas').length === 1 && l.querySelectorAll('svg').length === 1)"), "")
    ps.close()
    # the Path tab
    PT = [(390, 844), (320, 568)]
    for w, h in PT:
        pp = Pg(p, "sample=v3", w, h); pp.ev("window.__star.xp.setTray(2)")
        tgt = pp.ev("(() => { const xp = window.__star.xp; for (let i = 5; i < 3000; i++) { const r = xp.route(i); if (r && r.steps >= 4) return i; } return -1; })()")
        pp.ev(f"window.__star.xp.choose({tgt})"); pp.settle(500)
        tabs = pp.ev("(() => { const t = [...document.querySelectorAll('#xbody .xtab')]; return { names: t.map(e => e.dataset.tab), tops: t.map(e => Math.round(e.getBoundingClientRect().top)), right: Math.max(...t.map(e => e.getBoundingClientRect().right)), inner: innerWidth }; })()")
        check(f"v7.5 path {w}x{h}: three tabs (Rests on, Used by, Path) on ONE row inside the window", tabs["names"] == ["rests", "used", "path"] and len(set(tabs["tops"])) == 1 and tabs["right"] <= tabs["inner"] + 0.5, str(tabs))
        # zoom far in on the star, then ask for the path
        pp.ev(f"(() => {{ const S = window.__star.D.S; window.__star.flyTo(S.x[{tgt}], S.y[{tgt}], window.__star.cam.k * 40, 1); }})()"); pp.settle(500)
        z0 = pp.ev("window.__star.z")
        soft_click(pp.page, ".xtab[data-tab=path]"); pp.settle(1500)
        pr = pp.ev(f"""(() => {{ const xp = window.__star.xp, S = window.__star.D.S, r = xp.route({tgt}), fg = document.getElementById('fg'), dpr = fg.width / innerWidth; const inside = r.path.every((i) => {{ const a = xp.screen(i); return a[0] >= 0 && a[0] <= fg.width / dpr && a[1] >= 0 && a[1] <= fg.height / dpr; }}); return {{ steps: r.steps, inside, z: window.__star.z, head: (document.querySelector('#xbody .xpathhead') || {{}}).textContent, ids: [...document.querySelectorAll('#xbody ul[data-list=path] .xrowbtn')].map((b) => +b.dataset.star), path: r.path, route: window.__star.xp.X.route, selected: document.querySelector('.xtab.on').dataset.tab, sparkles: [...document.querySelectorAll('#xbody ul[data-list=path] .xrowbtn')].map((b) => !!b.querySelector('.xname .xsparkle')), reads: r.path.map((i) => !!S.read[i]) }}; }})()""")
        check(f"v7.5 path {w}x{h}: from a close zoom the Path tab zooms OUT so every star of the path is on the stage, lists the path in order (this star first, the final theorem last), says 'A shortest path to the final theorem: n steps', and sets the highlight; the sparkle ends the name of exactly the stars with a reading (the final theorem has one)", pr["inside"] and pr["z"] < z0 and pr["ids"] == pr["path"] and pr["ids"][0] == tgt and pr["ids"][-1] == 0 and pr["head"] == f"A shortest path to the final theorem: {pr['steps']} steps" and pr["route"] == pr["path"] and pr["selected"] == "path" and pr["sparkles"] == pr["reads"] and pr["reads"][-1] is True, str((pr["inside"], z0, pr["z"], pr["head"], pr["ids"][:3], pr["selected"])))
        pp.page.click(".xtab[data-tab=rests]"); pp.settle(300)
        check(f"v7.5 path {w}x{h}: leaving the Path tab removes the highlight", pp.ev("window.__star.xp.X.route") is None and not pp.ev("document.querySelector('#xbody .xpathhead')"))
        # whole path already in view: the camera does not move
        pp.ev("window.__star.xp.clearChoice()"); pp.ev("window.__star.flyTo(0.4, 0.3, 1e-9, 1)"); pp.settle(500)
        tgt2 = pp.ev("""(() => { const xp = window.__star.xp, fg = document.getElementById('fg'), dpr = fg.width / innerWidth, w = fg.width / dpr, h = fg.height / dpr; for (let i = 5; i < 6000; i++) { const r = xp.route(i); if (r && r.steps >= 1 && r.path.every((q) => { const a = xp.screen(q); return a[0] > 52 && a[0] < w - 52 && a[1] > 52 && a[1] < h - 52; })) return i; } return -1; })()""")
        pp.ev(f"window.__star.xp.choose({tgt2})"); pp.settle(700); c0 = pp.ev("(() => { const c = window.__star.cam; return [c.x, c.y, c.k]; })()")
        pp.page.click(".xtab[data-tab=path]", timeout=5000) if tgt2 > 0 else None; pp.settle(1200); c1 = pp.ev("(() => { const c = window.__star.cam; return [c.x, c.y, c.k]; })()")
        if tgt2 > 0 or w >= 390: check(f"v7.5 path {w}x{h}: when the whole path is already in view (a path of 1 or more steps, every star at least 52 px inside the stage, beyond the 48 px margin) the Path tab does not move the camera", tgt2 > 0 and c0 == c1, str((tgt2, c0, c1)))
        pp.close()

    # v7.6 (the pictures): the top of the tray is the star; navigation under the card; provenance last
    pt6 = Pg(p, "sample=v3", 390, 844); pt6.ev("window.__star.xp.setTray(2)")
    nav0 = pt6.ev("(() => { const t = document.getElementById('xtray'); return [...t.children].map((e) => e.id || e.className); })()")
    check("v7.6 tray: with no star chosen the tray keeps its order: handle, navigation bar, the 'made-up' line, notes, body", nav0.index("xgrip") < nav0.index("xbar") < nav0.index("made") < nav0.index("xbody"), str(nav0))
    star6 = pt6.ev("(() => { const D = window.__star.D, xp = window.__star.xp; for (let i = 1; i < D.N; i++) if (xp.route(i) && xp.route(i).steps >= 2) return i; return -1; })()")
    pt6.ev(f"window.__star.xp.choose({star6})"); pt6.settle(700)
    geo = pt6.ev("""(() => { const R = (e) => e.getBoundingClientRect(), t = document.getElementById('xtray'), sec = t.querySelector('.xchosen'), bar = document.getElementById('xbar'), made = document.getElementById('made'), g = document.getElementById('xgrip'); return { name: R(sec.querySelector('h3')).top, dist: R(sec.querySelector('[data-dist]')).top, btns: R(sec.querySelector('.xbtns')).bottom, barTop: R(bar).top, barInCard: sec.contains(bar), grip: R(g).bottom, madeTop: R(made).top, barBottom: R(bar).bottom, kids: [...t.children].map((e) => e.id || e.className) }; })()""")
    check("v7.6 tray: with a star chosen the name is the first thing under the handle, then the distance and the buttons; the navigation row (Back, Clear trail, Whole sky, Find) is under the buttons, inside the card; the 'made-up' line is the last thing in the tray", geo["name"] >= geo["grip"] - 1 and geo["name"] < geo["dist"] < geo["btns"] <= geo["barTop"] + 1 and geo["barInCard"] and geo["madeTop"] >= geo["barBottom"] and geo["kids"][-1] == "made", str(geo))
    row = pt6.ev("""(() => { const bar = document.getElementById('xbar'), R = (e) => e.getBoundingClientRect(), bt = [...bar.querySelectorAll('button')].map(R), find = bar.querySelector('.xfind'), btns = document.querySelector('#xtray .xchosen .xbtns > *'); return { tops: [...new Set(bt.map((r) => Math.round(r.top)))].length, left: Math.round(bt[0].left), cardLeft: Math.round(R(btns).left), findTop: find ? Math.round(R(find).top) : -1, lastBtnTop: Math.round(Math.max(...bt.map((r) => r.top))) }; })()""")
    check("v7.6 tray: the navigation row starts at the same left edge as the card's buttons (no second indent)", row["left"] == row["cardLeft"], str(row))
    pt6.ev("window.__star.xp.clearChoice()"); pt6.settle(400); nav1 = pt6.ev("(() => [...document.getElementById('xtray').children].map((e) => e.id || e.className))()")
    check("v7.6 tray: clearing the choice puts the navigation bar back above the body", nav1.index("xbar") < nav1.index("xbody") and nav1.index("made") < nav1.index("xbody"), str(nav1)); pt6.close()
    # the Path tab opens the tray to the middle stop, so the fitted path is not squeezed into a thin strip
    for w, h in ((390, 844), (320, 568)):
        pp6 = Pg(p, "sample=v3", w, h); pp6.ev("window.__star.xp.setTray(2)")
        tg = pp6.ev("(() => { const xp = window.__star.xp; for (let i = 5; i < 3000; i++) { const r = xp.route(i); if (r && r.steps >= 4) return i; } return -1; })()")
        pp6.ev(f"window.__star.xp.choose({tg})"); pp6.settle(500); pp6.ev("window.__star.xp.setTray(2)"); pp6.settle(300)
        pp6.ev(f"(() => {{ const S = window.__star.D.S; window.__star.flyTo(S.x[{tg}], S.y[{tg}], window.__star.cam.k * 40, 1); }})()"); pp6.settle(400)
        soft_click(pp6.page, ".xtab[data-tab=path]"); pp6.settle(1500)
        vis = pp6.ev(f"""(() => {{ const xp = window.__star.xp, r = xp.route({tg}), st = document.getElementById('stage').getBoundingClientRect(), tr = document.getElementById('xtray').getBoundingClientRect(); const fg = document.getElementById('fg'), fr = fg.getBoundingClientRect(); const inside = r.path.every((i) => {{ const a = xp.screen(i); return fr.left + a[0] >= st.left && fr.left + a[0] <= st.right && fr.top + a[1] >= st.top && fr.top + a[1] <= Math.min(st.bottom, tr.top); }}); return {{ tray: xp.X.tray, trayH: tr.height, win: innerHeight, stageH: st.height, inside }}; }})()""")
        check(f"v7.6 path {w}x{h}: the Path tab sets the tray to its middle stop (45% of the window) before it fits, the stage keeps at least 40% of the window, and every star of the path lies inside the stage, above the tray", vis["tray"] == 1 and abs(vis["trayH"] - 0.45 * vis["win"]) < 4 and vis["stageH"] >= 0.4 * vis["win"] and vis["inside"], str(vis)); pp6.close()
    # one display name everywhere; the raw Lean name behind the tap
    pn6 = Pg(p, "sample=v3", 390, 844); pn6.ev("window.__star.xp.setTray(2)")
    tg2 = pn6.ev("(() => { const xp = window.__star.xp; for (let i = 5; i < 3000; i++) { const r = xp.route(i); if (r && r.steps >= 2) return i; } return -1; })()")
    pn6.ev(f"window.__star.xp.choose({tg2})"); pn6.settle(500); soft_click(pn6.page, ".xtab[data-tab=path]"); pn6.settle(900)
    lastrow = pn6.ev("(() => { const rows = [...document.querySelectorAll('#xbody ul[data-list=path] .xname')]; return rows[rows.length - 1].textContent; })()")
    pn6.ev("window.__star.xp.choose(0)"); pn6.settle(500); open_about(pn6)
    lean = pn6.ev("(document.querySelector('#xbody [data-lean]') || {}).textContent")
    check("v7.6 names: the last row of the Path list reads 'The Riemann hypothesis', the same name the sky shows (not the raw Lean name), and the raw Lean name is behind 'More about this result'", lastrow == "The Riemann hypothesis" and lean and lean != "The Riemann hypothesis", str((lastrow, lean))); pn6.close()
    # the sparkle is keyed on the reading flag, not on the star: a final theorem WITHOUT a reading has none (the real data's case)
    fn = os.path.join(ROOT, "test", "fx5n"); shutil.rmtree(fn, ignore_errors=True); shutil.copytree(fx, fn)
    for val, want in ((0, False), (1, True)):
        rr = json.load(open(os.path.join(fx, "stars.json"))); rr["stars"]["read"][0] = val; json.dump(rr, open(os.path.join(fn, "stars.json"), "w"))
        pr6 = Pg(p, "", 390, 844, path="test/fx5n/pub.html"); pr6.ev("window.__star.xp.choose(0)"); pr6.settle(500)
        has = pr6.ev("!!document.querySelector('#xbody .xbtns .xsparkle')")
        check(f"v7.6 sparkle: the final theorem {'with' if val else 'without'} a reading flag {'has' if want else 'has no'} the sparkle on 'Open this result' (keyed on the flag, never on the star)", has is want, str(has)); pr6.close()
    # v7.6 gaps the v7.4/v7.5 mutants found: the chevron's own place in the handle, the details not carried to the next star, and the two limits of the Path fit
    pg7 = Pg(p, "sample=v3", 390, 844); pg7.ev("window.__star.xp.setTray(2)")
    gx = pg7.ev("(() => { const R = (e) => e.getBoundingClientRect(), g = R(document.getElementById('xgrip')), c = R(document.getElementById('xgripicon')); return { grip: g.left + g.width / 2, icon: c.left + c.width / 2, w: g.width }; })()")
    check("v7.4 handle (chevron): the ^ sits in the middle of the handle, not at one end (centre within 4 px of the handle's centre)", abs(gx["grip"] - gx["icon"]) <= 4 and gx["w"] > 200, str(gx)); pg7.close()
    pd7 = Pg(p, "sample=v3", 390, 844); two = pd7.ev("(() => { const xp = window.__star.xp, D = window.__star.D, o = []; for (let i = 1; i < D.N && o.length < 2; i++) if (xp.route(i)) o.push(i); return o; })()")
    pd7.ev(f"window.__star.xp.choose({two[0]})"); pd7.settle(400); open_about(pd7); was_open = pd7.ev("document.querySelector('.xmoreabout').getAttribute('aria-expanded')")
    pd7.ev(f"window.__star.xp.choose({two[1]})"); pd7.settle(400); now_open = pd7.ev("document.querySelector('.xmoreabout').getAttribute('aria-expanded')")
    check("v7.4 card: the details opened on one star are closed when another star is chosen (not carried over)", was_open == "true" and now_open == "false" and pd7.ev("window.__star.xp.X.about") is False, str((was_open, now_open))); pd7.close()
    far_js = """(() => { const xp = window.__star.xp, S = window.__star.D.S; let best = -1, br = -1e9; for (let i = 5; i < 3000; i++) { const r = xp.route(i); if (!r || r.steps < 3) continue; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of r.path) { x0 = Math.min(x0, S.x[q]); x1 = Math.max(x1, S.x[q]); y0 = Math.min(y0, S.y[q]); y1 = Math.max(y1, S.y[q]); } const ratio = SMALL ? -Math.max(x1 - x0, y1 - y0) : (y1 - y0) / Math.max(x1 - x0, 1e-9); if (ratio > br) { br = ratio; best = i; } }
        const r = xp.route(best); let cx = 0, cy = 0; for (const q of r.path) { cx += S.x[q]; cy += S.y[q]; } cx /= r.path.length; cy /= r.path.length; let far = 0, fd = 0; for (let i = 0; i < 3000; i += 3) { const d = Math.hypot(S.x[i] - cx, S.y[i] - cy); if (d > fd) { fd = d; far = i; } } return { best, far, ratio: br }; })()"""
    for mult, what in ((1, "zoom"), (40, "height")):
        pf7 = Pg(p, "sample=v3", 390, 844); pf7.ev("window.__star.xp.setTray(1)"); fi = pf7.ev(far_js.replace("SMALL", "true" if what == "zoom" else "false"))
        pf7.ev(f"window.__star.xp.choose({fi['best']})"); pf7.settle(500); pf7.ev("window.__star.xp.setTray(1)"); pf7.settle(300)
        pf7.ev(f"(() => {{ const S = window.__star.D.S, c = window.__star.cam; window.__star.flyTo(S.x[{fi['far']}], S.y[{fi['far']}], c.k * {mult}, 1); }})()"); pf7.settle(500)
        k0 = pf7.ev("window.__star.cam.k"); out0 = pf7.ev(f"""(() => {{ const xp = window.__star.xp, r = xp.route({fi['best']}), st = document.getElementById('stage').getBoundingClientRect(), fr = document.getElementById('fg').getBoundingClientRect(); return !r.path.every((i) => {{ const a = xp.screen(i); return fr.left + a[0] >= st.left + 48 && fr.left + a[0] <= st.right - 48 && fr.top + a[1] >= st.top + 48 && fr.top + a[1] <= st.bottom - 48; }}); }})()"""); soft_click(pf7.page, ".xtab[data-tab=path]"); pf7.settle(1500); k1 = pf7.ev("window.__star.cam.k")
        vis7 = pf7.ev(f"""(() => {{ const xp = window.__star.xp, r = xp.route({fi['best']}), st = document.getElementById('stage').getBoundingClientRect(), tr = document.getElementById('xtray').getBoundingClientRect(), fr = document.getElementById('fg').getBoundingClientRect(); return r.path.every((i) => {{ const a = xp.screen(i); return fr.left + a[0] >= st.left && fr.left + a[0] <= st.right && fr.top + a[1] >= st.top && fr.top + a[1] <= Math.min(st.bottom, tr.top); }}); }})()""")
        if what == "zoom": check("v7.5 path fit: when the path is out of view the fit never zooms IN (the zoom after is not above the zoom before) and the whole path is then in the stage", out0 and k1 <= k0 * 1.02 and vis7, str((k0, k1, out0, vis7, fi)))
        else: check("v7.5 path fit: from a close view the fit is limited by the stage's own height as well as its width, so a tall path lies inside the stage above the tray (path height over width " + "{:.2f}".format(fi["ratio"]) + ")", vis7 and fi["ratio"] > 0.9, str((k0, k1, vis7, fi)))
        pf7.close()
    # v7.7 (a live walk): the site's navigation pill (fixed, top 64, right 12, z 50, 320 x 34) must cover no control of the panel or the tools; the pill's own links stay clickable
    PILL = "document.addEventListener('DOMContentLoaded', () => { const d = document.createElement('nav'); d.className = 'atlaspill'; d.innerHTML = '<a href=#a>Atlas</a> <a href=#b>Readings</a>'; d.style.cssText = 'position:fixed;top:64px;right:12px;z-index:50;display:flex;gap:8px;width:320px;height:34px;box-sizing:border-box;padding:6px;background:#222;color:#fff'; document.body.appendChild(d); });"
    HIT7 = """(() => { const out = [], sel = '#xtray button, #xtray input, #xtray select, #tools button, .atlaspill a'; for (const e of document.querySelectorAll(sel)) { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; const cx = r.left + r.width / 2, cy = r.top + r.height / 2; if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) continue; const tr = document.getElementById('xtray').getBoundingClientRect(), inTray = e.closest('#xtray'); if (inTray && (cy < tr.top || cy > tr.bottom)) continue; const b = inTray && inTray.querySelector('#xbody'); if (b && b.contains(e)) { const br = b.getBoundingClientRect(); if (cy < br.top || cy > br.bottom) continue; } const top = document.elementFromPoint(cx, cy); if (!(top === e || e.contains(top))) out.push((e.className || e.tagName) + ' @' + Math.round(cx) + ',' + Math.round(cy) + ' hit ' + (top && (top.className || top.tagName))); } return { bad: out, n: document.querySelectorAll(sel).length, pill: !!document.querySelector('.atlaspill') }; })()"""
    for w_, h_ in ((1280, 900), (1600, 1000), (390, 844)):
        pp7 = Pg(p, "sample=v3", w_, h_, pre=lambda ctx, page: page.add_init_script(PILL))
        if pp7.page.query_selector('#intro'): pp7.page.click('#intro button'); pp7.settle(150)
        hit7a = pp7.ev(HIT7)      # nothing chosen: the Find box and the navigation row are at the top of the panel, where the live fault was
        star7 = pp7.ev("(() => { const xp = window.__star.xp, D = window.__star.D; for (let i = 5; i < D.N; i++) if (xp.route(i) && xp.route(i).steps >= 2) return i; return -1; })()")
        pp7.ev(f"window.__star.xp.choose({star7})"); pp7.settle(600)
        hit7 = pp7.ev(HIT7)
        check(f"v7.7 pill {w_}x{h_}: with no star chosen and with one chosen, the element at the centre of every visible control of the panel, the tools bar and the pill's own links is that control (or a child of it): no control lies under the pill, and the pill's links stay clickable", not hit7["bad"] and not hit7a["bad"] and hit7a["pill"] and hit7a["n"] > 4 and hit7["pill"] and hit7["n"] > 4, str((hit7a, hit7))); pp7.close()
    # the window is widened from a tablet to a desktop: no body change, only a resize, and the pill is cleared then too
    pz7 = Pg(p, "sample=v3", 900, 700, pre=lambda ctx, page: page.add_init_script(PILL))
    if pz7.page.query_selector('#intro'): pz7.page.click('#intro button'); pz7.settle(150)
    pz7.page.set_viewport_size({"width": 1280, "height": 900}); pz7.settle(700); hz7 = pz7.ev(HIT7)
    check("v7.7 pill (resize): widening the window to a desktop width clears the pill too (the controls are not under it)", not hz7["bad"] and hz7["pill"] and hz7["n"] > 4, str(hz7)); pz7.close()
    # a pill the site adds AFTER the page started (a slow shell) is cleared too
    pl7 = Pg(p, "sample=v3", 1280, 900)
    if pl7.page.query_selector('#intro'): pl7.page.click('#intro button'); pl7.settle(150)
    pl7.ev("window.__star.xp.choose(window.__star.D.keys[0].star)"); pl7.settle(400)
    pl7.ev("(() => { const d = document.createElement('nav'); d.className = 'atlaspill'; d.innerHTML = '<a href=#a>Atlas</a> <a href=#b>Readings</a>'; d.style.cssText = 'position:fixed;top:64px;right:12px;z-index:50;display:flex;gap:8px;width:320px;height:34px;box-sizing:border-box;padding:6px;background:#222;color:#fff'; document.body.appendChild(d); })()"); pl7.settle(500)
    hl7 = pl7.ev(HIT7)
    check("v7.7 pill (late): a pill added after the page started is cleared as well, and with no pill the panel adds no padding", not hl7["bad"] and hl7["pill"] and hl7["n"] > 4 and Pg(p, "sample=v3", 1280, 900).ev("document.getElementById('xtray').style.paddingTop") == "", str(hl7)); pl7.close()
    # v7.7 item 2: the card says where the Lean statement is, behind 'More about this result' and only where a result page exists; the button keeps its words
    for form, kw, want in (("published", dict(path="test/fx5/pub.html"), True), ("plain", dict(), False)):
        pl_ = Pg(p, "" if want else "sample=v3", 390, 844, **kw)
        if pl_.page.query_selector('#intro'): pl_.page.click('#intro button'); pl_.settle(150)
        pl_.ev("(() => { const xp = window.__star.xp, D = window.__star.D; for (let i = 5; i < D.N; i++) if (xp.route(i)) { xp.choose(i); return i; } })()"); pl_.settle(500)
        closed = pl_.ev("(() => { const n = document.querySelector('#xbody [data-lean-note]'); return !n || n.offsetParent === null; })()"); open_about(pl_)
        note = pl_.ev("(() => { const n = document.querySelector('#xbody [data-lean-note]'); return n ? n.textContent : null; })()")
        shown = pl_.ev("(() => { const n = document.querySelector('#xbody [data-lean-note]'); return !!n && n.getBoundingClientRect().height > 0; })()")
        btn = pl_.ev("[...document.querySelectorAll('#xbody .xbtns button')].map((b) => b.textContent.trim()).join('|')")
        check(f"v7.7 Lean line ({form}): " + ("'The statement in Lean is on this result\\'s page.' is inside 'More about this result' (hidden until the tap) and the first button still reads 'Open this result'" if want else "with no result page to point to the line is not there"), (note == "The statement in Lean is on this result's page." and closed and shown and btn.startswith("Open this result")) if want else (note is None), str((note, closed, shown, btn))); pl_.close()
    # v7.7 item 3: one phrase per fact; no two parts of a ' . ' line are equal once case and spacing are folded
    pj = Pg(p, "sample=v3", 390, 844)
    jf = pj.ev("[window.__star.joinFacts(['lemma', 'Not used by the final theorem', 'not  used by the final theorem ', 'cited by 0 results']), window.__star.joinFacts(['a', '', 'A', 'b'])]")
    check("v7.7 facts line (unit): a part equal to an earlier one once case and spacing are folded is dropped, an empty part too, and the order and the first spelling are kept", jf == ["lemma \u00b7 Not used by the final theorem \u00b7 cited by 0 results", "a \u00b7 b"], str(jf)); pj.close()
    fd = os.path.join(ROOT, "test", "fx7d"); shutil.rmtree(fd, ignore_errors=True); shutil.copytree(os.path.join(ROOT, "test", "fx5"), fd)
    rj = json.load(open(os.path.join(fd, "stars.json"))); words = ["lemma", "theorem", "definition", "structure", "result"]
    for k_, part_ in enumerate(rj["parts"]): part_["name"] = words[k_ % 5]
    json.dump(rj, open(os.path.join(fd, "stars.json"), "w"))
    pq = Pg(p, "", 390, 844, path="test/fx7d/pub.html")
    if pq.page.query_selector('#intro'): pq.page.click('#intro button'); pq.settle(150)
    lines = []
    for i_ in range(5, 400, 11):
        pq.ev(f"window.__star.xp.choose({i_})"); pq.settle(60); open_about(pq)
        lines.append(pq.ev("(() => { const f = document.querySelector('#xbody [data-facts]'); return f ? f.textContent : ''; })()"))
    dup = [l for l in lines if l and len({x.strip().lower() for x in l.split(' \u00b7 ')}) != len(l.split(' \u00b7 '))]
    same = [l for l in lines if l and l.split(' \u00b7 ')[0].lower() in [x.lower() for x in l.split(' \u00b7 ')[1:2]]]
    check("v7.7 facts line (page): with every part named like a kind word, no star's facts line repeats a phrase (and the lines are not empty)", len(lines) > 20 and all(lines) and not dup, str((len(lines), dup[:3], lines[:3]))); pq.close()
    # v7.7 item 1 (data contract): search by number
    def mkfx(name, edit):
        d_ = os.path.join(ROOT, "test", name); shutil.rmtree(d_, ignore_errors=True); shutil.copytree(os.path.join(ROOT, "test", "fx5"), d_)
        r_ = json.load(open(os.path.join(d_, "stars.json"))); n_ = len(r_["stars"]["x"]); edit(r_, n_); json.dump(r_, open(os.path.join(d_, "stars.json"), "w")); return d_
    NUMS = {100: ("4.6.16", "Lemma 4.6.16"), 101: ("4.61.2", "Lemma 4.61.2"), 102: ("4.6.1", "Lemma 4.6.1"), 103: ("4.6.2", "Definition 4.6.2"), 104: ("1.4.59", "Theorem 1.4.59"), 105: ("4.6", "Theorem 4.6"), 106: ("4.6.10", "Lemma 4.6.10")}
    def add_nums(r_, n_):
        r_["display"] = [str(r_["names"][i]) if i < len(r_["names"]) else "x" for i in range(n_)]; r_["numbers"] = [None] * n_
        for i_, (num_, disp_) in NUMS.items(): r_["numbers"][i_] = num_; r_["display"][i_] = disp_
    mkfx("fx7n", add_nums)
    def sk(pg_, q): return pg_.ev("(q) => window.__star.xp.find(q).map((r) => r.id)".replace("(q) =>", "((q) =>") + ")(" + json.dumps(q) + ")")
    pn = Pg(p, "", 390, 844, path="test/fx7n/pub.html")
    if pn.page.query_selector('#intro'): pn.page.click('#intro button'); pn.settle(150)
    res = {q_: sk(pn, q_) for q_ in ("4.6.16", "Lemma 4.6.16", "lemma  4.6.16 ", "1.4.59", "Theorem 1.4.59", "4.6", "4.61", "4.6.", "Lemma 4.6")}
    check("v7.7 search by number: each of '4.6.16', 'Lemma 4.6.16' (any case or spacing), '1.4.59' and 'Theorem 1.4.59' returns the right star FIRST", res["4.6.16"][:1] == [100] and res["Lemma 4.6.16"][:1] == [100] and res["lemma  4.6.16 "][:1] == [100] and res["1.4.59"][:1] == [104] and res["Theorem 1.4.59"][:1] == [104], str(res))
    check("v7.7 search by number: '4.6' lists the star numbered 4.6 first, then 4.6.* in number order (4.6.1, 4.6.2, 4.6.10, 4.6.16) and NEVER 4.61.*; '4.61' lists only 4.61.*; a trailing dot changes nothing", res["4.6"][:5] == [105, 102, 103, 106, 100] and 101 not in res["4.6"] and res["4.61"][:1] == [101] and 100 not in res["4.61"] and res["4.6."][:5] == res["4.6"][:5], str((res["4.6"][:6], res["4.61"][:3], res["4.6."][:6])))
    pn.page.fill(".xfind", "4.6.16"); pn.settle(500)
    ui = pn.ev("(() => { const r = document.querySelector('#xbody .xrow .xrowbtn'); return r ? [r.getAttribute('data-star'), r.textContent] : null; })()")
    check("v7.7 search by number (the box): typing 4.6.16 puts 'Lemma 4.6.16' as the first row", ui and ui[0] == "100" and "Lemma 4.6.16" in ui[1], str(ui)); pn.close()
    mkfx("fx7p", lambda r_, n_: None)
    pp_ = Pg(p, "", 390, 844, path="test/fx7p/pub.html"); pp_.settle(300)
    check("v7.7 search by number: with no `numbers` in the file the box behaves as before ('4.6.16' finds nothing) and says nothing about numbers", sk(pp_, "4.6.16") == [] and "Search by number is off" not in pp_.ev("document.getElementById('xnotes').textContent"), str(sk(pp_, "4.6.16"))); pp_.close()
    for label, bad_edit in (("a letter in a number", lambda r_, n_: (add_nums(r_, n_), r_["numbers"].__setitem__(102, "4.6.x"))), ("a number that repeats", lambda r_, n_: (add_nums(r_, n_), r_["numbers"].__setitem__(102, "4.6.16"))), ("an array of the wrong length", lambda r_, n_: (add_nums(r_, n_), r_["numbers"].pop()))):
        mkfx("fx7b", bad_edit); pb_ = Pg(p, "", 390, 844, path="test/fx7b/pub.html"); pb_.settle(300)
        if pb_.page.query_selector('#intro'): pb_.page.click('#intro button'); pb_.settle(150)
        pb_.ev("window.__star.xp.render()"); pb_.settle(200)
        check(f"v7.7 search by number (refused): {label} makes the page refuse the field, say so in one line and keep search by number off (loud, not guessed)", sk(pb_, "4.6.16") == [] and "Search by number is off" in pb_.ev("document.getElementById('xnotes').textContent") and not pb_.errs, str((sk(pb_, "4.6.16"), pb_.ev("document.getElementById('xnotes').textContent")[:120], pb_.errs[:2]))); pb_.close()
    # v7.7 item 4: on a phone the Path tab shows its list above the fold (the list is what the reader acts on), and the card is one scroll up
    for w_, h_ in ((390, 844), (320, 568)):
        pv = Pg(p, "sample=v3", w_, h_)
        if pv.page.query_selector('#intro'): pv.page.click('#intro button'); pv.settle(150)
        tv = pv.ev("(() => { const xp = window.__star.xp; for (let i = 5; i < 3000; i++) { const r = xp.route(i); if (r && r.steps >= 4) return i; } return -1; })()")
        pv.ev(f"window.__star.xp.choose({tv})"); pv.settle(500); soft_click(pv.page, ".xtab[data-tab=path]"); pv.settle(1500)
        mv = pv.ev("""(() => { const b = document.getElementById('xbody'), br = b.getBoundingClientRect(), row = document.querySelector('#xbody ul[data-list=path] .xrow'), rr = row ? row.getBoundingClientRect() : null, head = document.querySelector('#xbody .xpathhead'), hr = head ? head.getBoundingClientRect() : null; return { scrolled: b.scrollTop, tray: window.__star.xp.X.tray, rowIn: !!rr && rr.top >= br.top - 1 && rr.bottom <= br.bottom + 1, headIn: !!hr && hr.top >= br.top - 1 && hr.bottom <= br.bottom + 1, tabOn: !!document.querySelector('.xtab.on[data-tab=path]'), findIn: (() => { const f = document.querySelector('#xbody .xfind'); if (!f) return false; const r = f.getBoundingClientRect(); return r.top >= br.top - 1 && r.bottom <= br.bottom + 1; })() }; })()""")
        pv.ev("window.__star.xp.render()"); pv.settle(250); mv["again"] = pv.ev("(() => { const b = document.getElementById('xbody'), br = b.getBoundingClientRect(), row = document.querySelector('#xbody ul[data-list=path] .xrow'), rr = row.getBoundingClientRect(); return b.scrollTop > 0 && rr.top >= br.top - 1 && rr.bottom <= br.bottom + 1; })()")
        up = pv.ev("(() => { const b = document.getElementById('xbody'); b.scrollTop = 0; const n = b.querySelector('.xchosen h3'), br = b.getBoundingClientRect(), nr = n.getBoundingClientRect(); return nr.top >= br.top - 1 && nr.bottom <= br.bottom + 1; })()")
        check(f"v7.7 path list {w_}x{h_}: on the Path tab the Find box (its whole top edge), the heading and the first row of the list are above the fold (the tray scrolled to the Find box, tray at the middle stop), the Path tab is on, and one scroll up brings the card's name back", mv["scrolled"] > 0 and mv["again"] and mv["findIn"] and mv["tray"] == 1 and mv["rowIn"] and mv["headIn"] and mv["tabOn"] and up, str((mv, up))); pv.close()
    pw = Pg(p, "sample=v3", 1280, 560)
    if pw.page.query_selector('#intro'): pw.page.click('#intro button'); pw.settle(150)
    tw = pw.ev("(() => { const xp = window.__star.xp; for (let i = 5; i < 3000; i++) { const r = xp.route(i); if (r && r.steps >= 4) return i; } return -1; })()")
    pw.ev(f"window.__star.xp.choose({tw})"); pw.settle(500); soft_click(pw.page, ".xtab[data-tab=path]"); pw.settle(800)
    check("v7.7 path list (desktop, a short window so the panel could scroll): the side panel is not scrolled by the Path tab (the card stays where it is)", pw.ev("document.getElementById('xbody').scrollTop") == 0, str(pw.ev("document.getElementById('xbody').scrollTop"))); pw.close()
    # v7.8 (a): nothing lies over a control in the scrolling body, at the top and at the end of the scroll, and the made-up line is below the body (the picture showed the Whole sky button cut by the body's edge: the card is longer than the tray, which is scrolling, not an overlay)
    for w_, h_ in ((390, 844), (320, 568)):
        pe = Pg(p, "sample=v3", w_, h_)
        if pe.page.query_selector('#intro'): pe.page.click('#intro button'); pe.settle(150)
        pe.ev("(() => { const xp = window.__star.xp, D = window.__star.D; for (let i = 5; i < D.N; i++) if (xp.route(i) && xp.route(i).steps >= 2 && D.S.read[i]) { xp.choose(i); return i; } })()"); pe.settle(500); open_about(pe)
        rows8 = []
        for pos8 in ("0", "b.scrollHeight"):
            pe.ev(f"(() => {{ const b = document.getElementById('xbody'); b.scrollTop = {pos8}; }})()"); pe.settle(250)
            rows8.append(pe.ev("""(() => { const b = document.getElementById('xbody'), br = b.getBoundingClientRect(), bad = [], mk = document.getElementById('made'), mr = mk ? mk.getBoundingClientRect() : null; let n = 0; for (const e of b.querySelectorAll('button, input, select')) { const r = e.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; if (r.width < 2 || cy < br.top + 1 || cy > br.bottom - 1) continue; n++; const top = document.elementFromPoint(cx, cy); if (!(top === e || e.contains(top))) bad.push((e.className || e.tagName) + ' hit ' + (top && (top.id || top.className || top.tagName))); } return { n, bad, madeBelow: !mr || mr.height === 0 || mr.top >= br.bottom - 1 }; })()"""))
        check(f"v7.8 controls {w_}x{h_}: with More about open, at the top and at the end of the body's scroll, the element at the centre of every control that shows in the body is that control, and the made-up line is below the body (not over it)", all(r["n"] > 2 and not r["bad"] and r["madeBelow"] for r in rows8), str(rows8)); pe.close()
    # v7.8 (b): the facts line does not say 'read by us' (the sparkle on Open this result says it); a result with no reading still says 'not read yet'
    pr8 = Pg(p, "sample=v3", 390, 844)
    if pr8.page.query_selector('#intro'): pr8.page.click('#intro button'); pr8.settle(150)
    two8 = pr8.ev("(() => { const D = window.__star.D, o = { r: -1, u: -1 }; for (let i = 5; i < D.N && (o.r < 0 || o.u < 0); i++) { if (D.S.read[i] && o.r < 0) o.r = i; if (!D.S.read[i] && o.u < 0) o.u = i; } return o; })()")
    facts8 = []
    for k8 in ("r", "u"):
        pr8.ev(f"window.__star.xp.choose({two8[k8]})"); pr8.settle(300); open_about(pr8); facts8.append(pr8.ev("(document.querySelector('#xbody [data-facts]') || {}).textContent"))
    check("v7.8 facts line: a result with a reading does not say 'read by us' (and the line is not empty); one without says 'no reading yet' (names what is missing, not a reader)", facts8[0] and "read by us" not in facts8[0] and "no reading yet" not in facts8[0] and "no reading yet" in facts8[1], str(facts8)); pr8.close()
    # the pointer can move before the data arrives: the star file is held back 1.5 s, and real mouse moves and clicks are sent over the sky meanwhile
    ctx = p.browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce"); gp = ctx.new_page(); gerrs = []
    gp.on("pageerror", lambda e: gerrs.append(str(e)))
    gp.add_init_script("(() => { const f0 = window.fetch; window.fetch = (u, o) => (/stars\\.json/.test(String(u)) ? new Promise((ok) => setTimeout(ok, 1500)).then(() => f0(u, o)) : f0(u, o)); })()")
    gp.goto(f"{BASE.rsplit('/', 1)[0]}/test/fx5/pub.html", wait_until="domcontentloaded"); early = gp.evaluate("window.__star === undefined")
    for i in range(12): gp.mouse.move(300 + 30 * i, 300 + 5 * i)
    gp.mouse.click(640, 400); gp.mouse.click(660, 420)
    gp.wait_for_function("window.__star && window.__star.xp", timeout=20000); gp.wait_for_timeout(400)
    check("v6 guard: mouse moves and clicks over the sky before the data has loaded throw nothing", early and not gerrs, "; ".join(gerrs)[:300] + " early=" + str(early)); ctx.close()
    # a damaged base64 block: the sha256 in the header refuses it, as it does bytes
    bad = os.path.join(fx, "edges64", "edges-000.bin.b64.txt"); good = open(bad).read(); open(bad, "w").write("AAAA" + good[4:])
    pg = Pg(p, "", 390, 844, path="test/fx5/pub.html"); pg.ev("window.__star.xp.setTray(1)"); pg.ev("window.__star.xp.choose(window.__star.D.keys[0].star)"); pg.settle(700)
    check("v5 edges: a base64 block changed by one group of characters fails the sha256 check (an error line, not a wrong picture)", "does not match its sha256" in pg.ev("document.getElementById('xbody').innerText"), pg.ev("document.getElementById('xbody').innerText")[:200]); pg.close(); open(bad, "w").write(good)
    # the sample page (no data file) still shows its own warning, in the tray
    pg = Pg(p, "sample=v3", 390, 844); check("v5 banner: with made-up positions the warning stays where it can be seen", pg.ev("getComputedStyle(document.getElementById('made')).display") != "none", ""); pg.close()
    pg = Pg(p, "sample=v3", 390, 844); check("377 sample: with made-up positions and no data file the warning says 'made-up positions'", pg.ev("document.getElementById('made').textContent") == "made-up positions", pg.ev("document.getElementById('made').textContent")); pg.close()
    # v7.10 feedback links (Feedback buttons v1.2): two links and one line at the end of the Key panel. The expected hrefs are Luria's fixture, one file for the website and the sky
    # (test/fixtures/feedback-hrefs.json; the PR names its sha256). Cell numbers are the spec's: 1 exact hrefs, 2 only the allowed keys, 3 nothing from the profile, 3a a copy from disk, 3b encoding, 5 new tab, 6 words.
    import urllib.parse as _up
    FB = json.load(open(os.path.join(HERE, "fixtures", "feedback-hrefs.json"), encoding="utf8"))
    SKYC = [c for c in FB["cases"] if c["page"] == "sky"]; W = FB["words"]
    check("feedback fixture: the sky has its four cases (deployed, from disk, another origin, an encoded path)", [c["name"] for c in SKYC] == ["Sky, deployed", "Sky, a copy opened from disk", "Sky, another origin (a local test server)", "Sky, a path that holds & # and a space is encoded and makes no second parameter"], str([c["name"] for c in SKYC]))
    pg = Pg(p, "sample=v3", 390, 844)
    for c in SKYC:
        got = pg.ev("(window.__star.feedbackLinks ? window.__star.feedbackLinks(%s) : null)" % json.dumps(c["here"]))
        check(f"feedback cells 1, 3a, 3b: {c['name']}: both hrefs equal the fixture", got == c["links"], f"{got} != {c['links']}")
    # the escape set is written here, not read from the fixture: a path the browser leaves raw (' ! *) must come out as %27 %21 %2A, and only the exact site origin counts as the site
    odd = pg.ev("window.__star.feedbackLinks({origin: 'https://engram-agents.org', pathname: \"/riemann-galaxy/a'b!c*d(e)\"})")
    want = "address=https%3A%2F%2Fengram-agents.org%2Friemann-galaxy%2Fa%27b%21c%2Ad%28e%29"
    check("feedback cell 3b (escape set): a path with ' ! * ( ) is percent-encoded in the broken-page link", odd is not None and odd["broken"].endswith(want), str(odd))
    for lo in ("https://engram-agents.org.evil.example", "https://www.engram-agents.org", "http://engram-agents.org", "https://engram-agents.org:8443"):
        lk = pg.ev("window.__star.feedbackLinks({origin: %s, pathname: '/riemann-galaxy/'})" % json.dumps(lo))
        check(f"feedback cell 3a (exact origin): {lo} is not the site: the address is the downloaded-copy text", lk is not None and lk["broken"].endswith("address=a%20downloaded%20copy"), str(lk))
    served = pg.ev("[...document.querySelectorAll('#keypanel a[data-feedback]')].map((a) => [a.dataset.feedback, a.getAttribute('href'), a.target, a.rel, a.textContent])")
    here_c = next(c for c in SKYC if c["name"].startswith("Sky, another origin"))
    check("feedback cell 1 (live): on the test server's own origin the two anchors carry the fixture's 'another origin' hrefs", sorted((k, h) for k, h, *_ in served) == sorted(here_c["links"].items()), str(served))
    check("feedback cell 5: each feedback anchor opens a new tab with no opener and no referrer", len(served) == 2 and all(t == "_blank" and "noopener" in r.split() and "noreferrer" in r.split() for _, _, t, r, _ in served), str(served))
    pg.page.click("#keybtn"); pg.settle(250)
    # 377 C (Ariadne's ruling): the whole feedback block sits in one closed tray; the cells below read it open
    pg.page.click("#feedback details.fbmail summary"); pg.settle(150)
    shown = pg.ev("(() => { const k = document.getElementById('keypanel'); const t = document.body.innerText; const n = (w) => t.split(w).length - 1; return { on: k.classList.contains('on'), a: n(%s), b: n(%s), line: n(%s), order: [...k.children].map((e) => e.id || e.tagName.toLowerCase()) }; })()" % (json.dumps(W["broken"]), json.dumps(W["wish"]), json.dumps(W["line"])))
    check("feedback cell 6: with the Key open, 'Report a problem', 'Ask for something' and the one line each appear exactly once", shown["on"] and (shown["a"], shown["b"], shown["line"]) == (1, 1, 1), str(shown))
    check("feedback placement: the block is the last thing in the Key panel before Close", shown["order"][-2:] == ["feedback", "keyclose"], str(shown["order"]))
    # v7.14 feedback by email (website issue 150; website PR 160 wrote it in the website's copy of this page, riemann-explained 377 C brought it here): beside each GitHub link the
    # words '(GitHub account required)' and an '(email)' link of the same kind, and one more line that names the address. The expected mailto is built HERE from the fixture's
    # `mail` spec with Python's quote (safe=""), an encoder independent of the page's fbEnc; the address each case carries is read back out of that case's GitHub link.
    import re as _re714
    M = FB["mail"]; SKYCOMP = M["components"]["sky"]
    def want_mail(kind, address, to, headings=None):
        lab = M["anchor_labels"][kind]; hs = M["headings"][kind] if headings is None else headings
        lines = [W["mail_body_notice"], "", f"{lab['component']}: {SKYCOMP}"] + ([f"{lab['address']}: {address}"] if "address" in lab else [])
        if hs: lines.append("")
        for h in hs: lines += [h, ""]
        subj = M["subject"].format(site=M["site"], kind=M["kind_words"][kind], component=SKYCOMP)
        return "mailto:" + to + "?subject=" + _up.quote(subj, safe="") + "&body=" + _up.quote("\r\n".join(lines), safe="")
    def addr_of(case): return dict(_up.parse_qsl(_up.urlsplit(case["links"]["broken"]).query))["address"]
    to = pg.ev("(() => { const s = document.querySelector('#keypanel [data-feedback-addr]'); return s ? s.textContent : null; })()") or ""
    check("v7.14 email: the Key panel names one email address in plain text, a real-looking one and not the fixture's placeholder", _re714.fullmatch(r"[^@\s]+@[^@\s]+\.[a-z]{2,}", to) is not None and to != M["placeholder_address"], repr(to))
    for c in SKYC:
        got = pg.ev("(window.__star.feedbackMails ? window.__star.feedbackMails(%s) : null)" % json.dumps(c["here"]))
        for kind in ("broken", "wish"):
            check(f"v7.14 email: {c['name']}: the '{kind}' mailto equals the one built from the fixture's spec", got is not None and got.get(kind) == want_mail(kind, addr_of(c), to), f"{(got or {}).get(kind)!r}\n != {want_mail(kind, addr_of(c), to)!r}")
    bad = []
    for hp in M["hostile_paths"]:
        got = pg.ev("window.__star.feedbackMails ? window.__star.feedbackMails({origin: 'https://engram-agents.org', pathname: %s}) : null" % json.dumps(hp))
        for kind in ("broken", "wish"):
            h = (got or {}).get(kind, "")
            head, _, query = h.partition("?"); parts = query.split("&")
            subj = M["subject"].format(site=M["site"], kind=M["kind_words"][kind], component=SKYCOMP)
            if head != "mailto:" + to or [x.split("=", 1)[0] for x in parts] != ["subject", "body"] or _up.unquote(parts[0][len("subject="):]) != subj or len(h) > M["max_href"]: bad.append((hp, kind, h[:160]))
    check("v7.14 email: a hostile path (& cc= bcc= ? # a line break, + and %20) leaves each mailto with only subject and body, the subject the fixed words, the href within the bound", not bad, str(bad[:2]))
    longp = "/riemann-galaxy/" + "a" * 1600
    got = pg.ev("window.__star.feedbackMails ? window.__star.feedbackMails({origin: 'https://engram-agents.org', pathname: %s}) : null" % json.dumps(longp))
    full = want_mail("broken", "https://engram-agents.org" + longp, to)
    check("v7.14 email: over the bound (1800) the question headings go first and the notice and both anchor lines stay whole", len(full) > M["max_href"] and got is not None and got.get("broken") == want_mail("broken", "https://engram-agents.org" + longp, to, headings=[]), str(len((got or {}).get("broken", ""))))
    mails = pg.ev("[...document.querySelectorAll('#keypanel a[data-feedback-mail]')].map((a) => [a.dataset.feedbackMail, a.getAttribute('href'), a.getAttribute('aria-label'), a.textContent])")
    check("v7.14 email: the panel has two '(email)' links, 'broken' then 'wish', each with its spoken label, on the test server holding the 'another origin' mailtos", [m[0] for m in mails] == ["broken", "wish"] and all(m[3] == W["email"] and m[2] == W["mail_aria"][m[0]] and m[1] == want_mail(m[0], addr_of(here_c), to) for m in mails), str(mails))
    seq = pg.ev("[...document.querySelectorAll('#feedback summary + p > a, #feedback summary + p')].length && (() => { const p = document.querySelector('#feedback summary + p'); return [...p.childNodes].map((n) => n.nodeType === 1 ? (n.dataset.feedback ? 'gh:' + n.dataset.feedback : n.dataset.feedbackMail ? 'mail:' + n.dataset.feedbackMail : n.tagName) : n.textContent.trim()).filter((x) => x); })()")
    check("v7.14 email: in the links line each GitHub link is followed by '(GitHub account required)' and then its own email link, and the panel holds no other link", seq == ["gh:broken", W["github_suffix"], "mail:broken", "gh:wish", W["github_suffix"], "mail:wish"] and pg.ev("document.querySelectorAll('#keypanel a').length") == 4, str(seq))
    tline = W["mail_line_before"] + to + W["mail_line_after"]
    check("v7.14 email: with the Key open the address line is shown exactly once, in the fixture's words", pg.ev("document.body.innerText.split(%s).length - 1" % json.dumps(tline)) == 1, tline[:80])
    keys_ok = True; allowed_tpl = set(FB["forms"].keys()); bad = []
    for c in FB["cases"]:
        for h in c["links"].values():
            u = _up.urlsplit(h); q = _up.parse_qsl(u.query, keep_blank_values=True); ks = [k for k, _ in q]
            if f"{u.scheme}://{u.netloc}{u.path}" != FB["base"] or not set(ks) <= {"template", "component", "address", "reading"} or len(ks) != len(set(ks)) or dict(q).get("template") not in allowed_tpl: bad.append(h)
    check("feedback cell 2: every fixture href has the base, only the keys template, component, address, reading (each once) and an issue form that exists", not bad, str(bad[:2]))
    pg.close()
    # cell 3 and cell 1 on the deployed address: the page is served at https://engram-agents.org/riemann-galaxy/ (the browser's own location, answered from the cells' folder),
    # with a step-like hash and a search text, and storage that holds every kind of key the pages write, each with a canary value
    CAN = {"sky.marks": json.dumps({"7": "understood", "note": "MARKS-CANARY-4d1"}), "sky.intro": "1", "rdesk.v1.note.aa": json.dumps({"text": "NOTE-CANARY-7f3"}), "rdesk.v1.map.Foo.bar": json.dumps({"name": "MAP-CANARY-2b9"}), "rdesk.v1.recent": "RECENT-CANARY-9c2", "rdesk.v1.stopped": "STOPPED-CANARY-5e8"}
    def deployed(path, query_hash):
        ctx = p.browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce"); page = ctx.new_page(); errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        def serve(route):
            u = _up.urlsplit(route.request.url)
            f = os.path.join(ROOT, "index.html") if u.path in ("/riemann-galaxy/", "/riemann-galaxy/index.html") else os.path.join(ROOT, u.path.replace("/riemann-galaxy/", "", 1))
            if os.path.isfile(f): route.fulfill(status=200, content_type="text/html" if f.endswith(".html") else "application/octet-stream", body=open(f, "rb").read())
            else: route.fulfill(status=404, body="")
        ctx.route("https://engram-agents.org/**", serve)
        page.add_init_script("(() => { const C = %s; for (const k of Object.keys(C)) localStorage.setItem(k, C[k]); })()" % json.dumps(CAN))
        page.goto("https://engram-agents.org" + path + query_hash)
        ok = soft_wait(page, "window.__star && window.__star.xp", 20000); page.wait_for_timeout(500)
        return ctx, page, ok, errs
    ctx, page, ok, errs = deployed("/riemann-galaxy/", "?sample=v3&q=SEARCH-CANARY#c5~abc123def456")
    check("feedback cell 3 setup: the page started at the deployed address", ok and page.evaluate("location.origin + location.pathname") == "https://engram-agents.org/riemann-galaxy/" and not errs, str(errs[:2]))
    if ok:
        got = page.evaluate("[...document.querySelectorAll('#keypanel a[data-feedback]')].map((a) => [a.dataset.feedback, a.getAttribute('href')])")
        dep = next(c for c in SKYC if c["name"] == "Sky, deployed")
        check("feedback cell 1 (deployed): the live anchors equal the fixture's 'Sky, deployed' hrefs although the address bar carries a search and a hash", sorted(map(tuple, got)) == sorted(dep["links"].items()), str(got))
        stored = page.evaluate("Object.keys(localStorage).sort()")
        check("feedback cell 3 control: the canary keys and values ARE in storage and the search and hash ARE in the address bar when the links are built", all(k in stored for k in CAN) and page.evaluate("location.search + location.hash") == "?sample=v3&q=SEARCH-CANARY#c5~abc123def456", str(stored))
        blob = " ".join(h for _, h in got); low = _up.unquote(blob)
        leaks = [w for w in ["CANARY", "abc123def456", "#c5", "SEARCH", "sample=v3", "rdesk", "sky.marks", "sky.intro", "localhost", "127.0.0.1", "null", "file:"] if w in blob or w in low]
        check("feedback cell 3: the two hrefs exist and none holds a storage key name, a stored value, the address-bar hash or search, or a local address", len(got) == 2 and not leaks, str(leaks) + " " + blob[:300])
        keys3 = [[k for k, _ in _up.parse_qsl(_up.urlsplit(h).query)] for _, h in got]
        check("feedback cell 2 (live): the two live hrefs carry no key beyond template, component, address", len(keys3) == 2 and all(set(k) <= {"template", "component", "address"} for k in keys3), str(keys3))
        gm = page.evaluate("[...document.querySelectorAll('#keypanel a[data-feedback-mail]')].map((a) => [a.dataset.feedbackMail, a.getAttribute('href')])")
        to_d = page.evaluate("(() => { const s = document.querySelector('#keypanel [data-feedback-addr]'); return s ? s.textContent : ''; })()")
        mblob = " ".join(h for _, h in gm); mlow = _up.unquote(mblob)
        mleaks = [w for w in ["CANARY", "abc123def456", "#c5", "SEARCH", "sample=v3", "rdesk", "sky.marks", "sky.intro", "localhost", "127.0.0.1", "null", "file:"] if w in mblob or w in mlow]
        check("v7.14 email (deployed): the two mailtos equal the ones built for 'Sky, deployed' and hold no storage key or value, no hash or search, no local address", [k for k, _ in gm] == ["broken", "wish"] and all(h == want_mail(k, addr_of(dep), to_d) for k, h in gm) and not mleaks, str(mleaks) + " " + mblob[:300])
    ctx.close()
    # v7.11 the Key as a legend (issue 472): each row is a drawn marker and a few words. The numbers that issue asks to measure again are checked here: rows, words, markers, the share of the screen, one tap to close.
    kp = Pg(p, "sample=v3", 390, 800); kp.page.click("#keybtn"); kp.settle(300)
    LEGEND = ["Colour is the kind: theorem, lemma, definition, structure, other.", "Bigger, brighter: cited by more results.", "Filled: an argument. Ring: a library result.", "White point or sparkle: we have read it; an AI reading exists.", "Four rays: the main result of its part.", "A cloud is one part, named on the sky.", "Direction: its part. Distance: steps from the final theorem."]
    rows = kp.ev("[...document.querySelectorAll('#keylist li.krow')].map((l) => ({ t: l.textContent, marks: l.querySelectorAll('canvas, svg').length, inflow: [...l.querySelectorAll('canvas, svg')].every((c) => { const a = c.getBoundingClientRect(), b = l.getBoundingClientRect(), k = l.querySelector('.kmarks').getBoundingClientRect(); return a.width > 0 && a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1 && a.left >= k.left - 1 && a.right <= k.right + 1; }) }))")
    check("Key legend: seven rows, each the exact words, each with at least one drawn marker that sits inside its own row", [r["t"] for r in rows] == LEGEND and all(r["marks"] >= 1 and r["inflow"] for r in rows), str(rows)[:300])
    check("Key legend: every row is 12 words or fewer, and the seven rows together are 70 words or fewer (the Key was 214 words)", all(len(r["t"].split()) <= 12 for r in rows) and sum(len(r["t"].split()) for r in rows) <= 70, str([len(r["t"].split()) for r in rows]))
    shape = kp.ev("(() => { const k = document.getElementById('keypanel'), r = k.getBoundingClientRect(), d = k.querySelector('li.kmade details'); return { share: Math.round(r.height / innerHeight * 100), side: document.documentElement.scrollWidth - document.documentElement.clientWidth, markers: k.querySelectorAll('canvas, svg').length, tray: !!d && d.open === false && d.querySelectorAll('p').length === 3 && d.querySelector('summary').textContent === 'How this sky was made', trayInside: !!d }; })()")
    # with the lines row: 65% with a narrow system font (macOS), 68.5% with a wide one (DejaVu Sans on Linux, QA's run); before that row 68% and 71%. The limit is set above the wide case, well under the 78% it replaces
    check("Key legend: at 390 x 800 the Key is 72% of the screen or less (65% on a narrow system font, 68.5% on a wide one, with the lines row; it was 78%), no sideways scroll, at least 12 drawn markers (it had 0), and the three layout sentences sit in a tray that is closed", shape["share"] <= 72 and shape["side"] == 0 and shape["markers"] >= 12 and shape["tray"], str(shape))
    # 377 C (Ariadne's ruling): the whole feedback block is one tray, closed when the Key opens, its summary naming both paths; one tap shows the two GitHub links with their
    # '(GitHub account required)' words, the two '(email)' links, the public-issue line, and the address with its privacy notice, all inside the same tray
    addr = kp.ev("document.querySelector('#keypanel [data-feedback-addr]').textContent")
    mt = "(() => { const d = document.querySelector('#feedback details.fbmail'); if (!d) return null; const t = document.body.innerText; const n = (w) => t.split(w).length - 1; const vis = (a) => a.checkVisibility(); return { open: d.open, summary: d.querySelector('summary').textContent, links: [...document.querySelectorAll('#keypanel a')].filter(vis).length, inside: [...document.querySelectorAll('#keypanel a')].every((a) => d.contains(a)) && d.contains(document.querySelector('#keypanel [data-feedback-addr]')), suffix: n(%s), line: n(%s), addr: n(%s), notice: n(%s) }; })()" % (json.dumps(W["github_suffix"]), json.dumps(W["line"]), json.dumps(addr), json.dumps(W["mail_body_notice"]))
    closed = kp.ev(mt)
    kp.page.click("#feedback details.fbmail summary"); kp.settle(150); opened = kp.ev(mt); kp.page.click("#feedback details.fbmail summary"); kp.settle(150)
    check("377 C feedback tray: closed when the Key opens, summary 'Send feedback (GitHub or email)', and while closed no feedback link, line, address or notice is shown", closed is not None and not closed["open"] and closed["summary"] == "Send feedback (GitHub or email)" and (closed["links"], closed["suffix"], closed["line"], closed["addr"], closed["notice"]) == (0, 0, 0, 0, 0), str(closed))
    check("377 C feedback tray: one tap shows all four links, both '(GitHub account required)', the public-issue line, and the address with its privacy notice, every one inside the tray", opened is not None and opened["open"] and opened["inside"] and (opened["links"], opened["suffix"], opened["line"], opened["addr"], opened["notice"]) == (4, 2, 1, 1, 1), str(opened))
    mk = "(() => { const s = document.querySelector('#keypanel li.kmade summary'); return getComputedStyle(s, '::before').content; })()"
    shut = kp.ev(mk); kp.page.click("#keypanel li.kmade summary"); kp.settle(150); opened = kp.ev(mk); kp.page.click("#keypanel li.kmade summary"); kp.settle(150)
    check("Key legend: the closed tray shows a right-pointing marker, the open one a down-pointing marker, and a second tap closes it again", shut == '"▸"' and opened == '"▾"' and not kp.ev("document.querySelector('#keypanel li.kmade details').open"), str((shut, opened)))
    xr = kp.ev("""(() => {
      const li = [...document.querySelectorAll('#keylist li.kxrow')], l = li[0], px = (cv, x, y) => { const r = cv.width / parseFloat(cv.style.width); return [...cv.getContext('2d').getImageData(Math.round(x * r), Math.round(y * r), 1, 1).data]; };
      if (li.length !== 1) return { n: li.length };
      const cs = [...l.querySelectorAll('canvas')], a = cs[0], b = cs[1], row = l.getBoundingClientRect(), tray = document.querySelector('#keylist li.kmade');
      return { n: 1, beforeTray: !!(tray && (l.compareDocumentPosition(tray) & 4)), text: l.textContent, canvases: cs.length, hidden: cs.every((c) => c.getAttribute('aria-hidden') === 'true'), inside: cs.every((c) => { const q = c.getBoundingClientRect(); return q.left >= row.left - 1 && q.right <= row.right + 1 && q.top >= row.top - 1 && q.bottom <= row.bottom + 1; }),
        blue: px(a, 14, 9), gold: px(a, 14, 19), solid: px(b, 5, 9), dashOn: px(b, 5, 19), dashGap: px(b, 10, 19), solidGap: px(b, 10, 9), aGap: px(a, 10, 9), aGap2: px(a, 10, 19), empty: px(a, 14, 2) };
    })()""")
    check("Key lines row (QA finding 2): one row above the tray, the exact 11 words, two drawn markers inside the row and hidden from assistive tech", xr.get("n") == 1 and xr["text"] == "Blue line: rests on. Gold line: used by. Dashed: proof only." and len(xr["text"].split()) <= 12 and xr["canvases"] == 2 and xr["hidden"] and xr["inside"] and xr["beforeTray"], str(xr))
    def cos2(a, b): import math; a = a[:3]; return sum(x * y for x, y in zip(a, b)) / (math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)))
    check("Key lines row: the first marker draws a solid blue line over a solid gold line in the sky's two colours; nothing between them", xr.get("n") == 1 and xr["blue"][3] >= 200 and cos2(xr["blue"], [0x7a, 0xa2, 0xff]) > 0.995 and xr["gold"][3] >= 200 and cos2(xr["gold"], [0xff, 0xd1, 0x66]) > 0.995 and xr["empty"][3] == 0 and xr["aGap"][3] >= 200 and xr["aGap2"][3] >= 200, str(xr))
    check("Key lines row: the second marker draws a solid grey line over a dashed grey one (the dashed one has a gap where the solid one does not)", xr.get("n") == 1 and xr["solid"][3] >= 200 and xr["solidGap"][3] >= 200 and xr["dashOn"][3] >= 200 and xr["dashGap"][3] <= 40 and all(abs(p - q) <= 12 for k in ("solid", "dashOn") for p, q in zip(xr[k][:3], [185, 191, 208])), str(xr))
    pix = kp.ev("""(() => {
      const rows = [...document.querySelectorAll('#keylist li.krow')], px = (cv, x, y) => { const r = cv.width / parseFloat(cv.style.width); return [...cv.getContext('2d').getImageData(Math.round(x * r), Math.round(y * r), 1, 1).data]; };
      const w = (cv) => parseFloat(cv.style.width), cs = (i) => [...rows[i].querySelectorAll('canvas')];
      const kind = cs(0).map((c) => px(c, w(c) / 2, w(c) / 2)), dim = cs(1)[0], big = cs(1)[1], fill = cs(2)[0], ring = cs(2)[1], read = cs(3)[0], spike = cs(4)[0], cloud = cs(5)[0];
      return { kind, dim: px(dim, w(dim) / 2, w(dim) / 2), dimW: w(dim), big: px(big, w(big) / 2, w(big) / 2), bigW: w(big), fill: px(fill, 12, 12), ringHole: px(ring, 12, 12), ringBand: px(ring, 12 + 0.62 * 12, 12), read: px(read, 13, 13), tip: px(spike, 14, 14 - 6), corner: px(spike, 3, 3), cloudMid: px(cloud, 14, 14), cloudEdge: px(cloud, 14, 2), cloudCorner: px(cloud, 1, 1) };
    })()""")
    HEX = ["#ffd166", "#7aa2ff", "#5eead4", "#c4a1ff", "#b9bfd0"]
    def cosine(a, b): import math; return sum(x * y for x, y in zip(a, b)) / (math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)))
    kind_ok = len(pix["kind"]) == 5 and all(pix["kind"][i][3] >= 180 and cosine(pix["kind"][i][:3], [int(HEX[i][j:j + 2], 16) for j in (1, 3, 5)]) > 0.995 for i in range(5))
    check("Key legend: the five colour markers are the five kind colours of the sky, in order", kind_ok, str(pix["kind"]))
    check("Key legend: a filled marker is solid at its centre, a ring marker is hollow at its centre and solid on its band; a read marker has a white centre", pix["fill"][3] >= 240 and pix["ringHole"][3] <= 20 and pix["ringBand"][3] >= 200 and min(pix["read"][:3]) >= 235 and pix["read"][3] >= 240, str((pix["fill"], pix["ringHole"], pix["ringBand"], pix["read"])))
    check("Key legend: the 'bigger, brighter' pair is a small dim marker and a large bright one", pix["dimW"] < pix["bigW"] and pix["dim"][3] < pix["big"][3] and pix["dim"][3] > 0, str((pix["dimW"], pix["bigW"], pix["dim"], pix["big"])))
    check("Key legend: the four-ray marker has a warm white tip on its axis and nothing in its corner; the cloud is dense in the middle, fading, and nothing in its corner", pix["tip"][3] >= 200 and pix["tip"][0] >= 240 and min(pix["tip"][:3]) >= 200 and pix["corner"][3] == 0 and pix["cloudMid"][3] > pix["cloudEdge"][3] > 0 and pix["cloudCorner"][3] == 0, str((pix["tip"], pix["corner"], pix["cloudMid"], pix["cloudEdge"], pix["cloudCorner"])))
    src = kp.ev("[...document.scripts].map((s) => s.textContent).join('\\n')")
    import re
    def nums(x): return [float(n) for n in re.findall(r"\d+(?:\.\d+)?", x)]
    sh_disc = re.search(r"vKind < 0\.5\) a = (.*?);", src); sh_ring = re.search(r"vKind < 1\.5\) a = (.*?);", src); sh_sun = re.search(r"else \{ a = (.*?); \}", src); sh_read = re.search(r"float w = (smoothstep\(.*?\));", src)
    js = re.search(r"const a = kind === 0 \? (.*?) : kind === 1 \? (.*?) : (.*?);", src); js_read = re.search(r"const w = (smooth\(.*?\));", src[src.find("function legendPoint"):])
    parity = all([sh_disc, sh_ring, sh_sun, sh_read, js, js_read]) and nums(sh_disc.group(1)) == nums(js.group(1)) and nums(sh_ring.group(1)) == nums(js.group(2)) and nums(sh_sun.group(1)) == nums(js.group(3)) and nums(sh_read.group(1)) == nums(js_read.group(1))
    check("Key legend: the legend's marker formulas carry the same numbers, in the same order, as the sky's point shader (disc, ring, sun, white centre), so a marker is the one the sky draws", parity, str([m.group(0)[:60] if m else None for m in (sh_disc, sh_ring, sh_sun, sh_read, js, js_read)]))
    more = kp.ev("""(() => {
      const rows = [...document.querySelectorAll('#keylist li.krow')], px = (cv, x, y) => { const r = cv.width / parseFloat(cv.style.width); return [...cv.getContext('2d').getImageData(Math.round(x * r), Math.round(y * r), 1, 1).data]; };
      const place = rows[6].querySelector('canvas'), sp = rows[3].querySelector('svg'), sb = sp ? sp.getBoundingClientRect() : { width: 0, height: 0 };
      const marks = [...document.querySelectorAll('#keylist li.krow canvas, #keylist li.krow svg')];
      const sum = document.querySelector('#keylist li.kmade summary').getBoundingClientRect();
      return { centre: px(place, 14, 14), dot: px(place, 14 + 10 * Math.cos(-0.6), 14 + 10 * Math.sin(-0.6)), off: px(place, 2, 26), sparkle: [sb.width, sb.height], hidden: marks.every((m) => m.getAttribute('aria-hidden') === 'true' && !m.getAttribute('role') && !m.getAttribute('aria-label')), n: marks.length, tap: sum.height };
    })()""")
    check("Key legend: the placement drawing has a white centre point and a yellow point on its ray, and is empty in the corner (a blank canvas fails)", min(more["centre"]) >= 230 and more["centre"][3] == 255 and more["dot"][3] == 255 and abs(more["dot"][0] - 255) <= 8 and abs(more["dot"][1] - 209) <= 8 and abs(more["dot"][2] - 102) <= 8 and more["off"][3] == 0, str(more))
    check("Key legend: the sparkle in the white-point row is drawn (a size above zero)", more["sparkle"][0] >= 10 and more["sparkle"][1] >= 10, str(more["sparkle"]))
    check("Key legend: every drawn marker is hidden from a screen reader (aria-hidden, no role, no label), so each row is read once, as its words", more["n"] >= 12 and more["hidden"], str(more))
    check("Key legend: the 'How this sky was made' summary is a tap target of at least 40 px high", more["tap"] >= 40, str(more["tap"]))
    kp.page.click("#keyclose"); kp.settle(200)
    check("Key legend: one tap on Close closes the Key at 390 x 800", kp.ev("!document.getElementById('keypanel').classList.contains('on')"), "")
    p.browser.close()

print(f"\n{ran} checks, {len(fails)} failed" if fails else f"\nall {ran} passed"); sys.exit(1 if fails else 0)
