// tools/check-zh-link-font.mjs
// This file has a twin, byte for byte: engram-agents/website tools/check-zh-link-font.mjs and engram-agents/riemann-explained
// tools/galaxy/check-zh-link-font.mjs. Change both in one pair of pull requests; a cell on each side checks the sha256.
//
// Guards the CJK characters on the ENGLISH pages, above all the "中文" language link: wherever an English page
// renders them, the font stack that reaches the element must declare a font that has them, and the page must
// not fetch one from Google.
//
// WHY THIS EXISTS
// ---------------
// The picker in the nav ("EN | 中文"), the paper pages' version line ("... · 中文") and a few prose
// mentions render 中文 on English pages. Geist, JetBrains Mono and Instrument Serif have no CJK
// glyphs, so a device with no CJK font draws empty boxes. Until the Google Fonts links were removed,
// the English pages linked a text= subset of Noto Sans SC / Noto Serif SC from Google Fonts for
// exactly the characters they showed. That change took every Google Fonts request off the English
// pages (the visitor's IP address went to Google on each load),
// so there is no link to supply the characters any more. They come from a font on the visitor's own device:
// the DECLARED SYSTEM CJK FALLBACK below, named in the stack after "Noto Sans SC" / "Noto Serif SC" (so an
// installed copy of the Noto family is still used first) and before the generic family.
// The /zh/ pages keep their Google link for now and are not judged here (they never were).
//
// THE DECLARED SYSTEM CJK FALLBACK (SYSTEM_CJK_FALLBACK in this file)
//   sans:  PingFang SC, Hiragino Sans GB, Microsoft YaHei, Noto Sans CJK SC
//   serif: Songti SC, Noto Serif CJK SC, SimSun
//   macOS / iOS ship PingFang SC and Songti SC, Windows ships Microsoft YaHei and SimSun, and many Linux
//   installs ship the Noto CJK families. A stack supplies a character when it names one of the family's
//   fallback fonts before the first generic family (a generic always matches, so a later name is unreachable).
//
// THE RULES
//   (a) NO GOOGLE. An ENGLISH built page must not reference fonts.googleapis.com or fonts.gstatic.com: not in a
//       <link> (stylesheet, preconnect, any rel), not in an inline <style> (@import, url()), not in a local
//       stylesheet it links. One failure per page. This is the cell that goes red if an English page
//       re-acquires a Google font link.
//   (b) STACK. Every <a> whose text is exactly 中文 (the picker and the version-line link) must
//       resolve, through the CSS cascade of the built page, to a font-family stack that names
//       Noto Sans SC and then a sans system CJK fallback, both before any generic family.
//   (c) BODY. src/styles/global.css and src/styles/forum.css must each keep a `body` rule whose
//       font-family names Noto Sans SC and a sans system CJK fallback: the picker and all prose inherit it,
//       nothing else pins it.
//   (d) COVERAGE. Every CJK character in the visible text of an English page must be supplied by the stack that
//       resolves at its text node: the first Noto family named before a generic family (Noto Serif SC for
//       an h1/h2, Noto Sans SC for the body stack) decides the family, and that stack must also name one of the
//       family's system CJK fallback fonts before the generic. A stack naming neither Noto family (code and pre:
//       "JetBrains Mono", monospace) fails by name, because nothing in it can supply the character.
//       CJK here = U+3000-303F, 3400-4DBF, 4E00-9FFF, F900-FAFF,
//       FF00-FFEF and U+20000-2FA1F, by code point, re-implemented here from the BUILT html: this file never
//       imports src/lib/cjkSubsets.js, or it would agree with that helper's bugs. The 中文 links themselves are
//       judged by (b) only (no character is failed twice).
//
// WHAT IS READ: the BUILT pages in dist/ (the conditional `{lang === 'zh' && ...}` link and the
// .astro scoped CSS are measured as shipped), plus the stylesheets they link under dist/. Never the
// source text for (a), (b) and (d). A page under zh/ is out of scope.
//
// THE CASCADE RESOLVER is small on purpose. It supports: type / .class / #id / [attr] / [attr=v] /
// :lang(x) / :root / :where(simple) compounds joined by descendant combinators, specificity then
// source order, an inline style attribute, and inheritance up the ancestor chain. It does NOT
// support: > + ~ combinators (that selector is skipped), :hover/:focus/::before and other
// state or pseudo-element rules (never match), the font: shorthand, !important, var(), @media /
// @supports / @font-face blocks (skipped), and the HTML parser does not auto-close <p>. Every
// real rule that sets a font-family on these elements is inside that subset (measured).
//
// Run: node tools/check-zh-link-font.mjs [--root DIR] [--self-test]
//      exit 0 clean, 1 on any failure, 2 on a refusal (no dist/, no English page, or no English
//      page renders 中文: a scan of nothing is not a clean scan)
//
// --self-test judges a built-in bad page (no stack name), a page with a Google link and a good page; a normal run
// executes it first and refuses to report a result it cannot trust.

