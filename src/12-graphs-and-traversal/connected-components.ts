import { Graph } from './graph';
import { bfs } from './bfs';

/**
 * Find the connected components of an **undirected** graph.
 *
 * Runs BFS from every vertex that no earlier search has reached. Each such
 * search discovers exactly the vertices reachable from its start vertex,
 * which in an undirected graph form one connected component.
 *
 * ### Complexity
 * - Time:  O(V + E)
 * - Space: O(V)
 *
 * @returns The components, each listed in BFS discovery order from its first
 *          vertex. Components appear in the order of their first vertex in
 *          `graph.getVertices()`.
 * @throws {Error} If the graph is directed.
 */
export function connectedComponents<T>(graph: Graph<T>): T[][] {
  if (graph.directed) {
    throw new Error('Connected components are defined for undirected graphs');
  }

  const seen = new Set<T>();
  const components: T[][] = [];

  for (const v of graph.getVertices()) {
    if (!seen.has(v)) {
      const { order } = bfs(graph, v);
      for (const u of order) seen.add(u);
      components.push(order);
    }
  }
  return components;
}
