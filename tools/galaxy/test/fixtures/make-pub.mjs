// A tiny reader input folder with the shape build_beta.py asserts on (the real one is not in the repository).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const nav = (home, sky) => `<nav><a href="index.html"${home}>Home</a><a href="sky.html"${sky}>Sky</a></nav>`;
export function makePub(dir) {
  const w = (n, s) => { mkdirSync(dirname(join(dir, n)), { recursive: true }); writeFileSync(join(dir, n), s); };
  const five = ["Edges.base + name", 'Edges.base + name + ".b64.txt"', "reg", 'Edges.base + "header.json"', "q"].map((p) => `await fetch(${p});`).join("\n");
  w("sky.html", `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"></head><body>\n<nav class="atlaspill" aria-label="Views"><a href="index.html">Home</a><a href="read.html">Readings</a><a href="#s0">Final theorem</a></nav>\n<script>\n"use strict";\nconst FEEDBACK_BASE = "https://github.com/engram-agents/riemann-explained/issues/new";\nconst FEEDBACK_SITE = "https://engram-agents.org";\nconst FEEDBACK_MAIL = "mailto:";\n(async () => {\n${five}\n})(); // sky.html#s<index>\n</script>\n</body></html>\n`);
  w("index.html", `${nav(' aria-current="page"', "")}\n<p>Download this reader (about __ZIPMB__ MB zip).</p>\n<script type="module">\nconst FEEDBACK_BASE = "https://github.com/engram-agents/riemann-explained/issues/new";\nconst FEEDBACK_READING_BASE = "https://github.com/engram-agents/riemann-readings/issues/new";\nconst FEEDBACK_SITE = "https://engram-agents.org";\nconst FEEDBACK_MAIL = "mailto:";\nconst get = async (f) => { const r = await fetch(f); return r; };\nawait get("meta.json");\n</script>\n`);
  w("read.html", `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"></head><body>\n<a href="index.html">Home</a>\n<button class="mk lean" data-p="p0">Lean</button><button class="mk ai" data-p="p1">AI</button><button class="mk lean" data-p="p2">Lean</button>\n<template id="p0" data-kind="lean" data-title="The Lean text"><pre class="lean">a &lt; b</pre></template><template id="p1" data-kind="ai" data-title="An AI agent&#x27;s comment"><p>see <span class="where">home</span></p></template><template id="p2" data-kind="lean" data-title="The Lean text"><pre class="lean">a &lt; b</pre></template>\n<script src="rests.js"></script>\n<script>var go = (i) => "sky.html#s" + i;\nvar panel = (c) => [fetch("panels/index.json"), fetch("panels/" + String(c).padStart(3, "0") + ".json")];</script>\n<script type="module">\nconst FEEDBACK_BASE = "https://github.com/engram-agents/riemann-explained/issues/new";\nconst FEEDBACK_READING_BASE = "https://github.com/engram-agents/riemann-readings/issues/new";\nconst FEEDBACK_SITE = "https://engram-agents.org";\nconst FEEDBACK_MAIL = "mailto:";\nconst REPO = "https://github.com/lsernau/grh-lean/blob/";\nconst RAW_BASE = "https://raw.githubusercontent.com/engram-agents/riemann-readings/", GUIDE_BASE = "https://github.com/engram-agents/riemann-readings/blob/"\nconst ASK = "repository https://github.com/lsernau/grh-lean , folder grh/, commit " + 1;\nfetch("stars.json"); fetch("meta.json"); const get = (p) => fetch(p);\nfetch("lean/" + String(Math.floor(i / META.chunk)).padStart(3, "0") + ".json");\n</script>\n</body></html>\n`);
  w("rests.js", "var rests = 1;\n");
  w("img/a.jpg", Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]));
  w("stars.json", '{"names":[]}\n');
  w("meta.json", '{"chunk":1}\n');
  w("readings.json", "[]\n");
  w("lean/000.json", "{}\n");
  w("edges/header.json", '{\n "block": 256,\n "note": "a b",\n "files": [\n  1\n ]\n}\n');
  w("edges/routes.bin.b64.txt", "QUJD\n");
  w("edges/edges-000.bin.b64.txt", "QUJD\n");
}
