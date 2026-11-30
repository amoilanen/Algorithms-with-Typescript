import { describe, it, expect } from 'vitest';
import {
  minCoinChange,
  countCoinChange,
} from '../../src/16-dynamic-programming/coin-change';

describe('minCoinChange', () => {
  it('throws on negative amount', () => {
    expect(() => minCoinChange([1, 5, 10], -1)).toThrow(RangeError);
  });

  it('returns 0 coins for amount 0', () => {
    const result = minCoinChange([1, 5, 10], 0);
    expect(result.minCoins).toBe(0);
    expect(result.coins).toEqual([]);
  });

  it('returns -1 when amount cannot be made', () => {
    const result = minCoinChange([3, 7], 5);
    expect(result.minCoins).toBe(-1);
    expect(result.coins).toEqual([]);
  });

  it('returns -1 for empty denominations with positive amount', () => {
    const result = minCoinChange([], 10);
    expect(result.minCoins).toBe(-1);
    expect(result.coins).toEqual([]);
  });

  it('uses a single denomination', () => {
    const result = minCoinChange([5], 15);
    expect(result.minCoins).toBe(3);
    expect(result.coins).toEqual([5, 5, 5]);
  });

  it('finds minimum coins for standard US denominations', () => {
    const result = minCoinChange([1, 5, 10, 25], 30);
    expect(result.minCoins).toBe(2);
    // coins should sum to 30 and use exactly 2 coins
    expect(result.coins.reduce((a, b) => a + b, 0)).toBe(30);
    expect(result.coins.length).toBe(2);
  });

  it('finds minimum coins: amount 11 with [1, 5, 6]', () => {
    const result = minCoinChange([1, 5, 6], 11);
    expect(result.minCoins).toBe(2);
    expect(result.coins.sort((a, b) => a - b)).toEqual([5, 6]);
  });

  it('coins sum to the target amount', () => {
    const result = minCoinChange([1, 3, 4], 6);
    expect(result.coins.reduce((a, b) => a + b, 0)).toBe(6);
    expect(result.minCoins).toBe(2); // 3 + 3
  });

  it('handles amount equal to a single coin', () => {
    const result = minCoinChange([1, 5, 10], 10);
    expect(result.minCoins).toBe(1);
    expect(result.coins).toEqual([10]);
  });

  it('reproduces the book table for [1, 5, 6] and amounts 0..11', () => {
    const amounts = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    const results = amounts.map((i) => minCoinChange([1, 5, 6], i));
    expect(results.map((r) => r.minCoins)).toEqual([
      0, 1, 2, 3, 4, 1, 1, 2, 3, 4, 2, 2,
    ]);
    // The first coin of the backtracked list is parent[i].
    expect(results.slice(1).map((r) => r.coins[0])).toEqual([
      1, 1, 1, 1, 5, 6, 1, 1, 1, 5, 5,
    ]);
    expect(results[10]!.coins).toEqual([5, 5]);
    expect(results[11]!.coins).toEqual([5, 6]);
  });
});

describe('countCoinChange', () => {
  it('throws on negative amount', () => {
    expect(() => countCoinChange([1, 5, 10], -1)).toThrow(RangeError);
  });

  it('returns 1 for amount 0', () => {
    expect(countCoinChange([1, 5, 10], 0)).toBe(1);
  });

  it('returns 0 when amount cannot be made', () => {
    expect(countCoinChange([3, 7], 5)).toBe(0);
  });

  it('returns 0 for empty denominations with positive amount', () => {
    expect(countCoinChange([], 10)).toBe(0);
  });

  it('counts ways with a single denomination', () => {
    // Only one way: 5+5+5
    expect(countCoinChange([5], 15)).toBe(1);
    // Impossible
    expect(countCoinChange([5], 7)).toBe(0);
  });

  it('counts ways for standard example', () => {
    // Amount 5 with coins [1, 2, 5]:
    // 1+1+1+1+1, 1+1+1+2, 1+2+2, 5 → 4 ways
    expect(countCoinChange([1, 2, 5], 5)).toBe(4);
  });

  it('counts ways for amount 4 with [1, 2, 3]', () => {
    // 1+1+1+1, 1+1+2, 2+2, 1+3 → 4 ways
    expect(countCoinChange([1, 2, 3], 4)).toBe(4);
  });

  it('counts ways for larger amount', () => {
    // Amount 10 with [2, 5, 3, 6]:
    // 2+2+2+2+2, 2+2+3+3, 2+2+6, 2+3+5, 5+5 → 5 ways
    expect(countCoinChange([2, 5, 3, 6], 10)).toBe(5);
  });

  it('reproduces the book table: dp after each pass for [1, 2, 5]', () => {
    // After the pass for the t-th coin, dp[i] is the count using the first t coins.
    const denominations = [1, 2, 5];
    const rows = [0, 1, 2, 3].map((t) =>
      [0, 1, 2, 3, 4, 5].map((i) =>
        countCoinChange(denominations.slice(0, t), i),
      ),
    );
    expect(rows).toEqual([
      [1, 0, 0, 0, 0, 0],
      [1, 1, 1, 1, 1, 1],
      [1, 1, 2, 2, 3, 3],
      [1, 1, 2, 2, 3, 4],
    ]);
  });

  it('counts combinations, not orderings (book example [1, 2], amount 3)', () => {
    // 1+1+1 and 1+2; the ordering 2+1 is not counted separately.
    expect(countCoinChange([1, 2], 3)).toBe(2);
  });
});
