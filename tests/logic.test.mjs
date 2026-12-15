import test from "node:test";
import assert from "node:assert/strict";
import { isToolkitCompileCall, shouldUseIndex, patchGetDocuments } from "../scripts/logic.mjs";

const TOOLKIT_STACK = `Error
    at CompendiumCollection.getDocuments (patched)
    at Module.compileItems (http://localhost:30000/modules/wfrp4e-gm-toolkit/modules/utility.mjs:507:5)
    at Object.fn (http://localhost:30000/modules/wfrp4e-gm-toolkit/wfrp4e-gm-toolkit.mjs:75:29)`;
const OTHER_STACK = `Error
    at CompendiumCollection.getDocuments (patched)
    at Something.else (http://localhost:30000/modules/other/main.js:10:1)`;
const NAMESAKE_STACK = `Error
    at compileItems (http://localhost:30000/modules/some-other-module/util.mjs:1:1)`;

test("stack detection needs both compileItems and the toolkit path", () => {
  assert.equal(isToolkitCompileCall(TOOLKIT_STACK), true);
  assert.equal(isToolkitCompileCall(OTHER_STACK), false);
  assert.equal(isToolkitCompileCall(NAMESAKE_STACK), false);
  assert.equal(isToolkitCompileCall(undefined), false);
  // Firefox style frames
  assert.equal(isToolkitCompileCall("compileItems@http://x/modules/wfrp4e-gm-toolkit/modules/utility.mjs:507:5"), true);
});

test("shouldUseIndex: only enabled, Item pack, no query, toolkit caller", () => {
  const base = { enabled: true, packType: "Item", query: {}, getStack: () => TOOLKIT_STACK };
  assert.equal(shouldUseIndex(base), true);
  assert.equal(shouldUseIndex({ ...base, enabled: false }), false);
  assert.equal(shouldUseIndex({ ...base, packType: "Actor" }), false);
  assert.equal(shouldUseIndex({ ...base, query: { _id: "x" } }), false);
  assert.equal(shouldUseIndex({ ...base, getStack: () => OTHER_STACK }), false);
  assert.equal(shouldUseIndex({ ...base, query: undefined }), true);
});

test("stack is only built when needed", () => {
  let calls = 0;
  const getStack = () => { calls++; return TOOLKIT_STACK; };
  shouldUseIndex({ enabled: false, packType: "Item", query: {}, getStack });
  shouldUseIndex({ enabled: true, packType: "Actor", query: {}, getStack });
  shouldUseIndex({ enabled: true, packType: "Item", query: { a: 1 }, getStack });
  assert.equal(calls, 0);
});

function makeProto() {
  const log = { docs: 0, index: 0 };
  const proto = {
    async getDocuments(query = {}) { log.docs++; return [{ name: "Doc", type: "skill", full: true }]; },
    async getIndex(opts) { log.index++; return new Map([["a", { name: "Charm", type: "skill" }], ["b", { name: "Sword", type: "weapon" }]]); },
    metadata: { type: "Item" }
  };
  return { proto, log };
}

test("patched getDocuments: toolkit call gets index entries, others get real documents", async () => {
  const { proto, log } = makeProto();
  let stack = TOOLKIT_STACK;
  let fast = 0;
  const restore = patchGetDocuments(proto, { getStack: () => stack, onFast: () => fast++ });

  const r1 = await proto.getDocuments();
  assert.deepEqual(r1.map((e) => e.name), ["Charm", "Sword"]);
  assert.equal(log.docs, 0); assert.equal(fast, 1);
  // the toolkit then filters by type and sorts by name
  assert.deepEqual(r1.filter((i) => i.type === "skill").map((i) => i.name), ["Charm"]);

  stack = OTHER_STACK;
  const r2 = await proto.getDocuments();
  assert.equal(r2[0].full, true); assert.equal(log.docs, 1);

  restore();
  stack = TOOLKIT_STACK;
  await proto.getDocuments();
  assert.equal(log.docs, 2);
});

test("patched getDocuments: disabled setting passes through", async () => {
  const { proto, log } = makeProto();
  patchGetDocuments(proto, { isEnabled: () => false, getStack: () => TOOLKIT_STACK });
  await proto.getDocuments();
  assert.equal(log.docs, 1);
});

test("patched getDocuments: arguments are forwarded", async () => {
  const proto = { metadata: { type: "Item" }, async getDocuments(q) { return q; }, async getIndex() { return new Map(); } };
  patchGetDocuments(proto, { getStack: () => OTHER_STACK });
  assert.deepEqual(await proto.getDocuments({ _id: "x" }), { _id: "x" });
});
