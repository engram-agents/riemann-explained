// Contract cells for the script move (move-scripts.mjs) and the whole build (build_beta.py).
// The real input folder is not in the repository, so the build cells make a tiny input folder with the same
// shape (the replacements build_beta.py asserts on). Needs python3.
// Run: node --test "tools/galaxy/test/*.test.mjs"
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { moveInlineScripts } from "../move-scripts.mjs";
import { checkFolder, readFolder } from "../check-reader-gates.mjs";
import { makePub } from "./fixtures/make-pub.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const page = (body) => `<!doctype html>\n<html lang="en"><head><meta charset="utf-8">\n<script src="loader.js"></script>\n</head><body>\n${body}\n</body></html>\n`;

// ---------------------------------------------------------------- the script move

test("move: classic bodies go to numbered files, same position, plain src, body unchanged", () => {
  const a = '\n"use strict";\nvar a = "x</p>";\n';
  const b = "var b = 2; // last";
  const r = moveInlineScripts(page(`<p>one</p><script>${a}</script><p>two</p><script>${b}</script>`), "index");
  assert.equal(r.html, page('<p>one</p><script src="index.script-1.js"></script><p>two</p><script src="index.script-2.js"></script>'));
  assert.deepEqual(r.files, [{ name: "index.script-1.js", content: a }, { name: "index.script-2.js", content: b }]);
});

test("move: a module body becomes a deferred classic script in a strict function", () => {
  const body = "\nconst x = 1;\nfunction f() { return this; }\nglobalThis.seen = [f() === undefined, this === undefined, typeof x];\n// end";
  const r = moveInlineScripts(page(`<script type="module">${body}</script>`), "read");
  assert.ok(r.html.includes('<script src="read.script-1.js" defer></script>'), r.html);
  assert.equal(r.files[0].content, `(function(){"use strict";\n${body}\n})();\n`);
  const ctx = vm.createContext({});
  vm.runInContext(r.files[0].content, ctx);
  assert.equal(JSON.stringify(ctx.seen), '[true,true,"number"]');
  assert.equal(vm.runInContext("typeof f", ctx), "undefined", "module declarations must stay private");
});

test("move: a module body with top-level await gets an async wrapper, same strictness and scope", async () => {
  const body = "const v = await Promise.resolve(3);\nglobalThis.seen = [v, this === undefined];";
  const r = moveInlineScripts(page(`<script type="module">${body}</script>`), "home");
  assert.equal(r.files[0].content, `(async function(){"use strict";\n${body}\n})();\n`);
  assert.deepEqual(r.files[0].topLevelAwait, undefined);
  const ctx = vm.createContext({});
  await vm.runInContext(r.files[0].content, ctx);
  assert.equal(JSON.stringify(ctx.seen), "[3,true]");
  assert.equal(vm.runInContext("typeof v", ctx), "undefined");
});

test("move: await inside an async function does not make the wrapper async", () => {
  const r = moveInlineScripts(page('<script type="module">async function g() { await 1; }</script>'), "read");
  assert.ok(r.files[0].content.startsWith('(function(){"use strict";\n'));
});

test("move: src scripts are left as they are", () => {
  const html = page('<script src="rests.js"></script>');
  const r = moveInlineScripts(html, "read");
  assert.equal(r.html, html);
  assert.deepEqual(r.files, []);
});

for (const [label, body] of [
  ["import declaration", '<script type="module">import a from "./a.js";</script>'],
  ["export declaration", '<script type="module">export const a = 1;</script>'],
  ["import.meta", '<script type="module">const a = import.meta.url;</script>'],
  ["document.currentScript", '<script type="module">document.currentScript;</script>'],
  ["document.currentScript in a classic body", "<script>document.currentScript;</script>"],
  ["top-level arguments in a module", '<script type="module">const a = arguments;</script>'],
  ["a module that does not parse", '<script type="module">const = 1;</script>'],
  ["a classic body that does not parse", "<script>await 1; import x from 'y';</script>"],
  ["type=text/javascript", '<script type="text/javascript">var a;</script>'],
  ["type=importmap", '<script type="importmap">{}</script>'],
  ["JSON data block", '<script type="application/json">{}</script>'],
  ["extra attribute on a classic body", "<script async>var a;</script>"],
  ["extra attribute on a module body", '<script type="module" async>var a;</script>'],
  ["src with a body", '<script src="loader.js">var a;</script>'],
  ["src with another attribute", '<script src="loader.js" async></script>'],
  ["external module", '<script type="module" src="a.js"></script>'],
  ["empty inline script", "<script></script>"],
  ["absolute src", '<script src="https://evil.example/a.js"></script>'],
  ["script inside a template", "<template><script>var a;</script></template>"],
  ["script inside svg", "<svg><script>var a;</script></svg>"],
  ["unclosed script", "<script>var a;"],
  ["event handler attribute", '<button onclick="go()">x</button>'],
  ["javascript: URL", '<a href="JavaScript:go()">x</a>'],
]) {
  test(`move refuses: ${label}`, () => assert.throws(() => moveInlineScripts(page(body), "read"), /move-scripts:/));
}

test("move: an uppercase SCRIPT tag is found and moved, not left inline", () => {
  const r = moveInlineScripts(page("<SCRIPT>var a;</SCRIPT >"), "index");
  assert.equal(r.html, page('<script src="index.script-1.js"></script>'));
  assert.equal(r.files.length, 1);
});

// ---------------------------------------------------------------- the whole build, on a tiny input folder

