import { describe, it, expect } from 'vitest';
import { UnionFind } from '../../src/18-disjoint-sets/union-find';

describe('UnionFind', () => {
  // ── makeSet & basic properties ──────────────────────────────────

  it('creates singleton sets', () => {
    const uf = new UnionFind<number>();
    uf.makeSet(1);
    uf.makeSet(2);
    uf.makeSet(3);

    expect(uf.size).toBe(3);
    expect(uf.componentCount).toBe(3);
  });

  it('makeSet is idempotent for existing elements', () => {
    const uf = new UnionFind<number>();
    uf.makeSet(1);
    uf.makeSet(1);
    uf.makeSet(1);

    expect(uf.size).toBe(1);
    expect(uf.componentCount).toBe(1);
  });

  it('works with string elements', () => {
    const uf = new UnionFind<string>();
    uf.makeSet('a');
    uf.makeSet('b');
    uf.makeSet('c');

    expect(uf.size).toBe(3);
    expect(uf.componentCount).toBe(3);
  });

  // ── find ──────────────────────────────────────────────────────

  it('find returns the element itself for a singleton set', () => {
    const uf = new UnionFind<number>();
    uf.makeSet(42);

    expect(uf.find(42)).toBe(42);
  });

  it('find throws for an element not in any set', () => {
    const uf = new UnionFind<number>();

    expect(() => uf.find(99)).toThrow('Element not found in any set');
  });

  // ── union ─────────────────────────────────────────────────────

  it('union merges two singleton sets', () => {
    const uf = new UnionFind<number>();
    uf.makeSet(1);
    uf.makeSet(2);

    const merged = uf.union(1, 2);

    expect(merged).toBe(true);
    expect(uf.componentCount).toBe(1);
    expect(uf.connected(1, 2)).toBe(true);
  });

  it('union returns false when elements are already in the same set', () => {
    const uf = new UnionFind<number>();
    uf.makeSet(1);
    uf.makeSet(2);
    uf.union(1, 2);

    expect(uf.union(1, 2)).toBe(false);
    expect(uf.componentCount).toBe(1);
  });

  it('union chains multiple sets together', () => {
    const uf = new UnionFind<number>();
    for (let i = 0; i < 5; i++) uf.makeSet(i);

    uf.union(0, 1);
    uf.union(2, 3);
    uf.union(0, 3);

    expect(uf.componentCount).toBe(2); // {0,1,2,3} and {4}
    expect(uf.connected(0, 2)).toBe(true);
    expect(uf.connected(1, 3)).toBe(true);
    expect(uf.connected(0, 4)).toBe(false);
  });

  it('union throws when an element is not in any set', () => {
    const uf = new UnionFind<number>();
    uf.makeSet(1);

    expect(() => uf.union(1, 2)).toThrow('Element not found in any set');
    expect(() => uf.union(3, 1)).toThrow('Element not found in any set');
  });

  // ── connected ─────────────────────────────────────────────────

  it('connected returns false for elements in different sets', () => {
    const uf = new UnionFind<number>();
    uf.makeSet(1);
    uf.makeSet(2);

    expect(uf.connected(1, 2)).toBe(false);
  });

  it('connected returns true for element with itself', () => {
    const uf = new UnionFind<number>();
    uf.makeSet(1);

    expect(uf.connected(1, 1)).toBe(true);
  });

  // ── path compression ──────────────────────────────────────────

  it('path compression flattens long chains', () => {
    const uf = new UnionFind<number>();
    // Build a chain: 0 <- 1 <- 2 <- 3 <- 4
    for (let i = 0; i < 10; i++) uf.makeSet(i);

    // Sequential unions to create a potentially deep structure.
    for (let i = 1; i < 10; i++) {
      uf.union(i - 1, i);
    }

    // All elements should share the same root.
    const root = uf.find(0);
    for (let i = 1; i < 10; i++) {
      expect(uf.find(i)).toBe(root);
    }

    expect(uf.componentCount).toBe(1);
  });

  // ── the book's trace and the invariants proved in the text ────

  // The trace and the lemmas in the book are about the parent and rank maps,
  // which are private; read them for testing only.
  const internals = (uf: UnionFind<number>) =>
    uf as unknown as { parent: Map<number, number>; rank: Map<number, number> };
  const parents = (uf: UnionFind<number>) =>
    [...internals(uf).parent.entries()].map(([x, p]) => `${x}→${p}`).join(' ');
  const ranks = (uf: UnionFind<number>) =>
    [...internals(uf).rank.entries()].map(([x, r]) => `${x}:${r}`).join(' ');

  it('reproduces the trace from the book', () => {
    const uf = new UnionFind<number>();
    for (let i = 0; i < 8; i++) uf.makeSet(i);

    const unions: [number, number, string, string][] = [
      [
        0,
        1,
        '0→0 1→0 2→2 3→3 4→4 5→5 6→6 7→7',
        '0:1 1:0 2:0 3:0 4:0 5:0 6:0 7:0',
      ],
      [
        2,
        3,
        '0→0 1→0 2→2 3→2 4→4 5→5 6→6 7→7',
        '0:1 1:0 2:1 3:0 4:0 5:0 6:0 7:0',
      ],
      [
        4,
        5,
        '0→0 1→0 2→2 3→2 4→4 5→4 6→6 7→7',
        '0:1 1:0 2:1 3:0 4:1 5:0 6:0 7:0',
      ],
      [
        6,
        7,
        '0→0 1→0 2→2 3→2 4→4 5→4 6→6 7→6',
        '0:1 1:0 2:1 3:0 4:1 5:0 6:1 7:0',
      ],
      [
        0,
        2,
        '0→0 1→0 2→0 3→2 4→4 5→4 6→6 7→6',
        '0:2 1:0 2:1 3:0 4:1 5:0 6:1 7:0',
      ],
      [
        4,
        6,
        '0→0 1→0 2→0 3→2 4→4 5→4 6→4 7→6',
        '0:2 1:0 2:1 3:0 4:2 5:0 6:1 7:0',
      ],
      [
        0,
        4,
        '0→0 1→0 2→0 3→2 4→0 5→4 6→4 7→6',
        '0:3 1:0 2:1 3:0 4:2 5:0 6:1 7:0',
      ],
    ];
    let components = 8;
    for (const [x, y, parent, rank] of unions) {
      expect(uf.union(x, y)).toBe(true);
      components--;
      expect(parents(uf)).toBe(parent);
      expect(ranks(uf)).toBe(rank);
      expect(uf.componentCount).toBe(components);
    }

    const finalRanks = ranks(uf);
    expect(uf.find(7)).toBe(0);
    expect(parents(uf)).toBe('0→0 1→0 2→0 3→2 4→0 5→4 6→0 7→0');
    expect(uf.find(3)).toBe(0);
    expect(parents(uf)).toBe('0→0 1→0 2→0 3→0 4→0 5→4 6→0 7→0');
    // Path compression does not change ranks.
    expect(ranks(uf)).toBe(finalRanks);
  });

  it('keeps the rank invariants of Lemma 18.2 and Corollary 18.3', () => {
    // Deterministic pseudo-random generator (Park–Miller), so failures are
    // reproducible.
    let seed = 12345;
    const random = (k: number) => {
      seed = (seed * 48271) % 2147483647;
      return seed % k;
    };
    const n = 200;
    const uf = new UnionFind<number>();
    for (let i = 0; i < n; i++) uf.makeSet(i);
    const { parent, rank } = internals(uf);
    const maxRank = Math.floor(Math.log2(n));
    const violations: string[] = [];

    for (let op = 0; op < 2000; op++) {
      if (random(2) === 0) uf.union(random(n), random(n));
      else uf.find(random(n));
      if (op % 10 !== 0) continue;

      const treeSize = new Map<number, number>();
      for (let x = 0; x < n; x++) {
        const p = parent.get(x)!;
        // Ranks strictly increase toward the root and never exceed floor(log2 n).
        if (p !== x && rank.get(x)! >= rank.get(p)!) {
          violations.push(`op ${op}: rank(${x}) >= rank(parent)`);
        }
        if (rank.get(x)! > maxRank) violations.push(`op ${op}: rank(${x})`);
        let root = x;
        while (parent.get(root) !== root) root = parent.get(root)!;
        treeSize.set(root, (treeSize.get(root) ?? 0) + 1);
      }
      // A root of rank r has at least 2^r nodes in its tree.
      for (const [root, size] of treeSize) {
        if (size < 2 ** rank.get(root)!) {
          violations.push(`op ${op}: root ${root} has ${size} nodes`);
        }
      }
    }
    expect(violations).toEqual([]);
    expect(uf.componentCount).toBeLessThan(n); // the sequence did merge sets
  });

  it('builds a tree of height log2(n) when equal-rank trees are merged in pairs', () => {
    const k = 6;
    const n = 2 ** k;
    const uf = new UnionFind<number>();
    for (let i = 0; i < n; i++) uf.makeSet(i);
    // Merge pairs, then pairs of pairs, and so on; every union links two roots.
    for (let step = 1; step < n; step *= 2) {
      for (let i = 0; i < n; i += 2 * step) uf.union(i, i + step);
    }
    const { parent, rank } = internals(uf);
    let depth = 0;
    for (let x = n - 1; parent.get(x) !== x; x = parent.get(x)!) depth++;
    expect(depth).toBe(k);
    expect(rank.get(0)).toBe(k);
  });

  // ── large input ───────────────────────────────────────────────

  it('handles a large number of elements efficiently', () => {
    const n = 10_000;
    const uf = new UnionFind<number>();
    for (let i = 0; i < n; i++) uf.makeSet(i);

    expect(uf.componentCount).toBe(n);

    // Merge all even elements into one component.
    for (let i = 2; i < n; i += 2) {
      uf.union(0, i);
    }
    // Merge all odd elements into another component.
    for (let i = 3; i < n; i += 2) {
      uf.union(1, i);
    }

    expect(uf.componentCount).toBe(2);
    expect(uf.connected(0, n - 2)).toBe(true);
    expect(uf.connected(1, n - 1)).toBe(true);
    expect(uf.connected(0, 1)).toBe(false);

    // Merge the two remaining components.
    uf.union(0, 1);
    expect(uf.componentCount).toBe(1);

    for (let i = 0; i < n; i++) {
      expect(uf.connected(0, i)).toBe(true);
    }
  });

  // ── multiple independent components ───────────────────────────

  it('tracks multiple independent components correctly', () => {
    const uf = new UnionFind<string>();
    const letters = 'abcdefghijkl'.split('');
    for (const l of letters) uf.makeSet(l);

    // Group 1: a-b-c-d
    uf.union('a', 'b');
    uf.union('c', 'd');
    uf.union('a', 'c');

    // Group 2: e-f-g
    uf.union('e', 'f');
    uf.union('f', 'g');

    // Group 3: h-i
    uf.union('h', 'i');

    // Singletons: j, k, l

    expect(uf.componentCount).toBe(6);

    expect(uf.connected('a', 'd')).toBe(true);
    expect(uf.connected('e', 'g')).toBe(true);
    expect(uf.connected('h', 'i')).toBe(true);

    expect(uf.connected('a', 'e')).toBe(false);
    expect(uf.connected('a', 'h')).toBe(false);
    expect(uf.connected('e', 'j')).toBe(false);
  });
});
