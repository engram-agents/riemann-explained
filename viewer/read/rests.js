// atlas rests: decoder for the EDG1 edge blocks (edges/header.json, edges/edges-NNN.bin.b64.txt).
// Defines one global: atlasRests(i, fetchFn) -> promise of
//   { ok: true, rests: [[star, flag], ...], usedBy: [[star, flag], ...] }   or   { ok: false, why }
// why: 'range' (i not an integer in [0, star_file_nodes)), 'load' (a file did not load),
//      'format' (header or block does not match the format). Never a throw, never a partial list.
// fetchFn defaults to the global atlasFetch. Plain script, ES2017, no dependencies.
(function () {
  var root = typeof window !== 'undefined' ? window : this;
  var states = new WeakMap();   // fetchFn -> { header: promise, blocks: Map(block number -> promise) }

  function fail(why) { return { ok: false, why: why }; }
  function bad() { throw bad; }   // any format problem: caught in decodeBlock
  function isInt(v) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v; }
  function pad3(n) { return ('000' + n).slice(-3); }

  // one fetch, never rejects: { v: value } or { err: 'load' }
  function get(f, path, kind) {
    return new Promise(function (resolve) {
      var p;
      try { p = f(path); } catch (e) { resolve({ err: 'load' }); return; }
      Promise.resolve(p).then(function (res) {
        if (!res || res.ok !== true) throw bad;
        return kind === 'json' ? res.json() : res.text();
      }).then(function (v) { resolve({ v: v }); }, function () { resolve({ err: 'load' }); });
    });
  }

  function parseHeader(h) {
    if (!h || typeof h !== 'object') return { err: 'format' };
    if (!isInt(h.block) || h.block < 1 || !isInt(h.star_file_nodes) || h.star_file_nodes < 1) return { err: 'format' };
    if (!Array.isArray(h.files)) return { err: 'format' };
    var sizes = new Map();   // 'NNN' -> expected decoded bytes, or null when the entry carries none
    for (var k = 0; k < h.files.length; k++) {
      var e = h.files[k];
      var m = e && typeof e.file === 'string' ? /^edges-(\d{3})\.bin$/.exec(e.file) : null;
      if (m) sizes.set(m[1], isInt(e.bytes) ? e.bytes : null);
    }
    return { v: { block: h.block, n: h.star_file_nodes, sizes: sizes } };
  }

  // a failure is cached only when it is a format failure (it will not change); 'load' is dropped so a retry can work
  function keep(cacheDrop, p) {
    p.then(function (r) { if (r.err === 'load') cacheDrop(p); });
    return p;
  }

  function getHeader(f, st) {
    if (!st.header) {
      var p = get(f, 'edges/header.json', 'json').then(function (r) { return r.err ? r : parseHeader(r.v); });
      st.header = keep(function (q) { if (st.header === q) st.header = null; }, p);
    }
    return st.header;
  }

  function readList(dv, len, pos, count, n) {
    var offEnd = pos + 4 * (count + 1);
    if (offEnd > len) bad();
    var off = [];
    for (var k = 0; k <= count; k++) {
      off.push(dv.getUint32(pos + 4 * k, true));
      if (k === 0 ? off[0] !== 0 : off[k] < off[k - 1]) bad();
    }
    var m = off[count];
    var tEnd = offEnd + 4 * m;
    var fEnd = tEnd + m;
    var end = fEnd + ((4 - (fEnd % 4)) % 4);   // flags are padded to a multiple of 4
    if (end > len) bad();
    var tg = [];
    var fl = [];
    for (var q = 0; q < m; q++) {
      var t = dv.getUint32(offEnd + 4 * q, true);
      var g = dv.getUint8(tEnd + q);
      if (t >= n || g < 1 || g > 3) bad();
      tg.push(t);
      fl.push(g);
    }
    return { off: off, tg: tg, fl: fl, end: end };
  }

  function decode(text, hdr, bn) {
    if (typeof text !== 'string') bad();
    var raw = atob(text.replace(/\s+/g, ''));   // throws on bad base64: caught as format
    var len = raw.length;
    var want = hdr.sizes.get(pad3(bn));
    if (want !== null && len !== want) bad();
    if (len < 12) bad();
    var bytes = new Uint8Array(len);
    for (var k = 0; k < len; k++) bytes[k] = raw.charCodeAt(k);
    var dv = new DataView(bytes.buffer);
    if (bytes[0] !== 69 || bytes[1] !== 68 || bytes[2] !== 71 || bytes[3] !== 49) bad();   // 'EDG1'
    var first = dv.getUint32(4, true);
    var count = dv.getUint32(8, true);
    if (first !== bn * hdr.block) bad();
    if (count !== Math.min(hdr.block, hdr.n - first)) bad();
    var out = readList(dv, len, 12, count, hdr.n);
    var inn = readList(dv, len, out.end, count, hdr.n);
    if (inn.end !== len) bad();   // trailing bytes beyond the padded length: refused
    return { first: first, out: out, inn: inn };
  }

  function getBlock(f, st, hdr, bn) {
    if (!st.blocks.has(bn)) {
      var p = get(f, 'edges/edges-' + pad3(bn) + '.bin.b64.txt', 'text').then(function (r) {
        if (r.err) return r;
        try { return { v: decode(r.v, hdr, bn) }; } catch (e) { return { err: 'format' }; }
      });
      st.blocks.set(bn, keep(function (q) { if (st.blocks.get(bn) === q) st.blocks.delete(bn); }, p));
    }
    return st.blocks.get(bn);
  }

  function slice(list, k) {
    var row = [];
    for (var p = list.off[k]; p < list.off[k + 1]; p++) row.push([list.tg[p], list.fl[p]]);
    return row;
  }

  function run(i, fetchFn) {
    var f = fetchFn === undefined ? root.atlasFetch : fetchFn;
    if (!isInt(i) || i < 0 || i > 9007199254740991) return Promise.resolve(fail('range'));
    if (typeof f !== 'function') return Promise.resolve(fail('load'));
    var st = states.get(f);
    if (!st) { st = { header: null, blocks: new Map() }; states.set(f, st); }
    return getHeader(f, st).then(function (h) {
      if (h.err) return fail(h.err);
      var hdr = h.v;
      if (i >= hdr.n) return fail('range');
      var bn = Math.floor(i / hdr.block);
      if (bn > 999 || !hdr.sizes.has(pad3(bn))) return fail('format');
      return getBlock(f, st, hdr, bn).then(function (b) {
        if (b.err) return fail(b.err);
        var k = i - b.v.first;
        return { ok: true, rests: slice(b.v.out, k), usedBy: slice(b.v.inn, k) };
      });
    });
  }

  function atlasRests(i, fetchFn) {
    try { return run(i, fetchFn); } catch (e) { return Promise.resolve(fail('load')); }
  }

  root.atlasRests = atlasRests;
}).call(this);
