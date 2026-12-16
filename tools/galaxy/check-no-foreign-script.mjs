// tools/check-no-foreign-script.mjs
// This file has a twin, byte for byte: engram-agents/website tools/check-no-foreign-script.mjs and engram-agents/riemann-explained
// tools/galaxy/check-no-foreign-script.mjs. Change both in one pair of pull requests; a cell on each side checks the sha256.
//
// Fails when any BUILT page loads a script from another origin.
//
// WHY THIS EXISTS
// ---------------
// Private reader notes live in localStorage on the site's origin, and every page of the origin can read it. Only
// /riemann-galaxy/* carries the strict CSP. So privacy rests on one rule: no page ever loads a script from another origin.
// A review measured that it holds today on ten sampled routes; nothing checked it. This check makes it standing.
//
// THE RULE
//   Every built .html page under dist/ (English, zh/, paper/, the extra kept pages of the Lean map, anything) is
//   scanned. A <script> whose src is absolute to another origin FAILS: http:..., https:..., protocol-relative
//   //host/..., data:... or blob:.... A same-origin src (/x.js, x.js, ./x.js, ../x.js, an empty src) and an inline
//   <script> with no src PASS. Settled rulings: a raw <script src="https://x"> written inside <pre> or
//   <code> is a real script element and FAILS (only escaped text and text inside an HTML comment pass); an absolute
//   same-site https://engram-agents.org/x.js FAILS (no host exception). Stylesheets, fonts, images and iframes are
//   out of scope (a stylesheet cannot read storage); an iframe's src is out of scope for the same reason, but its
//   srcdoc is not (THE SRCDOC RULE below).
//
// THE BASE RULE
//   A <base> whose href is absolute (any URL scheme: https:, http:, data:, javascript:, ...) or protocol-relative
//   FAILS: `FOREIGN-BASE <path> href=<value as written>`, with one FOREIGN-BASE-HINT line per run. Root-relative
//   (/x/), relative (x/, ./, ../x/), empty and no-href bases PASS. Reason: under <base href="https://other/"> a
//   root-relative <script src="/x.js"> loads from another origin, and this check reads src strings without
//   resolving them. The href is normalised exactly like a src (below). <base> is judged wherever it stands, so a
//   raw one in <pre> fails, and one in <svg> or <template> is judged like any other start tag.
//
// THE HREF RULE
//   An inline SVG <script> loads code through href or xlink:href (measured in headless Chromium: both fetched and ran,
//   like an HTML <script src>). A <script> start tag with a foreign href or xlink:href FAILS exactly like a foreign
//   src, with the same foreign test and normalisation: `FOREIGN-SCRIPT <path> href=<value as written>` or
//   `... xlink:href=<value as written>` (the attribute name lower-cased). A script whose src, href and xlink:href are
//   foreign gives one line per attribute, in that order. An href on any other element (a, link, svg use, image) is not
//   reported: only a script element loads code.
//
// THE SRCDOC RULE
//   ANY `srcdoc` attribute, on ANY element, whatever its value, FAILS: `FOREIGN-SRCDOC <path> srcdoc=<value as
//   written, cut at 80 characters with an ellipsis>`, with one FOREIGN-SRCDOC-HINT line per run ("srcdoc is not
//   allowed (it runs as this site)"). Reason: an unsandboxed iframe srcdoc document runs with the PARENT page's
//   origin, so a script inside it can read the private notes in localStorage; the site uses srcdoc nowhere, so the
//   rule is the plain one. The value is never decoded, parsed or scanned (nothing to hide inside it, no recursion).
//   One line per element: a duplicated srcdoc on one tag reports once, naming the first. The attribute name must be
//   exactly `srcdoc` (case-insensitive): data-srcdoc and srcdocx pass. Judged wherever the start tag stands, so a
//   raw one in <pre> or <code> fails; escaped text and an HTML comment pass.
//
// THE CDATA RULE
//   ANY `<![CDATA[` in markup context FAILS, in svg, in math or anywhere: `FOREIGN-CDATA <path> cdata=<the first 40
//   characters from the <![CDATA[, tab/newline/carriage return shown as \t \n \r>`, one line per occurrence in document
//   order, with one FOREIGN-CDATA-HINT line per run ("CDATA is not allowed (inside svg/math it hides markup from this
//   check)"). Reason: in svg/math a CDATA section is text, so a `<!--` in it is not a comment for a browser, but this
//   tokenizer would open one and hide a real script after it. The match is case-sensitive, as in HTML (only the exact
//   `<![CDATA[` is a CDATA section; `<![cdata[` is a bogus comment and is not reported). It is not reported inside an HTML
//   comment, inside the body of a raw-text element (below) or as escaped text. The section text is skipped to its first
//   `]]>` and the markup after it is judged as usual; with no `]]>` the scan resumes right after the start.
//
// RAW-TEXT ELEMENTS
//   After a start tag named script, style, textarea, title, xmp, iframe, noembed, noframes or noscript, everything up to
//   the matching end tag (`</name` + white space, `/` or `>`, any case) is TEXT: no start tag, comment or attribute is read
//   in it, and with no end tag the rest of the page is text. (A browser reads them so; noscript when scripting is on.)
//   The opening tag itself is judged as before (a srcdoc on it fails). This removes a false alarm: a `<script src>` written
//   inside a textarea is text, not a script.
//
// SELF-CLOSING RAW-TEXT TAGS, AND RAW-TEXT NAMES INSIDE <svg>/<math>
//   Two browser rules make "skip the body of a raw-text element" wrong in foreign content. (1) `/>` on a start tag is
//   honoured as self-closing in FOREIGN content (inline <svg> / <math>) and ignored in HTML, so `<svg><script href=/a.js/>
//   </svg><script src=https://evil/x.js>` runs the second script while a plain skip hid it as the first one's body.
//   (2) Foreign content has no raw-text elements (except the HTML integration points foreignObject, title and desc), so
//   `<svg><textarea><script href=https://evil/x.js></script></textarea></svg>` is MARKUP to a browser.
//   The rule: a raw-text start tag is read BOTH ways and the findings are joined. Reading "skip": the body runs to the
//   matching end tag (the HTML reading). Reading "no-skip": no body, the content is markup. Reading "skip" is always
//   taken; "no-skip" is added when the tag ends with `/>` (the `/` counts only when the tokenizer reads it as the
//   self-closing flag: the `/` of an UNQUOTED value, as in `<iframe srcdoc=x/>`, is part of the value) or when an <svg>
//   or <math> is open (non-self-closed start tags counted up, </svg> and </math> counted down, never below 0; an
//   unclosed one stays open to the end of the page). Outside both cases nothing changes from the plain skip reading. A reading is only
//   ever ADDED, so no reading hides a finding another one reports; each distinct finding is printed once, in document
//   order. There is no HTML or foreign-content tracking beyond that count.
//   Some findings of the union come from text a browser treats as inert (the body branch in HTML, the no-body branch
//   outside foreign content, the content of <title>, <desc> and foreignObject), so a reported line is conservative, not
//   browser-verified.
//
// WHAT THIS COVERS, AND WHAT IT DOES NOT (the bound of the next section's claim)
//   Covered: the src, href and xlink:href attributes of a <script> start tag, the href of a <base> start tag, and the
//   srcdoc attribute of any start tag, all in the page source as markup, read by the browser's rules below, with the
//   comment forms the tokenizer handles (`<!-- ... -->`, `--!>` as a closer, `<!-->` and `<!--->` as complete empty
//   comments, an unclosed comment running to the end of the page).
//   NOT covered, so a page can still load foreign code this way and this check stays green: an <iframe src> with a
//   foreign src and no srcdoc (another origin's document cannot read this origin's storage, so it is out of scope by
//   ruling); a dynamic import() or a script element created at run time by other code; an attribute namespaced with
//   a prefix other than the literal `xlink:`; any element other than <script> that can load code; other inline-script
//   forms that load code without a src (a static `import "https://..."` or an importmap in an inline module script, a
//   script element created by an inline script, an event-handler attribute, an <iframe src="javascript:...">): the same
//   class as dynamic import(), inline scripts are ours and reviewed; only .html files under dist/ are scanned (a .js
//   file that imports a foreign URL, an .svg page and an .xhtml page are not); <link rel=modulepreload href=foreign>
//   makes the browser fetch the file as a script but not run it (not a storage risk). A green run means
//   "no foreign script attribute, foreign base or srcdoc in the markup, as listed", not "no foreign code".
//   EDGE-INJECTED MARKUP: this check reads dist/. The live edge can add a third-party script (the Cloudflare Web
//   Analytics beacon, seen only for a browser `Accept`) that no built file contains. A green run means "the build has
//   no foreign script", never "the live origin has none"; the post-deploy live probe is the guard for that.
//   KNOWN BOUND, no cap by decision (build time, own pages): the scan time on a degenerate page. 20,000 unclosed
//   `<a ` took 715 ms and 100,000 took about 18 s (measured); a real page is nowhere near that.
//
// HOW A SRC IS READ (the browser's rules, applied to the attributes listed above)
//   - tag and attribute names are case-insensitive; the src may be double-quoted, single-quoted or unquoted, and
//     may follow any other attributes; the FIRST src attribute on a tag counts (a browser ignores later ones);
//   - character references in the value are decoded (numeric ones, and &amp; &colon; &sol; &Tab; &NewLine;);
//   - tabs and newlines are removed anywhere in the value; leading and trailing control characters and spaces are
//     trimmed; the scheme is compared case-insensitively;
//   - a backslash counts as a slash, so \\host/x.js and /\host/x.js are protocol-relative.
//   The offending value is PRINTED as written in the source (a tab, newline or carriage return in it is shown as
//   \t, \n or \r so a failure stays one line).
//
// THE TOKENIZER is small on purpose and re-implemented here, never imported from another check (the model,
// check-zh-link-font.mjs, re-implements for the same reason: importing would inherit the other file's bugs). It
// walks the page once: an HTML comment is skipped (it ends at --> or --!>; <!--> and <!---> are complete and empty;
// an unclosed one runs to the end of the page, as in a browser);
// every start tag is judged for a srcdoc attribute first;
// a <script> start tag is judged by its attributes and its body is skipped to the closing </script> (an unclosed
// element runs to the end of the page), so text inside an inline script is never mistaken for a tag; the body of a
// <style> and of the other raw-text elements is skipped the same way; every other start tag is skipped whole, so an attribute value that contains
// "<script src=..." is not a script. Escaped text (&lt;script ...&gt;) is plain text and never a tag.
//
// Run: node tools/check-no-foreign-script.mjs [--root DIR] [--self-test]
//      exit 0 clean, 1 any failure, 2 a refusal (no dist/, or no .html page: a scan of nothing is not a clean scan)
//
// --self-test judges a built-in bad page and a good page; a normal run executes it first and refuses to report a
// result it cannot trust.

