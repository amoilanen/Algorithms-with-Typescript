# Minimum Spanning Trees

_In Chapter 13 we found shortest paths — the lightest routes between specific pairs of vertices. A different but equally important problem arises when we want to connect **all** vertices of a graph as cheaply as possible: laying cable between cities, wiring components on a circuit board, or clustering data points. The answer is a **minimum spanning tree (MST)**. In this chapter we define the MST problem, establish the theoretical foundation — the **cut property** and **cycle property** — that makes greedy algorithms correct, and present two classic algorithms: **Kruskal's algorithm**, which sorts edges and uses a Union-Find data structure, and **Prim's algorithm**, which grows a tree from a single vertex using a priority queue._

## The minimum spanning tree problem

Let $G = (V, E)$ be a connected, undirected graph with edge-weight function $w : E \to \mathbb{R}$. A **spanning tree** of $G$ is a subgraph $T = (V, E_T)$ that:

1. includes every vertex of $G$,
2. is connected, and
3. is acyclic (a tree).

Any spanning tree of a graph with $|V|$ vertices has exactly $|V| - 1$ edges: if we root the tree at any vertex, as in Chapter 9, and call the next vertex on the unique path from a vertex to the root its parent, then every vertex except the root has exactly one parent, and every edge joins a vertex to its parent. Since a spanning tree always contains all vertices, we often identify it with its set of edges $E_T$ and write $e \in T$ for $e \in E_T$. A **minimum spanning tree** is a spanning tree whose total edge weight

$$w(T) = \sum_{e \in E_T} w(e)$$

is minimized over all spanning trees of $G$. An MST is not necessarily unique — a graph can have multiple spanning trees with the same minimum total weight — but the minimum weight itself is unique.

Every connected graph has a spanning tree, and therefore an MST. To find a spanning tree, repeatedly delete an edge that lies on a cycle. This never disconnects the graph, because the rest of the cycle still joins the endpoints of the deleted edge. When no cycle is left, the remaining edges form a spanning tree. A finite graph has only finitely many spanning trees, so one of them has the minimum weight.

Unlike in the shortest-path problem of Chapter 13, negative weights cause no difficulty here. Every spanning tree has exactly $|V| - 1$ edges, so adding the same constant to every weight changes the weight of every spanning tree by the same amount and does not change which trees are minimum. The algorithms of this chapter only compare weights with each other and work unchanged with negative weights.

If $G$ is disconnected, no spanning tree exists; instead we can find a **minimum spanning forest**, a collection of MSTs, one for each connected component.

### An example

We will use the following graph with 7 vertices and 10 edges throughout the chapter. (We skip the letter $E$ in the vertex names so as not to confuse a vertex with the edge set $E$.)

```
    A ---4--- B
    |  \      |  \
    8    2    6    7
    |      \  |      \
    H         C ---4--- D
    |       / |
    1    7    2
    |  /      |
    G ---6--- F
```

A spanning tree of this graph keeps 6 of the 10 edges. For example, the edges $(A,B)$, $(A,H)$, $(B,C)$, $(B,D)$, $(C,F)$, $(F,G)$ form a spanning tree of weight $4 + 8 + 6 + 7 + 2 + 6 = 33$. The edges $(G,H)$, $(A,C)$, $(C,F)$, $(A,B)$, $(C,D)$, $(F,G)$ form a much lighter one, of weight $1 + 2 + 2 + 4 + 4 + 6 = 19$. Both algorithms of this chapter will find this second tree, which proves that it is an MST, and at the end of the chapter we will see that it is the only one.

When we build this graph in code, we add its edges in the order $(A,B)$, $(A,H)$, $(A,C)$, $(B,C)$, $(B,D)$, $(C,D)$, $(C,F)$, $(F,G)$, $(G,H)$, $(G,C)$. The `Graph` class of Chapter 12 lists edges and neighbors in an order that follows these insertions, and that order decides how the traces in this chapter break ties between edges of equal weight.

### Where MSTs appear

Minimum spanning trees arise naturally in many settings:

- **Network design.** Connecting cities with the least total cable, pipe, or road.
- **Cluster analysis.** Removing the $k - 1$ most expensive edges from an MST partitions data into $k$ clusters (single-linkage clustering).
- **Approximation algorithms.** The MST provides a 2-approximation for the metric Travelling Salesman Problem (Chapter 22).
- **Image segmentation.** Treating pixels as vertices and pixel differences as edge weights, the MST captures the structure of an image.

## Theoretical foundation

Both Kruskal's and Prim's algorithms are greedy — they build the MST by making locally optimal edge choices. The **cut property** and **cycle property** guarantee that these local choices lead to a globally optimal solution.

### Cuts and light edges

A **cut** $(S, V \setminus S)$ of a graph $G = (V, E)$ is a partition of the vertex set into two non-empty subsets. An edge **crosses** the cut if its endpoints are in different subsets. A cut **respects** a set $A$ of edges if no edge in $A$ crosses the cut. A **light edge** of a cut is a crossing edge with minimum weight among all crossing edges.

For example, in our example graph take $S = \{A, C\}$. Six edges cross the cut $(S, V \setminus S)$: $(A,B)$ with weight 4, $(A,H)$ with 8, $(B,C)$ with 6, $(C,D)$ with 4, $(C,F)$ with 2, and $(C,G)$ with 7. The cut respects the edge set $\{(A,C)\}$, because $(A,C)$ has both endpoints in $S$, and its only light edge is $(C,F)$. A cut can also have several light edges: for $S = \{A, F\}$, both $(A,C)$ and $(C,F)$ cross the cut with the minimum weight 2.

Every spanning tree must contain at least one edge crossing each cut, since otherwise no path in the tree could lead from $S$ to $V \setminus S$. The cut property below says that crossing with a light edge is never a mistake.

