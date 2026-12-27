// Run: node --test src/tree.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildTree, next } from "./tree.ts";

const t = buildTree([27, 6, 7, 97, 1]);

test("every node's parent is its next Collatz number, and comes first", () => {
  for (let i = 1; i < t.value.length; i++) {
    assert.equal(t.value[t.parent[i]], next(t.value[i]));
    assert.ok(t.parent[i] < i);
  }
});

test("27 takes 111 steps", () => assert.equal(t.depth[t.tips[0]], 111));

test("every start passes through 1", () => assert.equal(t.traffic[0], 5));
