# Graphs and Graph Traversal

_In the previous chapters we studied data structures — arrays, linked lists, trees, heaps, hash tables — that organize data in essentially linear or hierarchical ways. Many real-world problems, however, involve relationships that are neither linear nor hierarchical: road networks, social connections, task dependencies, web links, circuit wiring. The natural abstraction for these problems is the **graph**. In this chapter we define graphs formally, implement two standard representations, and develop two fundamental traversal algorithms — **breadth-first search (BFS)** and **depth-first search (DFS)** — that form the basis for nearly every graph algorithm in the chapters that follow. We also study **topological sorting**, **cycle detection**, and **connected components**, three direct applications of graph traversal._

## What is a graph?

A **graph** $G = (V, E)$ consists of:

- A finite set $V$ of **vertices** (also called nodes).
- A set $E$ of **edges**, where each edge connects two vertices.

If every edge has a direction, going from one vertex to another, the graph is **directed** (a **digraph**), and its edges are also called **arcs**. An edge of a directed graph is an ordered pair $(u, v)$ of vertices: it **leaves** $u$ and **enters** $v$. An edge $(u, u)$ from a vertex to itself is a **self-loop**. If edges have no direction, the graph is **undirected**: an edge is an unordered pair $\{u, v\}$ of two different vertices, so undirected graphs have no self-loops. We still write an undirected edge as $(u, v)$, and then $(u, v)$ and $(v, u)$ denote the same edge. Because $E$ is a set, there is at most one edge from $u$ to $v$ (in an undirected graph, at most one edge between $u$ and $v$). A **weighted** graph assigns a numeric weight $w(u, v)$ to each edge $(u, v)$, given by a weight function $w : E \to \mathbb{R}$; an **unweighted** graph treats all edges as having equal cost.

We measure the size of a graph by its number of vertices $|V|$ and its number of edges $|E|$. Inside asymptotic notation we drop the bars: $O(V + E)$ means $O(|V| + |E|)$. We follow this convention, which is also that of CLRS, in the rest of the book. A directed graph has at most one edge for each ordered pair of vertices, so $|E| \leq |V|^2$; an undirected graph has $|E| \leq |V|(|V| - 1)/2$. In both cases $|E| = O(V^2)$.

Key terminology:

- **Adjacent vertices, neighbors:** If $(u, v) \in E$, then $v$ is **adjacent** to $u$, and we call $v$ a **neighbor** of $u$. In an undirected graph this relation is symmetric. In a directed graph it is not: the neighbors of $u$ are the vertices that the edges leaving $u$ enter.
- **Incident edge:** An edge is incident to a vertex if the vertex is one of its endpoints.
- **Degree:** In an undirected graph, the degree $\deg(v)$ is the number of edges incident to $v$, which equals the number of neighbors of $v$. In a directed graph, we distinguish the **in-degree** (the number of edges entering $v$) and the **out-degree** (the number of edges leaving $v$, which equals the number of neighbors of $v$). This differs from the degree of a node in a rooted tree (Chapter 9), which counts only its children.
- **Path:** A sequence of vertices $\langle v_0, v_1, \ldots, v_k \rangle$ such that $(v_{i-1}, v_i) \in E$ for $i = 1, \ldots, k$; in a directed graph, a path must follow every edge in its direction. The **length** of the path is the number of edges, $k$. A single vertex $\langle v_0 \rangle$ is a path of length 0. If there is a path from $u$ to $v$, then $v$ is **reachable** from $u$, and we write $u \leadsto v$.
- **Simple path:** A path with no repeated vertices.
- **Cycle:** In a directed graph, a path with $k \geq 1$ and $v_0 = v_k$; a self-loop is a cycle of length 1. In an undirected graph, a path with $k \geq 3$ and $v_0 = v_k$ in which $v_1, \ldots, v_k$ are all different. The extra conditions stop an undirected edge from counting as a cycle by itself: the path $\langle u, v, u \rangle$ just goes along the edge $(u, v)$ and back. A **simple cycle** has no repeated vertices except $v_0 = v_k$, so every cycle of an undirected graph is simple. A graph with no cycles is **acyclic**. For example, in the undirected graph with edges $(1, 2)$, $(2, 3)$, and $(3, 1)$, the path $\langle 1, 2, 3, 1 \rangle$ is a cycle of length 3, while $\langle 1, 2, 1 \rangle$ is a path of length 2 but not a cycle. In the directed graph with edges $(1, 2)$ and $(2, 1)$, the path $\langle 1, 2, 1 \rangle$ is a cycle of length 2.
- **Subgraph:** A graph $G' = (V', E')$ with $V' \subseteq V$ and $E' \subseteq E$, where every edge in $E'$ joins two vertices of $V'$.
- **Connected graph:** An undirected graph where every pair of vertices is connected by some path.
- **Connected component:** A maximal set of vertices of an undirected graph in which every pair is connected by a path; maximal means that adding any other vertex would break this property. In an undirected graph, reachability is reflexive ($v \leadsto v$, by the path of length 0), symmetric ($u \leadsto v$ implies $v \leadsto u$, by reversing the path), and transitive (two paths can be joined end to end), so every vertex belongs to exactly one connected component: the set of vertices reachable from it.
- **Forest and tree:** A **forest** is an acyclic undirected graph, and a **tree** is a connected forest. Chapter 9 studied rooted trees, in which one vertex is designated as the root.
- **Strongly connected:** A directed graph is strongly connected if every vertex is reachable from every other vertex.
- **DAG:** A directed acyclic graph — a directed graph with no cycles.
- **Dense graph:** A graph where $|E| \approx |V|^2$ (many edges relative to vertices).
- **Sparse graph:** A graph where $|E| \ll |V|^2$ (few edges relative to vertices). Most real-world graphs are sparse. The terms dense and sparse are informal; they describe how a graph compares with the bound $|E| = O(V^2)$.

## Graph representations

There are two standard ways to represent a graph in memory: **adjacency lists** and **adjacency matrices**. The choice affects the time and space complexity of graph operations.

### Adjacency list

An adjacency list stores, for each vertex, a collection of its neighbors. This is the preferred representation for sparse graphs, which includes most graphs encountered in practice.

```
Graph: 1 — 2 — 3        Adjacency list:
       |       |         1: [2, 4]
       4 ——————┘         2: [1, 3]
                         3: [2, 4]
                         4: [1, 3]
```

Space: $\Theta(V + E)$. For each vertex we store its neighbor list; the total number of entries across all lists is $2|E|$ for undirected graphs (each edge $(u, v)$ appears in the list of $u$ and in the list of $v$) or $|E|$ for directed graphs (in the list of $u$ only). Counting the same entries vertex by vertex gives two identities that we will use in every running-time analysis of this chapter: in an undirected graph, $\sum_{v \in V} \deg(v) = 2|E|$, and in a directed graph, the out-degrees of all vertices add up to $|E|$. In the graph above, every vertex has degree 2, and the four lists hold $8 = 2 \cdot 4$ entries.

