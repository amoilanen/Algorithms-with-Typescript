import { describe, it, expect } from 'vitest';
import { editDistance } from '../../src/16-dynamic-programming/edit-distance';

describe('editDistance', () => {
  it('returns 0 for identical strings', () => {
    const result = editDistance('kitten', 'kitten');
    expect(result.distance).toBe(0);
    expect(result.operations.every((op) => op.op === 'match')).toBe(true);
  });

  it('returns length of b when a is empty', () => {
    const result = editDistance('', 'abc');
    expect(result.distance).toBe(3);
    expect(result.operations.every((op) => op.op === 'insert')).toBe(true);
  });

  it('returns length of a when b is empty', () => {
    const result = editDistance('abc', '');
    expect(result.distance).toBe(3);
    expect(result.operations.every((op) => op.op === 'delete')).toBe(true);
  });

  it('returns 0 for two empty strings', () => {
    const result = editDistance('', '');
    expect(result.distance).toBe(0);
    expect(result.operations).toEqual([]);
  });

  it('computes kitten → sitting = 3', () => {
    const result = editDistance('kitten', 'sitting');
    expect(result.distance).toBe(3);
  });

  it('reproduces the book example: table and edit script', () => {
    const a = 'kitten';
    const b = 'sitting';
    const table = [...Array(a.length + 1).keys()].map((i) =>
      [...Array(b.length + 1).keys()].map(
        (j) => editDistance(a.slice(0, i), b.slice(0, j)).distance,
      ),
    );
    expect(table).toEqual([
      [0, 1, 2, 3, 4, 5, 6, 7],
      [1, 1, 2, 3, 4, 5, 6, 7],
      [2, 2, 1, 2, 3, 4, 5, 6],
      [3, 3, 2, 1, 2, 3, 4, 5],
      [4, 4, 3, 2, 1, 2, 3, 4],
      [5, 5, 4, 3, 2, 2, 3, 4],
      [6, 6, 5, 4, 3, 3, 2, 3],
    ]);
    expect(editDistance(a, b).operations).toEqual([
      { op: 'substitute', charA: 'k', charB: 's', indexA: 0, indexB: 0 },
      { op: 'match', charA: 'i', charB: 'i', indexA: 1, indexB: 1 },
      { op: 'match', charA: 't', charB: 't', indexA: 2, indexB: 2 },
      { op: 'match', charA: 't', charB: 't', indexA: 3, indexB: 3 },
      { op: 'substitute', charA: 'e', charB: 'i', indexA: 4, indexB: 4 },
      { op: 'match', charA: 'n', charB: 'n', indexA: 5, indexB: 5 },
      { op: 'insert', charB: 'g', indexA: 6, indexB: 6 },
    ]);
  });

  it('computes saturday → sunday = 3', () => {
    const result = editDistance('saturday', 'sunday');
    expect(result.distance).toBe(3);
  });

  it('handles single character strings', () => {
    expect(editDistance('a', 'a').distance).toBe(0);
    expect(editDistance('a', 'b').distance).toBe(1);
    expect(editDistance('a', '').distance).toBe(1);
    expect(editDistance('', 'a').distance).toBe(1);
  });

  it('handles pure insertion', () => {
    const result = editDistance('abc', 'aXbYcZ');
    expect(result.distance).toBe(3);
  });

  it('handles pure deletion', () => {
    const result = editDistance('abcdef', 'ace');
    expect(result.distance).toBe(3);
  });

  it('operations produce a valid transformation', () => {
    const result = editDistance('intention', 'execution');
    expect(result.distance).toBe(5);

    // Verify the operations: apply them to the source and check we get the target.
    let built = '';
    let ai = 0;

    for (const step of result.operations) {
      switch (step.op) {
        case 'match':
          built += 'intention'[ai];
          ai++;
          break;
        case 'substitute':
          built += step.charB;
          ai++;
          break;
        case 'insert':
          built += step.charB;
          break;
        case 'delete':
          ai++;
          break;
      }
    }

    expect(built).toBe('execution');
  });

  it('edit operations count matches the distance', () => {
    const result = editDistance('algorithm', 'altruistic');
    const editCount = result.operations.filter(
      (op) => op.op !== 'match',
    ).length;
    expect(editCount).toBe(result.distance);
  });
});
