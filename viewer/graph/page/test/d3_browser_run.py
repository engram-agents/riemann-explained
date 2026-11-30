#!/usr/bin/env python3
"""Real-browser guard for the "private notes on a star's page" behaviour of the Riemann reader beta (the D3 notes guard).

Test-only; never shipped. Local only: it binds 127.0.0.1 and exits after one report (or the timeout).

WHAT IT GUARDS: a star's page shows that star's own notes in its slots and never the all-notes count (Ariadne's
design: the whole list lives on Home). The harness runs the shipped read.html (control, must pass) and two mutants
this runner builds from it, and checks each mutant is caught by the sub-check it should break:
  M1 desk card unhidden on a star's page      (must fail a and b, leave c)
  M2 slot filled from the first stored note   (must fail c, leave a and b)
WHY NOTE B IS WRITTEN FIRST: with note A written first, a notesFor that returns the first stored note would still
show A and the cell would pass (verified), so B (on s2) is stored before A (on s5000).
WHY THE PAGE IS LOADED FRESH BEFORE d3cell: a slot left open by d3setup is closed by the cell's click on the Note
button, a false red.
CHROME ONLY, and it needs a real visible browser window (the cell reads visibility through offsetParent); there is
no headless mode here.

  python3 viewer/graph/page/test/d3_browser_run.py --site DIR [--app "Google Chrome"] [--timeout 90] [--port 0]

DIR holds the reader page read.html (the downloadable beta; not in this repo). Exit 2 if DIR/read.html is missing.
It serves DIR plus /d3_harness.html and /d3cell.js from this folder; /read_m1.html and /read_m2.html are read.html
with ONE exact string replaced. The target is searched in read.html and in every same-origin file it loads by
<script src> or <link href> (relative or root-relative, no scheme/host, no '..'), and must occur exactly once in all of
them together; if it lives in a companion file, the mutant page points at a mutant-only copy (/__m1/... or /__m2/...)
and every other file stays shared. Otherwise HTTP 500 naming the mutant and the per-file counts, and the run then fails. --app is passed to macOS `open -a`; without it the URL is only printed. Exit 0 only if every cell passed.
"""
import argparse, http.server, json, os, re, subprocess, sys, threading

EXPECTED_CELLS = 6
HERE = os.path.dirname(os.path.abspath(__file__))

M1_OLD = "body.one details.desk { display:none; }"
M1_NEW = "body.one details.desk { display:block; }"
M2_OLD = ('const notesFor = (s, key) => placed.placed.filter((p) => p.statement === s && !p.mark && '
          '(key === null ? p.slot.kind === "statement" : p.slot.kind === "step" && p.slot.key === key)).map((p) => p.note);')
M2_NEW = "const notesFor = (s, key) => placed.placed.slice(0, 1).map((p) => p.note);"
MUTANTS = {"/read_m1.html": ("M1", M1_OLD, M1_NEW), "/read_m2.html": ("M2", M2_OLD, M2_NEW)}
FILE_PREFIX = {"M1": "/__m1/", "M2": "/__m2/"}  # mutant-only paths for a mutated companion file
# <script src="..."> and <link ... href="..."> attributes of read.html (the only files a target may live in)
REF_RE = re.compile(r"""(<script\b[^>]*?\bsrc\s*=\s*|<link\b[^>]*?\bhref\s*=\s*)(["'])([^"']*)\2""", re.I)
SCHEME_RE = re.compile(r"^([a-zA-Z][a-zA-Z0-9+.\-]*:|//)")


def resolve_ref(site, ref):
    """A src/href value -> site-relative posix path of an existing file inside site, else None.
    Same-origin relative or root-relative only: schemes, hosts, '..' escapes and non-files are ignored (never followed)."""
    ref = ref.strip().split("#", 1)[0].split("?", 1)[0]
    if not ref or SCHEME_RE.match(ref):
        return None
    parts = [x for x in ref.lstrip("/").split("/") if x not in ("", ".")]
    if not parts or ".." in parts or "\\" in ref:
        return None
    full = os.path.join(site, *parts)
    if not os.path.isfile(full):
        return None
    return "/".join(parts)


def read_text(site, rel):
    with open(os.path.join(site, *rel.split("/")), encoding="utf-8") as fh:
        return fh.read()


def referenced_files(site, html):
    seen = []
    for m in REF_RE.finditer(html):
        rel = resolve_ref(site, m.group(3))
        if rel is not None and rel != "read.html" and rel not in seen:
            seen.append(rel)
    return seen