Our implementation uses a `Map`-based adjacency list. Each vertex maps to a `Map` of its neighbors and the corresponding edge weights:

```typescript
export class Graph<T> {
  private adj = new Map<T, Map<T, number>>();

  constructor(public readonly directed = false) {}

  addVertex(v: T): void {
    if (!this.adj.has(v)) {
      this.adj.set(v, new Map());
    }
  }

  getVertices(): T[] {
    return [...this.adj.keys()];
  }

  addEdge(u: T, v: T, weight = 1): void {
    this.addVertex(u);
    this.addVertex(v);
    this.adj.get(u)!.set(v, weight);
    if (!this.directed) {
      this.adj.get(v)!.set(u, weight);
    }
  }

  hasEdge(u: T, v: T): boolean {
    return this.adj.get(u)?.has(v) ?? false;
  }

  getNeighbors(v: T): [T, number][] {
    const neighbors = this.adj.get(v);
    if (!neighbors) return [];
    return [...neighbors.entries()];
  }

  // ... removeVertex, hasVertex, vertexCount, removeEdge, getEdgeWeight,
  // getEdges, edgeCount, inDegree, outDegree
}
```

Using `Map` instead of a plain array gives us expected $O(1)$ edge lookup, because `Map` is a hash table (Chapter 8), and supports arbitrary vertex types — not just integers. The `directed` flag controls whether `addEdge` creates edges in both directions. Adding an edge that already exists only updates its weight, so the graph never has two edges from $u$ to $v$. The class does not check that $u \neq v$ in an undirected graph: `addEdge(u, u)` would create a self-loop, which our definition of undirected graphs excludes, so we never call it that way.

A `Map` iterates over its entries in insertion order. So `getVertices()` lists the vertices in the order in which they were first added, and `getNeighbors(u)` lists the neighbors of $u$ in the order in which the edges to them were added. The traversals in this chapter visit vertices in exactly these orders, so their results depend on the order in which the graph was built. Each trace below states that order.

The complexity of common operations with an adjacency list:

| Operation | Time |
|-----------|------|
| Add vertex | $O(1)$ |
| Add edge | $O(1)$ |
| Remove edge | $O(1)$ |
| Check edge | $O(1)$ |
| Get neighbors of $v$ | $O(1 + \deg(v))$ |
| Remove vertex | $O(V)$ |
| Space | $O(V + E)$ |

The $O(1)$ bounds are expected, because they rest on `Map` operations (Chapter 8); for operations that insert or delete entries they are also amortized, since the hash table occasionally resizes. `getNeighbors` copies the neighbors of $v$ into a new array, so it takes time proportional to their number; in a directed graph, $\deg(v)$ here means the out-degree. `removeVertex` deletes $v$ from the neighbor map of every vertex, which is $|V|$ deletions.

### Adjacency matrix

An adjacency matrix stores the graph as a $|V| \times |V|$ matrix $M$ where $M[u][v]$ holds the weight of the edge from $u$ to $v$ (or $\infty$ if no edge exists; an unweighted edge gets weight 1). Vertices must be identified by integer indices $0, 1, \ldots, |V|-1$. The matrix of an undirected graph is symmetric: $M[u][v] = M[v][u]$.

```
Graph: 0 — 1        Adjacency matrix:
       |   |             0    1    2
       2 ——┘        0 [  ∞    1    1  ]
                    1 [  1    ∞    1  ]
                    2 [  1    1    ∞  ]
```

Space: $\Theta(V^2)$, regardless of the number of edges. This makes the adjacency matrix inefficient for sparse graphs but convenient for dense graphs, where the space is similar to an adjacency list.

```typescript
export class GraphMatrix {
  private matrix: number[][];
  private n: number;

  constructor(
    size: number,
    public readonly directed = false,
  ) {
    this.n = size;
    this.matrix = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => Infinity),
    );
  }

  addEdge(u: number, v: number, weight = 1): void {
    this.matrix[u]![v] = weight;
    if (!this.directed) {
      this.matrix[v]![u] = weight;
    }
  }

  hasEdge(u: number, v: number): boolean {
    return this.matrix[u]![v] !== Infinity;
  }

  getNeighbors(v: number): [number, number][] {
    const result: [number, number][] = [];
    for (let i = 0; i < this.n; i++) {
      if (this.matrix[v]![i] !== Infinity) {
        result.push([i, this.matrix[v]![i]!]);
      }
    }
    return result;
  }

  // ... vertexCount, removeEdge, getEdgeWeight, toMatrix
}
```

The complexity of common operations with an adjacency matrix:

| Operation | Time |
|-----------|------|
| Add edge | $O(1)$ |
| Remove edge | $O(1)$ |
| Check edge | $O(1)$ |
| Get neighbors | $\Theta(V)$ |
| Space | $\Theta(V^2)$ |

These bounds are worst-case: they index arrays and do not hash. Getting the neighbors of $v$ scans the whole row of $v$, so it costs $\Theta(V)$ even for a vertex with no neighbors at all.

### When to use which?

| Criterion | Adjacency list | Adjacency matrix |
|-----------|---------------|-----------------|
| Space | $O(V + E)$ | $O(V^2)$ |
| Edge lookup | $O(1)$ expected, with `Map` | $O(1)$ |
| Iterate neighbors | $O(1 + \deg(v))$ | $\Theta(V)$ |
| Best for | Sparse graphs | Dense graphs |
| Algorithms | BFS, DFS, Dijkstra, Kruskal | Floyd-Warshall, matrix algorithms |

Most graph algorithms iterate over the neighbors of each vertex, making the adjacency list the better choice for sparse graphs. The adjacency matrix is preferred when $|E|$ is close to $|V|^2$ or when constant-time edge lookups with integer indices are important (e.g., Floyd-Warshall in Chapter 13).

Throughout this book, we default to the adjacency list representation.

## Breadth-first search (BFS)

The **distance** $\delta(s, v)$ from a vertex $s$ to a vertex $v$ is the length of a shortest path from $s$ to $v$, that is, the smallest number of edges on any path from $s$ to $v$; if $v$ is not reachable from $s$, then $\delta(s, v) = \infty$. (Chapter 13 extends $\delta$ to weighted graphs.) Breadth-first search explores a graph **level by level**: it visits all vertices at distance $d$ from the source before any vertex at distance $d + 1$. This guarantees that BFS finds a **shortest path** (fewest edges) from the source to every reachable vertex in an unweighted graph.

### The algorithm

BFS maintains a **queue** of vertices that have been discovered but whose neighbors have not been scanned yet. For every discovered vertex $v$ it records $\text{dist}[v]$, the length of the path along which $v$ was found, and the **parent** of $v$, the vertex from which $v$ was discovered. Starting from a source vertex $s$:

1. Mark $s$ as discovered with $\text{dist}[s] = 0$ and no parent, and enqueue $s$.
2. While the queue is not empty:
   a. Dequeue a vertex $u$.
   b. For each neighbor $v$ of $u$ that has not been discovered:
      - Mark $v$ as discovered with $\text{dist}[v] = \text{dist}[u] + 1$.
      - Record $u$ as the parent of $v$.
      - Enqueue $v$.