import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const SCRIPT_FILE = fileURLToPath(import.meta.url);
const NAME = 'check-no-foreign-script';
const HINT = 'FOREIGN-SCRIPT-HINT write a script from this site as a root-relative path such as /assets/app.js; a script from another origin is not allowed';
const SRCDOC_HINT = 'FOREIGN-SRCDOC-HINT srcdoc is not allowed (it runs as this site): remove the attribute';
const CDATA_HINT = 'FOREIGN-CDATA-HINT CDATA is not allowed (inside svg/math it hides markup from this check)';
const BASE_HINT ='FOREIGN-BASE-HINT a base element must have a root-relative or relative href, or none: an absolute one moves every relative script off this origin';

export const SELF_TEST_BAD = '<!doctype html><html><head><base href="https://base.example/"><script>var a = 1;</script><!-- <script src="https://commented.example/x.js"></script> --><script defer SRC=\'https://cdn.example/x.js\'></script></head><body><pre>&lt;script src="https://escaped.example/x.js"&gt;</pre><script src="/assets/app.js"></script><svg><script href="https://svg.example/x.js"></script></svg><iframe srcdoc="<script src=\'https://srcdoc.example/x.js\'></script>"></iframe><![CDATA[x]]><textarea><!--</textarea><script src="https://rt.example/x.js"></script><svg><script href="/ok.js"/></svg><script src="https://sc.example/x.js"></script></body></html>';
export const SELF_TEST_GOOD = '<!doctype html><html><head><base href="/docs/" target="_blank"><base target="_top"><script src="/assets/app.js"></script><script src="./a.js"></script><svg><script href="/assets/svg.js"></script><script xlink:href="a.js"/></svg><script>var a = "<script src=\\"https://x\\">";</script></head><body><!-- <script src="https://x"></script> --><svg><script href="/ok.js"></script></svg><iframe src="/embed.html"></iframe></body></html>';

