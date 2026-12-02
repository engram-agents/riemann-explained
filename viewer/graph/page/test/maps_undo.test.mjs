/* startMap's undo (maps.js save()): a write whose read-back differs is undone. Written BEFORE any code change (contract-first).
   CONTRACT
     U1 nothing stored before, the read-back of the key differs from what was written: startMap answers { ok:false, code:"not-saved" } and the key rdesk.v1.map.<id> is ABSENT afterwards (read on a clean view of the store).
     U2 something stored before (a valid older map), the same failed read-back: the key holds the previous text byte for byte afterwards. */
import test from "node:test";
import assert from "node:assert/strict";
import { startMap, addStar } from "../maps.js";

const T0 = "2026-12-01T08:00:00.000Z", T1 = "2026-12-01T09:00:00.000Z";
const KEY = (id) => "rdesk.v1.map." + id;
/* setItem stores; with `lying` on, the FIRST getItem of `lie` after a setItem of it answers a different text (the read-back of the write), then the store is honest again, so the undo's own restore reads back true. The map .m is the clean view. */
class LyingStore {
  constructor() { this.m = new Map(); this.lie = null; this.lying = false; this.armed = false; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { if (!this.m.has(k)) return null; const v = this.m.get(k); if (this.lying && this.armed && k === this.lie) { this.armed = false; this.lying = false; return v + " "; } return v; }
  setItem(k, v) { this.m.set(k, String(v)); if (this.lying && k === this.lie) this.armed = true; }
  removeItem(k) { this.m.delete(k); }
}

test("U1 a NEW map whose read-back differs is not-saved and the key is ABSENT afterwards (the undo's remove branch)", () => {
  const s = new LyingStore(); s.lie = KEY("Name.a"); s.lying = true;
  const r = startMap(s, "Name.a", T0, "A");
  assert.equal(r.ok, false); assert.equal(r.code, "not-saved");
  s.lying = false;
  assert.equal(s.getItem(KEY("Name.a")), null, "no damaged bytes stay");
  assert.equal(s.m.has(KEY("Name.a")), false); assert.equal(s.m.size, 0);
});

test("U3 a NEW map, read-back differs, and the store takes no further write (full): the undo must REMOVE the key, not write over it; key ABSENT and no second setItem", () => {
  const s = new LyingStore(); s.lie = KEY("Name.a"); s.lying = true;
  let writes = 0; const set = s.setItem.bind(s);
  s.setItem = (k, v) => { writes += 1; if (writes > 1) throw Object.assign(new Error("quota"), { name: "QuotaExceededError" }); set(k, v); };
  const r = startMap(s, "Name.a", T0, "A");
  assert.equal(r.ok, false); assert.equal(r.code, "not-saved");
  s.lying = false;
  assert.equal(s.getItem(KEY("Name.a")), null, "the damaged bytes did not stay"); assert.equal(writes, 1, "the undo is a removal, not a second write");
});

test("U2 an OLDER valid map stored before: after the failed write the key holds the previous text byte for byte (the undo's restore branch)", () => {
  const s = new LyingStore();
  assert.equal(startMap(s, "Name.a", T0, "A").ok, true);
  const prev = s.m.get(KEY("Name.a"));
  s.lie = KEY("Name.a"); s.lying = true;
  const r = addStar(s, "Name.a", "Name.b", T1);
  assert.equal(r.ok, false); assert.equal(r.code, "not-saved");
  s.lying = false;
  assert.equal(s.getItem(KEY("Name.a")), prev, "the previous bytes came back");
});
