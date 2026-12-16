// Cells for the download zip's size on the reader's Home page (website item 1b; the way ruled by Ariadne, 2026-12-07).
// Home is itself inside the zip, so the size it states is a fixed point that build_beta.py checks (zipsize.py): zip,
// write the size, zip again, and refuse if the figure moved. MB means 10^6 bytes, a whole number rounded half up,
// written "about N MB". Needs python3; the build cell also needs node's dev dependencies, as build.test.mjs does.
// Run: node --test "tools/galaxy/test/*.test.mjs"
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { makePub } from "./fixtures/make-pub.mjs";
import { ZIP_NAME, SHA_NAME } from "../zip.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const mb = (bytes) => Math.floor((bytes + 500000) / 1000000);
// any size figure (kB to TB, binary or decimal, in letters or words, any case), so a stale one left anywhere is counted
const FIGURE = /\b\d+(?:[.,]\d+)?\s*(?:[KMGT]i?B|(?:kilo|mega|giga)bytes?)\b/gi;

function scratch(t) {
  const d = mkdtempSync(join(tmpdir(), "galaxy-zipsize-"));
  t.after(() => rmSync(d, { recursive: true, force: true }));
  return d;
}

test("zip size: the figure count sees a size however it is written", () => {
  for (const t of ["about 11 MB", "7MB", "10.5 MiB", "11 megabytes", "900 KB", "3 GB", "12 mb"]) assert.equal((t.match(FIGURE) || []).length, 1, t);
  assert.equal(("23,832 results, 7 proofs, commit 72fead10".match(FIGURE) || []).length, 0);
});

// zipsize.fill, run on a folder whose "zip" is a plain file of a chosen size; zip_again sets the second size.
function fill(t, { first, second, home }) {
  const d = scratch(t);
  const py = [
    "import os, sys; sys.path.insert(0, sys.argv[1]); import zipsize",
    "d = sys.argv[2]; open(os.path.join(d, 'home.html'), 'w').write(sys.argv[3])",
    "open(os.path.join(d, 'z.zip'), 'wb').write(b'x' * int(sys.argv[4]))",
    "again = lambda: open(os.path.join(d, 'z.zip'), 'wb').write(b'x' * int(sys.argv[5]))",
    "try:\n  print('figure', zipsize.fill(d, again, 'z.zip')); print(open(os.path.join(d, 'home.html')).read())\nexcept zipsize.Refused as e:\n  print('refused', e)",
  ].join("\n");
  const r = spawnSync("python3", ["-I", "-B", "-c", py, join(HERE, ".."), d, home, String(first), String(second)], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}

test("zip size: fill writes the rounded figure in place of the mark when the second zip rounds the same", (t) => {
  const out = fill(t, { first: 10516241, second: 10516231, home: "<p>(about __ZIPMB__ MB zip)</p>" });
  assert.equal(out, "figure 11\n<p>(about 11 MB zip)</p>\n");
});

test("zip size: rounding is half up at 10^6 bytes", (t) => {
  assert.equal(fill(t, { first: 10499999, second: 10499999, home: "__ZIPMB__" }).split("\n")[0], "figure 10");
  assert.equal(fill(t, { first: 10500000, second: 10500000, home: "__ZIPMB__" }).split("\n")[0], "figure 11");
});

test("zip size: on a boundary, where the figure would move, fill refuses and names both sizes", (t) => {
  const out = fill(t, { first: 10500003, second: 10499996, home: "__ZIPMB__" });
  assert.match(out, /^refused /);
  assert.ok(out.includes("10500003") && out.includes("10499996"), out);
});

test("zip size: a Home with the mark missing or twice is refused", (t) => {
  assert.match(fill(t, { first: 1, second: 1, home: "<p>7 MB</p>" }), /^refused .*0 times/);
  assert.match(fill(t, { first: 1, second: 1, home: "__ZIPMB____ZIPMB__" }), /^refused .*2 times/);
});

test("zip size: a whole build states its own zip's size, and the .sha256 matches the zip after the second pass", (t) => {
  const d = scratch(t);
  makePub(join(d, "pub"));
  const r = spawnSync("python3", ["-I", join(HERE, "..", "build_beta.py"), join(d, "pub"), join(d, "out")], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const out = join(d, "out"), zip = readFileSync(join(out, ZIP_NAME));
  const home = readFileSync(join(out, "home.html"), "utf8");
  assert.deepEqual(home.match(FIGURE) || [], [`${mb(zip.length)} MB`]);
  assert.equal(readFileSync(join(out, SHA_NAME), "utf8"), `${createHash("sha256").update(zip).digest("hex")}  ${ZIP_NAME}\n`);
});
