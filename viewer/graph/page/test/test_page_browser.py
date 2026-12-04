#!/usr/bin/env python3
"""Browser cases of the Graph page layer: real Chromium (the bundled headless shell), the assembled page served
locally with the graph page's Content-Security-Policy header (spec R8):
  default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self';
  font-src 'self'; form-action 'none'

Run:  ~/.engram/venv/bin/python3 viewer/graph/page/test/test_page_browser.py [--engine double|real|both] [--only TEXT]
Browser: by default the bundled headless shell under ~/.cache/ms-playwright (as before). If the environment variable
RH_PLAYWRIGHT_CHANNEL is set to a Playwright channel name (for example `chrome`), the browser of that channel installed on the
machine is launched instead and the headless shell is not looked for. `--check-browser-choice` runs the choice's own five checks.

Every case runs on the ENGINE TEST DOUBLE (test/double_engine.js, written to INTERFACE.md); cases marked REAL also run on
the real engine (viewer/graph/engine/), which is where pinch, camera and layout are decided. Exit 0 only if every
case that ran passed. Nothing is written outside a temporary directory.
"""
import glob, http.server, json, os, sys, tempfile, threading, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import assemble  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

CSP = ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; "
       "img-src 'self'; font-src 'self'; form-action 'none'")
SHELL = glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell"))


def browser_launch(env, shell):
    """The keyword arguments of `chromium.launch` for this machine, or None when there is no browser to launch: with RH_PLAYWRIGHT_CHANNEL set
    (not empty) the named channel, otherwise the first bundled headless shell exactly as before, otherwise None."""
    channel = env.get("RH_PLAYWRIGHT_CHANNEL", "")
    if channel:
        return {"channel": channel, "args": ["--no-sandbox"]}
    if shell:
        return {"executable_path": shell[0], "args": ["--no-sandbox"]}
    return None


def check_browser_choice():
    shell = ["/x/first-headless-shell", "/x/second-headless-shell"]
    first = {"executable_path": "/x/first-headless-shell", "args": ["--no-sandbox"]}
    chrome = {"channel": "chrome", "args": ["--no-sandbox"]}
    got = [browser_launch({}, shell), browser_launch({}, []), browser_launch({"RH_PLAYWRIGHT_CHANNEL": ""}, shell), browser_launch({"RH_PLAYWRIGHT_CHANNEL": "chrome"}, []),
           browser_launch({"RH_PLAYWRIGHT_CHANNEL": "chrome"}, shell)]
    want = [first, None, first, chrome, chrome]
    print("browser choice: " + ("PASS" if got == want else "FAIL " + repr(got)))
    return 0 if got == want else 1


HOSTILE = ["<img src=x onerror=alert(1)>", "</script><script>alert(1)</script>", "javascript:alert(1)", '" onmouseover="x',
           "a b", "x" * 10000]
LONG_CLAIMS = {"a1", "a3", "a1-a", "b1", "c1", "a1-a-1"}
ALL_IDS = ["goal-chain", "inputs", "bounds", "a1", "a2", "a3", "a4", "topg", "a6", "a1-a", "a1-b", "a1-c", "a1-d", "a1-a-1", "a1-a-2",
           "a1-a-1-x", "b1", "b2", "b3", "b1-a", "b1-b", "c1", "linkn"]


class Handler(http.server.SimpleHTTPRequestHandler):
    blocked = set()
    garbage = set()     # paths answered 200 with a body that is not JSON
    delay = {}          # path -> threading.Event: the response waits until the event is set (at most 15 s)
    status = {}         # path -> int: after any delay, the response is that error status (a slow-then-failing step file)
    seen = []

    def __init__(self, *a, **k):
        super().__init__(*a, directory=self.root, **k)

    def do_GET(self):
        Handler.seen.append(self.path)
        path = self.path.split("?")[0]
        if path in Handler.delay:
            Handler.delay[path].wait(15)
        if path in Handler.status:
            self.send_error(Handler.status[path])
            return
        if path in Handler.blocked:
            self.send_error(404)
            return
        if path in Handler.garbage:
            body = b"this is not json"
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def end_headers(self):
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *a):
        pass


class Served:
    def __init__(self, root):
        self.srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), type("H", (Handler,), {"root": root}))
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.base = "http://127.0.0.1:%d/" % self.srv.server_address[1]

    def stop(self):
        self.srv.shutdown()


class Pg:
    """A page with its console, errors and dialogs collected; ev() evaluates through DevTools (Playwright's own evaluate
    compiles strings with eval, which this CSP rightly blocks)."""

    def __init__(self, browser, url, width=1024, height=800, js=True, mobile=False, init=None):
        self.ctx = browser.new_context(viewport={"width": width, "height": height}, java_script_enabled=js,
                                       is_mobile=mobile, has_touch=mobile, device_scale_factor=1)
        if init:
            self.ctx.add_init_script(init)     # runs before any script of the page: a listener registered here cannot miss an early event
        self.page = self.ctx.new_page()
        self.console, self.dialogs = [], []
        self.page.on("console", lambda m: self.console.append((m.type, m.text)))
        self.page.on("pageerror", lambda e: self.console.append(("pageerror", str(e))))
        self.page.on("dialog", lambda d: (self.dialogs.append(d.message), d.dismiss()))
        self.cdp = self.ctx.new_cdp_session(self.page) if js else None
        self.page.goto(url)

    def ev(self, expr):
        r = self.cdp.send("Runtime.evaluate", {"expression": expr, "returnByValue": True, "awaitPromise": True})
        if "exceptionDetails" in r:
            raise AssertionError("page threw: " + json.dumps(r["exceptionDetails"])[:400])
        return r["result"].get("value")

    def wait(self, expr, timeout=6000):
        """Poll an expression through DevTools until it is truthy (page.wait_for_function would eval under the CSP)."""
        waited = 0
        while waited <= timeout:
            if self.ev("!!(" + expr + ")"):
                return self
            self.page.wait_for_timeout(50)
            waited += 50
        raise AssertionError("timed out waiting for: " + expr[:120])

    def settled(self, timeout=8000):
        return self.wait("document.getElementById('graph-cards').hidden === true || !document.getElementById('graph-layer')", timeout)

    def csp_clean(self):
        bad = [c for c in self.console if "Content Security Policy" in c[1] or c[0] == "pageerror"]
        assert not bad, bad
        assert not self.dialogs, self.dialogs

    def close(self):
        self.ctx.close()


RESULTS = []


def case(name, fn, *a):
    try:
        fn(*a)
        RESULTS.append((name, True, ""))
        print("PASS " + name)
    except Exception as e:  # noqa: BLE001
        RESULTS.append((name, False, repr(e)[:600]))
        print("FAIL " + name + ": " + repr(e)[:600])


def tap(pg, node_id):
    """A tap on a card's face: pointerdown, pointerup and click, dispatched at its centre (works for the double, which
    listens for click, and for the real engine, which listens for pointer events)."""
    pg.ev("""(() => { const f = document.querySelector('[data-node="%s"] .face') || document.querySelector('[data-node="%s"]');
      const r = f.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + Math.min(r.height / 2, 30);
      const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0 };
      f.dispatchEvent(new PointerEvent('pointerdown', o)); f.dispatchEvent(new PointerEvent('pointerup', o)); f.dispatchEvent(new MouseEvent('click', o)); })()""" % (node_id, node_id))


def sheet_open(pg):
    return pg.ev("!document.getElementById('graph-sheet').hidden")


def shown_id(pg):
    return pg.ev("(() => { const a = document.getElementById('graph-sheet-body').querySelector('article'); return a ? a.id : null; })()")


def wait_sheet(pg, want):
    pg.wait("(!document.getElementById('graph-sheet').hidden) === %s" % ("true" if want else "false"), 5000)


def at_hash(pg, h):
    pg.ev("location.hash = %s" % json.dumps(h))


# ---------------------------------------------------------------------------------------------------------------- cases

def c_first_frame(b, S, mobile):
    pg = Pg(b, S.base + "graph/index.html", 390 if mobile else 1024, 844 if mobile else 800, mobile=mobile).settled()
    assert pg.ev("!document.getElementById('graph-layer').hidden")
    assert pg.ev("document.getElementById('graph-cards').hidden") and pg.ev("document.getElementById('graph-fallback').hidden")
    assert pg.ev("document.querySelectorAll('#graph .face').length") == 3
    assert pg.ev("document.getElementById('graph-sheet').hidden"), "no sheet on load"
    assert pg.ev("document.querySelector('#graph-sheet-body').childElementCount") == 0, "the key is closed on load"
    foot = pg.ev("document.querySelector('[data-node=\"goal-chain\"] .face-foot').textContent")
    assert foot == "6 parts", foot
    assert pg.ev("document.querySelector('[data-node=\"goal-chain\"] .face-role').textContent") == "Theorem"
    assert pg.ev("document.body.innerText.includes('undefined')") is False
    assert pg.ev("document.querySelector('meta[name=viewport]').content") == "width=device-width, initial-scale=1"
    pg.csp_clean()
    pg.close()


def c_role_less(b, S):
    pg = Pg(b, S.base + "graph/index.html#topg").settled()
    pg.wait("document.querySelector('#graph-sheet-body article')", 5000)
    assert shown_id(pg) == "topg"
    assert pg.ev("document.querySelectorAll('[data-node=\"topg\"] .face-role').length") == 0, "no role element on a role-less face"
    assert pg.ev("document.querySelector('[data-node=\"topg\"] .face-title').textContent") == "Title of step topg"
    assert pg.ev("document.querySelector('[data-node=\"topg\"] .face').children.length") == 1, "title only (no foot: a leaf)"
    items = pg.ev("[...document.querySelectorAll('#graph-crumbs li')].map(li => li.textContent)")
    assert items == ["Theorem" + "Title of step goal-chain", "Title of step topg"], items
    assert pg.ev("document.querySelectorAll('#graph-crumbs li:last-child .crumb-role').length") == 0
    # a step WITH a role shows it, in the face and in the breadcrumb
    at_hash(pg, "a1")
    pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a1'", 5000)
    assert pg.ev("document.querySelector('[data-node=\"a1\"] .face-role').textContent") == "Theorem"  # a1 is a theorem in the fixture
    assert pg.ev("document.querySelector('#graph-crumbs li:last-child .crumb-role').textContent") == "Theorem"
    pg.csp_clean()
    pg.close()


def c_sheet_r2(b, S):
    pg = Pg(b, S.base + "graph/index.html").settled()
    before = pg.ev("document.getElementById('graph-cards').outerHTML")
    assert len(before) > 1000
    tap(pg, "goal-chain")
    wait_sheet(pg, True)
    assert shown_id(pg) == "goal-chain"
    assert pg.ev("document.getElementById('goal-chain').parentElement === document.getElementById('graph-sheet-body')"), "moved in by appendChild"
    assert pg.ev("document.getElementById('graph-sheet-body').querySelectorAll('details[open]').length") == 0, "every details closed"
    assert pg.ev("document.querySelector('#graph-sheet-body .sheet-status').previousElementSibling.classList.contains('claim')"), "status line follows the claim"
    st = pg.ev("document.querySelector('#graph-sheet-body .sheet-status').textContent")
    assert st == "Statement read · Proof: not read yet.", st
    assert pg.ev("document.querySelector('#graph-sheet-body .claim').offsetHeight") > 0, "the claim is visible"
    assert pg.ev("document.querySelector('#graph-sheet').classList.contains('graph-sheet')")
    pg.page.click("#graph-sheet-close")
    wait_sheet(pg, False)
    after = pg.ev("document.getElementById('graph-cards').outerHTML")
    assert after == before, "the List markup is byte-equal after close"
    assert pg.ev("document.getElementById('goal-chain').closest('li') !== null")
    # a card whose details was OPEN in the list (a1, nested in goal-chain's parts): reached by taps (not by a fragment
    # navigation: Chromium itself opens the ancestor <details> of a #fragment target before any script runs).
    tap(pg, "goal-chain")
    wait_sheet(pg, True)
    pg.page.click("#graph-sheet-tools .sheet-tool")          # Open its parts: closes the sheet, opens the step
    wait_sheet(pg, False)
    pg.wait("document.querySelector('[data-node=\"a1\"]')")
    tap(pg, "a1")
    wait_sheet(pg, True)
    assert shown_id(pg) == "a1"
    assert pg.ev("document.querySelectorAll('#graph-sheet-body details[open]').length") == 0
    pg.page.click("#graph-sheet-close")
    wait_sheet(pg, False)
    assert pg.ev("document.getElementById('graph-cards').outerHTML") == before, "restored, the open details included"
    pg.csp_clean()
    pg.close()


def c_about_key(b, S):
    pg = Pg(b, S.base + "graph/index.html").settled()
    before = pg.ev("document.getElementById('graph-cards').outerHTML")
    assert pg.ev("document.getElementById('graph-sheet').hidden")
    pg.page.click("#graph-key")
    wait_sheet(pg, True)
    assert pg.ev("document.querySelectorAll('#graph-sheet-body .key-content li').length") == 6, "3 kinds + 3 states, generated"
    assert pg.ev("document.querySelectorAll('#graph-sheet-body .key-content h2').length") == 2
    assert pg.ev("[...document.querySelectorAll('#graph-sheet-body .key-content li')].map(l => l.textContent)[0]") == "Theorem: a result the Lean code proves"
    pg.page.click("#graph-key")          # a second tap on Key closes it
    wait_sheet(pg, False)
    assert pg.ev("document.getElementById('graph-sheet-body').childElementCount") == 0
    pg.page.click("#graph-about-open")
    wait_sheet(pg, True)
    assert pg.ev("document.getElementById('graph-about').parentElement === document.getElementById('graph-sheet-body')")
    assert pg.ev("document.querySelectorAll('#graph-sheet-body details[open]').length") == 0
    pg.page.click("#graph-sheet-close")
    wait_sheet(pg, False)
    assert pg.ev("document.getElementById('graph-cards').outerHTML") == before
    pg.csp_clean()
    pg.close()


def tap_blank_map(pg):
    """A tap on a spot of the map that holds no box (the tray keeps its card: a blank tap is no close route any more)."""
    return pg.ev("""(() => { const s = document.getElementById('graph'); const r = s.getBoundingClientRect();
        for (let y = r.top + 6; y < r.bottom; y += 14) for (let x = r.left + 6; x < r.right; x += 14) {
          const e = document.elementFromPoint(x, y);
          if (e && e.closest('.ge-stage') && !e.closest('[data-node]')) { const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0 };
            e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)); e.dispatchEvent(new MouseEvent('click', o)); return true; } }
        return false; })()""")


CLOSE_DRIVERS = {
    "close-button": lambda pg: pg.page.click("#graph-sheet-close"),
    "escape": lambda pg: pg.page.keyboard.press("Escape"),
    "open-card": lambda pg: tap(pg, "inputs"),
    # alternate the target: setting the same fragment twice fires no hashchange
    "deep-link": lambda pg: at_hash(pg, "inputs" if pg.ev("location.hash") == "#bounds" else "bounds"),
    "toolbar-show-all": lambda pg: pg.page.click("#graph-show-all"),
    "toolbar-key": lambda pg: pg.page.click("#graph-key"),
    "toolbar-about": lambda pg: pg.page.click("#graph-about-open"),
    "open-parts": lambda pg: pg.page.click("#graph-sheet-tools .sheet-tool"),
}
CANCEL = "document.addEventListener('sheetclose', window.__cancel = (e) => e.preventDefault(), true)"
UNCANCEL = "document.removeEventListener('sheetclose', window.__cancel, true)"


def start_subject(pg, subject):
    """Open the thing under test; return the id of its moved root."""
    if subject == "card":
        tap(pg, "goal-chain")
        wait_sheet(pg, True)
        return "goal-chain"
    pg.page.click("#graph-about-open")
    wait_sheet(pg, True)
    return "graph-about"


def c_close_routes(b, S, engine, subject):
    """For EACH route in the module's own CLOSE_ROUTES, on a card and on the About block: a cancelling sheetclose listener on the
    moved root keeps the sheet open and moves nothing; with no listener the route closes (or replaces) it and the root returns home."""
    pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
    routes = pg.ev("import('./page/app.js').then(m => [...m.CLOSE_ROUTES])")
    assert sorted(routes) == sorted(CLOSE_DRIVERS), ("the driver table is generated from CLOSE_ROUTES; missing/extra:", set(routes) ^ set(CLOSE_DRIVERS))
    before = pg.ev("document.getElementById('graph-cards').outerHTML")
    ran = []
    for name in routes:
        if subject == "about" and name == "open-parts":
            continue        # the About block has no parts to open
        root = start_subject(pg, subject)
        pg.ev(CANCEL)
        fired = CLOSE_DRIVERS[name](pg)
        assert fired is not False, name + ": the driver found nothing to press (a vacuous pass otherwise)"
        pg.page.wait_for_timeout(250)
        assert sheet_open(pg), name + ": a cancelling listener keeps the sheet open"
        assert pg.ev("document.getElementById(%s).parentElement === document.getElementById('graph-sheet-body')" % json.dumps(root)), name + ": nothing moved"
        assert pg.ev("document.getElementById('graph-sheet-body').childElementCount") == 1, name + ": the body's single child is the moved root"
        pg.ev(UNCANCEL)
        CLOSE_DRIVERS[name](pg)
        pg.page.wait_for_timeout(250)
        if name in ("toolbar-key", "toolbar-about"):
            # these REPLACE the sheet's content (or toggle About off): the root is home when it is not what is shown
            if name == "toolbar-about" and subject == "about":
                assert not sheet_open(pg), name
            else:
                assert pg.ev("document.getElementById(%s).closest('#graph-cards') !== null" % json.dumps(root)), name + ": root home"
                pg.page.click("#graph-sheet-close")
        elif name == "open-card":
            assert shown_id(pg) == "inputs", "opening another card replaced it"
            pg.page.click("#graph-sheet-close")
        elif name == "deep-link":
            pg.wait("document.querySelector('#graph-sheet-body article')?.id === location.hash.slice(1)", 5000)
            pg.page.click("#graph-sheet-close")
        elif name == "open-parts":
            assert not sheet_open(pg), name
        else:
            assert not sheet_open(pg), name + ": with no listener the route closes"
        wait_sheet(pg, False)
        assert pg.ev("document.getElementById('graph-cards').outerHTML") == before, name + ": every root is home, markup byte-equal"
        pg.ev("location.hash = ''")
        ran.append(name)
    assert len(ran) >= len(routes) - 1
    pg.csp_clean()
    pg.close()


def c_close_request(b, S):
    pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
    before = pg.ev("document.getElementById('graph-cards').outerHTML")
    tap(pg, "goal-chain")
    wait_sheet(pg, True)
    pg.ev(CANCEL)
    pg.ev("document.getElementById('goal-chain').dispatchEvent(new CustomEvent('sheetcloserequest', {bubbles: true}))")
    pg.page.wait_for_timeout(200)
    assert sheet_open(pg), "the request runs the same close function, which a cancelling listener still stops"
    pg.ev(UNCANCEL)
    pg.ev("document.getElementById('goal-chain').dispatchEvent(new CustomEvent('sheetcloserequest', {bubbles: true}))")
    wait_sheet(pg, False)
    assert pg.ev("document.getElementById('graph-cards').outerHTML") == before
    # the class the comment script sets is honoured and left alone by the graph code
    tap(pg, "goal-chain")
    wait_sheet(pg, True)
    pg.ev("document.getElementById('graph-sheet').classList.add('comments-editing')")
    h = pg.ev("document.getElementById('graph-sheet').getBoundingClientRect().height")
    assert abs(h - 900) < 2, "comments-editing makes the sheet full height: %s" % h
    pg.page.click("#graph-sheet-close")
    wait_sheet(pg, False)
    pg.csp_clean()
    pg.close()


def c_deep_link(b, S, engine):
    pg = Pg(b, S.base + "graph/index.html#a1-a-1-x").settled()
    pg.wait("document.querySelector('#graph-sheet-body article')", 6000)
    assert shown_id(pg) == "a1-a-1-x"
    items = pg.ev("[...document.querySelectorAll('#graph-crumbs li')].map(li => li.textContent)")
    assert len(items) == 5, items
    if engine == "double":
        log = pg.ev("document.getElementById('graph').__log")
        assert ["reveal", ["goal-chain", "a1", "a1-a", "a1-a-1", "a1-a-1-x"]] in log, log
    assert ("/graph/step/a1-a-1-x.json" in " ".join(Handler.seen)), "the step file of the id was requested"
    pg.csp_clean()
    pg.close()


def c_deep_link_refused(b, S):
    for h in ["<img src=x onerror=alert(1)>", "</script><script>alert(1)</script>", "javascript:alert(1)", '" onmouseover="x', "a b",
              "x" * 10000, "Bad Id", "../index", "%E0%A4%A", "nope-1"]:
        pg = Pg(b, S.base + "graph/index.html").settled()
        n0 = pg.ev("document.querySelectorAll('*').length")
        pg.page.goto(S.base + "graph/index.html#" + (h if "%" in h else urllib.parse.quote(h, safe="")))
        pg.wait("!document.getElementById('graph-notice').hidden", 6000)
        note = pg.ev("document.getElementById('graph-notice').textContent")
        assert note == "That address does not name a step on this map.", repr(note)
        assert pg.ev("document.getElementById('graph-sheet').hidden"), "no sheet for a refused id"
        assert pg.ev("document.getElementById('graph-notice').childElementCount") == 0
        assert pg.ev("document.querySelectorAll('*').length") == n0, "the refused id made no element: " + h[:20]
        assert pg.ev("document.getElementById('graph-fallback').hidden"), "a refused id is a notice, not the fallback"
        pg.csp_clean()
        pg.close()


def c_fallback(b, S, engine, build):
    # scripts disabled: the fallback sentence and the cards, visibly
    pg = Pg(b, S.base + "graph/index.html", js=False)
    vis = pg.page.eval_on_selector_all("#graph-fallback p, #graph-cards article", "els => els.filter(e => e.offsetParent !== null).length")
    assert vis >= 24, vis   # 2 fallback paragraphs + the 23 cards (nested ones sit in closed details: counted when shown)
    assert pg.page.is_visible("#graph-fallback")
    assert pg.page.is_visible("#graph-cards")
    assert not pg.page.is_visible("#graph-layer")
    assert pg.page.inner_text("#graph-fallback").startswith("The map did not load")
    assert pg.page.get_attribute("#graph-fallback a", "href") == "list/"
    pg.close()


def c_fallback_404(b, S):
    Handler.blocked = {"/graph/step/inputs.json"}
    try:
        pg = Pg(b, S.base + "graph/index.html")
        pg.wait("!document.getElementById('graph-layer')", 6000)
        assert pg.page.is_visible("#graph-fallback") and pg.page.is_visible("#graph-cards")
        assert pg.ev("document.querySelectorAll('#graph-cards article').length") == 23
        assert pg.ev("document.querySelector('#graph-fallback p').textContent").startswith("The map did not load")
        pg.close()
    finally:
        Handler.blocked = set()


def c_list_link(b, S):
    pg = Pg(b, S.base + "graph/index.html").settled()
    assert pg.page.get_attribute(".seg-link", "href") == "list/"
    pg.page.click(".seg-link")
    pg.page.wait_for_url("**/list/")
    assert pg.page.is_visible("#list-page")
    pg.close()


def c_phone_layout(b, S):
    pg = Pg(b, S.base + "graph/index.html", 390, 844, mobile=True).settled()
    h = pg.ev("document.querySelector('.intro').getBoundingClientRect().height")
    assert h <= 200, "the block above the graph is %s px" % h
    assert pg.ev("document.documentElement.scrollWidth") <= 390, "no horizontal page scroll"
    for sel in ["#graph-show-all", "#graph-key", ".seg-here", ".seg-link", "#graph-about-open"]:
        r = pg.ev("(() => { const r = document.querySelector('%s').getBoundingClientRect(); return [r.width, r.height]; })()" % sel)
        assert r[0] >= 44 and r[1] >= 44, (sel, r)
    assert pg.ev("document.getElementById('graph-sheet').hidden"), "key closed"
    tap(pg, "goal-chain")
    wait_sheet(pg, True)
    sh = pg.ev("document.getElementById('graph-sheet').getBoundingClientRect().height")
    assert sh <= 0.85 * 844 + 1, "the sheet is at most 85%% of the height: %s" % sh
    pg.csp_clean()
    pg.close()


def c_clamp(b, S):
    pg = Pg(b, S.base + "graph/index.html", 390, 844, mobile=True).settled()
    clamped = set()
    for i in ALL_IDS:
        at_hash(pg, i)
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === %s" % json.dumps(i), 6000)
        on = pg.ev("document.getElementById('graph-sheet-body').classList.contains('claim-clamped')")
        btn = pg.ev("[...document.querySelectorAll('#graph-sheet-tools .sheet-tool')].some(x => x.textContent === 'Show the whole claim')")
        if on and btn:
            clamped.add(i)
            lines = pg.ev("(() => { const c = document.querySelector('#graph-sheet-body .claim'); return Math.round(c.clientHeight / parseFloat(getComputedStyle(c).lineHeight)); })()")
            assert lines <= 10, lines
        assert on == btn, i
    assert clamped == LONG_CLAIMS, sorted(clamped ^ LONG_CLAIMS)
    # 'Show the whole claim' then 'Show less'
    at_hash(pg, "a3")
    pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a3'", 6000)
    pg.page.click("text=Show the whole claim")
    assert pg.ev("document.getElementById('graph-sheet-body').classList.contains('claim-clamped')") is False
    assert pg.ev("[...document.querySelectorAll('#graph-sheet-tools .sheet-tool')].some(x => x.textContent === 'Show less')")
    pg.close()


# ---------------------------------------------------------------------------------------- after a fallback, nothing acts (B1)

def snapshot(pg):
    return pg.ev("""({cards: document.getElementById('graph-cards').outerHTML,
        n: document.querySelectorAll('#graph-cards article').length,
        fb: document.getElementById('graph-fallback').outerHTML,
        gone: document.getElementById('graph-layer') === null})""")


def errors_of(pg):
    return [c for c in pg.console if c[0] in ("error", "pageerror")]


def c_dead_after_fallback(b, S, engine):
    """Force a fallback AFTER setup (a non-JSON step file reached by a deep link), then try every way the page used to
    still act: a hash change to a valid id, a click on an in-article premise link, the keys the page handles. Every card
    stays exactly where the fallback left it."""
    Handler.garbage = {"/graph/step/a1.json"}
    try:
        pg = Pg(b, S.base + "graph/index.html").settled()
        at_hash(pg, "a1")
        pg.wait("!document.getElementById('graph-layer')", 6000)
        pg.page.wait_for_timeout(300)
        before = snapshot(pg)
        assert before["n"] == 23 and before["gone"], before["n"]
        assert pg.page.is_visible("#graph-fallback") and pg.page.is_visible("#graph-cards")
        at_hash(pg, "inputs")                                           # (i) a valid id in the address
        pg.page.wait_for_timeout(500)
        assert snapshot(pg) == before, "a hash change moved or changed something after the fallback"
        pg.ev("document.querySelector('#graph-cards a[href=\"#bounds\"]').click()")      # (ii) an in-article premise link
        pg.page.wait_for_timeout(500)
        assert snapshot(pg) == before, "a premise link click moved or changed something after the fallback"
        for k in ("Escape", "Tab", "Enter", "Space", "ArrowLeft", "ArrowRight", "+", "-", "0", "f"):       # (iii) keys
            pg.page.keyboard.press(k)
        pg.page.wait_for_timeout(300)
        assert snapshot(pg) == before, "a key press moved or changed something after the fallback"
        assert pg.ev("document.querySelectorAll('#graph-cards article').length") == 23
        assert not errors_of(pg), errors_of(pg)
        pg.csp_clean()
        pg.close()
    finally:
        Handler.garbage = set()


def c_dead_inflight(b, S, engine):
    """A step load in flight when the fallback happens resolves afterwards: it must not move anything."""
    gate = threading.Event()
    Handler.garbage = {"/graph/step/a1.json"}
    Handler.delay = {"/graph/step/a2.json": gate}
    try:
        pg = Pg(b, S.base + "graph/index.html").settled()
        at_hash(pg, "a2")                                               # in flight: the response is held
        waited = 0
        while "/graph/step/a2.json" not in Handler.seen and waited < 5000:
            pg.page.wait_for_timeout(50)
            waited += 50
        assert "/graph/step/a2.json" in Handler.seen, "the held request never arrived"
        at_hash(pg, "a1")                                               # the fallback, by another path
        pg.wait("!document.getElementById('graph-layer')", 6000)
        before = snapshot(pg)
        assert before["n"] == 23
        gate.set()                                                      # now the held load resolves
        pg.page.wait_for_timeout(700)
        assert snapshot(pg) == before, "a step load that resolved after the fallback moved or changed something"
        assert pg.ev("document.querySelectorAll('#graph-cards article').length") == 23
        assert not errors_of(pg), errors_of(pg)
        pg.close()
    finally:
        gate.set()
        Handler.garbage = set()
        Handler.delay = {}


# ------------------------------------------------------------------------------- ONE navigation ticket (the latest route wins)

def hold_step(step_id, status=None):
    """The server holds ONE step file until the returned event is set; with a status, it then answers that error."""
    gate = threading.Event()
    path = "/graph/step/%s.json" % step_id
    Handler.delay[path] = gate
    if status is not None:
        Handler.status[path] = status
    Handler.seen.clear()
    return gate, path


def held_arrived(pg, path):
    waited = 0
    while path not in Handler.seen and waited < 5000:
        pg.page.wait_for_timeout(50)
        waited += 50
    assert path in Handler.seen, "the held request never arrived: " + path


def nav_page(b, S, prep=True):
    """A settled page. The page's own start fetches the three top step files, so a tap on a top card is served from the cache and has no
    load in flight. With prep, the address #a1 is followed first: that opens a1's sheet (card C) and puts its siblings a2 and a3 on the
    map with their step files NOT yet fetched, which is what a slow tap needs."""
    pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
    if prep:
        at_hash(pg, "a1")
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a1'", 6000)
    return pg


def carry_notes(index):
    """index_edit: the two words that make a map one that carries notes (the live fixture has neither; none of its steps carries a note)."""
    index["strings"]["note_label"] = "Note label (synthetic)"
    index["strings"]["note_source"] = "Note source {source} {commit} (synthetic)"


def nav_clear():
    Handler.delay = {}
    Handler.status = {}


def click_by_id(pg, i):
    pg.ev("document.getElementById(%s).click()" % json.dumps(i))


def c_nav_r1(b, S, engine):
    """R1: tap A (slow, then a 500), then tap B (fast): B's sheet is open, no notice, no fallback, also after A answers."""
    gate = threading.Event()   # the hold is placed AFTER the page settles (the page's own start reads step files); set in finally
    try:
        pg = nav_page(b, S)
        gate, path = hold_step("a2", 500)
        tap(pg, "a2")
        held_arrived(pg, path)
        tap(pg, "a3")
        wait_sheet(pg, True)
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a3'", 5000)
        gate.set()
        pg.page.wait_for_timeout(700)
        assert shown_id(pg) == "a3" and sheet_open(pg), "B's sheet is the open one"
        assert notice_text(pg) is None, "no notice for a card the reader left: %r" % notice_text(pg)
        assert pg.ev("!!document.getElementById('graph-layer')") and pg.ev("document.getElementById('graph-fallback').hidden"), "no fallback"
        pg.csp_clean()
        pg.close()
    finally:
        gate.set()
        nav_clear()


def c_nav_r2(b, S, engine, how):
    """R2: tap A (slow), then Escape (or the close button): when A resolves the sheet stays closed."""
    gate = threading.Event()   # the hold is placed AFTER the page settles (the page's own start reads step files); set in finally
    try:
        pg = nav_page(b, S)
        gate, path = hold_step("a2")
        tap(pg, "a2")
        held_arrived(pg, path)
        if how == "escape":
            pg.page.keyboard.press("Escape")
        else:
            click_by_id(pg, "graph-sheet-close")
        gate.set()
        pg.page.wait_for_timeout(700)
        assert not sheet_open(pg), "the close was undone by the load that resolved after it (%s)" % how
        assert shown_id(pg) is None
        pg.csp_clean()
        pg.close()
    finally:
        gate.set()
        nav_clear()


def c_nav_r3(b, S, engine):
    """R3: tap A (slow), then the toolbar key: when A resolves the key panel is still the one shown."""
    gate = threading.Event()   # the hold is placed AFTER the page settles (the page's own start reads step files); set in finally
    try:
        pg = nav_page(b, S)
        gate, path = hold_step("a2")
        tap(pg, "a2")
        held_arrived(pg, path)
        click_by_id(pg, "graph-key")
        wait_sheet(pg, True)
        assert pg.ev("document.querySelector('#graph-sheet-body .key-content') !== null")
        gate.set()
        pg.page.wait_for_timeout(700)
        assert pg.ev("document.querySelector('#graph-sheet-body .key-content') !== null"), "the key panel was replaced by the late card"
        assert shown_id(pg) is None
        pg.csp_clean()
        pg.close()
    finally:
        gate.set()
        nav_clear()


def c_nav_r4(b, S, engine):
    """R4: deep link #A (slow) then #B (fast): the page ends on B (the sheet shows B; the address is #B)."""
    gate = threading.Event()   # the hold is placed AFTER the page settles (the page's own start reads step files); set in finally
    try:
        pg = nav_page(b, S, False)
        gate, path = hold_step("a1")
        at_hash(pg, "a1")
        held_arrived(pg, path)
        at_hash(pg, "a2")
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a2'", 6000)
        gate.set()
        pg.page.wait_for_timeout(900)
        assert shown_id(pg) == "a2", "the page ended on %r, not on the later address" % shown_id(pg)
        assert pg.ev("location.hash") == "#a2"
        pg.csp_clean()
        pg.close()
    finally:
        gate.set()
        nav_clear()


def c_nav_r5(b, S, engine):
    """R5: card C open; tap A (slow); an in-sheet close request: when A resolves the sheet stays closed."""
    gate = threading.Event()   # the hold is placed AFTER the page settles (the page's own start reads step files); set in finally
    try:
        pg = nav_page(b, S)
        gate, path = hold_step("a2")
        tap(pg, "a2")
        held_arrived(pg, path)
        pg.ev("document.getElementById('a1').dispatchEvent(new CustomEvent('sheetcloserequest', {bubbles: true}))")
        wait_sheet(pg, False)
        gate.set()
        pg.page.wait_for_timeout(700)
        assert not sheet_open(pg), "an in-sheet close was undone by the load that resolved after it"
        pg.csp_clean()
        pg.close()
    finally:
        gate.set()
        nav_clear()


def c_nav_r6(b, S, engine):
    """R6 control, unchanged: a single slow tap opens its sheet; a single failed load shows the parts notice; a 4xx the refused-link notice."""
    gate = threading.Event()
    try:
        for code, want in ((None, None), (500, PARTS_FAILED), (404, LINK_REFUSED)):
            nav_clear()
            pg = nav_page(b, S)
            gate, path = hold_step("a2", code)
            tap(pg, "a2")
            held_arrived(pg, path)
            gate.set()
            if code is None:
                pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a2'", 5000)
                assert sheet_open(pg)
            else:
                pg.wait("!document.getElementById('graph-notice').hidden", 5000)
                assert notice_text(pg) == want, (code, notice_text(pg))
                assert shown_id(pg) == "a1" and pg.ev("!!document.getElementById('graph-layer')"), "a single failure is a notice, the open card stays, no fallback"
            pg.close()
    finally:
        gate.set()
        nav_clear()


# ------------------------------- round 4: no visible effect from a superseded route, through ANY channel (reviewer round 2, S1 and S2)

def c_nav_b1_b3(b, S, engine, how):
    """B1/B3 (and the About half of B2): tap A (slow), then a route that closes or replaces the sheet that is not Escape, the close button or the key:
    toolbar About, toolbar Show all. When A resolves, its sheet does not open over what the reader did. (A tap on blank map is no route under the tray: it leaves
    what is being opened alone, so A still opens: how == "tap-outside".)"""
    gate = threading.Event()
    try:
        pg = nav_page(b, S)
        gate, path = hold_step("a2")
        tap(pg, "a2")
        held_arrived(pg, path)
        if how == "tap-outside":
            assert tap_blank_map(pg), "no blank map to tap"
            pg.page.wait_for_timeout(200)
            gate.set()
            pg.wait("document.getElementById('graph-sheet-body').querySelector('article')?.id === 'a2'", 6000)      # a1 was open before: the sheet is already open
            assert shown_id(pg) == "a2", ("the blank tap cancelled the card being opened (a1 was open before)", shown_id(pg))
            pg.csp_clean()
            pg.close()
            return
        elif how == "toolbar-about":
            click_by_id(pg, "graph-about-open")
            wait_sheet(pg, True)
            assert pg.ev("document.getElementById('graph-about').parentElement === document.getElementById('graph-sheet-body')")
        else:
            click_by_id(pg, "graph-show-all")
            wait_sheet(pg, False)
        gate.set()
        pg.page.wait_for_timeout(700)
        if how == "toolbar-about":
            assert pg.ev("document.getElementById('graph-about').parentElement === document.getElementById('graph-sheet-body')"), "About was replaced by the late card"
        else:
            assert not sheet_open(pg), "the late card opened over %s" % how
        assert shown_id(pg) is None, "the late card's article is in the sheet (%s)" % how
        assert notice_text(pg) is None
        pg.csp_clean()
        pg.close()
    finally:
        gate.set()
        nav_clear()


HOLD_KIDS_JS = "(() => { const h = { fail: false }; h.p = new Promise((r) => { window.__releaseKids = (fail) => { h.fail = !!fail; r(); }; }); window.__holdKids = { a1: h }; return true; })()"


def hold_kids_root(engine):
    """A served copy of the page whose data layer (the copy only) waits on window.__holdKids[id] before it answers loadChildren(id): the step of a
    card on the sheet is cached, so its parts load is otherwise instant and there is no window to put a tap in. Released with a true argument it then
    fails the way a transport failure does (a DataError 'http-500', the class the page shows as the parts notice)."""
    def mut(text):
        old = "  async function loadChildren(id) {\n"
        assert old in text
        hold = ("    const h = globalThis.__holdKids && globalThis.__holdKids[id];\n"
                "    if (h) { await h.p; if (h.fail) throw new DataError(\"http-500\", \"held, then failed\"); }\n")
        return text.replace(old, old + hold)
    root = tempfile.mkdtemp(prefix="pg-b4-")
    assemble.assemble(root, engine, mutate={os.path.join("page", "data.js"): mut}, index_edit=carry_notes)
    return Served(root)


def world_style(pg):
    """The real engine's camera: the transform on its world element (the world's own width and height change when a node opens, so they are not compared)."""
    return pg.ev("(() => { const w = document.querySelector('#graph .ge-world'); const m = w && /transform:([^;]*);/.exec(w.getAttribute('style') || ''); return m ? m[1] : null; })()")


def c_nav_b4(b, S0, engine):
    """B4: open-parts on card C (its children's load slow), then tap card D: when C's load resolves D's sheet is untouched and the camera is
    not moved to C (the double's call log has no new reveal; the real engine's world keeps its transform); D stays the selected card."""
    S = hold_kids_root(engine)
    try:
        pg = nav_page(b, S)
        assert pg.ev(HOLD_KIDS_JS)
        pg.page.click("#graph-sheet-tools .sheet-tool")                 # open C's parts: the route waits on the held load
        wait_sheet(pg, False)
        tap(pg, "a2")
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a2'", 5000)
        log0 = len(pg.ev("document.getElementById('graph').__log")) if engine == "double" else 0
        style0 = world_style(pg)
        pg.ev("(() => { window.__releaseKids(false); return true; })()")
        pg.page.wait_for_timeout(700)
        assert shown_id(pg) == "a2" and sheet_open(pg), "D's sheet was replaced or closed by C's late load"
        if engine == "double":
            late = [e for e in pg.ev("document.getElementById('graph').__log")[log0:] if e[0] == "reveal"]
            assert not late, "the camera was moved by the superseded open-parts: %r" % late
        else:
            assert style0 and world_style(pg) == style0, "the camera moved after D's sheet opened: %r -> %r" % (style0, world_style(pg))
        assert pg.ev("document.querySelector('[data-node=\"a2\"]').classList.contains('ge-selected')"), "D is no longer the selected card"
        assert notice_text(pg) is None
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()


def c_nav_b4b(b, S, engine):
    """B4b: tap A (slow), then open-parts on the card still shown: the open-parts route takes its own ticket, so when A resolves the sheet stays closed."""
    gate = threading.Event()
    try:
        pg = nav_page(b, S)
        gate, path = hold_step("a2")
        tap(pg, "a2")
        held_arrived(pg, path)
        pg.page.click("#graph-sheet-tools .sheet-tool")
        wait_sheet(pg, False)
        gate.set()
        pg.page.wait_for_timeout(700)
        assert not sheet_open(pg) and shown_id(pg) is None, "the late card opened over the reader's open-parts"
        pg.csp_clean()
        pg.close()
    finally:
        gate.set()
        nav_clear()


def c_nav_b5_b6(b, S, engine, mode, then_tap):
    """B5 (then_tap) / B6 (the control, no tap): deep link #a1-a, whose reveal must open a1's parts: a1's step file is held, then fails ('500': a
    transport failure, the engine's error event is the parts notice; 'garbage': data that arrived invalid, the engine's error event is the
    fallback). B5: before it fails the reader taps card a2: a2's sheet is open and when the failure arrives there is NO notice and NO fallback.
    B6: nothing follows. The failure shows exactly what it showed before this round: the fallback for data that arrived invalid; for a transport failure
    the engine's notice is cleared at once by the deep link's own card opening (go() goes on into openCard, which hushes), so the observable end is the
    open sheet of the target and no notice, which is also what the page did before this round."""
    gate = threading.Event()
    try:
        pg = nav_page(b, S, False)
        gate, path = hold_step("a1", 500 if mode == "500" else None)
        if mode == "garbage":
            Handler.garbage = {path}
        at_hash(pg, "a1-a")
        held_arrived(pg, path)
        if then_tap:
            pg.wait("document.querySelector('[data-node=\"a2\"]') !== null", 5000)        # the reveal opened goal-chain on its way to a1
            tap(pg, "a2")
            pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a2'", 5000)
        gate.set()
        pg.page.wait_for_timeout(900)
        if then_tap:
            assert pg.ev("!!document.getElementById('graph-layer')") and pg.ev("document.getElementById('graph-fallback').hidden"), "the page fell back for a route the reader left"
            assert notice_text(pg) is None, "a notice from the route the reader left: %r" % notice_text(pg)
            assert shown_id(pg) == "a2" and sheet_open(pg), "a2's sheet is the open one"
        elif mode == "500":
            assert pg.ev("!!document.getElementById('graph-layer')") and pg.ev("document.getElementById('graph-fallback').hidden")
            assert shown_id(pg) == "a1-a" and sheet_open(pg) and notice_text(pg) is None, (shown_id(pg), notice_text(pg))
        else:
            assert pg.ev("!document.getElementById('graph-layer')") and pg.page.is_visible("#graph-fallback"), "arrived invalid data is the fallback"
        assert not [c for c in pg.console if c[0] == "pageerror"]
        pg.close()
    finally:
        gate.set()
        Handler.garbage = set()
        nav_clear()


def c_nav_b5b_b6b(b, S0, engine, then_tap):
    """B5b (then_tap) / B6b (the control): open-parts on card C whose parts load is held, then fails as a transport failure. B5b: before it fails the
    reader taps card D: D's sheet is open and there is NO notice when C's failure arrives. B6b: nothing follows: the parts notice appears as before
    (an open-parts route that fails keeps its notice: nothing after it hushes it)."""
    S = hold_kids_root(engine)
    try:
        pg = nav_page(b, S)
        assert pg.ev(HOLD_KIDS_JS)
        pg.page.click("#graph-sheet-tools .sheet-tool")
        wait_sheet(pg, False)
        if then_tap:
            tap(pg, "a2")
            pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a2'", 5000)
        pg.ev("(() => { window.__releaseKids(true); return true; })()")
        pg.page.wait_for_timeout(700)
        assert pg.ev("!!document.getElementById('graph-layer')") and pg.ev("document.getElementById('graph-fallback').hidden")
        if then_tap:
            assert notice_text(pg) is None, "a notice from the route the reader left: %r" % notice_text(pg)
            assert shown_id(pg) == "a2" and sheet_open(pg)
        else:
            assert notice_text(pg) == PARTS_FAILED, notice_text(pg)
        assert not [c for c in pg.console if c[0] == "pageerror"]
        pg.close()
    finally:
        S.stop()


def c_nav_b7(b, S0, engine):
    """B7 control: the READER opens a node's parts on the map (a pinch on the real engine), the load is slow and then fails, with no route awaiting it:
    the parts notice is shown exactly as before."""
    root = tempfile.mkdtemp(prefix="pg-b7-")
    assemble.assemble(root, engine, index_edit=carry_notes)
    S = Served(root)
    gate = threading.Event()
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        tap(pg, "goal-chain")
        wait_sheet(pg, True)
        pg.page.click("#graph-sheet-tools .sheet-tool")                  # goal-chain's parts (a route, finished)
        wait_sheet(pg, False)
        pg.wait("document.querySelector('[data-node=\"a1\"]') !== null", 6000)
        gate, path = hold_step("a1", 500)
        if engine == "double":     # open_on_map's evaluate would wait for the held promise (the test hook returns it); start the open without waiting
            pg.ev("(() => { document.getElementById('graph').__open('a1'); return true; })()")
        else:
            open_on_map(pg, engine, "a1", "a1-a", wait=False)
        held_arrived(pg, path)
        assert notice_text(pg) is None
        gate.set()
        pg.wait("!document.getElementById('graph-notice').hidden", 6000)
        assert notice_text(pg) == PARTS_FAILED, notice_text(pg)
        assert pg.ev("!!document.getElementById('graph-layer')") and pg.ev("document.getElementById('graph-fallback').hidden")
        assert not [c for c in pg.console if c[0] == "pageerror"]
        pg.close()
    finally:
        gate.set()
        nav_clear()
        S.stop()


def c_nav_c1(b, S0, engine):
    """C1: suppression is scoped to the pending call's nodes. Open-parts on card C (node X = a1) is pending (its children's load is held); the reader
    taps card D (a2), which supersedes it; then the reader's OWN gesture opens the parts of an UNRELATED node Y (inputs, not on X's path) whose
    load is slow and then fails (http-500, held in the page's data-layer copy like X's: the top step's file is cached, so the server cannot hold
    it): Y's parts notice APPEARS even though a superseded call is still pending. The reader then taps card a3 (clears the notice, so a
    later notice could only be new), X's load is released as a failure: no notice and no fallback come from it. Discriminates a `supersededCall`
    that ignores the node filter, or that looks only at the newest pending call."""
    S = hold_kids_root(engine)
    try:
        pg = nav_page(b, S)
        assert pg.ev(HOLD_KIDS_JS)
        assert pg.ev("(() => { const h = { fail: false }; h.p = new Promise((r) => { window.__releaseY = (fail) => { h.fail = !!fail; r(); }; }); window.__holdKids.inputs = h; return true; })()")
        pg.page.click("#graph-sheet-tools .sheet-tool")                 # X's parts: the route waits on the held load
        wait_sheet(pg, False)
        tap(pg, "a2")                                                    # supersedes it
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a2'", 5000)
        if engine == "double":
            pg.ev("(() => { document.getElementById('graph').__open('inputs'); return true; })()")
        else:
            pg.page.click("#graph-show-all")       # Y is below the fold on the real map: the reader shows all (a route that closes D's sheet and fits the camera; X's call is still pending)
            wait_sheet(pg, False)
            pg.page.wait_for_timeout(800)
            open_on_map(pg, engine, "inputs", "b1", wait=False)
        pg.page.wait_for_timeout(300)
        assert notice_text(pg) is None, "Y's load is still held"
        pg.ev("(() => { window.__releaseY(true); return true; })()")
        pg.wait("!document.getElementById('graph-notice').hidden", 6000)
        assert notice_text(pg) == PARTS_FAILED, "Y's own failed load was swallowed by an unrelated superseded call: %r" % notice_text(pg)
        tap(pg, "a3")
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a3'", 5000)
        assert notice_text(pg) is None, "the card opening clears the notice"
        pg.ev("(() => { window.__releaseKids(true); return true; })()")
        pg.page.wait_for_timeout(700)
        assert notice_text(pg) is None, "a notice from the superseded call: %r" % notice_text(pg)
        assert pg.ev("!!document.getElementById('graph-layer')") and pg.ev("document.getElementById('graph-fallback').hidden"), "the page fell back"
        assert shown_id(pg) == "a3" and sheet_open(pg)
        assert not [c for c in pg.console if c[0] == "pageerror"]
        pg.close()
    finally:
        S.stop()


# ---------------------------------------------------------------------------------------------- the open-parts route (S1)

def c_open_parts_rejects(b):
    """The engine's open() rejects: the route handles it as go() does (a fallback for anything but a 4xx), never an
    unhandled rejection."""
    def mut(text):
        old = '    log.push(["open", id]);\n'
        assert old in text
        return text.replace(old, old + '    if (id === "goal-chain") throw new Error("the open was rejected");\n')
    root = tempfile.mkdtemp(prefix="pg-s1-")
    assemble.assemble(root, "double", mutate={os.path.join("engine", "index.js"): mut})
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        tap(pg, "goal-chain")
        wait_sheet(pg, True)
        pg.page.click("#graph-sheet-tools .sheet-tool")
        pg.wait("!document.getElementById('graph-layer')", 4000)
        assert pg.page.is_visible("#graph-fallback") and pg.page.is_visible("#graph-cards")
        assert pg.ev("document.querySelectorAll('#graph-cards article').length") == 23
        assert not errors_of(pg), errors_of(pg)
        pg.close()
    finally:
        S.stop()


# --------------------------------------------------------------------- a failed load leaves the open card open (S2)

def c_failed_load_keeps_card(b, S):
    pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
    tap(pg, "goal-chain")
    wait_sheet(pg, True)
    at_hash(pg, "nope-1")                                              # a valid id with no step file: 404
    pg.wait("!document.getElementById('graph-notice').hidden", 6000)
    assert pg.ev("document.getElementById('graph-notice').textContent") == "That address does not name a step on this map."
    assert sheet_open(pg), "the reader's open card stays open when the load fails"
    assert shown_id(pg) == "goal-chain"
    assert pg.ev("document.getElementById('graph-fallback').hidden"), "a 404 is a notice, not the fallback"
    pg.page.click("#graph-sheet-close")
    wait_sheet(pg, False)
    pg.csp_clean()
    pg.close()


# ------------------------------------------- a map that carries no notes opens a card exactly as main does (PR 97 round 6)
# A map "carries notes" iff its index strings hold BOTH note_label and note_source. On any other map (the live one) a tap or an address opens
# the sheet at once from the markup, with no step load in its path: no fetch result can delay it or prevent it.

def c_live_open_fetch_fails(b, S, engine):
    """C1: on the live map a tap on a card whose step fetch FAILS (500) still opens the sheet, and no notice shows."""
    try:
        pg = nav_page(b, S)                                    # a1 is open; a2 and a3 are on the map with their step files not fetched
        Handler.status["/graph/step/a2.json"] = 500
        tap(pg, "a2")
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a2'", 3000)
        pg.page.wait_for_timeout(500)
        assert shown_id(pg) == "a2" and sheet_open(pg), "the sheet opens although a2's step file answers 500"
        assert notice_text(pg) is None, "no notice on the live map: %r" % notice_text(pg)
        assert pg.ev("!!document.getElementById('graph-layer')") and pg.ev("document.getElementById('graph-fallback').hidden"), "no fallback"
        pg.csp_clean()
        pg.close()
    finally:
        nav_clear()


def c_live_open_fetch_held(b, S, engine):
    """C2: on the live map a tap on a card whose step fetch never settles (held) has the sheet open BEFORE it settles."""
    gate = threading.Event()
    try:
        pg = nav_page(b, S)
        gate, path = hold_step("a2")
        tap(pg, "a2")
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a2'", 3000)
        assert sheet_open(pg) and shown_id(pg) == "a2", "the sheet is open while a2's step file is still held"
        gate.set()
        pg.page.wait_for_timeout(500)
        assert shown_id(pg) == "a2" and notice_text(pg) is None
        pg.csp_clean()
        pg.close()
    finally:
        gate.set()
        nav_clear()


def c_live_sheets_match_main(b, S, engine):
    """C3: the sheet of each of the 23 live cards (opened by its address) and of the three top cards opened by a TAP (26 snapshots), the
    crumbs, the tools, the body, the class and the notice, are byte-equal to what main's page drew. fixtures/live-sheets-main.json holds only the
    SHA-256 of each snapshot (canonical JSON), generated from origin/main's page code on the same fixture, so no text is copied into the tests."""
    import hashlib
    with open(os.path.join(HERE, "fixtures", "live-sheets-main.json"), encoding="utf-8") as f:
        want = json.load(f)
    assert sorted(want) == sorted(ALL_IDS) and len(want) == 23, "the golden covers the 23 live cards"
    snap_js = """(() => { const s = document.getElementById('graph-sheet');
      return { hidden: s.hidden, cls: s.className.split(' sheet-settling').join(''), crumbs: document.getElementById('graph-crumbs').innerHTML,
               tools: document.getElementById('graph-sheet-tools').innerHTML.split(' sheet-tool-main').join(''),
               body: document.getElementById('graph-sheet-body').innerHTML,
               notice: document.getElementById('graph-notice').hidden }; })()"""    # R1: the one class the parts button gained (case R1 holds it) and the sheet's 400 ms opening class are taken out, so every other byte is still main's
    digest = lambda v: hashlib.sha256(json.dumps(v, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    n = 0
    for card in ALL_IDS:
        pg = Pg(b, S.base + "graph/index.html#" + card, 1280, 900).settled()
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === %s" % json.dumps(card), 6000)
        assert digest(pg.ev(snap_js)) == want[card], "by address: " + card
        n += 1
        pg.close()
    for card in ("goal-chain", "inputs", "bounds"):
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        tap(pg, card)
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === %s" % json.dumps(card), 6000)
        assert digest(pg.ev(snap_js)) == want[card], "by tap: " + card
        n += 1
        pg.close()
    assert n == 26


def c_note_one_key_refused(b, S0, engine):
    """A map holding only ONE of note_label and note_source is refused at START: the page's usual fallback, the code bad-note-strings recorded as the
    failure reason, and no card opens (round 7)."""
    for drop in ("note_source", "note_label"):
        root = tempfile.mkdtemp(prefix="pg-notes1-")
        assemble.assemble(root, engine, fix="notes", index_edit=lambda i, d=drop: i["strings"].pop(d),
                          mutate={os.path.join("page", "app.js"): expose_failure})
        S = Served(root)
        try:
            pg = Pg(b, S.base + "graph/index.html#sk-file-3", 1280, 900)
            pg.wait("document.documentElement.hasAttribute('data-failure')", 6000)
            assert pg.ev("document.documentElement.getAttribute('data-failure')").startswith("bad-note-strings"), drop
            assert pg.page.is_visible("#graph-fallback") and pg.page.is_visible("#graph-cards"), drop
            assert not pg.ev("!!document.querySelector('#graph-sheet-body article')"), drop
            pg.close()
        finally:
            S.stop()


# ---------------------------------------------------------------- face text sizes and one fixed closed size (A1, R1')

FACE_TEXT_JS = """(() => { const out = [];
  for (const f of document.querySelectorAll('#graph .face')) {
    const w = document.createTreeWalker(f, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      if (!n.textContent.trim()) continue;
      const e = n.parentElement;
      out.push({cls: e.className, size: parseFloat(getComputedStyle(e).fontSize), title: !!e.closest('.face-title'), text: n.textContent.slice(0, 16)});
    }
  }
  return out; })()"""


def assert_face_text_sizes(pg):
    """Generated from the faces on the page: every text node inside every face. The title is at least 15 px, every other
    face text (the role word, the 'N parts' foot) at least 14 px."""
    texts = pg.ev(FACE_TEXT_JS)
    assert len(texts) >= 3, texts
    for t in texts:
        assert t["size"] >= (15 if t["title"] else 14), ("a face text is too small", t)
    return texts


def c_face_text_sizes(b, S, engine):
    pg = Pg(b, S.base + "graph/index.html", 390, 844, mobile=True).settled()
    texts = assert_face_text_sizes(pg)
    kinds = {("title" if t["title"] else t["cls"]) for t in texts}
    assert {"title", "face-role", "face-foot"} <= kinds, kinds        # all three kinds of face text were looked at
    pg.csp_clean()
    pg.close()


WIDE_TITLE = "WMWMW MWMWM WMWMW MWMWM WMWMW MWMWM WMWMW MWMWM WM"      # 50 characters of the widest glyphs
PLAIN_TITLE = "No zero of the zeta function lies off the line yet"      # 50 characters of ordinary prose
assert len(WIDE_TITLE) == 50 and len(PLAIN_TITLE) == 50


FIT_JS = """(() => { const n = document.querySelector('[data-node="goal-chain"]'), f = n.querySelector('.face');
  const nr = n.getBoundingClientRect(), fr = f.getBoundingClientRect();
  const texts = [...f.querySelectorAll('.face-role, .face-title, .face-foot')].map(e => ({cls: e.className, sh: e.scrollHeight, ch: e.clientHeight, sw: e.scrollWidth, cw: e.clientWidth,
    size: parseFloat(getComputedStyle(e).fontSize), text: e.textContent}));
  return {node: [nr.left, nr.top, nr.right, nr.bottom], face: [fr.left, fr.top, fr.right, fr.bottom], fsh: f.scrollHeight, fch: f.clientHeight, fsw: f.scrollWidth, fcw: f.clientWidth,
    texts, sw: document.documentElement.scrollWidth}; })()"""


def c_face_fits(b, engine, title, mutate=None, kind=None, state=None):
    """A closed face with a 50-character title, its role word and a two-digit parts count: nothing is clipped (so the
    guard clamp on the title never fires), the face is inside its node box, text sizes hold."""
    def steps(st):
        g = st["goal-chain"]
        g["card"]["title"] = title
        if kind:
            g["card"]["kind"] = kind
        if state:
            g["card"]["state"] = state
        for k in range(6):                       # 6 children + 6 = 12: a two-digit '12 parts' foot
            c = json.loads(json.dumps(g["children"][0]))
            c["id"] = "pad-%d" % k
            g["children"].append(c)
        g["card"]["child_count"] = len(g["children"])
    root = tempfile.mkdtemp(prefix="pg-fit-")
    assemble.assemble(root, engine, step_edit=steps, mutate=mutate)
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 390, 844, mobile=True).settled()
        r = pg.ev(FIT_JS)
        kinds = [t["cls"] for t in r["texts"]]
        assert kinds == ["face-role", "face-title", "face-foot"], kinds
        assert r["texts"][1]["text"] == title and r["texts"][2]["text"] == "12 parts", r["texts"]
        e = 1.5
        nr, fr = r["node"], r["face"]
        assert fr[0] >= nr[0] - e and fr[2] <= nr[2] + e and fr[1] >= nr[1] - e and fr[3] <= nr[3] + e, ("the face is outside its node box", r["node"], r["face"])
        assert r["fsh"] <= r["fch"] and r["fsw"] <= r["fcw"], ("the face's content overflows it", r["fsh"], r["fch"], r["fsw"], r["fcw"])
        for t in r["texts"]:
            assert t["sh"] <= t["ch"] and t["sw"] <= t["cw"], ("a face text is clipped", t)
            assert t["size"] >= (15 if t["cls"] == "face-title" else 14), t
        assert r["sw"] <= 390, "no horizontal scroll"
        assert_face_text_sizes(pg)
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()


def c_face_fits_both(b, S0, engine):
    c_face_fits(b, engine, PLAIN_TITLE)
    for kind, state in (("theorem", "read"), ("def", "census"), ("structure", "none")):      # the frames differ: border widths, corners
        c_face_fits(b, engine, WIDE_TITLE, kind=kind, state=state)


# ------------------------------------------------------------------------- the sheet's tools sit in the bar, beside Close (A5)

def c_tools_in_bar(b, S):
    pg = Pg(b, S.base + "graph/index.html", 390, 844, mobile=True).settled()
    # the control still does its job: tapping it opens the parts
    tap(pg, "goal-chain")
    wait_sheet(pg, True)
    pg.page.click("#graph-sheet-tools .sheet-tool")
    wait_sheet(pg, False)
    pg.wait("document.querySelector('[data-node=\"a1\"]')", 6000)
    for card, want_parts, want_more in (("goal-chain", True, False), ("a3", False, True)):
        at_hash(pg, card)
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === %s" % json.dumps(card), 6000)
        r = pg.ev("""(() => { const sh = document.getElementById('graph-sheet'), bar = sh.querySelector('.sheet-bar'), body = document.getElementById('graph-sheet-body');
          const tools = [...document.querySelectorAll('#graph-sheet-tools .sheet-tool')];
          const br = body.getBoundingClientRect(), kr = bar.getBoundingClientRect(), cr = document.getElementById('graph-crumbs').getBoundingClientRect();
          return {kids: [...sh.children].map(c => c.classList[0]), bodyKids: body.children.length, first: body.firstElementChild.id,
            firstChild: body.firstElementChild.firstElementChild.className,
            toolsInBar: tools.length > 0 && tools.every(t => bar.contains(t)), toolBottoms: tools.map(t => t.getBoundingClientRect().bottom), bodyTop: br.top, barBottom: kr.bottom,
            texts: tools.map(t => t.textContent), crumbsBottom: cr.bottom}; })()""")
        assert r["kids"] == ["sheet-bar", "graph-sheet-body"], ("the sheet is the bar, then the body", r["kids"])
        assert r["bodyKids"] == 1 and r["first"] == card, "the moved article is the body's one child"
        assert r["firstChild"] == "claim", ("the claim comes first inside the article", r["firstChild"])
        assert r["toolsInBar"], ("the tools are in the bar", r)
        assert all(x <= r["bodyTop"] + 1 for x in r["toolBottoms"]), ("a tool sits below the top of the article", r)
        if want_parts:
            assert "Open its parts" in r["texts"] or any("parts" in t.lower() for t in r["texts"]), r["texts"]
        if want_more:
            assert "Show the whole claim" in r["texts"], r["texts"]
        pg.page.click("#graph-sheet-close")
        wait_sheet(pg, False)
        pg.ev("location.hash = ''")
    pg.csp_clean()
    pg.close()


# -------------------------------------------------- the comment script's row is the real shape, an ordinary sheet row (A6)

def c_rc_section_row(b, S0, engine):
    """The builder emits no comment row; the comment script adds details.rc-section[data-comments-target]. In the sheet it is
    an ordinary closed 44 px row, and it goes home with the article."""
    def cards(text):
        old = '<ul class="reactions">'
        i = text.index('id="goal-chain"')
        j = text.index(old, i)
        row = '<details class="rc-section" data-comments-target="goal-chain"><summary>Comments (0)</summary><div class="thread"></div></details>\n'
        return text[:j] + row + text[j:]
    root = tempfile.mkdtemp(prefix="pg-rc-")
    assemble.assemble(root, engine, cards_edit=cards)
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 390, 844, mobile=True).settled()
        before = pg.ev("document.getElementById('graph-cards').outerHTML")
        assert 'class="rc-section"' in before and "class=\"comments\"" not in before and "class=\"feedback\"" not in before
        tap(pg, "goal-chain")
        wait_sheet(pg, True)
        r = pg.ev("""(() => { const d = document.querySelector('#graph-sheet-body details.rc-section'), s = d.querySelector('summary');
          const o = document.querySelector('#graph-sheet-body details.conditions summary').getBoundingClientRect().height;
          return {open: d.open, h: s.getBoundingClientRect().height, other: o, shown: d.getBoundingClientRect().height > 0}; })()""")
        assert r["open"] is False and r["shown"], r
        assert r["h"] >= 44 and abs(r["h"] - r["other"]) < 1, ("the row is the same 44 px closed row as the others", r)
        pg.page.click("#graph-sheet-close")
        wait_sheet(pg, False)
        assert pg.ev("document.getElementById('graph-cards').outerHTML") == before, "the row went home with the article"
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()


def c_face_mutant(b):
    """Control: a fixed closed height 30 px shorter turns the fit case red (a plausible-wrong size, not the old code)."""
    import re

    def mut(text):
        m = re.search(r"nodeH: (\d+)", text)
        assert m, "nodeH not found"
        return text.replace(m.group(0), "nodeH: %d" % (int(m.group(1)) - 30))
    for engine in ("double", "real"):
        red = False
        try:
            c_face_fits(b, engine, WIDE_TITLE, mutate={os.path.join("page", "app.js"): mut})
        except Exception as e:  # noqa: BLE001
            red = True
            print("   face mutant red (%s): %s" % (engine, repr(e)[:110]))
        assert red, "MUTANT SURVIVED: a 30 px shorter face (%s)" % engine


# ------------------------------------------------- the first fit: every face text at its size AT FIT, no allowance (P1)

FIT_CAMERA_JS = """(() => { const stage = document.getElementById('graph');
  /* the engine's own camera: it writes `scale(k)` on its world element (the handle exposes no camera; the engine's files are
     not ours to change). The test double has no camera: its scale is 1 by construction. */
  const worlds = [...stage.querySelectorAll('.ge-world')];
  let k = 1, from = 'none (the double draws at scale 1)';
  if (worlds.length) { const m = /scale\\(([-0-9.e]+)\\)/.exec(worlds[0].getAttribute('style') || ''); if (!m) throw new Error('the world has no scale'); k = parseFloat(m[1]); from = 'ge-world style'; }
  const texts = [];
  for (const f of stage.querySelectorAll('.face')) {
    const w = document.createTreeWalker(f, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement;
      texts.push({cls: e.className, title: !!e.closest('.face-title'), size: parseFloat(getComputedStyle(e).fontSize)}); }
  }
  const nodes = [...stage.querySelectorAll('[data-node]')].map(n => { const r = n.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
  const strokes = [...stage.querySelectorAll('.ge-link, .ge-head')].map(n => { const r = n.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
  return {k, from, texts, nodes, strokes}; })()"""


def overlaps(a, b, e=0.5):
    return min(a[2], b[2]) - max(a[0], b[0]) > e and min(a[3], b[3]) - max(a[1], b[1]) > e


def c_first_fit_size(b, S0, engine, tol=0.0, mutate=None, print_it=True):
    """At the first fit, 390 x 844: effective size = computed font-size x the engine's camera scale. The title >= 15, every other
    face text >= 14, with NO allowance (tol is 0 except in the control that shows what an allowance hides). No node overlaps another,
    and no link stroke runs through a node."""
    root = tempfile.mkdtemp(prefix="pg-fit1-")
    assemble.assemble(root, engine, mutate=mutate)
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 390, 844, mobile=True).settled()
        r = pg.ev(FIT_CAMERA_JS)
        assert len(r["nodes"]) == 3, r["nodes"]
        low = []
        for t in r["texts"]:
            eff = t["size"] * r["k"]
            need = 15.0 if t["title"] else 14.0
            if print_it and t["title"]:
                print("   first fit (%s): title font %.1f px x camera %.3f (%s) = %.2f px" % (engine, t["size"], r["k"], r["from"], eff))
            if eff < need - tol:
                low.append((t["cls"], round(eff, 2), need))
        assert not low, ("face text below its size at the first fit", low, r["k"])
        for i, a in enumerate(r["nodes"]):
            for c in r["nodes"][i + 1:]:
                assert not overlaps(a, c), ("two cards overlap", a, c)
            for st in r["strokes"]:
                assert not overlaps(a, st), ("a link stroke runs through a card", a, st)
        if engine == "real":
            assert r["strokes"], "the links were drawn (the overlap check is not vacuous)"
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()


def c_first_view_mutant(b):
    """Control for the small-viewport cases: when the page does NOT pass zoom.fitMin the strict first-view case goes red at the three
    small viewports (the engine zooms out to fit, scale below 1), and stays green at 390 x 844, where the fit is above 1 anyway. The
    same build is red whichever way the size is measured (camera scale or the rendered ratio), so the case discriminates either way."""
    def no_fitmin(text):
        old = "      zoom: { fitMin: 1,"      # the whole line goes (it also carries the optional frameMin merge, which this mutant has no use for)
        assert old in text, "fitMin line not found"
        i = text.index(old)
        j = text.index("\n", i)
        return text[:i] + text[j + 1:]
    mut = {os.path.join("page", "app.js"): no_fitmin}
    for measure in ("camera", "rendered"):
        for vw, vh in ((375, 667), (360, 640), (320, 568)):
            red = False
            try:
                c_first_view(b, None, "real", vw, vh, mutate=mut, measure=measure)
            except Exception as e:  # noqa: BLE001
                red = True
                print("   fitMin-not-passed mutant red (%s, %dx%d): %s" % (measure, vw, vh, repr(e)[:90]))
            assert red, "MUTANT SURVIVED: fitMin not passed, %s measure, %dx%d" % (measure, vw, vh)
    c_first_view(b, None, "real", 390, 844, mutate=mut)        # a tall phone fits above scale 1 anyway: unaffected
    for vw, vh in ((375, 667), (320, 568)):                    # with fitMin passed the rendered measure agrees with the camera one
        c_first_view(b, None, "real", vw, vh, measure="rendered")



def c_status_from_data(b, S0, engine):
    """The sheet's status line is strings[states[state].words] and strings[proofs[proof].words], joined; the list's own
    `p.status.proof` line is never read: a sentinel in it does not reach the sheet, and a card whose list line is absent
    (proof none) still gets its proof words from the data."""
    def cards(text):
        old = "Proof: not read yet."
        assert old in text
        return text.replace(old, "SENTINEL from the list page", 1)

    def steps(st):
        for s in st.values():
            for c in [s["card"]] + s["children"]:
                if c["id"] == "a2":
                    c["proof"] = "none"
                if c["id"] == "a3":
                    c["proof"] = "read"
    root = tempfile.mkdtemp(prefix="pg-status-")
    assemble.assemble(root, engine, cards_edit=cards, step_edit=steps)
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        st = lambda: pg.ev("document.querySelector('#graph-sheet-body .sheet-status').textContent")
        for card, want in (("goal-chain", "Statement read · Proof: not read yet."), ("a2", None), ("a3", None)):
            at_hash(pg, card)
            pg.wait("document.querySelector('#graph-sheet-body article')?.id === %s" % json.dumps(card), 6000)
            text = st()
            assert "SENTINEL" not in text, text
            if want:
                assert text == want, text
        at_hash(pg, "a2")
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a2'", 6000)
        assert st().endswith(" · No proof to read"), st()
        at_hash(pg, "a3")
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a3'", 6000)
        assert st().endswith(" · Proof read"), st()
        # the key lists kinds then states, in symbols.order order, with the states' words (no proofs section)
        pg.page.click("#graph-sheet-close")
        wait_sheet(pg, False)
        pg.page.click("#graph-key")
        wait_sheet(pg, True)
        heads = pg.ev("[...document.querySelectorAll('#graph-sheet-body .key-content h2')].map(e => e.textContent)")
        rows = pg.ev("[...document.querySelectorAll('#graph-sheet-body .key-content li')].map(e => e.textContent)")
        assert heads == ["Colour and shape: what Lean declares", "Frame: what we have read"], heads
        assert rows == ["Theorem: a result the Lean code proves", "Definition: a named object or statement", "Structure: a bundle of named fields",
                        "Statement read", "Statement counted by a program", "Statement not read"], rows
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()


def c_key_order(b, S0, engine):
    """symbols.order sets the key's row order; the labels come from strings[row.words]."""
    def idx(i):
        i["symbols"]["order"]["kinds"] = ["structure", "def", "theorem"]
        i["symbols"]["order"]["states"] = ["none", "census", "read"]
    root = tempfile.mkdtemp(prefix="pg-order-")
    assemble.assemble(root, engine, index_edit=idx)
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        pg.page.click("#graph-key")
        wait_sheet(pg, True)
        rows = pg.ev("[...document.querySelectorAll('#graph-sheet-body .key-content li')].map(e => e.textContent)")
        assert rows == ["Structure: a bundle of named fields", "Definition: a named object or statement", "Theorem: a result the Lean code proves",
                        "Statement not read", "Statement counted by a program", "Statement read"], rows
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()


def c_skeleton_map(b, S0, engine):
    """P1, P5, P7 on the skeleton fixture: each face carries its kind class (and its s-none); a card's sheet has exactly one
    .sheet-status, the kind's card word, with no state or proof word, directly under the title; the key has the three kind rows in
    order and no states section; closing puts the markup back."""
    root = tempfile.mkdtemp(prefix="pg-skeleton-")
    assemble.assemble(root, engine, fix="skeleton")
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        assert pg.ev("document.querySelector('[data-node=\"sk-part\"] .face').className") == "face k-part s-none"
        before = pg.ev("document.getElementById('graph-cards').outerHTML")
        foot = lambda i: pg.ev("document.querySelector('[data-node=\"%s\"] .face-foot')?.textContent" % i)
        assert foot("sk-part") == "2 groups" and foot("sk-part-2") == "1 file", (foot("sk-part"), foot("sk-part-2"))   # F2: the kind's word, one/many
        crumbs_want = {"sk-part": [], "sk-group-a": ["Part sk-part"], "sk-file-1": ["Part sk-part", "Group sk-group-a"],
                       "sk-file-5": ["Part sk-part", "Files under Formalism/Basic"]}
        for card, word in (("sk-part", "Part"), ("sk-group-a", "Group"), ("sk-file-1", "File"), ("sk-file-5", "File")):
            at_hash(pg, card)
            pg.wait("document.querySelector('#graph-sheet-body article')?.id === %s" % json.dumps(card), 6000)
            assert pg.ev("document.querySelectorAll('.sheet-status').length") == 1, card
            text = pg.ev("document.querySelector('#graph-sheet-body .sheet-status').textContent")
            assert text == word, (card, text)
            assert not any(w in text for w in ("Statement", "Proof", "statement", "proof")), text
            nxt = pg.ev("document.querySelector('#graph-sheet-body .claim').nextElementSibling.className")
            assert nxt == "sheet-status", (card, nxt)
            # F4: the breadcrumb stops at the PARENT: the current card is not listed (the sheet heading carries its title)
            crumbs = pg.ev("[...document.querySelectorAll('#graph-crumbs li')].map(e => e.textContent)")
            assert crumbs == crumbs_want[card], (card, crumbs)
            assert pg.ev("document.querySelectorAll('#graph-crumbs .crumb-here').length") == 0, card
            assert pg.ev("document.querySelectorAll('#graph-crumbs button.crumb').length") == len(crumbs_want[card]), card    # every listed ancestor is a link
            # R2: no ancestor, no landmark: a top-level card draws no breadcrumb nav at all (never an empty labelled one)
            assert pg.ev("document.querySelectorAll('#graph-crumbs nav').length") == (1 if crumbs_want[card] else 0), card
        assert foot("sk-group-a") == "3 files", foot("sk-group-a")
        pg.page.click("#graph-sheet-close")
        wait_sheet(pg, False)
        # a deep link reveals its parents, which opens their parts on the List page's details (the live map does the same): only that attribute may differ
        after = pg.ev("document.getElementById('graph-cards').outerHTML")
        assert after.replace(' open=""', "") == before.replace(' open=""', ""), "closing must put the markup back"
        pg.page.click("#graph-key")
        wait_sheet(pg, True)
        heads = pg.ev("[...document.querySelectorAll('#graph-sheet-body .key-content h2')].map(e => e.textContent)")
        rows = pg.ev("[...document.querySelectorAll('#graph-sheet-body .key-content li')].map(e => e.textContent)")
        sw = pg.ev("[...document.querySelectorAll('#graph-sheet-body .key-content li .swatch')].map(e => e.className)")
        assert heads == ["What a box is", "What a line is"], heads          # PR 98 round 2: the edge basis adds the key's last section
        assert rows == ["Part of the argument", "Group of files", "Lean file"], rows
        assert sw == ["swatch k-part", "swatch k-group", "swatch k-file"], sw
        # F3: the optional note is ONE plain line directly under the kind rows (the key now also holds the scope paragraph and the line paragraph)
        note = pg.ev("""(() => { const c = document.querySelector('#graph-sheet-body .key-content'), p = [...c.querySelectorAll('p.key-note')];
          return { n: p.length, text: p[0] && p[0].textContent, prev: p[0] && p[0].previousElementSibling.tagName, items: c.querySelectorAll('li').length }; })()""")
        assert note == {"n": 1, "text": "Parts and groups follow the repository's own contents list (CONTENTS.md).", "prev": "UL", "items": 3}, note
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()


KEY_CHILDREN_JS = """(() => { const c = document.querySelector('#graph-sheet-body .key-content');
  return { kids: [...c.children].map(e => ({ tag: e.tagName, cls: e.className, text: e.textContent, nodes: [...e.childNodes].map(n => n.nodeType) })),
           bad: document.querySelectorAll('#graph-sheet-body img, #graph-sheet-body [onerror], #graph-sheet-body code').length,
           scripts: document.querySelectorAll('script').length }; })()"""

# The live map's key, as the base page (before the edge basis and key_scope_text) drew it, captured from a run on that head: both engines.
LIVE_KEY_HTML = ('<div class="key-content"><h2>Colour and shape: what Lean declares</h2><ul><li><span class="swatch k-theorem"></span><span>Theorem: a result the Lean code proves</span></li>'
                 '<li><span class="swatch k-def"></span><span>Definition: a named object or statement</span></li><li><span class="swatch k-structure"></span><span>Structure: a bundle of named fields</span></li></ul>'
                 '<h2>Frame: what we have read</h2><ul><li><span class="swatch k-theorem s-read"></span><span>Statement read</span></li>'
                 '<li><span class="swatch k-theorem s-census"></span><span>Statement counted by a program</span></li>'
                 '<li><span class="swatch k-theorem s-none"></span><span>Statement not read</span></li></ul></div>')


def key_of(b, engine, fix, edit=None):
    """Opens the Key sheet on a fixture (optionally edited) and returns the key's children, as {tag, cls, text, nodes} rows."""
    root = tempfile.mkdtemp(prefix="pg-key98-")
    assemble.assemble(root, engine, fix=fix, index_edit=edit)
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        pg.page.click("#graph-key")
        wait_sheet(pg, True)
        got = pg.ev(KEY_CHILDREN_JS)
        html = pg.ev("document.querySelector('#graph-sheet-body .key-content').outerHTML")
        pg.csp_clean()
        pg.close()
        return got, html
    finally:
        S.stop()


def skeleton_words():
    return json.load(open(os.path.join(assemble.HERE, "fixtures", "skeleton", "index.json"), encoding="utf-8"))["strings"]


def c_key_edge_basis(b, S0, engine):
    """E3, K1 on the skeleton: the key's FIRST child is the scope paragraph (class key-scope, one text node, backticks kept as characters), and
    AFTER everything it shows today comes an h2 with key_lines_heading and one p with the strings key edge_basis.words names, one text node each."""
    w = skeleton_words()
    got, _ = key_of(b, engine, "skeleton")
    kids = got["kids"]
    assert [k["tag"] for k in kids] == ["P", "H2", "UL", "P", "H2", "P"], [k["tag"] for k in kids]
    assert kids[0]["cls"] == "key-scope" and kids[0]["text"] == w["key_scope_text"] and kids[0]["nodes"] == [3], kids[0]
    assert "`src/Statements.lean`" in kids[0]["text"], "the backticks stay characters"
    assert kids[3]["cls"] == "key-note", kids[3]
    assert kids[4]["text"] == w["key_lines_heading"] == "What a line is" and kids[4]["nodes"] == [3], kids[4]
    assert kids[5]["text"] == w["key_lines_text"] and kids[5]["nodes"] == [3], kids[5]
    assert got["bad"] == 0, "no code element, image or handler in the key"
    # the page prints strings[words], never a key it names itself: words names ANOTHER key here, and key_lines_text is gone
    def other(i):
        i["strings"]["test_words"] = "The words of a test key"
        del i["strings"]["key_lines_text"]
        i["edge_basis"]["words"] = "test_words"
    got2, _ = key_of(b, engine, "skeleton", other)
    assert got2["kids"][-1]["tag"] == "P" and got2["kids"][-1]["text"] == "The words of a test key", got2["kids"][-1]


def c_key_edge_basis_after_states(b, S0, engine):
    """The line section comes AFTER the states section: a map with a non-empty symbols.order.states AND edge_basis (+ key_scope_text, key_kinds_note)
    has the key's children, in order, scope p, kinds h2, kinds ul, kinds note p, states h2, states ul, lines h2, lines p."""
    w = skeleton_words()
    def edit(i):
        i["symbols"]["order"]["states"] = ["read", "census", "none"]
    got, _ = key_of(b, engine, "skeleton", edit)
    kids = got["kids"]
    assert [k["tag"] for k in kids] == ["P", "H2", "UL", "P", "H2", "UL", "H2", "P"], [k["tag"] for k in kids]
    assert kids[0]["cls"] == "key-scope" and kids[3]["cls"] == "key-note", [k["cls"] for k in kids]
    assert kids[4]["text"] == w["key_states_heading"], kids[4]
    assert kids[6]["text"] == w["key_lines_heading"] and kids[7]["text"] == w["key_lines_text"], (kids[6], kids[7])


def c_key_absent_keys(b, S0, engine):
    """No edge_basis, no key_scope_text, no key_lines_*: nothing is drawn for them (the key is the kinds section and the optional note only)."""
    def edit(i):
        del i["edge_basis"]
        for k in ("key_scope_text", "key_lines_heading", "key_lines_text"):
            del i["strings"][k]
    got, _ = key_of(b, engine, "skeleton", edit)
    assert [k["tag"] for k in got["kids"]] == ["H2", "UL", "P"], got["kids"]
    assert [k["cls"] for k in got["kids"]] == ["", "", "key-note"], got["kids"]
    # key_scope_text alone (no edge_basis): the scope paragraph only, first
    def scope_only(i):
        del i["edge_basis"]
        del i["strings"]["key_lines_heading"]
        del i["strings"]["key_lines_text"]
    got2, _ = key_of(b, engine, "skeleton", scope_only)
    assert [k["tag"] for k in got2["kids"]] == ["P", "H2", "UL", "P"] and got2["kids"][0]["cls"] == "key-scope", got2["kids"]


def c_key_live_unchanged(b, S0, engine):
    """The live map carries none of the new keys: its key's DOM is byte-identical to the base head's (the literal above)."""
    _got, html = key_of(b, engine, None)
    assert html == LIVE_KEY_HTML, html


def c_key_hostile(b, S0, engine):
    """key_scope_text and the words value hold markup: both are text in the key, never elements."""
    payload = "<img src=x onerror=1>"
    def edit(i):
        i["strings"]["key_scope_text"] = payload
        i["strings"]["key_lines_text"] = payload
    got, _ = key_of(b, engine, "skeleton", edit)
    kids = got["kids"]
    assert kids[0]["text"] == payload and kids[0]["nodes"] == [3], kids[0]
    assert kids[-1]["text"] == payload and kids[-1]["nodes"] == [3], kids[-1]
    assert got["bad"] == 0 and got["scripts"] == 1, got


def options_seen(pg):
    """What the page handed to createGraph (the double keeps it on the container): its key list, and the two groups the v3 keys reach."""
    return pg.ev("""(() => { const o = document.getElementById('graph').__options;
      return { keys: Object.keys(o).sort(), zoom: o.zoom, layout: 'layout' in o ? o.layout : null, maxChildren: o.maxChildren, sizes: o.sizes }; })()""")


def c_v3_options_live(b, S0, engine):
    """D1/D2: the live map has no v3 key, so the options createGraph gets are those of main: no `layout` key, no `frameMin`, the zoom group
    is exactly {fitMin: 1}, and the other options are the same keys."""
    if engine != "double":
        return                       # the real engine does not keep its arguments; the double is the seam that records them
    pg = Pg(b, S0.base + "graph/index.html", 1280, 900).settled()
    o = options_seen(pg)
    assert o["keys"] == ["loadChildren", "maxChildren", "renderFace", "roots", "sizes", "zoom"], o["keys"]
    assert o["layout"] is None, o["layout"]
    assert o["zoom"] == {"fitMin": 1}, o["zoom"]
    assert o["maxChildren"] == 40, o["maxChildren"]
    pg.csp_clean()
    pg.close()


def c_v3_options_skeleton(b, S0, engine):
    """D1/D2/D3 on the skeleton (data v3): createGraph gets layout {siblings: column} and zoom {fitMin: 1, frameMin: 1} (the page's own
    fitMin kept, frameMin merged in); the links the engine is handed for sk-group-a are the two in the reduction, not the shortcut."""
    if engine != "double":
        return
    root = tempfile.mkdtemp(prefix="pg-v3-")
    assemble.assemble(root, engine, fix="skeleton")
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        o = options_seen(pg)
        assert o["keys"] == ["layout", "loadChildren", "maxChildren", "renderFace", "roots", "sizes", "zoom"], o["keys"]
        assert o["layout"] == {"siblings": "column"}, o["layout"]
        assert o["zoom"] == {"fitMin": 1, "frameMin": 1}, o["zoom"]
        links = pg.ev("document.getElementById('graph').__options.loadChildren('sk-group-a').then(ks => ks.map(k => [k.id, k.links.map(l => l.to)]))")
        assert links == [["sk-file-1", ["sk-file-2"]], ["sk-file-2", ["sk-file-3"]], ["sk-file-3", []]], links
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()


def c_v3_refusals(b, S0, engine):
    """D1/D2: a bad sibling_layout is a refusal (the fallback) on either engine; and (real engine only) open_scale_floor 2, above the
    engine's open-framing cap, makes createGraph throw a TypeError, which the page's one setup catch turns into the same fallback as its other
    start failures (the cases 'fallback on a 404 step file' and 'K2 ... unclassified' end the same way); a floor of 1 is a control that opens the map."""
    def run(edit, want_map):
        root = tempfile.mkdtemp(prefix="pg-v3r-")
        assemble.assemble(root, engine, fix="skeleton", index_edit=edit)
        S = Served(root)
        try:
            pg = Pg(b, S.base + "graph/index.html", 1280, 900)
            if want_map:
                pg.settled()
                assert pg.ev("!!document.getElementById('graph-layer')") and pg.ev("document.querySelector('[data-node=\"sk-part\"]') !== null")
            else:
                pg.wait("!document.getElementById('graph-layer')", 6000)
                assert pg.page.is_visible("#graph-fallback") and pg.page.is_visible("#graph-cards")
                assert pg.ev("document.querySelectorAll('#graph-cards article').length") == 10
            pg.close()
        finally:
            S.stop()
    run(lambda i: i.__setitem__("sibling_layout", "rows"), False)
    run(lambda i: i.__setitem__("open_scale_floor", 0), False)
    run(lambda i: i.__setitem__("open_scale_floor", 1), True)
    if engine == "real":
        run(lambda i: i.__setitem__("open_scale_floor", 2), False)


START_CALL = "start(document, { createGraph, fetch: (address) => fetch(address) });"


def expose_failure(src):
    """Test-only: the page keeps the reason of a failed start in the object start() returns, and nothing reads it; hang it on <html> so a case can."""
    assert START_CALL in src, "the page's last line is not the one this case rewrites"
    return src.replace(START_CALL, START_CALL[:-1] + ".then((f) => { if (f.reason !== null) document.documentElement.setAttribute('data-failure', f.reason); });")


def spoil_card_height(src):
    """Test-only: make another option bad (the card height), so the engine refuses for a reason that is not the floor."""
    assert "nodeH: 140, gapY: 56" in src, "CARD_SIZES edit did not match"
    return src.replace("nodeH: 140, gapY: 56", "nodeH: -1, gapY: 56")


def floor_run(b, engine, floor, spoil=False):
    """Boot the skeleton with an open_scale_floor of `floor`; returns the failure reason the page recorded ('' when it booted)."""
    root = tempfile.mkdtemp(prefix="pg-v3f-")
    mut = (lambda src: spoil_card_height(expose_failure(src))) if spoil else expose_failure
    assemble.assemble(root, engine, fix="skeleton", index_edit=lambda i: i.__setitem__("open_scale_floor", floor), mutate={os.path.join("page", "app.js"): mut})
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900)
        pg.wait("document.documentElement.hasAttribute('data-failure') || document.querySelector('[data-node=\"sk-part\"]') !== null", 6000)
        if pg.ev("document.documentElement.hasAttribute('data-failure')"):
            reason = pg.ev("document.documentElement.getAttribute('data-failure')")
            assert pg.page.is_visible("#graph-fallback") and pg.page.is_visible("#graph-cards")
        else:
            reason = ""
        pg.close()
        return reason
    finally:
        S.stop()


def c_v3_floor_named(b, S0, engine):
    """98 round 4 (real engine only; the double does not check options): an open_scale_floor below zoom.min (0.01, 0.05) or above the open-framing cap
    (1.3, 2) is the fallback with the reason `bad-scale-floor` recorded, the page's own refusal made by the engine's own rule (checkOptions); never the
    engine's TypeError text. A floor of 1 is the control and boots."""
    if engine != "real":
        return
    for f in (0.01, 0.05, 1.3, 2):
        r = floor_run(b, engine, f)
        assert r.startswith("bad-scale-floor: ") and str(f) in r, (f, r)
        assert "graph options" not in r, r
    assert floor_run(b, engine, 1) == ""


def c_v3_floor_valid_other_bad(b, S0, engine):
    """98 round 4 (real engine only): a VALID floor (1) beside another bad option (the card height, made -1 by a test-only edit of app.js) is a plain
    start failure with the engine's own text, never bad-scale-floor: the floor is blamed only when taking it away makes the engine accept."""
    if engine != "real":
        return
    r = floor_run(b, engine, 1, spoil=True)
    assert r != "" and not r.startswith("bad-scale-floor"), r
    assert "sizes.nodeH" in r, r


def c_backtick_title(b, S0, engine):
    """A6 in the browser: the skeleton fixture's sk-file-4 is titled with a backtick span. Its face shows a <code> element INSIDE the
    3-line clamp (the span is in view and the title has no backtick character), at the title's size, and the breadcrumb shows a span in an ancestor's title the same way."""
    root = tempfile.mkdtemp(prefix="pg-bt-")
    assemble.assemble(root, engine, fix="skeleton")
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        at_hash(pg, "sk-file-4")
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'sk-file-4'", 6000)
        r = pg.ev("""(() => {
          const t = document.querySelector('[data-node="sk-file-4"] .face-title'), c = t.querySelector('code');
          const tr = t.getBoundingClientRect(), cr = c.getBoundingClientRect();
          const bc = document.querySelector('#graph-crumbs .crumb-here'), lis = [...document.querySelectorAll('#graph-crumbs li')];
          const gc = lis[lis.length - 1].querySelector('code');
          return { text: t.textContent, code: c.textContent, n: t.querySelectorAll('code').length, size: parseFloat(getComputedStyle(c).fontSize),
                   tsize: parseFloat(getComputedStyle(t).fontSize), inside: cr.top >= tr.top - 1 && cr.bottom <= tr.bottom + 1 && cr.right <= tr.right + 1,
                   ch: t.clientHeight, sh: t.scrollHeight, crumb: bc && bc.textContent, crumbs: lis.map(e => e.textContent), crumbCode: gc && gc.textContent };
        })()""")
        assert r["text"] == "The second moments of the operators P* s P, and good forms", r
        assert r["code"] == "P* s P" and r["n"] == 1 and r["inside"], r
        assert r["size"] >= 15 and r["size"] == r["tsize"], r
        assert r["sh"] <= r["ch"] + 1, ("the title is clipped", r)
        # the breadcrumb stops at the parent, and its group title carries a span as code too
        assert r["crumb"] is None, r
        assert r["crumbs"] == ["Part sk-part", "Files under Formalism/Basic"] and r["crumbCode"] == "Formalism/Basic", r
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()


def c_sheet_status_level(b, S, engine):
    """P7 at the sheet's own level: showCard with status null (or empty) builds no .sheet-status; a non-empty status builds exactly
    today's element, directly after the claim; close() removes it, and with none it still puts the article home."""
    pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
    js = """import('./page/sheet.js').then(m => {
      const d = document, mk = (t, c) => { const e = d.createElement(t); if (c) e.className = c; d.body.appendChild(e); return e; };
      const out = {};
      for (const [label, status] of [['null', null], ['empty', ''], ['text', 'Statement read \\u00b7 Proof read']]) {
        const parts = { root: mk('div'), crumbs: mk('div'), tools: mk('div'), body: mk('div'), closeButton: mk('button') };
        parts.root.hidden = true;
        const strings = { open_parts: 'o', close_parts: 'c', claim_more: 'm', claim_less: 'l', crumb_label: 'x' };
        const hooks = { closeButton() {}, go() {}, openParts() {}, closeParts() {} };
        const sheet = m.createSheet(parts, strings, hooks, new AbortController().signal);
        const home = mk('div');
        const art = d.createElement('article'); art.id = 'z-' + label;
        art.innerHTML = '<h3 class="claim">T</h3><p class="note">n</p>';
        home.appendChild(art);
        const ok = sheet.showCard(art, { id: art.id, status, canParts: false, partsOpen: false, sheetClass: '', crumbs: [{ id: art.id, title: 'T' }] });
        const claim = art.querySelector('.claim'), st = art.querySelectorAll('.sheet-status');
        const r = { ok, count: st.length, next: claim.nextElementSibling.className, tag: st[0] ? st[0].tagName : null, text: st[0] ? st[0].textContent : null };
        r.closed = sheet.close();
        r.after = art.querySelectorAll('.sheet-status').length;
        r.home = art.parentNode === home;
        out[label] = r;
      }
      return out;
    })"""
    r = pg.ev(js)
    for label in ("null", "empty"):
        assert r[label]["ok"] and r[label]["count"] == 0 and r[label]["next"] == "note", (label, r[label])
        assert r[label]["closed"] and r[label]["home"], (label, r[label])
    t = r["text"]
    assert t["ok"] and t["count"] == 1 and t["next"] == "sheet-status" and t["tag"] == "P" and t["text"] == "Statement read \u00b7 Proof read", t
    assert t["closed"] and t["after"] == 0 and t["home"], t
    pg.csp_clean()
    pg.close()


def c_look_override(b, S, engine):
    """P6/F1: part, group and file keep their marks over s-none and s-census whatever the source order; the three are told apart by BAR
    POSITION, never by ring count (part: solid 2 px with a 6 px TOP bar; group: solid 2 px, no bar; file: solid 1 px with a 4 px LEFT bar),
    none dashed; the key's swatches carry the same marks as their faces; each kind SELECTED has a ring gap of 3 px so the ring never
    touches the box border; a theorem with s-none is still dashed and a selected live-map card keeps the engine's own gap (control)."""
    root = tempfile.mkdtemp(prefix="pg-look-")
    assemble.assemble(root, engine, fix="skeleton")
    S2 = Served(root)
    pg = Pg(b, S2.base + "graph/index.html", 1280, 900).settled()
    js = """(() => {
      const mk = (c) => { const e = document.createElement('div'); e.className = c; e.style.cssText = 'position:absolute;left:-999px;top:0;width:50px;height:50px'; document.body.appendChild(e); return e; };
      const g = (c) => { const s = getComputedStyle(mk(c)); return { style: s.borderTopStyle, w: [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth], bg: s.backgroundColor, radius: s.borderTopLeftRadius }; };
      const out = { plain: g('face k-theorem s-read'), thmNone: g('face k-theorem s-none'), thmCensus: g('face k-theorem s-census') };
      for (const k of ['part', 'group', 'file']) for (const s of ['', ' s-none', ' s-census']) out[k + s] = g('face k-' + k + s);
      return out;
    })()"""
    r = pg.ev(js)
    want = {"part": ["6px", "2px", "2px", "2px"], "group": ["2px", "2px", "2px", "2px"], "file": ["1px", "1px", "1px", "4px"]}
    for k, w in want.items():
        for s in ("", " s-none", " s-census"):
            f = r[k + s]
            assert f["style"] == "solid" and f["w"] == w, (k + s, f)
            assert f["bg"] == r["plain"]["bg"] and f["radius"] == "0px", (k + s, f, r["plain"])
    bars = {tuple(r[k + " s-none"]["w"]) for k in want}
    assert len(bars) == 3, bars
    assert r["thmNone"]["style"] == "dashed" and r["thmNone"]["bg"] != r["plain"]["bg"], r["thmNone"]
    assert r["thmCensus"]["style"] == "dotted" and r["thmCensus"]["w"][0] == "3px", r["thmCensus"]
    # the key's swatches show the same marks as the faces
    pg.page.click("#graph-key")
    wait_sheet(pg, True)
    sw = pg.ev("""[...document.querySelectorAll('#graph-sheet-body .key-content .swatch')].map(e => { const s = getComputedStyle(e);
      return { cls: e.className, style: s.borderTopStyle, w: [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth] }; })""")
    assert [x["cls"] for x in sw] == ["swatch k-part", "swatch k-group", "swatch k-file"], sw
    for x, k in zip(sw, ("part", "group", "file")):
        f = r[k + " s-none"]
        assert (x["style"], x["w"]) == (f["style"], f["w"]), (k, x, f)
    pg.page.click("#graph-sheet-close")
    wait_sheet(pg, False)
    # the selection ring: 3 px gap for each of the three kinds, on a really selected node
    for card, kind in (("sk-part", "part"), ("sk-group-a", "group"), ("sk-file-1", "file")):
        at_hash(pg, card)
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === %s" % json.dumps(card), 6000)
        pg.wait("document.querySelectorAll('.ge-selected').length === 1", 4000)
        got = pg.ev("""(() => { const n = document.querySelector('.ge-selected'); return [n.getAttribute('data-node'), getComputedStyle(n).outlineOffset, getComputedStyle(n).outlineStyle, n.querySelector('.face').className]; })()""")
        assert got[0] == card and got[1] == "3px" and ("k-" + kind) in got[3], got
        assert got[2] == ("solid" if engine == "real" else "none"), got       # the real engine's own 3 px ring; the double has no stylesheet
    pg.csp_clean()
    pg.close()
    S2.stop()


def c_live_controls(b, S0, engine):
    """The live map is unchanged (F1, F2, F4 controls): a selected card keeps the ring gap an unselected node has (the engine's own: 2 px
    from engine.css on the real engine, 0 on the double, which has no stylesheet), a closed card with children keeps the '{n} parts' foot,
    and the breadcrumb lists the open card itself as its last entry, after its ancestors."""
    pg = Pg(b, S0.base + "graph/index.html", 1280, 900).settled()
    assert pg.ev("document.querySelector('[data-node=\"goal-chain\"] .face-foot').textContent") == "6 parts"
    gap = pg.ev("getComputedStyle(document.querySelector('[data-node=\"goal-chain\"]')).outlineOffset")
    assert gap == ("2px" if engine == "real" else "0px"), gap
    at_hash(pg, "a1-a-1")
    pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a1-a-1'", 6000)
    pg.wait("document.querySelectorAll('.ge-selected').length === 1", 4000)
    sel = pg.ev("(() => { const n = document.querySelector('.ge-selected'); return [n.getAttribute('data-node'), getComputedStyle(n).outlineOffset]; })()")
    assert sel == ["a1-a-1", gap], sel
    crumbs = pg.ev("[...document.querySelectorAll('#graph-crumbs li')].map(e => e.textContent)")
    assert len(crumbs) == 4 and [c.endswith(t) for c, t in zip(crumbs, ["goal-chain", "a1", "a1-a", "a1-a-1"])] == [True] * 4, crumbs
    assert pg.ev("document.querySelectorAll('#graph-crumbs .crumb-here').length") == 1
    assert pg.ev("document.querySelector('#graph-crumbs .crumb-here').textContent") == crumbs[-1]
    pg.csp_clean()
    pg.close()


def c_key_real_rows(b, S0, engine):
    """P4: the live map's key is what it was: both headings, the three kinds then the three states, in the file's order."""
    pg = Pg(b, S0.base + "graph/index.html", 1280, 900).settled()
    pg.page.click("#graph-key")
    wait_sheet(pg, True)
    heads = pg.ev("[...document.querySelectorAll('#graph-sheet-body .key-content h2')].map(e => e.textContent)")
    rows = pg.ev("[...document.querySelectorAll('#graph-sheet-body .key-content li')].map(e => e.textContent)")
    assert heads == ["Colour and shape: what Lean declares", "Frame: what we have read"], heads
    assert rows == ["Theorem: a result the Lean code proves", "Definition: a named object or statement", "Structure: a bundle of named fields",
                    "Statement read", "Statement counted by a program", "Statement not read"], rows
    assert pg.ev("document.querySelectorAll('#graph-sheet-body .key-content p').length") == 0, "the live map has no key note"
    pg.csp_clean()
    pg.close()


# ----------------------------------------------------------------- the parts button follows the SHOWN card, not the engine's events (K1)

def open_on_map(pg, engine, node_id, child_id, wait=True):
    """Open a node on the MAP while the sheet is up: the double does what a semantic zoom does; the real engine is zoomed with
    ctrl + wheel over the node until it opens itself. wait=False returns without waiting for the child (a load that is meant to fail)."""
    if engine == "double":
        pg.ev("document.getElementById('graph').__open(%s)" % json.dumps(node_id))
    else:
        x, y, w, h = center(pg, '[data-node="%s"] .face' % node_id)
        under = pg.ev("(() => { const e = document.elementFromPoint(%f, %f); return !!(e && e.closest('.ge-stage')); })()" % (x, y))
        assert under, "the node to zoom is not reachable on the map (covered by the sheet)"
        pg.page.mouse.move(x, y)
        pg.page.keyboard.down("Control")
        try:
            for _ in range(60):
                pg.page.mouse.wheel(0, -160)
                pg.page.wait_for_timeout(40)
                if pg.ev("document.querySelector('[data-node=\"%s\"]') !== null" % child_id):
                    break
        finally:
            pg.page.keyboard.up("Control")
    if wait:
        pg.wait("document.querySelector('[data-node=\"%s\"]') !== null" % child_id, 6000)


def c_parts_button_follows_shown(b, S, engine):
    """A's sheet is open (the map stays visible), B is opened on the map: A's button still reads 'Open its parts' and its click
    opens A's parts. (An engine open or close event for another id changes nothing in the sheet.)"""
    pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
    label = lambda: pg.ev("(() => { const t = document.querySelector('#graph-sheet-tools .sheet-tool'); return t ? t.textContent : null; })()")
    tap(pg, "goal-chain")
    wait_sheet(pg, True)
    assert shown_id(pg) == "goal-chain" and label() == "Open its parts", label()
    open_on_map(pg, engine, "inputs", "b1")
    assert shown_id(pg) == "goal-chain", "the sheet still shows A"
    assert label() == "Open its parts", ("B's open flipped A's button", label())
    assert pg.ev("document.querySelector('[data-node=\"a1\"]') === null"), "A's parts are not open yet"
    pg.page.click("#graph-sheet-tools .sheet-tool")
    pg.wait("document.querySelector('[data-node=\"a1\"]') !== null", 6000)
    assert pg.ev("document.querySelector('[data-node=\"b1\"]') !== null"), "B stayed open"
    # and A's button now reads 'Close its parts' when A is shown again; closing B on the map (double) leaves it alone
    tap(pg, "goal-chain")
    wait_sheet(pg, True)
    assert label() == "Close its parts", label()
    if engine == "double":
        pg.ev("document.getElementById('graph').__close('inputs')")
        pg.page.wait_for_timeout(150)
        assert label() == "Close its parts", ("B's close flipped A's button", label())
    pg.csp_clean()
    pg.close()


# ------------------------------------------------------------ a failure to load a step's parts, split by CLASS (K2)

PARTS_FAILED = "The parts of this step could not be opened; tap it to try again."
LINK_REFUSED = "That address does not name a step on this map."
SECRET = "SECRET-BODY-12345"


def fail_step(pg, step_id, mode):
    """Make the step file fail from the browser's side: 'abort' (transport: the fetch rejects), an int (that status, with a body that
    must never reach the page), 'garbage' (200, not JSON), 'invalid' (200, JSON that breaks the contract)."""
    pat = "**/graph/step/%s.json" % step_id

    def handler(route):
        if mode == "abort":
            route.abort()
        elif mode == "garbage":
            route.fulfill(status=200, content_type="application/json", body="this is not json " + SECRET)
        elif mode == "invalid":
            route.fulfill(status=200, content_type="application/json", body=json.dumps({"format": 2, "note": SECRET}))
        else:
            route.fulfill(status=int(mode), content_type="text/plain", body="server says " + SECRET)
    pg.page.route(pat, handler)
    return pat


def notice_text(pg):
    return pg.ev("(() => { const n = document.getElementById('graph-notice'); return n.hidden ? null : n.textContent; })()")


def no_leak(pg):
    assert SECRET not in pg.ev("document.documentElement.outerHTML"), "a server-supplied string reached the page"


def c_load_failure_go(b, S0, engine, mode):
    """B is reached by an address (the load happens in go()). Transport (an aborted fetch, a 5xx) is a notice, the open card A stays
    open and intact, B stays closed; a retry once the server answers opens B. A 4xx stays the refused-link notice. Data that
    ARRIVED and is invalid is the fallback."""
    root = tempfile.mkdtemp(prefix="pg-k2go-")
    assemble.assemble(root, engine)
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        tap(pg, "goal-chain")
        wait_sheet(pg, True)
        pat = fail_step(pg, "a1", mode)
        at_hash(pg, "a1")
        if mode in ("garbage", "invalid"):
            pg.wait("!document.getElementById('graph-layer')", 6000)
            assert pg.page.is_visible("#graph-fallback") and pg.ev("document.querySelectorAll('#graph-cards article').length") == 23
            no_leak(pg)
        else:
            pg.wait("!document.getElementById('graph-notice').hidden", 6000)
            want = LINK_REFUSED if mode == 404 else PARTS_FAILED
            assert notice_text(pg) == want, (mode, notice_text(pg))
            assert pg.ev("document.getElementById('graph-notice').childElementCount") == 0
            assert pg.ev("!!document.getElementById('graph-layer')") and pg.ev("document.getElementById('graph-fallback').hidden"), "no fallback for a transport failure"
            assert sheet_open(pg) and shown_id(pg) == "goal-chain", "A's sheet is still open"
            assert pg.ev("document.getElementById('graph-sheet-body').childElementCount") == 1
            assert pg.ev("document.querySelector('#graph-sheet-body .sheet-status') !== null"), "A's status line is intact"
            assert pg.ev("document.querySelector('[data-node=\"a1\"]') === null"), "B stays closed (nothing was revealed)"
            no_leak(pg)
            pg.page.unroute(pat)                                         # the server answers now; the retry is the reader's
            pg.ev("location.hash = ''")
            at_hash(pg, "a1")
            pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'a1'", 6000)
            assert pg.ev("document.getElementById('graph-notice').hidden")
            assert pg.ev("document.querySelector('[data-node=\"a1\"]') !== null")
        assert not [c for c in pg.console if c[0] == "pageerror"]
        pg.close()
    finally:
        S.stop()


def c_load_failure_engine(b, S0, engine, mode):
    """B's parts are opened ON THE MAP (the engine loads B's step, which no card opening has fetched yet: a card opened on the sheet loads its own
    step file, so the sheet's parts button always finds it cached): same split, through the engine's load-failed event."""
    root = tempfile.mkdtemp(prefix="pg-k2eng-")
    assemble.assemble(root, engine)
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        tap(pg, "goal-chain")
        wait_sheet(pg, True)
        pg.page.click("#graph-sheet-tools .sheet-tool")                  # goal-chain's parts (already loaded)
        wait_sheet(pg, False)
        pg.wait("document.querySelector('[data-node=\"a1\"]') !== null", 6000)
        pat = fail_step(pg, "a1", mode)
        open_on_map(pg, engine, "a1", "a1-a", wait=False)               # open a1's parts on the map: its step file is fetched now
        if mode in ("garbage", "invalid"):
            pg.wait("!document.getElementById('graph-layer')", 6000)
            assert pg.page.is_visible("#graph-fallback") and pg.ev("document.querySelectorAll('#graph-cards article').length") == 23
            no_leak(pg)
        else:
            pg.wait("!document.getElementById('graph-notice').hidden", 6000)
            assert notice_text(pg) == PARTS_FAILED, (mode, notice_text(pg))
            assert pg.ev("document.getElementById('graph-notice').childElementCount") == 0
            assert pg.ev("!!document.getElementById('graph-layer')") and pg.ev("document.getElementById('graph-fallback').hidden")
            assert pg.ev("document.querySelector('[data-node=\"a1\"]') !== null and document.querySelector('[data-node=\"a1-a\"]') === null".replace(" and ", " && ")), "a1 stays closed"
            no_leak(pg)
            pg.page.unroute(pat)
            tap(pg, "a1")                                                # tapped again, by the reader
            wait_sheet(pg, True)
            assert pg.ev("document.getElementById('graph-notice').hidden"), "the card opening clears the notice"
            pg.page.click("#graph-sheet-tools .sheet-tool")
            pg.wait("document.querySelector('[data-node=\"a1-a\"]') !== null", 6000)
        assert not [c for c in pg.console if c[0] == "pageerror"]
        pg.close()
    finally:
        S.stop()


def c_load_failure_unclassified(b, S0, engine, which):
    """Anything the allow-list does not name is the fallback: a DataError with an unknown code, and a plain Error whose message
    imitates a transport code."""
    throw = {"unknown-code": 'throw new DataError("weird-code", "x");', "plain-error": 'throw new Error("fetch-failed: imitation");'}[which]

    def mut(text):
        old = "    const f = await loadStep(id);\n    return f.children.map("
        assert old in text
        return text.replace(old, '    if (id === "a1") { ' + throw + " }\n" + old)
    root = tempfile.mkdtemp(prefix="pg-k2un-")
    assemble.assemble(root, engine, mutate={os.path.join("page", "data.js"): mut})
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        tap(pg, "goal-chain")
        wait_sheet(pg, True)
        pg.page.click("#graph-sheet-tools .sheet-tool")
        wait_sheet(pg, False)
        pg.wait("document.querySelector('[data-node=\"a1\"]') !== null", 6000)
        tap(pg, "a1")
        wait_sheet(pg, True)
        pg.page.click("#graph-sheet-tools .sheet-tool")
        pg.wait("!document.getElementById('graph-layer')", 6000)
        assert pg.page.is_visible("#graph-fallback") and pg.ev("document.querySelectorAll('#graph-cards article').length") == 23
        pg.close()
    finally:
        S.stop()


# ------------------------------------------------------ the sheet is outside the scaled map: its text is at reading size (K3)

def c_sheet_text_unscaled(b, S, engine):
    """375 x 667, Show all (the map shrinks), tap a card: the moved article's claim is >= 15 px and rendered at scale 1, and the sheet bar
    (crumbs, Close) is rendered at scale 1 too. The sheet is not inside the engine's scaled world."""
    pg = Pg(b, S.base + "graph/index.html", 375, 667, mobile=True).settled()
    pg.page.click("#graph-show-all")
    pg.page.wait_for_timeout(400)
    k = pg.ev("""(() => { const w = document.querySelector('#graph .ge-world'); if (!w) return 1;
        const m = /scale\\(([-0-9.e]+)\\)/.exec(w.getAttribute('style') || ''); return m ? parseFloat(m[1]) : 1; })()""")
    print("   show all at 375 x 667 (%s): map scale %.3f" % (engine, k))
    if engine == "real":
        assert k < 1, ("the map did not shrink, so this case would pin nothing", k)
    tap(pg, "goal-chain")
    wait_sheet(pg, True)
    r = pg.ev("""(() => { const sc = (e) => { const r = e.getBoundingClientRect(); return e.offsetHeight ? r.height / e.offsetHeight : 1; };
        const claim = document.querySelector('#graph-sheet-body .claim'), close = document.getElementById('graph-sheet-close');
        const crumb = document.querySelector('#graph-crumbs .crumb-here'), bar = document.querySelector('.sheet-bar');
        return {claimPx: parseFloat(getComputedStyle(claim).fontSize), claimScale: sc(claim), closeScale: sc(close), crumbScale: sc(crumb), barScale: sc(bar),
          sheetInWorld: !!document.getElementById('graph-sheet').closest('.ge-world'), closeH: close.getBoundingClientRect().height}; })()""")
    assert r["claimPx"] >= 15 and abs(r["claimScale"] - 1) < 0.02, r
    assert abs(r["closeScale"] - 1) < 0.02 and abs(r["crumbScale"] - 1) < 0.02 and abs(r["barScale"] - 1) < 0.02, r
    assert not r["sheetInWorld"] and r["closeH"] >= 44, r
    pg.csp_clean()
    pg.close()


# ------------------------------------------------ the first view never zooms below scale 1; a cue says the map goes on (R3a)

VIEWPORTS = [(390, 844), (375, 667), (360, 640), (320, 568)]

FIRST_VIEW_JS = """(() => { const stage = document.getElementById('graph'), sr = stage.getBoundingClientRect();
  const w = stage.querySelector('.ge-world'); let k = 1, from = 'none (the double has no camera)';
  if (w) { const m = /scale\\(([-0-9.e]+)\\)/.exec(w.getAttribute('style') || ''); if (!m) throw new Error('no scale'); k = parseFloat(m[1]); from = 'ge-world'; }
  const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  const texts = [];
  for (const f of stage.querySelectorAll('.face')) {
    const tw = document.createTreeWalker(f, NodeFilter.SHOW_TEXT); let n;
    while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement, r = e.getBoundingClientRect();
      texts.push({cls: e.className, title: !!e.closest('.face-title'), size: parseFloat(getComputedStyle(e).fontSize), rendered: e.offsetHeight ? r.height / e.offsetHeight : 1}); }
  }
  return {k, from, stage: [sr.left, sr.top, sr.right, sr.bottom], texts,
    nodes: [...stage.querySelectorAll('[data-node]')].map((n) => [n.getAttribute('data-node')].concat(box(n))),
    strokes: [...stage.querySelectorAll('.ge-link')].map(box), heads: [...stage.querySelectorAll('.ge-head')].map(box)}; })()"""


def first_view_numbers(pg):
    return pg.ev(FIRST_VIEW_JS)


def cue_form(stage, nodes, strokes, heads=(), count_heads=False):
    """The continuation cue (the reader seat's rule 3a): exactly TWO forms; returns which one holds, or None.
      'card'    a card box crosses the stage's bottom edge;
      'stroke'  a link STROKE box (the `.ge-link` bars) crosses the bottom edge.
    The arrowhead square (`.ge-head`) is not a cue: the engine draws it as a directionless square under the card above. A clean gap
    at the bottom, or a head square alone near the edge, is None. (`count_heads` exists only for the control that shows the negative
    control catches a predicate which lets a head square count.)
    stage = [l, t, r, b]; every other box is [l, t, r, b]."""
    sb = stage[3]
    crosses = lambda x: x[1] < sb - 1 and x[3] > sb + 1
    if any(crosses(n) for n in nodes):
        return "card"
    if any(crosses(x) for x in strokes):
        return "stroke"
    if count_heads and any(x[3] > sb - 12 and x[1] < sb for x in heads):
        return "head square (a mutant)"
    return None


# Viewports where NO cue form holds, stated and asserted as such until the engine has an option that guarantees a peek of what lies
# below. Key = (engine, width, height). If the geometry changes and a cue appears there, or any other viewport loses its cue, a
# case goes red and this list must be edited on purpose.
KNOWN_NO_CUE = {
    ("real", 360, 640): "frame bottom lands 2 px below the last visible link head; peek guarantee is a later engine option",
}


def c_first_view(b, S0, engine, w, h, mutate=None, measure="camera", exceptions=None):
    """The first frame at w x h, on the real fixture. Every face text at its size EFFECTIVE at the first fit (computed font-size x the
    engine's camera scale, read from the world element, no allowance; measure='rendered' reads the rendered ratio instead): the title
    >= 15 px, every other >= 14. The top of the drawing is in view. Whenever a top step is not wholly in view, a continuation cue sits
    inside the frame touching the bottom edge: part of a card or a link stroke whose box crosses the stage's bottom edge. The named
    exceptions (KNOWN_NO_CUE) are asserted the other way round."""
    known = KNOWN_NO_CUE if exceptions is None else exceptions
    root = tempfile.mkdtemp(prefix="pg-view-")
    assemble.assemble(root, engine, mutate=mutate)
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", w, h, mobile=True).settled()
        r = first_view_numbers(pg)
        sl, st, sr_, sb = r["stage"]
        title = [t for t in r["texts"] if t["title"]][0]
        scale = r["k"] if measure == "camera" else title["rendered"]
        print("   first view %dx%d (%s): scale %.3f; title %.2f px, other text %.2f px effective" % (
            w, h, engine, scale, title["size"] * scale, min(t["size"] for t in r["texts"] if not t["title"]) * scale))
        low = []
        for t in r["texts"]:
            eff = t["size"] * (r["k"] if measure == "camera" else t["rendered"])
            if eff < (15.0 if t["title"] else 14.0):
                low.append((t["cls"], round(eff, 2)))
        assert not low, ("face text below its size at the first fit", low)
        nodes = {n[0]: n[1:] for n in r["nodes"]}
        assert sorted(nodes) == ["bounds", "goal-chain", "inputs"], sorted(nodes)
        top = nodes["goal-chain"]
        assert top[1] >= st - 1 and top[1] < sb - 20, ("the top of the drawing is not in view", top, r["stage"])
        inside = lambda n: n[1] >= st - 1 and n[3] <= sb + 1
        all_in = all(inside(n) for n in nodes.values())
        form = None if all_in else cue_form(r["stage"], list(nodes.values()), r["strokes"])
        if (engine, w, h) in known:
            assert not all_in and form is None, ("a KNOWN EXCEPTION no longer holds: a cue appeared or every top step is in view; edit KNOWN_NO_CUE on purpose", engine, w, h, form, r["stage"])
            print("   cue (%s %dx%d): KNOWN EXCEPTION, no cue form holds (%s)" % (engine, w, h, known[(engine, w, h)]))
        elif all_in:
            print("   cue (%s %dx%d): none needed, every top step is in view" % (engine, w, h))
        else:
            print("   cue (%s %dx%d): %s" % (engine, w, h, form))
            assert form, ("a top step is out of view and no cue crosses the bottom edge (not a named exception): a clean gap reads as the end of the map", r["stage"], nodes, r["heads"][-2:])
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()


def c_cue_predicate_control(b=None, S0=None, predicate=None):
    """Controls for the cue predicate, on synthetic frames (no browser). Negative: a clean gap below the last visible card; a head square
    alone near (or across) the edge; a stroke that only starts at the edge. Positive: a card crossing, a stroke crossing."""
    f = predicate or cue_form
    stage = [0, 0, 360, 640]
    card = lambda top, bottom: [30, top, 330, bottom]
    assert f(stage, [card(300, 600), card(100, 240)], [[180, 240, 182, 300]], [[176, 590, 184, 598]]) is None, "a clean gap is not a cue"
    assert f(stage, [card(100, 240)], [], [[176, 240, 184, 248]]) is None, "a head square far above the edge is not a cue"
    assert f(stage, [card(100, 630)], [], [[176, 630, 184, 638]]) is None, "a head square alone, 2 px above the edge, is not a cue"
    assert f(stage, [card(100, 630)], [], [[176, 628, 184, 643]]) is None, "a head square alone, across the edge, is not a cue"
    assert f(stage, [card(100, 240)], [[180, 640, 182, 658]], []) is None, "a stroke that only starts at the edge does not cross it"
    assert f(stage, [card(500, 700)], [], []) == "card"
    assert f(stage, [card(100, 240)], [[180, 600, 182, 680]], []) == "stroke"
    assert f(stage, [card(100, 630)], [[180, 630, 182, 660]], [[176, 630, 184, 638]]) == "stroke"


def c_cue_mutant(b=None):
    """Control for the control: a predicate that lets a head square count is caught by the negative control."""
    lenient = lambda stage, nodes, strokes, heads: cue_form(stage, nodes, strokes, heads, count_heads=True)
    caught = False
    try:
        c_cue_predicate_control(predicate=lenient)
    except AssertionError as e:
        caught = True
        print("   head-square predicate caught by the negative control: %s" % str(e)[:80])
    assert caught, "MUTANT SURVIVED: the negative control accepts a head square as a cue"


def c_exception_list_mutant(b):
    """With the exception list emptied the 360 x 640 first view on the real engine is red (no cue form holds there); and with the list as
    it is, a viewport that is not listed but loses its cue would be red too (the other viewports assert a cue)."""
    red = False
    try:
        c_first_view(b, None, "real", 360, 640, exceptions={})
    except Exception as e:  # noqa: BLE001
        red = True
        print("   exception list emptied: 360x640 red: %s" % repr(e)[:100])
    assert red, "MUTANT SURVIVED: an empty exception list still passes 360 x 640"
    red = False
    try:
        c_first_view(b, None, "real", 375, 667, exceptions={("real", 375, 667): "wrongly listed"})
    except Exception as e:  # noqa: BLE001
        red = True
        print("   a viewport that has a cue, wrongly listed: red: %s" % repr(e)[:100])
    assert red, "MUTANT SURVIVED: a listed viewport that has a cue passes"


def c_show_all_whole_top_level(b, S, engine):
    """360 x 640: Show all frames the whole top level (the scale may go below 1)."""
    pg = Pg(b, S.base + "graph/index.html", 360, 640, mobile=True).settled()
    pg.page.click("#graph-show-all")
    pg.page.wait_for_timeout(500)
    r = first_view_numbers(pg)
    st, sb = r["stage"][1], r["stage"][3]
    nodes = {n[0]: n[1:] for n in r["nodes"]}
    print("   show all 360x640 (%s): scale %.3f" % (engine, r["k"]))
    for name, n in nodes.items():
        assert n[1] >= st - 1 and n[3] <= sb + 1, ("a top step is out of view after Show all", name, n, r["stage"])
    if engine == "real":
        assert r["k"] < 1, r["k"]
    pg.csp_clean()
    pg.close()


# ------------------------------------------- the sheet shows one status line of its own, not the list page's three (S5)

def disp(pg, sel):
    return pg.ev("""(() => { const a = document.querySelector('#graph-sheet-body article'); const e = a.querySelector(':scope > ' + %s);
        return e ? getComputedStyle(e).display : 'absent'; })()""" % json.dumps(sel))


def c_sheet_duplicates(b, S, engine):
    pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
    # (card, proof): a1 is proof read, a4 not read, a2 none (a definition)
    for card, proof in (("a1", "read"), ("a4", "not_read"), ("a2", "none"), ("a1", "read")):
        at_hash(pg, "")
        at_hash(pg, card)
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === %s" % json.dumps(card), 6000)
        got = (disp(pg, "p.status.statement"), disp(pg, "p.status.proof"), disp(pg, "p.roots-only"))
        assert disp(pg, "p.status.statement") == "none" and disp(pg, "p.roots-only") == "none", (card, proof, got)
        if proof == "none":
            assert disp(pg, "p.status.proof") not in ("none", "absent"), ("a proof-none card keeps the line that says why", card, got)
        else:
            assert disp(pg, "p.status.proof") == "none", (card, proof, got)
        assert pg.ev("getComputedStyle(document.querySelector('#graph-sheet-body .sheet-status')).display") != "none", "the page's own status line shows"
        assert pg.ev("document.getElementById('graph-sheet').classList.contains('sheet-proof-none')") == (proof == "none")
    pg.csp_clean()
    pg.close()


def c_fallback_keeps_lines(b, S0, engine):
    """The fallback page (after a failure) shows all three lines on every card."""
    root = tempfile.mkdtemp(prefix="pg-s5fb-")
    assemble.assemble(root, engine)
    S = Served(root)
    Handler.garbage = {"/graph/step/a1.json"}
    try:
        pg = Pg(b, S.base + "graph/index.html").settled()
        tap(pg, "a1") if False else None
        at_hash(pg, "a1")
        pg.wait("!document.getElementById('graph-layer')", 6000)
        for sel in ("p.status.statement", "p.status.proof", "p.roots-only"):
            shown = pg.ev("[...document.querySelectorAll('#graph-cards %s')].map(e => getComputedStyle(e).display)" % sel)
            assert len(shown) == 23 and all(d != "none" for d in shown), (sel, len(shown), set(shown))
        pg.close()
    finally:
        Handler.garbage = set()
        S.stop()


def c_scripts_off_keeps_lines(b, S):
    pg = Pg(b, S.base + "graph/index.html", js=False)
    for sel in ("p.status.statement", "p.status.proof", "p.roots-only"):
        shown = pg.page.eval_on_selector_all("#graph-cards " + sel, "els => els.map(e => getComputedStyle(e).display)")
        assert len(shown) == 23 and all(d != "none" for d in shown), (sel, len(shown), set(shown))
    pg.close()


# ------------------------------------------------------------------------- cases that need the REAL engine (camera, gestures)

def center(pg, sel):
    return pg.ev("(() => { const r = document.querySelector(%s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; })()" % json.dumps(sel))


def touch(pg, kind, pts):
    pg.cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": i} for i, (x, y) in enumerate(pts)]})


def c_real_drag(b, S):
    pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
    x, y, w, h = center(pg, '[data-node="goal-chain"] .face')
    pg.page.mouse.move(x, y)
    pg.page.mouse.down()
    pg.page.mouse.move(x + 60, y + 20, steps=6)
    pg.page.mouse.up()
    pg.page.wait_for_timeout(300)
    assert not sheet_open(pg), "a drag does not open a sheet"
    x, y, w, h = center(pg, '[data-node="goal-chain"] .face')
    pg.page.mouse.click(x, y)                       # a real, short click is one tap
    wait_sheet(pg, True)
    assert shown_id(pg) == "goal-chain"
    pg.csp_clean()
    pg.close()


def c_real_first_frame_390(b, S):
    pg = Pg(b, S.base + "graph/index.html", 390, 844, mobile=True).settled()
    stage = pg.ev("(() => { const r = document.getElementById('graph').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })()")
    assert stage[3] - stage[1] > 300, stage
    nodes = pg.ev("[...document.querySelectorAll('#graph [data-node]')].map(n => { const r = n.getBoundingClientRect(); return [n.getAttribute('data-node'), r.left, r.top, r.right, r.bottom]; })")
    ids = sorted(n[0] for n in nodes)
    assert ids == ["bounds", "goal-chain", "inputs"], ("no level opened by default: the top steps only", ids)
    for f in nodes:
        assert f[1] >= stage[0] - 1 and f[3] <= stage[2] + 1 and f[2] >= stage[1] - 1 and f[4] <= stage[3] + 1, ("a top card is not inside the first frame", f, stage)
    assert pg.ev("document.documentElement.scrollWidth") <= 390
    pg.csp_clean()
    pg.close()


def c_real_pinch(b, S):
    Handler.seen.clear()
    pg = Pg(b, S.base + "graph/index.html", 390, 844, mobile=True).settled()

    def pinch_on(sel, want):
        x, y, w, h = center(pg, sel)
        d = 40
        touch(pg, "touchStart", [(x - d / 2, y), (x + d / 2, y)])
        for step in range(1, 90):
            d = 40 + step * 4
            touch(pg, "touchMove", [(max(1, x - d / 2), y), (min(389, x + d / 2), y)])
            pg.page.wait_for_timeout(15)
            if pg.ev(want):
                break
        touch(pg, "touchEnd", [])
        pg.page.wait_for_timeout(200)
        return pg.ev(want)
    assert pinch_on('[data-node="goal-chain"] .face', "document.querySelector('[data-node=\"a1\"]') !== null"), "the pinch semantic-opened goal-chain"
    assert not sheet_open(pg), "a pinch opens no sheet"
    # pinch further into a child: its step file is requested by the semantic open
    Handler.seen.clear()
    assert pinch_on('[data-node="a1"] .face', "document.querySelector('[data-node=\"a1-a\"]') !== null"), "the pinch semantic-opened a1"
    assert any(u.startswith("/graph/step/a1.json") for u in Handler.seen), ("the step file was requested", Handler.seen)
    assert not sheet_open(pg)
    pg.csp_clean()
    pg.close()


SHEET = os.path.join("page", "sheet.js")
SHEET_MUTANTS = [
    ("close ignores a cancelling sheetclose", SHEET, "    if (ev.defaultPrevented) return false;\n", "", lambda b, S: c_close_routes(b, S, "double", "card")),
    ("close does not restore the details the list had open", SHEET, "    for (const x of rec.details) x.d.open = x.open;\n", "", c_sheet_r2),
    ("close leaves the status line in the article", SHEET, "    if (rec.status && rec.status.parentNode) rec.status.parentNode.removeChild(rec.status);\n", "", c_sheet_r2),
    ("close does not move the article home", SHEET, "        rec.home.parentNode.insertBefore(rec.node, rec.home);\n", "", c_sheet_r2),
    ("sheetcloserequest is not listened for", SHEET, '  root.addEventListener("sheetcloserequest", () => close(), { signal });\n', "", c_close_request),
]


def c_sheet_mutants(b):
    """Controls: a plausible-WRONG sheet (not the old code) must turn its own case red, while an unrelated case (first frame)
    stays green on the same build."""
    for name, rel, old, new, fn in SHEET_MUTANTS:
        def mut(text, old=old, new=new):
            assert old in text, "mutation site not found: " + old
            return text.replace(old, new)
        root = tempfile.mkdtemp(prefix="pg-mut-")
        assemble.assemble(root, "double", mutate={rel: mut})
        S = Served(root)
        try:
            red = False
            try:
                fn(b, S)
            except Exception:  # noqa: BLE001
                red = True
            assert red, "MUTANT SURVIVED: " + name
            c_first_frame(b, S, False)      # the unrelated case stays green on the mutated build
            print("   mutant red as required: " + name)
        finally:
            S.stop()


def c_hidden_strings_are_text(b):
    """No reader-facing word is a literal in the page code: every runtime word is replaced by a marker, and every text node
    the page code adds (faces, key, crumbs, status, buttons) is a marker or data."""
    def idx(i):
        for k in list(i["strings"]):
            i["strings"][k] = "«" + k + "»"
    root = tempfile.mkdtemp(prefix="pg-markers-")
    assemble.assemble(root, "double", index_edit=idx)
    S2 = Served(root)
    try:
        pg = Pg(b, S2.base + "graph/index.html", 1280, 900).settled()
        foot = pg.ev("document.querySelector('[data-node=\"goal-chain\"] .face-foot').textContent")
        assert foot == "«parts_n»".replace("{n}", "6"), foot
        pg.page.click("#graph-key")
        wait_sheet(pg, True)
        words = pg.ev("[...document.querySelectorAll('#graph-sheet-body .key-content h2, #graph-sheet-body .key-content li')].map(e => e.textContent)")
        assert all(w.startswith("«") and w.endswith("»") for w in words), words
        pg.page.click("#graph-sheet-close")
        tap(pg, "goal-chain")
        wait_sheet(pg, True)
        assert pg.ev("document.querySelector('#graph-crumbs nav').getAttribute('aria-label')") == "«crumb_label»"
        assert pg.ev("document.querySelector('#graph-sheet-body .sheet-status').textContent").startswith("«sheet_statement_read» · «sheet_proof_not_read»")
        tools = pg.ev("[...document.querySelectorAll('#graph-sheet-tools .sheet-tool')].map(x => x.textContent)")
        assert "«open_parts»" in tools, tools
        pg.csp_clean()
        pg.close()
    finally:
        S2.stop()


def build_hostile(root, payload, mutate=None):
    def idx(i):
        i["strings"]["parts_n"] = payload + " {n}"
        i["strings"]["sheet_statement_not_read"] = payload      # the last key row (states, in order)
        i["strings"]["sheet_statement_read"] = payload          # the sheet status of goal-chain: statement
        i["strings"]["sheet_proof_not_read"] = payload          # ... and proof

    def steps(st):
        for s in st.values():
            s["card"]["title"] = payload
            s["card"]["role"] = payload
            for c in s["children"]:
                c["title"] = payload
                c["role"] = payload
    return assemble.assemble(root, "double", index_edit=idx, step_edit=steps, mutate=mutate)


def run_hostile(b, mutate=None):
    fails = []
    for n, payload in enumerate(HOSTILE):
        root = tempfile.mkdtemp(prefix="pg-hostile-")
        build_hostile(root, payload, mutate)
        S = Served(root)
        try:
            f = hostile_cell(b, S, n, payload)
            fails.extend(f)
        finally:
            S.stop()
    return fails


def hostile_cell(b, S, n, payload):
    fails = []
    cell = "payload %d" % n
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900)
        pg.wait("document.getElementById('graph-cards').hidden === true || !document.getElementById('graph-layer')", 8000)
        q = lambda s: pg.ev("(() => { const e = document.querySelector(%s); return e ? e.textContent : null; })()" % json.dumps(s))
        if q('[data-node="goal-chain"] .face-title') != payload:
            fails.append(cell + ": face title is not the payload as text")
        if q('[data-node="goal-chain"] .face-role') != payload:
            fails.append(cell + ": face role is not the payload as text")
        if q('[data-node="goal-chain"] .face-foot') != payload + " 6":
            fails.append(cell + ": runtime word is not the payload as text")
        pg.page.click("#graph-key")
        last = pg.ev("(() => { const l = document.querySelectorAll('#graph-sheet-body .key-content li'); return l.length ? l[l.length - 1].textContent : null; })()")
        if last != payload:
            fails.append(cell + ": key word is not the payload as text")
        pg.page.click("#graph-sheet-close")
        tap(pg, "goal-chain")
        pg.page.wait_for_timeout(250)
        if q("#graph-crumbs .crumb-here") != payload + payload:
            fails.append(cell + ": breadcrumb is not role+title as text")
        if pg.ev("document.querySelectorAll('#graph-crumbs *').length") != 5:
            fails.append(cell + ": the breadcrumb has a different number of elements than the 5 it is built from")
        if (q("#graph-sheet-body .sheet-status") or "").split(" · ") != [payload, payload]:
            fails.append(cell + ": status words are not the payloads as text")
        if pg.ev("document.querySelectorAll('img, iframe, object, embed, [onerror], [onmouseover], [onclick], [onload]').length") != 0:
            fails.append(cell + ": an element or event handler appeared")
        if pg.ev("document.querySelectorAll('script').length") != 1:
            fails.append(cell + ": a script element appeared")
        if pg.dialogs:
            fails.append(cell + ": a dialog opened")
        if [c for c in pg.console if "Content Security Policy" in c[1] or c[0] == "pageerror"]:
            fails.append(cell + ": CSP violation or page error")
        pg.close()
    except Exception as e:  # noqa: BLE001
        fails.append(cell + ": threw " + repr(e)[:150])
    return fails


def c_hostile(b):
    fails = run_hostile(b)
    assert not fails, fails


def c_hostile_kind_state(b):
    """A hostile kind or state is a refusal (the fallback), never a class name, never markup."""
    for field in ("kind", "state"):
        for payload in HOSTILE:
            root = tempfile.mkdtemp(prefix="pg-hk-")

            def steps(st, f=field, p=payload):
                st["goal-chain"]["children"][0][f] = p
            assemble.assemble(root, "double", step_edit=steps)
            S = Served(root)
            try:
                pg = Pg(b, S.base + "graph/index.html")
                pg.wait("!document.getElementById('graph-layer')", 6000)
                assert pg.page.is_visible("#graph-fallback") and pg.page.is_visible("#graph-cards")
                assert pg.ev("document.querySelectorAll('img, [onerror], [onmouseover]').length") == 0
                assert pg.ev("document.querySelectorAll('script').length") == 1
                pg.csp_clean()
                pg.close()
            finally:
                S.stop()


# ---------------------------------------------------------------- the repository's note on the sheet (fixtures/notes)

NOTE_KIDS_JS = """(() => { const a = document.querySelector('#graph-sheet-body article');
  return [...a.children].map(e => e.tagName + '.' + e.className); })()"""
NOTE_BODY_JS = """(() => { const b = document.querySelector('#graph-sheet-body .note-body'); if (!b) return null;
  const all = [...b.querySelectorAll('*')], sheet = document.getElementById('graph-sheet-body');
  return { tags: [...new Set(all.map(e => e.tagName))].sort(),
           attrs: [...new Set(all.flatMap(e => [...e.attributes].map(a => e.tagName + ':' + a.name)))].sort(),
           text: b.textContent, kids: [...b.children].map(e => e.tagName),
           stray: sheet.querySelectorAll('img, script, a, iframe, b, u, i, em, strong, style, svg').length,
           handlers: [...sheet.querySelectorAll('*')].filter(e => [...e.attributes].some(a => /^on/i.test(a.name))).length }; })()"""


def _notes_site(engine, **edits):
    root = tempfile.mkdtemp(prefix="pg-notes-")
    assemble.assemble(root, engine, fix="notes", **edits)
    return Served(root)


def c_note_sheet(b, S0, engine):
    """N12/N14/N2: opening a file card with a note shows, after the kind word line, the label, the source line ({source} as text, {commit} the
    first 8 characters of the step's commit) and then the rendered note, in that order; the note's first '# ' line is kept (as an h3.note-h)
    even though it equals the card title; a card without a note shows none of them; closing puts the card's markup back."""
    S = _notes_site(engine)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        before = pg.ev("document.getElementById('graph-cards').outerHTML")
        at_hash(pg, "sk-file-1")
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'sk-file-1'", 6000)
        pg.wait("document.querySelector('#graph-sheet-body .note-body')", 6000)
        kids = pg.ev(NOTE_KIDS_JS)
        assert kids[:5] == ["H3.claim", "P.sheet-status", "P.note-label", "P.note-source", "DIV.note-body"], kids
        assert kids[5] == "P.note", kids          # the builder's own line is still there, after ours
        assert pg.ev("document.querySelector('#graph-sheet-body .note-label').textContent") == "From the repository, unchanged"
        src = pg.ev("document.querySelector('#graph-sheet-body .note-source').textContent")
        assert src == "Source file: grh/src/New/Reduction/OneSidedBound.lean \u00b7 version 01234567 of lsernau/grh-lean", src
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .note-source *, #graph-sheet-body .note-label *').length") == 0, "text only, never a link"
        body = pg.ev(NOTE_BODY_JS)
        assert body["kids"] == ["H3", "P", "P", "UL"], body["kids"]
        assert body["tags"] == ["CODE", "H3", "LI", "P", "UL"], body["tags"]
        assert body["attrs"] == ["H3:class"], body["attrs"]
        assert "Here \u03bb(n) = \u039b(n) (1 - chiK d n) for n \u2261 1 modulo q and 0 otherwise" in body["text"], body["text"][-400:]
        assert body["stray"] == 0 and body["handlers"] == 0, body
        # N14: the first '# ' line equals the card title and is KEPT, with the note heading class
        h = pg.ev("""(() => { const hs = [...document.querySelectorAll('#graph-sheet-body h3')];
          return hs.map(e => [e.className, e.textContent]); })()""")
        title = "The one-sided bound, and the theorem in half-plane form"
        assert h == [["claim", title], ["note-h", title]], h
        # a card without a note shows none of it
        at_hash(pg, "sk-file-3")
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'sk-file-3'", 6000)
        kids3 = pg.ev(NOTE_KIDS_JS)
        assert kids3[:3] == ["H3.claim", "P.sheet-status", "P.note"], kids3
        assert pg.ev("document.querySelectorAll('.note-label, .note-source, .note-body, .note-h').length") == 0
        # closing puts the markup back: no note element is left in any article
        at_hash(pg, "sk-file-1")
        pg.wait("document.querySelector('#graph-sheet-body .note-body')", 6000)
        pg.page.click("#graph-sheet-close")
        wait_sheet(pg, False)
        assert pg.ev("document.querySelectorAll('.note-label, .note-source, .note-body, .note-h').length") == 0
        after = pg.ev("document.getElementById('graph-cards').outerHTML")
        assert after.replace(' open=""', "") == before.replace(' open=""', ""), "closing must put the markup back"
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()


def c_note_tap_and_hostile(b, S0, engine):
    """N9 in the browser, and the TAP route: a tap on a card whose step file has not been fetched yet loads it, then shows its note. The
    hostile note renders as visible text: only the allowed elements, the only attributes are the heading class and `start`, no element
    from the payloads exists, no dialog, no CSP violation."""
    S = _notes_site(engine)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        at_hash(pg, "sk-file-1")
        pg.wait("document.querySelector('#graph-sheet-body .note-body')", 6000)
        Handler.seen.clear()
        tap(pg, "sk-file-2")
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'sk-file-2'", 6000)
        pg.wait("document.querySelector('#graph-sheet-body .note-body')", 6000)
        assert "/graph/step/sk-file-2.json" in Handler.seen, Handler.seen
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .note-body').length") == 1
        body = pg.ev(NOTE_BODY_JS)
        assert body["tags"] == ["CODE", "H3", "LI", "OL", "P", "PRE", "TABLE", "TBODY", "TD", "TH", "THEAD", "TR", "UL"], body["tags"]
        assert body["attrs"] == ["H3:class", "OL:start"], body["attrs"]
        assert body["stray"] == 0 and body["handlers"] == 0, body
        for want in ("<script>alert(1)</script>", "<img src=x onerror=1> &amp;lt; javascript:alert(1) [x](javascript:y) <b>bold</b>", "<img src=x onerror=2>",
                     "javascript:void(0)", "[y](javascript:z)", "<iframe src=javascript:alert(3)></iframe>", "<b>h</b>", "&lt;"):
            assert want in body["text"], (want, body["text"])
        assert pg.ev("document.querySelector('#graph-sheet-body .note-body ol').getAttribute('start')") == "3"
        assert pg.ev("document.querySelector('#graph-sheet-body .note-source').textContent") == \
            "Source file: grh/src/New/Hostile.lean \u00b7 version 01234567 of lsernau/grh-lean"
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()


def c_note_strings(b, S0, engine):
    """N13 in the browser: a map lacking the note keys (both: one alone is refused at start, round 7) whose reader opens a step carrying a note gets the page's usual failure (the
    fallback; no half-filled label); a note_source template with markup in it is text; the live map's sheet carries none of it."""
    def no_note_words(i):
        i["strings"].pop("note_source")
        i["strings"].pop("note_label")
    for drop in ("neither",):
        S = _notes_site(engine, index_edit=no_note_words)
        try:
            pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
            at_hash(pg, "sk-file-1")
            pg.wait("!document.getElementById('graph-layer')", 6000)
            assert pg.page.is_visible("#graph-fallback") and pg.page.is_visible("#graph-cards")
            assert pg.ev("document.querySelectorAll('.note-label, .note-source, .note-body').length") == 0
            pg.close()
        finally:
            S.stop()
    # the same map with a card that has no note: no failure at all
    S = _notes_site(engine, index_edit=no_note_words)
    try:
        pg = Pg(b, S.base + "graph/index.html#sk-file-3", 1280, 900).settled()
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'sk-file-3'", 6000)
        assert pg.ev("document.getElementById('graph-fallback').hidden")
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()
    # a template with markup: filled and shown as text
    S = _notes_site(engine, index_edit=lambda i: i["strings"].__setitem__("note_source", "<b>Source</b> {commit} &amp; {source} {source}"))
    try:
        pg = Pg(b, S.base + "graph/index.html#sk-file-1", 1280, 900).settled()
        pg.wait("document.querySelector('#graph-sheet-body .note-source')", 6000)
        t = pg.ev("document.querySelector('#graph-sheet-body .note-source').textContent")
        assert t == "<b>Source</b> 01234567 &amp; grh/src/New/Reduction/OneSidedBound.lean grh/src/New/Reduction/OneSidedBound.lean", t
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .note-source *').length") == 0
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()


def c_note_load_failure(b, S0, engine):
    """A tap on a card whose step file cannot be loaded leaves the reader's open card exactly as it was and shows the page's notice
    (the step is loaded BEFORE the open card is touched)."""
    S = _notes_site(engine)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        at_hash(pg, "sk-file-1")
        pg.wait("document.querySelector('#graph-sheet-body .note-body')", 6000)
        Handler.blocked = {"/graph/step/sk-file-2.json"}
        tap(pg, "sk-file-2")
        pg.wait("!document.getElementById('graph-notice').hidden", 6000)
        assert shown_id(pg) == "sk-file-1" and sheet_open(pg)
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .note-body').length") == 1
        assert pg.ev("document.getElementById('graph-fallback').hidden")
        pg.csp_clean()
        pg.close()
    finally:
        Handler.blocked = set()
        S.stop()


def c_note_open_throws(b, S0, engine):
    """A card opening whose sheet THROWS after the step loaded (a plain exception, not a data refusal) is the page's fallback and an
    unhandled rejection is not left behind: the tap route is now asynchronous, so its exception must be caught inside it."""
    def mut(text):
        old = "    const rec = adopt(article, true);\n"
        assert text.count(old) == 1
        return text.replace(old, old + '    throw new Error("the sheet failed after the load");\n')
    root = tempfile.mkdtemp(prefix="pg-open-throws-")
    assemble.assemble(root, engine, mutate={os.path.join("page", "sheet.js"): mut})
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        tap(pg, "goal-chain")
        pg.wait("!document.getElementById('graph-layer')", 6000)
        assert pg.page.is_visible("#graph-fallback") and pg.ev("document.querySelectorAll('#graph-cards article').length") == 23
        assert not [c for c in pg.console if c[0] == "pageerror"], pg.console
        pg.close()
    finally:
        S.stop()


def c_note_live_unchanged(b, S, engine):
    """N11: on the live real fixture no step carries a note, so a card's sheet holds no note label, source line or body, and its children
    are the claim, the status line and the builder's own lines as before."""
    for card in ("goal-chain", "a1-a-1-x"):
        pg = Pg(b, S.base + "graph/index.html#" + card, 1280, 900).settled()
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === %s" % json.dumps(card), 6000)
        assert pg.ev("document.querySelectorAll('.note-label, .note-source, .note-body, .note-h').length") == 0, card
        kids = pg.ev(NOTE_KIDS_JS)
        assert kids[0] == "H3.claim" and kids[1] == "P.sheet-status", kids
        assert not any(k.startswith(("DIV.note", "P.note-")) for k in kids), kids
        pg.csp_clean()
        pg.close()



# ---------------------------------------------------------------- the maths face on the sheet (fixtures/typeset)

TYPESET_NEW = ("note_label_typeset", "note_typeset_line", "note_exact_button", "note_render_button")
LABEL_TYPESET = "The file's opening note, from the repository"
LABEL_EXACT = "The file's opening note, from the repository, unchanged"
LINE_WORDS = "Formulas are set in maths type by us from the repository's text, so some signs (such as ^ for a power) look different. Tap Show the exact text to see it as written."
BUTTON_EXACT = "Show the exact text"
BUTTON_RENDER = "Show the note with formulas set in maths type"
TYPESET_KIDS = ["H3.claim", "P.sheet-status", "P.note-label", "P.note-source", "P.note-typeset-line", "BUTTON.note-toggle", "DIV.note-body", "P.note"]
TYPESET_STATE_JS = """(() => { const b = document.querySelector('#graph-sheet-body .note-body'), t = document.querySelector('#graph-sheet-body .note-toggle');
  const l = document.querySelector('#graph-sheet-body .note-label'), ln = document.querySelector('#graph-sheet-body .note-typeset-line');
  return { label: l && l.textContent, line: ln ? ln.textContent : null, button: t ? t.textContent : null, pressed: t ? t.getAttribute('aria-pressed') : null,
           type: t ? t.getAttribute('type') : null, body: b ? b.innerHTML : null, text: b ? b.textContent : null,
           kids: b ? [...b.children].map(e => e.tagName) : null, maths: b ? b.querySelectorAll('span.m').length : null,
           pres: b ? b.querySelectorAll('pre').length : null }; })()"""


def _typeset_site(engine, **edits):
    root = tempfile.mkdtemp(prefix="pg-typeset-")
    assemble.assemble(root, engine, fix="typeset", **edits)
    return Served(root)


def _fixture_note(step):
    with open(os.path.join(HERE, "fixtures", "typeset", "step", step + ".json"), encoding="utf-8") as f:
        return json.load(f)["note"]["text"]


def _open_note(pg, card):
    at_hash(pg, card)
    pg.wait("document.querySelector('#graph-sheet-body article')?.id === %s" % json.dumps(card), 6000)
    pg.wait("document.querySelector('#graph-sheet-body .note-body')", 6000)


def c_typeset_sheet(b, S0, engine):
    """L1/T4/T6: with all four strings present a note's sheet shows label (typeset words), source line, the maths-type line, the button and the
    note, in that order; formula and one-letter spans are span.m (m1 for one letter) in a serif, upright, unboxed face at the paragraph's size;
    names stay code. The button (aria-pressed false) replaces the rendering with ONE pre holding the note's text verbatim, backticks included, under
    the exact-view label, with the render words and aria-pressed true; pressing it again returns the rendering unchanged. Escape closes the sheet and
    the next opening starts on the rendering."""
    S = _typeset_site(engine)
    try:
        pg = Pg(b, S.base + "graph/index.html", 390, 844).settled()
        _open_note(pg, "sk-file-3")
        assert pg.ev(NOTE_KIDS_JS) == TYPESET_KIDS, pg.ev(NOTE_KIDS_JS)
        st = pg.ev(TYPESET_STATE_JS)
        assert st["label"] == LABEL_TYPESET and st["line"] == LINE_WORDS and st["button"] == BUTTON_EXACT, st
        assert st["pressed"] == "false" and st["type"] == "button", st
        assert pg.ev("document.querySelector('#graph-sheet-body .note-source').textContent") == \
            "Opening note of grh/src/New/OneLift/ComparisonOperator/LineCoordinates.lean · version 01234567 of lsernau/grh-lean"
        body = pg.ev(NOTE_BODY_JS)
        assert body["tags"] == ["CODE", "H3", "H4", "LI", "P", "SPAN", "SUP", "UL"], body["tags"]
        assert body["attrs"] == ["H3:class", "H4:class", "SPAN:class"], body["attrs"]
        assert body["stray"] == 0 and body["handlers"] == 0, body
        assert st["maths"] >= 10, st["maths"]
        # the face: serif, upright, the paragraph's size, no box
        look = pg.ev("""(() => { const m = document.querySelector('#graph-sheet-body .note-body p span.m'), p = m.parentElement;
          const cm = getComputedStyle(m), cp = getComputedStyle(p), cc = getComputedStyle(document.querySelector('#graph-sheet-body .note-body code'));
          return { family: cm.fontFamily, style: cm.fontStyle, size: cm.fontSize, psize: cp.fontSize, bg: cm.backgroundColor, bw: cm.borderTopWidth,
                   pad: cm.paddingLeft, codefamily: cc.fontFamily, pfamily: cp.fontFamily, kids: m.childNodes.length, cls: m.className }; })()""")
        assert look["style"] == "normal" and look["size"] == look["psize"] and look["bw"] == "0px" and look["bg"] == "rgba(0, 0, 0, 0)", look
        assert "monospace" not in look["family"] and look["family"] == look["pfamily"] and look["family"] != look["codefamily"], look
        assert look["kids"] == 1 and look["cls"].split()[0] == "m", look
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .note-body span.m1').length") >= 1
        assert all(c == "m m1" for c in pg.ev("[...document.querySelectorAll('#graph-sheet-body .note-body span.m1')].map(e => e.className)"))
        assert pg.ev("document.documentElement.scrollWidth <= window.innerWidth"), "no horizontal overflow at 390"
        rendered = st
        # the button: the exact text, verbatim
        pg.page.click("#graph-sheet-body .note-toggle")
        ex = pg.ev(TYPESET_STATE_JS)
        assert ex["pressed"] == "true" and ex["button"] == BUTTON_RENDER and ex["label"] == LABEL_EXACT, ex
        assert ex["kids"] == ["PRE"] and ex["pres"] == 1 and ex["maths"] == 0, ex
        assert ex["text"] == _fixture_note("sk-file-3") and "`" in ex["text"], "the exact text, every character, backticks included"
        assert pg.ev("document.querySelector('#graph-sheet-body .note-body pre').childNodes.length") == 1, "one text node"
        assert ex["line"] is None, "the maths-type line is told only of the maths-type view"
        assert pg.ev(NOTE_KIDS_JS)[:4] == ["H3.claim", "P.sheet-status", "P.note-label", "P.note-source"]
        assert pg.ev("document.querySelector('#graph-sheet-body .note-source').textContent").startswith("Opening note of grh/src/New/")
        # and back
        pg.page.click("#graph-sheet-body .note-toggle")
        back = pg.ev(TYPESET_STATE_JS)
        assert back == rendered, (back["pressed"], back["button"], back["label"])
        assert pg.ev(NOTE_KIDS_JS) == TYPESET_KIDS
        # Escape (not Back) closes the sheet from the exact view; the next opening starts on the rendering; nothing of the note is left behind
        pg.page.click("#graph-sheet-body .note-toggle")
        assert pg.ev(TYPESET_STATE_JS)["pressed"] == "true"
        pg.page.keyboard.press("Escape")
        wait_sheet(pg, False)
        assert pg.ev("document.querySelectorAll('.note-label, .note-source, .note-body, .note-toggle, .note-typeset-line, .m').length") == 0
        _open_note(pg, "sk-file-1")
        again = pg.ev(TYPESET_STATE_JS)
        assert again["pressed"] == "false" and again["label"] == LABEL_TYPESET and again["button"] == BUTTON_EXACT and again["pres"] == 0, again
        # a card without a note has none of it; the button is gone with the sheet's content
        at_hash(pg, "sk-file-4")
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'sk-file-4'", 6000)
        assert pg.ev("document.querySelectorAll('.note-label, .note-source, .note-body, .note-toggle, .note-typeset-line').length") == 0
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()


def c_typeset_hostile(b, S0, engine):
    """T4 in the browser: formula-class spans whose characters would be markup (`<b>x</b>`, `a<i>b`, `x&y`) are span.m text; no b, i or other element
    comes of them; in the exact view they are the characters of one pre."""
    S = _typeset_site(engine)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        _open_note(pg, "sk-file-2")
        body = pg.ev(NOTE_BODY_JS)
        assert body["stray"] == 0 and body["handlers"] == 0, body
        assert body["tags"] == ["CODE", "H3", "LI", "OL", "P", "PRE", "SPAN", "SUB", "SUP", "TABLE", "TBODY", "TD", "TH", "THEAD", "TR", "UL"], body["tags"]
        assert body["attrs"] == ["H3:class", "OL:start", "SPAN:class"], body["attrs"]
        spans = pg.ev("[...document.querySelectorAll('#graph-sheet-body .note-body span.m')].map(e => [e.className, e.childNodes.length, e.textContent])")
        assert ["m", 1, "<b>x</b>"] in spans and ["m", 1, "a<i>b"] in spans and ["m", 1, "x&y"] in spans, spans
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .note-body b, #graph-sheet-body .note-body i, #graph-sheet-body .note-body img, #graph-sheet-body .note-body script').length") == 0
        pg.page.click("#graph-sheet-body .note-toggle")
        ex = pg.ev(TYPESET_STATE_JS)
        assert ex["kids"] == ["PRE"] and ex["text"] == _fixture_note("sk-file-2"), ex["kids"]
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()


def c_typeset_scripts(b, S0, engine):
    """The maths face sets scripts: on the synthetic note of sk-file-2 a set span (`y ^ 12`, `P_d^N`, `x^{a_i}` written with a Greek a) holds a <sup> or <sub> and no
    `.m` text holds ^ or _; a refused span (`x^-1`, `a ^ b ^ c`) is <code> with its characters as typed; sup and sub carry no attribute; the exact
    view is byte-equal to the note."""
    S = _typeset_site(engine)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
        _open_note(pg, "sk-file-2")
        got = pg.ev("""(() => { const b = document.querySelector('#graph-sheet-body .note-body');
          const ms = [...b.querySelectorAll('span.m')];
          const scr = [...b.querySelectorAll('sup, sub')];
          return { mathsText: ms.map(e => e.textContent), badMaths: ms.filter(e => /[\\^_]/.test(e.textContent)).length,
                   sets: ms.filter(e => e.querySelector('sup, sub')).map(e => [e.textContent, e.innerHTML]),
                   attrs: scr.flatMap(e => [...e.attributes].map(a => e.tagName + ':' + a.name)),
                   codes: [...b.querySelectorAll('code')].map(e => e.textContent), supInCode: b.querySelectorAll('code sup, code sub').length }; })()""")
        assert got["badMaths"] == 0, got["mathsText"]
        assert ["y12", "y<sup>12</sup>"] in got["sets"], got["sets"]
        assert ["PδN", "P<sub>δ</sub><sup>N</sup>"] in got["sets"], got["sets"]
        assert ["xαi", "x<sup>α<sub>i</sub></sup>"] in got["sets"], got["sets"]
        assert got["attrs"] == [] and got["supInCode"] == 0, got
        assert "x^-1" in got["codes"] and "a ^ b ^ c" in got["codes"], got["codes"]
        assert not any(("x^-1" in t or "a ^ b ^ c" in t) for t in got["mathsText"]), got["mathsText"]
        pg.page.click("#graph-sheet-body .note-toggle")
        ex = pg.ev(TYPESET_STATE_JS)
        assert ex["kids"] == ["PRE"] and ex["text"] == _fixture_note("sk-file-2") and "y ^ 12" in ex["text"], ex["kids"]
        pg.csp_clean()
        pg.close()
    finally:
        S.stop()


def c_typeset_gate(b, S0, engine):
    """T5/L1 in the browser: a map that has note_label and note_source but lacks ANY ONE of the four maths-face strings renders the note exactly as the
    round-1 page does (same words, same body markup as the notes map): no span.m, no line, no button, the exact-view label."""
    S1 = _notes_site(engine)
    try:
        pg = Pg(b, S1.base + "graph/index.html", 1280, 900).settled()
        _open_note(pg, "sk-file-1")
        round1 = pg.ev(TYPESET_STATE_JS)
        kids1 = pg.ev(NOTE_KIDS_JS)
        pg.close()
    finally:
        S1.stop()
    assert round1["button"] is None and round1["line"] is None and round1["maths"] == 0 and round1["label"] == "From the repository, unchanged", round1
    for drop in TYPESET_NEW:
        S = _typeset_site(engine, index_edit=lambda i, d=drop: i["strings"].pop(d))
        try:
            pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
            _open_note(pg, "sk-file-1")
            st = pg.ev(TYPESET_STATE_JS)
            assert st["button"] is None and st["line"] is None and st["maths"] == 0 and st["pressed"] is None, (drop, st)
            assert st["label"] == LABEL_EXACT, (drop, st["label"])
            assert st["body"] == round1["body"], drop
            assert pg.ev(NOTE_KIDS_JS) == kids1, (drop, pg.ev(NOTE_KIDS_JS))
            assert pg.ev("document.querySelectorAll('#graph-sheet-body .note-body code').length") == round1["body"].count("<code>")
            pg.csp_clean()
            pg.close()
        finally:
            S.stop()


def c_typeset_review(b, S0, engine):
    """L2 in the browser: a note carrying review {"state": "converter"} draws exactly what the same note without it draws (the sheet's whole body)."""
    got = []
    for strip in (False, True):
        edit = (lambda steps: steps["sk-file-3"]["note"].pop("review")) if strip else None
        S = _typeset_site(engine, step_edit=edit)
        try:
            pg = Pg(b, S.base + "graph/index.html", 1280, 900).settled()
            _open_note(pg, "sk-file-3")
            got.append(pg.ev("document.getElementById('graph-sheet-body').innerHTML"))
            assert "review" not in got[-1] and "converter" not in got[-1]
            pg.csp_clean()
            pg.close()
        finally:
            S.stop()
    assert got[0] == got[1], "a review field changed what is drawn"


def c_mutant(b):
    """R7 MUTANT: a copy of dom.js whose text path uses innerHTML. The hostile cells must go red."""
    def mut(text):
        old = "node.appendChild(d.createTextNode(c));"
        assert old in text
        return text.replace(old, "node.innerHTML += c;")
    fails = run_hostile(b, mutate={os.path.join("page", "dom.js"): mut})
    print("MUTANT: %d hostile cells red" % len(fails))
    for f in fails[:40]:
        print("   RED " + f[:150])
    assert fails, "the mutant survived: the hostile cells did not go red"
    c_mutant.fails = fails


# ---------------------------------------------------------------------------------------------------------- made cards
# The assembler writes an EMPTY card block (its clause A7: the page has no card articles): the cards block of the page is the
# graph-about section and nothing else. A card the markup lacks is MADE from the data (app.js madeCard); a card the markup has is
# used as it is. The tree is the skeleton map with notes (fixtures/notes), its titles and its one note made SYNTHETIC at assembly time.
MADE_VIEWS = [(390, 844, True), (1280, 900, False)]
MADE_ABOUT_BLOCK = ('<section id="graph-about" data-page-feedback="off">\n<p>Synthetic about words for the made-card cases.</p>\n'
                    '<p class="roots-only">Synthetic roots-only sentence.</p>\n</section>\n')
MADE_TITLES = {"sk-file-1": "Synthetic file one with a `code span` in it", "sk-file-4": "Synthetic file four with `two words`",
               "sk-file-5": "Synthetic file five", "sk-group-b": "Synthetic group b"}
MADE_FILE1_PLAIN = "Synthetic file one with a code span in it"
MADE_NOTE = {"text": "# Synthetic note heading\n\nA synthetic paragraph of the note.\n", "source": "synthetic/FileOne.lean"}


def made_steps(steps):
    for sid, title in MADE_TITLES.items():
        steps[sid]["card"]["title"] = title
        for s in steps.values():
            for c in s["children"]:
                if c["id"] == sid:
                    c["title"] = title
    steps["sk-file-1"]["note"] = dict(MADE_NOTE)


def made_served(engine, cards):
    root = tempfile.mkdtemp(prefix="pg-made-")
    assemble.assemble(root, engine, fix="notes", cards_edit=lambda c: cards, step_edit=made_steps)
    return Served(root)


MADE_STATE_JS = """(() => { const b = document.getElementById('graph-sheet-body'), c = b.firstElementChild;
  if (!c) return null;
  const cl = c.querySelector('.claim'), nl = c.querySelector('.note-label'), ns = c.querySelector('.note-source'), nb = c.querySelector('.note-body');
  return { n: b.childElementCount, tag: c.tagName, cls: c.className, id: c.getAttribute('id'), dataId: c.getAttribute('data-id'),
    claim: cl && cl.textContent, codes: cl ? cl.querySelectorAll('code').length : -1, visible: !!cl && cl.offsetHeight > 0 && !document.getElementById('graph-sheet').hidden,
    kids: [...c.children].map(e => e.tagName + '.' + e.className), status: cl && cl.nextElementSibling && cl.nextElementSibling.textContent,
    note: nb ? { label: nl.textContent, source: ns.textContent, body: nb.textContent } : null }; })()"""


def made_wait_claim(pg, text):
    pg.wait("document.querySelector('#graph-sheet-body .claim')?.textContent === %s" % json.dumps(text), 6000)


def made_healthy(pg):
    assert pg.ev("document.getElementById('graph-fallback').hidden === true && !document.getElementById('graph-layer').hidden"), "the page fell back"
    pg.csp_clean()


def made_expect(pg, sid, tag, claim, word, with_note=False, codes=0, markup_id=None):
    made_wait_claim(pg, claim)
    st = pg.ev(MADE_STATE_JS)
    assert st["n"] == 1 and st["tag"] == tag and st["id"] == markup_id and st["dataId"] is None, (sid, st)
    assert st["cls"] == "card" and st["claim"] == claim and st["codes"] == codes and st["visible"], (sid, st)
    if tag == "DIV":      # a made card holds nothing but what the sheet puts in it
        assert st["kids"][:2] == ["H3.claim", "P.sheet-status"] and st["status"] == word, (sid, st)
        want = ["H3.claim", "P.sheet-status", "P.note-label", "P.note-source", "DIV.note-body"] if with_note else ["H3.claim", "P.sheet-status"]
        assert st["kids"] == want, (sid, st["kids"])
    if with_note:
        assert st["note"]["label"] == "From the repository, unchanged" and "A synthetic paragraph of the note." in st["note"]["body"], (sid, st["note"])
        assert st["note"]["source"].startswith("Source file: synthetic/FileOne.lean"), st["note"]
    else:
        assert st["note"] is None, (sid, st["note"])


def c_made_deep_link(b, S0, engine, w, h, mobile):
    """B1: on a tree whose card block is the assembler's (no articles), a deep link to a part, a group and a file opens the sheet, the title is the
    .claim (a backtick span a code element), the status line follows it, the note section shows for a file with a note and not for one without."""
    S = made_served(engine, MADE_ABOUT_BLOCK)
    try:
        pg = Pg(b, S.base + "graph/index.html#sk-part", w, h, mobile=mobile).settled()
        made_expect(pg, "sk-part", "DIV", "Part sk-part", "Part")
        for sid, claim, word, note, codes in (("sk-group-a", "Group sk-group-a", "Group", False, 0), ("sk-file-1", MADE_FILE1_PLAIN, "File", True, 1),
                                              ("sk-file-3", "File sk-file-3", "File", False, 0)):
            at_hash(pg, sid)
            made_expect(pg, sid, "DIV", claim, word, note, codes)
        made_healthy(pg)
        pg.close()
    finally:
        S.stop()


def c_r1_parts_button_first(b, S0, engine):
    """R1 (Lei, 11-26): 'Open its parts' was in a lower narrow bar, hard to notice. On a card that has parts the button is the sheet's FIRST row: full width of the sheet, at least 48 px
    tall, filled (not the page's background), above the breadcrumb and Close; at phone and desktop sizes. A card without parts has no such row."""
    for w, h in ((390, 844), (1280, 900)):
        S = fold_served(engine, True, None, False, "skeleton")
        try:
            pg = Pg(b, S.base + "graph/index.html#sk-part", w, h, mobile=(w < 700)).settled()
            pg.wait("document.getElementById('graph-sheet').hidden === false && document.querySelector('#graph-sheet .sheet-tool-main')", 8000)
            got = pg.ev("""(() => { const r = (e) => e.getBoundingClientRect(), sh = r(document.getElementById('graph-sheet')), m = document.querySelector('#graph-sheet .sheet-tool-main'),
              mr = r(m), cs = getComputedStyle(m), page = getComputedStyle(document.body);
              const others = [...document.querySelectorAll('#graph-sheet button')].filter((x) => x !== m).map((x) => r(x).top);
              return { h: mr.height, share: mr.width / sh.width, filled: cs.backgroundColor !== page.backgroundColor, firstTop: mr.top, others: Math.min(...others), text: m.textContent }; })()""")
            assert got["h"] >= 48 and got["share"] >= 0.85 and got["filled"] and got["firstTop"] < got["others"], (w, h, got)
            pg.page.click("#graph-sheet .sheet-tool-main")
            pg.wait("document.getElementById('graph-sheet').hidden === true", 8000)      # the button opens the parts and hands the map back
            pg.csp_clean(); pg.close()
        finally:
            S.stop()


def c_r4_buttons_look_like_buttons(b, S0, engine):
    """R4 (Lei, 11-26): 'reserve links for real jumping around points'. A control that acts in place is a <button> and DRAWN as one: 'About this map' and the fold bar's button have a border
    and no underline, at phone and desktop sizes; and every <a> of the page is a real jump (an address that is no '#', no javascript:), here the list page."""
    for w, h in ((390, 500), (1280, 900)):
        S = fold_served(engine, True, None, False, "skeleton")
        try:
            pg = Pg(b, S.base + "graph/index.html", w, h, mobile=(w < 700)).settled()
            got = pg.ev("""(() => { const out = {}; for (const id of ['graph-about-open', 'graph-intro-show']) { const e = document.getElementById(id); if (!e || e.offsetParent === null) continue;
              const c = getComputedStyle(e); out[id] = { tag: e.tagName, border: parseFloat(c.borderTopWidth), underline: c.textDecorationLine }; } return out; })()""")
            assert got, got
            for k, v in got.items():
                assert v["tag"] == "BUTTON" and v["border"] >= 1 and v["underline"] == "none", (w, h, k, v)
            links = pg.ev("[...document.querySelectorAll('a')].map((a) => a.getAttribute('href'))")
            assert all(isinstance(x, str) and x != "" and not x.startswith("#") and not x.lower().startswith("javascript") for x in links), links
            pg.csp_clean(); pg.close()
        finally:
            S.stop()


def c_r1_r4_mutants(b, S0, engine):
    """R1/R4 mutants: the parts button without its main class (R1), the link buttons drawn underlined again (R4): each turns its case red."""
    orig = fold_served
    for name, mut, fn in (("no main class", {"page/sheet.js": lambda t: t.replace("sheet-tool sheet-tool-main", "sheet-tool")}, c_r1_parts_button_first),
                          ("underlined again", {"graph.css": lambda t: t.replace("/* R4 BEGIN", "/* R4 BEGIN").replace("text-decoration: none; /* R4 */", "text-decoration: underline;")}, c_r4_buttons_look_like_buttons)):
        def served(engine_, bar=True, mutate=None, live=False, fix=None, anchors=False, _m=mut):
            return orig(engine_, bar, _m, live, fix, anchors)
        globals()["fold_served"] = served
        try:
            try:
                fn(b, S0, engine)
            except AssertionError:
                continue
            raise AssertionError("MUTANT SURVIVED: " + name)
        finally:
            globals()["fold_served"] = orig


def c_r5_opening_guard(b, S0, engine):
    """R5 (found by FD9 once R1 made the sheet's main button 48 px and full width): a TAP on a box opens the sheet at the release, and the click that ends the tap used to land on the
    button now under the finger, so one tap opened a card and pressed 'Open its parts' (the sheet shut at once). The sheet takes no pointer for 400 ms after it opens (class sheet-settling),
    so the box tapped here, the one at the lower edge of a 390 x 844 phone, stays open after the guard has ended."""
    S, pg = fold_open(b, engine, 390, 844, fix="graphview")
    try:
        n = [x for x in pg.ev(FOLD_TAP_JS) if x["id"] == "sk-part-2"][0]
        # the tray no longer lies where the tapped box was, so the ghost click is sent to the button itself, in the same task that opens the sheet (an observer, so a slow runner cannot
        # outlive the 400 ms): with the guard the point under the button is not the button (the sheet takes no pointer), without it the click presses 'Open its parts'
        pg.ev("""(() => { const sh = document.getElementById('graph-sheet'); window.__ghost = null;
          new MutationObserver((m, o) => { if (sh.hidden) return; o.disconnect(); const btn = sh.querySelector('#graph-sheet-tools .sheet-tool'); const r = btn.getBoundingClientRect();
            const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); const hit = !!(e && btn.contains(e)); if (hit) e.click();
            window.__ghost = { settling: sh.classList.contains('sheet-settling'), hit }; }).observe(sh, { attributes: true, attributeFilter: ['hidden'] }); })()""")
        fold_tap(pg, n["x"], n["y"])
        pg.wait("document.getElementById('graph-sheet').hidden === false && window.__ghost !== null", 6000)
        g = pg.ev("window.__ghost")
        assert g["settling"] and not g["hit"], ("the opening guard is not on, or the button takes the click in the first 400 ms", g)
        pg.page.wait_for_timeout(800)
        assert pg.ev("document.getElementById('graph-sheet').hidden") is False, "the sheet shut again: the click that ended the tap pressed its button"
        assert pg.ev("document.getElementById('graph-sheet').classList.contains('sheet-settling')") is False, "the guard did not end"
        pg.csp_clean(); pg.close()
    finally:
        S.stop()


def c_r5_mutants(b, S0, engine):
    """R5 mutants (the real engine only: the double sends no click after a tap): the guard's CSS rule gone, the guard never put on: each turns R5 red."""
    if engine != "real":
        return
    orig = fold_served
    for name, mut in (("no CSS rule", {"graph.css": lambda t: t.replace(".graph-sheet.sheet-settling { pointer-events: none; }", "")}),
                      ("never put on", {"page/sheet.js": lambda t: t.replace('root.classList.add("sheet-settling");', "")})):
        def served(engine_, bar=True, mutate=None, live=False, fix=None, anchors=False, _m=mut):
            return orig(engine_, bar, _m, live, fix, anchors)
        globals()["fold_served"] = served
        try:
            try:
                c_r5_opening_guard(b, S0, engine)
            except AssertionError:
                continue
            raise AssertionError("MUTANT SURVIVED: " + name)
        finally:
            globals()["fold_served"] = orig


R14_CASES = [
    ("R1: 'Open its parts' is the sheet's first row, full width, filled, at least 48 px", c_r1_parts_button_first),
    ("R4: in-place controls are buttons drawn as buttons; every link is a real jump", c_r4_buttons_look_like_buttons),
    ("R1/R4 mutants: no main class, underlined again: each turns its case red", c_r1_r4_mutants),
    ("R5: a tap that opens the sheet is not a press on its button (the sheet takes no pointer for 400 ms)", c_r5_opening_guard),
    ("R5 mutants: no CSS rule, never put on: each turns R5 red", c_r5_mutants),
]


# ---- the header fold (viewfold.js, graph.css FOLD block): the Lean map's header is compact on a phone and folds into one bar when the reader works in the graph ----
# Lei's phone requirement (Kepler 39323). The shell carries the marker: an element #graph-intro-bar after the header (the live map's shell has none, so nothing here applies to it).
FOLD_TITLE = "A map of the made-up files of a proof that is not real"
FOLD_SENTENCE = ("How the made-up files of the made-up edition in a made-up repository, at version 0000000, are built on one another. "
                 "Made by made-up agents, not by the people of the proof.")
FOLD_SCOPE = "Shows the 306 made-up files of the argument. Not on it: the made-up final theorems, library files, made-up libraries."
FOLD_HEADER = ('<header class="intro">\n<h1>' + FOLD_TITLE + '</h1>\n<p class="sentence">' + FOLD_SENTENCE + '</p>\n<p class="front-line">' + FOLD_SCOPE + '</p>\n'
               '<p class="links"><button type="button" id="graph-about-open" class="linkbtn">About this map</button><span class="hint">Tap a box</span></p>\n</header>\n'
               '<div id="graph-intro-bar" class="intro-bar" hidden><span class="bar-title">' + FOLD_TITLE + '</span>'
               '<button type="button" id="graph-intro-show" class="linkbtn">About this map</button></div>\n')
FOLD_PHONES = [(360, 640), (390, 844)]


FOLD_TRY_A = '<a href="try/">What to try</a>'


def fold_shell(shell, bar=True, anchors=False):
    a, b = shell.index("<header"), shell.index("</header>") + len("</header>\n")
    head = FOLD_HEADER if bar else FOLD_HEADER[:FOLD_HEADER.index('<div id="graph-intro-bar"')]
    if anchors:   # where the assembler puts them (PR 158): first in the link line and first in the bar, each just before an About button
        head = head.replace('<p class="links"><button', '<p class="links">' + FOLD_TRY_A + ' <button').replace('</span><button type="button" id="graph-intro-show"', '</span>' + FOLD_TRY_A + '<button type="button" id="graph-intro-show"')
    return shell[:a] + head + shell[b:]


def fold_served(engine, bar=True, mutate=None, live=False, fix=None, anchors=False):
    root = tempfile.mkdtemp(prefix="pg-fold-")
    assemble.assemble(root, engine, shell_edit=None if live else (lambda t: fold_shell(t, bar, anchors)), mutate=mutate, fix=fix)
    return Served(root)


FOLD_RECTS_JS = """(() => { const r = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(), c = getComputedStyle(e);
  return { top: Math.round(b.top * 10) / 10, h: Math.round(b.height * 10) / 10, w: Math.round(b.width * 10) / 10, disp: c.display, fs: c.fontSize, pos: c.position }; };
  return { intro: r('.intro'), bar: r('#graph-intro-bar'), h1: r('.intro h1'), sentence: r('.intro .sentence'), front: r('.intro .front-line'), links: r('.intro .links'),
           toolbar: r('.toolbar'), stage: r('#graph'), barTitle: r('#graph-intro-bar .bar-title'), vh: window.innerHeight }; })()"""


def fold_open(b, engine, w, h, bar=True, mutate=None, live=False, fix=None, anchors=False):
    S = fold_served(engine, bar, mutate, live, fix, anchors) if anchors else fold_served(engine, bar, mutate, live, fix)
    pg = Pg(b, S.base + "graph/index.html", w, h, mobile=(w < 700)).settled()
    return S, pg


def fold_is_bar(pg):
    r = pg.ev(FOLD_RECTS_JS)
    return r["bar"] is not None and r["bar"]["disp"] != "none" and r["bar"]["h"] > 0 and (r["intro"] is None or r["intro"]["h"] == 0 or r["intro"]["disp"] == "none")


def c_fold_start_compact(b, S0, engine):
    """FD1: on a phone (360x640, 390x844) the header starts compact: at most a quarter of the window, the title in at most two lines, the sentence in full (its words
    visible, nothing clipped) at a small type, no scope line, the bar not shown; the stage is the rest less the toolbar."""
    for w, h in FOLD_PHONES:
        S, pg = fold_open(b, engine, w, h)
        try:
            r = pg.ev(FOLD_RECTS_JS)
            assert r["bar"]["disp"] == "none" and r["intro"]["h"] <= 0.25 * h, (w, h, r["intro"], r["bar"])
            assert r["front"]["disp"] == "none", (w, h, r["front"])
            assert float(r["h1"]["fs"][:-2]) <= 16 and float(r["sentence"]["fs"][:-2]) <= 13, (w, h, r["h1"]["fs"], r["sentence"]["fs"])
            assert pg.ev("(() => { const e = document.querySelector('.intro'); return e.scrollHeight <= e.clientHeight + 1; })()"), "the header clips its own text"
            assert pg.ev("document.querySelector('.intro h1').getClientRects()[0].height <= 2 * 1.25 * parseFloat(getComputedStyle(document.querySelector('.intro h1')).fontSize) + 1")
            assert r["toolbar"]["pos"] != "absolute" and r["stage"]["h"] > 0.5 * h, (w, h, r["toolbar"], r["stage"])
            pg.csp_clean(); pg.close()
        finally:
            S.stop()


def c_fold_short_window_starts_folded(b, S0, engine):
    """FD2: under 520 px of window height the page starts FOLDED: the bar (at most 48 px, the title on one line, an ellipsis when it does not fit), the header out of the flow,
    the toolbar a compact row under it IN THE FLOW (nothing floats over the map), the map area at least 85 percent of a 390x500 window (the viewer's frame; a phone turned,
    800x420, has 82.9 percent: at least 80), every control the topmost thing at its centre, and no box under the toolbar: the first box is at or below its bottom edge."""
    for w, h, floor in ((390, 500, 0.85), (800, 420, 0.80)):
        S, pg = fold_open(b, engine, w, h, fix="graphview")
        try:
            r = pg.ev(FOLD_RECTS_JS)
            assert fold_is_bar(pg), (w, h, r)
            assert r["bar"]["h"] <= 48, r["bar"]
            assert r["barTitle"]["h"] <= 1.4 * float(r["barTitle"]["fs"][:-2]) + 1, ("the bar title is not one line", r["barTitle"])
            assert r["stage"]["h"] >= floor * h, (w, h, r["stage"], floor * h)
            assert r["toolbar"]["pos"] != "absolute" and r["toolbar"]["top"] + r["toolbar"]["h"] <= r["stage"]["top"] + 0.5, ("the toolbar floats over the map", r["toolbar"], r["stage"])
            assert pg.ev("""[...document.querySelectorAll('.toolbar button, .toolbar a')].every((x) => { const b = x.getBoundingClientRect();
              const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return top === x || x.contains(top); })"""), "a toolbar control is covered"
            assert pg.ev("""(() => { const t = document.querySelector('.toolbar').getBoundingClientRect().bottom;
              return [...document.querySelectorAll('#graph .ge-node')].every((n) => n.getBoundingClientRect().top >= t - 0.5); })()"""), "a box is under the toolbar"
            pg.csp_clean(); pg.close()
        finally:
            S.stop()


def c_fold_triggers(b, S0, engine):
    """FD3: the first pan, wheel, key or tap on a box, and a press on Show all or Key, folds the header into the bar at once (before the press's own click is handled);
    the map area is then at least 85 percent of the window at 360x640 and 390x844. Nothing folds on a pointerdown in the header itself."""
    def pan(pg, w, h):
        pg.page.mouse.move(w / 2, h * 0.7); pg.page.mouse.down(); pg.page.mouse.move(w / 2 + 40, h * 0.7 + 30, steps=4)
        pg.page.wait_for_timeout(60)
        assert fold_is_bar(pg), "the pan has not folded the header before the button is released"     # a mouse's release would also click
        pg.page.mouse.up()
    def wheel(pg, w, h):
        pg.page.mouse.move(w / 2, h * 0.7); pg.page.mouse.wheel(0, 120)
    def key(pg, w, h):
        pg.ev("document.getElementById('graph-show-all').focus()")
        pg.page.keyboard.press("ArrowDown")
    def tapbox(pg, w, h):
        pg.page.click("#graph .ge-node")
    def showall(pg, w, h):
        pg.page.click("#graph-show-all")
    def keybtn(pg, w, h):
        pg.page.click("#graph-key")
    for w, h in FOLD_PHONES:
        for name, act in (("pan", pan), ("wheel", wheel), ("key", key), ("tap a box", tapbox), ("Show all", showall), ("Key", keybtn)):
            S, pg = fold_open(b, engine, w, h)
            try:
                pg.page.mouse.click(w / 2, 20)           # a press in the header itself changes nothing
                assert not fold_is_bar(pg), (name, "a press in the header folded it")
                act(pg, w, h)
                pg.page.wait_for_timeout(120)
                r = pg.ev(FOLD_RECTS_JS)
                assert fold_is_bar(pg), (name, w, h, r)
                # a card or the Key panel open (the tap on a box, the Key button) takes the tray's share of the window on a phone: 45 percent; the map keeps the rest less what lies above it (bar, toolbar)
                lo = 0.85 * h if name not in ("tap a box", "Key") else 0.55 * h - r["stage"]["top"] - 2
                assert r["bar"]["h"] <= 48 and r["stage"]["h"] >= lo, (name, w, h, r["bar"], r["stage"])
                pg.close()
            finally:
                S.stop()


def c_fold_reopen(b, S0, engine):
    """FD4: the bar's button opens the header again, in full (the scope line too: nothing the fold hides is lost), never taller than 60 percent of the window and
    scrollable, and the bar goes; a later pan folds it once more; the header's first control takes the focus."""
    for w, h in FOLD_PHONES:
        S, pg = fold_open(b, engine, w, h)
        try:
            pg.page.click("#graph-show-all"); pg.page.wait_for_timeout(120)
            assert fold_is_bar(pg)
            pg.page.click("#graph-intro-show"); pg.page.wait_for_timeout(120)
            r = pg.ev(FOLD_RECTS_JS)
            assert not fold_is_bar(pg) and r["bar"]["disp"] == "none", r
            assert r["intro"]["h"] <= 0.6 * h + 1 and r["front"]["disp"] != "none", (w, h, r["intro"], r["front"])
            assert pg.ev("(() => { const a = document.activeElement; return !!a && a.closest('.intro') !== null; })()"), "the focus did not go into the header"
            pg.page.mouse.move(w / 2, h * 0.8); pg.page.mouse.down(); pg.page.mouse.move(w / 2 + 30, h * 0.8 + 20, steps=3); pg.page.mouse.up(); pg.page.wait_for_timeout(120)
            assert fold_is_bar(pg), "a pan after the reopen does not fold again"
            pg.csp_clean(); pg.close()
        finally:
            S.stop()


def c_fold_desktop_unchanged(b, S0, engine):
    """FD5: at 1280x900 nothing is new: the bar is not shown, a pan, a wheel or a tap folds nothing, the header keeps its type (20 and 16 px) and the toolbar stays in the
    flow; the rects of the page equal those of the same page WITHOUT the marker (the shell of the live map)."""
    S, pg = fold_open(b, engine, 1280, 900)
    S2, pg2 = fold_open(b, engine, 1280, 900, bar=False)
    try:
        r, r2 = pg.ev(FOLD_RECTS_JS), pg2.ev(FOLD_RECTS_JS)
        assert r["bar"]["disp"] == "none" and r["h1"]["fs"] == "20px" and r["sentence"]["fs"] == "16px" and r["toolbar"]["pos"] != "absolute", r
        for k in ("intro", "h1", "sentence", "front", "toolbar", "stage"):
            assert r[k] == r2[k], (k, r[k], r2[k])
        pg.page.mouse.move(640, 600); pg.page.mouse.down(); pg.page.mouse.move(700, 640, steps=3); pg.page.mouse.up(); pg.page.mouse.wheel(0, 100); pg.page.keyboard.press("ArrowDown")
        pg.page.wait_for_timeout(150)
        assert not fold_is_bar(pg) and pg.ev(FOLD_RECTS_JS)["intro"]["h"] == r["intro"]["h"], "the header folded on a desktop window"
        pg.csp_clean(); pg.close(); pg2.close()
    finally:
        S.stop(); S2.stop()


def c_fold_live_map_unchanged(b, S0, engine):
    """FD6: the live map's page (its shell has no bar) is identical with and without the fold: the same page built with the FOLD block of graph.css and the fold script
    taken out has the same rect and computed type for the header, the toolbar and the stage at 390x844 and 1280x900, and a pan folds nothing."""
    def strip_css(css):
        a, z = css.index("/* FOLD BEGIN"), css.index("/* FOLD END */")
        return css[:a] + css[z + len("/* FOLD END */"):]
    for w, h in ((390, 844), (1280, 900)):
        S, pg = fold_open(b, engine, w, h, live=True)
        S2, pg2 = fold_open(b, engine, w, h, live=True, mutate={"graph.css": strip_css})
        try:
            r, r2 = pg.ev(FOLD_RECTS_JS), pg2.ev(FOLD_RECTS_JS)
            assert r == r2, (w, h, r, r2)
            pg.page.mouse.move(w / 2, h * 0.7); pg.page.mouse.down(); pg.page.mouse.move(w / 2 + 30, h * 0.7 + 20, steps=3); pg.page.mouse.up(); pg.page.wait_for_timeout(120)
            if sheet_open(pg):      # the double engine takes the release over a box for a tap: the card's tray shortens the map; close it, the fold is what is under test
                pg.page.keyboard.press("Escape"); wait_sheet(pg, False)
            assert pg.ev(FOLD_RECTS_JS) == r, "a pan changed the live page's layout"
            pg.csp_clean(); pg.close(); pg2.close()
        finally:
            S.stop(); S2.stop()


def c_fold_resize_to_desktop(b, S0, engine):
    """FD7: a window made wider while folded (a turned tablet, a resized browser) unfolds by itself: the header is back and the bar is gone."""
    S, pg = fold_open(b, engine, 390, 500)
    try:
        assert fold_is_bar(pg)
        pg.page.set_viewport_size({"width": 1280, "height": 900}); pg.page.wait_for_timeout(200)
        r = pg.ev(FOLD_RECTS_JS)
        assert not fold_is_bar(pg) and r["intro"]["disp"] != "none" and r["bar"]["disp"] == "none", r
        pg.csp_clean(); pg.close()
    finally:
        S.stop()


FOLD_TRY_JS = """(() => { const r = (e) => { const b = e.getBoundingClientRect(); return { h: Math.round(b.height * 10) / 10, l: b.left, r: b.right, t: b.top, b: b.bottom }; };
  const q = (s) => document.querySelector(s), vis = (e) => e && e.getClientRects().length > 0;
  const top = (e) => { const b = e.getBoundingClientRect(), x = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return x === e || e.contains(x); };
  const a = q('.intro .links > a'), btn = q('#graph-about-open'), ba = q('#graph-intro-bar > a'), bb = q('#graph-intro-show');
  const kids = [...document.querySelectorAll('.intro .links > *')].filter(vis).map(r);
  return { a: vis(a) ? r(a) : null, btn: vis(btn) ? r(btn) : null, aUnder: a ? getComputedStyle(a).textDecorationLine : null, aTop: vis(a) ? top(a) : null,
           ba: vis(ba) ? r(ba) : null, bb: vis(bb) ? r(bb) : null, baTop: vis(ba) ? top(ba) : null, baUnder: ba ? getComputedStyle(ba).textDecorationLine : null,
           barTitleH: vis(q('#graph-intro-bar .bar-title')) ? r(q('#graph-intro-bar .bar-title')).h : null, barTitleW: vis(q('#graph-intro-bar .bar-title')) ? r(q('#graph-intro-bar .bar-title')).r - r(q('#graph-intro-bar .bar-title')).l : null, bar: vis(q('#graph-intro-bar')) ? r(q('#graph-intro-bar')) : null,
           kidsRight: kids.length ? Math.max(...kids.map((k) => k.r)) : null, kidsLeft: kids.length ? Math.min(...kids.map((k) => k.l)) : null,
           hintH: vis(q('.intro .links .hint')) ? r(q('.intro .links .hint')).h : null, hintT: vis(q('.intro .links .hint')) ? r(q('.intro .links .hint')).t : null, hintR: vis(q('.intro .links .hint')) ? r(q('.intro .links .hint')).r : null, hintSW: vis(q('.intro .links .hint')) ? q('.intro .links .hint').scrollWidth : null, hintCW: vis(q('.intro .links .hint')) ? q('.intro .links .hint').clientWidth : null, hintOv: q('.intro .links .hint') ? getComputedStyle(q('.intro .links .hint')).overflowX + ' ' + getComputedStyle(q('.intro .links .hint')).textOverflow : null, introH: vis(q('.intro')) ? r(q('.intro')).h : null,
           vw: window.innerWidth, docW: document.documentElement.scrollWidth }; })()"""


def c_fold_try_link(b, S0, engine):
    """FD13: the "What to try" link (Sol's assembler adds it first in the link line and first in the bar): it is a link (underlined), as tall as the button beside it, the
    topmost thing at its centre, the link line never wraps (the hint is on the link's row from 360 wide, one line, whole, cut with an ellipsis only if it were too long, and not shown below 360 wide: nothing past the right edge at 320 px, no sideways scroll; at 360 x 640 the header with the link stays within the quarter of the window also when the text is set wider, the way another platform's text metrics do),
    and in the folded bar the title is still one line, the bar at most 48 px and the link's height the Show button's at least."""
    for w, h in ((360, 640), (390, 844), (359, 640), (320, 568), (1280, 900)):
        S, pg = fold_open(b, engine, w, h, anchors=True)
        try:
            r = pg.ev(FOLD_TRY_JS)
            assert r["a"] and r["btn"], (w, h, r)
            assert "underline" in r["aUnder"] and r["aTop"], (w, h, r)
            assert r["a"]["h"] >= r["btn"]["h"] - 0.5, ("the link is shorter than the button beside it", w, h, r["a"], r["btn"])
            # the link line never wraps (the platforms measured 16 px apart when it did): the hint is on the link's row, one line, cut with an ellipsis, inside the window
            if w < 360:      # Linux measured 'Tap a box' one pixel too long beside the link at 320, and an own line costs about 20 px of header: below 360 wide the hint is not shown (Ariadne, 11-28)
                assert r["hintH"] is None, ("below 360 wide the hint is still shown", w, h, r["hintH"])
                assert r["introH"] <= (0.25 if w >= 359 else 0.27) * h, ("below 360 wide the header is over its bound (a quarter from 359 wide; 27 percent at 320 x 568, which already passes the quarter without the hint: 25.8 percent; an own-line hint would be about 29)", w, h, r["introH"])
            else:
                assert r["hintT"] is not None and r["hintT"] < r["a"]["b"] - 0.5, ("the hint is missing or not on the link's row", w, h, r["hintT"], r["a"])
                assert r["hintR"] <= r["vw"] + 0.5 and r["hintOv"] == "hidden ellipsis", ("the hint is outside the window, or not cut with an ellipsis when it is too long", w, h, r["hintR"], r["hintOv"])
                assert r["hintSW"] <= r["hintCW"], ("the hint is clipped: it is cut with an ellipsis (it needs %s px and has %s)" % (r["hintSW"], r["hintCW"]), w, h)
            assert r["hintH"] is None or r["hintH"] <= 24, ("the hint wraps into more than one line", w, h, r["hintH"])
            assert w != 360 or r["introH"] <= 0.25 * h, ("the header with the link is over a quarter of the window", w, h, r["introH"])
            assert r["kidsLeft"] >= 0 and r["kidsRight"] <= r["vw"] + 0.5 and r["docW"] <= r["vw"], ("the link line leaves the window", w, h, r)
            pg.csp_clean(); pg.close()
        finally:
            S.stop()
    # another platform's text metrics: the same page with every letter spaced .08em wider (Linux measured 16 px taller than macOS at 360 x 640 when the line wrapped)
    S, pg = fold_open(b, engine, 360, 640, anchors=True, mutate={"graph.css": lambda css: css + "\n.intro, .intro * { letter-spacing: 0.08em; }\n"})
    try:
        r = pg.ev(FOLD_TRY_JS)
        assert r["introH"] <= 0.25 * 640 and r["hintH"] <= 24 and r["docW"] <= r["vw"] and r["hintSW"] <= r["hintCW"], ("with wider text: the header, the hint (whole) or the width is out of bounds", r["introH"], r["hintH"], r["docW"], r["hintSW"], r["hintCW"])
        pg.csp_clean(); pg.close()
    finally:
        S.stop()
    # a hint far longer than 'Tap a box' (a later string, another language): the link line still does not wrap, the hint is cut with an ellipsis, the header stays within the quarter
    S, pg = fold_open(b, engine, 360, 640, anchors=True, mutate={"graph.css": lambda css: css + "\n.intro .links .hint::after { content: ' and then a good many more words, so that the hint cannot sit beside the link'; }\n"})
    try:
        r = pg.ev(FOLD_TRY_JS)
        assert r["hintH"] is not None and r["hintH"] <= 24 and r["introH"] <= 0.25 * 640 and r["docW"] <= r["vw"] and r["hintOv"] == "hidden ellipsis" and r["hintSW"] > r["hintCW"], ("a long hint wraps, is not cut with an ellipsis, or pushes the header past a quarter", r["hintH"], r["introH"], r["docW"], r["hintOv"], r["hintSW"], r["hintCW"])
        pg.csp_clean(); pg.close()
    finally:
        S.stop()
    for w, h in ((390, 500), (320, 480)):
        S, pg = fold_open(b, engine, w, h, anchors=True, fix="graphview")
        try:
            assert fold_is_bar(pg)
            r = pg.ev(FOLD_TRY_JS)
            assert r["ba"] and r["bb"], (w, h, r)
            assert "underline" in r["baUnder"] and r["baTop"], (w, h, r)
            assert r["ba"]["h"] >= r["bb"]["h"] - 0.5 and r["bar"]["h"] <= 48, (w, h, r["ba"], r["bb"], r["bar"])
            assert r["barTitleH"] <= 1.4 * 14 + 1, ("the bar title is not one line", w, h, r["barTitleH"])
            assert r["bar"]["r"] <= r["vw"] + 0.5 and r["docW"] <= r["vw"], ("the bar leaves the window", w, h, r)
            assert r["barTitleW"] >= 60, ("the bar title is squeezed away by the link", w, h, r["barTitleW"])
            pg.csp_clean(); pg.close()
        finally:
            S.stop()
    # a shell WITHOUT the link: the block changes nothing, even with a hint long enough to wrap (the hint rule must not match a link line that has no link)
    longer = lambda css: css + "\n.intro .links .hint::after { content: ' and then a good many more words, so that the hint cannot sit beside the button'; }\n"
    def stripped(css):
        a, z = css.index("/* TRYLINK BEGIN"), css.index("/* TRYLINK END */")
        return longer(css[:a] + css[z + len("/* TRYLINK END */"):])
    for w, h in ((360, 640), (320, 568), (600, 800), (1280, 900)):
        S, pg = fold_open(b, engine, w, h, mutate={"graph.css": longer})
        S2, pg2 = fold_open(b, engine, w, h, mutate={"graph.css": stripped})
        try:
            r, r2 = pg.ev(FOLD_RECTS_JS), pg2.ev(FOLD_RECTS_JS)
            assert (w != 360 or r["links"]["h"] > 50) and r == r2, ("the block changes a header that has no link", w, h, r["links"], r2["links"])
            pg.csp_clean(); pg.close(); pg2.close()
        finally:
            S.stop(); S2.stop()


def compose_mutations(first, then):
    """The mutant's file edits, then the case's own (a case may build its page with edits of its own, e.g. FD13's longer hint and its stripped block): both apply, the mutant first."""
    first, then = first or {}, then or {}
    def both(f, g):
        return lambda t: (g(f(t)) if f and g else (f or g)(t))
    return {k: both(first.get(k), then.get(k)) for k in set(first) | set(then)}


def c_fold_mutants(b, S0, engine):
    """FD8: the mutants of the fold (the four first named below, then the later ones named in the table), each turns a case red: the fold on pointerdown removed (FD3), the bar's height raised to 120 px (FD2), the toolbar floated over the map while folded (FD2), the phone media query widened to 1400 px (FD5)."""
    muts = {
        "a sheet does not fold": ({"page/viewfold.js": lambda x: x.replace('{ if (!sheet.hidden) fold(null); }', '{ }').replace("    if (!sheet.hidden) fold(null);\n  }\n", "  }\n")}, c_fold_sheet_folds),
        "no fold on a pan": ({"page/viewfold.js": lambda t: t.replace("> PAN_PX", "> 100000")}, c_fold_triggers),
        "fold on pointerdown": ({"page/viewfold.js": lambda t: t.replace("down = { x: e.clientX, y: e.clientY }; }", "down = { x: e.clientX, y: e.clientY }; fold(null); }")}, c_fold_tap_holds),
        "no refit after a press": ({"page/app.js": lambda t: t.replace('t.closest("#graph-show-all, .view-switch")', 't.closest("#nothing")')}, c_fold_after),
        "bar 120 px": ({"graph.css": lambda t: t.replace("height: 36px; padding: 0 12px; background", "height: 120px; padding: 0 12px; background")}, c_fold_short_window_starts_folded),
        "toolbar floats over the map": ({"graph.css": lambda t: t.replace("/* FOLD END */", "body:has(#graph-intro-bar:not([hidden])) .toolbar { position: absolute; top: 6px; left: 6px; z-index: 6; }\n/* FOLD END */")}, c_fold_short_window_starts_folded),
        "hint may wrap": ({"graph.css": lambda t: t.replace("overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }", "overflow: hidden; text-overflow: ellipsis; }")}, c_fold_try_link),
        "hint not cut": ({"graph.css": lambda t: t.replace("min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }", "min-width: 0; white-space: nowrap; text-overflow: ellipsis; }")}, c_fold_try_link),
        "hint rule also without the link": ({"graph.css": lambda t: t.replace(".intro .links:has(> a) .hint { flex: 1 1 0;", ".intro .links .hint { flex: 1 1 0;")}, c_fold_try_link),
        "link is 20 px tall": ({"graph.css": lambda t: t.replace(".intro .links > a, .intro-bar > a { display: inline-flex; align-items: center; min-height: 44px;", ".intro .links > a, .intro-bar > a { display: inline-flex; align-items: center; min-height: 20px;")}, c_fold_try_link),
        "phone link is 20 px tall": ({"graph.css": lambda t: t.replace("body:has(#graph-intro-bar) .intro .links > a { min-height: 40px; }", "body:has(#graph-intro-bar) .intro .links > a { min-height: 20px; }")}, c_fold_try_link),
        "bar link is 10 px tall": ({"graph.css": lambda t: t.replace(".intro-bar > a { flex: none; min-height: 36px;", ".intro-bar > a { flex: none; min-height: 10px;")}, c_fold_try_link),
        "link is not underlined": ({"graph.css": lambda t: t.replace("color: var(--theorem); text-decoration: underline; font-family: var(--sans); white-space: nowrap;", "color: var(--theorem); text-decoration: none; font-family: var(--sans); white-space: nowrap;")}, c_fold_try_link),
        "hint shown below 360": ({"graph.css": lambda t: t.replace(".intro .links:has(> a) .hint { display: none; }", ".intro .links:has(> a) .hint { }")}, c_fold_try_link),
        "hide rule at 300": ({"graph.css": lambda t: t.replace("@media (max-width: 359.98px) {", "@media (max-width: 300px) {")}, c_fold_try_link),
        "hide rule also without the link": ({"graph.css": lambda t: t.replace(".intro .links:has(> a) .hint { display: none; }", ".intro .links .hint { display: none; }")}, c_fold_try_link),
        "media query widened": ({"graph.css": lambda t: t.replace("(max-width: 600px)", "(max-width: 1400px)")}, c_fold_desktop_unchanged),
    }
    if engine == "double":
        del muts["no refit after a press"]      # the double has no camera: a refit cannot be seen (the real engine run holds it)
    for name, (mut, fn) in muts.items():
        orig = fold_served
        def served(engine_, bar=True, mutate=None, live=False, fix=None, anchors=False, _m=mut):
            return orig(engine_, bar, compose_mutations(_m, mutate), live, fix, anchors)
        globals()["fold_served"] = served
        try:
            try:
                fn(b, S0, engine)
            except AssertionError:
                continue
            raise AssertionError("MUTANT SURVIVED: " + name)
        finally:
            globals()["fold_served"] = orig


FOLD_TAP_JS = """(() => { const s = document.querySelector('#graph').getBoundingClientRect();
  return [...document.querySelectorAll('#graph .ge-node')].map((n) => { const b = n.getBoundingClientRect();
    const t = document.querySelector('.toolbar').getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    return { id: n.getAttribute('data-node'), x: cx, y: cy, inside: b.left >= s.left && b.right <= s.right && b.top >= s.top && b.bottom <= s.bottom,
             visible: cx > s.left && cx < s.right && cy > s.top && cy < s.bottom && !(cx >= t.left && cx <= t.right && cy >= t.top && cy <= t.bottom) }; }); })()"""
FOLD_OPENED_JS = "(() => { const a = document.querySelector('#graph-sheet-body article, #graph-sheet-body .card'); return a ? (a.getAttribute('id') || a.getAttribute('data-id')) : null; })()"


def fold_tap(pg, x, y):
    pg.page.touchscreen.tap(x, y)


def c_fold_tap_holds(b, S0, engine):
    """FD9: a TAP ON A BOX IN THE START STATE opens that same box (not a neighbour, not nothing) at 360x640 and 390x844: the fold comes after the click, so the box is
    under the finger from the touch to the release. Every box fully in view is tapped, each on a fresh page, and compared with the same page without the bar."""
    for w, h in FOLD_PHONES:
        S, pg = fold_open(b, engine, w, h, fix="graphview"); S2, pg2 = fold_open(b, engine, w, h, bar=False, fix="graphview")
        try:
            boxes = [n for n in pg.ev(FOLD_TAP_JS) if n["inside"]]
            assert len(boxes) >= 2, boxes
            pg.close(); pg2.close()
            for want in [n["id"] for n in boxes]:
                got = {}
                for name, bar in (("fold", True), ("plain", False)):
                    Sx, px = fold_open(b, engine, w, h, bar=bar, fix="graphview")      # the plain page's header is taller: each tree's own box is tapped
                    try:
                        n = [x for x in px.ev(FOLD_TAP_JS) if x["id"] == want][0]
                        fold_tap(px, n["x"], n["y"])
                        px.wait("document.getElementById('graph-sheet').hidden === false", 6000)
                        got[name] = px.ev(FOLD_OPENED_JS)
                        if bar:
                            px.page.wait_for_timeout(150)
                            assert fold_is_bar(px), (w, h, want, "a tap did not fold")
                        px.close()
                    finally:
                        Sx.stop()
                assert got["fold"] == got["plain"] and got["fold"] == want, (w, h, want, got)
        finally:
            S.stop(); S2.stop()
    for w, h in FOLD_PHONES:       # a press on a toolbar button is a click: it must still land on the button (a fold at the pointerdown moves the button away)
        Sx, px = fold_open(b, engine, w, h, fix="graphview")
        try:
            k = px.ev("(() => { const r = document.getElementById('graph-key').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
            fold_tap(px, k[0], k[1])
            px.wait("document.getElementById('graph-sheet').hidden === false", 6000)
            px.page.wait_for_timeout(150)
            assert fold_is_bar(px), (w, h, "a press on Key did not fold")
            px.close()
        finally:
            Sx.stop()


def c_fold_after(b, S0, engine):
    """FD10: after the fold the map uses the new stage: nothing of the page's own header stands where it was (the stage covers the freed band: the element at a point
    there is inside #graph), a tap on a box drawn on the larger stage opens that box, a press on Show all frames every box inside the larger stage, and a press on Graph
    (the first, which folds) draws the spine on the larger stage with every box inside it and a tap on one of them opens its panel."""
    for w, h in FOLD_PHONES:
        S, pg = fold_open(b, engine, w, h, fix="graphview")
        try:
            pg.page.mouse.move(w / 2, h * 0.75); pg.page.mouse.down(); pg.page.mouse.move(w / 2 + 25, h * 0.75 + 10, steps=4); pg.page.mouse.up(); pg.page.wait_for_timeout(150)
            assert fold_is_bar(pg)
            r = pg.ev(FOLD_RECTS_JS)
            assert abs(r["stage"]["top"] - (r["bar"]["h"] + r["toolbar"]["h"])) < 1.5 and r["stage"]["h"] >= 0.85 * h, (r["bar"], r["toolbar"], r["stage"])
            assert pg.ev("""(() => { const t = document.querySelector('.toolbar').getBoundingClientRect().bottom;
              return [...document.querySelectorAll('#graph .ge-node')].filter((n) => n.getBoundingClientRect().top < t - 0.5).length === 0; })()"""), "a box stands under the toolbar after the fold"
            below = r["bar"]["h"] + r["toolbar"]["h"] + 10
            assert r["bar"]["h"] < below < 0.25 * h, below
            assert pg.ev("(() => { const e = document.elementFromPoint(%d, %d); return !!e && (e.closest('#graph') !== null); })()" % (w / 2, below)), "the freed band is not the stage"
            boxes = [n for n in pg.ev(FOLD_TAP_JS) if n["visible"]]
            assert boxes, "no box in view after the fold"
            n = boxes[0]
            fold_tap(pg, n["x"], n["y"])
            pg.wait("document.getElementById('graph-sheet').hidden === false", 6000)
            assert pg.ev(FOLD_OPENED_JS) == n["id"], (n, pg.ev(FOLD_OPENED_JS))
            pg.close()
        finally:
            S.stop()
        S, pg = fold_open(b, engine, w, h, fix="graphview")
        try:
            pg.page.click("#graph-show-all"); pg.page.wait_for_timeout(500)
            first = pg.ev(FOLD_TAP_JS)
            assert fold_is_bar(pg) and all(x["inside"] for x in first), first
            pg.page.click("#graph-show-all"); pg.page.wait_for_timeout(500)       # a second press frames the map on the larger stage: the press that folded already did
            second = pg.ev(FOLD_TAP_JS)
            assert [x["id"] for x in first] == [x["id"] for x in second] and all(abs(a_["x"] - b_["x"]) < 1.5 and abs(a_["y"] - b_["y"]) < 1.5 for a_, b_ in zip(first, second)), (first, second)
            pg.close()
        finally:
            S.stop()
        S, pg = fold_open(b, engine, w, h, fix="graphview")
        try:
            pg.page.click('button.view-btn[data-id="graph"]')
            pg.wait("document.querySelectorAll('.graph-spine .ge-node').length === 4", 6000); pg.page.wait_for_timeout(300)
            assert fold_is_bar(pg)
            r = pg.ev(FOLD_RECTS_JS)
            sp = pg.ev("""(() => { const s = document.querySelector('.graph-spine').getBoundingClientRect(), b = s.height;
              return { h: s.height, inside: [...document.querySelectorAll('.graph-spine .ge-node')].map((n) => { const q = n.getBoundingClientRect();
                return q.left >= s.left - 1 && q.right <= s.right + 1 && q.top >= s.top - 1 && q.bottom <= s.bottom + 1; }) }; })()""")
            assert sp["h"] >= 0.85 * h and all(sp["inside"]), (w, h, sp)
            assert pg.ev("""(() => { const t = document.querySelector('.toolbar').getBoundingClientRect().bottom;
              return [...document.querySelectorAll('.graph-spine .ge-node')].every((n) => n.getBoundingClientRect().top >= t - 0.5); })()"""), "a spine box is under the toolbar"
            pg.page.click(".graph-spine .ge-node")
            pg.wait("document.querySelector('#graph-sheet-body .spine-panel')", 6000)
            pg.csp_clean(); pg.close()
        finally:
            S.stop()


def c_fold_about_copies(b, S0, engine):
    """FD11: contract (c): what the compact header does not show is also in the About panel. On a phone the panel opened holds, first, copies of the header's sentence and
    scope line (as the shell wrote them: the scope line is not in the header at the start); opened again after the window is made wider it holds none; a page whose
    shell has no bar never has them."""
    for w, h in FOLD_PHONES:
        S, pg = fold_open(b, engine, w, h, fix="graphview")
        try:
            pg.page.click("#graph-about-open"); pg.wait("document.getElementById('graph-sheet').hidden === false", 6000)
            got = pg.ev("[...document.querySelectorAll('#graph-about [data-fold-copy]')].map((p) => p.textContent)")
            assert got == [FOLD_SENTENCE, FOLD_SCOPE], got
            assert pg.ev("document.querySelector('#graph-about').firstElementChild.hasAttribute('data-fold-copy')"), "the copies are not first"
            assert pg.ev("[...document.querySelectorAll('#graph-about [data-fold-copy]')].every((p) => p.offsetHeight > 0)"), "a copy is not shown"
            pg.page.click("#graph-sheet-close"); pg.page.wait_for_timeout(100)
            pg.page.set_viewport_size({"width": 1280, "height": 900}); pg.page.wait_for_timeout(200)
            pg.page.click("#graph-about-open"); pg.wait("document.getElementById('graph-sheet').hidden === false", 6000)
            assert pg.ev("document.querySelectorAll('#graph-about [data-fold-copy]').length") == 0, "copies on a desktop window"
            pg.csp_clean(); pg.close()
        finally:
            S.stop()
    S, pg = fold_open(b, engine, 390, 844, live=True, fix="graphview")
    try:
        pg.page.click("#graph-about-open"); pg.wait("document.getElementById('graph-sheet').hidden === false", 6000)
        assert pg.ev("document.querySelectorAll('[data-fold-copy]').length") == 0
        pg.close()
    finally:
        S.stop()


def c_fold_sheet_folds(b, S0, engine):
    """FD12: at phone size whenever a sheet is open the header is folded: a page loaded with a direct link (#id of a step) opens its sheet with the header already
    folded; a hash that opens a sheet later folds it; closing the sheet leaves it folded; on a desktop window nothing folds."""
    for w, h in FOLD_PHONES:
        S = fold_served(engine, True, None, False, "graphview")
        try:
            pg = Pg(b, S.base + "graph/index.html#sk-file-1", w, h, mobile=True).settled()
            pg.wait("document.getElementById('graph-sheet').hidden === false", 6000); pg.page.wait_for_timeout(150)
            assert fold_is_bar(pg), (w, h, "a direct link left the header open", pg.ev(FOLD_RECTS_JS)["intro"])
            pg.page.click("#graph-sheet-close"); pg.page.wait_for_timeout(150)
            assert fold_is_bar(pg), "closing the sheet reopened the header"
            pg.close()
            pg = Pg(b, S.base + "graph/index.html", w, h, mobile=True).settled()
            assert not fold_is_bar(pg)
            pg.ev("location.hash = '#sk-part'")
            pg.wait("document.getElementById('graph-sheet').hidden === false", 6000); pg.page.wait_for_timeout(150)
            assert fold_is_bar(pg), "a hash that opened a sheet left the header open"
            pg.csp_clean(); pg.close()
        finally:
            S.stop()
    S = fold_served(engine, True, None, False, "graphview")
    try:
        pg = Pg(b, S.base + "graph/index.html#sk-file-1", 1280, 900).settled()
        pg.wait("document.getElementById('graph-sheet').hidden === false", 6000); pg.page.wait_for_timeout(150)
        assert not fold_is_bar(pg), "the header folded on a desktop window"
        pg.close()
    finally:
        S.stop()


REPO_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))))


def real_lean_shell_served(engine, mutate=None):
    """The Lean map's REAL shell (site/shell-lean.html with the words of site/strings-lean-shell.json), not the fixture's: the fixture's toolbar was narrower and hid issue 174."""
    shell = open(os.path.join(REPO_ROOT, "site", "shell-lean.html"), encoding="utf-8").read()
    words = json.load(open(os.path.join(REPO_ROOT, "site", "strings-lean-shell.json"), encoding="utf-8"))
    root = tempfile.mkdtemp(prefix="pg-tools-")
    assemble.assemble(root, engine, fix="graphview", mutate=mutate, shell_edit=lambda t: shell, words_edit=lambda w: w.update(words))
    return Served(root)


def c_toolbar_fits_real_shell(b, S0, engine, mutate=None):
    """T174: on the REAL Lean shell the toolbar (Cards | Graph, Map, Show all, Key) fits the window at 320, 340, 360 and 390 px wide, with the header open (568 px high: every control at least 44 x 44) and folded
    (480 px high, under the fold's 520: the fold's own compact controls, at least 32 px): the page is no wider than the window, the last control's right edge is inside it, and every control is the topmost thing at its centre."""
    S = real_lean_shell_served(engine, mutate)
    try:
        for w, h, floor in ((320, 568, 44), (340, 568, 44), (360, 568, 44), (390, 568, 44), (320, 480, 32), (360, 480, 32)):
            pg = Pg(b, S.base + "graph/index.html", w, h, mobile=True).settled()
            r = pg.ev("""(() => { const t = document.querySelector('.toolbar'), cs = [...t.querySelectorAll('button, .seg-here, .seg-link')];
              const bs = cs.map((e) => e.getBoundingClientRect());
              return { iw: innerWidth, sw: document.documentElement.scrollWidth, right: Math.max(...bs.map((x) => x.right)), minW: Math.min(...bs.map((x) => x.width)), minH: Math.min(...bs.map((x) => x.height)),
                       n: cs.length, topmost: cs.every((e) => { const x = e.getBoundingClientRect(), p = document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2); return p === e || e.contains(p); }) }; })()""")
            assert r["n"] >= 5, (w, r)
            assert r["iw"] <= w and r["sw"] <= w and r["right"] <= w + 0.5, (w, "the toolbar is wider than the window (a phone widens its layout viewport to fit the content, so the nominal width w is the measure)", h, r)
            assert r["minW"] >= floor - 0.1 and r["minH"] >= floor - 0.1, (w, h, "a control is under its minimum", floor, r)
            assert r["topmost"], (w, r)
            pg.close()
    finally:
        S.stop()


def once1(t, a, z):
    if t.count(a) != 1:
        raise ValueError(("the mutant's target is not exactly once", a, t.count(a)))      # not an AssertionError: the mutant runner counts those as a mutant killed (Aleph's read of PR 177)
    return t.replace(a, z)


def c_toolbar_mutants(b, S0, engine):
    """T174 mutants: the narrow rule removed; the toolbar 'fixed' by shrinking the targets under 44 px: each turns T174 red."""
    for name, mut in (("narrow rule never applies", {"graph.css": lambda t: once1(t, "@media (max-width: 359px) {\n  .toolbar", "@media (max-width: 1px) {\n  .toolbar")}),
                      ("targets shrunk to fit", {"graph.css": lambda t: once1(t, ".toolbar :is(.seg-here, .seg-link, .view-btn, .tool) { padding: 0 8px; }", ".toolbar :is(.seg-here, .seg-link, .view-btn, .tool) { padding: 0 8px; min-width: 30px; min-height: 30px; width: 30px; height: 30px; }")})):
        try:
            c_toolbar_fits_real_shell(b, S0, engine, mutate=mut)
        except AssertionError:
            continue
        raise AssertionError("MUTANT SURVIVED: " + name)


FOLD_CASES = [
    ("FD1: on a phone the header starts compact: a quarter of the window at most, the sentence whole, no scope line", c_fold_start_compact),
    ("FD2: under 520 px of window height the page starts folded: a bar of 48 px at most, the toolbar in the flow under it, the map area 85 percent, no box under the toolbar", c_fold_short_window_starts_folded),
    ("FD3: a pan, a wheel, a key, a tap on a box, Show all and Key each fold the header at once; a press in the header does not", c_fold_triggers),
    ("FD4: the bar's button opens the whole header again (scope line too), at most 60 percent of the window; the next pan folds it", c_fold_reopen),
    ("FD5: desktop is unchanged: no bar, no fold, the type and the toolbar as they were", c_fold_desktop_unchanged),
    ("FD6: the live map (no bar in its shell) is identical with and without the fold's CSS and script", c_fold_live_map_unchanged),
    ("FD7: a window made wider while folded unfolds by itself", c_fold_resize_to_desktop),
    ("FD9: a tap on a box in the start state opens that same box, at both phone sizes", c_fold_tap_holds),
    ("FD10: after the fold the map uses the larger stage: a tap opens the right box, Show all and Graph frame everything inside it", c_fold_after),
    ("FD11: on a phone the About panel also holds the header's sentence and scope line, first; none on a desktop window or the live map", c_fold_about_copies),
    ("FD12: at phone size an open sheet folds the header: a direct link at load, a hash later; closing leaves it folded; desktop unchanged", c_fold_sheet_folds),
    ("FD13: the What to try link: underlined, as tall as the button beside it, the hint whole on its row from 360 wide and not shown below, fits the folded bar", c_fold_try_link),
    ("FD8: the mutants of the fold each turn a case red", c_fold_mutants),
    ("T174: on the real Lean shell the toolbar fits the window at 320, 340, 360 and 390 px with the header open (controls at least 44 x 44) and at 320 and 360 folded (at least 32)", c_toolbar_fits_real_shell),
    ("T174 mutants: the narrow rule never applying, the targets shrunk to fit: each turns T174 red", c_toolbar_mutants),
]


# ---- the Graph view (graphview.js): the switch, the lazy read of spine.json, the spine drawn by a second engine, the failure event ----
GV_INIT = ("window.__gp = []; window.__gpmeta = []; document.addEventListener('graphpage-failure', function (e) { window.__gp.push(e.detail); "
           "window.__gpmeta.push({ cancelable: e.cancelable, composed: e.composed, bubbles: e.bubbles, type: e.type, isTrusted: e.isTrusted }); });")
GV_PATH = "/graph/spine.json"


def gv(b, engine, spine_edit=None, index_edit=None, fix="graphview", width=390, height=844, wait_for="graph", cards_edit=None):
    """The graphview fixture (made-up text) served, a listener for the failure event registered BEFORE the page loads, the page open at `width`."""
    root = tempfile.mkdtemp(prefix="pg-gv-")
    assemble.assemble(root, engine, fix=fix, spine_edit=spine_edit, index_edit=index_edit, cards_edit=cards_edit)
    Handler.seen.clear()
    S = Served(root)
    pg = Pg(b, S.base + "graph/index.html", width, height, init=GV_INIT)
    if wait_for == "graph":
        pg.settled()
    return S, pg


def gv_clean():
    Handler.blocked.clear(); Handler.garbage.clear(); Handler.status.clear(); Handler.delay.clear()


def gv_spine_requests():
    return len([x for x in Handler.seen if x.split("?")[0] == GV_PATH])


def gv_state(pg):
    return pg.ev("""(() => { const q = (s) => document.querySelector(s);
      return { cards: q('#graph').hidden === false, spine: q('.graph-spine') ? q('.graph-spine').hidden === false : null, notice: q('#graph-notice').hidden === false,
        noticeText: q('#graph-notice').textContent, nodes: document.querySelectorAll('.graph-spine .ge-node').length, cardNodes: document.querySelectorAll('#graph .ge-node').length,
        pressed: [...document.querySelectorAll('button.view-btn')].map((x) => x.getAttribute('data-id') + ':' + x.getAttribute('aria-pressed')), events: window.__gp }; })()""")


def gv_press(pg, which):
    pg.page.click('button.view-btn[data-id="%s"]' % which)
    pg.page.wait_for_timeout(250)


def c_gv_live_silent(b, S0, engine):
    """GV1: on the live map (no view words) there is no switch, no Graph stage, no request for spine.json and not one event, through taps, a key, the About
    block and deep links."""
    root = tempfile.mkdtemp(prefix="pg-gv-live-")
    assemble.assemble(root, engine)
    Handler.seen.clear()
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 1024, 800, init=GV_INIT).settled()
        tap(pg, "goal-chain")
        wait_sheet(pg, True)
        pg.page.click("#graph-key")
        pg.page.click("#graph-about-open")
        at_hash(pg, "a1")
        pg.page.wait_for_timeout(400)
        st = gv_state(pg)
        assert st["spine"] is None and pg.ev("document.querySelectorAll('button.view-btn').length") == 0, st
        assert pg.ev("document.querySelectorAll('.view-switch').length") == 0
        assert st["events"] == [], st["events"]
        assert gv_spine_requests() == 0, Handler.seen
        pg.csp_clean(); pg.close()
    finally:
        S.stop()


def c_made_tap(b, S0, engine, w, h, mobile):
    """B2: a tap on a drawn box opens the same card; the parts button on a part with children opens its parts."""
    S = made_served(engine, MADE_ABOUT_BLOCK)
    try:
        pg = Pg(b, S.base + "graph/index.html", w, h, mobile=mobile).settled()
        tap(pg, "sk-part-2")
        made_expect(pg, "sk-part-2", "DIV", "Part sk-part-2", "Part")
        tap(pg, "sk-part")
        made_expect(pg, "sk-part", "DIV", "Part sk-part", "Part")
        assert pg.ev("document.querySelector('#graph-sheet-tools .sheet-tool').textContent") == "Open its parts"
        pg.page.click("#graph-sheet-tools .sheet-tool")
        wait_sheet(pg, False)
        pg.wait("document.querySelector('[data-node=\"sk-group-a\"]')")
        tap(pg, "sk-group-a")
        made_expect(pg, "sk-group-a", "DIV", "Group sk-group-a", "Group")
        pg.page.click("#graph-sheet-tools .sheet-tool")
        wait_sheet(pg, False)
        pg.wait("document.querySelector('[data-node=\"sk-file-1\"]')")
        tap(pg, "sk-file-1")
        made_expect(pg, "sk-file-1", "DIV", MADE_FILE1_PLAIN, "File", True, 1)
        made_healthy(pg)
        pg.close()
    finally:
        S.stop()


MADE_TRACE_JS = ("document.querySelectorAll('.card, .claim, .sheet-status, .note-label, .note-source, .note-body').length === 0 && "
                 "document.getElementById('graph-sheet-body').childNodes.length === 0 && document.getElementById('graph-sheet').hidden === true")


def c_made_close_reopen(b, S0, engine, w, h, mobile):
    """B3 (M3): closing a made card leaves no trace (no placeholder, nothing in #graph-cards or the sheet, the card is out of the page); a reopen shows
    the SAME card again (the same element, made once and kept), identical, twice over."""
    S = made_served(engine, MADE_ABOUT_BLOCK)
    try:
        pg = Pg(b, S.base + "graph/index.html", w, h, mobile=mobile).settled()
        cards = pg.ev("document.getElementById('graph-cards').outerHTML")
        assert pg.ev(MADE_TRACE_JS), "a clean start"
        at_hash(pg, "sk-file-1")
        pg.wait("document.querySelector('#graph-sheet-body .claim')", 6000)
        pg.ev("(() => { const c = document.getElementById('graph-sheet-body').firstElementChild; window.__c = c; window.__html = c.outerHTML; })()")
        assert pg.ev("window.__c.querySelectorAll('.note-body').length") == 1
        pg.page.click("#graph-sheet-close")
        wait_sheet(pg, False)
        assert pg.ev(MADE_TRACE_JS), "close leaves a trace"
        assert pg.ev("window.__c.parentNode === null && !window.__c.isConnected"), "the made card is out of the page"
        assert pg.ev("document.getElementById('graph-cards').outerHTML") == cards, "#graph-cards changed"
        assert pg.ev("window.__c.querySelectorAll('.sheet-status, .note-label, .note-source, .note-body').length") == 0, "what the sheet added went with it"
        for how in ("tap", "escape"):
            tap(pg, "sk-file-1")
            pg.wait("document.getElementById('graph-sheet-body').firstElementChild", 6000)
            assert pg.ev("document.getElementById('graph-sheet-body').firstElementChild === window.__c"), "a reopen made a new card"
            assert pg.ev("document.getElementById('graph-sheet-body').firstElementChild.outerHTML === window.__html"), "a reopen is not identical"
            assert pg.ev("document.getElementById('graph-sheet-body').childElementCount") == 1
            if how == "tap":
                pg.page.click("#graph-sheet-close")
            else:
                pg.page.keyboard.press("Escape")
            wait_sheet(pg, False)
            assert pg.ev(MADE_TRACE_JS), "close leaves a trace (" + how + ")"
            assert pg.ev("document.getElementById('graph-cards').outerHTML") == cards
        made_healthy(pg)
        pg.close()
    finally:
        S.stop()


def c_made_unknown(b, S0, engine, w, h, mobile):
    """B4: an id the data does not know is still link_refused and opens nothing; a card that was open stays open; a known id still opens made."""
    S = made_served(engine, MADE_ABOUT_BLOCK)
    try:
        pg = Pg(b, S.base + "graph/index.html", w, h, mobile=mobile).settled()
        refused = "That address does not name a step on this map."
        at_hash(pg, "no-such-step")
        pg.wait("!document.getElementById('graph-notice').hidden", 6000)
        assert pg.ev("document.getElementById('graph-notice').textContent") == refused
        assert pg.ev("document.getElementById('graph-sheet').hidden") and pg.ev(MADE_TRACE_JS)
        at_hash(pg, "Bad Id")
        pg.page.wait_for_timeout(300)
        assert pg.ev("document.getElementById('graph-sheet').hidden") and pg.ev("!document.getElementById('graph-notice').hidden")
        at_hash(pg, "sk-part-2")
        made_expect(pg, "sk-part-2", "DIV", "Part sk-part-2", "Part")
        assert pg.ev("document.getElementById('graph-notice').hidden"), "a card that opens hushes the notice"
        at_hash(pg, "sk-nope")
        pg.wait("!document.getElementById('graph-notice').hidden", 6000)
        assert pg.ev("document.getElementById('graph-notice').textContent") == refused
        made_expect(pg, "sk-part-2", "DIV", "Part sk-part-2", "Part")      # the open card stays open
        made_healthy(pg)
        pg.close()
    finally:
        S.stop()


MADE_LOOK_JS = """(() => { const b = document.getElementById('graph-sheet-body'), c = b.firstElementChild, cl = c.querySelector('.claim'), st = c.querySelector('.sheet-status'),
  nl = c.querySelector('.note-label'), ns = c.querySelector('.note-source'), nb = c.querySelector('.note-body'), B = b.getBoundingClientRect(), cs = getComputedStyle(cl);
  const at = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left - B.left), Math.round(r.top - B.top), Math.round(r.width), Math.round(r.height)]; };
  const card = c.getBoundingClientRect();
  return { tag: c.tagName, id: c.getAttribute('id'), kids: [...c.children].map(e => e.tagName + '.' + e.className).filter(k => k !== 'P.note'),
    claimStyle: [cs.fontSize, cs.fontWeight, cs.lineHeight, cs.display, cs.color, cs.marginTop, cs.marginBottom], claimHTML: cl.innerHTML,
    claim: at(cl), status: [st.textContent, at(st)], label: [nl.textContent, at(nl)], source: [ns.textContent, at(ns)], noteBody: [nb.textContent, at(nb)],
    card: [Math.round(card.left - B.left), Math.round(card.width)] }; })()"""

MADE_MARKUP_FILE1 = ('<article class="card" id="sk-file-1"><h3 class="claim">Synthetic file one with a <code>code span</code> in it</h3>'
                     '<p class="note">Synthetic markup note.</p></article>\n')


def c_made_looks_like_markup(b, S0, engine, w, h, mobile):
    """B5: a made card's sheet looks the same as a markup card's for the same step: the .claim (its style and box), the status line directly under
    it, the note section in the same place. (The markup tree is a precondition: its card is the article with its id.)"""
    sig = {}
    for name, cards in (("made", MADE_ABOUT_BLOCK), ("markup", MADE_ABOUT_BLOCK + MADE_MARKUP_FILE1)):
        S = made_served(engine, cards)
        try:
            pg = Pg(b, S.base + "graph/index.html#sk-file-1", w, h, mobile=mobile).settled()
            made_wait_claim(pg, MADE_FILE1_PLAIN)
            pg.wait("document.querySelector('#graph-sheet-body .note-body')", 6000)
            sig[name] = pg.ev(MADE_LOOK_JS)
            made_healthy(pg)
            pg.close()
        finally:
            S.stop()
    assert (sig["markup"]["tag"], sig["markup"]["id"]) == ("ARTICLE", "sk-file-1"), ("the markup tree must show the markup's article", sig["markup"])
    assert (sig["made"]["tag"], sig["made"]["id"]) == ("DIV", None), sig["made"]
    for k in ("kids", "claimStyle", "claimHTML", "claim", "status", "label", "source", "noteBody", "card"):
        assert sig["made"][k] == sig["markup"][k], (k, sig["made"][k], sig["markup"][k])
    assert sig["made"]["kids"] == ["H3.claim", "P.sheet-status", "P.note-label", "P.note-source", "DIV.note-body"], sig["made"]["kids"]


def c_made_markup_wins(b, S0, engine, w, h, mobile):
    """B6 (M2): a page WITH an article for an id shows that article (as today: moved in, and home again byte for byte); the made card is for the ids it
    has none for, in the same page."""
    marked = '<article class="card" id="sk-part"><h3 class="claim">Synthetic marked claim</h3></article>\n'
    S = made_served(engine, MADE_ABOUT_BLOCK + marked)
    try:
        pg = Pg(b, S.base + "graph/index.html", w, h, mobile=mobile).settled()
        cards = pg.ev("document.getElementById('graph-cards').outerHTML")
        at_hash(pg, "sk-part")
        made_expect(pg, "sk-part", "ARTICLE", "Synthetic marked claim", "Part", markup_id="sk-part")
        assert pg.ev("document.getElementById('sk-part').parentElement === document.getElementById('graph-sheet-body')"), "the markup's article is moved in"
        pg.ev("window.__m = document.getElementById('sk-part')")
        pg.page.click("#graph-sheet-close")
        wait_sheet(pg, False)
        assert pg.ev("document.getElementById('graph-cards').outerHTML") == cards, "the markup is not back byte for byte"
        at_hash(pg, "sk-group-a")
        made_expect(pg, "sk-group-a", "DIV", "Group sk-group-a", "Group")
        pg.page.click("#graph-sheet-close")
        wait_sheet(pg, False)
        assert pg.ev("document.getElementById('graph-cards').outerHTML") == cards
        assert pg.ev("document.getElementById('graph-sheet-body').childNodes.length === 0 && document.getElementById('graph-sheet').hidden === true "
                     "&& document.querySelectorAll('.card').length === 1"), "a made card left a trace (the markup's one card is the only .card)"
        tap(pg, "sk-part")
        pg.wait("document.getElementById('graph-sheet-body').firstElementChild === window.__m", 6000)
        made_healthy(pg)
        pg.close()
    finally:
        S.stop()


def c_gv_switch_present(b, S0, engine):
    """GV2: with both view words the switch is two buttons in span.seg.view-switch inside nav.toolbar (data-id cards and graph, aria-pressed on Cards), the
    Graph stage exists hidden and empty, and spine.json has NOT been requested."""
    S, pg = gv(b, engine)
    try:
        assert pg.ev("[...document.querySelectorAll('nav.toolbar > span.seg.view-switch > button.view-btn')].map((x) => x.getAttribute('data-id') + ':' + x.textContent)") == ["cards:Cards", "graph:Graph"]
        st = gv_state(pg)
        assert st["pressed"] == ["cards:true", "graph:false"] and st["spine"] is False and st["nodes"] == 0 and st["cards"] is True, st
        assert gv_spine_requests() == 0
        pg.csp_clean(); pg.close()
    finally:
        S.stop(); gv_clean()


def c_gv_draw(b, S0, engine):
    """GV3 + GV4: pressing Graph reads spine.json ONCE and draws one box per node of the file (the count is the file's, not a literal) in the second stage; Cards is
    hidden, the notice hidden, the pressed button follows; pressing Graph again does nothing more; Cards returns and back is no new request. The links drawn are
    the ones in the reduction: the same page without the non-reduction link has the same number of link strokes, and a control that flags it in_reduction draws more."""
    counts = {}
    for name, edit in (("full", None), ("without", lambda s: s.__setitem__("links", [l for l in s["links"] if l["in_reduction"]])),
                       ("flagged", lambda s: [l.__setitem__("in_reduction", True) for l in s["links"]])):
        S, pg = gv(b, engine, spine_edit=edit)
        try:
            n = pg.ev("fetch('/graph/spine.json').then((r) => r.json()).then((j) => j.nodes.length)")
            Handler.seen.clear()
            gv_press(pg, "graph")
            pg.wait("document.querySelectorAll('.graph-spine .ge-node').length > 0", 6000)
            st = gv_state(pg)
            assert st["nodes"] == n == 4 and st["spine"] is True and st["cards"] is False and st["notice"] is False, st
            assert st["pressed"] == ["cards:false", "graph:true"] and st["events"] == [], st
            counts[name] = pg.ev("document.querySelectorAll('.graph-spine .ge-link').length")
            if name == "full":
                assert gv_spine_requests() == 1, Handler.seen
                gv_press(pg, "graph")
                assert gv_spine_requests() == 1 and gv_state(pg)["nodes"] == 4
                gv_press(pg, "cards")
                st = gv_state(pg)
                assert st["cards"] is True and st["spine"] is False and st["pressed"] == ["cards:true", "graph:false"], st
                gv_press(pg, "graph")
                assert gv_state(pg)["spine"] is True and gv_spine_requests() == 1, Handler.seen
            pg.csp_clean(); pg.close()
        finally:
            S.stop(); gv_clean()
    assert counts["full"] == counts["without"] and counts["flagged"] > counts["full"] and counts["full"] > 0, counts


def c_gv_faces_and_sheet(b, S0, engine):
    """GV5 + GV6: a box's face is the row's sentence alone, as text (hostile content stays text: no element from it); a tap opens the sheet with the names as code, the
    label, the sentence, the line 'Lives in: <the file's title>' and the button; the button switches to Cards and opens THAT file's sheet there."""
    hostile = "<img src=x onerror=alert(1)> and `<b>code</b>` text"

    def edit(s):
        s["nodes"][0]["content"] = hostile
        s["nodes"][0]["names"] = ["<i>x</i>", "Made.second"]
    S, pg = gv(b, engine, spine_edit=edit)
    try:
        gv_press(pg, "graph")
        pg.wait("document.querySelectorAll('.graph-spine .ge-node').length === 4", 6000)
        faces = pg.ev("[...document.querySelectorAll('.graph-spine .ge-node')].map((n) => n.getAttribute('data-node') + '|' + n.querySelector('.face-title').textContent)")
        assert faces[0] == "spine-made-a|" + hostile.replace("`", ""), faces[0]
        assert faces[1:] == ["spine-made-b|Made-up sentence of box b.", "spine-made-c|Made-up sentence of box c.", "spine-made-d|Made-up sentence of box d."], faces
        assert pg.ev("document.querySelectorAll('.graph-spine img, .graph-spine i, .graph-spine b').length") == 0
        assert pg.ev("document.querySelectorAll('.graph-spine .face-title code').length") == 1
        tap(pg, "spine-made-a")
        pg.wait("document.querySelector('#graph-sheet-body .spine-panel')", 6000)
        panel = pg.ev("""(() => { const p = document.querySelector('#graph-sheet-body .spine-panel');
          return { names: [...p.querySelectorAll('h2 code')].map((c) => c.textContent), label: p.querySelector('.spine-label').textContent,
                   content: p.querySelector('.spine-content').textContent, lives: p.querySelector('.spine-lives').textContent,
                   button: p.querySelector('button').textContent, file: p.querySelector('button').getAttribute('data-id'), img: p.querySelectorAll('img, b, i').length }; })()""")
        assert panel["names"] == ["<i>x</i>", "Made.second"] and panel["label"] == "In the repository's words", panel
        assert panel["content"] == hostile.replace("`", "") and panel["lives"] == "Lives in: File sk-file-1" and panel["button"] == "Show its file in Cards", panel
        assert panel["file"] == "sk-file-1" and panel["img"] == 0, panel
        pg.page.click("#graph-sheet-body .spine-show-file")
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'sk-file-1'", 8000)
        st = gv_state(pg)
        assert st["cards"] is True and st["spine"] is False and st["pressed"] == ["cards:true", "graph:false"], st
        pg.csp_clean(); pg.close()
    finally:
        S.stop(); gv_clean()


def c_gv_key(b, S0, engine):
    """GV7: in the Graph view the Key says what a box is and prints the spine's own sentence (the key the spine's edge_basis names); in Cards it is the index's key as before."""
    S, pg = gv(b, engine)
    try:
        pg.page.click("#graph-key")
        wait_sheet(pg, True)
        cards_key = pg.ev("document.querySelector('#graph-sheet-body .key-content').textContent")
        assert "Each box is one of the main results" not in cards_key and "Made-up words of the fixture" not in cards_key
        pg.page.click("#graph-sheet-close")
        gv_press(pg, "graph")
        pg.wait("document.querySelectorAll('.graph-spine .ge-node').length === 4", 6000)
        pg.page.click("#graph-key")
        wait_sheet(pg, True)
        key = pg.ev("[...document.querySelectorAll('#graph-sheet-body .key-content > *')].map((e) => e.tagName + ':' + e.textContent)")
        assert key[0] == "P:Each box is one of the main results the repository names in its last step.", key
        assert key[-1] == "P:A line means the upper result rests on the lower one. Made-up words of the fixture.", key
        pg.csp_clean(); pg.close()
    finally:
        S.stop(); gv_clean()


def c_gv_refusals(b, S0, engine):
    """GV8 + GV9 + GV10: each way the spine can fail at the switch leaves Cards standing (its nodes drawn, shown), the Graph stage hidden and EMPTY, one page-constant
    notice, and ONE event {stage: graph, code} whose code is a member of the fixed set and nothing else (a hostile value in the refused file never reaches it);
    pressing Graph again after the cause is gone draws the view, hides the notice and fires {stage: graph, code: null} once."""
    CODES = ["fetch-failed", "not-json", "http-error", "bad-type", "missing-key", "extra-key", "bad-format", "bad-commit", "bad-edge-basis", "bad-spine-node", "bad-spine-link",
             "engine-refused", "graph-failed"]
    hostile = "<img src=x onerror=alert(1)> SECRET-DATA-VALUE"
    cases = [("a missing file", lambda s: Handler.blocked.add(GV_PATH), None, "http-error"),
             ("a failing server", lambda s: Handler.status.__setitem__(GV_PATH, 500), None, "http-error"),
             ("not JSON", lambda s: Handler.garbage.add(GV_PATH), None, "not-json"),
             ("a hostile edge_basis words", None, lambda sp: sp["edge_basis"].__setitem__("words", hostile), "bad-edge-basis"),
             ("a cycle in the reduction", None, lambda sp: sp["links"].append({"from": "spine-made-d", "in_reduction": True, "to": "spine-made-a"}), "bad-spine-link"),
             ("a wrong commit", None, lambda sp: sp.__setitem__("commit", "f" * 40), "bad-commit"),
             ("an unknown key", None, lambda sp: sp.__setitem__("extra", 1), "extra-key")]
    for name, serve, edit, code in cases:
        S, pg = gv(b, engine, spine_edit=edit)
        try:
            if serve:
                serve(S)
            gv_press(pg, "graph")
            pg.wait("document.getElementById('graph-notice').hidden === false", 6000)
            st = gv_state(pg)
            assert st["notice"] and st["noticeText"] == "The graph could not be opened; tap Graph to try again.", (name, st)
            assert st["nodes"] == 0 and st["spine"] is False and st["cards"] is True and st["cardNodes"] > 0, (name, st)
            assert st["pressed"] == ["cards:true", "graph:false"], (name, st)
            assert len(st["events"]) == 1 and sorted(st["events"][0]) == ["code", "stage"] and st["events"][0]["stage"] == "graph", (name, st["events"])
            assert st["events"][0]["code"] == code and st["events"][0]["code"] in CODES, (name, st["events"])
            assert "SECRET-DATA-VALUE" not in json.dumps(st["events"]), name
            assert all(isinstance(e["code"], str) and 0 < len(e["code"]) <= 32 for e in st["events"]), (name, st["events"])      # a string of the fixed set, bounded
            # Zephyr's conditions on the event itself: not cancelable, not composed, named for this page only
            assert pg.ev("window.__gpmeta") == [{"cancelable": False, "composed": False, "bubbles": False, "type": "graphpage-failure", "isTrusted": False}], name
            assert pg.ev("document.getElementById('graph-fallback').hidden") is True, name      # Cards still standing: no fallback of the whole page
            # the cause goes away: the next press draws the view, clears the notice and tells the clearing once
            gv_clean()
            if edit:
                open(os.path.join(S.srv.RequestHandlerClass.root, "graph", "spine.json"), "w").write(open(os.path.join(assemble.HERE, "fixtures", "graphview", "spine.json")).read())
            gv_press(pg, "graph")
            pg.wait("document.querySelectorAll('.graph-spine .ge-node').length === 4", 6000)
            st = gv_state(pg)
            assert st["notice"] is False and st["spine"] is True and st["cards"] is False, (name, st)
            assert len(st["events"]) == 2 and st["events"][1] == {"stage": "graph", "code": None}, (name, st["events"])
            pg.csp_clean(); pg.close()
        finally:
            S.stop(); gv_clean()


def c_gv_ticket(b, S0, engine):
    """GV11: a press of Graph whose spine is still loading, then a press of Cards: the late answer changes nothing (Cards stays, the stage stays hidden and empty,
    no notice, no event); the route's ticket was superseded."""
    S, pg = gv(b, engine)
    try:
        ev = threading.Event()
        Handler.delay[GV_PATH] = ev
        pg.page.click('button.view-btn[data-id="graph"]')
        pg.page.wait_for_timeout(200)
        pg.page.click('button.view-btn[data-id="cards"]')
        ev.set()
        pg.page.wait_for_timeout(600)
        st = gv_state(pg)
        assert st["cards"] is True and st["spine"] is False and st["nodes"] == 0 and st["notice"] is False and st["events"] == [], st
        assert st["pressed"] == ["cards:true", "graph:false"], st
        pg.csp_clean(); pg.close()
    finally:
        S.stop(); gv_clean()


def c_gv_one_view_word(b, S0, engine):
    """GV12: a map with only ONE of the two view words is refused at start (bad-view-words): the fallback shows and Cards' markup stays, as for any refused index."""
    for drop in ("view_cards", "view_graph"):
        S, pg = gv(b, engine, index_edit=lambda i, d=drop: i["strings"].pop(d), wait_for="load")
        try:
            pg.wait("document.getElementById('graph-fallback').hidden === false", 6000)
            assert pg.ev("document.querySelectorAll('button.view-btn').length") == 0 and pg.ev("document.getElementById('graph-cards').hidden") is False
            assert gv_spine_requests() == 0
            pg.csp_clean(); pg.close()
        finally:
            S.stop(); gv_clean()


def c_gv_engine_refused(b, S0, engine):
    """GV13: the engine itself refuses the spine's roots (more boxes than the map's max_children): this happens AFTER the stage was shown, so the page must put
    itself back: Cards shown and drawn, the Graph stage hidden and empty, the one notice, one event with the code engine-refused, the pressed button back on Cards."""
    S, pg = gv(b, engine, index_edit=lambda i: i.__setitem__("max_children", 3))
    try:
        gv_press(pg, "graph")
        pg.wait("document.getElementById('graph-notice').hidden === false", 6000)
        st = gv_state(pg)
        assert st["noticeText"] == "The graph could not be opened; tap Graph to try again." and st["cards"] is True and st["spine"] is False and st["nodes"] == 0 and st["cardNodes"] > 0, st
        assert st["events"] == [{"stage": "graph", "code": "engine-refused"}] and st["pressed"] == ["cards:true", "graph:false"], st
        pg.csp_clean(); pg.close()
    finally:
        S.stop(); gv_clean()


def c_gv_unknown_file(b, S0, engine):
    """GV14: a spine box whose file is no step the page can load: the tap shows the page's refused-link notice, opens no panel, and leaves the Graph view as it is."""
    S, pg = gv(b, engine, spine_edit=lambda sp: sp["nodes"][0].__setitem__("file", "no-such-step"))
    try:
        gv_press(pg, "graph")
        pg.wait("document.querySelectorAll('.graph-spine .ge-node').length === 4", 6000)
        tap(pg, "spine-made-a")
        pg.wait("document.getElementById('graph-notice').hidden === false", 6000)
        st = gv_state(pg)
        assert st["noticeText"] == "That address does not name a step on this map." and st["spine"] is True and st["cards"] is False and st["nodes"] == 4, st
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .spine-panel').length") == 0 and not sheet_open(pg)
        assert st["events"] == [], st["events"]      # a bad box is not a failure of the view: no event
        pg.csp_clean(); pg.close()
    finally:
        S.stop(); gv_clean()


def c_gv_show_file_made_card(b, S0, engine):
    """GV18: on a tree whose card block is the assembler's (no articles, as on the real map), 'Show its file in Cards' switches to Cards and opens THAT file's sheet
    as a card the page MADE from the data (a div, no markup id): the Graph view is hidden, the claim is the file's title, the sheet is open and the page is healthy."""
    S, pg = gv(b, engine, cards_edit=lambda c: MADE_ABOUT_BLOCK)
    try:
        gv_press(pg, "graph")
        pg.wait("document.querySelectorAll('.graph-spine .ge-node').length === 4", 6000)
        assert pg.ev("document.querySelectorAll('#graph-about ~ article, article.card').length") == 0, "the tree has a markup card"
        tap(pg, "spine-made-a")
        pg.wait("document.querySelector('#graph-sheet-body .spine-panel')", 6000)
        pg.page.click("#graph-sheet-body .spine-show-file")
        made_expect(pg, "sk-file-1", "DIV", "File sk-file-1", "File")
        st = gv_state(pg)
        assert st["cards"] is True and st["spine"] is False and st["pressed"] == ["cards:true", "graph:false"] and st["notice"] is False, st
        assert st["events"] == [], st["events"]
        made_healthy(pg)
        pg.close()
    finally:
        S.stop(); gv_clean()


def c_gv_back_to_graph(b, S0, engine, mutate=None):
    """GV20: Lei's request: after 'Show its file in Cards' the card's sheet has ONE control, '< Back to the graph'; a tap closes the sheet and shows the Graph view again with THAT
    box selected and framed inside the stage. A card opened by a tap in Cards has no such control, and the control goes when another card is shown."""
    root = tempfile.mkdtemp(prefix="pg-gv-")
    assemble.assemble(root, engine, fix="graphview", mutate=mutate)
    Handler.seen.clear()
    S = Served(root)
    try:
        pg = Pg(b, S.base + "graph/index.html", 390, 844, init=GV_INIT).settled()
        tap(pg, "sk-part")
        pg.wait("document.getElementById('graph-sheet').hidden === false", 6000)
        assert pg.ev("document.querySelectorAll('#graph-sheet .spine-back').length") == 0, "a card opened by a tap in Cards has the control"
        pg.page.click("#graph-sheet-close"); pg.page.wait_for_timeout(100)
        gv_press(pg, "graph")
        pg.wait("document.querySelectorAll('.graph-spine .ge-node').length === 4", 6000)
        tap(pg, "spine-made-b")
        pg.wait("document.querySelector('#graph-sheet-body .spine-panel')", 6000)
        pg.page.click("#graph-sheet-body .spine-show-file")
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'sk-file-2'", 8000)
        assert pg.ev("[...document.querySelectorAll('#graph-sheet .spine-back')].map((x) => x.textContent)") == ["\u2039 Back to the graph"]
        pg.page.click("#graph-sheet .spine-back")
        pg.wait("document.getElementById('graph-sheet').hidden === true && !document.querySelector('.graph-spine').hidden", 8000)
        pg.page.wait_for_timeout(600)
        got = pg.ev("""(() => { const s = document.querySelector('.graph-spine').getBoundingClientRect(), n = document.querySelector('.graph-spine .ge-node[data-node="spine-made-b"]');
          const q = n.getBoundingClientRect(); return { sel: n.classList.contains('ge-selected'), others: document.querySelectorAll('.graph-spine .ge-node.ge-selected').length,
            inside: q.left >= s.left - 1 && q.right <= s.right + 1 && q.top >= s.top - 1 && q.bottom <= s.bottom + 1, cards: document.getElementById('graph').hidden }; })()""")
        assert got == {"sel": True, "others": 1, "inside": True, "cards": True}, got
        st = gv_state(pg)
        assert st["spine"] is True and st["cards"] is False and st["pressed"] == ["cards:false", "graph:true"] and st["events"] == [], st
        pg.csp_clean(); pg.close()
    finally:
        S.stop(); gv_clean()


def c_gv_back_mutants(b, S0, engine):
    """GV21: three mutants of the way back: the Graph view not shown again, the control that does nothing, and the view's hide choosing another box as the selected one: each turns GV20 red."""
    for name, mut in (("graph not shown", {"page/app.js": lambda t: t.replace("if (!(await view.show(t))) return false;", "")}),
                      ("control does nothing", {"page/app.js": lambda t: t.replace('back.addEventListener("click", () => routes["back-to-graph"](boxId), { signal });', "")}),
                      ("another box selected", {"page/graphview.js": lambda t: t.replace("  function hide() {\n    view = \"cards\";", "  function hide() {\n    if (handle) handle.select(\"spine-made-a\");\n    view = \"cards\";")})):
        try:
            c_gv_back_to_graph(b, S0, engine, mutate=mut)
        except AssertionError:
            continue
        raise AssertionError("MUTANT SURVIVED: " + name)


def c_gv_stalled_spine(b, S0, engine):
    """GV19: a server that accepts the request for spine.json and never answers: the press of Graph ends, after the fixed time, as the ordinary refusal (here shortened to
    0.8 s in the served copy; the real constant, 20 s, is pinned by a node case): Cards stays, the stage hidden and empty, the one notice, one event with the code fetch-failed,
    no console error; when the server answers a later press draws the spine and tells the clearing once."""
    short = {"page/graphview.js": lambda t: t.replace("SIDECAR_TIMEOUT_MS = 20000", "SIDECAR_TIMEOUT_MS = 800")}
    root = tempfile.mkdtemp(prefix="pg-gv-")
    assemble.assemble(root, engine, fix="graphview", mutate=short)
    Handler.seen.clear()
    S = Served(root)
    gate = threading.Event()
    Handler.delay[GV_PATH] = gate
    try:
        pg = Pg(b, S.base + "graph/index.html", 390, 844, init=GV_INIT).settled()
        gv_press(pg, "graph")
        pg.wait("document.getElementById('graph-notice').hidden === false", 6000)
        st = gv_state(pg)
        assert st["noticeText"] == "The graph could not be opened; tap Graph to try again." and st["cards"] is True and st["spine"] is False and st["nodes"] == 0, st
        assert st["events"] == [{"stage": "graph", "code": "fetch-failed"}] and st["pressed"] == ["cards:true", "graph:false"], st
        gate.set(); Handler.delay.pop(GV_PATH, None)
        gv_press(pg, "graph")
        pg.wait("document.querySelectorAll('.graph-spine .ge-node').length === 4", 6000)
        assert gv_state(pg)["events"] == [{"stage": "graph", "code": "fetch-failed"}, {"stage": "graph", "code": None}]
        pg.csp_clean(); pg.close()
    finally:
        gate.set(); S.stop(); gv_clean()


def c_gv_notice_clear_of_controls(b, S0, engine, mutate=None):
    """N1 (Borges, 11-27): after a refusal the notice must not cover a control: at 390 x 844 and 360 x 640 the point at the centre of the Graph button, the Cards button, Show all and Key
    is that control itself (not the notice), a press on Graph then tries again and, the server answering this time, draws the spine; and a tap on the notice puts it away."""
    for w, h in ((390, 844), (360, 640)):
        root = tempfile.mkdtemp(prefix="pg-gv-")
        assemble.assemble(root, engine, fix="graphview", mutate=mutate, shell_edit=lambda t: fold_shell(t, True))      # the Lean map's header: the toolbar sits under it
        Handler.seen.clear()
        S = Served(root)
        Handler.status[GV_PATH] = 404
        try:
            pg = Pg(b, S.base + "graph/index.html", w, h, init=GV_INIT, mobile=True).settled()
            gv_press(pg, "graph")
            pg.wait("document.getElementById('graph-notice').hidden === false", 6000)
            got = pg.ev("""(() => { const out = {}; for (const [k, q] of [['graph', 'button.view-btn[data-id="graph"]'], ['cards', 'button.view-btn[data-id="cards"]'],
              ['showall', '#graph-show-all'], ['key', '#graph-key']]) { const e = document.querySelector(q), r = e.getBoundingClientRect();
              const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); out[k] = t === e || e.contains(t); } return out; })()""")
            assert all(got.values()), (w, h, got)
            pg.ev("document.getElementById('graph-notice').click()")
            assert pg.ev("document.getElementById('graph-notice').hidden") is True, "a tap on the notice does not put it away"
            gv_press(pg, "graph")
            pg.wait("document.getElementById('graph-notice').hidden === false", 6000)
            Handler.status.pop(GV_PATH, None)
            gv_press(pg, "graph")
            pg.wait("document.querySelectorAll('.graph-spine .ge-node').length === 4", 6000)
            assert pg.ev("document.getElementById('graph-notice').hidden") is True
            pg.csp_clean(); pg.close()
        finally:
            S.stop(); gv_clean()


def c_gv_notice_mutants(b, S0, engine):
    """N1 mutants: the notice put back at the top edge; the dismiss listener removed: each turns N1 red."""
    for name, mut in (("notice at the top again", {"graph.css": lambda t: t.replace("position: fixed; bottom: 0; left: 0; right: 0; z-index: 30;", "position: fixed; top: 0; left: 0; right: 0; z-index: 30;")}),
                      ("no dismiss listener", {"page/app.js": lambda t: t.replace('notice.addEventListener("click", () => hush(), { signal });', "")})):
        try:
            c_gv_notice_clear_of_controls(b, S0, engine, mutate=mut)
        except AssertionError:
            continue
        raise AssertionError("MUTANT SURVIVED: " + name)


def c_gv_showall_and_address(b, S0, engine):
    """GV15: in the Graph view 'Show all' frames the spine (its boxes stay) and an address (#id) shows that card in CARDS: the view switches back first, the card's sheet opens."""
    S, pg = gv(b, engine)
    try:
        gv_press(pg, "graph")
        pg.wait("document.querySelectorAll('.graph-spine .ge-node').length === 4", 6000)
        pg.page.click("#graph-show-all")
        pg.page.wait_for_timeout(300)
        st = gv_state(pg)
        assert st["nodes"] == 4 and st["spine"] is True and st["cards"] is False and not sheet_open(pg), st
        pg.ev("location.hash = '#sk-file-1'")
        pg.wait("document.querySelector('#graph-sheet-body article')?.id === 'sk-file-1'", 8000)
        st = gv_state(pg)
        assert st["cards"] is True and st["spine"] is False and st["pressed"] == ["cards:true", "graph:false"], st
        pg.csp_clean(); pg.close()
    finally:
        S.stop(); gv_clean()


def c_gv_view_routes_close(b, S0, engine):
    """GV16: the Graph view's routes begin with the sheet's one close function: with a listener that cancels `sheetclose` on the shown panel, pressing Cards, tapping another
    box, pressing 'Show its file' and pressing Graph each leave the panel and the view exactly as they were. The route names are the module's own VIEW_ROUTES."""
    S, pg = gv(b, engine)
    try:
        assert sorted(pg.ev("import('./page/app.js').then(m => [...m.VIEW_ROUTES])")) == ["back-to-graph", "spine-open", "spine-show-file", "view-cards", "view-graph"]
        gv_press(pg, "graph")
        pg.wait("document.querySelectorAll('.graph-spine .ge-node').length === 4", 6000)
        tap(pg, "spine-made-a")
        pg.wait("document.querySelector('#graph-sheet-body .spine-panel')", 6000)
        pg.ev("document.querySelector('#graph-sheet-body .spine-panel').addEventListener('sheetclose', (e) => e.preventDefault())")
        names = lambda: pg.ev("[...document.querySelectorAll('#graph-sheet-body .spine-panel h2 code')].map((c) => c.textContent)")
        for what, act in (("Cards", lambda: pg.page.click('button.view-btn[data-id="cards"]')), ("another box", lambda: tap(pg, "spine-made-b")),
                          ("Show its file", lambda: pg.page.click("#graph-sheet-body .spine-show-file")), ("Graph", lambda: pg.page.click('button.view-btn[data-id="graph"]'))):
            act()
            pg.page.wait_for_timeout(300)
            st = gv_state(pg)
            assert names() == ["Made.a"] and st["spine"] is True and st["cards"] is False and st["pressed"] == ["cards:false", "graph:true"], (what, names(), st)
        pg.csp_clean(); pg.close()
    finally:
        S.stop(); gv_clean()


def c_gv_stale_spine_open(b, S0, engine):
    """GV17: a tap on a box whose file is still loading, then a tap on another box: the second box's panel is shown, and the first one's late answer changes nothing."""
    S, pg = gv(b, engine)
    try:
        gv_press(pg, "graph")
        pg.wait("document.querySelectorAll('.graph-spine .ge-node').length === 4", 6000)
        ev = threading.Event()
        Handler.delay["/graph/step/sk-file-2.json"] = ev
        tap(pg, "spine-made-b")
        pg.page.wait_for_timeout(200)
        tap(pg, "spine-made-c")
        pg.wait("document.querySelector('#graph-sheet-body .spine-panel h2 code')?.textContent === 'Made.c'", 6000)
        ev.set()
        pg.page.wait_for_timeout(500)
        assert pg.ev("[...document.querySelectorAll('#graph-sheet-body .spine-panel h2 code')].map((c) => c.textContent)") == ["Made.c"]
        assert gv_state(pg)["notice"] is False
        pg.csp_clean(); pg.close()
    finally:
        S.stop(); gv_clean()


GV_CASES = [
    ("GV1: the live map has no switch, no Graph stage, no spine request and no event", c_gv_live_silent),
    ("GV2: with both view words the switch is two buttons (Cards pressed), the stage hidden and empty, spine.json not requested", c_gv_switch_present),
    ("GV3/GV4: Graph reads spine.json once, draws one box per node, only the reduction's links, and switches back and forth without a new request", c_gv_draw),
    ("GV5/GV6: a box's face is its sentence as text, its sheet holds names, label, sentence, 'Lives in' and the button, which opens the file's sheet in Cards", c_gv_faces_and_sheet),
    ("GV7: the Graph view's key says what a box is and prints the spine's own sentence; Cards' key is unchanged", c_gv_key),
    ("GV8/GV9/GV10: seven ways the spine fails each leave Cards standing, one notice, one event with a fixed-set code only, and a retry draws it and tells the clearing once", c_gv_refusals),
    ("GV11: a press of Graph superseded by a press of Cards changes nothing when the spine arrives late", c_gv_ticket),
    ("GV12: one view word without the other is refused at start", c_gv_one_view_word),
    ("GV14: a box whose file is no loadable step shows the refused-link notice and no panel, and leaves the Graph view as it is", c_gv_unknown_file),
    ("GV15: in the Graph view 'Show all' frames the spine and an address shows its card in Cards", c_gv_showall_and_address),
    ("GV16: the Graph view's routes honour a cancelled sheetclose: Cards, another box, 'Show its file' and Graph change nothing", c_gv_view_routes_close),
    ("GV17: a box tapped while its file loads, then another box: the first one's late answer changes nothing", c_gv_stale_spine_open),
    ("GV18: on a tree with an empty card block, 'Show its file in Cards' opens the file's made card in Cards", c_gv_show_file_made_card),
    ("GV20: after 'Show its file in Cards' one control goes back to the graph with that box selected and framed; none after a tap in Cards", c_gv_back_to_graph),
    ("GV21: three mutants of the way back (graph not shown, a control that does nothing, another box selected) each turn GV20 red", c_gv_back_mutants),
    ("GV19: a spine.json request that never answers ends, after the fixed time, as the ordinary refusal (fetch-failed), and a later press draws the spine", c_gv_stalled_spine),
    ("N1: after a refusal the notice covers no control of the toolbar at 390 x 844 and 360 x 640, a tap on it puts it away, Graph tries again", c_gv_notice_clear_of_controls),
    ("N1 mutants: the notice at the top again, no dismiss listener: each turns N1 red", c_gv_notice_mutants),
    ("GV13: the engine refusing the spine's roots after the stage was shown puts the page back and tells engine-refused", c_gv_engine_refused),
]


# ---------------------------------------------------------------------------------------------------------------- the statement level (PR statements)
# The fixture fixtures/statements: group fx-group, files fx-stmt-file (three statements: fx-thm-a theorem with a doc-string and a heading, fx-lem-b lemma with no
# doc-string and variables true, fx-def-c def with uses) and fx-file-2. At 390 x 844, the phone, on both engines.

def stmt_step(i):
    return json.load(open(os.path.join(assemble.HERE, "fixtures", "statements", "step", i + ".json"), encoding="utf-8"))


def stmt_open(b, engine, init=None, edit=None, grant=False):
    root = tempfile.mkdtemp(prefix="pg-stmt-")
    assemble.assemble(root, engine, fix="statements", index_edit=edit)
    S = Served(root)
    pg = Pg(b, S.base + "graph/index.html", 390, 844, mobile=True, init=init).settled()
    if grant:
        pg.ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=S.base.rstrip("/"))
    return S, pg


def card_claim(pg):
    return pg.ev("document.querySelector('#graph-sheet-body .claim')?.textContent")


def open_card_by_hash(pg, i, title):
    if pg.ev("location.hash") == "#" + i:      # the same hash again is no hashchange: leave it first
        at_hash(pg, "")
    at_hash(pg, i)
    pg.wait("document.querySelector('#graph-sheet-body .claim')?.textContent === %s" % json.dumps(title), 6000)
    pg.wait("document.querySelector('#graph-sheet-body .decl-name') !== null", 6000)


CARD_CHILDREN_JS = "[...document.querySelector('#graph-sheet-body .card').children].map(e => e.className)"
FIXTURE_TITLES = {"fx-thm-a": "foo_bar", "fx-lem-b": "baz", "fx-def-c": "Fx.qux"}


def no_console_errors(pg):
    bad = [c for c in pg.console if c[0] in ("error", "warning", "pageerror")]
    assert not bad, bad
    pg.csp_clean()


def c_stmt_path_down(b, S0, engine):
    """(a) The file's sheet says 'Open its statements' (the kind row's open_words); the group's says 'Open its parts' (its own open_words row); pressing the
    file's button opens three boxes in source order whose faces show the code title; the file's face foot reads '3 statements'; reopened, it says 'Close its statements'."""
    S, pg = stmt_open(b, engine)
    try:
        at_hash(pg, "fx-part")
        pg.wait("document.querySelector('#graph-sheet-body .claim')?.textContent === 'Part Fx'", 6000)
        assert pg.ev("document.querySelector('#graph-sheet-tools .sheet-tool').textContent") == "Open its parts"
        assert pg.ev("document.querySelector('[data-node=\"fx-part\"] .face-foot').textContent") == "1 group"
        at_hash(pg, "fx-group")
        pg.wait("document.querySelector('#graph-sheet-body .claim')?.textContent === 'Group Fx'", 6000)
        assert pg.ev("document.querySelector('#graph-sheet-tools .sheet-tool').textContent") == "Open its parts"
        at_hash(pg, "fx-stmt-file")
        pg.wait("document.querySelector('#graph-sheet-body .claim')?.textContent === 'Lean file Fx.File'", 6000)
        assert pg.ev("document.querySelector('#graph-sheet-tools .sheet-tool').textContent") == "Open its statements"
        assert pg.ev("document.querySelector('[data-node=\"fx-stmt-file\"] .face-foot').textContent") == "3 statements"
        assert pg.ev("document.querySelector('[data-node=\"fx-group\"] .face-foot').textContent") == "2 files"
        pg.page.click("#graph-sheet-tools .sheet-tool")
        pg.wait("['fx-thm-a', 'fx-lem-b', 'fx-def-c'].every(i => document.querySelector('[data-node=\"' + i + '\"]'))", 8000)
        boxes = pg.ev("""['fx-thm-a', 'fx-lem-b', 'fx-def-c'].map(i => { const f = document.querySelector('[data-node="' + i + '"] .face'), r = f.getBoundingClientRect();
          return { id: i, top: r.top, left: r.left, title: f.querySelector('.face-title').textContent, code: f.querySelectorAll('.face-title code').length, cls: f.className }; })""")
        order = [x["id"] for x in sorted(boxes, key=lambda x: (round(x["top"]), x["left"]))]
        assert order == ["fx-thm-a", "fx-lem-b", "fx-def-c"], (order, boxes)
        assert [x["title"] for x in boxes] == ["foo_bar", "baz", "Fx.qux"], boxes
        assert all(x["code"] == 1 for x in boxes), boxes
        assert [x["cls"].split()[1] for x in boxes] == ["k-theorem", "k-lemma", "k-def"], boxes
        tap(pg, "fx-stmt-file")
        pg.wait("document.querySelector('#graph-sheet-body .claim')?.textContent === 'Lean file Fx.File'", 6000)
        assert pg.ev("document.querySelector('#graph-sheet-tools .sheet-tool').textContent") == "Close its statements"
        no_console_errors(pg)
    finally:
        pg.close()
        S.stop()


def c_stmt_card_order(b, S0, engine):
    """(b) Opening a statement shows H1-H6 in order: the kind word, the full name, the heading block (label then the heading), the doc-string (label, source, the maths
    line and button, note), the Lean button, the two uses lists, the prompt control; show/hide toggles the code and aria-expanded; decl_lean_note only on the
    variables-true one; a card without a doc-string shows the label then 'No note in the repository.' and no heading block."""
    S, pg = stmt_open(b, engine)
    try:
        open_card_by_hash(pg, "fx-thm-a", "foo_bar")
        kids = pg.ev(CARD_CHILDREN_JS)
        assert kids == ["claim", "sheet-status", "decl-name", "decl-heading", "note-label", "note-source", "note-typeset-line", "note-toggle", "note-body", "decl-lean",
                        "decl-uses decl-uses-here", "decl-uses decl-uses-elsewhere", "decl-prompt"], kids
        assert pg.ev("document.querySelector('#graph-sheet-body .sheet-status').textContent") == "Theorem"
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-name').textContent") == "Fx.foo_bar"
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-name code') !== null")
        assert pg.ev("[...document.querySelectorAll('#graph-sheet-body .decl-heading > *')].map(e => e.className)") == ["decl-heading-label", "decl-heading-body"]
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-heading-label').textContent") == "In the file's section:"
        assert "Section on the bounds" in pg.ev("document.querySelector('#graph-sheet-body .decl-heading-body').textContent")
        # the maths face is on in this fixture: the doc-string's label is spine_content_label in BOTH views (never note_label_typeset)
        assert json.load(open(os.path.join(assemble.HERE, "fixtures", "statements", "index.json")))["strings"]["note_label_typeset"] != "In the repository's words"
        assert pg.ev("document.querySelector('#graph-sheet-body .note-label').textContent") == "In the repository's words"
        pg.page.click("#graph-sheet-body .note-toggle")
        assert pg.ev("document.querySelector('#graph-sheet-body .note-label').textContent") == "In the repository's words"
        pg.page.click("#graph-sheet-body .note-toggle")
        assert pg.ev("document.querySelector('#graph-sheet-body .note-source').textContent").count("grh/src/New/Fx/File.lean") == 1
        assert pg.ev("document.querySelectorAll('#graph-sheet-tools .sheet-tool').length") == 0, "nothing of the card in the sheet's tools row"
        # show / hide
        btn = "#graph-sheet-body .decl-lean button"
        assert pg.ev("document.querySelector('%s').getAttribute('aria-expanded')" % btn) == "false"
        assert pg.ev("document.querySelector('%s').textContent" % btn) == "Show the Lean statement"
        assert pg.ev("document.querySelector('%s').className" % btn) == "sheet-tool"
        assert not pg.ev("document.querySelector('#graph-sheet-body .decl-lean-code').offsetParent !== null"), "the code is hidden until asked for"
        pg.page.click(btn)
        assert pg.ev("document.querySelector('%s').getAttribute('aria-expanded')" % btn) == "true"
        assert pg.ev("document.querySelector('%s').textContent" % btn) == "Hide the Lean statement"
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-lean-code').offsetParent !== null")
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-lean-code code').textContent") == stmt_step("fx-thm-a")["statement"]["text"]
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .decl-lean-note').length") == 0, "variables false: no note"
        pg.page.click(btn)
        assert pg.ev("document.querySelector('%s').getAttribute('aria-expanded')" % btn) == "false"
        assert not pg.ev("document.querySelector('#graph-sheet-body .decl-lean-code').offsetParent !== null")
        # a statement with no doc-string and variables true
        open_card_by_hash(pg, "fx-lem-b", "baz")
        kids = pg.ev(CARD_CHILDREN_JS)
        assert kids == ["claim", "sheet-status", "decl-name", "note-label", "decl-no-note", "decl-lean", "decl-uses decl-uses-here", "decl-uses decl-uses-elsewhere", "decl-prompt"], kids
        assert pg.ev("document.querySelector('#graph-sheet-body .sheet-status').textContent") == "Lemma"
        assert pg.ev("document.querySelector('#graph-sheet-body .note-label').textContent") == "In the repository's words"
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-no-note').textContent") == "No note in the repository."
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-lean-note') !== null")
        assert not pg.ev("document.querySelector('#graph-sheet-body .decl-lean-note').offsetParent !== null"), "the variables note is hidden with the code"
        pg.page.click(btn)
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-lean-note').offsetParent !== null")
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-lean-note').textContent").startswith("As written in the file, up to the start of its proof.")
        # a statement whose text BEGINS with a prefix line ('omit ... in'): one text node, newline included, shown verbatim
        pre = stmt_step("fx-lem-b")["statement"]["text"]
        assert pre.startswith("omit [NeZero q] in\nlemma baz")
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-lean-code code').childNodes.length") == 1
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-lean-code code').firstChild.nodeValue") == pre
        assert pg.ev("getComputedStyle(document.querySelector('#graph-sheet-body .decl-lean-code')).whiteSpace") == "pre", "the newline is kept"
        # the library line (fold 3): lem-b leaves 1 library name out, def-c 43, thm-a none
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-uses-elsewhere').lastElementChild.className") == "decl-uses-library"
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-uses-library').textContent") == "It also uses 1 name from Lean's libraries (Mathlib or Lean itself), not listed here."
        # the hostile statement text is text
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-lean-code code').textContent") == stmt_step("fx-lem-b")["statement"]["text"]
        assert pg.ev("document.querySelectorAll('script').length") == 1 and pg.ev("document.querySelectorAll('#graph-sheet-body .decl-lean-code *').length") == 1
        # and a statement with a doc-string but no heading
        open_card_by_hash(pg, "fx-def-c", "Fx.qux")
        assert pg.ev(CARD_CHILDREN_JS)[2:4] == ["decl-name", "note-label"], "no heading block when the step has no heading"
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-uses-library').textContent") == "It also uses 43 names from Lean's libraries (Mathlib or Lean itself), not listed here."
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-uses-elsewhere').lastElementChild.className") == "decl-uses-library", "under the list, inside the block"
        open_card_by_hash(pg, "fx-thm-a", "foo_bar")
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .decl-uses-library').length") == 0, "a count of 0 draws nothing"
        # closing and reopening leaves nothing behind
        pg.page.click("#graph-sheet-close")
        wait_sheet(pg, False)
        assert pg.ev("document.querySelectorAll('.decl-name, .decl-lean, .decl-prompt').length") == 0
        no_console_errors(pg)
    finally:
        pg.close()
        S.stop()


def c_stmt_copy_ok(b, S0, engine):
    """(c) With the clipboard permission granted: pressing the prompt button puts the prompt on the clipboard exactly, the role=status line shows the copied words, the
    fallback block stays hidden; the note under the button is always there."""
    S, pg = stmt_open(b, engine, grant=True)
    try:
        open_card_by_hash(pg, "fx-thm-a", "foo_bar")
        prompt = stmt_step("fx-thm-a")["prompt"]
        assert "<b>x</b>" in prompt
        # amendment 3: the optional line sits immediately before the copy button, as one paragraph
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-prompt button').previousElementSibling.className") == "decl-reading-none"
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-prompt button').previousElementSibling.tagName") == "P"
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-reading-none').textContent") == json.load(open(os.path.join(assemble.HERE, "fixtures", "statements", "index.json")))["strings"]["decl_reading_none"]
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .decl-reading-none').length") == 1
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-prompt-note').textContent") == "This is a prompt we suggest; what your assistant does with it is between you and your assistant."
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-prompt-status').getAttribute('role')") == "status"
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-prompt-status').textContent") == ""
        pg.page.click("#graph-sheet-body .decl-prompt button")
        pg.wait("document.querySelector('#graph-sheet-body .decl-prompt-status').textContent !== ''", 4000)
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-prompt-status').textContent") == "Copied. Paste it into your AI assistant."
        assert pg.ev("navigator.clipboard.readText()") == prompt
        assert not pg.ev("document.querySelector('#graph-sheet-body .decl-prompt-text').offsetParent !== null"), "no fallback block after a copy"
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .decl-prompt b, #graph-sheet-body .decl-prompt script').length") == 0
        no_console_errors(pg)
    finally:
        pg.close()
        S.stop()


REJECT_CLIPBOARD = "Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true });"
NO_CLIPBOARD = "Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });"


def c_stmt_copy_fallback(b, S0, engine):
    """(d) With the clipboard API made to reject (and, second, absent): the fallback <pre> shows the prompt exactly, its contents selected, no 'copied' line, and no
    console error."""
    for init in (REJECT_CLIPBOARD, NO_CLIPBOARD):
        S, pg = stmt_open(b, engine, init=init)
        try:
            open_card_by_hash(pg, "fx-thm-a", "foo_bar")
            prompt = stmt_step("fx-thm-a")["prompt"]
            assert not pg.ev("document.querySelector('#graph-sheet-body .decl-prompt-text').offsetParent !== null")
            pg.page.click("#graph-sheet-body .decl-prompt button")
            pg.wait("document.querySelector('#graph-sheet-body .decl-prompt-text').offsetParent !== null", 4000)
            assert pg.ev("document.querySelector('#graph-sheet-body .decl-prompt-text').textContent") == prompt
            assert pg.ev("document.querySelector('#graph-sheet-body .decl-prompt-text').tagName") == "PRE"
            sel = pg.ev("""(() => { const s = getSelection(), p = document.querySelector('#graph-sheet-body .decl-prompt-text');
              return { text: s.toString(), inside: !!s.anchorNode && p.contains(s.anchorNode) && p.contains(s.focusNode), collapsed: s.isCollapsed }; })()""")
            assert sel["inside"] and not sel["collapsed"], sel
            assert sel["text"].strip() == prompt.strip(), sel
            assert pg.ev("document.querySelector('#graph-sheet-body .decl-prompt-status').textContent") == ""
            assert pg.ev("document.querySelectorAll('#graph-sheet-body .decl-prompt b, #graph-sheet-body .decl-prompt script').length") == 0
            no_console_errors(pg)
        finally:
            pg.close()
            S.stop()


def c_stmt_links(b, S0, engine):
    """(e) A uses_here link opens that statement's card; a uses_elsewhere name with a step is a link to it, one without is plain code; empty lists show 0 and no list;
    nothing in the card is underlined."""
    S, pg = stmt_open(b, engine)
    try:
        open_card_by_hash(pg, "fx-def-c", "Fx.qux")
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-uses-here .decl-uses-line').textContent") == "Uses in this file (1)"
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-uses-elsewhere .decl-uses-line').textContent") == "Uses from other files (2)"
        links = pg.ev("[...document.querySelectorAll('#graph-sheet-body .decl-uses a')].map(a => [a.getAttribute('href'), a.textContent])")
        assert links == [["#fx-lem-b", "baz"], ["#fx-file-2", "New.Other.helper"]], links
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .decl-uses-here a code').length") == 1, "the title's code span stays code"
        assert pg.ev("[...document.querySelectorAll('#graph-sheet-body .decl-uses-elsewhere li')].map(l => l.querySelector('code').textContent + '|' + l.querySelectorAll('a').length)") == ["New.Other.helper|1", "New.Elsewhere.thing|0"]
        assert pg.ev("[...document.querySelectorAll('#graph-sheet-body .card *')].filter(e => getComputedStyle(e).textDecorationLine.includes('underline')).length") == 0, "nothing underlined"
        pg.page.click("#graph-sheet-body .decl-uses-here a")
        pg.wait("document.querySelector('#graph-sheet-body .claim')?.textContent === 'baz'", 6000)
        pg.wait("document.querySelector('#graph-sheet-body .decl-name')?.textContent === 'Fx.baz'", 6000)
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .decl-uses ul').length") == 0, "baz has empty lists: heading with 0, no list"
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-uses-here .decl-uses-line').textContent") == "Uses in this file (0)"
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-uses-elsewhere .decl-uses-line').textContent") == "Uses from other files (0)"
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-uses-library') !== null"), "and the 0 is not the whole story: one library name is left out"
        open_card_by_hash(pg, "fx-def-c", "Fx.qux")
        pg.page.click("#graph-sheet-body .decl-uses-elsewhere a")
        pg.wait("document.querySelector('#graph-sheet-body .claim')?.textContent === 'Lean file Fx.Other'", 6000)
        no_console_errors(pg)
    finally:
        pg.close()
        S.stop()


def c_stmt_key(b, S0, engine):
    """(f) The key ENDS with the statements section: an h2 and one paragraph, after the kind rows."""
    S, pg = stmt_open(b, engine)
    try:
        pg.page.click("#graph-key")
        wait_sheet(pg, True)
        kids = pg.ev("[...document.querySelectorAll('#graph-sheet-body .key-content > *')].map(e => e.tagName + ':' + e.textContent.slice(0, 30))")
        assert kids[-2] == "H2:Statements" and kids[-1].startswith("P:As a sample, only the three"), kids
        assert pg.ev("document.querySelector('#graph-sheet-body .key-content').lastElementChild.className") == "key-statements"
        rows = pg.ev("[...document.querySelectorAll('#graph-sheet-body .key-content li')].map(e => e.textContent)")
        assert rows == ["Part of the argument", "Group of files", "Lean file", "Theorem", "Lemma", "Definition"], rows
        assert pg.ev("[...document.querySelectorAll('#graph-sheet-body .key-content .swatch')].map(e => e.className.split(' ')[1])") == ["k-part", "k-group", "k-file", "k-theorem", "k-lemma", "k-def"]
        no_console_errors(pg)
    finally:
        pg.close()
        S.stop()


def c_stmt_reading_none_absent(b, S0, engine):
    """Amendment 3, the variant without the optional key: the copy button stands alone, first in its block, and nothing else changes."""
    S, pg = stmt_open(b, engine, edit=lambda i: i["strings"].pop("decl_reading_none"))
    try:
        open_card_by_hash(pg, "fx-thm-a", "foo_bar")
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .decl-reading-none').length") == 0
        assert pg.ev("[...document.querySelector('#graph-sheet-body .decl-prompt').children].map(e => e.className)") == ["sheet-tool", "decl-prompt-status", "decl-prompt-text", "decl-prompt-note"]
        no_console_errors(pg)
    finally:
        pg.close()
        S.stop()


def c_stmt_group_off_refused(b, S0, engine):
    """A map whose strings drop one statement word is the page's fallback (bad-statement-strings), and nothing of the statement level draws."""
    S, pg = stmt_open(b, engine, edit=lambda i: i["strings"].pop("decl_prompt_note"))
    try:
        assert pg.ev("document.getElementById('graph-fallback').hidden === false || !document.getElementById('graph-layer')")
        assert pg.ev("document.querySelectorAll('.decl-name').length") == 0
    finally:
        pg.close()
        S.stop()


def c_stmt_note_source_words(b, S0, engine):
    """F1: a statement card's doc-string source line is decl_note_source ('Comment on this statement in ...'); a FILE card's note keeps note_source ('Opening note of ...')."""
    def edit(steps):
        steps["fx-stmt-file"]["note"] = {"source": "grh/src/New/Fx/File.lean", "text": "The file's own opening note."}
    root = tempfile.mkdtemp(prefix="pg-stmt-")
    assemble.assemble(root, engine, fix="statements", step_edit=edit)
    S = Served(root)
    pg = Pg(b, S.base + "graph/index.html", 390, 844, mobile=True).settled()
    try:
        open_card_by_hash(pg, "fx-thm-a", "foo_bar")
        src = pg.ev("document.querySelector('#graph-sheet-body .note-source').textContent")
        assert src.startswith("Comment on this statement in grh/src/New/Fx/File.lean"), src
        assert "Opening note of" not in src, src
        at_hash(pg, "")
        at_hash(pg, "fx-stmt-file")
        pg.wait("(document.querySelector('#graph-sheet-body .note-source')?.textContent || '').startsWith('Opening note of')", 6000)
        src = pg.ev("document.querySelector('#graph-sheet-body .note-source').textContent")
        assert src.startswith("Opening note of grh/src/New/Fx/File.lean"), src
    finally:
        pg.close()
        S.stop()


def c_stmt_long_title_wraps(b, S0, engine):
    """A statement whose short name is a long unbroken identifier (>= 40 characters, drawn as code in the card's title) WRAPS inside the sheet at 390 x 844 and
    360 x 640: the title's scrollWidth fits its clientWidth and its right edge is inside the sheet body's."""
    long_name = "LFunction_ne_zero_of_primeRemainder_le_and_more"
    assert len(long_name) >= 40

    def edit(steps):
        steps["fx-lem-b"]["card"]["title"] = "`%s`" % long_name
        for c in steps["fx-stmt-file"]["children"]:
            if c.get("id") == "fx-lem-b":
                c["title"] = "`%s`" % long_name
    for w, h in ((390, 844), (360, 640)):
        root = tempfile.mkdtemp(prefix="pg-stmt-")
        assemble.assemble(root, engine, fix="statements", step_edit=edit)
        S = Served(root)
        pg = Pg(b, S.base + "graph/index.html", w, h, mobile=True).settled()
        try:
            open_card_by_hash(pg, "fx-lem-b", long_name)
            m = pg.ev("(() => { const t = document.querySelector('#graph-sheet-body .claim'), s = document.getElementById('graph-sheet-body');"
                      " return [t.scrollWidth, t.clientWidth, t.getBoundingClientRect().right, s.getBoundingClientRect().right]; })()")
            assert m[0] <= m[1] + 1 and m[2] <= m[3] + 1, (w, h, m)
        finally:
            pg.close()
            S.stop()


def no_console_errors_but_favicon(pg):
    """no_console_errors, except the one 404 line a browser prints for /favicon.ico when the page asked for it (a Chrome on this Mac does; the served tree has no icon)."""
    ico = "/favicon.ico" in Handler.seen
    bad = [c for c in pg.console if c[0] in ("error", "warning", "pageerror") and not (ico and c[0] == "error" and c[1].startswith("Failed to load resource") and "404" in c[1])]
    assert not bad, bad
    pg.csp_clean()


def rd_open(b, engine, mutate=None):
    root = tempfile.mkdtemp(prefix="pg-rd-")
    assemble.assemble(root, engine, fix="readings", mutate=mutate)
    S = Served(root)
    pg = Pg(b, S.base + "graph/index.html", 390, 844, mobile=True).settled()
    return S, pg


def c_rd_block(b, S0, engine, mutate=None):
    """The reading block (Kepler 39806, note v2.1 section 9): on the card WITH a reading (fx-thm-a, made-up text) the block sits between the Lean statement and the two uses lists,
    CLOSED when the card opens, behind its own button; opened it shows the label (ours, muted), the reading through the note renderer (its ## lines are h4 headings) and the byline
    last; the 'No AI agent's reading yet' line is not shown on that card; shut again it hides; the card WITHOUT one (fx-lem-b) has no block and keeps the line; reopening the first
    shows the block closed again. At 390 x 844, nothing wider than the card."""
    S, pg = rd_open(b, engine, mutate)
    try:
        open_card_by_hash(pg, "fx-thm-a", "foo_bar")
        kids = pg.ev(CARD_CHILDREN_JS)
        assert kids == ["claim", "sheet-status", "decl-name", "decl-heading", "note-label", "note-source", "note-typeset-line", "note-toggle", "note-body", "decl-lean", "decl-reading",
                        "decl-uses decl-uses-here", "decl-uses decl-uses-elsewhere", "decl-prompt"], kids
        btn = "#graph-sheet-body .decl-reading > button"
        body = "#graph-sheet-body .decl-reading-body"
        assert pg.ev("document.querySelector('%s').textContent" % btn) == "Show an AI agent's reading"
        assert pg.ev("document.querySelector('%s').getAttribute('aria-expanded')" % btn) == "false"
        assert pg.ev("document.querySelector('%s').className" % btn) == "sheet-tool sheet-tool-main"      # the filled main style (the cue's open-card half)
        assert not pg.ev("document.querySelector('%s').offsetParent !== null" % body), "the reading is closed when the card opens"
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .decl-reading-none').length") == 0, "no 'no reading yet' line on a card that has one"
        pg.page.click(btn)
        assert pg.ev("document.querySelector('%s').offsetParent !== null" % body)
        assert pg.ev("document.querySelector('%s').textContent" % btn) == "Hide the AI agent's reading"
        assert pg.ev("document.querySelector('%s').getAttribute('aria-expanded')" % btn) == "true"
        assert pg.ev("[...document.querySelector('%s').children].map(e => e.className)" % body) == ["decl-reading-about", "decl-reading-text", "decl-reading-byline"]
        assert pg.ev("document.querySelector('%s .decl-reading-about').textContent" % body).startswith("Our words, not the repository's: an AI agent's reading")
        assert pg.ev("[...document.querySelectorAll('%s h4')].map(e => e.textContent)" % body) == ["What it rests on", "What it states", "How the Lean proof goes", "What the Lean text adds to the comment"]
        assert pg.ev("document.querySelector('%s .decl-reading-byline').textContent" % body) == "Written by Made-Up Writer, checked by Made-Up Checker, 2026-01-02"
        assert pg.ev("document.querySelectorAll('%s script, %s b, %s img').length" % (body, body, body)) == 0, "the made-up <b>x</b> in the text stays text"
        assert "<b>x</b>" in pg.ev("document.querySelector('%s').textContent" % body)
        assert pg.ev("(() => { const c = document.querySelector('#graph-sheet-body'); return c.scrollWidth <= c.clientWidth + 1; })()"), "the reading is wider than the card"
        pg.page.click(btn)
        assert not pg.ev("document.querySelector('%s').offsetParent !== null" % body)
        pg.page.click(btn)           # open it again, then leave the card
        open_card_by_hash(pg, "fx-lem-b", "baz")
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .decl-reading').length") == 0
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .decl-reading-none').length") == 1
        open_card_by_hash(pg, "fx-thm-a", "foo_bar")
        assert not pg.ev("document.querySelector('%s').offsetParent !== null" % body), "a card opened again starts closed"
        assert pg.ev("document.querySelector('%s').textContent" % btn) == "Show an AI agent's reading"
        no_console_errors_but_favicon(pg)
        pg.close()
    finally:
        S.stop()


def c_rd_mutants(b, S0, engine):
    """Reading mutants: the block open when the card opens, the block put after the uses lists, the byline put first: each turns the case red."""
    for name, mut in (("open at the card's opening", {"page/statement.js": lambda t: t.replace("body.hidden = true;\n    btn.addEventListener", "body.hidden = false;\n    btn.addEventListener")}),
                      ("block after the uses lists", {"page/statement.js": lambda t: t.replace("tail: [...parts, usesHere, usesElse, prompt]", "tail: [usesHere, usesElse, ...parts, prompt]")}),
                      ("byline first", {"page/statement.js": lambda t: t.replace("bodyKids.push(el(\"p\", { class: \"decl-reading-byline\" }, bylineParts(strings.readings_byline, r)));",
                                                                               "bodyKids.unshift(el(\"p\", { class: \"decl-reading-byline\" }, bylineParts(strings.readings_byline, r)));")})):
        try:
            c_rd_block(b, S0, engine, mutate=mut)
        except AssertionError:
            continue
        raise AssertionError("MUTANT SURVIVED: " + name)


def c_sources_look_as_today(b, S0, engine, mutate=None):
    """Maths-first part 2, page A3 (Kepler's order: the page accepts before the builder writes): a tree whose reading ALSO carries `sources` and `rests_on` (fixtures/sources) loads and LOOKS exactly as the same
    tree without them (fixtures/readings): at 390 x 844 every box's face and the sheet of the card with the reading, closed and then opened, are byte-equal, and the console has no error."""
    def collect(fix):
        root = tempfile.mkdtemp(prefix="pg-src-")
        assemble.assemble(root, engine, fix=fix, mutate=mutate)
        S = Served(root)
        pg = Pg(b, S.base + "graph/index.html", 390, 844, mobile=True).settled()
        try:
            at_hash(pg, "fx-stmt-file")
            pg.wait("document.querySelector('#graph-sheet-body .claim') !== null && document.querySelector('[data-node=\"fx-group\"]') !== null", 8000)
            pg.page.wait_for_timeout(500)
            pg.page.click("#graph-sheet-tools .sheet-tool")
            pg.wait("['fx-thm-a', 'fx-lem-b', 'fx-def-c'].every(i => document.querySelector('[data-node=\"' + i + '\"]'))", 8000)
            pg.page.wait_for_timeout(500)
            faces = pg.ev("""(() => { const o = {}; for (const i of ['fx-part', 'fx-group', 'fx-stmt-file', 'fx-thm-a', 'fx-lem-b', 'fx-def-c']) o[i] = document.querySelector('[data-node="' + i + '"]').innerHTML; return o; })()""")
            sheets = {}
            open_card_by_hash(pg, "fx-thm-a", "foo_bar")
            sheets["closed"] = pg.ev("document.getElementById('graph-sheet-body').innerHTML")
            pg.page.click("#graph-sheet-body .decl-reading > button")
            pg.page.wait_for_timeout(200)
            sheets["open"] = pg.ev("document.getElementById('graph-sheet-body').innerHTML")
            open_card_by_hash(pg, "fx-lem-b", "baz")
            sheets["other"] = pg.ev("document.getElementById('graph-sheet-body').innerHTML")
            no_console_errors_but_favicon(pg)
            return faces, sheets
        finally:
            pg.close()
            S.stop()
    sf, ss = collect("sources")
    rf, rs = collect("readings")
    assert sf == rf, [i for i in sf if sf[i] != rf[i]]
    assert ss == rs, [i for i in ss if ss[i] != rs[i]]


def c_sources_mutants(b, S0, engine):
    """Page A3 mutants: a source drawn in the reading block, a rests_on entry drawn in it: each turns the equality case red (the unmutated case is green first)."""
    old = "const body = el(\"div\", { class: \"decl-reading-body\" }, bodyKids);"
    muts = (("a source drawn in the reading block", {"page/statement.js": lambda t: t.replace(old, "const body = el(\"div\", { class: \"decl-reading-body\" }, [...bodyKids, ...(r.sources ? [el(\"p\", {}, [r.sources[0].words])] : [])]);")}),
            ("a rests_on entry drawn in the reading block", {"page/statement.js": lambda t: t.replace(old, "const body = el(\"div\", { class: \"decl-reading-body\" }, [...bodyKids, ...(r.restsOn ? [el(\"p\", {}, [r.restsOn[0].gives])] : [])]);")}))
    for name, mut in muts:
        try:
            c_sources_look_as_today(b, S0, engine, mutate=mut)
        except AssertionError:
            continue
        raise AssertionError("MUTANT SURVIVED: " + name)


# ---- the reading cue (Lei, 11-27; Ariadne's note v1): the outlined tag on a box with a reading, the count line on the boxes above it; fixture fixtures/cues (made up) ----
CUE_LONG = "A made-up and rather long title of a box that goes on over three full lines of the face so that nothing may be hidden by the tag"
CUE_BOXES = ["fx-part", "fx-group", "fx-stmt-file", "fx-thm-a", "fx-lem-b", "fx-file-2"]


def cue_long_titles(steps):
    """Every step's own card and every children entry of the three boxes that carry the cue get the long title (3 lines at 15 px in the box): the worst case for the tag."""
    for st in steps.values():
        if st["card"]["id"] in ("fx-part", "fx-group", "fx-stmt-file", "fx-thm-a"):
            st["card"]["title"] = CUE_LONG
        for c in st["children"]:
            if c["id"] in ("fx-part", "fx-group", "fx-stmt-file", "fx-thm-a"):
                c["title"] = CUE_LONG


def cue_measure(b, engine, w, h, fix="cues", step_edit=None, mutate=None):
    """Opens the map at w x h down to the statements and measures every box: its face, title, foot and tag rects, the title's visible height and text."""
    root = tempfile.mkdtemp(prefix="pg-cue-")
    assemble.assemble(root, engine, fix=fix, step_edit=step_edit, mutate=mutate)
    S = Served(root)
    pg = Pg(b, S.base + "graph/index.html", w, h, mobile=True).settled()
    try:
        at_hash(pg, "fx-stmt-file")
        pg.wait("document.querySelector('#graph-sheet-body .claim') !== null && document.querySelector('[data-node=\"fx-group\"]') !== null", 8000)
        pg.page.wait_for_timeout(500)
        pg.page.click("#graph-sheet-tools .sheet-tool")
        pg.wait("['fx-thm-a', 'fx-lem-b', 'fx-def-c'].every(i => document.querySelector('[data-node=\"' + i + '\"]'))", 8000)
        pg.page.wait_for_timeout(500)
        got = pg.ev("""(() => { const out = {}; for (const i of %s) { const n = document.querySelector('[data-node="' + i + '"]'); if (!n) { out[i] = null; continue; }
          const f = n.querySelector('.face'), r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, h: b.height }; };
          const t = f.querySelector('.face-title');
          out[i] = { face: r(f), title: r(t), foot: r(f.querySelector('.face-foot')), tag: r(f.querySelector('.face-reading')), tagText: (f.querySelector('.face-reading') || {}).textContent || null,
                     cls: f.className, titleClient: t.clientHeight, titleScroll: t.scrollHeight, lineH: parseFloat(getComputedStyle(t).lineHeight), titleText: t.textContent,
                     faceScroll: f.scrollHeight, faceClient: f.clientHeight }; } return out; })()""" % json.dumps(CUE_BOXES))
        pg.csp_clean()
        return got
    finally:
        pg.close()
        S.stop()


def c_cue_faces(b, S0, engine, mutate=None):
    """The tag on a box with a reading and the count line above it, at 390 x 844 and 360 x 640: statement tag 'AI reading', file, group and part '1 AI reading' under the foot; no tag on the
    statement without a reading or on the file without one; the tag is INSIDE the face (nothing clipped), under the title, and does not push the title out: the title shows as many lines as the
    same box in the map WITHOUT the count (fixture readings) shows, with the short titles and with the long one (3 lines)."""
    for w, h in ((390, 844), (360, 640)):
        for edit in (None, cue_long_titles):
            cue = cue_measure(b, engine, w, h, "cues", edit, mutate)
            base = cue_measure(b, engine, w, h, "readings", edit, None)
            for i in ("fx-part", "fx-group", "fx-stmt-file", "fx-thm-a"):
                c, o = cue[i], base[i]
                assert c is not None and o is not None, (w, h, i)
                want = "AI reading" if i == "fx-thm-a" else "1 AI reading"
                assert c["tagText"] == want, (w, h, i, c["tagText"])
                assert "has-cue" in c["cls"].split() and "has-cue" not in o["cls"].split(), (w, h, i)
                assert o["tag"] is None, (w, h, i, "the map without the count draws no tag")
                t, g, f = c["tag"], c["face"], c["title"]
                assert t["left"] >= g["left"] - 0.5 and t["right"] <= g["right"] + 0.5 and t["top"] >= g["top"] - 0.5 and t["bottom"] <= g["bottom"] + 0.5, (w, h, i, "the tag is clipped", t, g)
                assert t["top"] >= f["bottom"] - 0.5, (w, h, i, "the tag overlaps the title", t, f)
                if c["foot"]:
                    assert t["top"] >= c["foot"]["bottom"] - 0.5, (w, h, i, "the tag is above the foot", t, c["foot"])
                assert c["face"]["h"] == o["face"]["h"], (w, h, i, "the box changed size")
                assert abs(c["titleClient"] - o["titleClient"]) <= 1 and c["titleText"] == o["titleText"], (w, h, i, "the title was pushed out", c["titleClient"], o["titleClient"])
                assert c["faceScroll"] <= c["faceClient"] + 1, (w, h, i, "the face overflows", c["faceScroll"], c["faceClient"])
            for i in ("fx-lem-b", "fx-file-2"):
                if cue[i] is not None:
                    assert cue[i]["tag"] is None and "has-cue" not in cue[i]["cls"].split(), (w, h, i, "a box without a reading has no tag")


def c_cue_mutants(b, S0, engine):
    """Cue mutants: no tag drawn, the tag drawn before the foot, the tag taken out of the flow (it lies on the title), the tag word on the boxes above too (the many-count fill is the node cases', the sample has one reading):
    each turns the cue case red (the unmutated case is green first, so a red is the case's own assertion)."""
    face = "page/face.js"
    css = "graph.css"
    muts = (("no tag drawn", {face: lambda t: t.replace("if (cue !== null) kids.push(el(\"div\", { class: \"face-reading\" }, [cue]));", "")}),
            ("tag before the foot", {face: lambda t: t.replace("if (spec.childCount > 0) kids.push(el(\"div\", { class: \"face-foot\" }", "if (cueText(strings, d.readingCount, spec.childCount) !== null) kids.push(el(\"div\", { class: \"face-reading\" }, [cueText(strings, d.readingCount, spec.childCount)]));\n    if (spec.childCount > 0) kids.push(el(\"div\", { class: \"face-foot\" }").replace("if (cue !== null) kids.push(el(\"div\", { class: \"face-reading\" }, [cue]));", "")}),
            ("tag out of the flow", {css: lambda t: t.replace(".face-reading { margin-top: auto;", ".face-reading { position: absolute; top: 6px; margin-top: auto;")}),
            ("tag word above too", {face: lambda t: t.replace("if (!(childCount > 0)) return strings.face_reading_cue;", "return strings.face_reading_cue;")}))
    for name, mut in muts:
        try:
            c_cue_faces(b, S0, engine, mutate=mut)
        except AssertionError:
            continue
        raise AssertionError("MUTANT SURVIVED: " + name)


def c_cue_card_and_key(b, S0, engine):
    """The open card of a statement with a reading: its show button is the filled main style (the page's background is not its background), still between the Lean statement and the uses lists and
    still closed; the card of a statement without one has no such button. The Key ends with the cue sentence after the statements text; a map without the cue words has no such line."""
    root = tempfile.mkdtemp(prefix="pg-cue-")
    assemble.assemble(root, engine, fix="cues")
    S = Served(root)
    pg = Pg(b, S.base + "graph/index.html", 390, 844, mobile=True).settled()
    try:
        open_card_by_hash(pg, "fx-thm-a", "foo_bar")
        btn = "#graph-sheet-body .decl-reading > button"
        assert pg.ev("document.querySelector('%s').className" % btn) == "sheet-tool sheet-tool-main"
        assert pg.ev("getComputedStyle(document.querySelector('%s')).backgroundColor !== getComputedStyle(document.body).backgroundColor" % btn), "the reading button is not filled"
        kids = pg.ev(CARD_CHILDREN_JS)
        assert kids.index("decl-lean") < kids.index("decl-reading") < kids.index("decl-uses decl-uses-here"), kids
        assert not pg.ev("document.querySelector('#graph-sheet-body .decl-reading-body').offsetParent !== null")
        open_card_by_hash(pg, "fx-lem-b", "baz")
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .decl-reading').length") == 0
        pg.page.click("#graph-key")
        pg.wait("document.querySelector('#graph-sheet-body .key-content') !== null", 6000)
        paras = pg.ev("[...document.querySelectorAll('#graph-sheet-body .key-content .key-statements')].map(e => e.textContent)")
        assert len(paras) == 2 and paras[1].startswith("A box tagged \"AI reading\" has an AI agent's reading"), paras
        last = pg.ev("document.querySelector('#graph-sheet-body .key-content').lastElementChild.textContent")
        assert last == paras[1], last
        pg.csp_clean()
    finally:
        pg.close()
        S.stop()
    root2 = tempfile.mkdtemp(prefix="pg-cue-")
    assemble.assemble(root2, engine, fix="readings")
    S2 = Served(root2)
    pg2 = Pg(b, S2.base + "graph/index.html", 390, 844, mobile=True).settled()
    try:
        pg2.page.click("#graph-key")
        pg2.wait("document.querySelector('#graph-sheet-body .key-content') !== null", 6000)
        assert pg2.ev("document.querySelectorAll('#graph-sheet-body .key-content .key-statements').length") == 1, "a map without the cue words has no cue sentence"
        open_card_by_hash(pg2, "fx-thm-a", "foo_bar")
        assert pg2.ev("document.querySelector('#graph-sheet-body .decl-reading > button').className") == "sheet-tool sheet-tool-main"
        pg2.csp_clean()
    finally:
        pg2.close()
        S2.stop()


def c_maths_looks_as_today(b, S0, engine, mutate=None):
    """Maths-first part 1 (Kepler 40464): a tree WITH number, math, human and notation (fixtures/maths) loads and LOOKS exactly as the same tree without them (fixtures/statements): at 390 x 844 every
    box's face (part, group, file, the three statements) and the sheet of each of the five cards the reader opens are byte-equal, the Key too, and the console has no error. The page accepts the keys and draws nothing from them."""
    def collect(fix):
        root = tempfile.mkdtemp(prefix="pg-maths-")
        assemble.assemble(root, engine, fix=fix, mutate=mutate)
        S = Served(root)
        pg = Pg(b, S.base + "graph/index.html", 390, 844, mobile=True).settled()
        try:
            at_hash(pg, "fx-stmt-file")
            pg.wait("document.querySelector('#graph-sheet-body .claim') !== null && document.querySelector('[data-node=\"fx-group\"]') !== null", 8000)
            pg.page.wait_for_timeout(500)
            pg.page.click("#graph-sheet-tools .sheet-tool")
            pg.wait("['fx-thm-a', 'fx-lem-b', 'fx-def-c'].every(i => document.querySelector('[data-node=\"' + i + '\"]'))", 8000)
            pg.page.wait_for_timeout(500)
            faces = pg.ev("""(() => { const o = {}; for (const i of ['fx-part', 'fx-group', 'fx-stmt-file', 'fx-thm-a', 'fx-lem-b', 'fx-def-c']) o[i] = document.querySelector('[data-node="' + i + '"] .face').outerHTML; return o; })()""")
            sheets = {}
            for i, title in (("fx-thm-a", "foo_bar"), ("fx-lem-b", "baz"), ("fx-def-c", "Fx.qux")):
                open_card_by_hash(pg, i, title)
                sheets[i] = pg.ev("document.getElementById('graph-sheet-body').innerHTML")
            at_hash(pg, "fx-stmt-file")
            pg.wait("document.querySelector('#graph-sheet-body .claim')?.textContent === 'Lean file Fx.File'", 6000)
            sheets["fx-stmt-file"] = pg.ev("document.getElementById('graph-sheet-body').innerHTML")
            pg.page.click("#graph-key")
            pg.wait("document.querySelector('#graph-sheet-body .key-content') !== null", 6000)
            sheets["key"] = pg.ev("document.getElementById('graph-sheet-body').innerHTML")
            no_console_errors_but_favicon(pg)
            return faces, sheets
        finally:
            pg.close()
            S.stop()
    mf, ms = collect("maths")
    sf, ss = collect("statements")
    assert mf == sf, [i for i in mf if mf[i] != sf[i]]
    assert ms == ss, [i for i in ms if ms[i] != ss[i]]


def c_maths_mutants(b, S0, engine):
    """Maths part 1 mutants: the number drawn in the face, the file summary drawn on its card, the math text drawn on a statement card: each turns the equality case red (the unmutated case is green first)."""
    muts = (("number drawn in the face", {"page/data.js": lambda t: t.replace("if (has(c, \"reading_count\")) d.readingCount = c.reading_count;", "if (has(c, \"reading_count\")) d.readingCount = c.reading_count;\n  if (has(c, \"number\")) d.number = c.number;"),
                                          "page/face.js": lambda t: t.replace("kids.push(el(\"div\", { class: \"face-title\" }, titleChildren(d.title)));", "kids.push(el(\"div\", { class: \"face-title\" }, titleChildren(d.title)));\n    if (d.number) kids.push(el(\"div\", { class: \"face-num\" }, [d.number]));")}),
            ("the file's summary drawn on its card", {"page/app.js": lambda t: t.replace("...(pieces ? { lead: pieces.lead, tail: pieces.tail, ...(pieces.layer ? { leanLayer: pieces.layer } : {}) } : {}),", "...(pieces ? { lead: pieces.lead, tail: pieces.tail } : (step && step.summary ? { lead: [el(\"p\", { class: \"decl-name\" }, [step.summary.text])] } : {})),")}),
            ("math text drawn on the card", {"page/statement.js": lambda t: t.replace("const lead = [nameP];", "const lead = [nameP];\n  if (decl.math) lead.push(el(\"p\", { class: \"decl-math\" }, [decl.math.text]));")}))
    for name, mut in muts:
        try:
            c_maths_looks_as_today(b, S0, engine, mutate=mut)
        except AssertionError:
            continue
        raise AssertionError("MUTANT SURVIVED: " + name)



# ------------------------------------------------------------------------------------------------ page B: the one control and the maths-first card (fixture mathsfirst)
def mf_open(b, engine, fix="mathsfirst", init=None, mutate=None, width=390, height=844, step_edit=None):
    root = tempfile.mkdtemp(prefix="pg-mf-")
    assemble.assemble(root, engine, fix=fix, mutate=mutate, step_edit=step_edit)
    S = Served(root)
    pg = Pg(b, S.base + "graph/index.html", width, height, mobile=True, init=init).settled()
    return S, pg


def c_mf_control(b, S0, engine, mutate=None):
    """Page B, the one control: with the maths-first words the header row holds ONE button after About (its two labels swap, no aria-pressed); the Lean side of a statement card is hidden by default (it stays in the page:
    its text is in the document), shown by the button everywhere at once, and hidden again by a second press; the choice is remembered, and a viewer whose storage throws gets hidden and a working page; a map WITHOUT the words has no button."""
    S, pg = mf_open(b, engine, mutate=mutate)
    try:
        btn = ".lean-toggle"
        assert pg.ev("document.querySelectorAll('%s').length" % btn) == 1
        assert pg.ev("document.querySelector('%s').previousElementSibling.id" % btn) == "graph-about-open", "right after the About link"
        assert pg.ev("document.querySelector('%s').textContent" % btn) == "Show the Lean sources"
        assert pg.ev("document.querySelector('%s').hasAttribute('aria-pressed')" % btn) is False
        assert pg.ev("document.documentElement.classList.contains('lean-shown')") is False
        open_card_by_hash(pg, "fx-thm-a", "Theorem 1.1 · foo_bar")
        layer = "#graph-sheet-body .card > .lean-layer"      # the card's own layer (a reading's Sources block is a layer too, deeper)
        assert pg.ev("document.querySelectorAll('%s').length" % layer) == 1
        assert pg.ev("getComputedStyle(document.querySelector('%s')).display" % layer) == "none", "hidden by default"
        assert "Fx.foo_bar" in pg.ev("document.querySelector('%s').textContent" % layer), "the Lean side is in the document, only not shown"
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-name').closest('.lean-layer') !== null")
        pg.page.click(btn)
        assert pg.ev("document.querySelector('%s').textContent" % btn) == "Hide the Lean sources"
        assert pg.ev("getComputedStyle(document.querySelector('%s')).display" % layer) != "none"
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-name').offsetParent !== null")
        pg.page.click(btn)
        assert pg.ev("document.querySelector('%s').textContent" % btn) == "Show the Lean sources"
        assert pg.ev("getComputedStyle(document.querySelector('%s')).display" % layer) == "none"
        pg.page.click(btn)          # shown, remembered
        pg.page.reload()
        pg.settled()
        assert pg.ev("document.querySelector('%s').textContent" % btn) == "Hide the Lean sources", "remembered for this viewer"
        assert pg.ev("document.documentElement.classList.contains('lean-shown')") is True
        pg.page.evaluate("localStorage.setItem('riemann-lean-sources', 'yes')")      # anything but the exact stored value is hidden
        pg.page.reload()
        pg.settled()
        assert pg.ev("document.querySelector('%s').textContent" % btn) == "Show the Lean sources"
        no_console_errors_but_favicon(pg)
    finally:
        pg.close()
        S.stop()
    # storage that throws: hidden, and the button still works for this visit
    init = "Object.defineProperty(window, 'localStorage', { get() { throw new Error('no storage'); } });"
    S, pg = mf_open(b, engine, init=init, mutate=mutate)
    try:
        assert pg.ev("document.querySelector('.lean-toggle').textContent") == "Show the Lean sources"
        pg.page.click(".lean-toggle")
        assert pg.ev("document.querySelector('.lean-toggle').textContent") == "Hide the Lean sources"
        pg.page.click("#graph-key")
        pg.wait("document.querySelector('#graph-sheet-body .key-content') !== null", 6000)
        keys = pg.ev("[...document.querySelectorAll('#graph-sheet-body .key-content .key-statements')].map(e => e.textContent)")
        assert keys[-5:] == ["Made-up key sentence: the names and numbers are ours.", "Made-up key sentence: the statements are ours.", "Made-up key sentence: the file summaries are ours.",
                             "Made-up key sentence: some file titles are ours.", "Made-up key sentence: nothing is deleted."], keys
        no_console_errors_but_favicon(pg)
    finally:
        pg.close()
        S.stop()
    # a map without the words: no button, nothing hidden
    S, pg = mf_open(b, engine, fix="maths", mutate=mutate)
    try:
        assert pg.ev("document.querySelectorAll('.lean-toggle').length") == 0
        open_card_by_hash(pg, "fx-thm-a", "foo_bar")      # the title as it always was: no tag without the words
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .lean-layer').length") == 0
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .decl-math').length") == 0
        pg.page.click("#graph-key")
        pg.wait("document.querySelector('#graph-sheet-body .key-content') !== null", 6000)
        assert "Made-up key sentence" not in pg.ev("document.querySelector('#graph-sheet-body .key-content').textContent")
    finally:
        pg.close()
        S.stop()


def c_mf_card(b, S0, engine, mutate=None):
    """Page B, the statement card: with the words on and a `math` on the step the card leads with OUR statement (under the title and the status line), then the reading, the here-uses list and the prompt; the name, heading,
    doc-string, the Lean statement (no button of its own) and the other-files uses are ONE Lean layer after them; a statement with no `math` keeps today's card (name first, the Lean button, no layer)."""
    S, pg = mf_open(b, engine, mutate=mutate)
    try:
        open_card_by_hash(pg, "fx-thm-a", "Theorem 1.1 · foo_bar")
        kids = pg.ev(CARD_CHILDREN_JS)
        assert kids == ["claim", "sheet-status", "decl-math", "decl-reading", "decl-uses decl-uses-here", "decl-prompt", "lean-layer"], kids
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-math').textContent").startswith("For every natural number"), "our statement, as given"
        inner = pg.ev("[...document.querySelector('#graph-sheet-body .card > .lean-layer').children].map(e => e.className)")
        assert inner == ["note-label", "note-source", "note-typeset-line", "note-toggle", "note-body", "decl-lean", "decl-name", "decl-heading", "decl-uses decl-uses-elsewhere"], inner
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .decl-lean button').length") == 0, "the one control replaces the card's own Lean button"
        assert pg.ev("document.querySelector('#graph-sheet-body .decl-lean-body').hidden") is False
        # a statement with no math: today's card
        open_card_by_hash(pg, "fx-def-c", "Definition 1.3 · Fx.qux")
        kids = pg.ev(CARD_CHILDREN_JS)
        assert "lean-layer" not in kids and "decl-math" not in kids and kids[2] == "decl-name", kids
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .decl-lean button').length") == 1
        no_console_errors_but_favicon(pg)
    finally:
        pg.close()
        S.stop()



def c_mf_number(b, S0, engine, mutate=None):
    """Page B, the number tag: with the maths-first words each numbered statement box says `Theorem 1.1` on its role line (the kind row's word and the number; nothing else on the face changes) and its card's
    heading is `Theorem 1.1 · name` (the crumbs keep the plain title); a box with no number (the file, the group) keeps its face; a map WITHOUT the words draws none of it."""
    S, pg = mf_open(b, engine, mutate=mutate)
    try:
        at_hash(pg, "fx-stmt-file")
        pg.wait("document.querySelector('#graph-sheet-body .claim') !== null && document.querySelector('[data-node=\"fx-group\"]') !== null", 8000)
        pg.page.wait_for_timeout(500)
        pg.page.click("#graph-sheet-tools .sheet-tool")
        pg.wait("['fx-thm-a', 'fx-lem-b', 'fx-def-c'].every(i => document.querySelector('[data-node=\"' + i + '\"]'))", 8000)
        pg.page.wait_for_timeout(500)
        role = lambda i: pg.ev("(document.querySelector('[data-node=\"%s\"] > .ge-face .face-role') || {}).textContent || null" % i)
        assert [role(i) for i in ("fx-thm-a", "fx-lem-b", "fx-def-c")] == ["Theorem 1.1", "Lemma 1.2", "Definition 1.3"]
        assert role("fx-group") is None and role("fx-stmt-file") is None
        open_card_by_hash(pg, "fx-lem-b", "Lemma 1.2 · baz")
        no_console_errors_but_favicon(pg)
    finally:
        pg.close()
        S.stop()
    S, pg = mf_open(b, engine, fix="maths", mutate=mutate)
    try:
        at_hash(pg, "fx-stmt-file")
        pg.wait("document.querySelector('#graph-sheet-body .claim') !== null", 8000)
        pg.page.wait_for_timeout(500)
        pg.page.click("#graph-sheet-tools .sheet-tool")
        pg.wait("['fx-thm-a', 'fx-lem-b', 'fx-def-c'].every(i => document.querySelector('[data-node=\"' + i + '\"]'))", 8000)
        assert pg.ev("document.querySelectorAll('.face-role').length") == 0, "no tag without the words"
    finally:
        pg.close()
        S.stop()



def unname(steps, number=True):
    """Make fx-lem-b unnamed: no `title` on its own card and on the file's entry for it (the builder's way, issue 161); with number=False also drop its number (a tree the page must refuse)."""
    for card in (steps["fx-lem-b"]["card"], *[c for c in steps["fx-stmt-file"]["children"] if c["id"] == "fx-lem-b"]):
        del card["title"]
        if not number:
            del card["number"]


def c_mf_unnamed(b, S0, engine, mutate=None):
    """Page B, an unnamed statement (issue 161): a numbered statement with no `title` has its number tag as its title: its box says `Lemma 1.2` ONCE (no role line above it), its card's heading is `Lemma 1.2` (no
    ` · `), a named statement keeps tag and name; and the same tree without the number is refused (the fallback), because 'no title' is only legal with a number."""
    S, pg = mf_open(b, engine, mutate=mutate, step_edit=unname)
    try:
        at_hash(pg, "fx-stmt-file")
        pg.wait("document.querySelector('#graph-sheet-body .claim') !== null && document.querySelector('[data-node=\"fx-group\"]') !== null", 8000)
        pg.page.wait_for_timeout(500)
        pg.page.click("#graph-sheet-tools .sheet-tool")
        pg.wait("['fx-thm-a', 'fx-lem-b', 'fx-def-c'].every(i => document.querySelector('[data-node=\"' + i + '\"]'))", 8000)
        pg.page.wait_for_timeout(500)
        face = "[data-node=\"fx-lem-b\"] > .ge-face"
        assert pg.ev("document.querySelector('%s .face-title').textContent" % face) == "Lemma 1.2"
        assert pg.ev("document.querySelectorAll('%s .face-role').length" % face) == 0, "the tag is not said twice"
        assert pg.ev("document.querySelector('[data-node=\"fx-thm-a\"] > .ge-face .face-role').textContent") == "Theorem 1.1", "a named statement keeps tag and name"
        open_card_by_hash(pg, "fx-lem-b", "Lemma 1.2")
        assert pg.ev("document.querySelector('#graph-sheet-body .claim').textContent") == "Lemma 1.2"
        open_card_by_hash(pg, "fx-thm-a", "Theorem 1.1 · foo_bar")
        no_console_errors_but_favicon(pg)
    finally:
        pg.close()
        S.stop()
    S, pg = mf_open(b, engine, mutate=mutate, step_edit=lambda st: unname(st, number=False))
    try:
        at_hash(pg, "fx-stmt-file")      # the file's step is read when its card opens: its entry for fx-lem-b has no title and no number
        pg.wait("!document.getElementById('graph-fallback').hidden", 6000)
        assert pg.ev("document.querySelectorAll('[data-node]').length") == 0, "no map: the fallback"
    finally:
        pg.close()
        S.stop()


def c_mf_reading(b, S0, engine, mutate=None):
    """Page B, the reading: with the maths-first words the reading's own `What it rests on` section is REPLACED by the structured list (one heading, not two; an entry with a step is a link to its card, the Lean name of
    an on-map entry sits in the Lean layer; an entry with no step is text), and the Sources are ONE Lean-layer block after the text (hidden by default, shown by the control): a result with its words, name and
    path:line, a quote as path:from-to, an unopened line as its text. A map WITHOUT the words draws the reading as before: the text whole, no list, no Sources."""
    S, pg = mf_open(b, engine, mutate=mutate)
    try:
        open_card_by_hash(pg, "fx-thm-a", "Theorem 1.1 · foo_bar")
        btn = "#graph-sheet-body .decl-reading > .sheet-tool-main"
        pg.page.click(btn)
        pg.wait("document.querySelector('#graph-sheet-body .decl-reading-body') && !document.querySelector('#graph-sheet-body .decl-reading-body').hidden", 4000)
        body = "#graph-sheet-body .decl-reading-body"
        heads = pg.ev("[...document.querySelectorAll('%s .note-h')].map(e => e.textContent)" % body)
        assert "What it rests on" not in heads, "the text's own section is taken out: the list is not drawn in the text, and the text keeps no second heading: " + repr(heads)
        assert heads[:1] == ["What it states"], heads
        tg = body + " .decl-reading-rests-toggle"
        assert pg.ev("document.querySelector('%s').textContent" % tg) == "What it rests on"
        assert pg.ev("document.querySelector('%s').getAttribute('aria-expanded')" % tg) == "false"
        assert pg.ev("document.querySelector('%s .decl-reading-rests').hidden" % body) is True, "the citation list is collapsed by default"
        assert pg.ev("getComputedStyle(document.querySelector('%s .decl-reading-rests')).display" % body) == "none"
        pg.page.click(tg)
        assert pg.ev("document.querySelector('%s').getAttribute('aria-expanded')" % tg) == "true"
        assert pg.ev("document.querySelector('%s .decl-reading-rests').hidden" % body) is False, "the heading opens the list"
        pg.page.click(tg)
        assert pg.ev("document.querySelector('%s .decl-reading-rests').hidden" % body) is True, "and closes it again"
        pg.page.click(tg)
        lis = pg.ev("[...document.querySelectorAll('%s .decl-reading-rests li')].map(li => li.textContent)" % body)
        assert lis[0].startswith("Made-up lemma: the made-up bound for n"), lis
        assert lis[1] == "Standing assumptions: the standing assumptions of the made-up setting", lis
        assert pg.ev("[...document.querySelectorAll('%s .decl-reading-rests li:first-child a')].map(a => a.getAttribute('href'))" % body) == ["#fx-lem-b"]
        assert pg.ev("document.querySelectorAll('%s .decl-reading-rests li:first-child span.m').length" % body) == 1, "a formula in a gives line is set in the maths face, as the text around it is"
        assert pg.ev("document.querySelectorAll('%s .decl-reading-rests li:first-child code').length" % body) == 1, "only the Lean name (in the Lean layer) is code"
        assert pg.ev("document.querySelectorAll('%s .decl-reading-rests li:nth-child(2) a').length" % body) == 0
        assert "a made-up result the statement uses" not in pg.ev("document.querySelector('%s').textContent" % body), "the text's own bullets are gone"
        assert pg.ev("document.querySelector('%s .decl-reading-rests li:first-child .lean-layer code').textContent" % body) == "Fx.lemB"
        assert pg.ev("getComputedStyle(document.querySelector('%s .decl-reading-rests li:first-child .lean-layer')).display" % body) == "none", "the Lean name of an entry is hidden by default"
        src = body + " .decl-reading-sources"
        assert pg.ev("getComputedStyle(document.querySelector('%s')).display" % src) == "none", "the Sources are hidden by default"
        assert pg.ev("document.querySelector('%s .decl-reading-sources-heading').textContent" % body) == "Sources"
        rows = pg.ev("[...document.querySelectorAll('%s li')].map(li => li.textContent)" % src)
        assert rows[0] == "a made-up helper bound Fx.helper src/Fx/Helper.lean:12", rows
        assert rows[2] == "src/Fx/File.lean:3-4", rows
        assert rows[3] == "a made-up library result, not opened", rows
        pg.ev("document.querySelector('.lean-toggle').click()")      # the open sheet covers the header at this size: press it from the page
        assert pg.ev("getComputedStyle(document.querySelector('%s')).display" % src) != "none"
        assert pg.ev("getComputedStyle(document.querySelector('%s .decl-reading-rests li:first-child .lean-layer')).display" % body) != "none"
        # the Sources are after the text and before the byline
        order = pg.ev("[...document.querySelector('%s').children].map(e => e.className)" % body)
        assert order == ["decl-reading-about", "decl-reading-text", "lean-layer decl-reading-sources", "decl-reading-rests-foot", "decl-reading-byline"], order      # the text, the Sources, the collapsed citation list at the foot, the byline
        no_console_errors_but_favicon(pg)
    finally:
        pg.close()
        S.stop()
    # no words: the sources sample, the reading as before
    S, pg = mf_open(b, engine, fix="sources", mutate=mutate)
    try:
        open_card_by_hash(pg, "fx-thm-a", "foo_bar")
        pg.page.click("#graph-sheet-body .decl-reading > .sheet-tool-main")
        pg.wait("document.querySelector('#graph-sheet-body .decl-reading-body') && !document.querySelector('#graph-sheet-body .decl-reading-body').hidden", 4000)
        assert pg.ev("document.querySelectorAll('#graph-sheet-body .decl-reading-rests, #graph-sheet-body .decl-reading-sources').length") == 0
        assert "Fx.helper" in pg.ev("document.querySelector('#graph-sheet-body .decl-reading-text').textContent"), "the text whole"
    finally:
        pg.close()
        S.stop()


def c_mf_mutants(b, S0, engine):
    """Page B mutants: the Lean layer shown without the control (css rule gone); the stored value trusted whatever it is; the label not swapped; the layer placed before our statement; the control drawn on a map without the
    words: each turns its case red (the unmutated cases are green first)."""
    css = "graph.css"
    cases = (
        ("layer not hidden", c_mf_control, {css: lambda t: t.replace(":root:not(.lean-shown) .lean-layer { display: none; }", "")}),
        ("any stored value trusted", c_mf_control, {"page/lean.js": lambda t: t.replace('getItem(LEAN_STORE_KEY) === "1"', 'getItem(LEAN_STORE_KEY) !== null')}),
        ("label not swapped", c_mf_control, {"page/lean.js": lambda t: t.replace("shown ? strings.lean_sources_hide : strings.lean_sources_show", "strings.lean_sources_show")}),
        ("control drawn without the words", c_mf_control, {"page/app.js": lambda t: t.replace("if (statementsOn(strings) && mathsWordsOn(strings)) leanCtl", "if (statementsOn(strings)) leanCtl")}),
        ("key sentences drawn without the words", c_mf_control, {"page/app.js": lambda t: t.replace("if (statementsOn(s) && mathsWordsOn(s)) for", "if (statementsOn(s)) for")}),
        ("tag drawn without the words", c_mf_number, {"page/data.js": lambda t: t.replace("if (!mathsWordsOn(strings) || typeof number", "if (typeof number")}),
        ("tag takes no kind word", c_mf_number, {"page/data.js": lambda t: t.replace("has(cardWords, kind) && has(strings, cardWords[kind]) ? strings[cardWords[kind]] :", "false ? 0 :")}),
        ("heading without the tag", c_mf_number, {"page/app.js": lambda t: t.replace('art = madeCard(m.title, el, tag === null ? "" : tag + " · ");', "art = madeCard(m.title);")}),
        ("unnamed box keeps its role line", c_mf_unnamed, {"page/face.js": lambda t: t.replace("if (d.unnamed === true) { /* no role line */ }\n    else if (tag !== null)", "if (false) { }\n    else if (tag !== null)").replace("const tag = d.unnamed === true ? null : numberTag(", "const tag = numberTag(")}),
        ("unnamed heading says the tag twice", c_mf_unnamed, {"page/app.js": lambda t: t.replace("const tag = m.unnamed === true ? null : numberTag(", "const tag = numberTag(")}),
        ("absent title accepted without a number", c_mf_unnamed, {"page/data.js": lambda t: t.replace("(has(c, \"number\") && mathsWordsOn(ctx.strings || {}))", "mathsWordsOn(ctx.strings || {})")}),
        ("rests list added but the section not replaced", c_mf_reading, {"page/statement.js": lambda t: t.replace("const split = rich && r.restsOn.length > 0 ? splitRestsSection(r.text, strings.reading_rests_on_heading) : null;", "const split = null;")}),
        ("citation list not collapsed", c_mf_reading, {"page/statement.js": lambda t: t.replace("  list.hidden = true;\n", "")}),
        ("citation list before the Sources", c_mf_reading, {"page/statement.js": lambda t: t.replace("    if (rich && r.sources.length > 0) bodyKids.push(sourcesBlock(r.sources, strings.reading_sources_heading, el, !!typeset));\n    if (rich && r.restsOn.length > 0) bodyKids.push(restsFoot(r.restsOn, strings.reading_rests_on_heading, el, !!typeset, signal));\n", "    if (rich && r.restsOn.length > 0) bodyKids.push(restsFoot(r.restsOn, strings.reading_rests_on_heading, el, !!typeset, signal));\n    if (rich && r.sources.length > 0) bodyKids.push(sourcesBlock(r.sources, strings.reading_sources_heading, el, !!typeset));\n")}),
        ("citation list toggle leaves aria-expanded alone", c_mf_reading, {"page/statement.js": lambda t: t.replace('    toggle.setAttribute("aria-expanded", show ? "true" : "false");\n', "")}),
        ("citation list toggle does nothing", c_mf_reading, {"page/statement.js": lambda t: t.replace("    list.hidden = !show;\n", "")}),
        ("sources outside the Lean layer", c_mf_reading, {"page/statement.js": lambda t: t.replace('class: "lean-layer decl-reading-sources"', 'class: "decl-reading-sources"')}),
        ("rests list without links", c_mf_reading, {"page/statement.js": lambda t: t.replace('typeof e.step === "string" ? el("a", { href: hashFor(e.step) }, [e.words]) : e.words', "e.words")}),
        ("a list entry's Lean name outside the layer", c_mf_reading, {"page/statement.js": lambda t: t.replace('el("span", { class: "lean-layer" }, [" ", el("code", {}, [e.name])])', 'el("span", {}, [" ", el("code", {}, [e.name])])')}),
        ("rests_on gives drawn as plain code, not the maths face", c_mf_reading, {"page/statement.js": lambda t: t.replace("...inlineNote(e.gives, el, typeset)]", "...inlineNote(e.gives, el, false)]")}),
        ("reading drawn rich without the words", c_mf_reading, {"page/statement.js": lambda t: t.replace("const rich = mathsWordsOn(strings) && ", "const rich = ")}),
        ("layer before our statement", c_mf_card, {"page/sheet.js": lambda t: t.replace("[...lead, ...tail, ...(layerKids.length", "[...tail, ...lead, ...(layerKids.length")}),
        ("lean statement behind its own button too", c_mf_card, {"page/statement.js": lambda t: t.replace("mathsFirst ? [leanBody] : [leanBtn, leanBody]", "[leanBtn, leanBody]")}),
    )
    for name, case, mut in cases:
        try:
            case(b, S0, engine, mutate=mut)
        except AssertionError:
            continue
        raise AssertionError("MUTANT SURVIVED: " + name)


MF_CASES = [
    ("page B: the one control (two labels, hidden by default, remembered, storage that throws, no button without the words)", c_mf_control),
    ("page B: the statement card leads with our statement; the Lean side is one layer; a statement with no math keeps today's card", c_mf_card),
    ("page B: the number tag on the face role line and in the card heading; none without the words", c_mf_number),
    ("page B: an unnamed statement: its tag is its title, once; refused without a number", c_mf_unnamed),
    ("page B: the reading: the text without its own rests section, the Sources, the collapsed citation list at the foot, the byline; none without the words", c_mf_reading),
    ("page B mutants: each of twenty-three breaks turns its case red", c_mf_mutants),
]

STMT_CASES = [
    ("stmt (a): the file's sheet says 'Open its statements', its button opens three boxes in source order with code titles; the foot reads '3 statements'", c_stmt_path_down),
    ("stmt (b): a statement card shows name, heading, doc-string, Lean button, uses, prompt in order; show/hide and aria-expanded; the variables note only where true", c_stmt_card_order),
    ("stmt (c): with clipboard permission the prompt is copied exactly and the copied line shows", c_stmt_copy_ok),
    ("stmt (d): a rejecting (or absent) clipboard shows the selected prompt text in a pre, with no console error", c_stmt_copy_fallback),
    ("stmt (e): the uses links open the statement or file; plain names are code; empty lists have 0 and no list; nothing is underlined", c_stmt_links),
    ("stmt (f): the key ends with the statements section", c_stmt_key),
    ("stmt (A3): without decl_reading_none the copy button stands alone in its block", c_stmt_reading_none_absent),
    ("reading: the block sits between the Lean statement and the uses lists, closed at the card's opening, label, headings and byline inside; none on a card without one", c_rd_block),
    ("sources: a reading that also carries sources and rests_on loads and looks exactly as the same tree without them (faces, the card closed and open)", c_sources_look_as_today),
    ("sources mutants: a source drawn in the reading block, a rests_on entry drawn in it: each turns the equality case red", c_sources_mutants),
    ("maths part 1: a tree with number, math, human, notation and a file summary loads and looks exactly as the same tree without them (faces, cards, Key)", c_maths_looks_as_today),
    ("maths part 1 mutants: the number drawn in the face, the file summary drawn on its card, the math text drawn on the card: each turns the equality case red", c_maths_mutants),
    ("cue: the tag on a box with a reading and the count line above it, at 390 x 844 and 360 x 640, nothing clipped, the title not pushed out, none without a reading", c_cue_faces),
    ("cue: the reading button of an open card is the filled main style, the Key ends with the cue sentence, a map without the cue words has none", c_cue_card_and_key),
    ("cue mutants: no tag, the tag before the foot, out of the flow, the tag word above too: each turns the cue case red", c_cue_mutants),
    ("reading mutants: open at the card's opening, the block after the uses lists, the byline first: each turns the reading case red", c_rd_mutants),
    ("stmt: a map with part of the statement words missing is the fallback", c_stmt_group_off_refused),
    ("stmt (F1): a statement card's doc-string source line reads 'Comment on this statement in ...', a file card's note keeps 'Opening note of ...'", c_stmt_note_source_words),
    ("stmt: a long unbroken short name in the card's title wraps inside the sheet at 390 x 844 and 360 x 640", c_stmt_long_title_wraps),
]


# ---- the tray (graph.css TRAY block, app.js keepVisible): the sheet takes its room out of the map; a bottom tray at 600 px and under, a right tray above ----
TRAY_JS = """(() => { const r = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
  const sh = document.getElementById('graph-sheet'), bd = getComputedStyle(document.body);
  return { sheet: sh.hidden ? null : r(sh), stage: r(document.getElementById('graph')), pr: parseFloat(bd.paddingRight), pb: parseFloat(bd.paddingBottom),
           vw: window.innerWidth, vh: window.innerHeight, docW: document.documentElement.scrollWidth }; })()"""


def tray_open(b, S, w, h, card="goal-chain"):
    pg = Pg(b, S.base + "graph/index.html", w, h, mobile=(w < 700)).settled()
    tap(pg, card)
    wait_sheet(pg, True)
    pg.page.wait_for_timeout(500)
    return pg


def c_tray_geometry(b, S, engine, mutate=None):
    """TRAY1: with a card open the sheet is a tray that takes its room OUT of the map. At 601 px and over: a right tray, the full height, 40 percent of the width clamped to 22..36 rem (352..576 px),
    the map to its left and never under it, no sideways scroll. At 600 px and under: a bottom tray, 45 percent of the window's height, the map above it. After Close the map has the whole window again."""
    for w, h in ((1280, 900), (900, 700), (601, 700), (1600, 900), (1000, 700)):
        pg = tray_open(b, S, w, h)
        try:
            g = pg.ev(TRAY_JS)
            sh = g["sheet"]
            want = min(max(0.4 * w, 352), 576)
            assert abs(sh["w"] - want) <= 1.5 and abs(sh["r"] - w) <= 1 and abs(sh["t"]) <= 1 and abs(sh["h"] - h) <= 1, ("a right tray, full height, 40% of the width in 22..36 rem", w, h, sh, want)
            assert g["stage"]["r"] <= sh["l"] + 1 and abs(g["pr"] - sh["w"]) <= 1.5 and g["docW"] <= w, ("the map is under the tray, or the page scrolls sideways", w, h, g)
            pg.page.keyboard.press("Escape"); wait_sheet(pg, False); pg.page.wait_for_timeout(200)
            g2 = pg.ev(TRAY_JS)
            assert g2["pr"] == 0 and abs(g2["stage"]["r"] - w) <= 1, ("after Close the map has the whole width again", w, h, g2)
            pg.csp_clean()
        finally:
            pg.close()
    for w, h in ((600, 800), (390, 844), (360, 640), (320, 568)):
        pg = tray_open(b, S, w, h)
        try:
            g = pg.ev(TRAY_JS)
            sh = g["sheet"]
            assert abs(sh["h"] - 0.45 * h) <= 1.5 and abs(sh["b"] - h) <= 1 and abs(sh["l"]) <= 1 and abs(sh["r"] - w) <= 1, ("a bottom tray, 45% of the height, the whole width", w, h, sh)
            assert g["stage"]["b"] <= sh["t"] + 1 and abs(g["pb"] - sh["h"]) <= 1.5 and g["pr"] == 0 and g["docW"] <= w, ("the map is under the tray, or the page scrolls sideways", w, h, g)
            pg.page.keyboard.press("Escape"); wait_sheet(pg, False); pg.page.wait_for_timeout(200)
            g2 = pg.ev(TRAY_JS)
            assert g2["pb"] == 0 and g2["stage"]["b"] >= g["stage"]["b"], ("after Close the map has the whole height again", w, h, g2)
            pg.csp_clean()
        finally:
            pg.close()


def c_tray_behaviour(b, S, engine, mutate=None):
    """TRAY2: the tray stays while the map is worked. A tap on empty map keeps the card (and the tray's size); a tap on another box switches the card; Escape and the Close button close it."""
    pg = tray_open(b, S, 1280, 900)
    try:
        first = shown_id(pg)
        assert first is not None
        before = pg.ev(TRAY_JS)
        assert tap_blank_map(pg), "no blank map to tap"
        pg.page.wait_for_timeout(400)
        assert sheet_open(pg) and shown_id(pg) == first, "a tap on empty map closed or changed the card"
        assert pg.ev(TRAY_JS)["sheet"] == before["sheet"], "a tap on empty map changed the tray"
        tap(pg, "inputs")
        pg.wait("document.getElementById('graph-sheet-body').querySelector('article') && document.getElementById('graph-sheet-body').querySelector('article').id !== %s" % json.dumps(first), 5000)
        assert sheet_open(pg), "a tap on another box closed the tray instead of switching the card"
        pg.page.keyboard.press("Escape"); wait_sheet(pg, False)
        tap(pg, "goal-chain"); wait_sheet(pg, True)
        pg.page.click("#graph-sheet-close"); wait_sheet(pg, False)
        assert pg.ev(TRAY_JS)["pr"] == 0
        pg.csp_clean()
    finally:
        pg.close()


def c_tray_keep_visible(b, S, engine, mutate=None):
    """TRAY3: the page asks the engine to keep the open card's box in view (handle.keepVisible). Real engine: a box the tray would cover is panned inside the shrunk map with its size unchanged (a pan, never a
    zoom), and a box that is already inside does not move. Double: the call is logged for the tapped id, once per open, and again when the window is resized."""
    if engine == "double":
        pg = tray_open(b, S, 390, 844)
        try:
            calls = lambda: [e for e in pg.ev("document.getElementById('graph').__log") if e[0] == "keepVisible"]
            assert calls() and calls()[-1][1] == shown_node_id(pg), ("keepVisible not called for the opened card", calls())
            n = len(calls())
            pg.page.set_viewport_size({"width": 360, "height": 640}); pg.page.wait_for_timeout(300)
            assert len(calls()) > n and calls()[-1][1] == shown_node_id(pg), ("a resize did not ask again", n, calls())
            pg.page.keyboard.press("Escape"); wait_sheet(pg, False); n2 = len(calls())
            pg.page.set_viewport_size({"width": 390, "height": 844}); pg.page.wait_for_timeout(300)
            assert len(calls()) == n2, "a resize with no card open asked the engine"
            pg.csp_clean()
        finally:
            pg.close()
        return
    S2, pg = fold_open(b, engine, 390, 844, live=True, fix="graphview", mutate=mutate)
    try:
        nodes = [x for x in pg.ev(FOLD_TAP_JS) if x["inside"] and x["visible"]]
        rect = lambda i: pg.ev("(() => { const b = document.querySelector('[data-node=\"%s\"]').getBoundingClientRect(); return { l: b.left, t: b.top, w: b.width, h: b.height, b: b.bottom }; })()" % i)
        low = max(nodes, key=lambda x: x["y"])
        r0 = rect(low["id"])
        assert r0["b"] > 0.55 * 844, ("the box is not under the tray before the card opens: the leg would prove nothing", r0)
        fold_tap(pg, low["x"], low["y"])
        wait_sheet(pg, True); pg.page.wait_for_timeout(1200)
        g, r1 = pg.ev(TRAY_JS), rect(low["id"])
        assert r1["b"] <= g["stage"]["b"] + 1 and r1["t"] >= g["stage"]["t"] - 1, ("the tapped box is not inside the shrunk map", low["id"], r0, r1, g["stage"])
        assert abs(r1["w"] - r0["w"]) <= 0.5 and abs(r1["h"] - r0["h"]) <= 0.5, ("the pan changed the box's size (a zoom)", r0, r1)
    finally:
        pg.close(); S2.stop()
    S2, pg = fold_open(b, engine, 390, 844, live=True, fix="graphview", mutate=mutate)
    try:
        # drag the map up so a box lies wholly above the tray (the tray's top is 55 percent of the height), then tap that box
        pg.page.mouse.move(195, 790); pg.page.mouse.down(); pg.page.mouse.move(195, 700, steps=8); pg.page.mouse.up(); pg.page.wait_for_timeout(600)
        nodes = [x for x in pg.ev(FOLD_TAP_JS) if x["inside"] and x["visible"]]
        assert nodes, "the drag left no box fully in the map"
        high = min(nodes, key=lambda x: x["y"])
        hb = pg.ev("document.querySelector('[data-node=\"%s\"]').getBoundingClientRect().bottom" % high["id"])
        assert hb <= 0.55 * 844 - 24, ("no box clear of the tray after the drag: the leg would prove nothing", high["id"], hb)
        r0 = pg.ev("(() => { const b = document.querySelector('[data-node=\"%s\"]').getBoundingClientRect(); return { l: b.left, t: b.top }; })()" % high["id"])
        fold_tap(pg, high["x"], high["y"])
        wait_sheet(pg, True); pg.page.wait_for_timeout(1200)
        r1 = pg.ev("(() => { const b = document.querySelector('[data-node=\"%s\"]').getBoundingClientRect(); return { l: b.left, t: b.top }; })()" % high["id"])
        assert abs(r1["l"] - r0["l"]) <= 0.5 and abs(r1["t"] - r0["t"]) <= 0.5, ("a box already inside moved", r0, r1)
        pg.csp_clean()
    finally:
        pg.close(); S2.stop()


def c_tray_mutants(b, S0, engine):
    """TRAY mutants: the bottom room not left, the right room not left, the breakpoint at 768, the tray's height 60 percent, the width cap 48 rem, a tap on empty map closing, no keepVisible after the
    select, no keepVisible on resize (the double only: it logs the call): each turns its case red. The target text of each occurs exactly once (or the mutant is refused, not a silent no-op)."""
    def once(a, z):
        def f(t):
            assert t.count(a) == 1, ("the mutant's target is not exactly once", a, t.count(a))
            return t.replace(a, z)
        return f
    css = "graph.css"
    rows = (
        ("no room left at the bottom", c_tray_geometry, {css: once("body:has(#graph-sheet:not([hidden])) { padding-bottom: var(--tray-h); }", "")}, ("double", "real")),
        ("no room left at the right", c_tray_geometry, {css: once("padding-bottom: 0; padding-right: var(--tray-w); }", "padding-bottom: 0; }")}, ("double", "real")),
        ("the breakpoint at 768", c_tray_geometry, {css: once("@media (min-width: 601px) {", "@media (min-width: 768px) {")}, ("double", "real")),
        ("the bottom tray 60 percent", c_tray_geometry, {css: once("--tray-h: 45dvh;", "--tray-h: 60dvh;")}, ("double", "real")),
        ("the width cap 48 rem", c_tray_geometry, {css: once("--tray-w: clamp(22rem, 40vw, 36rem);", "--tray-w: clamp(22rem, 40vw, 48rem);")}, ("double", "real")),
        ("a tap on empty map closes", c_tray_behaviour, {"page/app.js": once('routes["tap-outside"] = () => false;', 'routes["tap-outside"] = () => sheet.close();')}, ("double", "real")),
        ("no keepVisible after the select", c_tray_keep_visible, {"page/app.js": once("handle.select(id); handle.keepVisible(id); }", "handle.select(id); }")}, ("double", "real")),
        ("a blank tap takes a navigation ticket", lambda b_, S_, e_, mutate=None: c_nav_b1_b3(b_, S_, e_, "tap-outside"), {"page/app.js": once('routes["tap-outside"] = () => false;', 'routes["tap-outside"] = () => { nav++; return false; };')}, ("double", "real"), carry_notes),
        ("no keepVisible on resize", c_tray_keep_visible, {"page/app.js": once("if (id !== null && !dead) try { handle.keepVisible(id);", "if (false) try { handle.keepVisible(id);")}, ("double",)),
    )
    for name, fn, mut, engines, *edit in rows:
        if engine not in engines:
            continue
        root = tempfile.mkdtemp(prefix="pg-tray-mut-")
        assemble.assemble(root, engine, mutate=mut, **({"index_edit": edit[0]} if edit else {}))
        S = Served(root)
        try:
            try:
                fn(b, S, engine, mutate=mut)
            except AssertionError as e:
                assert "target is not exactly once" not in str(e), ("the mutant did not apply", name, e)
                continue
            raise AssertionError("MUTANT SURVIVED: " + name)
        finally:
            S.stop()


def shown_node_id(pg):
    """The data-node id of the box whose card is shown (the article's id is the card's, which can differ: read the sheet's own marker)."""
    return pg.ev("(() => { const s = document.getElementById('graph').__log.filter((e) => e[0] === 'select'); return s.length ? s[s.length - 1][1] : null; })()")


def main():
    only = None
    engines = ["double", "real"]
    argv = sys.argv[1:]
    if "--only" in argv:
        only = argv[argv.index("--only") + 1]
    if "--engine" in argv:
        e = argv[argv.index("--engine") + 1]
        engines = ["double", "real"] if e == "both" else [e]
    if "--check-browser-choice" in argv:
        return check_browser_choice()
    launch = browser_launch(os.environ, SHELL)
    if launch is None:
        print("no headless shell under ~/.cache/ms-playwright")
        return 2
    with sync_playwright() as p:
        br = p.chromium.launch(**launch)
        for eng in engines:
            root = tempfile.mkdtemp(prefix="pg-" + eng + "-")
            assemble.assemble(root, eng)
            S = Served(root)
            # The navigation-ticket cases hold a card's STEP FETCH, so they need a map whose open waits for one: a map that carries notes. The live
            # fixture with the two note words added is that map (no step carries a note; the live map itself opens at once, round 6).
            rootn = tempfile.mkdtemp(prefix="pg-nav-" + eng + "-")
            assemble.assemble(rootn, eng, index_edit=carry_notes)
            SN = Served(rootn)
            try:
                def run(name, fn, *a):
                    if only is None or only in name:
                        case(eng + ": " + name, fn, br, SN if name.startswith("nav ") else S, *a)
                run("first frame at 1024", c_first_frame, False)
                run("first frame at 390", c_first_frame, True)
                run("role-less step: no role element, title-only crumb; role shown when present", c_role_less)
                run("sheet: article moves in, details closed, comes home, List markup byte-equal", c_sheet_r2)
                run("About and Key sheets", c_about_key)
                run("EVERY close path honours a cancelling sheetclose (card); with none it closes", c_close_routes, eng, "card")
                run("EVERY close path honours a cancelling sheetclose (About root); with none it closes", c_close_routes, eng, "about")
                run("sheetcloserequest closes through the same function; comments-editing is full height", c_close_request)
                run("deep link to a depth-5 id", c_deep_link, eng)
                run("deep link ids refused visibly (R3)", c_deep_link_refused)
                run("fallback with scripts off", c_fallback, eng, None)
                run("fallback on a 404 step file", c_fallback_404)
                run("List link reaches list/", c_list_link)
                run("phone layout at 390: intro <= 200, targets >= 44, no h-scroll, sheet <= 85%", c_phone_layout)
                run("TRAY1: the tray takes its room out of the map: a right tray above 600 px (40 percent, 22..36 rem), a bottom tray at 600 and under (45 percent); Close gives the room back", c_tray_geometry, eng)
                run("TRAY2: a tap on empty map keeps the card, a tap on another box switches it, Escape and Close close it", c_tray_behaviour, eng)
                run("TRAY mutants: no room at the bottom or the right, breakpoint 768, 60 percent, a 48 rem cap, a blank tap closing, no keepVisible (after select; on resize): each turns its case red", c_tray_mutants, eng)
                run("TRAY3: keepVisible: the engine pans a covered box inside the smaller map without zooming and leaves an inside box alone; the double logs the call, again on resize", c_tray_keep_visible, eng)
                run("claim clamp: the six long claims clamp, the others do not", c_clamp)
                run("face text sizes: the title >= 15 px, every other face text >= 14 px (generated over every text node)", c_face_text_sizes, eng)
                run("one fixed closed size: a 50-character title (wide glyphs, then plain), role word and a two-digit parts count all fit, nothing clipped", c_face_fits_both, eng)
                run("the sheet's tools sit in the bar beside Close; the article is the body's one child and starts with its claim", c_tools_in_bar)
                run("the comment script's details.rc-section row is an ordinary closed 44 px sheet row and goes home", c_rc_section_row, eng)
                run("first fit at 390 x 844: title >= 15 px and other face text >= 14 px at the engine's camera scale, no allowance; nothing overlaps", c_first_fit_size, eng)
                run("the sheet status line is the data's words (states and proofs); the list's proof line is never read; the key shows kinds then states", c_status_from_data, eng)
                run("symbols.order sets the key's order", c_key_order, eng)
                run("module: P4 the live map's key rows are unchanged", c_key_real_rows, eng)
                run("module: F1/F2/F4 controls on the live map: ring gap, the parts foot, the breadcrumb with the open card", c_live_controls, eng)
                run("module: P1/P5/P7 the skeleton map (face classes, the card word as the one sheet line, the key has three kind rows and no states section)", c_skeleton_map, eng)
                run("98: the key's first child is the scope paragraph and its last section is the edge basis's line paragraph (text nodes; the page prints strings[words])", c_key_edge_basis, eng)
                run("98: with a states section too, the line section comes after it (P, H2, UL, P, H2, UL, H2, P)", c_key_edge_basis_after_states, eng)
                run("98: without edge_basis and key_scope_text nothing is drawn for them", c_key_absent_keys, eng)
                run("98: the live map's key DOM is byte-identical to the base head's", c_key_live_unchanged, eng)
                run("98: hostile key_scope_text and words value are text in the key", c_key_hostile, eng)
                run("v3: the live map passes createGraph no layout and no frameMin (zoom is {fitMin: 1}); main's options", c_v3_options_live, eng)
                run("v3: the skeleton passes layout column and zoom {fitMin: 1, frameMin: 1}; the engine gets the reduction's links only", c_v3_options_skeleton, eng)
                run("v3: a bad sibling_layout or open_scale_floor is the fallback; a floor above the engine's cap throws a TypeError at start and is the fallback too", c_v3_refusals, eng)
                run("98 r4: a floor below zoom.min or above the open cap is the fallback with bad-scale-floor recorded (the engine's rule, named); a floor of 1 boots", c_v3_floor_named, eng)
                run("98 r4: a valid floor beside another bad option is the engine's plain start failure, not bad-scale-floor", c_v3_floor_valid_other_bad, eng)
                run("module: A6 a backtick span in a title is a code element on the face (inside the clamp) and in the breadcrumb, no backtick shown", c_backtick_title, eng)
                run("module: P7 the sheet builds .sheet-status only for a non-empty status", c_sheet_status_level, eng)
                run("module: P6/F1 part, group and file told by bar position over s-none and s-census; swatches match; the selection ring gap is 3 px", c_look_override, eng)
                run("note: N12/N14/N2 the sheet shows the label, the source line and the rendered note in order; the first heading is kept; a card without a note shows none", c_note_sheet, eng)
                run("note: N9 a tap loads the step file and shows its note; the hostile note is visible text and only allowed elements", c_note_tap_and_hostile, eng)
                run("note: N13 a map lacking a note key is the page's failure when a note step opens; a template with markup is text", c_note_strings, eng)
                run("note: a failed step load on a tap leaves the open card untouched", c_note_load_failure, eng)
                run("note: N11 the live map's sheet carries no note", c_note_live_unchanged, eng)
                run("note: a sheet that throws after the step loaded is the fallback, with no unhandled rejection", c_note_open_throws, eng)
                run("note: L1/T4/T6 with the four maths-face strings: label, source, line, button, note in order; formulas in the maths face; the button toggles to the exact text and back; Escape closes", c_typeset_sheet, eng)
                run("note: T4 formula spans that would be markup are span.m text, no element comes of them", c_typeset_hostile, eng)
                run("note: the maths face sets scripts (sup, sub; no ^ or _ in a .m span; a refused span is code as typed; the exact view is byte-equal)", c_typeset_scripts, eng)
                run("note: T5 a map lacking any one of the four maths-face strings renders the note exactly as round 1", c_typeset_gate, eng)
                run("note: L2 a review {state: converter} changes nothing drawn", c_typeset_review, eng)
                run("K3: at 375 x 667 after Show all, the sheet's claim and bar are at reading size, not scaled with the map", c_sheet_text_unscaled, eng)
                run("R3a cue predicate: a clean gap and a head square alone are not a cue; a card or a stroke crossing the edge is", lambda b, S, *a: c_cue_predicate_control())
                for vw, vh in VIEWPORTS:
                    run("R3a first view at %dx%d: text at its size at the first fit (camera scale, no allowance), the top in view, a cue at the bottom edge" % (vw, vh), c_first_view, eng, vw, vh)
                if eng == "real":       # the double draws a plain flow and has no Show all
                    run("R3a Show all at 360x640 frames the whole top level", c_show_all_whole_top_level, eng)
                run("S5: the sheet hides the list's statement and roots-only lines, and the proof line unless there is no proof", c_sheet_duplicates, eng)
                run("S5: the fallback page keeps all three lines on every card", c_fallback_keeps_lines, eng)
                run("S5: with scripts off all three lines stay", c_scripts_off_keeps_lines)
                run("K1: a parts button follows the SHOWN card: B opened on the map leaves A's button alone and A's click opens A's parts", c_parts_button_follows_shown, eng)
                for mode in ("abort", 500, 404, "garbage", "invalid"):
                    run("K2 via an address, %s: transport is a notice (A stays open, B closed, retry works); 4xx a refused link; arrived data the fallback" % mode, c_load_failure_go, eng, mode)
                for mode in ("abort", 500, 404, "garbage", "invalid"):
                    run("K2 via the engine's open, %s: transport is a notice (B stays closed, tapped again it opens); arrived data the fallback" % mode, c_load_failure_engine, eng, mode)
                for which in ("unknown-code", "plain-error"):
                    run("K2: %s defaults to the fallback" % which, c_load_failure_unclassified, eng, which)
                run("after a fallback: a hash change, a premise link click and the keys move nothing", c_dead_after_fallback, eng)
                run("after a fallback: a step load that was in flight moves nothing when it resolves", c_dead_inflight, eng)
                run("a failed load (404) leaves the reader's open card open and shows the notice", c_failed_load_keeps_card)
                run("nav R1: tap A (slow, then 500) then tap B (fast): B's sheet is open, no notice, no fallback", c_nav_r1, eng)
                run("nav R2: tap A (slow) then Escape: when A resolves the sheet stays closed", c_nav_r2, eng, "escape")
                run("nav R2: tap A (slow) then the close button: when A resolves the sheet stays closed", c_nav_r2, eng, "button")
                run("nav R3: tap A (slow) then the toolbar key: the key panel is still the one shown", c_nav_r3, eng)
                run("nav R4: deep link #A (slow) then #B (fast): the page ends on B", c_nav_r4, eng)
                run("nav R5: card C open, tap A (slow), an in-sheet close request: the sheet stays closed", c_nav_r5, eng)
                run("nav R6 control: a single slow tap opens; a single 500 is the parts notice; a 4xx the refused-link notice", c_nav_r6, eng)
                run("nav B1: tap A (slow) then a tap on blank map: the blank tap changes nothing, A still opens", c_nav_b1_b3, eng, "tap-outside")
                run("nav B2: tap A (slow) then toolbar About: when A resolves About is still the one shown", c_nav_b1_b3, eng, "toolbar-about")
                run("nav B3: tap A (slow) then toolbar Show all: when A resolves no sheet opens", c_nav_b1_b3, eng, "toolbar-show-all")
                run("nav B4: open-parts on C (its children's load slow) then tap D: when C's load resolves D's sheet is untouched and the camera is not moved to C", c_nav_b4, eng)
                run("nav B4b: tap A (slow) then open-parts on the shown card: when A resolves the sheet stays closed", c_nav_b4b, eng)
                for mode in ("500", "garbage"):
                    run("nav B5: deep link whose reveal fails (%s, slow), the reader taps another card first: that card's sheet is open and no notice, no fallback when the failure arrives" % mode, c_nav_b5_b6, eng, mode, True)
                    run("nav B6 control: the same failing deep link with nothing after it (%s): the notice or the fallback, exactly as before" % mode, c_nav_b5_b6, eng, mode, False)
                run("nav B5b: open-parts whose load fails (slow), the reader taps another card first: that card's sheet is open and no notice when the failure arrives", c_nav_b5b_b6b, eng, True)
                run("nav B6b control: the same failing open-parts with nothing after it: the parts notice appears, as before", c_nav_b5b_b6b, eng, False)
                run("nav B7 control: the reader's own open of a node's parts that fails to load (slow, 500) is still the parts notice", c_nav_b7, eng)
                run("nav C1: a superseded open-parts is pending on one node, the reader's own open of an unrelated node fails to load: its parts notice appears; the superseded load's failure later says nothing", c_nav_c1, eng)
                run("round 6 C1: on the live map a tap whose step fetch FAILS (500) opens the sheet, no notice", c_live_open_fetch_fails, eng)
                run("round 6 C2: on the live map a tap whose step fetch never settles (held) has the sheet open before it settles", c_live_open_fetch_held, eng)
                run("round 6 C3: the 26 live sheet snapshots (23 by address, 3 by tap) equal what main's page drew", c_live_sheets_match_main, eng)
                run("round 7: a map with only ONE of note_label and note_source is refused at start: the fallback, bad-note-strings recorded, no card opens", c_note_one_key_refused, eng)
                for mw, mh, mm in MADE_VIEWS:
                    vw = " @%dx%d" % (mw, mh)
                    run("made B1: an empty card block: a deep link to a part, a group and a file opens the sheet, the title is the .claim, the note section shows for a file with a note" + vw, c_made_deep_link, eng, mw, mh, mm)
                    run("made B2: an empty card block: a tap on a drawn box opens the same card; the parts button on a part with children works" + vw, c_made_tap, eng, mw, mh, mm)
                    run("made B3: a made card's close leaves no trace; a reopen shows the same card, identical" + vw, c_made_close_reopen, eng, mw, mh, mm)
                    run("made B4: an unknown id is still link_refused and opens nothing" + vw, c_made_unknown, eng, mw, mh, mm)
                    run("made B5: a made card's sheet looks the same as a markup card's (claim, status and note placement)" + vw, c_made_looks_like_markup, eng, mw, mh, mm)
                    run("made B6: a page with an article shows it, byte for byte as today; a made card only for an id it has none for" + vw, c_made_markup_wins, eng, mw, mh, mm)
                for sname, sfn in STMT_CASES:
                    run(sname, sfn, eng)
                for mname, mfn in MF_CASES:
                    run(mname, mfn, eng)
                run(GV_CASES[0][0], GV_CASES[0][1], eng)
                for fname, ffn in FOLD_CASES:
                    run(fname, ffn, eng)
                for rname, rfn in R14_CASES:
                    run(rname, rfn, eng)
                if eng == "real":
                    for gname, gfn in GV_CASES[1:]:
                        run(gname, gfn, eng)
                    run("REAL: a drag opens no sheet, a short click does", c_real_drag)
                    run("REAL: first frame at 390: the top steps only, inside the stage, text >= 15 px", c_real_first_frame_390)
                    run("REAL: pinch semantic-opens a step and loads its step file; no sheet", c_real_pinch)
            finally:
                S.stop()
                SN.stop()
        if only is None or "open-parts" in only:
            case("open-parts: a rejecting open() is a fallback, not an unhandled rejection", c_open_parts_rejects, br)
        if only is None or "hostile" in only or "mutant" in only:
            case("hostile: 6 payloads x title, role, runtime words, key, crumb, status", c_hostile, br)
            case("hostile: kind and state payloads are refusals", c_hostile_kind_state, br)
            case("R7 MUTANT (innerHTML text path) turns the hostile cells red", c_mutant, br)
            case("cue MUTANT: a predicate that lets a head square count is caught by the negative control", c_cue_mutant, br)
            case("cue MUTANT: the exception list emptied turns 360x640 red; a listed viewport that has a cue turns red", c_exception_list_mutant, br)
            case("first-view MUTANT: without zoom.fitMin the strict small-viewport cases go red (camera and rendered measures)", c_first_view_mutant, br)
            case("face MUTANT: a fixed closed height 30 px shorter turns the fit case red", c_face_mutant, br)
            case("sheet MUTANTS: each plausible-wrong sheet turns its case red; the first-frame case stays green", c_sheet_mutants, br)
        if only is None or "markers" in only:
            case("markers: every runtime word on the page comes from index.json strings", c_hidden_strings_are_text, br)
        br.close()
    bad = [r for r in RESULTS if not r[1]]
    print("\n%d cases, %d passed, %d failed" % (len(RESULTS), len(RESULTS) - len(bad), len(bad)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