The queue ensures that vertices are processed in the order they are discovered, which, as we prove below, is the order of non-decreasing distance from $s$.

### Trace-through

Consider the following undirected graph, starting BFS from vertex 1:

```
    1 — 2 — 5
    |   |
    3 — 4
```

We build it by adding the edges $(1, 2)$, $(1, 3)$, $(2, 4)$, $(2, 5)$, $(3, 4)$ in this order, so every vertex lists its neighbors in increasing order; for example, the neighbors of 2 are 1, 4, 5.

| Step | Dequeue $u$ | Neighbors of $u$ | Newly discovered | Queue after the step (front → back) |
|------|-------------|------------------|------------------|-------------------------------------|
| 0 | — | — | 1, with $\text{dist} = 0$ | [1] |
| 1 | 1 | 2, 3 | 2, 3, with $\text{dist} = 1$ | [2, 3] |
| 2 | 2 | 1, 4, 5 | 4, 5, with $\text{dist} = 2$ | [3, 4, 5] |
| 3 | 3 | 1, 4 | none: both already discovered | [4, 5] |
| 4 | 4 | 2, 3 | none | [5] |
| 5 | 5 | 2 | none | [] |

Every vertex is visited exactly once. The distances are correct: 2 and 3 are 1 edge from 1; 4 and 5 are 2 edges from 1. The parents are 1 for vertices 2 and 3 and 2 for vertices 4 and 5. Vertex 4 is a neighbor of both 2 and 3, and its parent is 2 because 2 is dequeued first.

### Implementation

```typescript
export interface BFSResult<T> {
  parent: Map<T, T | undefined>;
  distance: Map<T, number>;
  order: T[];
}

export function bfs<T>(graph: Graph<T>, source: T): BFSResult<T> {
  const parent = new Map<T, T | undefined>();
  const distance = new Map<T, number>();
  const order: T[] = [];

  parent.set(source, undefined);
  distance.set(source, 0);
  order.push(source);

  const queue: T[] = [source];
  let head = 0;

  while (head < queue.length) {
    const u = queue[head++]!;
    const d = distance.get(u)!;

    for (const [v] of graph.getNeighbors(u)) {
      if (!distance.has(v)) {
        distance.set(v, d + 1);
        parent.set(v, u);
        order.push(v);
        queue.push(v);
      }
    }
  }

  return { parent, distance, order };
}
```

We use an array with a `head` pointer as a simple queue (avoiding the overhead of a linked-list queue for this application). Dequeuing reads `queue[head]` and advances `head`, which takes $O(1)$ time; removing the front element of the array instead would shift all the others, which takes linear time (Chapter 7). Unlike the circular buffer of Chapter 7, this queue never reuses a slot, but it does not need to: each vertex is enqueued at most once, so the array never holds more than $|V|$ entries. The `distance` map also serves as our "visited" set — a vertex has been discovered if and only if it has an entry in `distance`.

### Why BFS finds shortest paths

We show that when `bfs` returns, a vertex $v$ has been discovered if and only if it is reachable from $s$, and that then $\text{dist}[v] = \delta(s, v)$. The proof follows the levels of the graph. Let $D$ be the largest distance $\delta(s, v)$ over the vertices $v$ reachable from $s$.

**Claim.** For each $d = 0, 1, \ldots, D$ there is a moment during the run at which

1. every vertex $v$ with $\delta(s, v) \leq d$ has been discovered, with $\text{dist}[v] = \delta(s, v)$;
2. no other vertex has been discovered; and
3. the queue holds exactly the vertices $v$ with $\delta(s, v) = d$.

*Proof.* By induction on $d$. For $d = 0$, take the moment just before the loop starts: only $s$ has been discovered, with $\text{dist}[s] = 0 = \delta(s, s)$, and the queue is $[s]$.

Now assume the claim for some $d < D$. From that moment on, the loop dequeues the vertices at distance $d$ one after another; vertices enqueued in the meantime join the queue behind them. When a vertex $u$ at distance $d$ is dequeued, every undiscovered neighbor $v$ of $u$ gets $\text{dist}[v] = \text{dist}[u] + 1 = d + 1$ (by part 1), and this is its distance. Indeed, $\delta(s, v) \leq d + 1$, because a shortest path from $s$ to $u$ followed by the edge $(u, v)$ is a path of $d + 1$ edges; and $\delta(s, v) > d$, because by part 1 all vertices at distance at most $d$ were discovered before this phase began. Conversely, every vertex $v$ at distance $d + 1$ is discovered in this phase: the vertex $u$ just before $v$ on a shortest path from $s$ to $v$ is at distance $d$, so $u$ is dequeued in this phase, and when it is, $v$ is either discovered at that point or already was (not before the phase, by part 2). After the last vertex at distance $d$ has been dequeued and its neighbors scanned, the vertices discovered in this phase, which are exactly the vertices at distance $d + 1$, are the ones in the queue. This is the moment for $d + 1$. $\square$

At the moment for $d = D$, the queue holds the vertices at distance $D$. Dequeuing them discovers nothing new, because a newly discovered vertex would be at distance $D + 1$ by the argument above, and no reachable vertex is that far from $s$. So the queue runs empty and the loop ends. At that point, by parts 1 and 2, exactly the reachable vertices have been discovered, each with the correct distance. The claim also shows that BFS discovers and dequeues the vertices in order of non-decreasing distance, which is the "level by level" order we promised.

### Path reconstruction

The parent pointers produced by BFS form a tree rooted at $s$, the **BFS tree**, whose edges are $(\text{parent}[v], v)$ for every discovered vertex $v \neq s$. By the proof above, every such edge goes from a vertex at distance $d$ to a vertex at distance $d + 1$, so following parent pointers from $v$ back to $s$ takes exactly $\delta(s, v)$ steps: the tree path from $s$ to $v$ is a shortest path. The BFS tree is therefore a **shortest-path tree**. To reconstruct the shortest path from source to target, follow parent pointers backward from the target:

```typescript
export function reconstructPath<T>(
  parent: Map<T, T | undefined>,
  source: T,
  target: T,
): T[] | null {
  if (!parent.has(target)) return null;

  const path: T[] = [];
  let current: T | undefined = target;
  while (current !== undefined) {
    path.push(current);
    current = parent.get(current);
  }
  path.reverse();

  if (path[0] !== source) return null;
  return path;
}
```

If the target was never discovered, it is not reachable and there is no path. The loop stops at the root of the tree, whose parent is `undefined`. The final check returns `null` when the parent map came from a search started at a vertex other than `source`. The function takes time proportional to the length of the path, which is $O(V)$.

### Complexity

