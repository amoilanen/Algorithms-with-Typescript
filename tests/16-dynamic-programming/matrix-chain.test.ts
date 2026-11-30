import { describe, it, expect } from 'vitest';
import { matrixChainOrder } from '../../src/16-dynamic-programming/matrix-chain';

describe('matrixChainOrder', () => {
  it('throws if dims has fewer than 2 elements', () => {
    expect(() => matrixChainOrder([])).toThrow();
    expect(() => matrixChainOrder([5])).toThrow();
  });

  it('returns 0 for a single matrix', () => {
    // One matrix: 10×20 → no multiplications needed.
    const result = matrixChainOrder([10, 20]);
    expect(result.minCost).toBe(0);
    expect(result.parenthesization).toBe('A1');
  });

  it('computes cost for two matrices', () => {
    // A1: 10×30, A2: 30×5 → cost = 10×30×5 = 1500
    const result = matrixChainOrder([10, 30, 5]);
    expect(result.minCost).toBe(1500);
    expect(result.parenthesization).toBe('(A1A2)');
  });

  it('solves the CLRS standard example', () => {
    // CLRS example: dims = [30, 35, 15, 5, 10, 20, 25]
    // 6 matrices: A1(30×35), A2(35×15), A3(15×5), A4(5×10), A5(10×20), A6(20×25)
    // Optimal cost = 15125
    const result = matrixChainOrder([30, 35, 15, 5, 10, 20, 25]);
    expect(result.minCost).toBe(15125);
    expect(result.parenthesization).toBe('((A1(A2A3))((A4A5)A6))');
  });

  it('reproduces the book table for the CLRS example', () => {
    const dims = [30, 35, 15, 5, 10, 20, 25];
    const { splits } = matrixChainOrder(dims);
    // m[i][j] is the optimal cost of the sub-chain A_i..A_j.
    const m = (i: number, j: number) =>
      matrixChainOrder(dims.slice(i - 1, j + 1)).minCost;
    const expected: [number, number, number, number][] = [
      // [i, j, m[i][j], s[i][j]]
      [1, 2, 15750, 1],
      [2, 3, 2625, 2],
      [3, 4, 750, 3],
      [4, 5, 1000, 4],
      [5, 6, 5000, 5],
      [1, 3, 7875, 1],
      [2, 4, 4375, 3],
      [3, 5, 2500, 3],
      [4, 6, 3500, 5],
      [1, 4, 9375, 3],
      [2, 5, 7125, 3],
      [3, 6, 5375, 3],
      [1, 5, 11875, 3],
      [2, 6, 10500, 3],
      [1, 6, 15125, 3],
    ];
    for (const [i, j, cost, split] of expected) {
      expect(m(i, j)).toBe(cost);
      expect(splits[i]![j]).toBe(split);
    }
  });

  it('solves a three-matrix example', () => {
    // A1: 10×20, A2: 20×30, A3: 30×40
    // (A1·A2)·A3 = 10×20×30 + 10×30×40 = 6000 + 12000 = 18000
    // A1·(A2·A3) = 20×30×40 + 10×20×40 = 24000 + 8000 = 32000
    // Optimal: (A1·A2)·A3 = 18000
    const result = matrixChainOrder([10, 20, 30, 40]);
    expect(result.minCost).toBe(18000);
    expect(result.parenthesization).toBe('((A1A2)A3)');
  });

  it('handles square matrices', () => {
    // 3 matrices, each 5×5 → cost = 5×5×5 + 5×5×5 = 250
    const result = matrixChainOrder([5, 5, 5, 5]);
    expect(result.minCost).toBe(250);
  });

  it('parenthesization is well-formed', () => {
    const result = matrixChainOrder([40, 20, 30, 10, 30]);
    const parens = result.parenthesization;

    // Count parentheses: should be balanced.
    const opens = [...parens].filter((c) => c === '(').length;
    const closes = [...parens].filter((c) => c === ')').length;
    expect(opens).toBe(closes);

    // Should contain all matrix names A1..A4.
    for (let i = 1; i <= 4; i++) {
      expect(parens).toContain(`A${i}`);
    }
  });

  it('solves another standard example', () => {
    // dims = [5, 10, 3, 12, 5, 50, 6]
    // 6 matrices
    const result = matrixChainOrder([5, 10, 3, 12, 5, 50, 6]);
    // Verify cost is reasonable (should be 2010 for this instance).
    expect(result.minCost).toBe(2010);
  });
});
