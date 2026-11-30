/**
 * Edmonds-Karp algorithm for computing the maximum flow in a flow network.
 *
 * The Edmonds-Karp algorithm is a specific implementation of the Ford-Fulkerson
 * method that uses BFS to find augmenting paths from the source to the sink.
 * By always choosing the shortest augmenting path (fewest edges), it guarantees
 * a polynomial time bound of O(VE²).
 *
 * The algorithm maintains a **residual graph** that tracks remaining capacity
 * on forward edges and flow that can be "pushed back" on reverse edges. At each
 * iteration, BFS finds a shortest augmenting path in the residual graph, and
 * the flow is augmented by the bottleneck capacity along that path.
 *
 * ### Complexity
 * - Time:  O(V · E²): at most V · E augmentations, each found by a BFS in
 *          O(V + E) time, and E ≥ V − 1 when every vertex lies on a path
 *          from the source to the sink.
 * - Space: O(V + E) for the residual graph and BFS structures
 *
 * @module
 */

/**
 * A flow assignment on a single edge: the capacity and the actual flow.
 */
export interface FlowEdge<T> {
  from: T;
  to: T;
  capacity: number;
  flow: number;
}

/**
 * Result of the Edmonds-Karp max-flow computation.
 *
 * - `maxFlow`   — the total flow from source to sink.
 * - `flowEdges` — the flow assignment on each original edge.
 * - `minCut`    — the set of vertices reachable from `source` in the final
 *                 residual graph (the source side of the minimum cut).
 */
export interface MaxFlowResult<T> {
  maxFlow: number;
  flowEdges: FlowEdge<T>[];
  minCut: Set<T>;
}

/**
 * The residual graph of a flow network.
 *
 * For every ordered pair (u, v) of vertices joined by an edge in either
 * direction, we store only the residual capacity
 * c_f(u, v) = c(u, v) - f(u, v) + f(v, u). Forward edges start with the
 * original capacity; reverse edges start at 0. Pushing flow from u to v
 * decreases c_f(u, v) and increases c_f(v, u) by the same amount; the flow
 * itself is recovered at the end (see `getFlowEdges`).
 *
 * Vertices of any type are mapped to sequential integer IDs so that edge
 * keys can be computed without relying on `String()` (which would break
 * for object-valued vertices).
 */
class ResidualGraph<T> {
  /** adjacency list: vertex → vertices joined to it by an edge of G */
  private adj = new Map<T, Set<T>>();
  /** residual capacity c_f(u, v), keyed by the pair (u, v) */
  private cap = new Map<number, number>();
  /** original capacity c(u, v), keyed by the pair (u, v) */
  private origCap = new Map<number, number>();
  /** vertex → unique integer id */
  private idOf = new Map<T, number>();
  private nextId = 0;

  private getId(v: T): number {
    let id = this.idOf.get(v);
    if (id === undefined) {
      id = this.nextId++;
      this.idOf.set(v, id);
    }
    return id;
  }

  /**
   * A single number identifying the ordered pair (from, to), for use as a
   * Map key. We use Cantor pairing of the two vertex ids, which gives
   * distinct pairs of non-negative integers distinct keys.
   */
  private key(from: T, to: T): number {
    const a = this.getId(from);
    const b = this.getId(to);
    return ((a + b) * (a + b + 1)) / 2 + b;
  }

  addVertex(v: T): void {
    if (!this.adj.has(v)) {
      this.adj.set(v, new Set());
      this.getId(v); // ensure id is assigned
    }
  }

  /**
   * Add an edge with the given capacity. If the edge already exists, the
   * capacity is added to the existing capacity (supporting parallel edges
   * in the original network by merging them).
   */
  addEdge(from: T, to: T, capacity: number): void {
    this.addVertex(from);
    this.addVertex(to);
    this.adj.get(from)!.add(to);
    // Ensure the reverse edge exists in the adjacency list (for residual flow).
    this.adj.get(to)!.add(from);

    const fwdKey = this.key(from, to);
    this.cap.set(fwdKey, (this.cap.get(fwdKey) ?? 0) + capacity);
    this.origCap.set(fwdKey, (this.origCap.get(fwdKey) ?? 0) + capacity);

    // Initialize reverse edge capacity to 0 if it doesn't exist.
    const revKey = this.key(to, from);
    if (!this.cap.has(revKey)) {
      this.cap.set(revKey, 0);
      this.origCap.set(revKey, 0);
    }
  }

  getResidualCapacity(from: T, to: T): number {
    return this.cap.get(this.key(from, to)) ?? 0;
  }