- **Time:** $O(V + E)$. Every vertex is enqueued and dequeued at most once, because it is enqueued only when it is discovered: $O(V)$. When a vertex $u$ is dequeued, `getNeighbors(u)` builds and scans its list of neighbors, which takes $O(1 + \deg(u))$ time (the out-degree for a directed graph). Summed over all vertices, the lists hold $2|E|$ entries for an undirected graph and $|E|$ for a directed graph, so the total is $O(V + E)$. Only the vertices reachable from $s$ are dequeued, so BFS often does much less work than this bound.
- **Space:** $O(V)$ for the queue, the parent and distance maps, and the `order` array, each of which holds at most one entry per vertex, plus the array that `getNeighbors` returns for the vertex being scanned, which has at most $|V|$ entries; only one such array is in use at a time.

The $O(1)$ cost of each `Map` operation, and therefore each of these time bounds, is an expected bound (Chapter 8). This applies to every algorithm in this chapter. If the vertices are the integers $0, 1, \ldots, |V| - 1$, arrays can replace the maps, and the same bounds hold in the worst case.

BFS computes shortest paths only when every edge counts the same. For weighted graphs, we need Dijkstra's algorithm (Chapter 13).

## Depth-first search (DFS)

Depth-first search explores a graph by going **as deep as possible** along each branch before backtracking. Where BFS explores level by level (breadth-first), DFS explores path by path (depth-first).

### The algorithm

DFS assigns two timestamps to each vertex:

- **Discovery time** $d[v]$: when the vertex is first encountered.
- **Finish time** $f[v]$: when the scan of $v$'s neighbors is complete, so that every vertex discovered from $v$, directly or through other vertices, has been fully explored.

Both come from one clock that starts at 0 and advances by 1 at every discovery and at every finish. Each vertex is discovered once and finished once, so the timestamps are the $2|V|$ distinct integers $0, 1, \ldots, 2|V| - 1$, and $d[v] < f[v]$ for every vertex $v$. (CLRS starts the clock at 1; only the numbering differs.)

DFS is built around a recursive procedure $\text{visit}(u)$:

1. Mark $u$ as discovered (record $d[u]$).
2. For each neighbor $v$ of $u$, in the order of $u$'s neighbor list: if $v$ is still undiscovered, record $u$ as the parent of $v$ and call $\text{visit}(v)$.
3. Mark $u$ as finished (record $f[u]$).

The search calls $\text{visit}$ on a first vertex, which discovers every vertex reachable from it. Some vertices may remain undiscovered: in an undirected graph, those outside the first vertex's connected component; in a directed graph, possibly others too (in the graph $1 \to 2$, starting from 2 never reaches 1). DFS then restarts by calling $\text{visit}$ on an undiscovered vertex, and repeats until every vertex has been discovered. Our implementation tries the vertices in the order of `graph.getVertices()`. Each restart grows a new tree of parent pointers, rooted at the vertex it starts from, and together these trees form the **DFS forest**. We use the words ancestor and descendant from Chapter 9 for the trees of this forest; as there, every vertex is its own ancestor and descendant, and a proper ancestor (descendant) is one other than the vertex itself.

At any moment, the vertices that are discovered but not yet finished are exactly those whose $\text{visit}$ call is still running. Each of these calls was made by the call of the vertex's parent, so the running calls form a chain: the current vertex, its parent, its parent's parent, and so on up to the root of the current tree. In other words, the discovered but unfinished vertices are the current vertex and its ancestors, and they are exactly the vertices on the recursion stack.

### Trace-through

Consider the directed graph:

```
    1 → 2 → 3
    ↓       ↓
    4 → 5   6
        ↑   |
        └───┘
```

We add the edges $1 \to 2$, $1 \to 4$, $2 \to 3$, $3 \to 6$, $6 \to 5$, $4 \to 5$ in this order, so vertex 1 lists its neighbors as 2, 4; every other vertex has at most one neighbor. Starting DFS from vertex 1:

| Action | Vertex | Time | Discovered, not finished (the recursion stack) |
|--------|--------|------|--------------------|
| Discover | 1 | 0 | [1] |
| Discover | 2 | 1 | [1, 2] |
| Discover | 3 | 2 | [1, 2, 3] |
| Discover | 6 | 3 | [1, 2, 3, 6] |
| Discover | 5 | 4 | [1, 2, 3, 6, 5] |
| Finish | 5 | 5 | [1, 2, 3, 6] |
| Finish | 6 | 6 | [1, 2, 3] |
| Finish | 3 | 7 | [1, 2] |
| Finish | 2 | 8 | [1] |
| Discover | 4 | 9 | [1, 4] |
| Scan $4 \to 5$ | (5 already finished) | — | [1, 4] |
| Finish | 4 | 10 | [1] |
| Finish | 1 | 11 | [] |

All vertices are reachable from 1, so the DFS forest is a single tree, with the edges $1 \to 2$, $2 \to 3$, $3 \to 6$, $6 \to 5$, and $1 \to 4$. The intervals $[d[v], f[v]]$ are $[0, 11]$ for 1, $[1, 8]$ for 2, $[2, 7]$ for 3, $[3, 6]$ for 6, $[4, 5]$ for 5, and $[9, 10]$ for 4. The intervals of 1, 2, 3, 6, and 5 lie one inside the other, like the calls on the recursion stack, and the interval of 4 lies inside that of 1 but is disjoint from the others.

The discovery and finish times satisfy the **parenthesis theorem**: for any two vertices $u$ and $v$, either the intervals $[d[u], f[u]]$ and $[d[v], f[v]]$ are entirely disjoint (neither is an ancestor of the other) or one is entirely contained within the other (one is an ancestor).

*Proof.* Let $u \neq v$, named so that $d[u] < d[v]$. When $v$ is discovered, the vertices discovered but not yet finished are $v$ and its ancestors, as we saw above. So $u$ is an ancestor of $v$ exactly when $u$ is unfinished at time $d[v]$, that is, when $d[v] < f[u]$. If $f[u] < d[v]$, the two intervals are disjoint; $u$ is not an ancestor of $v$, as we just saw, and $v$ is not an ancestor of $u$, because an ancestor is discovered before its descendants. If $d[v] < f[u]$, then $u$ is an ancestor of $v$. The call $\text{visit}(v)$ started while $\text{visit}(u)$ was running, and since recursive calls return in the reverse order of being made, it returns first: $f[v] < f[u]$, so $[d[v], f[v]]$ lies inside $[d[u], f[u]]$. $\square$

In particular, $v$ is a proper descendant of $u$ if and only if $d[u] < d[v] < f[v] < f[u]$.

### Edge classification

During DFS on a directed graph, every edge $(u, v)$ is examined once, when $u$ scans its neighbors, and falls into one of four categories based on the state of $v$ when the edge is explored:

| Edge type | Condition | Meaning |
|-----------|-----------|---------|
| **Tree edge** | $v$ is undiscovered | $v$ is discovered via this edge (part of the DFS tree) |
| **Back edge** | $v$ is discovered but not finished | $v$ is an ancestor of $u$ — indicates a **cycle** |
| **Forward edge** | $v$ is finished and $d[u] < d[v]$ | $v$ is a descendant of $u$ already fully explored via another path |
| **Cross edge** | $v$ is finished and $d[u] > d[v]$ | $v$ is in a different, already-finished subtree |