// ------------------------------------------------------------------ small helpers
const ENTITIES = { amp: '&', colon: ':', sol: '/', tab: '\t', newline: '\n' };
export function decodeEntities(s) {
  return s.replace(/&#x([0-9a-f]+);?|&#(\d+);?|&(amp|colon|sol|tab|newline);/gi, (m, h, d, n) => {
    if (n) return ENTITIES[n.toLowerCase()];
    try { return String.fromCodePoint(h ? parseInt(h, 16) : parseInt(d, 10)); } catch { return m; }
  });
}

// The attributes of a start tag's attribute text; the FIRST occurrence of a name wins (a browser ignores later ones).
const ATTR_RE_SRC = '([^\\s"\'=<>/]+)(?:\\s*=\\s*("[^"]*"|\'[^\']*\'|[^\\s"\'>]+))?';
function parseAttrs(s) {
  const attrs = new Map();
  const re = new RegExp(ATTR_RE_SRC, 'g');
  for (let m = re.exec(s); m; m = re.exec(s)) {
    let v = m[2] === undefined ? '' : m[2];
    if (/^["']/.test(v)) v = v.slice(1, -1);
    const k = m[1].toLowerCase();
    if (!attrs.has(k)) attrs.set(k, v);
  }
  return attrs;
}

// The browser's normalisation of an attribute value that holds a URL: character references decoded, tabs and newlines
// removed, leading and trailing control characters and spaces trimmed. Shared by the src rule and the base rule.
export function normalizeUrl(written) {
  return decodeEntities(written).replace(/[\t\n\r]/g, '').replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, '');
}

// True when `written` (a src value as it stands in the source) names another origin, by the browser's rules.
export function isForeignSrc(written) {
  const url = normalizeUrl(written);
  return /^[\\/]{2}/.test(url) || /^(?:https?|data|blob):/i.test(url);
}

// True when `written` (a <base href> value as it stands in the source) has any URL scheme or is protocol-relative,
// after the same normalisation as a src. Root-relative (/x/), relative (x/, ./, ../x/) and empty values are not
// foreign. Any scheme counts, not only the four a script src is tested for: a base with a javascript: or ftp: href
// still breaks every relative URL on the page.
export function isForeignBase(written) {
  const url = normalizeUrl(written);
  return /^[\\/]{2}/.test(url) || /^[a-z][a-z0-9+.-]*:/i.test(url);
}

const showValue = (v) => v.replace(/\t/g, '\\t').replace(/\n/g, '\\n').replace(/\r/g, '\\r');
// A srcdoc value is a whole HTML document, so it is cut for printing: the first 80 characters (code points), then an
// ellipsis (U+2026). The cut is made on the raw value, before escaping, so an escape is never split.
const SRCDOC_SHOW_MAX = 80;
const showSrcdoc = (v) => {
  const chars = Array.from(v);
  return showValue(chars.length > SRCDOC_SHOW_MAX ? chars.slice(0, SRCDOC_SHOW_MAX).join('') + '…' : v);
};

// ------------------------------------------------------------------ the page scan
// Elements whose body a browser reads as TEXT, not markup, up to the matching end tag: script and style, the RCDATA
// elements textarea and title, the RAWTEXT elements xmp, iframe, noembed and noframes, and noscript (RAWTEXT when
// scripting is on, the case that matters here).
const RAW_TEXT = new Set(['script', 'style', 'textarea', 'title', 'xmp', 'iframe', 'noembed', 'noframes', 'noscript']);
const CLOSE_RE = new Map([...RAW_TEXT].map((n) => [n, new RegExp(`</${n}[\\s/>]`, 'ig')]));
const FOREIGN_END = /<\/(?:svg|math)[\s/>]/iy;
const CDATA_SHOW_MAX = 40;

// True when a start tag's attribute text ends with a `/` that the tokenizer reads as the self-closing flag. The `/` of
// an UNQUOTED value (`src=x/`, `src=/`) is part of the value, so it is not a mark: the attribute parser's own matches
// decide, and a match that reaches the end of the text swallowed that last `/`.
function endsSelfClosed(attrText) {
  if (!attrText.endsWith('/')) return false;
  const re = new RegExp(ATTR_RE_SRC, 'g');
  for (let m = re.exec(attrText); m; m = re.exec(attrText)) {
    if (m.index + m[0].length === attrText.length) return false;
  }
  return true;
}

// A min-heap of [position, svg/math depth] pairs, ordered by position.
function heapPush(h, item) {
  h.push(item);
  let k = h.length - 1;
  while (k > 0) {
    const up = (k - 1) >> 1;
    if (h[up][0] <= h[k][0]) break;
    [h[up], h[k]] = [h[k], h[up]];
    k = up;
  }
}
function heapPop(h) {
  const top = h[0];
  const last = h.pop();
  if (h.length) {
    h[0] = last;
    let k = 0;
    for (;;) {
      const l = 2 * k + 1;
      const r = l + 1;
      let m = k;
      if (l < h.length && h[l][0] < h[m][0]) m = l;
      if (r < h.length && h[r][0] < h[m][0]) m = r;
      if (m === k) break;
      [h[m], h[k]] = [h[k], h[m]];
      k = m;
    }
  }
  return top;
}

// Every foreign script src, every foreign <base href> and every element with a srcdoc attribute in `html`, as written,
// in document order: [{ kind: 'script' | 'base' | 'srcdoc' | 'cdata', value }].
//
// The page is read by SEVERAL readings at once and their findings are joined. A raw-text start tag has up to two:
//   skip     the body is text, up to the matching end tag (the HTML reading);
//   no-skip  the tag has no body and the content is read as markup (a browser reads it so when the tag ends with `/>`
//            in foreign content, and when the tag stands inside an open <svg> or <math>, which have no raw-text
//            elements except the integration points).
// The skip reading is always taken; the no-skip reading is added when the tag ends with `/>` or when an <svg> or
// <math> is open. So a reading is only ever ADDED: no reading can hide what another would report. The scan is a walk
// over positions, smallest first; the tokenizer has no state but the position and the svg/math depth, so each position
// is handled ONCE (the readings meet again and are not repeated): two readings that reach one position with different
// depths continue with the LARGER one, whose readings include those of the smaller (a deeper stack only adds the
// no-skip reading). A finding is reported once, in document order of its tag.
//
// The optional callbacks change no finding and no position. `onTag(name, attrs)` sees every start tag once (startTags below uses it). `onScript(attrs, body)` sees every <script> start tag once;
// `onTitle(body, depth)` sees every <title> start tag once, in document order, with its text (read by the skip reading) and
// the svg/math depth the tokenizer holds at it (inlineScripts and firstTitle below use them).
export function scanPageFindings(html, onScript, onTitle, onTag) {
  const found = [];
  const TAG = /<([a-zA-Z][^\s/>]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/y;
  const COMMENT_END = /--!?>/g;
  const closeCache = new Map();
  // The index of the end tag of `name` at or after `from`, or -1. Remembers the last answer: a later search that starts
  // inside the remembered stretch needs no new pass over the page.
  const findClose = (name, from) => {
    const c = closeCache.get(name);
    if (c && from >= c.from && (c.idx === -1 || from <= c.idx)) return c.idx;
    const re = CLOSE_RE.get(name);
    re.lastIndex = from;
    const e = re.exec(html);
    const idx = e ? e.index : -1;
    closeCache.set(name, { from, idx });
    return idx;
  };
  const heap = [];
  // Queue a reading at `p`, moved to the next `<` (the only place the tokenizer can act), so two readings that reach the
  // same markup from different offsets are ONE position and meet there.
  const go = (p, depth) => {
    const at = html.indexOf('<', p);
    if (at !== -1) heapPush(heap, [at, depth]);
  };
  go(0, 0);
  while (heap.length) {
    const [i, d0] = heapPop(heap);
    let depth = d0;
    while (heap.length && heap[0][0] === i) depth = Math.max(depth, heapPop(heap)[1]);
    const lt = i; // go() has put every queued position on a `<`
    if (html.startsWith('<!--', lt)) {
      // `<!-->` and `<!--->` are complete, empty comments; otherwise a comment ends at `-->` or `--!>`.
      if (html[lt + 4] === '>') { go(lt + 5, depth); continue; }
      if (html.startsWith('->', lt + 4)) { go(lt + 6, depth); continue; }
      COMMENT_END.lastIndex = lt + 4;
      const e = COMMENT_END.exec(html);
      if (!e) continue; // unclosed: the rest of the page is a comment
      go(e.index + e[0].length, depth);
      continue;
    }
    // THE CDATA RULE: the exact, case-sensitive `<![CDATA[` in markup context is a finding. Its text is then read as a
    // browser reads a CDATA section in svg/math: up to the first `]]>`, so a `<!--` inside it opens no comment and the
    // markup AFTER the section is judged as usual. With no `]]>` the tokenizer resumes right after the 9-character
    // start (it never hides the rest of the page). The page fails on the finding either way.
    if (html.startsWith('<![CDATA[', lt)) {
      found.push({ pos: lt, f: { kind: 'cdata', value: Array.from(html.slice(lt, lt + 80)).slice(0, CDATA_SHOW_MAX).join('') } });
      const end = html.indexOf(']]>', lt + 9);
      go(end === -1 ? lt + 9 : end + 3, depth);
      continue;
    }
    // An end tag </svg> or </math> closes one level (floor 0). Any other end tag is skipped as before.
    FOREIGN_END.lastIndex = lt;
    if (FOREIGN_END.test(html)) { go(lt + 2, Math.max(0, depth - 1)); continue; }
    TAG.lastIndex = lt;
    const m = TAG.exec(html);
    if (!m) { go(lt + 1, depth); continue; }
    const next = lt + m[0].length;
    const name = m[1].toLowerCase();
    // The optional `onTag(name, attrs)` callback sees every start tag once, with its attributes (first of a name wins); it changes no finding.
    if (onTag) onTag(name, parseAttrs(m[2]));
    // srcdoc, on ANY start tag (script, style and base included), whatever its value: the value is never read or
    // scanned. The cheap substring test is only a pre-filter; parseAttrs decides (the name must be exactly srcdoc).
    if (/srcdoc/i.test(m[2])) {
      const sd = parseAttrs(m[2]);
      if (sd.has('srcdoc')) found.push({ pos: lt, f: { kind: 'srcdoc', value: sd.get('srcdoc') } });
    }
    // <base> is judged wherever it stands: no special case for <svg> or <template>, it is a start tag like any other.
    if (name === 'base') {
      const attrs = parseAttrs(m[2]);
      if (attrs.has('href') && isForeignBase(attrs.get('href'))) found.push({ pos: lt, f: { kind: 'base', value: attrs.get('href') } });
      go(next, depth);
      continue;
    }
    const selfClosed = endsSelfClosed(m[2]);
    if (!RAW_TEXT.has(name)) {
      // A start tag <svg> or <math> that is not self-closed opens one level of foreign content.
      go(next, (name === 'svg' || name === 'math') && !selfClosed ? depth + 1 : depth);
      continue;
    }
    let scriptAttrs = null;
    if (name === 'script') {
      const attrs = parseAttrs(m[2]);
      scriptAttrs = attrs;
      // src (HTML), href and xlink:href (inline SVG) each load code; one finding per foreign attribute, in this order.
      for (const attr of ['src', 'href', 'xlink:href']) {
        if (attrs.has(attr) && isForeignSrc(attrs.get(attr))) found.push({ pos: lt, f: { kind: 'script', attr, value: attrs.get(attr) } });
      }
    }
    // Reading "skip": the body is text up to its own end tag (`</name` + white space, `/` or `>`); with no end tag the
    // rest of the page is the body and this reading ends. It continues at the closing tag's name.
    const close = findClose(name, next);
    // The optional `onScript` callback (used by inlineScripts below) sees every <script> start tag once, in document order,
    // with its attributes and its body read by this reading; it changes no finding and no position.
    if (onScript && scriptAttrs) onScript(scriptAttrs, html.slice(next, close === -1 ? html.length : close));
    if (onTitle && name === 'title') onTitle(html.slice(next, close === -1 ? html.length : close), depth);
    if (close !== -1) go(close + 2, depth);
    // Reading "no-skip": no body, the content is markup (self-closed tag, or inside open foreign content).
    if (selfClosed || depth > 0) go(next, depth);
  }
  found.sort((x, y) => x.pos - y.pos); // stable: the findings of one tag keep their order
  return found.map((x) => x.f);
}
// Every inline <script> in `html` (one with no src, href and xlink:href attribute), in document order, by this scanner's own
// tokenizer: [{ name: 'script', type, body }]. `type` is the attribute as written, or null when absent; `body` is the raw
// text up to the script's end tag (the rest of the page when there is none). Read-only: it reports no finding.
export function inlineScripts(html) {
  const out = [];
  scanPageFindings(html, (attrs, body) => {
    if (attrs.has('src') || attrs.has('href') || attrs.has('xlink:href')) return;
    out.push({ name: 'script', type: attrs.has('type') ? attrs.get('type') : null, body });
  });
  return out;
}
// The text, as written, of the first <title> element of `html` that is a real HTML-context element, or null: by this scanner's
// own tokenizer, so a <title> inside an HTML comment, inside the body of a raw-text element (script, style, textarea, xmp,
// iframe, noembed, noframes, noscript) or inside an <svg> or <math> element (svg depth above 0) is not one. A title with no
// end tag runs to the end of the page, as in a browser. Read-only: it reports no finding. Bound: it inherits the scanner's two
// readings of a self-closed raw-text tag (`<textarea/>`), so a title after one is read as a real title; and it does not know
// <template>, whose content a browser does not use as the page's title.
export function firstTitle(html) {
  let text = null;
  scanPageFindings(html, undefined, (body, depth) => { if (text === null && depth === 0) text = body; });
  return text;
}
// Every start tag of `html` that is a real markup-context tag by this scanner's own tokenizer (so none inside a comment or the text of
// a raw-text element, but the scanner's second reading of a raw-text tag inside svg/math is included), in document order:
// [{ name, attrs }] with `name` lower-cased and `attrs` a Map of lower-cased attribute name to its value as written without the
// quotes (the first of a repeated name wins). Read-only: it reports no finding.
export function startTags(html) {
  const out = [];
  scanPageFindings(html, undefined, undefined, (name, attrs) => out.push({ name, attrs }));
  return out;
}
// Every foreign src in `html`, as written, in document order (the script findings only).
export function scanPage(html) {
  return scanPageFindings(html).filter((f) => f.kind === 'script').map((f) => f.value);
}

// ------------------------------------------------------------------ self-test and CLI
export function selfTest() {
  const errors = [];
  const bad = scanPageFindings(SELF_TEST_BAD);
  const good = scanPageFindings(SELF_TEST_GOOD);
  const wantBad = [{ kind: 'base', value: 'https://base.example/' }, { kind: 'script', attr: 'src', value: 'https://cdn.example/x.js' }, { kind: 'script', attr: 'href', value: 'https://svg.example/x.js' }, { kind: 'srcdoc', value: '<script src=\'https://srcdoc.example/x.js\'></script>' }, { kind: 'cdata', value: '<![CDATA[x]]><textarea><!--</textarea><s' }, { kind: 'script', attr: 'src', value: 'https://rt.example/x.js' }, { kind: 'script', attr: 'src', value: 'https://sc.example/x.js' }];
  if (JSON.stringify(bad) !== JSON.stringify(wantBad)) errors.push(`the bad control was judged to hold ${JSON.stringify(bad)}, expected exactly ${JSON.stringify(wantBad)} (a comment, escaped text, a same-origin script, a script inside a srcdoc value and the text of a textarea are not findings of their own)`);
  if (good.length !== 0) errors.push(`the good control was judged to hold ${JSON.stringify(good)}, expected nothing`);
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
    console.error(`${NAME}: self-test FAILED, refusing to report a result it cannot trust`);
    for (const e of stErrors) console.error('  ' + e);
    return 1;
  }
  if (argv.includes('--self-test')) {
    console.log(`${NAME}: self-test ok (a script from another origin is reported; a comment, escaped text, an inline script and a same-origin src are not; any srcdoc is)`);
    return 0;
  }
  let root = path.resolve(path.dirname(SCRIPT_FILE), '..'); // never the cwd
  const ri = argv.indexOf('--root');
  if (ri !== -1) {
    if (!argv[ri + 1]) { console.error(`${NAME}: --root needs a directory`); return 2; }
    root = path.resolve(argv[ri + 1]);
  }
  const dist = path.join(root, 'dist');
  if (!existsSync(dist) || !statSync(dist).isDirectory()) {
    console.error(`${NAME}: refusing: ${root} has no dist/ directory (run \`npm run build\` first, or wrong --root?)`);
    return 2;
  }
  const pages = collectHtml(dist);
  if (pages.length === 0) {
    console.error(`${NAME}: refusing: no .html page under ${dist} (a scan of nothing is not a clean scan)`);
    return 2;
  }
  let failures = 0;
  let scripts = 0;
  let bases = 0;
  let srcdocs = 0;
  let cdatas = 0;
  for (const f of pages) {
    for (const hit of scanPageFindings(readFileSync(f.abs, 'utf8'))) {
      if (hit.kind === 'base') { console.log(`FOREIGN-BASE ${f.rel} href=${showValue(hit.value)}`); bases++; }
      else if (hit.kind === 'cdata') { console.log(`FOREIGN-CDATA ${f.rel} cdata=${showValue(hit.value)}`); cdatas++; }
      else if (hit.kind === 'srcdoc') { console.log(`FOREIGN-SRCDOC ${f.rel} srcdoc=${showSrcdoc(hit.value)}`); srcdocs++; }
      else { console.log(`FOREIGN-SCRIPT ${f.rel} ${hit.attr}=${showValue(hit.value)}`); scripts++; }
      failures++;
    }
  }
  if (scripts) console.log(HINT);
  if (bases) console.log(BASE_HINT);
  if (srcdocs) console.log(SRCDOC_HINT);
  if (cdatas) console.log(CDATA_HINT);
  console.log(`${NAME}: scanned ${pages.length} page${pages.length === 1 ? '' : 's'}, ${failures} failure${failures === 1 ? '' : 's'}`);
  return failures ? 1 : 0;
}

// import.meta.url is a REAL path, so compare real paths: a script reached through a symlink must still run,
// never exit 0 having printed nothing.
function isEntryPoint() {
  if (!process.argv[1]) return false;
  try { return realpathSync(process.argv[1]) === realpathSync(SCRIPT_FILE); } catch { return false; }
}
if (isEntryPoint()) {
  process.exitCode = main(process.argv.slice(2));
}