  /**
   * Push `amount` units of flow along the edge from → to.
   * Decreases forward residual capacity and increases reverse residual capacity.
   */
  pushFlow(from: T, to: T, amount: number): void {
    const fwdKey = this.key(from, to);
    const revKey = this.key(to, from);
    this.cap.set(fwdKey, this.cap.get(fwdKey)! - amount);
    this.cap.set(revKey, this.cap.get(revKey)! + amount);
  }

  getNeighbors(v: T): Set<T> {
    return this.adj.get(v) ?? new Set();
  }

  /**
   * BFS from `source` along edges with positive residual capacity, stopping
   * as soon as `sink` is discovered. Returns the BFS parent of every
   * discovered vertex (the source maps to `null`). If `sink` is among them,
   * following parents back from it gives a shortest augmenting path;
   * otherwise the discovered vertices are exactly those reachable from
   * `source` in the residual graph.
   */
  bfs(source: T, sink: T): Map<T, T | null> {
    const parent = new Map<T, T | null>();
    parent.set(source, null);

    const queue: T[] = [source];
    let head = 0;

    while (head < queue.length && !parent.has(sink)) {
      const u = queue[head++]!;
      for (const v of this.getNeighbors(u)) {
        if (!parent.has(v) && this.getResidualCapacity(u, v) > 0) {
          parent.set(v, u);
          queue.push(v);
        }
      }
    }

    return parent;
  }

  /**
   * The flow on each original edge. For a pair of vertices,
   * c(u, v) - c_f(u, v) = f(u, v) - f(v, u) is the net flow from u to v,
   * and the flow on (u, v) is its positive part. When the network has
   * parallel edges, the flow of their pair is distributed greedily across
   * them in input order (fill each up to its capacity).
   */
  getFlowEdges(edges: { from: T; to: T; capacity: number }[]): FlowEdge<T>[] {
    // Flow of each vertex pair not yet assigned to one of its edges.
    const unassigned = new Map<number, number>();
    return edges.map(({ from, to, capacity }) => {
      const pair = this.key(from, to);
      const pairFlow =
        unassigned.get(pair) ??
        Math.max(0, this.origCap.get(pair)! - this.cap.get(pair)!);
      const flow = Math.min(capacity, pairFlow);
      unassigned.set(pair, pairFlow - flow);
      return { from, to, capacity, flow };
    });
  }
}

/**
 * Compute the maximum flow from `source` to `sink` in a directed flow network
 * using the Edmonds-Karp algorithm (BFS-based Ford-Fulkerson).
 *
 * The input is specified as a list of directed edges with capacities. Vertices
 * are inferred from the edge endpoints. Parallel edges between the same pair
 * of vertices are supported (their capacities are summed).
 *
 * @param edges    Array of `{ from, to, capacity }` describing the flow network.
 * @param source   The source vertex.
 * @param sink     The sink vertex.
 * @returns A {@link MaxFlowResult} with the max flow value, per-edge flows,
 *          and the min-cut vertex set.
 * @throws {Error} If source equals sink.
 */
export function edmondsKarp<T>(
  edges: { from: T; to: T; capacity: number }[],
  source: T,
  sink: T,
): MaxFlowResult<T> {
  if (source === sink) {
    throw new Error('Source and sink must be different vertices');
  }

  // Build the residual graph.
  const residual = new ResidualGraph<T>();
  residual.addVertex(source);
  residual.addVertex(sink);

  for (const { from, to, capacity } of edges) {
    residual.addEdge(from, to, capacity);
  }

  let maxFlow = 0;
  let parent = residual.bfs(source, sink);

  // Repeat while BFS finds a (shortest) augmenting path.
  while (parent.has(sink)) {
    // Find the bottleneck capacity along the path.
    let bottleneck = Infinity;
    let v: T = sink;
    while (v !== source) {
      const u = parent.get(v) as T;
      bottleneck = Math.min(bottleneck, residual.getResidualCapacity(u, v));
      v = u;
    }

    // Augment flow along the path.
    v = sink;
    while (v !== source) {
      const u = parent.get(v) as T;
      residual.pushFlow(u, v, bottleneck);
      v = u;
    }

    maxFlow += bottleneck;
    parent = residual.bfs(source, sink);
  }

  // The last search did not reach the sink, so it discovered exactly the
  // vertices reachable from the source in the final residual graph: the
  // source side of a minimum cut.
  const minCut = new Set(parent.keys());
  const flowEdges = residual.getFlowEdges(edges);

  return { maxFlow, flowEdges, minCut };
}