The meanings follow from the parenthesis theorem. When the edge is examined, $u$ is discovered but not finished.

- If $v$ is also discovered but not finished, $v$ is on the recursion stack, so it is an ancestor of $u$. A self-loop $(u, u)$ is a back edge.
- If $v$ is finished and $d[u] < d[v]$, then $v$ was discovered while $\text{visit}(u)$ was running, so $v$ is a proper descendant of $u$. It was reached along another path, since otherwise this would be its tree edge.
- If $v$ is finished and $d[v] < d[u]$, then $f[v] < f[u]$ as well, because $v$ has finished and $u$ has not. Neither interval can contain the other (that would need $d[u] < d[v]$ or $f[u] < f[v]$), so they are disjoint: $v$ finished before $u$ was discovered, and neither vertex is a descendant of the other.

In our trace, $4 \to 5$ is a cross edge: when 4 scans it, right after its discovery at time 9, vertex 5 has finished (at time 5), and $d[5] = 4 < d[4] = 9$. The five other edges are tree edges. If we added the edges $5 \to 2$ and $1 \to 5$ after the others, no timestamp would change. $5 \to 2$ would be a back edge, because 2 is on the stack when 5 scans it, right after its discovery at time 4, and it closes the cycle $2 \to 3 \to 6 \to 5 \to 2$. $1 \to 5$ would be a forward edge: 1 scans it last, after 4 has finished, when 5 is finished and $d[1] = 0 < d[5] = 4$.

For **undirected** graphs, only tree edges and back edges are possible. An undirected edge is examined twice, once from each endpoint, and we classify it when it is examined first. Name its endpoints so that $d[u] < d[v]$. Vertex $u$ scans all its neighbors before it finishes, so $v$ is discovered before $f[u]$; by the parenthesis theorem, $v$ is a descendant of $u$, and $\text{visit}(v)$ runs entirely inside $\text{visit}(u)$. If $v$ is already discovered when $u$ examines the edge, then $\text{visit}(v)$ has already run, and it examined the edge from $v$'s side first. So there are two cases. If $u$ examines the edge first, $v$ is undiscovered at that moment, and the edge is a tree edge. If $v$ examines it first, $u$ is an ancestor of $v$ that has not finished, and the edge is a back edge. Forward and cross edges therefore cannot occur.

### Implementation

```typescript
export type EdgeType = 'tree' | 'back' | 'forward' | 'cross';

export interface ClassifiedEdge<T> {
  from: T;
  to: T;
  type: EdgeType;
}

export interface DFSResult<T> {
  discovery: Map<T, number>;
  finish: Map<T, number>;
  parent: Map<T, T | undefined>;
  order: T[];
  edges: ClassifiedEdge<T>[];
}

export function dfs<T>(graph: Graph<T>, startOrder?: T[]): DFSResult<T> {
  const discovery = new Map<T, number>();
  const finish = new Map<T, number>();
  const parent = new Map<T, T | undefined>();
  const order: T[] = [];
  const edges: ClassifiedEdge<T>[] = [];
  let time = 0;

  const vertices = startOrder ?? graph.getVertices();

  function visit(u: T): void {
    discovery.set(u, time++);
    order.push(u);

    for (const [v] of graph.getNeighbors(u)) {
      if (!discovery.has(v)) {
        edges.push({ from: u, to: v, type: 'tree' });
        parent.set(v, u);
        visit(v);
      } else if (!finish.has(v)) {
        if (!graph.directed && parent.get(u) === v) continue;
        edges.push({ from: u, to: v, type: 'back' });
      } else if (graph.directed) {
        if (discovery.get(u)! < discovery.get(v)!) {
          edges.push({ from: u, to: v, type: 'forward' });
        } else {
          edges.push({ from: u, to: v, type: 'cross' });
        }
      }
    }

    finish.set(u, time++);
  }

  for (const v of vertices) {
    if (!discovery.has(v)) {
      parent.set(v, undefined);
      visit(v);
    }
  }

  return { discovery, finish, parent, order, edges };
}
```

The optional argument `startOrder` lets the caller choose the order in which the outer loop tries the vertices as roots of new trees; by default it is the order of `getVertices()`. The three-state classification (undiscovered, discovered but not finished, finished) maps directly to the colors used in textbooks: white, gray, black.

For undirected graphs, the code must not record an edge a second time when it examines it from the other endpoint. There are two such second examinations. If $v$ is the parent of $u$, the edge is the tree edge we just traversed to reach $u$, not a true back edge, and the `continue` skips it. If $v$ is finished, $v$ is a descendant of $u$ that has already recorded the edge as a back edge, and the last branch, which only classifies edges of directed graphs, skips it. So for an undirected graph, `edges` holds every edge exactly once.

### Complexity

- **Time:** $O(V + E)$. The outer loop considers each vertex once, and $\text{visit}$ is called exactly once per vertex: $O(V)$. The call $\text{visit}(u)$ scans the neighbor list of $u$ once, in $O(1 + \deg(u))$ time (the out-degree for a directed graph). The lists hold $|E|$ entries in total for a directed graph and $2|E|$ for an undirected graph, so each edge is examined once for directed graphs or twice for undirected: $O(E)$.
- **Space:** $O(V + E)$. The recursion stack, the parent map, and the discovery and finish times take $O(V)$; in the worst case (a path graph), the recursion depth is $|V|$. The output list `edges` has one entry per edge, $O(E)$. Each running call $\text{visit}(u)$ also holds the array that `getNeighbors(u)` returned, until the call ends. The vertices on the stack are different, so these arrays hold at most $|E|$ entries together ($2|E|$ for an undirected graph), and they can come close to that. In the DAG on the vertices $1, \ldots, n$ with an edge $(i, j)$ for every $i < j$, each neighbor list in increasing order, the search goes down the path $1, 2, \ldots, n$ before any call ends, and the arrays on the stack then hold all $n(n - 1)/2$ edges. A search that walked each neighbor list in place, without copying it, would need only $O(V)$ space besides its output, but our `Graph` class has no method for that.

The recursion depth matters in practice, because JavaScript engines limit the size of the call stack. With Node.js 22 and its default stack size, our `dfs` throws `RangeError: Maximum call stack size exceeded` on a directed path of 10,000 vertices; in our runs the limit was about 4,000 vertices. For deep graphs, DFS must manage its own stack (Chapter 7) in an array instead of using recursion, storing for each vertex on the stack how far the scan of its neighbor list has progressed, so that finish times come out the same.

## Topological sort

A **topological sort** (or topological ordering) of a DAG is a linear ordering of all its vertices such that for every directed edge $(u, v)$, vertex $u$ appears before $v$ in the ordering. It follows that if there is a path from $u$ to $v$ with $u \neq v$, then $u$ comes first, because every edge of the path leads forward in the ordering.

Topological sort is only defined for directed acyclic graphs (DAGs). A directed graph with a cycle $\langle v_0, v_1, \ldots, v_k \rangle$, $v_k = v_0$, has no valid topological ordering: $v_0$ would have to come before $v_1$, $v_1$ before $v_2$, and so on around the cycle, so $v_0$ would have to come before itself. Conversely, every DAG has a topological ordering; the correctness proof of Kahn's algorithm below shows this.

