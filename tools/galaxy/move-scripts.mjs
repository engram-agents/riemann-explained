// Move every inline script body of the reader's pages into a same-origin file beside the page.
//
// Three script shapes are known; anything else stops the build:
//   <script src="relative.js"></script>     left as it is
//   <script>body</script>                   -> <script src="PAGE.script-N.js"></script>, same position, body unchanged
//   <script type="module">body</script>     -> <script src="PAGE.script-N.js" defer></script>
// A module script does not load from file://, so its body becomes a classic script that keeps what the module
// gave it: strict mode, private top-level names, `this` undefined, and running after parsing (defer). A body
// with a top-level await gets an async function (a module does not hold back the page while it awaits, and
// neither does this). A body that needs a module in any other way (import, export, import.meta), or whose
// meaning changes outside one (document.currentScript, a top-level `arguments`), stops the build.
//
// Usage: node tools/galaxy/move-scripts.mjs <reader folder>
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as acorn from "acorn";
import * as parse5 from "parse5";

const HTML_NS = "http://www.w3.org/1999/xhtml";
const PAGES = ["index", "home", "read"];

const fail = (why) => { throw new Error(`move-scripts: ${why}`); };

function elements(root) {
  const out = [];
  const walk = (node, inTemplate) => {
    if (node.tagName) out.push({ node, inTemplate });
    for (const c of node.childNodes || []) walk(c, inTemplate);
    if (node.content) walk(node.content, true);
  };
  walk(root, false);
  return out;
}

function walkJs(node, ancestors, visit) {
  if (!node || typeof node.type !== "string") return;
  visit(node, ancestors);
  ancestors.push(node);
  for (const v of Object.values(node)) {
    if (Array.isArray(v)) for (const c of v) walkJs(c, ancestors, visit);
    else if (v && typeof v.type === "string") walkJs(v, ancestors, visit);
  }
  ancestors.pop();
}

function parseJs(source, sourceType, where) {
  try {
    return acorn.parse(source, { ecmaVersion: "latest", sourceType });
  } catch (e) {
    return fail(`${where} does not parse as a ${sourceType}: ${e.message}`);
  }
}

// Returns the new file's content for one inline body.
function wrap(body, isModule, where) {
  const ast = parseJs(body, isModule ? "module" : "script", where);
  let topLevelAwait = false;
  walkJs(ast, [], (n, up) => {
    if (/^(Import|Export)[A-Za-z]*(Declaration)$/.test(n.type)) fail(`${where} uses ${n.type}, which only a module can run`);
    if (n.type === "MetaProperty" && n.meta.name === "import") fail(`${where} uses import.meta, which only a module can run`);
    if ((n.type === "Identifier" && n.name === "currentScript") || (n.type === "Literal" && n.value === "currentScript")) fail(`${where} reads currentScript, which changes when the script moves`);
    const inFunction = up.some((a) => /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(a.type));
    if (!inFunction && (n.type === "AwaitExpression" || (n.type === "ForOfStatement" && n.await))) topLevelAwait = true;
    const hasOwnArguments = up.some((a) => a.type === "FunctionDeclaration" || a.type === "FunctionExpression");
    if (isModule && !hasOwnArguments && n.type === "Identifier" && n.name === "arguments") fail(`${where} names a top-level arguments, which the wrapper would redefine`);
  });
  if (!isModule) return body;
  const content = `(${topLevelAwait ? "async " : ""}function(){"use strict";\n${body}\n})();\n`;
  parseJs(content, "script", `${where}, wrapped,`);
  return content;
}

export function moveInlineScripts(html, base) {
  if (/[\r\0]/.test(html)) fail(`${base}.html has a carriage return or a NUL byte; the script positions would not be trustworthy`);
  const all = elements(parse5.parse(html, { sourceCodeLocationInfo: true }));
  const files = [], cuts = [];
  for (const { node, inTemplate } of all) {
    for (const a of node.attrs) {
      if (/^on/i.test(a.name)) fail(`${base}.html has an event handler attribute (${a.name} on <${node.tagName}>): inline script`);
      if (/^javascript:/i.test(a.value.replace(/[\t\n\r]/g, "").replace(/^[\u0000-\u0020]+/, ""))) fail(`${base}.html has a javascript: URL on <${node.tagName}>: inline script`);
    }
    if (node.tagName !== "script") continue;
    const where = `${base}.html script at offset ${node.sourceCodeLocation?.startOffset}`;
    if (node.namespaceURI !== HTML_NS) fail(`${where} is not an HTML script`);
    if (inTemplate) fail(`${where} is inside a template`);
    const at = node.sourceCodeLocation;
    if (!at?.startTag || !at.endTag) fail(`${where} has no closing tag`);
    const body = html.slice(at.startTag.endOffset, at.endTag.startOffset);
    if (body !== node.childNodes.map((c) => c.value).join("")) fail(`${where}: the source slice and the parsed body differ`);
    const names = node.attrs.map((a) => a.name).join(",");
    if (names === "src" && body === "") {
      const src = node.attrs[0].value;
      if (!/^[A-Za-z0-9_][A-Za-z0-9_./-]*\.js$/.test(src) || src.split("/").includes("..")) fail(`${where} has a src that is not a plain relative .js path: ${src}`);
      continue;
    }
    const isModule = names === "type" && node.attrs[0].value === "module";
    if (!(isModule || names === "") || body.trim() === "") fail(`${where} has a shape this build does not know (attributes: ${names || "none"}, body: ${body.trim() === "" ? "empty" : "present"})`);
    const name = `${base}.script-${files.length + 1}.js`;
    files.push({ name, content: wrap(body, isModule, where) });
    cuts.push({ from: at.startOffset, to: at.endOffset, tag: `<script src="${name}"${isModule ? " defer" : ""}></script>` });
  }
  let out = html;
  for (const c of cuts.reverse()) out = out.slice(0, c.from) + c.tag + out.slice(c.to);
  for (const { node } of elements(parse5.parse(out))) {
    if (node.tagName === "script" && node.childNodes.length > 0) fail(`${base}.html still has an inline script body after the move`);
  }
  return { html: out, files };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) {
    console.error("usage: node tools/galaxy/move-scripts.mjs <reader folder>");
    process.exit(2);
  }
  const dir = process.argv[2];
  try {
    // All pages are transformed before any file is written.
    const results = PAGES.map((base) => ({ base, ...moveInlineScripts(readFileSync(join(dir, `${base}.html`), "utf8"), base) }));
    for (const r of results) {
      for (const f of r.files) {
        if (existsSync(join(dir, f.name))) fail(`${f.name} already exists`);
        writeFileSync(join(dir, f.name), f.content);
      }
      writeFileSync(join(dir, `${r.base}.html`), r.html);
      console.log(`move-scripts: ${r.base}.html -> ${r.files.map((f) => f.name).join(", ") || "nothing to move"}`);
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
