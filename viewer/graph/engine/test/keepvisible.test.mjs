// handle.keepVisible(id, pad?): a short pan that brings a visible node fully into the stage, never a zoom, and no move at all when the node is already fully inside
// (the page's tray calls it when it opens, snaps or the window changes: a layout change, not a zoom change).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createController } from "../controller.js";
import { recordingView } from "./helpers.mjs";

const spec = (id, over = {}) => ({ id, childCount: 0, links: [], parentLinksTo: false, path: [id], data: null, ...over });
const kid = (parent, id) => spec(id, { path: [parent, id] });

async function start(size = { w: 390, h: 844 }, roots = [spec("a", { childCount: 1 }), spec("b"), spec("c")]) {
  const view = recordingView(size);
  let camCalls = 0;
  const set = view.setCamera;
  view.setCamera = (c) => { camCalls++; set(c); };
  const ctl = createController({ roots, fitOnStart: false, loadChildren: async (id) => [kid(id, id + "-x")] }, view);
  await ctl.ready;
  return { ctl, view, size, calls: () => camCalls };
}
const screen = (ctl, id) => { const n = ctl.node(id), c = ctl.camera(); return { l: c.tx + n.x * c.k, r: c.tx + (n.x + n.w) * c.k, t: c.ty + n.y * c.k, b: c.ty + (n.y + n.h) * c.k, w: n.w * c.k, h: n.h * c.k }; };
const inside = (s, size) => s.l >= -1e-9 && s.t >= -1e-9 && s.r <= size.w + 1e-9 && s.b <= size.h + 1e-9;
const PAD = 12;

test("a node already fully inside the stage: no camera move at all, true", async () => {
  const { ctl, size, calls } = await start({ w: 2000, h: 2000 });
  const before = ctl.camera(), n0 = calls();
  for (const id of ["a", "b", "c"]) { assert.ok(inside(screen(ctl, id), size), "the setup keeps " + id + " inside"); assert.equal(ctl.keepVisible(id), true); }
  assert.deepEqual(ctl.camera(), before);
  assert.equal(calls(), n0, "setCamera was not even called");
});

test("a node cut off at the right: a pan to the left by the least amount, its right edge PAD inside, k and ty unchanged", async () => {
  const { ctl, size } = await start({ w: 2000, h: 2000 });
  const id = "c", s0 = screen(ctl, id), before = ctl.camera();
  size.w = Math.round(s0.r - 40);                  // the stage got narrower (a tray opened beside it): the node's right edge is 40 px outside
  assert.ok(!inside(screen(ctl, id), size));
  assert.equal(ctl.keepVisible(id), true);
  const s = screen(ctl, id), c = ctl.camera();
  assert.equal(c.k, before.k, "no zoom");
  assert.equal(c.ty, before.ty, "no vertical move");
  assert.ok(Math.abs(s.r - (size.w - PAD)) < 1e-6, "right edge at the pad: " + s.r + " vs " + (size.w - PAD));
  assert.ok(c.tx < before.tx, "moved left");
});

test("a node cut off at the bottom and at the top: a vertical pan only", async () => {
  const { ctl, size } = await start({ w: 2000, h: 2000 });
  const before = ctl.camera();
  ctl.panBy(0, size.h - 20 - screen(ctl, "b").t);        // the world moved so that only 20 px of the node's top are inside
  assert.ok(!inside(screen(ctl, "b"), size));
  const moved = ctl.camera();
  assert.equal(ctl.keepVisible("b"), true);
  let c = ctl.camera(), s = screen(ctl, "b");
  assert.equal(c.k, before.k); assert.equal(c.tx, moved.tx, "no sideways move");
  assert.ok(Math.abs(s.b - (size.h - PAD)) < 1e-6, "bottom edge at the pad: " + s.b);
  ctl.panBy(0, -(screen(ctl, "b").b + 50));
  assert.ok(screen(ctl, "b").b < 0, "above the stage");
  assert.equal(ctl.keepVisible("b"), true);
  assert.ok(Math.abs(screen(ctl, "b").t - PAD) < 1e-6, "top edge at the pad");
});

test("a node larger than the stage: its top left corner is put at the pad, k unchanged", async () => {
  const { ctl, size } = await start({ w: 2000, h: 2000 });
  size.w = 120; size.h = 60;                         // smaller than a node
  const before = ctl.camera();
  assert.equal(ctl.keepVisible("a"), true);
  const s = screen(ctl, "a");
  assert.equal(ctl.camera().k, before.k);
  assert.ok(Math.abs(s.l - PAD) < 1e-6 && Math.abs(s.t - PAD) < 1e-6, "left " + s.l + " top " + s.t);
});

test("a node larger than the stage whose left edge is already inside: its left edge goes to the pad, not its right edge", async () => {
  const { ctl, size } = await start({ w: 2000, h: 2000 });
  size.w = 120; size.h = 60;
  ctl.panBy(50 - screen(ctl, "a").l, 30 - screen(ctl, "a").t);       // left 50, top 30: both inside, the right and bottom edges are not
  const before = ctl.camera();
  assert.equal(ctl.keepVisible("a"), true);
  const s = screen(ctl, "a");
  assert.equal(ctl.camera().k, before.k);
  assert.ok(Math.abs(s.l - PAD) < 1e-6 && Math.abs(s.t - PAD) < 1e-6, "left " + s.l + " top " + s.t);
});