### Applications

- **Build systems** (Make, Bazel): compile source files in dependency order.
- **Task scheduling:** schedule jobs so that each job's prerequisites are completed first.
- **Course prerequisites:** determine a valid order to take courses.
- **Spreadsheet evaluation:** compute cells in an order that respects formula dependencies.
- **Package managers** (npm, apt): install dependencies before dependents.

### Kahn's algorithm (BFS-based)

Kahn's algorithm (1962) uses the idea that a vertex with no incoming edges can safely go first in the ordering:

1. Compute the in-degree of every vertex.
2. Add all vertices with in-degree 0 to a queue.
3. While the queue is not empty:
   a. Dequeue a vertex $u$ and add it to the result.
   b. For each neighbor $v$ of $u$, decrement $v$'s in-degree. If $v$'s in-degree becomes 0, enqueue $v$.
4. If the result contains all vertices, return it. Otherwise, the graph has a cycle.

Think of step 3 as removing $u$ from the graph together with its outgoing edges: the vertices that lose their last incoming edge become new candidates. The algorithm does not delete anything; it only decrements counters.

```typescript
export function topologicalSortKahn<T>(graph: Graph<T>): T[] | null {
  if (!graph.directed) {
    throw new Error('Topological sort is only defined for directed graphs');
  }

  const vertices = graph.getVertices();
  const inDeg = new Map<T, number>();

  for (const v of vertices) {
    inDeg.set(v, 0);
  }
  for (const u of vertices) {
    for (const [v] of graph.getNeighbors(u)) {
      inDeg.set(v, inDeg.get(v)! + 1);
    }
  }

  const queue: T[] = [];
  for (const [v, deg] of inDeg) {
    if (deg === 0) queue.push(v);
  }

  const order: T[] = [];
  let head = 0;

  while (head < queue.length) {
    const u = queue[head++]!;
    order.push(u);

    for (const [v] of graph.getNeighbors(u)) {
      const newDeg = inDeg.get(v)! - 1;
      inDeg.set(v, newDeg);
      if (newDeg === 0) queue.push(v);
    }
  }

  return order.length === vertices.length ? order : null;
}
```

**Cycle detection:** If the graph has a cycle, some vertices will never reach in-degree 0 and will never be enqueued. The algorithm detects this by checking whether all vertices were processed.

**Why it works.** Before and after each iteration of the loop, the counter $\text{inDeg}[v]$ equals the number of edges $(u, v)$ entering $v$ whose start vertex $u$ has not been output yet. It starts at the in-degree of $v$, and outputting $u$ decrements it once for each edge $(u, v)$. Three consequences follow.

1. *The output respects every edge.* A vertex $v$ is enqueued only when its counter is 0, that is, after the start vertices of all edges entering $v$ have been output. The queue outputs vertices in the order in which they were enqueued, so for every edge $(u, v)$, if $v$ is output at all, $u$ is output before it.
2. *On a DAG, every vertex is output.* Suppose that when the queue runs empty, a nonempty set $R$ of vertices has not been output. Every vertex that was enqueued has been output, so the vertices of $R$ were never enqueued and their counters are positive: each vertex of $R$ has an incoming edge from a vertex that has not been output, which is again in $R$. Start anywhere in $R$ and keep stepping backward along such edges. Since $R$ is finite, we eventually return to a vertex we have already been at, and the steps in between, read forward, form a cycle. So on a DAG, $R$ is empty.
3. *On a graph with a cycle, the vertices of the cycle are never output.* By point 1, each vertex of the cycle can be output only after its predecessor on the cycle, so none of them can be output first.

So the function returns a topological ordering if the graph is a DAG, and `null` if the graph has a cycle. Point 2 also proves that every DAG has a topological ordering.

### DFS-based topological sort

An alternative approach uses DFS. A topological ordering is the **reverse** of the DFS finish-time order: the vertex that finishes last should appear first.

```typescript
export function topologicalSortDFS<T>(graph: Graph<T>): T[] | null {
  if (!graph.directed) {
    throw new Error('Topological sort is only defined for directed graphs');
  }

  const vertices = graph.getVertices();

  const enum Color {
    White,
    Gray,
    Black,
  }

  const color = new Map<T, Color>();
  for (const v of vertices) {
    color.set(v, Color.White);
  }

  const order: T[] = [];
  let hasCycle = false;

  function visit(u: T): void {
    if (hasCycle) return;
    color.set(u, Color.Gray);

    for (const [v] of graph.getNeighbors(u)) {
      const c = color.get(v)!;
      if (c === Color.Gray) {
        hasCycle = true;
        return;
      }
      if (c === Color.White) {
        visit(v);
        if (hasCycle) return;
      }
    }

    color.set(u, Color.Black);
    order.push(u);
  }

  for (const v of vertices) {
    if (color.get(v) === Color.White) {
      visit(v);
      if (hasCycle) return null;
    }
  }

  order.reverse();
  return order;
}
```

The colors are the three states of `dfs`: white is undiscovered, gray is discovered but not finished, black is finished. Instead of recording finish times, `visit` appends each vertex to `order` when it finishes, so the reversed `order` lists the vertices by decreasing finish time. When we encounter a gray vertex (an ancestor on the current DFS path), we have found a back edge, which means the graph has a cycle: for a back edge $(u, v)$, the tree path from $v$ down to $u$ followed by the edge $(u, v)$ is a cycle.

**Why it works.** Suppose the search never meets a gray neighbor. Take any edge $(u, v)$; it is examined while $u$ is gray. Then $v$ is either white, and $\text{visit}(v)$ runs and finishes inside $\text{visit}(u)$, or black, and it has already finished. Either way $f[v] < f[u]$, so $u$ comes before $v$ in the reversed order, which is therefore a topological ordering. A graph with a cycle has no topological ordering, so on such a graph the search must meet a gray neighbor, and the function returns `null`.

### Trace-through

Consider the "dressing order" DAG, in which an edge $u \to v$ means that $u$ must be put on before $v$:

```
undershorts → pants → shoes
                pants → belt → jacket
shirt → belt
shirt → tie → jacket
socks → shoes
watch (isolated)
```

We add the edges from top to bottom as listed (and `watch` with `addVertex`), so `getVertices()` returns undershorts, pants, shoes, belt, jacket, shirt, tie, socks, watch.

**Kahn's algorithm.** The in-degrees are 0 for undershorts, shirt, socks, and watch, 1 for pants and tie, and 2 for shoes, belt, and jacket. The queue starts with the four vertices of in-degree 0, in the order of `getVertices()`. Dequeuing a vertex decrements the counters of its neighbors:

