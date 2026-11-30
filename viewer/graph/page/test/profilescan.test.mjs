/* profilescan.js: the SPAN SCANNER of the user profile file (profile design v1.2, section 2, "The span scanner", Zephyr's design read 11-30: "the one component that carries real risk").
   Written BEFORE the code (contract-first). Rulings: Ariadne profile-v1.md sha256 ba434f9f (v1.2); Zephyr's four conditions on kept sections (bounded, opaque, byte-equal, names).
   WHY IT EXISTS. A kept (unknown) section must be written back as the SAME BYTES it was read as: the store keeps each section's RAW TEXT sliced from the file, never a re-serialised copy. So something has to find, for each member of the file's "sections" object, exactly where its value starts and ends. That is a real JSON tokenizer, never a brace counter, a regex or a string search.
   CONTRACT
     scanProfile(text, opts?) -> { ok:true, parsed, members, sectionsStart, sectionsEnd }  or  { ok:false, code, message }.   It NEVER throws, for any input of any type.
       text is the file as one JS string (the caller decoded it as UTF-8); opts.byteLength is the file's size in bytes (default: the UTF-8 length of text). Offsets are in UTF-16 code units of text.
       parsed = JSON.parse(text). members = one entry per member of parsed.sections, in file order: { name, valueStart, valueEnd, raw } with raw === text.slice(valueStart, valueEnd) = EXACTLY the member's value text (no surrounding whitespace, no key, no comma).
       sectionsStart / sectionsEnd = the span of the "sections" object value itself, from its "{" to just after its "}".
     SC1  ORDER OF CHECKS. (1) a non-string text -> code "bad-input". (2) byte length above MAX_BYTES (10 MiB = 10*1024*1024) -> code "too-big", and JSON.parse is NOT called at all (a spy on JSON.parse sees zero calls). A file of exactly MAX_BYTES passes this check.
          (3) a leading U+FEFF (BOM) -> code "bom", JSON.parse not called. (4) JSON.parse throws (including RangeError on very deep nesting) -> code "not-json"; (4b) a parsed value nested deeper than MAX_DEPTH (512) -> "too-deep" (checked iteratively, so a 200000-deep file is a refusal, not a stack overflow). (5) the top value is not a plain object -> "not-object"; it has no "sections" member, or sections is not a plain object -> "no-sections".
          (6) duplicate keys: the same member name twice in ANY object of the file, at any depth, kept sections and extra top-level members included (after decoding escapes: "marks" and "mar\u006bs" are the SAME name) -> "duplicate-key". JSON.parse alone accepts these (last wins); the scanner must not (SC7).
          (7) a forbidden key (__proto__, constructor, prototype) as a member name at ANY depth of the file -> "forbidden-key". (8) a section name that does not match NAME_RE = /^[a-z][a-z0-9_]{0,31}$/ -> "bad-section-name".
          (9) scanner and parser must agree: the member names (and order) the scanner found in "sections" must equal Object.keys(parsed.sections), and the raw slices must each parse (JSON.parse) to a value deep-equal to parsed.sections[name]; any disagreement -> "scanner-disagree".
          The checks run in this order; the first failing one decides the code. Every refusal has a message: a non-empty plain string with no stack, no file text, no path.
     SC2  The tokenizer is a real one: it tracks string state and escapes. A section whose value holds braces, brackets, quotes, escaped quotes, backslashes, \\u escapes, \\u0000, newlines (escaped), CRLF between tokens, tabs, odd spacing, or the text of another section's name inside a string, gets the right span. Non-BMP characters (surrogate pairs) keep offsets right.
     SC3  It is iterative: a value nested 200000 deep does not overflow the stack; the answer is a refusal ("not-json" if JSON.parse itself throws, else "too-deep"), never a throw and never ok. Exports also MAX_DEPTH = 512.
     SC4  Pure: no module state, no I/O, no globals touched; the same text gives the same answer. JSON.parse is called ZERO times for a bad-input, too-big or bom refusal, ONCE for a file that does not parse, and for an accepted file once for the whole file plus once per member (the agreement check of step 9 re-parses each raw slice); never more.
     SC5  Hygiene of the source: it contains none of ".indexOf(", ".lastIndexOf(", ".match(", ".matchAll(", ".search(", ".split(", ".replace(", ".replaceAll(", ".includes(", "new RegExp" applied to the file text, no "eval(", "Function(", "innerHTML", "document", "window", "localStorage", "fetch(", "import(" , "require(". (The one regex NAME_RE is tested on short names only, never on the file text; a regex LITERAL for NAME_RE is allowed, so ".test(" is allowed.)
     SC7  WHOLE-FILE WALK (Sol's blocker, Ariadne 42935, Zephyr's rule 4a): one iterative tokenizer pass visits EVERY object member name and EVERY bracket of the whole text and reports { names, containers, maxDepth, forbidden, duplicate } (a repeated name in ANY object, compared after decoding escapes; forbidden = any decoded name in FORBIDDEN_KEYS; containers = objects and arrays counted, the top object included). too-deep, duplicate-key and forbidden-key come from THESE facts, not from JSON.parse's result (where a repeat hides the first value). The scanner then counts the same two totals on the parsed value (names = every object's keys; containers = every object and array) and the walk's numbers must EQUAL them, else "scanner-disagree". opts.walker (test-only, like opts.tokenizer) replaces the built-in walk; a walker that throws, returns a non-object or non-whole-number counts, or counts that differ from the parser's is "scanner-disagree"; it can NOT change a refusal the built-in facts decide.
     SC6  Exports exactly: scanProfile, MAX_BYTES, NAME_RE, FORBIDDEN_KEYS (frozen array of the three names). opts.tokenizer (a function (text) -> {name,valueStart,valueEnd}[] | throws) replaces the built-in tokenizer ONLY so a test can inject a faulty one (SC1 check 9); it is documented as test-only. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as ps from "../profilescan.js";

const { scanProfile, MAX_BYTES, MAX_DEPTH, NAME_RE, FORBIDDEN_KEYS } = ps;
const file = (sections, extra = "") => `{"format":"rdesk-profile","v":1,"saved":"2026-11-30T12:00:00Z"${extra},"sections":${sections}}`;
const OK = (text, opts) => { const r = scanProfile(text, opts); assert.equal(r.ok, true, r.ok ? "" : r.code + ": " + r.message); return r; };
const BAD = (text, code, opts) => { const r = scanProfile(text, opts); assert.equal(r.ok, false, "expected a refusal: " + code); assert.equal(r.code, code, r.message); assert.ok(typeof r.message === "string" && r.message.length > 0); assert.ok(!/\n\s+at /.test(r.message), "no stack in a message"); return r; };
const spyParse = (fn) => { const real = JSON.parse; let n = 0; JSON.parse = function (...a) { n += 1; return real.apply(this, a); }; try { fn(); } finally { JSON.parse = real; } return n; };
const checkSpans = (text, r) => { for (const m of r.members) { assert.equal(m.raw, text.slice(m.valueStart, m.valueEnd)); assert.deepEqual(JSON.parse(m.raw), r.parsed.sections[m.name]); } assert.equal(text.slice(r.sectionsStart, r.sectionsStart + 1), "{"); assert.equal(text.slice(r.sectionsEnd - 1, r.sectionsEnd), "}"); };

test("SC6 the exports are exactly scanProfile, MAX_BYTES, MAX_DEPTH, NAME_RE, FORBIDDEN_KEYS", () => {
  assert.deepEqual(Object.keys(ps).sort(), ["FORBIDDEN_KEYS", "MAX_BYTES", "MAX_DEPTH", "NAME_RE", "scanProfile"]);
  assert.equal(MAX_BYTES, 10 * 1024 * 1024); assert.equal(MAX_DEPTH, 512); assert.deepEqual([...FORBIDDEN_KEYS].sort(), ["__proto__", "constructor", "prototype"]); assert.ok(Object.isFrozen(FORBIDDEN_KEYS));
  assert.ok(NAME_RE.test("a") && NAME_RE.test("future_thing") && NAME_RE.test("a" + "b".repeat(31)));
  for (const bad of ["", "A", "Marks", "1a", "_a", "a-b", "a b", "é", "a" + "b".repeat(32)]) assert.ok(!NAME_RE.test(bad), JSON.stringify(bad));
});

test("SC1a a plain file: members in file order with exact raw slices", () => {
  const t = file('{"marks":{"v":1,"items":[]},"notes":{"v":1,"items":[]},"future_thing":{"x":[1,2,{"y":"z"}]}}');
  const r = OK(t); assert.deepEqual(r.members.map((m) => m.name), ["marks", "notes", "future_thing"]); checkSpans(t, r);
  assert.equal(r.members[2].raw, '{"x":[1,2,{"y":"z"}]}');
  const e = OK(file("{}")); assert.deepEqual(e.members, []); checkSpans(file("{}"), e);
});

test("SC2a odd spacing, tabs, CR and LF between tokens, key order: the slice is the value text only, byte for byte", () => {
  const sec = '{\r\n\t"marks" :\t{ "v" :1,\r\n "items"  : [ ] }  ,\n  "future_thing"\r\n:\r\n  {"b":1 ,"a" : [ 1 ,2 ] }\t}';
  const t = file(sec).replace('"sections":', '"sections"  :  '); const r = OK(t); checkSpans(t, r);
  assert.equal(r.members[0].raw, '{ "v" :1,\r\n "items"  : [ ] }'); assert.equal(r.members[1].raw, '{"b":1 ,"a" : [ 1 ,2 ] }');
});

test("SC2b a section full of braces, brackets, quotes, escapes, backslashes, \\u escapes, \\u0000 and the text of another section's name does not move any span", () => {
  const tricky = '{"s":"}{][\\"\\\\\\"}","t":"\\u007d\\u0022\\u0000","u":"\\nmarks\\":{","marks":"in an unrelated string","k\\u0065y":[["{"],"]"]}';
  const t = file('{"future_thing":' + tricky + ',"marks":{"v":1,"items":[]},"zz":"}"}'); const r = OK(t); checkSpans(t, r);
  assert.deepEqual(r.members.map((m) => m.name), ["future_thing", "marks", "zz"]); assert.equal(r.members[0].raw, tricky); assert.equal(r.members[2].raw, '"}"');
});

test("SC2c non-BMP characters (surrogate pairs) keep every offset right", () => {
  const t = file('{"a_one":"\u{1F600}\u{1F600}","b_two":{"k":"\u{10348}"},"c_three":[1]}', ',"written_by":"\u{1F680} reader"'); const r = OK(t); checkSpans(t, r);
  assert.deepEqual(r.members.map((m) => m.name), ["a_one", "b_two", "c_three"]);
});

test("SC1b names with escapes decode like the parser: \"mar\\u006bs\" is the section marks", () => {
  const t = file('{"mar\\u006bs":{"v":1,"items":[]}}'); const r = OK(t); assert.deepEqual(r.members.map((m) => m.name), ["marks"]); checkSpans(t, r);
});

test("SC1c bad input is a refusal, never a throw", () => {
  for (const x of [undefined, null, 5, {}, [], true, Symbol("s"), () => 1, new String("{}"), 10n]) { const r = scanProfile(x); assert.equal(r.ok, false); assert.equal(r.code, "bad-input"); assert.ok(r.message.length > 0); }
});

test("SC1d size: above 10 MiB is too-big BEFORE any parse; exactly 10 MiB is not refused for size", () => {
  const small = file("{}");
  let r; const n = spyParse(() => { r = scanProfile(small, { byteLength: MAX_BYTES + 1 }); }); assert.equal(r.ok, false); assert.equal(r.code, "too-big"); assert.equal(n, 0, "JSON.parse must not be called for a too-big file");
  const n2 = spyParse(() => { r = scanProfile("x".repeat(MAX_BYTES + 1)); }); assert.equal(r.code, "too-big"); assert.equal(n2, 0);
  const n3 = spyParse(() => { r = scanProfile(small, { byteLength: MAX_BYTES }); }); assert.equal(r.ok, true); assert.ok(n3 >= 1);
  const multi = "\u00e9".repeat(MAX_BYTES / 2 + 1); assert.equal(scanProfile(multi).code, "too-big", "the size is BYTES (UTF-8), not characters");
  BAD(small, "bad-input", { byteLength: "big" }) ;
});

test("SC1e a BOM is refused before any parse", () => {
  let r; const n = spyParse(() => { r = scanProfile("\uFEFF" + file("{}")); }); assert.equal(r.ok, false); assert.equal(r.code, "bom"); assert.equal(n, 0);
});

test("SC1f not JSON, and the order: too-big beats bom beats not-json", () => {
  for (const t of ["", "   ", "{", "{\"a\":}", "[1,2", "nul", "{'a':1}", "{\"format\":1,}"]) BAD(t, "not-json");
  assert.equal(scanProfile("\uFEFF{", { byteLength: MAX_BYTES + 1 }).code, "too-big"); assert.equal(scanProfile("\uFEFF{").code, "bom");
});

test("SC1g the top value must be an object with a sections object", () => {
  for (const t of ["[]", "5", "\"x\"", "null", "true", "[{\"sections\":{}}]"]) BAD(t, "not-object");
  for (const t of ["{}", "{\"format\":\"rdesk-profile\",\"v\":1}", "{\"sections\":[]}", "{\"sections\":null}", "{\"sections\":\"x\"}", "{\"sections\":5}"]) BAD(t, "no-sections");
});

test("SC1h duplicate keys refuse the file at the top level and inside sections, escapes decoded; JSON.parse alone would accept them", () => {
  const cases = ['{"v":1,"v":2,"sections":{}}', '{"sections":{},"sections":{}}', file('{"marks":{"v":1},"marks":{"v":2}}'), file('{"future_thing":1,"future_thing":2}'), file('{"marks":{"v":1},"mar\\u006bs":{"v":2}}'), '{"sec\\u0074ions":{},"sections":{}}'];
  for (const t of cases) { JSON.parse(t); BAD(t, "duplicate-key"); }
  BAD(file('{"marks":{"v":1,"v":1}}'), "duplicate-key");   // since Ariadne 42935 a repeat INSIDE a section's own value refuses too (see SC1p, SC7)
});

test("SC1i forbidden keys at any depth refuse the file", () => {
  const spots = [file('{"__proto__":{}}'), file('{"constructor":{}}'), file('{"prototype":1}'), file('{"marks":{"__proto__":{"x":1}}}'), file('{"marks":{"v":1,"items":[{"constructor":1}]}}'), file('{"future_thing":{"a":{"b":[{"prototype":true}]}}}'), '{"__proto__":{},"sections":{}}', file('{"mar\\u006bs":1}', ',"x":{"con\\u0073tructor":1}')];
  for (const t of spots) BAD(t, "forbidden-key");
  OK(file('{"future_thing":{"note":"__proto__ and constructor as TEXT are fine"}}'));
});

test("SC1j section names must match NAME_RE", () => {
  for (const name of ["Marks", "1a", "_a", "a-b", "a b", "", "a" + "b".repeat(32), "é"]) BAD(file("{" + JSON.stringify(name) + ":1}"), "bad-section-name");
  OK(file("{" + JSON.stringify("a" + "b".repeat(31)) + ":1}"));
});

test("SC1k scanner and parser must agree: a faulty tokenizer (wrong names, order, span, a dropped member) is a refusal", () => {
  const t = file('{"marks":{"v":1},"notes":{"v":2}}'); const good = scanProfile(t).members.map(({ name, valueStart, valueEnd }) => ({ name, valueStart, valueEnd }));
  const real = (x) => good.map((m) => ({ ...m }));
  assert.equal(scanProfile(t, { tokenizer: real }).ok, true);
  BAD(t, "scanner-disagree", { tokenizer: () => good.slice(1) });
  BAD(t, "scanner-disagree", { tokenizer: () => [good[1], good[0]] });
  BAD(t, "scanner-disagree", { tokenizer: () => [{ ...good[0], name: "notes" }, good[1]] });
  BAD(t, "scanner-disagree", { tokenizer: () => [{ ...good[0], valueEnd: good[0].valueEnd + 1 }, good[1]] });
  BAD(t, "scanner-disagree", { tokenizer: () => [{ ...good[0], valueStart: good[0].valueStart - 1 }, good[1]] });
  BAD(t, "scanner-disagree", { tokenizer: () => [...good, { name: "extra", valueStart: 0, valueEnd: 1 }] });
  BAD(t, "scanner-disagree", { tokenizer: () => { throw new Error("boom"); } });
  BAD(t, "scanner-disagree", { tokenizer: () => "not a list" });
});

test("SC1l each of the three agreement checks has a case only it can catch (so removing any ONE of them turns a cell red)", () => {
  // names/order/length/value are checked separately; a faulty tokenizer is built so exactly one of them is wrong
  const t = file('{"marks":{"a":{"b":1}},"notes":{"v":2}}'); const g = scanProfile(t).members.map(({ name, valueStart, valueEnd }) => ({ name, valueStart, valueEnd }));
  BAD(t, "scanner-disagree", { tokenizer: () => [g[0]] });                                              // LENGTH only: the first member right, the last one missing
  const inner = t.slice(g[0].valueStart, g[0].valueEnd); const innerStart = g[0].valueStart + inner.indexOf('{"b"');
  BAD(t, "scanner-disagree", { tokenizer: () => [{ ...g[0], valueStart: innerStart, valueEnd: innerStart + '{"b":1}'.length }, g[1]] });   // VALUE only: right names, order, count; a span that is valid JSON but the wrong value
  const same = file('{"marks":{"v":1},"notes":{"v":1}}'); const sg = scanProfile(same).members.map(({ name, valueStart, valueEnd }) => ({ name, valueStart, valueEnd }));
  BAD(same, "scanner-disagree", { tokenizer: () => [{ ...sg[0], name: "notes" }, { ...sg[1], name: "marks" }] });                            // NAMES only: equal values, so only the name comparison can see it
});

test("SC1m the test hook can only produce refusals: a padded span (valid JSON with whitespace around the value) is refused, the built-in spans are accepted", () => {
  const t = '{"sections":{"a_one": 1 ,"b_two":2}}'; const g = scanProfile(t).members.map(({ name, valueStart, valueEnd }) => ({ name, valueStart, valueEnd }));
  assert.equal(scanProfile(t, { tokenizer: () => g.map((m) => ({ ...m })) }).ok, true, "the exact built-in spans are accepted");
  BAD(t, "scanner-disagree", { tokenizer: () => [{ ...g[0], valueStart: g[0].valueStart - 1 }, g[1]] });                  // one space in front of the 1
  BAD(t, "scanner-disagree", { tokenizer: () => [{ ...g[0], valueEnd: g[0].valueEnd + 1 }, g[1]] });                      // one space after the 1
  BAD(t, "scanner-disagree", { tokenizer: () => [{ ...g[0], valueStart: g[0].valueStart - 1, valueEnd: g[0].valueEnd + 1 }, g[1]] });
  const r = scanProfile(t, { tokenizer: () => g }); for (const m of r.members) assert.equal(m.raw, m.raw.trim(), "an accepted raw slice has no surrounding whitespace");
});

test("SC1n opts is read once and only once per field: a byteLength getter that changes its answer cannot get a non-number past the check", () => {
  let reads = 0; const opts = { get byteLength() { reads += 1; return reads === 1 ? 5 : "zzz"; } };
  const r = scanProfile(file("{}"), opts); assert.equal(reads, 1, "byteLength is read exactly once"); assert.equal(r.ok, true);
  let reads2 = 0; const huge = { get byteLength() { reads2 += 1; return reads2 === 1 ? MAX_BYTES + 1 : 5; } };
  assert.equal(scanProfile(file("{}"), huge).code, "too-big"); assert.equal(reads2, 1);
  let t = 0; const tk = { get tokenizer() { t += 1; return undefined; } }; assert.equal(scanProfile(file("{}"), tk).ok, true); assert.ok(t <= 1, "tokenizer is read at most once");
});

test("SC1o opts must be absent, null or a plain object; anything else (a function, an array, a string, a number) is bad-input", () => {
  for (const o of [undefined, null, {}]) assert.equal(scanProfile(file("{}"), o).ok, true);
  for (const o of [() => 1, [], "x", 5, true, Symbol("s")]) BAD(file("{}"), "bad-input", o);
  const fnWith = Object.assign(() => 1, { byteLength: 2 ** 40 }); BAD(file("{}"), "bad-input", fnWith);
});

test("SC1p a repeated name is refused at EVERY depth, kept sections and extra top-level members included (Sol's blocker, Ariadne 42935): nothing the parser would discard can hide forbidden names or depth", () => {
  const rows = [
    file('{"kept":{"a":{"__proto__":{"x":1}},"a":0}}'),                                  // forbidden name under a repeat
    file('{"kept":[{"k":[{"prototype":1}],"k":2}]}'),                                   // inside an array of objects
    file("{}", ',"extra":{"a":{"constructor":1},"a":0}'),                                // an extra top-level member
    file('{"kept":{"k":' + "[".repeat(600) + "]".repeat(600) + ',"k":0}}'),              // 600 deep under a repeat (refused: the depth check fires first)
    file('{"kept":{"a":1,"a":2}}'),                                                      // plain repeat
    file('{"kept":{"a":1,"\\u0061":2}}'),                                              // the same name spelled with an escape
    file('{"marks":{"v":1,"items":[{"star":"A","star":"B"}]}}'),                         // inside a known section's item
    file('{"kept":{"x":[{"a":1},{"b":{"c":1,"c":2}}]}}'),                                // deep in an array of objects
    file('{"kept":{"a":{"a":{"a":{"b":1,"b":2}}}}}'),                                    // four levels down
  ];
  for (const t of rows) { JSON.parse(t); const r = scanProfile(t); assert.equal(r.ok, false, t.slice(0, 80)); assert.ok(["duplicate-key", "too-deep"].includes(r.code), r.code + " for " + t.slice(0, 80)); }
  assert.equal(scanProfile(rows[0]).code, "duplicate-key", "a repeat is refused before a forbidden name is looked at");
  assert.equal(scanProfile(rows[3]).code, "too-deep", "depth is decided before repeats");
  assert.equal(scanProfile(rows[4]).code, "duplicate-key");
});

test("SC1q the same name in DIFFERENT objects, or at different depths, is fine; forbidden names and depth are still found without any repeat", () => {
  OK(file('{"kept":{"a":{"k":1},"b":{"k":2},"c":[{"k":1},{"k":2}],"k":{"k":{"k":0}}}}'));
  OK(file('{"marks":{"v":1,"items":[{"star":"A","mark":"followed"},{"star":"B","mark":"objected"}]},"notes":{"v":1,"items":[]}}'));
  BAD(file('{"kept":{"a":{"__proto__":1}}}'), "forbidden-key"); BAD(file('{"kept":[[{"constructor":1}]]}'), "forbidden-key"); BAD(file('{"kept":{"prototype":[1]}}'), "forbidden-key");
  BAD(file('{"kept":' + "[".repeat(600) + "]".repeat(600) + "}"), "too-deep");
  BAD(file("{}", ',"x":{"__proto__":0}'), "forbidden-key");
});

test("SC1r a 50,000-member object is walked to its end: a repeated name or a forbidden name at the very end is still found", () => {
  const wide = "{" + Array.from({ length: 50000 }, (_, i) => '"k' + i + '":' + i).join(",");
  OK(file('{"kept":' + wide + "}}"));
  BAD(file('{"kept":' + wide + ',"k0":1}}'), "duplicate-key");
  BAD(file('{"kept":' + wide + ',"__proto__":1}}'), "forbidden-key");
});

test("SC1s the whole-file walk must AGREE with the parser (profile v1.5 rule 4a, Zephyr): its count of names and of containers equals the parser's totals; a planted walker that drops or invents one nested member is refused", () => {
  // the parser's totals, counted here by an independent iterative walk of JSON.parse's result: names = every object's keys, containers = every object and array (the top object included)
  const totals = (v) => { let names = 0, containers = 0; const st = [v]; while (st.length) { const x = st.pop(); if (x !== null && typeof x === "object") { containers += 1; if (Array.isArray(x)) { for (const y of x) st.push(y); } else { for (const k of Object.keys(x)) { names += 1; st.push(x[k]); } } } } return { names, containers }; };
  const t = file('{"marks":{"v":1,"items":[{"star":"A","step":null},{"star":"B","step":null}]},"future_thing":{"a":[1,{"b":2}],"c":{"d":{}}}}', ',"written_by":"x"');
  const real = scanProfile(t); assert.equal(real.ok, true); const want = totals(real.parsed); assert.ok(want.names > 10 && want.containers > 6);
  const honest = { names: want.names, containers: want.containers, maxDepth: 6, forbidden: false, duplicate: false };
  const withWalker = (w) => scanProfile(t, { walker: () => w });
  assert.equal(withWalker(honest).ok, true, "the built-in numbers are what an honest walker reports");
  BAD(t, "scanner-disagree", { walker: () => ({ ...honest, names: want.names - 1 }) });            // drops one nested member name
  BAD(t, "scanner-disagree", { walker: () => ({ ...honest, names: want.names + 1 }) });            // invents one
  BAD(t, "scanner-disagree", { walker: () => ({ ...honest, containers: want.containers - 1 }) });  // misses one container
  BAD(t, "scanner-disagree", { walker: () => ({ ...honest, containers: want.containers + 1 }) });
  for (const bad of [null, "x", 5, [], {}, { names: "3", containers: 1 }, { ...honest, names: -1 }, { ...honest, names: 1.5 }, { ...honest, containers: NaN }]) BAD(t, "scanner-disagree", { walker: () => bad });
  BAD(t, "scanner-disagree", { walker: () => { throw new Error("boom"); } });
  // a walker may not talk the scanner out of a refusal either: a hidden repeat, with a walker that reports the PARSER's (smaller) totals, is still a duplicate-key because the built-in facts decide that
  const hidden = file('{"kept":{"a":{"__proto__":1},"a":0}}'); assert.equal(scanProfile(hidden).code, "duplicate-key");
  // totals of the built-in walk equal the parser's on a spread of files (no planted anything)
  for (const f of [file("{}"), file('{"a_b":[]}'), file('{"a_b":[[],[[]],{}],"c":{"d":[{"e":[1,2,{"f":null}]}]}}'), t]) { const r = scanProfile(f); assert.equal(r.ok, true); const w = totals(r.parsed); assert.equal(scanProfile(f, { walker: () => ({ names: w.names, containers: w.containers, maxDepth: 1, forbidden: false, duplicate: false }) }).ok, true); }
});

test("SC3 a very deep value is a refusal, not a stack overflow or a throw", () => {
  const deep = (n, open, close) => open.repeat(n) + close.repeat(n);
  for (const t of [file('{"future_thing":' + deep(200000, "[", "]") + "}"), file('{"future_thing":' + "{\"a\":".repeat(100000) + "1" + "}".repeat(100000) + "}")]) { const r = scanProfile(t); assert.equal(r.ok, false); assert.ok(["not-json", "too-deep"].includes(r.code), r.code); }
  const at = (n) => file('{"future_thing":' + deep(n - 2, "[", "]") + "}");   // top object = depth 1, sections object = 2, then n-2 nested arrays: the deepest container has depth exactly n
  assert.equal(scanProfile(at(MAX_DEPTH)).ok, true); const over = scanProfile(at(MAX_DEPTH + 1)); assert.equal(over.ok, false); assert.equal(over.code, "too-deep");
});

test("SC4 pure: the same text gives the same answer; JSON.parse is called once for the file and once per member", () => {
  const t = file('{"marks":{"v":1,"items":[]},"future_thing":{"a":1}}');
  const a = scanProfile(t), b = scanProfile(t); assert.deepEqual(a, b);
  assert.equal(spyParse(() => scanProfile(t)), 1 + 2, "once for the file, once per member");
  assert.equal(spyParse(() => scanProfile("{")), 1); assert.equal(spyParse(() => scanProfile(5)), 0); assert.equal(spyParse(() => scanProfile("\uFEFF{")), 0);
});

test("SC7 never throws: 300 deterministic mutations of a valid file; an ok answer always has spans that concatenate and parse", () => {
  const base = file('{"marks":{"v":1,"items":[{"star":"A","mark":"followed"}]},"future_thing":{"a":"x\\"}"},"notes":{"v":1,"items":[]}}', ',"written_by":"t"');
  let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; const alphabet = '{}[]",:\\ \n\t01ab\u00e9\u{1F600}'; let oks = 0, bads = 0;
  for (let i = 0; i < 300; i++) {
    let t = base; const k = 1 + Math.floor(rnd() * 4);
    for (let j = 0; j < k; j++) { const p = Math.floor(rnd() * t.length), op = Math.floor(rnd() * 3), ch = alphabet[Math.floor(rnd() * alphabet.length)] || "x"; t = op === 0 ? t.slice(0, p) + ch + t.slice(p) : op === 1 ? t.slice(0, p) + t.slice(p + 1) : t.slice(0, p) + ch + t.slice(p + 1); }
    const r = scanProfile(t); assert.equal(typeof r.ok, "boolean");
    if (r.ok) { oks += 1; checkSpans(t, r); let prev = r.sectionsStart + 1; for (const m of r.members) { assert.ok(m.valueStart >= prev && m.valueEnd >= m.valueStart && m.valueEnd <= r.sectionsEnd); prev = m.valueEnd; } }
    else { bads += 1; assert.ok(typeof r.code === "string" && r.message.length > 0); }
  }
  assert.ok(oks > 10 && bads > 10, "the mutation set must exercise both outcomes: " + oks + " ok, " + bads + " refused");
});

test("SC5 source hygiene: no search, regex-on-text, eval, DOM, storage or network in profilescan.js", () => {
  const src = readFileSync(fileURLToPath(new URL("../profilescan.js", import.meta.url)), "utf8");
  for (const bad of [".indexOf(", ".lastIndexOf(", ".match(", ".matchAll(", ".search(", ".split(", ".replace(", ".replaceAll(", ".includes(", "new RegExp", "eval(", "Function(", "innerHTML", "document", "window", "localStorage", "fetch(", "import(", "require("]) assert.ok(!src.includes(bad), bad);
});
