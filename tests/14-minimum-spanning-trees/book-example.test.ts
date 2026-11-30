import { describe, it, expect } from 'vitest';
import type { Edge } from '../../src/types';
import { Graph } from '../../src/12-graphs-and-traversal/graph';
import { kruskal } from '../../src/14-minimum-spanning-trees/kruskal';
import { prim } from '../../src/14-minimum-spanning-trees/prim';

/**
 * The example graph of Chapter 14: 7 vertices (the letter E is skipped) and
 * 10 edges.
 *
 *     A ---4--- B
 *     |  \      |  \
 *     8    2    6    7
 *     |      \  |      \
 *     H         C ---4--- D
 *     |       / |
 *     1    7    2
 *     |  /      |
 *     G ---6--- F
 *
 * The edges are added in the order given in the book. `getNeighbors` lists
 * the edges of a vertex in insertion order, and `getEdges` walks the vertices
 * in insertion order and each neighbor list in turn, so this order determines
 * how ties are broken; it reproduces the traces in the book.
 */
function buildBookGraph(): Graph<string> {
  const g = new Graph<string>(false);
  g.addEdge('A', 'B', 4);
  g.addEdge('A', 'H', 8);
  g.addEdge('A', 'C', 2);
  g.addEdge('B', 'C', 6);
  g.addEdge('B', 'D', 7);
  g.addEdge('C', 'D', 4);
  g.addEdge('C', 'F', 2);
  g.addEdge('F', 'G', 6);
  g.addEdge('G', 'H', 1);
  g.addEdge('G', 'C', 7);
  return g;
}

/** An undirected edge as its endpoints in alphabetical order, e.g. 'G-H'. */
function endpoints(edge: Edge<string>): string {
  return [edge.from, edge.to].sort().join('-');
}

describe('Chapter 14 example graph', () => {
  it('Kruskal accepts the edges in the order of the book trace', () => {
    const result = kruskal(buildBookGraph());

    expect(result.edges.map(endpoints)).toEqual([
      'G-H',
      'A-C',
      'C-F',
      'A-B',
      'C-D',
      'F-G',
    ]);
    expect(result.weight).toBe(19);
  });

  it('Prim from A adds the edges in the order of the book trace', () => {
    const result = prim(buildBookGraph(), 'A');

    expect(result.edges.map((e) => [e.from, e.to, e.weight])).toEqual([
      ['A', 'C', 2],
      ['C', 'F', 2],
      ['A', 'B', 4],
      ['C', 'D', 4],
      ['F', 'G', 6],
      ['G', 'H', 1],
    ]);
    expect(result.weight).toBe(19);
  });

  it('has a unique MST, found by Kruskal and by Prim from every start', () => {
    const g = buildBookGraph();
    const mst = kruskal(g).edges.map(endpoints).sort();

    for (const start of g.getVertices()) {
      expect(prim(g, start).edges.map(endpoints).sort()).toEqual(mst);
    }
  });
});
