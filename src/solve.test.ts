// Run: node --test src/solve.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { advanceAt, solveLine, type Advance } from "./solve.ts";

const line: Advance[] = [
  [0.4, 0.7, 1],
  [0.2, 0.3, 0.5],
  [0.4, 0.6, 0.9],
];
const total = (s: number[]) => s.reduce((t, x, i) => t + advanceAt(line[i], x), 0);

test("the line keeps its width however hard a letter is pressed", () => {
  for (const wants of [[1, 1, 1], [9, 1, 1], [0.1, 1, 5]]) {
    assert.ok(Math.abs(total(solveLine(line, wants, 1.6)) - 1.6) < 1e-3);
  }
});

test("a pressed letter gains what the others lose", () => {
  const rest = solveLine(line, [1, 1, 1], 1.6);
  const pressed = solveLine(line, [3, 1, 1], 1.6);
  assert.ok(pressed[0] > rest[0] && pressed[2] < rest[2]);
});

test("stretch never leaves the font's range", () => {
  for (const width of [0.1, 1.6, 9]) {
    for (const s of solveLine(line, [1, 1, 1], width)) assert.ok(s >= 50 && s <= 150);
  }
});
