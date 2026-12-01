/* savefile.js: the two profile download kinds. Written BEFORE the code (contract-first). The older kinds and the anchor, Blob and revoke rules are in savefile.test.mjs.
   CONTRACT
     F1  kind "profile" -> the name is exactly "riemann-profile.json": a fixed literal. No date is needed, none is read, and no argument reaches the name.
     F2  kind "unreadable-items" -> "riemann-profile-unreadable-<date>.json"; the date is checked as for the older kinds.
     F3  "notes" and "unreadable" keep their names and rules; every other kind is refused, prototype names included. */
import test from "node:test";
import assert from "node:assert/strict";
import { saveTextFile } from "../savefile.js";

function rig() {
  const log = [];
  const anchor = { click() { log.push(["click"]); } };
  const doc = { createElement(t) { log.push(["createElement", t]); return anchor; } };
  class FakeBlob { constructor(parts, opts) { log.push(["Blob", parts, opts]); } }
  const url = { createObjectURL() { log.push(["createObjectURL"]); return "blob-handle-1"; }, revokeObjectURL(u) { log.push(["revokeObjectURL", u]); } };
  return { log, anchor, args: (over) => ({ doc, text: "{}", url, Blob: FakeBlob, ...over }) };
}
const save = (over) => { const r = rig(); const res = saveTextFile(r.args(over)); return { ...r, res }; };
const refused = (over, why) => { const r = rig(); assert.throws(() => saveTextFile(r.args(over)), TypeError, why); assert.equal(r.log.length, 0, "nothing was created: " + why); };

test("F1 the profile download is named exactly riemann-profile.json, with no date given", () => {
  const r = save({ kind: "profile" });
  assert.deepEqual(r.res, { name: "riemann-profile.json" }); assert.equal(r.anchor.download, "riemann-profile.json"); assert.equal(r.anchor.href, "blob-handle-1");
  assert.deepEqual(r.log.find((e) => e[0] === "Blob").slice(1), [["{}"], { type: "application/json" }]);
  assert.deepEqual(r.log.map((e) => e[0]), ["Blob", "createObjectURL", "createElement", "click", "revokeObjectURL"]);
});
test("F1 nothing from any argument reaches the profile name: a good date, a bad date, a path-like date and extra arguments change nothing", () => {
  for (const over of [{ date: "2026-11-29" }, { date: "../../x" }, { date: 5 }, { date: null }, { date: { toString() { return "z"; } } }, { name: "y.json", prefix: "p-", filename: "f", download: "d", text: "evil.exe" }]) {
    const r = save({ kind: "profile", ...over }); assert.equal(r.res.name, "riemann-profile.json", JSON.stringify(over)); assert.equal(r.anchor.download, "riemann-profile.json");
  }
  const r = rig(); const args = r.args({ kind: "profile" }); Object.defineProperty(args, "date", { enumerable: true, get() { throw new Error("the date was read"); } });
  assert.deepEqual(saveTextFile(args), { name: "riemann-profile.json" });
});
test("F1 the profile kind still refuses a non-string text, a missing doc and an unusable url or Blob before anything is made", () => {
  for (const over of [{ text: undefined }, { text: 5 }, { doc: null }, { doc: {} }, { url: null }, { url: {} }, { Blob: 5 }]) refused({ kind: "profile", ...over }, JSON.stringify(over));
});
test("F2 the unreadable-items download carries the date", () => {
  const r = save({ kind: "unreadable-items", date: "2026-12-01" });
  assert.deepEqual(r.res, { name: "riemann-profile-unreadable-2026-12-01.json" }); assert.equal(r.anchor.download, "riemann-profile-unreadable-2026-12-01.json");
});
test("F2 the unreadable-items kind refuses a missing or malformed date before anything is made", () => {
  for (const date of [undefined, null, "", "2026-1-5", "2026-12-01 ", "2026-12-01\n", "2026-12-01/../x", 20261201, { toString() { return "2026-12-01"; } }]) refused({ kind: "unreadable-items", date }, String(date));
});
test("F3 the older kinds keep their names and still need a date", () => {
  assert.equal(save({ kind: "notes", date: "2026-12-01" }).res.name, "reader-notes-2026-12-01.json");
  assert.equal(save({ kind: "unreadable", date: "2026-12-01" }).res.name, "reader-notes-unreadable-2026-12-01.json");
  for (const kind of ["notes", "unreadable"]) refused({ kind }, kind + " without a date");
});
test("F3 every other kind is refused, prototype names and near misses included, with or without a date", () => {
  for (const kind of ["Profile", "profile ", "profile.json", "riemann-profile", "unreadable_items", "unreadable-item", "__proto__", "constructor", "toString", "valueOf", "hasOwnProperty", "isPrototypeOf", "", undefined, null, 5, ["profile"], { toString() { return "profile"; } }]) {
    refused({ kind, date: "2026-12-01" }, String(kind)); refused({ kind }, String(kind) + " without a date");
  }
});