### Exchanging edges in a spanning tree

Both proofs below, and several arguments later in the chapter, modify a spanning tree by swapping one of its edges for another edge of the graph. Recall from Chapter 9 that a tree contains exactly one path between any two of its vertices. So if $T$ is a spanning tree and $e = (u, v)$ is an edge of $G$ that is not in $T$, then $T$ contains exactly one path from $u$ to $v$; together with $e$, this path forms a cycle.

**Lemma (Edge exchange).** Let $T$ be a spanning tree of $G$, let $e = (u, v)$ be an edge of $G$ that is not in $T$, and let $e'$ be any edge on the path from $u$ to $v$ in $T$. Then $T' = (T \setminus \{e'\}) \cup \{e\}$ is also a spanning tree of $G$, and $w(T') = w(T) - w(e') + w(e)$.

_Proof._ Let $e' = (x, y)$. First, removing $e'$ from $T$ leaves exactly two components, one containing $u$ and the other containing $v$. Every vertex $z$ stays connected to $x$ or to $y$: the path from $z$ to $x$ in $T$ either avoids $e'$, or uses it as its last edge (a path that ends at $x$ visits $x$ only once), in which case the part before that edge leads from $z$ to $y$ without $e'$. And $u$ and $v$ end up in different components, because the only path between them in $T$ uses $e'$.

Adding $e$ joins these two components, so $T'$ is connected. $T'$ is also acyclic: $T \setminus \{e'\}$ has no cycle, so a cycle in $T'$ would have to use $e$, and the rest of that cycle would be a path from $u$ to $v$ in $T \setminus \{e'\}$, which does not exist. A connected, acyclic subgraph that contains every vertex is a spanning tree. Finally, $T'$ differs from $T$ only by losing $e'$ and gaining $e$, which gives the weight formula. $\square$

### The cut property

**Theorem (Cut Property).** Let $A$ be a subset of some MST of $G$, and let $(S, V \setminus S)$ be any cut that respects $A$. Let $e = (u, v)$ be a light edge crossing the cut. Then $A \cup \{e\}$ is a subset of some MST.

_Proof._ Let $T$ be an MST containing $A$. If $T$ already contains $e$, we are done. Otherwise, consider the path from $u$ to $v$ in $T$. Say $u \in S$ and $v \notin S$ (otherwise swap the names). The path starts in $S$ and ends outside $S$, so at least one of its edges crosses the cut; call it $e'$. It is a different edge from $e$, because $e$ is not in $T$. We observe three things:

1. $e' \notin A$, because $e'$ crosses the cut and the cut respects $A$.
2. $w(e) \leq w(e')$, because $e$ is a light edge and $e'$ also crosses the cut.
3. By the edge exchange lemma, $T' = (T \setminus \{e'\}) \cup \{e\}$ is a spanning tree with $w(T') = w(T) - w(e') + w(e) \leq w(T)$.

Since $T$ is an MST, also $w(T') \geq w(T)$, so $w(T') = w(T)$ and $T'$ is an MST. It contains $e$, and by observation 1 it still contains all of $A$. $\square$

The theorem allows ties. When several crossing edges share the minimum weight, each of them is a light edge and each may be added; the proof only needs $w(e) \leq w(e')$, and in the case of a tie it produces a different MST $T'$ of the same weight. When $e$ is the only light edge of the cut, the same argument shows more: $e$ belongs to every MST. If some MST $T$ did not contain $e$, the path from $u$ to $v$ in $T$ would contain a crossing edge $e'$ with $w(e') > w(e)$, and the exchange would produce a spanning tree lighter than $T$.

### The cycle property

**Theorem (Cycle Property).** Let $C$ be any cycle in $G$, and let $e$ be the unique heaviest edge in $C$ (strictly heavier than all other edges in $C$). Then $e$ does not belong to any MST.

_Proof._ Suppose for contradiction that some MST $T$ contains $e = (u, v)$. As in the proof of the edge exchange lemma, removing $e$ from $T$ leaves exactly two components, one containing $u$ and the other containing $v$. The edges of $C$ other than $e$ form a path from $u$ to $v$, so one of them, say $e'$, has one endpoint in each component. The edge $e'$ is not in $T$, because $e$ is the only edge of $T$ between the two components; for the same reason, the path in $T$ between the endpoints of $e'$ must use $e$. The edge exchange lemma, applied to $e'$ and $e$, shows that $(T \setminus \{e\}) \cup \{e'\}$ is a spanning tree of weight $w(T) - w(e) + w(e') < w(T)$, since $e'$ is lighter than $e$. This contradicts the minimality of $T$. $\square$

Here the strict inequality matters. If a cycle has several heaviest edges, each of them may belong to an MST: in a triangle whose three edges all weigh 1, every edge is a heaviest edge of the cycle, yet every edge lies in some MST, since any two edges form one. Repeating the proof with $w(e') \leq w(e)$ shows only that for each heaviest edge $e$ of a cycle there is _some_ MST that avoids $e$.

The cut property tells us which edges are **safe** to add; the cycle property tells us which edges are **safe to exclude**. Both Kruskal's and Prim's algorithms are instantiations of a generic greedy MST strategy that repeatedly applies the cut property, which we describe next.

### A generic greedy algorithm

The generic strategy grows a set $A$ of edges one edge at a time, always adding a light edge of some cut that respects $A$:

```
GenericMST(G):
    A = {}
    while |A| < |V| - 1:
        choose a cut (S, V \ S) that respects A
        let (u, v) be a light edge of this cut
        A = A ∪ {(u, v)}
    return A
```

Its correctness rests on one loop invariant: **before each iteration, $A$ is a subset of some MST.**

- **Initialization.** A connected graph has an MST, as we saw above, and the empty set is a subset of it.
- **Maintenance.** By the cut property, adding a light edge of a cut that respects $A$ keeps $A$ a subset of some MST. A suitable cut always exists while $|A| < |V| - 1$. The graph $(V, A)$ has no cycle, since $A$ is part of a tree. If it were also connected, it would be a spanning tree with $|V| - 1$ edges, but $|A| < |V| - 1$; so it has at least two components. Let $S$ be the vertex set of one of them. No edge of $A$ leaves a component, so the cut $(S, V \setminus S)$ respects $A$, and because $G$ is connected, at least one edge of $G$ crosses it. The light edge added is not already in $A$, since it crosses a cut that respects $A$, so $A$ grows by exactly one edge in each iteration.
- **Termination.** After $|V| - 1$ iterations, $A$ is a subset of some MST $T$ and has as many edges as $T$, so $A = T$.

Kruskal's and Prim's algorithms differ only in how they choose the cut and find its light edge efficiently.

## Union-Find: the key data structure for Kruskal's algorithm

Kruskal's algorithm needs to efficiently determine whether adding an edge creates a cycle. This reduces to asking: "Are vertices $u$ and $v$ already in the same connected component of the graph formed by the edges chosen so far?" The **Union-Find** (also called **Disjoint Set Union**) data structure answers this question in nearly constant amortized time.

Union-Find maintains a collection of disjoint sets and supports three operations:

- **makeSet(x)** — create a singleton set $\{x\}$.
- **find(x)** — return the representative (root) of the set containing $x$. Two elements are in the same set if and only if `find` returns the same representative for both.
- **union(x, y)** — merge the sets containing $x$ and $y$.

Our implementation also offers **connected(x, y)**, which simply compares `find(x)` with `find(y)`; this is the question Kruskal's algorithm asks. This section presents just enough of the structure to use it, and states what each operation costs. Chapter 18 studies it in depth.

### Union by rank

Each set is stored as a rooted tree, in which every element points to its parent and the root is the representative. The **rank** of a node is an upper bound on its height. When merging two sets, we attach the root of smaller rank beneath the root of larger rank, keeping the trees shallow:

```
union(x, y):
    rootX = find(x)
    rootY = find(y)
    if rootX == rootY: return           // already in same set
    if rank[rootX] < rank[rootY]:
        parent[rootX] = rootY
    else if rank[rootX] > rank[rootY]:
        parent[rootY] = rootX
    else:
        parent[rootY] = rootX
        rank[rootX] = rank[rootX] + 1
```

Union by rank keeps every tree shallow, because a tree whose root has rank $r$ contains at least $2^r$ elements. This holds for a new singleton set, whose root has rank 0. A root's rank grows from $r$ to $r + 1$ only when another root of rank $r$ is attached beneath it, and then its tree holds at least $2^r + 2^r = 2^{r+1}$ elements. Otherwise a root's rank never changes and its tree only gains elements. (Chapter 18 states this as a lemma and proves it in detail.) With $n$ elements, no rank can exceed $\log_2 n$, and since a node's rank bounds its height, `find` follows at most $\log_2 n$ parent pointers. So `find`, `union`, and `connected` take $O(\log n)$ time in the worst case.

### Path compression

During a `find` operation, we make every node on the path from $x$ to the root point directly to the root. This "flattens" the tree, speeding up subsequent queries:

```
find(x):
    root = x
    while parent[root] != root:
        root = parent[root]
    // Compress: point every node on the path to root
    while x != root:
        next = parent[x]
        parent[x] = root
        x = next
    return root
```

### Combined complexity

Path compression changes no rank and never moves a node farther from its root, so the $O(\log n)$ worst-case bound above still holds. Combined with union by rank, it gives a much stronger amortized bound (Chapter 2): any sequence of $m$ operations on $n$ elements, $n$ of which are `makeSet`, runs in $O(m \cdot \alpha(n))$ time, as Tarjan proved in 1975. Here $\alpha$ is the **inverse Ackermann function**, which Chapter 18 defines. It grows so slowly that $\alpha(n) \leq 5$ for every $n$ up to a tower of 65,536 twos (2 to the power 2 to the power 2, and so on) minus 3, a number vastly larger than the number of atoms in the observable universe. (CLRS defines $\alpha$ slightly differently and quotes the bound 4; Chapter 18 compares the two definitions.) For all practical purposes, each operation therefore takes constant amortized time.

Kruskal's algorithm does not depend on this deep result. Its running time is dominated by sorting the edges, and the simple $O(\log n)$ bound from union by rank already suffices, as we will see in its analysis.

### Implementation

The implementation lives in `src/18-disjoint-sets/union-find.ts`. It stores the parent pointers and ranks in `Map`s, so that the elements can be of any type `T`, such as the vertex names of a graph.

```typescript
export class UnionFind<T> {
  private parent = new Map<T, T>();
  private rank = new Map<T, number>();
  private _componentCount = 0;

  makeSet(x: T): void {
    if (this.parent.has(x)) return;
    this.parent.set(x, x);
    this.rank.set(x, 0);
    this._componentCount++;
  }

  find(x: T): T {
    if (!this.parent.has(x)) {
      throw new Error(`Element not found in any set`);
    }

    let root = x;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }

    // Path compression: point every node on the path directly to the root.
    let current = x;
    while (current !== root) {
      const next = this.parent.get(current)!;
      this.parent.set(current, root);
      current = next;
    }
    return root;
  }

  union(x: T, y: T): boolean {
    const rootX = this.find(x);
    const rootY = this.find(y);
    if (rootX === rootY) return false;

    const rankX = this.rank.get(rootX)!;
    const rankY = this.rank.get(rootY)!;
    if (rankX < rankY) {
      this.parent.set(rootX, rootY);
    } else if (rankX > rankY) {
      this.parent.set(rootY, rootX);
    } else {
      this.parent.set(rootY, rootX);
      this.rank.set(rootX, rankX + 1);
    }
    this._componentCount--;
    return true;
  }

  connected(x: T, y: T): boolean {
    return this.find(x) === this.find(y);
  }

  get componentCount(): number {
    return this._componentCount;
  }

  // ... size (the number of elements), not needed in this chapter
}
```

`find` throws for an element that was never passed to `makeSet`. `union` returns `true` if it merged two different sets and `false` if $x$ and $y$ were already in the same set, and `componentCount` is the current number of sets.

We will revisit Union-Find in greater depth in Chapter 18, including a more thorough discussion of the amortized analysis and additional applications such as dynamic connectivity.

## Kruskal's algorithm

Kruskal's algorithm (1956) builds the MST by processing edges in order of increasing weight. For each edge, it checks whether the edge connects two different components; if so, it adds the edge to the MST and merges the components.

### Algorithm

```
Kruskal(G):
    sort edges of G by weight (ascending)
    for each vertex v of G: makeSet(v)
    MST = {}
    for each edge (u, v, w) in sorted order:
        if find(u) != find(v):        // u and v in different components
            MST = MST ∪ {(u, v, w)}
            union(u, v)
            if |MST| = |V| - 1: stop  // the spanning tree is complete
    return MST
```

### Why it works

Let $A$ be the set of edges accepted so far. The sets of the Union-Find structure are exactly the vertex sets of the connected components of the graph $(V, A)$: at the start both are the singletons $\{v\}$, and each time an edge is accepted, `union` merges the two sets that the edge connects. So `find(u) != find(v)` tests exactly whether $u$ and $v$ lie in different components of $(V, A)$.

Each time Kruskal's adds an edge $(u, v)$, the two components containing $u$ and $v$ define a cut: $S$ is the component containing $u$, and $V \setminus S$ contains $v$. The cut respects $A$, because no edge of $A$ leaves a component. Edge $(u, v)$ is a light edge of this cut. Every edge that precedes $(u, v)$ in sorted order has already been examined, and either it was accepted, so it is in $A$ and does not cross the cut, or it was rejected because its endpoints were in the same component at that time. Components only ever merge, never split, so those endpoints are still in one component now, and that edge does not cross the cut either. Hence every edge crossing the cut comes after $(u, v)$ in sorted order and is at least as heavy. This holds with ties too: a crossing edge of the same weight that is sorted after $(u, v)$ is simply another light edge. By the cut property, adding $(u, v)$ is safe, so Kruskal's algorithm is an instance of the generic algorithm above.

It remains to check that a connected graph yields $|V| - 1$ edges. If the early stop triggers, $A$ has $|V| - 1$ edges by definition. Otherwise, suppose that after the last edge has been examined, $(V, A)$ still had two or more components. Since $G$ is connected, some edge of $G$ joins two of them. Its endpoints were in different components when it was examined as well, because components only merge, so it would have been accepted, and its endpoints would now be in the same component. This is a contradiction. If $G$ is disconnected, the same arguments apply to each connected component separately, the early stop never triggers, and the result is a minimum spanning forest.

### Trace through an example

We run Kruskal's algorithm on the example graph from the beginning of the chapter, repeated here:

```
    A ---4--- B
    |  \      |  \
    8    2    6    7
    |      \  |      \
    H         C ---4--- D
    |       / |
    1    7    2
    |  /      |
    G ---6--- F
```

Sorted edges: $(G,H,1)$, $(A,C,2)$, $(C,F,2)$, $(A,B,4)$, $(C,D,4)$, $(B,C,6)$, $(F,G,6)$, $(B,D,7)$, $(C,G,7)$, $(A,H,8)$. Edges of equal weight stay in the order in which `getEdges` lists them, because JavaScript's `sort` is stable (the language standard requires this since ES2019).

| Step | Edge | Weight | Action | Components |
|------|------|--------|--------|------------|
| 1 | $(G,H)$ | 1 | Add | $\{G,H\}$, $\{A\}$, $\{B\}$, $\{C\}$, $\{D\}$, $\{F\}$ |
| 2 | $(A,C)$ | 2 | Add | $\{G,H\}$, $\{A,C\}$, $\{B\}$, $\{D\}$, $\{F\}$ |
| 3 | $(C,F)$ | 2 | Add | $\{G,H\}$, $\{A,C,F\}$, $\{B\}$, $\{D\}$ |
| 4 | $(A,B)$ | 4 | Add | $\{G,H\}$, $\{A,B,C,F\}$, $\{D\}$ |
| 5 | $(C,D)$ | 4 | Add | $\{G,H\}$, $\{A,B,C,D,F\}$ |
| 6 | $(B,C)$ | 6 | Reject | $B$ and $C$ in same component |
| 7 | $(F,G)$ | 6 | Add | $\{A,B,C,D,F,G,H\}$ |

After adding 6 edges (which is $|V| - 1$ for our 7-vertex graph), the MST is complete with total weight $1 + 2 + 2 + 4 + 4 + 6 = 19$. The algorithm stops there, so the last three edges, $(B,D,7)$, $(C,G,7)$, and $(A,H,8)$, are never examined.

### Implementation

```typescript
import type { Edge } from '../types';
import { Graph } from '../12-graphs-and-traversal/graph';
import { UnionFind } from '../18-disjoint-sets/union-find';

export interface MSTResult<T> {
  edges: Edge<T>[];
  weight: number;
}

export function kruskal<T>(graph: Graph<T>): MSTResult<T> {
  if (graph.directed) {
    throw new Error('Kruskal\'s algorithm requires an undirected graph');
  }

  const vertices = graph.getVertices();
  const edges = graph.getEdges();

  // Sort edges by weight (ascending).
  edges.sort((a, b) => a.weight - b.weight);

  // Initialize Union-Find with all vertices.
  const uf = new UnionFind<T>();
  for (const v of vertices) {
    uf.makeSet(v);
  }

  const mstEdges: Edge<T>[] = [];
  let totalWeight = 0;

  for (const edge of edges) {
    // If the endpoints are in different components, adding this edge
    // does not create a cycle.
    if (!uf.connected(edge.from, edge.to)) {
      uf.union(edge.from, edge.to);
      mstEdges.push(edge);
      totalWeight += edge.weight;

      // An MST of V vertices has exactly V - 1 edges.
      if (mstEdges.length === vertices.length - 1) break;
    }
  }

  return { edges: mstEdges, weight: totalWeight };
}
```

`getEdges` (Chapter 12) returns a new array that lists each undirected edge once, so sorting it in place does not modify the graph.

### Complexity

As in Chapters 12 and 13, inside asymptotic bounds we write $V$ and $E$ for the numbers of vertices $|V|$ and edges $|E|$. Also as in Chapter 12, we count each operation on a `Map` or `Set` as $O(1)$, which holds in expectation (Chapter 8), so the time bounds of both algorithms in this chapter are expected bounds.

- **Time:** Collecting the edges takes $O(V + E)$ time and the $V$ calls to `makeSet` take $O(V)$. Sorting takes $O(E \log E)$: the major JavaScript engines implement `sort` with an $O(n \log n)$ comparison sort (V8, for example, uses TimSort, a hybrid of merge sort and insertion sort). The main loop runs at most $E$ times and performs at most $4E$ `find` operations, two in each `connected` and two in each `union`. By the bound of union by rank, each costs $O(\log V)$, so the loop costs $O(E \log V)$; by the amortized bound it costs only $O((V + E)\,\alpha(V))$. Our `Graph` stores at most one edge between any pair of vertices, so $E \leq V^2$ and $\log E \leq 2 \log V$, which makes $O(E \log E) = O(E \log V)$. The total is $O(V + E \log V)$, which is $O(E \log V)$ for a connected graph, where $E \geq V - 1$.
- **Space:** $O(V + E)$ for the edge list and union-find structure.

Kruskal's algorithm is particularly well-suited for **sparse** graphs, where $E$ is much smaller than $V^2$, and for situations where the edges are already available as a sorted list (e.g., from an external data source). Sorting dominates the running time: without it, the rest of the algorithm runs in $O((V + E)\,\alpha(V))$ time. The same holds when the weights are integers in the range $[0, |V|^c - 1]$ for a constant $c$. Radix sort (Chapter 6) then sorts the edges in $O(V + E)$ time if it uses base $|V|$ instead of 10: every weight has at most $c$ digits in base $|V|$, so it makes at most $c$ passes, each a counting sort of $|E|$ values with $k = |V|$ that takes $O(V + E)$ time.

## Prim's algorithm

Prim's algorithm (published by Prim in 1957, but discovered earlier by Jarník in 1930) takes a different approach: it grows the MST from a single starting vertex, always adding the lightest edge that connects the tree to a new vertex.

### Algorithm

```
Prim(G, start):
    PQ = empty min-priority queue of edges, keyed by weight
    visited = {}
    MST = {}
    AddToTree(start)
    while PQ is not empty and |visited| < |V|:
        (u, v, w) = PQ.extractMin()      // lightest frontier edge
        if v in visited: continue         // stale: v is already in the tree
        MST = MST ∪ {(u, v, w)}
        AddToTree(v)
    return MST

AddToTree(v):
    visited = visited ∪ {v}
    for each edge (v, x, w') where x not in visited:
        PQ.insert((v, x, w'))
```

The set `visited` holds the vertices of the tree built so far, and the edges in `MST` connect them. An entry $(u, v, w)$ in the priority queue records an edge of weight $w$ from the tree vertex $u$ to a vertex $v$ that was outside the tree when the entry was inserted. The priority queue never removes an entry when it becomes **stale**, that is, when $v$ joins the tree by some other edge. Instead, the main loop discards a stale entry when it is extracted.

### Why it works

At each step, the set of visited vertices defines one side of a cut, and the unvisited vertices form the other side. The cut respects the edges chosen so far, since each of them joins two visited vertices. The priority queue ensures that we always select a light edge crossing this cut, because of the following invariant: **every edge with exactly one endpoint in the tree has an entry in the priority queue.** Such an edge $(u, x)$, with $u$ visited and $x$ not, was inserted when `AddToTree(u)` ran, because $x$ was not visited then either. It has not been extracted since, because extracting it would have added $x$ to the tree.

The other entries in the queue are stale and are discarded when extracted. So the first entry that the loop does not discard has the minimum weight among all edges crossing the cut, which makes it a light edge. By the cut property, this edge is safe to add, and Prim's algorithm is another instance of the generic algorithm.

If $G$ is connected, the loop runs until all $|V|$ vertices are visited: while some vertex is outside the tree, some edge crosses the cut, and by the invariant the priority queue still holds an entry for it. If $G$ is disconnected, the priority queue runs empty once the tree spans the connected component of `start`, and the result is an MST of that component.

### Trace through an example

We use the same graph as before and start from vertex $A$. The frontier edges are listed in the order in which they are inserted, and the last column lists the contents of the heap in the order in which our heap would extract them, which is increasing order of weight. Stale entries are marked with $^*$.

| Step | Extract | Add to tree | Frontier edges added | Heap after the step |
|------|-----------|-----------|------------------------------|------------------------------------------|
| 0 | — | $A$ (start) | $(A,B,4)$, $(A,H,8)$, $(A,C,2)$ | $(A,C,2)$, $(A,B,4)$, $(A,H,8)$ |
| 1 | $(A,C,2)$ | $C$ | $(C,B,6)$, $(C,D,4)$, $(C,F,2)$, $(C,G,7)$ | $(C,F,2)$, $(A,B,4)$, $(C,D,4)$, $(C,B,6)$, $(C,G,7)$, $(A,H,8)$ |
| 2 | $(C,F,2)$ | $F$ | $(F,G,6)$ | $(A,B,4)$, $(C,D,4)$, $(F,G,6)$, $(C,B,6)$, $(C,G,7)$, $(A,H,8)$ |
| 3 | $(A,B,4)$ | $B$ | $(B,D,7)$ | $(C,D,4)$, $(F,G,6)$, $(C,B,6)^*$, $(B,D,7)$, $(C,G,7)$, $(A,H,8)$ |
| 4 | $(C,D,4)$ | $D$ | — | $(F,G,6)$, $(C,B,6)^*$, $(B,D,7)^*$, $(C,G,7)$, $(A,H,8)$ |
| 5 | $(F,G,6)$ | $G$ | $(G,H,1)$ | $(G,H,1)$, $(C,B,6)^*$, $(B,D,7)^*$, $(C,G,7)^*$, $(A,H,8)$ |
| 6 | $(G,H,1)$ | $H$ | — | $(C,B,6)^*$, $(B,D,7)^*$, $(C,G,7)^*$, $(A,H,8)^*$ |

MST weight: $2 + 2 + 4 + 4 + 6 + 1 = 19$ — the same as Kruskal's result.

The entry $(C,B,6)$ became stale in step 3, when $B$ joined the tree through the lighter edge $(A,B)$. No stale entry happens to be extracted in this run: after step 6 all 7 vertices are in the tree, the loop stops, and four stale entries remain in the heap. Twice the heap held two entries of equal minimum weight: $(A,B,4)$ and $(C,D,4)$ in step 3, and $(F,G,6)$ and $(C,B,6)$ in step 5. Which of them is extracted first depends on the internal layout of the heap; the table shows what our implementation does. Either order leads to the same tree here: in step 3 the other order would add $D$ before $B$, and in step 5 extracting $(C,B,6)$ first would only mean discarding it.

Notice that Prim's algorithm added the edges in a different order than Kruskal's, but it chose the same six edges. This is no coincidence: as we will see at the end of the chapter, this graph has only one MST.

### Implementation

```typescript
import type { Edge } from '../types';
import { Graph } from '../12-graphs-and-traversal/graph';
import { BinaryHeap } from '../11-heaps-and-priority-queues/binary-heap';
import type { MSTResult } from './kruskal';

/** An entry in Prim's priority queue: the candidate edge and its weight. */
interface HeapEntry<T> {
  vertex: T;
  weight: number;
  from: T;
}

export function prim<T>(graph: Graph<T>, start?: T): MSTResult<T> {
  if (graph.directed) {
    throw new Error('Prim\'s algorithm requires an undirected graph');
  }

  const vertices = graph.getVertices();
  if (vertices.length === 0) {
    throw new Error('Graph has no vertices');
  }

  const source = start ?? vertices[0]!;
  if (!graph.hasVertex(source)) {
    throw new Error('Start vertex is not in the graph');
  }

  const visited = new Set<T>();
  const mstEdges: Edge<T>[] = [];
  let totalWeight = 0;

  // Min-heap ordered by edge weight.
  const heap = new BinaryHeap<HeapEntry<T>>((a, b) => a.weight - b.weight);

  // Put `v` into the tree and add its edges to vertices outside the tree
  // to the frontier.
  const addToTree = (v: T): void => {
    visited.add(v);
    for (const [neighbor, weight] of graph.getNeighbors(v)) {
      if (!visited.has(neighbor)) {
        heap.insert({ vertex: neighbor, weight, from: v });
      }
    }
  };

  addToTree(source);
  while (!heap.isEmpty && visited.size < vertices.length) {
    const entry = heap.extract()!;
    // A stale entry: its vertex joined the tree after the entry was inserted.
    if (visited.has(entry.vertex)) continue;

    mstEdges.push({ from: entry.from, to: entry.vertex, weight: entry.weight });
    totalWeight += entry.weight;
    addToTree(entry.vertex);
  }

  return { edges: mstEdges, weight: totalWeight };
}
```

The helper `addToTree` is the `AddToTree` of the pseudocode, and a heap entry `{ vertex, weight, from }` is the triple $(u, v, w)$ with `from` $= u$ and `vertex` $= v$. We use the `BinaryHeap` of Chapter 11 directly, with a comparator on the `weight` field, so that each entry is a single object holding the whole candidate edge; the `PriorityQueue` wrapper of Chapter 11 would work as well, at the cost of wrapping every entry in one more object. Leaving stale entries in the heap until they are extracted is the same "lazy" approach that Chapter 13 uses for Dijkstra's algorithm.

### Complexity

- **Time:** $O(E \log V)$ with a binary heap. `addToTree` runs at most once per vertex, because it is called only for a vertex that is not yet visited, so scanning the neighbor lists costs $O(V + E)$ in total. Each undirected edge is inserted into the heap at most once: when the first of its endpoints joins the tree. When the second endpoint joins, the first is already visited, so the edge is skipped. Hence there are at most $E$ insertions and at most $E$ extractions, and since stale entries stay in the heap, the heap can hold up to $E$ entries, so each operation costs $O(\log E)$. As in Kruskal's analysis, $\log E \leq 2 \log V$, so each heap operation costs $O(\log V)$. The total is $O(V + E \log V)$, which is $O(E \log V)$ for a connected graph.
- **Space:** $O(V + E)$ for the visited set and the heap.

The bound can be improved for dense graphs. The **eager** version of Prim's algorithm keeps at most one heap entry for each vertex outside the tree, holding the lightest edge known to connect that vertex to the tree, and lowers it with decrease-key (Chapter 11) when a lighter edge appears, much as Dijkstra's algorithm lowers tentative distances. The heap then never holds more than $V$ entries, and the algorithm performs at most $V$ extractions and at most $E$ decrease-keys. With a binary heap, this is still $O(E \log V)$. With a **Fibonacci heap**, a more elaborate heap that this book does not cover, in which insert and decrease-key take $O(1)$ amortized time and extract-min takes $O(\log V)$ amortized time, it becomes $O(E + V \log V)$. A much simpler option for dense graphs replaces the heap with an array that stores, for each vertex outside the tree, the weight of the lightest edge connecting it to the tree, and finds the minimum by scanning the array. Each of the $V$ steps then costs $O(V)$ (a scan for the minimum, plus updating the array from the neighbors of the new tree vertex), for $O(V^2)$ in total. When $E = \Theta(V^2)$ this is optimal, since in the worst case any MST algorithm must look at every edge. Suppose an algorithm never reads the weight of some edge $e$ that lies on a cycle. Making $e$ lighter than all other edges puts $e$ into every MST (it is then the only light edge of every cut it crosses), and making it heavier than all other edges keeps it out of every MST (by the cycle property), yet the algorithm returns the same tree in both cases, so one of the two answers is wrong.

Prim's algorithm is well-suited for **dense** graphs, in its eager form with an array or a Fibonacci heap. For sparse graphs, Kruskal's is often simpler and equally efficient.

## Kruskal's vs. Prim's

| Feature | Kruskal's | Prim's |
|---------|-----------|--------|
| Strategy | Global edge sorting | Local vertex growing |
| Data structure | Union-Find | Priority queue (heap) |
| Time (our implementations) | $O(E \log V)$ | $O(E \log V)$ (binary heap) |
| Time (faster variants) | $O((V + E)\,\alpha(V))$ if the edges come sorted | $O(E + V \log V)$ (eager, Fibonacci heap); $O(V^2)$ (eager, array) |
| Best for | Sparse graphs | Dense graphs (eager form) |
| Disconnected graphs | Produces spanning forest naturally | Spans only one component per call |
| Simplicity | Very simple to implement | Slightly more complex |

Both algorithms produce MSTs of identical total weight. When the graph is sparse ($E = O(V)$), Kruskal's is often preferred for its simplicity. When the graph is dense ($E = \Theta(V^2)$), both of our implementations take $O(V^2 \log V)$ time, while the eager Prim's algorithm takes $O(V^2)$, whether with a Fibonacci heap or, much more simply, with an array.

## Correctness and uniqueness

### The path optimality condition

The edge exchange lemma also gives a test for minimality that does not mention cuts. For a spanning tree $T$ and an edge $(u, v)$ of $G$ that is not in $T$, call the path from $u$ to $v$ in $T$ the **tree path** of $(u, v)$.

**Theorem (Path optimality).** A spanning tree $T$ of a connected graph $G$ is an MST if and only if every edge of $G$ that is not in $T$ is at least as heavy as every edge on its tree path.

_Proof of "only if."_ Suppose some edge $e \notin T$ is lighter than an edge $e'$ on its tree path. By the edge exchange lemma, $(T \setminus \{e'\}) \cup \{e\}$ is a spanning tree of weight $w(T) - w(e') + w(e) < w(T)$, so $T$ is not an MST. $\square$

The "if" direction is what makes the condition useful as a test, and its proof is a little longer.

> **Why does the condition guarantee that $T$ is an MST?** This proof may be skipped; the conclusion to keep is the theorem itself.
>
> Suppose $T$ satisfies the condition. Among all MSTs, let $T^*$ be one that shares the largest number of edges with $T$. If $T^* = T$, we are done. Otherwise, since both trees have $|V| - 1$ edges, some edge $e = (x, y)$ of $T$ is not in $T^*$. As in the proof of the edge exchange lemma, removing $e$ from $T$ leaves two components; let $S$ be the vertex set of one of them. The cut $(S, V \setminus S)$ is crossed by $e$ and by no other edge of $T$. The path from $x$ to $y$ in $T^*$ starts on one side of this cut and ends on the other, so it contains an edge $f$ that crosses the cut. The edge $f$ is not in $T$, since $e$ is the only edge of $T$ that crosses the cut. For the same reason, the tree path of $f$ in $T$ uses $e$, so by the condition $w(f) \geq w(e)$.
>
> Now apply the edge exchange lemma to the tree $T^*$, the edge $e \notin T^*$, and the edge $f$ on the path from $x$ to $y$ in $T^*$. It shows that $T^{**} = (T^* \setminus \{f\}) \cup \{e\}$ is a spanning tree of weight $w(T^*) - w(f) + w(e) \leq w(T^*)$. So $T^{**}$ is also an MST, and it shares one more edge with $T$ than $T^*$ does. This contradicts the choice of $T^*$. $\square$

In our example graph, the four edges outside the tree found by both algorithms pass the test, each by a strict margin. The tree path of $(B,C,6)$ is $B, A, C$, with weights 4 and 2; that of $(B,D,7)$ is $B, A, C, D$, with weights 4, 2, and 4; that of $(C,G,7)$ is $C, F, G$, with weights 2 and 6; and that of $(A,H,8)$ is $A, C, F, G, H$, with weights 2, 2, 6, and 1.

### When is the MST unique?

When edges share weights, there may be multiple MSTs, but they all have the same total weight. If all edge weights are distinct, the MST is unique (Exercise 14.3). Distinct weights are not necessary, though: our example graph has several equal weights, and even a cut with two light edges ($S = \{A, F\}$, crossed by $(A,C)$ and $(C,F)$ with weight 2), yet its MST is unique. The exact condition is a strict version of path optimality.

**Corollary (Uniqueness).** Let $T$ be an MST of $G$. Then $T$ is the only MST of $G$ if and only if every edge of $G$ that is not in $T$ is strictly heavier than every edge on its tree path.

_Proof._ Since $T$ is an MST, no edge outside $T$ is lighter than an edge on its tree path. If some edge $e \notin T$ weighs the same as an edge $e'$ on its tree path, the edge exchange lemma gives a different spanning tree $(T \setminus \{e'\}) \cup \{e\}$ of the same weight, which is a second MST. Conversely, suppose the strict condition holds, and some MST $T^*$ differs from $T$. The argument in the box above, applied to $T$ and $T^*$, finds an edge $f \in T^*$ that is not in $T$ and an edge $e$ on the tree path of $f$ in $T$ such that $(T^* \setminus \{f\}) \cup \{e\}$ is a spanning tree. Now the strict condition gives $w(f) > w(e)$, so this spanning tree is lighter than $T^*$, which is impossible. $\square$

In the example, all four comparisons above are strict, so the tree of weight 19 is the only MST.

### Verifying an MST

Path optimality turns into a procedure for checking a claimed MST $T$:

1. The tree has exactly $|V| - 1$ edges, all of them edges of $G$.
2. The edges of the tree connect all vertices (use union-find or BFS/DFS). Together with step 1, this makes $T$ a spanning tree: being connected, $T$ contains a spanning tree (delete edges on cycles, as at the start of the chapter), which already has $|V| - 1$ edges and therefore is all of $T$.
3. For every non-tree edge $(u, v)$, the weight of $(u, v)$ is at least as large as the maximum edge weight on the path from $u$ to $v$ in the tree (path optimality).

Steps 1 and 2 take $O(V + E)$ time. For step 3, a BFS or DFS of $T$ from a vertex $s$ can compute, for every vertex $x$, the maximum edge weight on the tree path from $s$ to $x$: it is the larger of the value for the parent of $x$ and the weight of the edge between $x$ and its parent. One traversal takes $O(V)$ time and one traversal from every vertex takes $O(V^2)$; after that, each non-tree edge is checked in $O(1)$ time, for $O(V^2 + E) = O(V^2)$ in total. Algorithms that verify an MST in $O(V + E)$ time exist, but they are far more involved. For a sparse graph it is simpler to compute an MST with Kruskal's or Prim's algorithm in $O(E \log V)$ time and compare its weight with $w(T)$. Step 3, however, also tells us which edge could improve a tree that is not minimum.

## Summary

A **minimum spanning tree** of a connected, undirected, weighted graph is a spanning tree with minimum total edge weight. The **cut property** guarantees that a light edge of any cut that respects the edges chosen so far is safe to include, while the **cycle property** guarantees that the strictly heaviest edge of a cycle belongs to no MST. Both rest on exchanging one edge of a spanning tree for another, which also gives a test for minimality: a spanning tree is an MST exactly when no edge outside it is lighter than an edge on the tree path between its endpoints.

**Kruskal's algorithm** sorts all edges by weight and greedily adds edges that do not create a cycle, using a **Union-Find** data structure for efficient cycle detection. It runs in $O(E \log V)$ time and naturally produces a spanning forest for disconnected graphs.

**Prim's algorithm** grows the MST from a single vertex, always adding the lightest edge connecting the tree to a new vertex, using a **priority queue** to select the minimum-weight frontier edge. It also runs in $O(E \log V)$ with a binary heap. Its eager form, which keeps one entry per vertex and uses decrease-key, improves this to $O(E + V \log V)$ with a Fibonacci heap, and a version with a plain array runs in $O(V^2)$.

Both algorithms are greedy, both are correct by the cut property, and both produce MSTs of identical total weight. Kruskal's is typically preferred for sparse graphs and for its simplicity; Prim's, in its eager form, is preferred for dense graphs. The Union-Find data structure introduced here, with path compression and union by rank, achieves near-constant amortized time per operation; Chapter 18 studies it in depth.

## Exercises

**Exercise 14.1.** Run Kruskal's algorithm on the following weighted graph. Show the sets of the Union-Find structure after each edge is examined, as in the trace of this chapter, and give the final MST and its weight.

```
    1 ---5--- 2 ---3--- 3
    |         |         |
    6         2         7
    |         |         |
    4 ---4--- 5 ---1--- 6
```

**Exercise 14.2.** Run Prim's algorithm on the same graph from Exercise 14.1, starting from vertex 1. Show the contents of the priority queue after each step.

**Exercise 14.3.** Prove, without using the uniqueness corollary, that if all edge weights are distinct, the minimum spanning tree is unique. (_Hint: assume two distinct MSTs exist and derive a contradiction using the cycle property._)

**Exercise 14.4.** A **bottleneck spanning tree** is a spanning tree that minimizes the weight of its maximum-weight edge. Prove that every MST is a bottleneck spanning tree. Is the converse true?

**Exercise 14.5.** You are given a connected, weighted, undirected graph $G$ and its MST $T$. A new edge $(u, v, w)$ is added to $G$. Describe an efficient algorithm to update the MST. What is the time complexity? (_Hint: adding the new edge to $T$ creates exactly one cycle._)