| Step | Dequeue | Counter changes | Queue after the step |
|------|---------|-----------------|----------------------|
| 1 | undershorts | pants 1 → 0 | [shirt, socks, watch, pants] |
| 2 | shirt | belt 2 → 1, tie 1 → 0 | [socks, watch, pants, tie] |
| 3 | socks | shoes 2 → 1 | [watch, pants, tie] |
| 4 | watch | — | [pants, tie] |
| 5 | pants | shoes 1 → 0, belt 1 → 0 | [tie, shoes, belt] |
| 6 | tie | jacket 2 → 1 | [shoes, belt] |
| 7 | shoes | — | [belt] |
| 8 | belt | jacket 1 → 0 | [jacket] |
| 9 | jacket | — | [] |

All nine vertices are output, so the graph is a DAG, and the result is:

```
undershorts, shirt, socks, watch, pants, tie, shoes, belt, jacket
```

**DFS-based topological sort.** The search starts at undershorts and goes down to pants and shoes; after shoes finishes, it continues from pants to belt and jacket. It then starts new trees at shirt (whose only undiscovered neighbor is tie), at socks, and at watch. The `dfs` function scans in the same order, and its timestamps are:

| Vertex | $d$ | $f$ |
|--------|-----|-----|
| undershorts | 0 | 9 |
| pants | 1 | 8 |
| shoes | 2 | 3 |
| belt | 4 | 7 |
| jacket | 5 | 6 |
| shirt | 10 | 13 |
| tie | 11 | 12 |
| socks | 14 | 15 |
| watch | 16 | 17 |

Listing the vertices by decreasing finish time gives a different but equally valid ordering:

```
watch, socks, shirt, tie, undershorts, pants, belt, jacket, shoes
```

### Complexity

Both algorithms run in $O(V + E)$ time.

- **Kahn's algorithm** scans every neighbor list once to compute the in-degrees, and the neighbor list of each dequeued vertex once more. Each vertex is enqueued and dequeued at most once. It uses $O(V)$ space: the in-degree map, the queue, and the result hold at most $|V|$ entries each, and only one array returned by `getNeighbors` is in use at a time.
- **The DFS-based version** is a depth-first search that stops early if it finds a cycle, so the analysis of DFS applies: $O(V + E)$ time, and $O(V + E)$ space. The colors, the result, and the recursion stack take $O(V)$, but, as in `dfs`, every running call of `visit` holds a copy of its vertex's neighbor list, and on the DAG of the DFS complexity analysis these copies hold all $|E|$ edges at once.

## Cycle detection

Cycle detection determines whether a graph contains a cycle. This is important for:

- Validating that a dependency graph is a DAG (and thus can be topologically sorted).
- Detecting deadlocks in resource allocation graphs.
- Identifying possible infinite loops in state machines.

### Directed cycle detection

A directed graph has a cycle if and only if a DFS discovers a **back edge** — an edge to a vertex that is currently being explored (gray in the three-color scheme).

```typescript
export function hasDirectedCycle<T>(graph: Graph<T>): boolean {
  if (!graph.directed) {
    throw new Error('Use hasUndirectedCycle for undirected graphs');
  }

  const enum Color {
    White,
    Gray,
    Black,
  }

  const color = new Map<T, Color>();
  for (const v of graph.getVertices()) {
    color.set(v, Color.White);
  }

  function visit(u: T): boolean {
    color.set(u, Color.Gray);

    for (const [v] of graph.getNeighbors(u)) {
      const c = color.get(v)!;
      if (c === Color.Gray) return true;
      if (c === Color.White && visit(v)) return true;
    }

    color.set(u, Color.Black);
    return false;
  }

  for (const v of graph.getVertices()) {
    if (color.get(v) === Color.White && visit(v)) {
      return true;
    }
  }
  return false;
}
```

The three colors are essential for directed cycle detection. A vertex colored gray is on the current DFS path. If we encounter a gray vertex, we have found a cycle. A black vertex (already finished) is not on the current path — an edge to a black vertex is a cross or forward edge, not evidence of a cycle. For example, in the DAG with edges $1 \to 2$, $1 \to 3$, $3 \to 2$, the search from 1 finishes 2 before it discovers 3. When 3 then scans $3 \to 2$, vertex 2 is black, and the edge is a cross edge. With only two states, 2 would merely be "visited", and the search would report a cycle that does not exist.

**Why it works.** If DFS finds a back edge $(u, v)$, then $v$ is an ancestor of $u$, and the tree path from $v$ down to $u$ followed by the edge $(u, v)$ is a cycle (for a self-loop, $u = v$ and the cycle has length 1). Conversely, suppose a complete DFS finds no back edge, which is what happens when `hasDirectedCycle` returns `false`. Then $f[v] < f[u]$ for every edge $(u, v)$, by the argument we gave for the DFS-based topological sort. Along a cycle $\langle v_0, v_1, \ldots, v_k \rangle$ with $v_k = v_0$, the finish times would then strictly decrease, $f[v_0] > f[v_1] > \cdots > f[v_k] = f[v_0]$, which is impossible. So the graph has a cycle if and only if DFS finds a back edge, whatever order it visits the vertices in.

### Undirected cycle detection

For undirected graphs, cycle detection is simpler. During DFS, if we encounter a visited vertex that is not the parent of the current vertex, we have found a cycle:

```typescript
export function hasUndirectedCycle<T>(graph: Graph<T>): boolean {
  if (graph.directed) {
    throw new Error('Use hasDirectedCycle for directed graphs');
  }

  const visited = new Set<T>();

  function visit(u: T, parent: T | undefined): boolean {
    visited.add(u);

    for (const [v] of graph.getNeighbors(u)) {
      if (!visited.has(v)) {
        if (visit(v, u)) return true;
      } else if (v !== parent) {
        return true;
      }
    }
    return false;
  }

  for (const v of graph.getVertices()) {
    if (!visited.has(v)) {
      if (visit(v, undefined)) return true;
    }
  }
  return false;
}
```

We only need two states (visited / not visited) instead of three, because in an undirected graph every non-tree edge to a visited non-parent vertex indicates a cycle. There are no forward or cross edges to worry about.

**Why it works.** Recall that an undirected graph has no self-loops and at most one edge between two vertices, so $v$ appears at most once in the neighbor list of $u$, and `visit(u, ...)` examines each neighbor of $u$ at most once.

- *If the function returns `true`, the graph has a cycle.* Suppose it returns while $u$ examines a visited neighbor $v$ other than its parent. We show first that the call $\text{visit}(v)$ is still running. Suppose it had ended. It returned `false`, since otherwise the whole function would have returned `true` at that point, so it examined every neighbor of $v$, including $u$. At that moment $u$ cannot have been unvisited: then $\text{visit}(u)$ would have run and ended inside $\text{visit}(v)$, but it is running now. So $u$ was visited, and since the function did not return `true`, $u$ was the parent of $v$. But then $u$ already examined $v$, when it discovered $v$, and it does not examine $v$ a second time. So $\text{visit}(v)$ is still running, which makes $v$ an ancestor of $u$ (the running calls are those of $u$ and its ancestors). It is neither $u$ (there are no self-loops) nor the parent of $u$, so the tree path from $v$ down to $u$ has at least two edges, and together with the edge $(u, v)$ it forms a cycle of at least three vertices.
- *If the graph has a cycle, the function returns `true`.* Let $x$ be the vertex of the cycle that is discovered last, and let $y$ and $z$ be its two neighbors on the cycle; they are different, because the cycle has at least three vertices. Both were discovered before $x$, and at most one of them is the parent of $x$. When $x$ examines the other one, it is visited and not the parent, so the function returns `true` (unless it has returned earlier).