test("a node that fits the stage but not with the pad: brought just inside (no cut), not pushed by the pad", async () => {
  const { ctl, size } = await start({ w: 2000, h: 2000 });
  size.w = 310; size.h = 2000;                       // a node is 300 wide: it fits 310, it does not fit 310 less two pads
  ctl.panBy(-5 - screen(ctl, "a").l, 0);             // its left edge 5 px outside
  assert.equal(ctl.keepVisible("a"), true);
  const s = screen(ctl, "a");
  assert.ok(Math.abs(s.l) < 1e-6 && s.r <= size.w + 1e-6, "left " + s.l + " right " + s.r);
});

test("a node only a little larger than the stage (300 in 290), its left edge inside: its left edge goes to the pad, never off the left", async () => {
  const { ctl, size } = await start({ w: 2000, h: 2000 });
  size.w = 290;
  ctl.panBy(20 - screen(ctl, "a").l, 0);
  assert.equal(ctl.keepVisible("a"), true);
  const s = screen(ctl, "a");
  assert.ok(Math.abs(s.l - PAD) < 1e-6, "left " + s.l);
});

test("a node exactly as large as the stage less two pads, cut at the left: the pad is kept on both sides", async () => {
  const { ctl, size } = await start({ w: 2000, h: 2000 });
  size.w = 300 + 2 * PAD;                            // a node is 300 wide: it fits with the pad exactly
  ctl.panBy(-10 - screen(ctl, "a").l, 0);
  assert.equal(ctl.keepVisible("a"), true);
  const s = screen(ctl, "a");
  assert.ok(Math.abs(s.l - PAD) < 1e-6 && Math.abs(s.r - (size.w - PAD)) < 1e-6, "left " + s.l + " right " + s.r);
});

test("each axis on its own: a node larger than the stage across but inside down moves across only", async () => {
  const { ctl, size } = await start({ w: 2000, h: 2000 });
  size.w = 280; size.h = 2000;                       // 300 wide is larger than 280; the height is far inside
  ctl.panBy(40 - screen(ctl, "a").l, 200 - screen(ctl, "a").t);
  const before = ctl.camera();
  assert.equal(ctl.keepVisible("a"), true);
  const c = ctl.camera(), s = screen(ctl, "a");
  assert.equal(c.ty, before.ty, "the vertical axis is untouched");
  assert.equal(c.k, before.k);
  assert.ok(Math.abs(s.l - PAD) < 1e-6, "left " + s.l);
});

test("a node inside the stage but nearer than the pad to an edge is left alone (no camera call)", async () => {
  const { ctl, size, calls } = await start({ w: 2000, h: 2000 });
  size.w = 2000;
  ctl.panBy(3 - screen(ctl, "a").l, 3 - screen(ctl, "a").t);
  const before = ctl.camera(), n0 = calls();
  assert.equal(ctl.keepVisible("a"), true);
  assert.deepEqual(ctl.camera(), before);
  assert.equal(calls(), n0);
});

test("a child that was open and then closed is not visible: false, and nothing moves", async () => {
  const { ctl } = await start();
  assert.equal(await ctl.open("a"), true);
  assert.equal(ctl.keepVisible("a-x"), true);
  assert.equal(ctl.close("a"), true);
  const before = ctl.camera();
  assert.equal(ctl.keepVisible("a-x"), false);
  assert.deepEqual(ctl.camera(), before);
});

test("the pad argument: 0 puts the edge on the stage edge; a bad pad is a TypeError and moves nothing", async () => {
  const { ctl, size } = await start({ w: 2000, h: 2000 });
  const s0 = screen(ctl, "c");
  size.w = Math.round(s0.r - 40);
  const before = ctl.camera();
  for (const bad of [-1, NaN, Infinity, "12", null]) assert.throws(() => ctl.keepVisible("c", bad), TypeError);
  assert.deepEqual(ctl.camera(), before);
  assert.equal(ctl.keepVisible("c", 0), true);
  assert.ok(Math.abs(screen(ctl, "c").r - size.w) < 1e-6);
});

test("an unknown id, a node that is not visible, a non-id and a destroyed graph: false, nothing moves", async () => {
  const { ctl, size } = await start();
  const before = ctl.camera();
  for (const bad of ["nope", "a-x", 7, null, undefined, {}]) assert.equal(ctl.keepVisible(bad), false);   // a-x is a child of a closed node: not visible
  assert.deepEqual(ctl.camera(), before);
  assert.equal(await ctl.open("a"), true);
  const mid = ctl.camera();
  assert.equal(ctl.keepVisible("a-x"), true, "visible once its parent is open");
  assert.equal(ctl.camera().k, mid.k);
  ctl.destroy();
  assert.equal(ctl.keepVisible("a"), false);
  void size;
});

test("a stage with no area: false and no move", async () => {
  const { ctl, size } = await start({ w: 2000, h: 2000 });
  size.w = 0; size.h = 0;
  const before = ctl.camera();
  assert.equal(ctl.keepVisible("a"), false);
  assert.deepEqual(ctl.camera(), before);
});
