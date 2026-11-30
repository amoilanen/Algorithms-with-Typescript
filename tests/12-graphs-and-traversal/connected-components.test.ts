import { describe, it, expect } from 'vitest';
import { Graph } from '../../src/12-graphs-and-traversal/graph';
import { connectedComponents } from '../../src/12-graphs-and-traversal/connected-components';

describe('connectedComponents', () => {
  it('should reproduce the example in the book', () => {
    const g = new Graph<number>();
    g.addEdge(1, 2);
    g.addEdge(2, 3);
    g.addEdge(4, 5);
    g.addVertex(6);
    expect(connectedComponents(g)).toEqual([[1, 2, 3], [4, 5], [6]]);
  });

  it('should return one component for a connected graph', () => {
    const g = new Graph<string>();
    g.addEdge('a', 'b');
    g.addEdge('b', 'c');
    g.addEdge('c', 'a');
    g.addEdge('c', 'd');
    expect(connectedComponents(g)).toEqual([['a', 'b', 'c', 'd']]);
  });

  it('should find a component whose first vertex was added late', () => {
    const g = new Graph<number>();
    g.addVertex(1);
    g.addVertex(2);
    g.addEdge(3, 1);
    expect(connectedComponents(g)).toEqual([[1, 3], [2]]);
  });

  it('should return no components for an empty graph', () => {
    expect(connectedComponents(new Graph<number>())).toEqual([]);
  });

  it('should partition the vertices', () => {
    const g = new Graph<number>();
    for (let i = 0; i < 20; i++) g.addVertex(i);
    for (let i = 0; i + 3 < 20; i += 2) g.addEdge(i, i + 3);
    const components = connectedComponents(g);
    const all = components.flat();
    expect(all).toHaveLength(20);
    expect(new Set(all).size).toBe(20);
  });

  it('should throw on a directed graph', () => {
    const g = new Graph<number>(true);
    g.addEdge(1, 2);
    expect(() => connectedComponents(g)).toThrow('undirected');
  });
});