### Complexity

Both directed and undirected cycle detection run in $O(V + E)$ time and $O(V + E)$ space, since they are based on DFS: as in `dfs`, the copies of the neighbor lists held by the running calls of `visit` can add up to $\Theta(E)$ entries. The colors (for undirected graphs, the visited set) and the recursion stack take $O(V)$.

## Connected components

A **connected component** of an undirected graph is a maximal set of vertices such that every pair is connected by a path. BFS or DFS can find all connected components. Our implementation runs BFS from every vertex that no earlier search has reached:

```typescript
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
```

Each traversal from an unvisited vertex discovers one component. By the correctness of BFS, `bfs(graph, v)` discovers exactly the vertices reachable from $v$, and in an undirected graph these form the connected component of $v$. Every vertex of a component already found is in `seen`, so a vertex not in `seen` belongs to a new component. For example, for the graph built by adding the edges $(1, 2)$, $(2, 3)$, $(4, 5)$ and then the isolated vertex 6, the result is `[[1, 2, 3], [4, 5], [6]]`. A DFS from each unvisited vertex would find the same components; they are the trees of the DFS forest.

The total time is $O(V + E)$. A call `bfs(graph, v)` only touches the vertices and edges of the component of $v$, so it takes time proportional to their number. Every vertex and every edge belongs to exactly one component, so the calls together take $O(V + E)$ time, and the outer loop and the `seen` set add $O(V)$.

For directed graphs, the analogous concept is **strongly connected components** (SCCs): maximal sets of vertices where every vertex is reachable from every other vertex. Algorithms that find all SCCs in $O(V + E)$ time (Kosaraju's, Tarjan's) build on DFS. They are beyond the scope of this book; CLRS presents one in its chapter on elementary graph algorithms.

## BFS vs. DFS

| Property | BFS | DFS |
|----------|-----|-----|
| Traversal order | Level by level | As deep as possible |
| Data structure | Queue | Stack (recursion or explicit) |
| Shortest paths (unweighted) | Yes | No |
| Edge classes (directed), relative to the search tree | Tree, back, cross | Tree, back, forward, cross |
| Topological sort | Yes (Kahn's) | Yes (reverse finish order) |
| Cycle detection | Yes (via Kahn's / BFS topo sort) | Yes (back edge detection) |
| Memory | $O(V)$ — may store entire level | $O(V)$ — stack depth |
| Best for | Shortest paths, level-order | Cycle detection, topological sort, backtracking |

BFS produces no forward edges. A forward edge $(u, v)$ would be a non-tree edge to a proper descendant $v$ of $u$ in the BFS tree. Then $v$ is not a child of $u$ (the edge from $u$ to a child is that child's tree edge), so $v$ is at least two levels below $u$: $\text{dist}[v] \geq \text{dist}[u] + 2$. But $v$ is a neighbor of $u$, so $\delta(s, v) \leq \delta(s, u) + 1$, and $\text{dist} = \delta$ for both vertices. Back edges do occur in a directed graph: in the cycle $1 \to 2 \to 1$, BFS from 1 makes $1 \to 2$ a tree edge and $2 \to 1$ a back edge.

BFS from a source examines every vertex reachable from it once, and every edge leaving such a vertex once (an undirected edge from each of its two ends). DFS, which restarts until every vertex has been discovered, does the same for the whole graph. Both take $O(V + E)$ time. The choice between them depends on the problem:

- Use **BFS** when you need shortest paths in an unweighted graph or want to explore vertices in order of distance.
- Use **DFS** when you need to detect cycles, classify edges, compute topological orderings, or explore all paths for backtracking algorithms.

## Summary

A **graph** $G = (V, E)$ models pairwise relationships between objects. The two standard representations — **adjacency list** ($O(V + E)$ space, efficient neighbor iteration) and **adjacency matrix** ($O(V^2)$ space, $O(1)$ edge lookup) — offer different trade-offs suited to sparse and dense graphs respectively.

**Breadth-first search** explores vertices level by level using a queue, computing shortest distances in unweighted graphs in $O(V + E)$ time. **Depth-first search** explores as deep as possible using recursion, assigning discovery and finish timestamps that enable edge classification into tree, back, forward, and cross edges.

Two important applications of graph traversal are **topological sorting**, which produces a linear ordering of a DAG's vertices consistent with edge directions (by Kahn's algorithm or by reverse DFS finish order), and **cycle detection**, which determines whether a graph contains a cycle by looking for back edges. Running BFS or DFS from every vertex not yet reached finds the **connected components** of an undirected graph. All of these run in $O(V + E)$ time.

These traversal algorithms form the foundation for nearly every graph algorithm in the chapters that follow. In Chapter 13, we will combine BFS ideas with the priority queue from Chapter 11 to solve the single-source shortest-path problem on weighted graphs (Dijkstra's algorithm). In Chapter 14, we will use graph traversal to find minimum spanning trees.

## Exercises

**Exercise 12.1.** Draw the adjacency list and adjacency matrix for the following directed graph, numbering the vertices A to F as 0 to 5 for the matrix. Which representation uses less space?

```
    A → B → C
    ↓       ↑
    D → E → F
```

**Exercise 12.2.** Run BFS on the following undirected graph starting from vertex $s$, scanning the neighbors of each vertex in alphabetical order. Record the discovery order, the distance from $s$ to each vertex, and the BFS tree (parent pointers). Show the state of the queue at each step.

```
    s — a — b
    |       |
    c — d — e
        |
        f
```

**Exercise 12.3.** Run DFS on the graph from Exercise 12.2, starting from $s$ and scanning neighbors in alphabetical order. Record discovery and finish times for each vertex, and classify each edge as a tree edge or a back edge. Verify that the parenthesis theorem holds: for every pair of vertices, the intervals $[d[u], f[u]]$ and $[d[v], f[v]]$ are either disjoint or one contains the other.

**Exercise 12.4.** A **bipartite graph** is an undirected graph whose vertices can be partitioned into two sets $A$ and $B$ such that every edge connects a vertex in $A$ to a vertex in $B$. Prove that a graph is bipartite if and only if it contains no odd-length cycle. Then describe an $O(V + E)$ algorithm to determine whether a graph is bipartite, using BFS. (Hint: try to 2-color the graph level by level.)

**Exercise 12.5.** A tournament is a directed graph where every pair of vertices is connected by exactly one directed edge. Prove that every tournament has a Hamiltonian path (a path that visits every vertex exactly once). Then describe an $O(V \log V)$ algorithm to find one, assuming that we can check in $O(1)$ time which direction the edge between two given vertices has. (Hint: use divide-and-conquer.)
