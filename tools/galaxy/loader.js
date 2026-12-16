// atlas loader: data without network requests (works from file://).
// Defines two globals: __atlasData(path, value) and atlasFetch(path).
// Each data file is a script data/<path>.js that calls __atlasData.
// Plain script, ES2017, no dependencies.
(function () {
  var root = typeof window !== 'undefined' ? window : this;
  var store = new Map();   // path -> value (first one wins)
  var cache = new Map();   // path -> promise of a response (shared, failures kept)

  function __atlasData(path, value) {
    if (typeof path === 'string' && !store.has(path)) store.set(path, value);
  }

  function refused(path) {
    if (typeof path !== 'string' || path === '') return true;
    if (path.charAt(0) === '/' || path.indexOf('\\') >= 0) return true;
    if (/[\u0000-\u001f\u007f]/.test(path)) return true;
    // percent escapes (a browser reads %2e%2e as ..), query and fragment: data names never use them
    if (/[%?#]/.test(path)) return true;
    if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(path)) return true;
    var segs = path.split('/');
    for (var i = 0; i < segs.length; i++) {
      if (segs[i] === '' || segs[i] === '..') return true;
    }
    return false;
  }

  function copy(v) {
    return typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v));
  }

  function failure(status) {
    var msg = 'atlasFetch: ' + status;
    return {
      ok: false,
      status: status,
      json: function () { return Promise.reject(new Error(msg)); },
      text: function () { return Promise.reject(new Error(msg)); }
    };
  }

  function success(path) {
    var value = store.get(path);
    return {
      ok: true,
      status: 200,
      json: function () {
        if (typeof value === 'string') {
          return Promise.reject(new SyntaxError('atlasFetch: ' + path + ' is text, not JSON'));
        }
        try { return Promise.resolve(copy(value)); } catch (e) { return Promise.reject(e); }
      },
      text: function () {
        try {
          return Promise.resolve(typeof value === 'string' ? value : JSON.stringify(value));
        } catch (e) { return Promise.reject(e); }
      }
    };
  }

  function load(path) {
    return new Promise(function (resolve) {
      if (store.has(path)) { resolve(success(path)); return; }
      var tag = null;
      var done = false;
      function finish(res) {
        if (done) return;
        done = true;
        try {
          tag.onload = null;
          tag.onerror = null;
          document.head.removeChild(tag);
        } catch (e) { /* already gone */ }
        resolve(res);
      }
      try {
        tag = document.createElement('script');
        tag.onload = function () { finish(store.has(path) ? success(path) : failure(500)); };
        tag.onerror = function () { finish(failure(404)); };
        tag.src = 'data/' + path + '.js';   // relative URL: file:// and http both work
        document.head.appendChild(tag);
      } catch (e) {
        done = true;
        resolve(failure(500));
      }
    });
  }

  function atlasFetch(path) {
    try {
      if (refused(path)) return Promise.resolve(failure(400));
      if (!cache.has(path)) cache.set(path, load(path));
      return cache.get(path);
    } catch (e) {
      return Promise.resolve(failure(500));
    }
  }

  root.__atlasData = __atlasData;
  root.atlasFetch = atlasFetch;
}).call(this);
