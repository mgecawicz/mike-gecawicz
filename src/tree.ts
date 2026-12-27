/**
 * The Collatz tree: every number, joined to the next one on its way to 1.
 * Halve it if it's even; triple it and add one if it's odd.
 */
export type Tree = {
  value: number[];
  /** Index of the next number toward 1. Always smaller than the node's own index. */
  parent: Int32Array;
  depth: Int32Array;
  /** How many of the starting numbers pass through this node. */
  traffic: Int32Array;
  /** Node index of each starting number. */
  tips: number[];
  maxDepth: number;
};

export const next = (n: number) => (n % 2 === 0 ? n / 2 : 3 * n + 1);

export function buildTree(starts: number[]): Tree {
  const index = new Map([[1, 0]]);
  const value = [1];
  const parent = [-1];
  const depth = [0];
  const tips: number[] = [];
  for (const start of starts) {
    const path: number[] = [];
    let n = start;
    while (!index.has(n)) {
      path.push(n);
      n = next(n);
    }
    let at = index.get(n)!;
    for (const v of path.reverse()) {
      index.set(v, value.length);
      parent.push(at);
      depth.push(depth[at] + 1);
      at = value.length;
      value.push(v);
    }
    tips.push(at);
  }
  const traffic = new Int32Array(value.length);
  for (const t of tips) traffic[t]++;
  for (let i = value.length - 1; i > 0; i--) traffic[parent[i]] += traffic[i];
  return {
    value,
    parent: Int32Array.from(parent),
    depth: Int32Array.from(depth),
    traffic,
    tips,
    maxDepth: depth.reduce((a, b) => Math.max(a, b), 0),
  };
}