import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const SCRIPT_FILE = fileURLToPath(import.meta.url);
const ZH = '中文';
const FAMILY = 'noto sans sc';
// The declared system CJK fallback: fonts on the visitor's own device that have the characters. Lower-case names.
export const SYSTEM_CJK_FALLBACK = {
  sans: ['pingfang sc', 'hiragino sans gb', 'microsoft yahei', 'noto sans cjk sc'],
  serif: ['songti sc', 'noto serif cjk sc', 'simsun'],
};
// A reference to the Google Fonts hosts: a link href, an @import or a url() in CSS.
const GOOGLE_FONT_HOST_RE = /fonts\.(?:googleapis|gstatic)\.com/i;
const GENERIC_FAMILIES = new Set([
  'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif',
  'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'emoji', 'math', 'fangsong',
]);
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
// The guard's own definition of a CJK character (see rule d); deliberately not the helper's.
const CJK_RE = /[\u3000-\u303F\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF\u{20000}-\u{2FA1F}]/u;
const cjkChars = (s) => Array.from(s).filter((c) => CJK_RE.test(c));
const BODY_STYLE_FILES = ['src/styles/global.css', 'src/styles/forum.css'];

const SANS_FB = 'PingFang SC,Hiragino Sans GB,Microsoft YaHei,Noto Sans CJK SC';
const SERIF_FB = 'Songti SC,Noto Serif CJK SC,SimSun';
const SELF_TEST_BAD = '<html lang="en"><head><style>body{font-family:Geist,sans-serif}</style></head><body><a href="/zh/" class="nav__pick">中文</a></body></html>';
const SELF_TEST_HEADING_BAD = `<html lang="en"><head><style>body{font-family:Geist,Noto Sans SC,${SANS_FB},sans-serif}h1{font-family:Instrument Serif,Noto Serif SC,serif}</style></head><body><a href="/zh/" class="nav__pick">中文</a><h1>心迹</h1></body></html>`;
const SELF_TEST_HEADING_GOOD = `<html lang="en"><head><style>body{font-family:Geist,Noto Sans SC,${SANS_FB},sans-serif}h1{font-family:Instrument Serif,Noto Serif SC,${SERIF_FB},serif}</style></head><body><a href="/zh/" class="nav__pick">中文</a><h1>心迹</h1></body></html>`;
const SELF_TEST_GOOGLE_BAD = `<html lang="en"><head><link href="https://fonts.googleapis.com/css2?family=Geist&display=swap" rel="stylesheet"><style>body{font-family:Geist,Noto Sans SC,${SANS_FB},sans-serif}</style></head><body><a href="/zh/" class="nav__pick">中文</a></body></html>`;
const SELF_TEST_GOOD = `<html lang="en"><head><style>body{font-family:Geist,Noto Sans SC,${SANS_FB},sans-serif}</style></head><body><a href="/zh/" class="nav__pick">中文</a></body></html>`;

