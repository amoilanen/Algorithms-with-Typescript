import { describe, it, expect } from 'vitest';
import { SinglyLinkedList } from '../../src/07-arrays-linked-lists-stacks-queues/singly-linked-list';

describe('SinglyLinkedList', () => {
  it('should start empty', () => {
    const list = new SinglyLinkedList<number>();
    expect(list.size).toBe(0);
    expect(list.toArray()).toEqual([]);
  });

  it('should prepend elements', () => {
    const list = new SinglyLinkedList<number>();
    list.prepend(3);
    list.prepend(2);
    list.prepend(1);
    expect(list.toArray()).toEqual([1, 2, 3]);
    expect(list.size).toBe(3);
  });

  it('should append elements', () => {
    const list = new SinglyLinkedList<number>();
    list.append(1);
    list.append(2);
    list.append(3);
    expect(list.toArray()).toEqual([1, 2, 3]);
    expect(list.size).toBe(3);
  });

  it('should mix prepend and append', () => {
    const list = new SinglyLinkedList<number>();
    list.append(2);
    list.prepend(1);
    list.append(3);
    expect(list.toArray()).toEqual([1, 2, 3]);
  });

  it('should peek front and back', () => {
    const list = new SinglyLinkedList<number>();
    expect(list.peekFront()).toBeUndefined();
    expect(list.peekBack()).toBeUndefined();
    list.append(10);
    list.append(20);
    expect(list.peekFront()).toBe(10);
    expect(list.peekBack()).toBe(20);
  });

  it('should remove the first element', () => {
    const list = new SinglyLinkedList<number>();
    expect(list.removeFirst()).toBeUndefined();
    list.append(1);
    list.append(2);
    list.append(3);
    expect(list.removeFirst()).toBe(1);
    expect(list.toArray()).toEqual([2, 3]);
    expect(list.size).toBe(2);
  });

  it('should remove the only element', () => {
    const list = new SinglyLinkedList<number>();
    list.append(42);
    expect(list.removeFirst()).toBe(42);
    expect(list.size).toBe(0);
    expect(list.peekFront()).toBeUndefined();
    expect(list.peekBack()).toBeUndefined();
  });

  it('should delete a value from the head', () => {
    const list = new SinglyLinkedList<number>();
    list.append(1);
    list.append(2);
    list.append(3);
    expect(list.delete(1)).toBe(true);
    expect(list.toArray()).toEqual([2, 3]);
  });

  it('should delete a value from the middle', () => {
    const list = new SinglyLinkedList<number>();
    list.append(1);
    list.append(2);
    list.append(3);
    expect(list.delete(2)).toBe(true);
    expect(list.toArray()).toEqual([1, 3]);
  });

  it('should delete a value from the tail', () => {
    const list = new SinglyLinkedList<number>();
    list.append(1);
    list.append(2);
    list.append(3);
    expect(list.delete(3)).toBe(true);
    expect(list.toArray()).toEqual([1, 2]);
    expect(list.peekBack()).toBe(2);
  });

  it('should return false when deleting a non-existent value', () => {
    const list = new SinglyLinkedList<number>();
    list.append(1);
    expect(list.delete(99)).toBe(false);
    expect(list.size).toBe(1);
  });

  it('should return false when deleting from empty list', () => {
    const list = new SinglyLinkedList<number>();
    expect(list.delete(1)).toBe(false);
  });

  it('should report whether it contains elements', () => {
    const list = new SinglyLinkedList<string>();
    list.append('a');
    list.append('b');
    list.append('c');
    expect(list.contains('b')).toBe(true);
    expect(list.contains('z')).toBe(false);
  });

  it('should be iterable with for-of', () => {
    const list = new SinglyLinkedList<number>();
    list.append(1);
    list.append(2);
    list.append(3);
    const result: number[] = [];
    for (const v of list) result.push(v);
    expect(result).toEqual([1, 2, 3]);
  });

  it('should maintain correct tail after deleting the only element', () => {
    const list = new SinglyLinkedList<number>();
    list.append(1);
    list.delete(1);
    expect(list.size).toBe(0);
    // Append should still work correctly after tail was reset
    list.append(2);
    expect(list.toArray()).toEqual([2]);
    expect(list.peekFront()).toBe(2);
    expect(list.peekBack()).toBe(2);
  });

  it('should delete the head of a two-element list', () => {
    const list = new SinglyLinkedList<number>();
    list.append(1);
    list.append(2);
    expect(list.delete(1)).toBe(true);
    expect(list.toArray()).toEqual([2]);
    expect(list.size).toBe(1);
    expect(list.peekFront()).toBe(2);
    expect(list.peekBack()).toBe(2);
  });

  it('should delete the tail of a two-element list', () => {
    const list = new SinglyLinkedList<number>();
    list.append(1);
    list.append(2);
    expect(list.delete(2)).toBe(true);
    expect(list.toArray()).toEqual([1]);
    expect(list.size).toBe(1);
    expect(list.peekFront()).toBe(1);
    expect(list.peekBack()).toBe(1);
    // Tail must still be valid: appending continues from the remaining node.
    list.append(3);
    expect(list.toArray()).toEqual([1, 3]);
    expect(list.peekBack()).toBe(3);
  });

  it('should return false when deleting a non-existent value from a two-element list', () => {
    const list = new SinglyLinkedList<number>();
    list.append(1);
    list.append(2);
    expect(list.delete(99)).toBe(false);
    expect(list.toArray()).toEqual([1, 2]);
    expect(list.size).toBe(2);
  });

  it('should delete the head of a five-element list', () => {
    const list = new SinglyLinkedList<number>();
    [1, 2, 3, 4, 5].forEach((v) => list.append(v));
    expect(list.delete(1)).toBe(true);
    expect(list.toArray()).toEqual([2, 3, 4, 5]);
    expect(list.size).toBe(4);
    expect(list.peekFront()).toBe(2);
    expect(list.peekBack()).toBe(5);
  });

  it('should delete a middle element of a five-element list', () => {
    const list = new SinglyLinkedList<number>();
    [1, 2, 3, 4, 5].forEach((v) => list.append(v));
    expect(list.delete(3)).toBe(true);
    expect(list.toArray()).toEqual([1, 2, 4, 5]);
    expect(list.size).toBe(4);
    expect(list.peekFront()).toBe(1);
    expect(list.peekBack()).toBe(5);
  });

  it('should delete the tail of a five-element list', () => {
    const list = new SinglyLinkedList<number>();
    [1, 2, 3, 4, 5].forEach((v) => list.append(v));
    expect(list.delete(5)).toBe(true);
    expect(list.toArray()).toEqual([1, 2, 3, 4]);
    expect(list.size).toBe(4);
    expect(list.peekFront()).toBe(1);
    expect(list.peekBack()).toBe(4);
    // Tail must still be valid after removing the last node.
    list.append(6);
    expect(list.toArray()).toEqual([1, 2, 3, 4, 6]);
    expect(list.peekBack()).toBe(6);
  });

  it('should return false when deleting a non-existent value from a five-element list', () => {
    const list = new SinglyLinkedList<number>();
    [1, 2, 3, 4, 5].forEach((v) => list.append(v));
    expect(list.delete(99)).toBe(false);
    expect(list.toArray()).toEqual([1, 2, 3, 4, 5]);
    expect(list.size).toBe(5);
  });

  it('should handle strings', () => {
    const list = new SinglyLinkedList<string>();
    list.append('hello');
    list.append('world');
    expect(list.contains('hello')).toBe(true);
    expect(list.toArray()).toEqual(['hello', 'world']);
  });

  it('should reproduce the trace from the book', () => {
    const list = new SinglyLinkedList<number>();
    list.append(10);
    expect(list.toArray()).toEqual([10]);
    list.append(20);
    expect(list.toArray()).toEqual([10, 20]);
    list.prepend(5);
    expect(list.toArray()).toEqual([5, 10, 20]);
    expect(list.size).toBe(3);
    expect(list.removeFirst()).toBe(5);
    expect(list.toArray()).toEqual([10, 20]);
    expect(list.delete(20)).toBe(true);
    expect(list.toArray()).toEqual([10]);
    expect(list.peekBack()).toBe(10); // the tail moved back when 20 was deleted
    list.append(30);
    expect(list.toArray()).toEqual([10, 30]);
    expect(list.size).toBe(2);
  });
});
