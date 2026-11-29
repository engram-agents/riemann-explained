#!/usr/bin/env python3
"""Serve the repository root on 127.0.0.1, open the privatenotes browser harness in a real browser, wait for its POST /report, print the result.

Test-only; never shipped. Local only: it binds 127.0.0.1 and exits after one report (or the timeout).

  python3 viewer/graph/page/test/privatenotes_browser_run.py [--app Safari|"Google Chrome"|...] [--timeout 60]

--app is passed to macOS `open -a`. Without it the URL is only printed (open it yourself). Exit 0 only if every cell passed.
"""
import argparse, http.server, json, os, subprocess, sys, threading

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
PAGE = "/viewer/graph/page/test/privatenotes_browser.html"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--app")
    ap.add_argument("--timeout", type=int, default=60)
    ap.add_argument("--port", type=int, default=0)
    a = ap.parse_args()
    got = {}
    done = threading.Event()

    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kw):
            super().__init__(*args, directory=ROOT, **kw)

        def log_message(self, *args):
            pass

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
    url = "http://127.0.0.1:%d%s" % (port, PAGE)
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
    print("passed %d of %d" % (r["passed"], r["total"]))
    return 0 if r["passed"] == r["total"] else 1


if __name__ == "__main__":
    sys.exit(main())