def build_mutant(site, name, old, new):
    """Return (ok, text_or_message, mutated_rel). Target must occur exactly once across read.html and the
    same-origin files it loads. mutated_rel is None when the target is in read.html itself."""
    html = read_text(site, "read.html")
    counts = {"read.html": html.count(old)}
    texts = {}
    for rel in referenced_files(site, html):
        try:
            texts[rel] = read_text(site, rel)
        except (OSError, UnicodeDecodeError):
            continue  # a binary or unreadable companion file cannot hold the target
        counts[rel] = texts[rel].count(old)
    total = sum(counts.values())
    if total != 1:
        per = ", ".join("%s: %d" % (k, v) for k, v in sorted(counts.items()))
        return (False, "mutant %s failed to build: target string found %d times in total, need exactly 1 (%s)" % (name, total, per), None)
    hit = [k for k, v in counts.items() if v == 1][0]
    if hit == "read.html":
        return (True, html.replace(old, new), None)
    mpath = FILE_PREFIX[name] + hit

    def swap(m):
        rel = resolve_ref(site, m.group(3))
        if rel != hit:
            return m.group(0)
        return m.group(1) + m.group(2) + mpath + m.group(2)
    return (True, REF_RE.sub(swap, html), hit)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--site", required=True)
    ap.add_argument("--app")
    ap.add_argument("--timeout", type=int, default=90)
    ap.add_argument("--port", type=int, default=0)
    a = ap.parse_args()
    site = os.path.abspath(a.site)
    read_path = os.path.join(site, "read.html")
    if not os.path.isfile(read_path):
        print("no read.html in %s" % site)
        return 2
    got = {}
    build_failures = []
    done = threading.Event()

    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kw):
            super().__init__(*args, directory=site, **kw)

        def log_message(self, *args):
            pass

        def _send(self, code, ctype, body):
            data = body.encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            p = self.path.split("?", 1)[0].split("#", 1)[0]
            if p in ("/d3_harness.html", "/d3cell.js"):
                ctype = "text/html; charset=utf-8" if p.endswith(".html") else "text/javascript; charset=utf-8"
                with open(os.path.join(HERE, p[1:]), encoding="utf-8") as fh:
                    self._send(200, ctype, fh.read())
                return
            if p in MUTANTS:
                name, old, new = MUTANTS[p]
                ok, text, _hit = build_mutant(site, name, old, new)
                if not ok:
                    build_failures.append(text)
                    self._send(500, "text/plain; charset=utf-8", text + "\n")
                    return
                self._send(200, "text/html; charset=utf-8", text)
                return
            for name, old, new in MUTANTS.values():
                if p.startswith(FILE_PREFIX[name]):
                    rel = p[len(FILE_PREFIX[name]):]
                    ok, text, hit = build_mutant(site, name, old, new)
                    if not ok:
                        build_failures.append(text)
                        self._send(500, "text/plain; charset=utf-8", text + "\n")
                    elif hit is None or rel != hit:
                        self.send_error(404)
                    else:
                        src = read_text(site, hit)
                        ctype = "text/css; charset=utf-8" if hit.endswith(".css") else "text/javascript; charset=utf-8"
                        self._send(200, ctype, src.replace(old, new))
                    return
            super().do_GET()

        def do_POST(self):
            if self.path != "/report":
                self.send_error(404)
                return
            n = int(self.headers.get("content-length", "0"))
            got["body"] = self.rfile.read(n).decode("utf-8")
            self.send_response(204)
            self.end_headers()
            done.set()

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", a.port), H)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = "http://127.0.0.1:%d/d3_harness.html" % port
    print("harness:", url, flush=True)
    if a.app:
        subprocess.run(["open", "-a", a.app, url], check=True)
    if not done.wait(a.timeout):
        print("no report within %d s" % a.timeout)
        srv.shutdown()
        return 2
    srv.shutdown()
    r = json.loads(got["body"])
    print(r["agent"])
    for c in r["cells"]:
        print(("PASS " if c["ok"] else "FAIL ") + c["name"] + ("" if c["ok"] else "\n     " + str(c.get("error"))))
        if c["ok"] and c.get("detail"):
            print("     detail:", json.dumps(c["detail"]))
    cells = r["cells"]
    ok_n = sum(1 for c in cells if c.get("ok") is True)
    print("passed %d of %d" % (ok_n, len(cells)))
    for m in build_failures:
        print("FAIL " + m)
    if len(cells) != EXPECTED_CELLS:
        print("FAIL expected %d cells, got %d" % (EXPECTED_CELLS, len(cells)))
    return 0 if len(cells) == EXPECTED_CELLS and ok_n == len(cells) and not build_failures else 1


if __name__ == "__main__":
    sys.exit(main())