const build = (pub, out) => spawnSync("python3", ["-I", join(HERE, "..", "build_beta.py"), pub, out], { encoding: "utf8" });
function scratch(t) {
  const d = mkdtempSync(join(tmpdir(), "galaxy-build-"));
  t.after(() => rmSync(d, { recursive: true, force: true }));
  return d;
}

test("build: takes only <pub> <out>; output has moved scripts and a zip pair, passes the gates, and is identical twice", (t) => {
  const d = scratch(t);
  makePub(join(d, "pub"));
  for (const out of ["one", "two"]) {
    const r = build(join(d, "pub"), join(d, out));
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(checkFolder(join(d, out)).violations.length, 0);
  }
  const a = readFolder(join(d, "one")).files, b = readFolder(join(d, "two")).files;
  assert.deepEqual([...a.keys()].sort(), [...b.keys()].sort());
  for (const [n, bytes] of a) assert.ok(bytes.equals(b.get(n)), n);
  for (const n of ["index.script-1.js", "home.script-1.js", "read.script-1.js", "read.script-2.js", "riemann-proof-reader-beta-0.zip", "riemann-proof-reader-beta-0.zip.sha256"]) assert.ok(a.has(n), n);
  assert.equal(a.get("data/edges/header.json.js").toString(), '__atlasData("edges/header.json", {"block": 256,"note": "a b","files": [1]});\n');
});

// The readings' source (website PR 126): refresh.py records the riemann commit and folder in riemann-source.json; build_beta.py checks that they stand in the served pages once each.
const SHA = "0123456789abcdef0123456789abcdef01234567";
function pubWithCommit(t, record) {
  const d = scratch(t);
  makePub(join(d, "pub"));
  const p = join(d, "pub", "read.html");
  writeFileSync(p, readFileSync(p, "utf8").replace("\nconst ASK =", `\nconst RCOMMIT = "${SHA}", RFOLDER = "readings/en/layered";\nconst ASK =`));
  if (record) writeFileSync(join(d, "pub", "riemann-source.json"), JSON.stringify(record));
  return d;
}

test("build, readings source: a record that matches the page passes; the commit stands in the served pages once", (t) => {
  const d = pubWithCommit(t, { commit: SHA, folder: "readings/en/layered" });
  const r = build(join(d, "pub"), join(d, "out"));
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(readFileSync(join(d, "out", "read.script-1.js"), "utf8").split(SHA).length - 1 + readFileSync(join(d, "out", "read.script-2.js"), "utf8").split(SHA).length - 1, 1);
});

test("build, readings source: a record whose commit is not in the served pages fails the build", (t) => {
  const d = pubWithCommit(t, { commit: "0".repeat(40), folder: "readings/en/layered" });
  const r = build(join(d, "pub"), join(d, "out"));
  assert.notEqual(r.status, 0, r.stdout);
  assert.match(r.stderr, /the readings' commit 0{40} is not in the served pages exactly once/);
});

test("build, readings source: pages that hold a readings commit but have no record fail the build", (t) => {
  const d = pubWithCommit(t, null);
  const r = build(join(d, "pub"), join(d, "out"));
  assert.notEqual(r.status, 0, r.stdout);
  assert.match(r.stderr, /holds a readings commit but .*riemann-source\.json is missing/);
});

test("build, readings source: a placeholder left in a page fails the build", (t) => {
  const d = scratch(t);
  makePub(join(d, "pub"));
  const p = join(d, "pub", "read.html");
  writeFileSync(p, readFileSync(p, "utf8").replace("\nconst ASK =", '\nconst RCOMMIT = "__RCOMMIT__", RFOLDER = "__RFOLDER__";\nconst ASK ='));
  const r = build(join(d, "pub"), join(d, "out"));
  assert.notEqual(r.status, 0, r.stdout);
  assert.match(r.stderr, /a placeholder of the readings' source is left in a served page/);
});

test("build: a gate violation in the input fails the build", (t) => {
  const d = scratch(t);
  makePub(join(d, "pub"));
  writeFileSync(join(d, "pub", "rests.js"), 'new WebSocket("a");\n');
  const r = build(join(d, "pub"), join(d, "out"));
  assert.notEqual(r.status, 0, r.stdout);
  assert.match(r.stderr, /gate 3 \[banned-api\] rests\.js/);
});

test("build: a pinned case that is gone from the input fails the build", (t) => {
  const d = scratch(t);
  makePub(join(d, "pub"));
  const p = join(d, "pub", "read.html");
  writeFileSync(p, readFileSync(p, "utf8").replace("fetch(p)", 'fetch("a.json")'));
  const r = build(join(d, "pub"), join(d, "out"));
  assert.notEqual(r.status, 0, r.stdout);
  assert.match(r.stderr, /gate pins \[unused-pin\] read\.script-2\.js/);
});

test("build: a script shape it does not know fails the build", (t) => {
  const d = scratch(t);
  makePub(join(d, "pub"));
  const p = join(d, "pub", "read.html");
  writeFileSync(p, readFileSync(p, "utf8").replace("</body>", "<script async>var a;</script></body>"));
  const r = build(join(d, "pub"), join(d, "out"));
  assert.notEqual(r.status, 0, r.stdout);
  assert.match(r.stderr, /move-scripts:/);
});

test("build: refuses an out folder that holds the input folder, and deletes nothing", (t) => {
  const d = scratch(t);
  makePub(join(d, "pub"));
  const r = build(join(d, "pub"), d);
  assert.notEqual(r.status, 0, r.stdout);
  assert.ok(readFileSync(join(d, "pub", "sky.html")).length > 0);
});