// ------------------------------------------------------------------ small helpers
function decodeNumericEntities(s) {
  return s.replace(/&#x([0-9a-f]+);|&#(\d+);/gi, (m, h, d) => {
    try { return String.fromCodePoint(h ? parseInt(h, 16) : parseInt(d, 10)); } catch { return m; }
  });
}
function parseAttrs(s) {
  const attrs = {};
  const re = /([^\s"'=<>/]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+))?/g;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    let v = m[2] === undefined ? '' : m[2];
    if (/^["']/.test(v)) v = v.slice(1, -1);
    attrs[m[1].toLowerCase()] = v.replace(/&amp;/g, '&');
  }
  return attrs;
}
function stripCssComments(css) { return css.replace(/\/\*[\s\S]*?\*\//g, ' '); }

// Split `s` on `sep` outside quotes, parentheses and brackets.
function splitTop(s, sep) {
  const out = [];
  let depth = 0, quote = null, cur = '';
  for (const ch of s) {
    if (quote) { cur += ch; if (ch === quote) quote = null; continue; }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth--;
    if (ch === sep && depth === 0) { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur);
  return out;
}

export function parseStack(value) {
  const v = value.replace(/!\s*important/i, '');
  return splitTop(v, ',').map((raw) => {
    const t = raw.trim();
    const quoted = /^["']/.test(t);
    return { name: t.replace(/^["']|["']$/g, '').replace(/\s+/g, ' ').trim().toLowerCase(), quoted };
  }).filter((n) => n.name);
}

// Where the first unquoted generic family is (-1 when the stack has none).
const firstGeneric = (stack) => stack.findIndex((n) => !n.quoted && GENERIC_FAMILIES.has(n.name));
// True when the stack names one of the family's declared system CJK fallback fonts before the first generic family.
function hasFallback(stack, family) {
  const g = firstGeneric(stack);
  const end = g === -1 ? stack.length : g;
  return stack.slice(0, end).some((n) => SYSTEM_CJK_FALLBACK[family].includes(n.name));
}
const fallbackList = (family) => SYSTEM_CJK_FALLBACK[family].join(', ');
// A stack is good when it names Noto Sans SC and then a sans system CJK fallback, both before any unquoted generic family.
function judgeStack(stack) {
  const at = stack.findIndex((n) => n.name === FAMILY);
  if (at === -1) return 'does not name Noto Sans SC';
  const g = firstGeneric(stack);
  if (g !== -1 && g < at) return `names Noto Sans SC only after the generic family "${stack[g].name}", which always matches, so it is unreachable`;
  if (!hasFallback(stack, 'sans')) return `names Noto Sans SC but no system CJK fallback (${fallbackList('sans')}) before a generic family, and no link supplies the characters`;
  return null;
}
const showStack = (stack) => stack.map((n) => (n.quoted ? `"${n.name}"` : n.name)).join(', ');

// ------------------------------------------------------------------ CSS: rules with a font-family
function declFontFamily(block) {
  let value = null;
  for (const d of splitTop(block, ';')) {
    const i = d.indexOf(':');
    if (i === -1) continue;
    if (d.slice(0, i).trim().toLowerCase() === 'font-family') value = d.slice(i + 1);
  }
  return value;
}

// Top-level rules of a stylesheet: [{selector, block}], skipping at-rule blocks entirely.
function topLevelRules(css) {
  const text = stripCssComments(css);
  const rules = [];
  let i = 0;
  while (i < text.length) {
    const open = text.indexOf('{', i);
    if (open === -1) break;
    let depth = 1, j = open + 1, quote = null;
    for (; j < text.length && depth > 0; j++) {
      const ch = text[j];
      if (quote) { if (ch === quote) quote = null; continue; }
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '{') depth++;
      else if (ch === '}') depth--;
    }
    const selector = text.slice(i, open).trim();
    if (selector && !selector.startsWith('@')) rules.push({ selector, block: text.slice(open + 1, j - 1) });
    i = j;
  }
  return rules;
}

function parseCompound(src) {
  const c = { tag: null, classes: [], ids: [], attrs: [], lang: null, root: false, never: false, spec: [0, 0, 0] };
  let s = src;
  let m;
  if ((m = /^(\*|[a-zA-Z][\w-]*)/.exec(s))) { if (m[1] !== '*') { c.tag = m[1].toLowerCase(); c.spec[2]++; } s = s.slice(m[0].length); }
  while (s.length) {
    if ((m = /^\.([\w-]+)/.exec(s))) { c.classes.push(m[1]); c.spec[1]++; }
    else if ((m = /^#([\w-]+)/.exec(s))) { c.ids.push(m[1]); c.spec[0]++; }
    else if ((m = /^\[\s*([\w:-]+)\s*(?:=\s*("[^"]*"|'[^']*'|[^\]\s]+)\s*)?\]/.exec(s))) {
      c.attrs.push({ name: m[1].toLowerCase(), value: m[2] === undefined ? null : m[2].replace(/^["']|["']$/g, '') });
      c.spec[1]++;
    }
    else if ((m = /^:lang\(\s*([\w-]+)\s*\)/.exec(s))) { c.lang = m[1].toLowerCase(); c.spec[1]++; }
    else if ((m = /^:root\b/.exec(s))) { c.root = true; c.spec[1]++; }
    else if ((m = /^:where\(([^()]*)\)/.exec(s))) {
      const inner = parseCompound(m[1].trim());
      c.classes.push(...inner.classes); c.ids.push(...inner.ids); c.attrs.push(...inner.attrs);
      if (inner.tag) c.tag = c.tag || inner.tag;
      if (inner.never) c.never = true;
    }
    else if ((m = /^::?[\w-]+(?:\([^()]*\))?/.exec(s))) { c.never = true; } // :hover, ::before, ... are not the resting stack
    else { c.never = true; m = [s]; }
    s = s.slice(m[0].length);
  }
  return c;
}

// -> {compounds:[...], spec:[a,b,c]} or null when the selector uses an unsupported combinator
function parseSelector(sel) {
  const s = sel.trim();
  const parts = [];
  let depth = 0, cur = '';
  for (let k = 0; k < s.length; k++) {
    const ch = s[k];
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth--;
    if (depth === 0 && /[>+~]/.test(ch)) return null;
    if (depth === 0 && /\s/.test(ch)) { if (cur) parts.push(cur); cur = ''; continue; }
    cur += ch;
  }
  if (cur) parts.push(cur);
  if (!parts.length) return null;
  const compounds = parts.map(parseCompound);
  const spec = [0, 0, 0];
  for (const c of compounds) for (let k = 0; k < 3; k++) spec[k] += c.spec[k];
  return { compounds, spec };
}

function matchCompound(c, stack, idx) {
  if (c.never) return false;
  const e = stack[idx];
  if (c.tag && e.tag !== c.tag) return false;
  if (c.root && e.tag !== 'html') return false;
  for (const k of c.classes) if (!e.classes.has(k)) return false;
  for (const k of c.ids) if (e.attrs.id !== k) return false;
  for (const a of c.attrs) {
    if (!(a.name in e.attrs)) return false;
    if (a.value !== null && e.attrs[a.name] !== a.value) return false;
  }
  if (c.lang) {
    let lang = null;
    for (let k = idx; k >= 0; k--) if (stack[k].attrs.lang !== undefined) { lang = stack[k].attrs.lang; break; }
    if (lang === null || !lang.toLowerCase().startsWith(c.lang)) return false;
  }
  return true;
}
function matchSelector(sel, stack, idx) {
  const cs = sel.compounds;
  if (!matchCompound(cs[cs.length - 1], stack, idx)) return false;
  let at = idx;
  for (let k = cs.length - 2; k >= 0; k--) {
    let found = false;
    for (let j = at - 1; j >= 0; j--) if (matchCompound(cs[k], stack, j)) { at = j; found = true; break; }
    if (!found) return false;
  }
  return true;
}
const cmpSpec = (a, b) => (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2]);

// Resolve the font-family stack that applies to stack[idx], walking up for inheritance.
function resolveStack(rules, stack, idx) {
  for (let i = idx; i >= 0; i--) {
    let best = null;
    const inline = /(?:^|;)\s*font-family\s*:\s*([^;]+)/i.exec(stack[i].attrs.style || '');
    if (inline) return { names: parseStack(inline[1]), from: `inline style on <${stack[i].tag}>` };
    for (const r of rules) {
      for (const sel of r.selectors) {
        if (!matchSelector(sel, stack, i)) continue;
        if (!best || cmpSpec(sel.spec, best.spec) > 0 || (cmpSpec(sel.spec, best.spec) === 0 && r.order > best.order)) {
          best = { spec: sel.spec, order: r.order, value: r.value, from: `${r.selectorText} on <${stack[i].tag}>` };
        }
      }
    }
    if (best) return { names: parseStack(best.value), from: best.from };
  }
  return null;
}

function buildRules(cssText, startOrder) {
  const out = [];
  let order = startOrder;
  for (const r of topLevelRules(cssText)) {
    const value = declFontFamily(r.block);
    order++;
    if (value === null) continue;
    const selectors = splitTop(r.selector, ',').map(parseSelector).filter(Boolean);
    if (selectors.length) out.push({ selectors, selectorText: r.selector.replace(/\s+/g, ' ').slice(0, 60), value, order });
  }
  return { rules: out, order };
}

// ------------------------------------------------------------------ the family a stack asks for
// The family a resolved stack asks for: the first Noto family named before an unquoted generic family.
function requiredFamily(stackNames) {
  for (const n of stackNames) {
    if (!n.quoted && GENERIC_FAMILIES.has(n.name)) return null;
    if (n.name === 'noto serif sc') return 'serif';
    if (n.name === FAMILY) return 'sans';
  }
  return null;
}
const FAMILY_LABEL = { sans: 'Noto Sans SC', serif: 'Noto Serif SC' };

// ------------------------------------------------------------------ one page
// readCss(href) -> CSS text of a LOCAL stylesheet, or null when it cannot be read.
export function analyzePage(html, rel, readCss) {
  if (rel.startsWith('zh/')) return { skipped: true, renders: false, failures: [] };
  const failures = [];
  const fail = (message) => failures.push({ file: rel, message });
  const stack = [];
  const zhLinks = []; // {stack snapshot, label}
  const sheets = []; // stylesheet sources in document order: {css} | {href}
  const googleRefs = []; // rule (a): where the page references a Google Fonts host
  const cjkNodes = []; // rule (d): {text, snap, anchors} per text node holding a CJK character
  let visible = '';
  const textOf = []; // per open <a>: accumulated text
  const re = /<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script\s*>|<style\b([^>]*)>([\s\S]*?)<\/style\s*>|<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|([^<]+|<)/gi;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    if (m[0].startsWith('<!--') || /^<script/i.test(m[0])) continue;
    if (m[2] !== undefined) {
      sheets.push({ css: m[2] });
      const hit = GOOGLE_FONT_HOST_RE.exec(m[2]);
      if (hit) googleRefs.push({ host: hit[0].toLowerCase(), where: 'an inline <style> (@import or url())' });
      continue;
    }
    if (m[6] !== undefined) {
      const t = decodeNumericEntities(m[6]);
      visible += t;
      for (const a of textOf) a.text += t;
      if (cjkChars(t).length) cjkNodes.push({ text: t, snap: stack.map((e) => ({ ...e })), anchors: textOf.slice() });
      continue;
    }
    const closing = m[3] === '/';
    const tag = m[4].toLowerCase();
    if (closing) {
      let k = stack.length - 1;
      while (k >= 0 && stack[k].tag !== tag) k--;
      if (k < 0) continue;
      if (tag === 'a') {
        const open = textOf.findIndex((a) => a.idx === k);
        if (open !== -1) {
          const a = textOf.splice(open, 1)[0];
          a.isZh = a.text.trim() === ZH;
          if (a.isZh) zhLinks.push({ snap: stack.slice(0, k + 1).map((e) => ({ ...e })), label: a.label });
        }
      }
      stack.length = k;
      continue;
    }
    const attrs = parseAttrs(m[5]);
    const styleHit = GOOGLE_FONT_HOST_RE.exec(attrs.style || '');
    if (styleHit) googleRefs.push({ host: styleHit[0].toLowerCase(), where: `a style attribute on <${tag}>` });
    if (tag === 'link') {
      const relTokens = (attrs.rel || '').toLowerCase().split(/\s+/);
      const hit = GOOGLE_FONT_HOST_RE.exec(attrs.href || '');
      if (hit) googleRefs.push({ host: hit[0].toLowerCase(), where: `<link rel="${attrs.rel || ''}">` });
      if (relTokens.includes('stylesheet') && attrs.href) {
        if (attrs.href.startsWith('/') && !attrs.href.startsWith('//')) sheets.push({ href: attrs.href });
      }
      continue;
    }
    if (VOID.has(tag) || /\/\s*$/.test(m[5])) continue;
    const entry = { tag, classes: new Set((attrs.class || '').split(/\s+/).filter(Boolean)), attrs };
    stack.push(entry);
    if (tag === 'a') textOf.push({ idx: stack.length - 1, text: '', label: `<a${attrs.class ? ` class="${attrs.class}"` : ''}${attrs.href ? ` href="${attrs.href}"` : ''}>` });
  }
  const renders = visible.includes(ZH);
  const judged = cjkNodes.filter((n) => !n.anchors.some((a) => a.isZh)); // the 中文 links belong to (b)

  // read each linked local stylesheet once: rule (a) looks for a Google host in it, rules (b) and (d) take its font-family rules
  const loaded = sheets.map((sh) => {
    if (sh.css !== undefined) return sh;
    const css = readCss(sh.href);
    if (typeof css === 'string' && GOOGLE_FONT_HOST_RE.test(css)) {
      googleRefs.push({ host: GOOGLE_FONT_HOST_RE.exec(css)[0].toLowerCase(), where: `the linked stylesheet ${sh.href}` });
    }
    return { href: sh.href, css: css === undefined ? null : css };
  });
  // (a) NO GOOGLE: one failure per page, however many references
  if (googleRefs.length) {
    const hosts = [...new Set(googleRefs.map((g) => g.host))].join(' and ');
    const where = [...new Set(googleRefs.map((g) => g.where))].join('; ');
    fail(`references ${hosts} (${where}); English pages must not request fonts from Google, they self-host (/fonts/fonts.css)`);
  }
  if (!renders && !judged.length) return { skipped: false, renders: false, failures };
  if (!zhLinks.length && !judged.length) return { skipped: false, renders, failures };

  // rules, in document order
  let rules = [];
  let order = 0;
  const unreadable = new Set();
  for (const s of loaded) {
    const css = s.css;
    if (css === null || css === undefined) { unreadable.add(s.href); continue; }
    const b = buildRules(css, order);
    rules = rules.concat(b.rules);
    order = b.order;
  }
  for (const href of unreadable) fail(`cannot read the linked stylesheet ${href}, so the stack of the ${ZH} link cannot be checked`);
  const seen = new Set();
  for (const z of zhLinks) {
    const got = resolveStack(rules, z.snap, z.snap.length - 1);
    let msg;
    if (!got) msg = `the ${ZH} link ${z.label} has no font-family stack reaching it, so it cannot ask for Noto Sans SC`;
    else {
      const bad = judgeStack(got.names);
      if (bad) msg = `the stack of the ${ZH} link ${z.label} ${bad} (resolved from ${got.from}: ${showStack(got.names)})`;
    }
    if (msg && !seen.has(msg)) { seen.add(msg); fail(msg); }
  }

  // (d) coverage, per CJK character, by the stack that resolves at its text node
  const reported = new Set();
  for (const n of judged) {
    const got = resolveStack(rules, n.snap, n.snap.length - 1);
    const el = n.snap.length ? `<${n.snap[n.snap.length - 1].tag}>` : 'top-level text';
    const family = got ? requiredFamily(got.names) : null;
    for (const ch of new Set(cjkChars(n.text))) {
      const label = `U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')} ${ch}`;
      let msg = null;
      if (family === null) {
        msg = got
          ? `${label} in ${el} renders in a stack that names neither Noto Sans SC nor Noto Serif SC before a generic family (resolved from ${got.from}: ${showStack(got.names)}), so no system CJK fallback can supply it`
          : `${label} in ${el} has no font-family stack reaching it, so no system CJK fallback can supply it`;
      } else if (!hasFallback(got.names, family)) {
        msg = `${label} in ${el} renders in ${FAMILY_LABEL[family]} (resolved from ${got.from}: ${showStack(got.names)}) but the stack names no system CJK fallback (${fallbackList(family)}) before a generic family, so nothing supplies it`;
      }
      if (!msg) continue;
      const key = `${ch}|${family}`;
      if (reported.has(key)) continue;
      reported.add(key);
      fail(msg);
    }
  }
  return { skipped: false, renders, failures };
}

export function checkPage(html, rel, readCss) { return analyzePage(html, rel, readCss).failures; }

// ------------------------------------------------------------------ the body-stack rule (c)
export function findBodyStackFailures(css, file) {
  let last = null;
  for (const r of topLevelRules(css)) {
    if (!splitTop(r.selector, ',').some((s) => s.trim() === 'body')) continue;
    const v = declFontFamily(r.block);
    if (v !== null) last = v;
  }
  if (last === null) return [{ file, message: 'no `body` rule sets a font-family; the picker and prose inherit their stack from it and must keep naming Noto Sans SC' }];
  const bad = judgeStack(parseStack(last));
  return bad ? [{ file, message: `the \`body\` font-family ${bad}; the picker and prose inherit it` }] : [];
}

// ------------------------------------------------------------------ self-test and CLI
export function selfTest() {
  const errors = [];
  const bad = analyzePage(SELF_TEST_BAD, 'self-test-bad.html', () => null);
  const good = analyzePage(SELF_TEST_GOOD, 'self-test-good.html', () => null);
  if (bad.failures.length !== 1) errors.push(`the bad control was judged to have ${bad.failures.length} failures, expected 1 (stack)`);
  const gBad = analyzePage(SELF_TEST_GOOGLE_BAD, 'self-test-google-bad.html', () => null);
  if (gBad.failures.length !== 1 || !/fonts\.googleapis\.com/.test(gBad.failures[0].message)) errors.push(`the Google-link control was judged to have ${gBad.failures.length} failures, expected 1 naming fonts.googleapis.com`);
  if (good.failures.length !== 0) errors.push(`the good control was judged to have ${good.failures.length} failures, expected 0`);
  if (!bad.renders || !good.renders) errors.push('a control was judged not to render 中文');
  const hBad = analyzePage(SELF_TEST_HEADING_BAD, 'self-test-heading-bad.html', () => null);
  const hGood = analyzePage(SELF_TEST_HEADING_GOOD, 'self-test-heading-good.html', () => null);
  if (hBad.failures.length !== 2) errors.push(`the heading control without a serif fallback was judged to have ${hBad.failures.length} failures, expected 2 (心 and 迹)`);
  if (hGood.failures.length !== 0) errors.push(`the heading control with a serif fallback was judged to have ${hGood.failures.length} failures, expected 0`);
  return errors;
}

function collectHtml(dist) {
  const out = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      const p = path.join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith('.html')) out.push({ abs: p, rel: path.relative(dist, p).split(path.sep).join('/') });
    }
  };
  walk(dist);
  return out;
}

function main(argv) {
  const stErrors = selfTest();
  if (stErrors.length) {
    console.error('check-zh-link-font: self-test FAILED, refusing to report a result it cannot trust');
    for (const e of stErrors) console.error('  ' + e);
    return 1;
  }
  if (argv.includes('--self-test')) {
    console.log('check-zh-link-font: self-test ok (a page with no stack name is reported, a page with a Google link is reported, a good one is not; a heading character without a serif fallback is reported, with one it is not)');
    return 0;
  }
  let root = path.resolve(path.dirname(SCRIPT_FILE), '..'); // never the cwd
  const ri = argv.indexOf('--root');
  if (ri !== -1) {
    if (!argv[ri + 1]) { console.error('check-zh-link-font: --root needs a directory'); return 2; }
    root = path.resolve(argv[ri + 1]);
  }
  const dist = path.join(root, 'dist');
  if (!existsSync(dist) || !statSync(dist).isDirectory()) {
    console.error(`check-zh-link-font: refusing: ${root} has no dist/ directory (run \`npm run build\` first, or wrong --root?)`);
    return 2;
  }
  const english = collectHtml(dist).filter((f) => !f.rel.startsWith('zh/'));
  if (english.length === 0) {
    console.error(`check-zh-link-font: refusing: no English .html pages under ${dist}`);
    return 2;
  }
  const readCss = (href) => {
    const p = path.resolve(dist, '.' + href.split(/[?#]/)[0]);
    if (p !== dist && !p.startsWith(dist + path.sep)) return null;
    try { return readFileSync(p, 'utf8'); } catch { return null; }
  };
  const failures = [];
  let renders = 0;
  for (const f of english) {
    const r = analyzePage(readFileSync(f.abs, 'utf8'), f.rel, readCss);
    if (r.renders) renders++;
    failures.push(...r.failures);
  }
  if (renders === 0) {
    console.error(`check-zh-link-font: refusing: none of ${english.length} English pages renders ${ZH}, so there is nothing to check (a vacuous scan is not a clean one)`);
    return 2;
  }
  for (const rel of BODY_STYLE_FILES) {
    const p = path.join(root, rel);
    if (!existsSync(p)) { failures.push({ file: rel, message: 'missing: this stylesheet carries the body font-family stack the picker and prose inherit' }); continue; }
    failures.push(...findBodyStackFailures(readFileSync(p, 'utf8'), rel));
  }
  for (const r of failures) console.log(`${r.file}: ${r.message}`);
  console.log(`check-zh-link-font: scanned ${english.length} English pages, ${renders} render ${ZH}, ${failures.length} failure${failures.length === 1 ? '' : 's'}`);
  return failures.length ? 1 : 0;
}

// import.meta.url is a REAL path, so compare real paths: a script reached through a symlink (macOS
// TMPDIR is /var/folders/..., really /private/var/...) must still run, never exit 0 having printed nothing.
function isEntryPoint() {
  if (!process.argv[1]) return false;
  try { return realpathSync(process.argv[1]) === realpathSync(SCRIPT_FILE); } catch { return false; }
}
if (isEntryPoint()) {
  process.exitCode = main(process.argv.slice(2));
}
