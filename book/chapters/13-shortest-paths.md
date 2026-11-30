# Shortest Paths

_In Chapter 12 we introduced BFS, which finds shortest paths in **unweighted** graphs — that is, paths with the fewest edges. Most real-world graphs, however, carry weights on their edges: travel times on a road map, latencies in a network, costs in a supply chain. In this chapter we study algorithms that find shortest paths in **weighted** graphs, where a path is measured by the sum of its edge weights rather than by its number of edges. We present four algorithms, each suited to different settings: Dijkstra's algorithm for graphs with non-negative weights, Bellman-Ford for graphs that may have negative weights, a linear-time algorithm for DAGs, and Floyd-Warshall for computing shortest paths between all pairs of vertices._

## The shortest-path problem

Given a weighted directed graph $G = (V, E)$ with edge-weight function $w : E \to \mathbb{R}$ and a source vertex $s$, the **single-source shortest-paths** problem asks: for every vertex $v \in V$, what is the minimum-weight path from $s$ to $v$?

The **weight** of a path $p = \langle v_0, v_1, \ldots, v_k \rangle$ is

$$w(p) = \sum_{i=1}^{k} w(v_{i-1}, v_i)$$

The **shortest-path weight** from $s$ to $v$ is

$$\delta(s, v) = \begin{cases} \min \{ w(p) : s \overset{p}{\leadsto} v \} & \text{if a path exists} \\ \infty & \text{otherwise} \end{cases}$$

A **shortest path** from $s$ to $v$ is any path $p$ with $w(p) = \delta(s, v)$.

As in Chapter 12, a path may repeat vertices, and a path that does not is a **simple path**; and inside asymptotic notation we write $V$ and $E$ for the numbers of vertices $|V|$ and edges $|E|$, as in $O(V + E)$. An undirected graph is treated as a directed graph that has both edges $(u, v)$ and $(v, u)$, with the same weight, for every undirected edge $\{u, v\}$; this is exactly how our `Graph` class stores it.

### Negative weights and negative cycles

When all edge weights are non-negative, shortest paths are well-defined. When negative-weight edges exist, a complication arises: a **negative-weight cycle** — a cycle whose total weight is negative — can be traversed repeatedly to make path weights arbitrarily negative. If such a cycle is reachable from the source, then for every vertex $v$ reachable from the cycle the weights of the paths from $s$ to $v$ have no lower bound, so the minimum in the definition of $\delta(s, v)$ does not exist. We then write $\delta(s, v) = -\infty$: no shortest path to $v$ exists.

Treated as a directed graph, an undirected graph with a single negative edge $\{u, v\}$ has the negative-weight cycle $\langle u, v, u \rangle$: a path can go back and forth along the edge, and each round trip lowers its weight. (Chapter 12 does not count $\langle u, v, u \rangle$ as a cycle of the undirected graph, but it is a path, and that is what matters here.) For this reason our implementations of Bellman-Ford and Floyd-Warshall, which allow negative weights, accept only directed graphs; the third algorithm below that allows them, DAG shortest paths, needs a directed graph anyway.

Without a reachable negative-weight cycle, the minimum does exist, and a simple path attains it. Several proofs below rely on this, so we state it precisely.

**Lemma 13.1 (shortest paths can be taken simple).** If no negative-weight cycle is reachable from $s$, then for every vertex $v$ reachable from $s$, some simple path from $s$ to $v$ is a shortest path. In particular, $\delta(s, v)$ is finite, and some shortest path from $s$ to $v$ has at most $|V| - 1$ edges.

*Proof.* Let $p = \langle v_0, v_1, \ldots, v_k \rangle$ be any path from $s$ to $v$. If $p$ repeats a vertex, say $v_i = v_j$ with $i < j$, then $\langle v_i, \ldots, v_j \rangle$ is a cycle reachable from $s$, so its weight is non-negative. Cutting it out leaves the path $\langle v_0, \ldots, v_i, v_{j+1}, \ldots, v_k \rangle$, which still leads from $s$ to $v$, has fewer edges, and weighs at most $w(p)$. Repeating the cut until no vertex repeats turns $p$ into a simple path from $s$ to $v$ that weighs at most $w(p)$. There are only finitely many simple paths, so a lightest simple path from $s$ to $v$ exists, and by what we just showed it is at least as light as every path from $s$ to $v$: it is a shortest path. A simple path has at most $|V|$ vertices, hence at most $|V| - 1$ edges. $\square$

We will carefully note which algorithms handle negative weights and which detect negative cycles.

### Relaxation

All the single-source shortest-path algorithms in this chapter share a common operation: **relaxation**. For each vertex $v$ we maintain an estimate $d[v]$ of the shortest-path weight from the source (initially $\infty$ for all vertices except the source, which is $0$). Relaxing an edge $(u, v)$ checks whether the path through $u$ offers a shorter route to $v$:

```
Relax(u, v, w):
    if d[u] + w(u, v) < d[v]:
        d[v] = d[u] + w(u, v)
        parent[v] = u
```

The algorithms in this chapter differ in the **order** and **number of times** they relax edges.

Two simple facts about relaxation carry most of the correctness proofs in this chapter. Both assume that the estimates start as described above ($d[s] = 0$, every other $d[v] = \infty$) and afterwards change only through Relax, in any order and any number of times. (Our implementations skip the edges out of a vertex $u$ with $d[u] = \infty$. That changes nothing, because $\infty + w(u, v) = \infty$ is never smaller than $d[v]$, so relaxing such an edge would have no effect.)

**Lemma 13.2 (upper bound).** At all times, every finite estimate $d[v]$ is the weight of some path from $s$ to $v$. Consequently $d[v] \geq \delta(s, v)$ for every vertex $v$ at all times, and once $d[v] = \delta(s, v)$, the estimate never changes again.

*Proof.* At the start, the only finite estimate is $d[s] = 0$, the weight of the path $\langle s \rangle$, which has no edges. When Relax changes $d[v]$, the new value $d[u] + w(u, v)$ is smaller than the old one and hence finite, so $d[u]$ is finite and, by induction, is the weight of some path from $s$ to $u$; appending the edge $(u, v)$ to that path gives a path from $s$ to $v$ of weight $d[u] + w(u, v)$. No path from $s$ to $v$ weighs less than $\delta(s, v)$, so $d[v] \geq \delta(s, v)$ (trivially so when $d[v] = \infty$). Finally, Relax only ever lowers an estimate, and an estimate equal to $\delta(s, v)$ cannot be lowered without falling below $\delta(s, v)$. $\square$

**Lemma 13.3 (path relaxation).** Let $p = \langle v_0, v_1, \ldots, v_k \rangle$ be any path with $v_0 = s$. If the edges $(v_0, v_1), (v_1, v_2), \ldots, (v_{k-1}, v_k)$ are relaxed in this order, possibly with other relaxations in between, then afterwards $d[v_k] \leq w(p)$. If, in addition, $p$ is a shortest path, then afterwards $d[v_k] = \delta(s, v_k)$.

*Proof.* We show by induction on $i$ that once the edge $(v_{i-1}, v_i)$ has been relaxed, $d[v_i] \leq w(\langle v_0, \ldots, v_i \rangle)$. For $i = 0$ the claim is that $d[s] \leq 0$ at all times, which holds because $d[s]$ starts at $0$ and is never raised. For $i \geq 1$, the induction hypothesis gives $d[v_{i-1}] \leq w(\langle v_0, \ldots, v_{i-1} \rangle)$ at the moment $(v_{i-1}, v_i)$ is relaxed, so right after that relaxation

$$d[v_i] \leq d[v_{i-1}] + w(v_{i-1}, v_i) \leq w(\langle v_0, \ldots, v_{i-1} \rangle) + w(v_{i-1}, v_i) = w(\langle v_0, \ldots, v_i \rangle),$$

and later relaxations can only lower $d[v_i]$. For $i = k$ this is the first claim. If $p$ is a shortest path, Lemma 13.2 adds $d[v_k] \geq \delta(s, v_k) = w(p)$, so $d[v_k] = \delta(s, v_k)$. $\square$

### Shared result type

Our implementations share a common result type representing shortest-path distances and predecessor pointers:

```typescript
export interface ShortestPathResult<T> {
  dist: Map<T, number>;
  parent: Map<T, T | undefined>;
}
```

A vertex that the source cannot reach keeps the distance `Infinity` and gets no entry in `parent`; the source itself maps to `undefined`. The `parent` map allows us to reconstruct the actual shortest path from source to any target:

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

This is the same backtracking technique we used for BFS path reconstruction in Chapter 12: we follow parent pointers from the target back to the source, then reverse the result.

> **Why do the parent pointers spell out shortest paths?**
>
> This note can be skipped; the conclusion to keep is: if no negative-weight cycle is reachable from $s$ and the algorithm ends with $d[v] = \delta(s, v)$ for every $v$ (each algorithm below guarantees this on the inputs it is meant for), then `reconstructPath` returns a shortest path to every reachable vertex. If a negative-weight cycle is reachable, the parent pointers can form a cycle, and `reconstructPath` would then follow it forever.
>
> Whenever Relax sets $\text{parent}[v] = u$, it also sets $d[v] = d[u] + w(u, v)$. From then on $d[u]$ can only decrease, and whenever $d[v]$ decreases, $\text{parent}[v]$ is set again at the same time. So at all times, $d[v] \geq d[u] + w(u, v)$ for every vertex $v$ whose parent is $u$. At the end, this reads $\delta(s, v) \geq \delta(s, u) + w(u, v)$. The opposite inequality always holds, because a shortest path to $u$ followed by the edge $(u, v)$ is a path to $v$. Hence $\delta(s, v) = \delta(s, u) + w(u, v)$: each step back along a parent pointer removes exactly the weight of the edge it crosses.
>
> It remains to see that the walk back reaches $s$ instead of circling forever. Suppose the parent pointers formed a cycle $\langle v_0, v_1, \ldots, v_k \rangle$ with $v_k = v_0$ and $\text{parent}[v_i] = v_{i-1}$ for $i = 1, \ldots, k$. Look at the successful relaxation that set the last of these $k$ pointers, say $\text{parent}[v_j] = v_{j-1}$. Just before it, $d[v_j] > d[v_{j-1}] + w(v_{j-1}, v_j)$, because the relaxation succeeded, and $d[v_i] \geq d[v_{i-1}] + w(v_{i-1}, v_i)$ for every $i \neq j$, by the previous paragraph. All these estimates are finite (each vertex of the cycle is the parent of the next one, and only a vertex with a finite estimate can become a parent). Adding the $k$ inequalities, each vertex of the cycle contributes its estimate once to each side, so the estimates cancel and leave $0 > w(v_0, v_1) + \cdots + w(v_{k-1}, v_k)$. The cycle would be a negative-weight cycle, and reachable from $s$, because its vertices have finite estimates (Lemma 13.2). So without such a cycle, following parent pointers from any reachable vertex $v$ ends at $s$ (whose estimate $d[s] = 0 = \delta(s, s)$ never changes, so it never gets a parent), and the path it traces weighs $\delta(s, v) - \delta(s, s) = \delta(s, v)$.

## Dijkstra's algorithm

Dijkstra's algorithm (1959) solves the single-source shortest-paths problem for graphs with **non-negative** edge weights. It is the workhorse algorithm for shortest paths in practice — used in GPS navigation, network routing (OSPF), and countless other applications.

### Intuition

The key insight is greedy: among all vertices whose shortest-path distance is not yet finalized, the one with the smallest current estimate $d[v]$ already has the correct shortest-path distance. Why? Any other path from $s$ to $v$ must leave the finalized vertices at some point, through a vertex whose estimate is at least $d[v]$; because all edge weights are non-negative, the rest of that path cannot make it lighter. The correctness proof below makes this precise.

This is exactly analogous to BFS, except that instead of a FIFO queue (which processes vertices in order of number of edges), we use a **priority queue** ordered by distance estimates.

### Algorithm

1. Initialize $d[s] = 0$ and $d[v] = \infty$ for all other vertices.
2. Insert the source into a min-priority queue with priority $0$.
3. While the priority queue is not empty:
   a. Extract the vertex $u$ with the smallest priority.
   b. If $u$ has already been visited, skip it.
   c. Mark $u$ as visited.
   d. For each neighbor $v$ of $u$, relax the edge $(u, v)$. If the distance improves, insert $v$ into the priority queue with the new distance.

### Implementation

```typescript
import { Graph } from '../12-graphs-and-traversal/graph';
import { PriorityQueue } from '../11-heaps-and-priority-queues/priority-queue';

export function dijkstra<T>(
  graph: Graph<T>,
  source: T,
): ShortestPathResult<T> {
  if (!graph.hasVertex(source)) {
    throw new Error('Source vertex is not in the graph');
  }

  const dist = new Map<T, number>();
  const parent = new Map<T, T | undefined>();
  const visited = new Set<T>();

  for (const v of graph.getVertices()) {
    dist.set(v, Infinity);
  }
  dist.set(source, 0);
  parent.set(source, undefined);

  const pq = new PriorityQueue<T>();
  pq.enqueue(source, 0);

  while (!pq.isEmpty) {
    const u = pq.dequeue()!;

    if (visited.has(u)) continue;
    visited.add(u);

    for (const [v, weight] of graph.getNeighbors(u)) {
      const newDist = dist.get(u)! + weight;
      if (newDist < dist.get(v)!) {
        dist.set(v, newDist);
        parent.set(v, u);
        pq.enqueue(v, newDist);
      }
    }
  }

  return { dist, parent };
}
```

**Implementation note:** Rather than implementing an explicit decrease-key operation, we insert a new entry into the priority queue whenever we find a shorter path. The older entries for that vertex stay in the queue. They have larger priorities, so they come out only after the vertex has been visited, and the `visited` check skips them: the `visited` set ensures we process each vertex only once. This common practical variant is often called "lazy Dijkstra", and it does not affect correctness (the proof below accounts for the extra entries). We use it because the `PriorityQueue` of Chapter 11 has no efficient decrease-key: its `changePriority` scans the whole queue and rebuilds the heap, which costs $O(n)$ per call on a queue of $n$ entries. The price is a larger queue, which the complexity analysis below takes into account.

### Trace-through

Consider the following directed graph with source $s$:

| Edge | Weight |
|------|--------|
| s → t | 10 |
| s → y | 5 |
| t → y | 2 |
| t → x | 1 |
| y → t | 3 |
| y → x | 9 |
| x → z | 4 |
| z → x | 6 |
| z → s | 7 |

Step-by-step execution from source $s$. Each step dequeues the entry with the smallest priority, written (vertex, priority); the queue column lists the entries left afterwards in priority order (the heap's array may store them in another order). A bold distance marks the vertex visited in that step, whose distance is now final.

| Step | Dequeue | $d[s]$ | $d[t]$ | $d[y]$ | $d[x]$ | $d[z]$ | Queue afterwards | Action |
|-----|------------|-----|-----|-----|-----|-----|----------------------|------------------------------|
| Init | — | 0 | $\infty$ | $\infty$ | $\infty$ | $\infty$ | (s, 0) | Enqueue $s$ with priority 0 |
| 1 | (s, 0) | **0** | 10 | 5 | $\infty$ | $\infty$ | (y, 5), (t, 10) | Relax $s \to t$ (0+10=10) and $s \to y$ (0+5=5) |
| 2 | (y, 5) | 0 | 8 | **5** | 14 | $\infty$ | (t, 8), (t, 10), (x, 14) | Relax $y \to t$ (5+3=8 < 10) and $y \to x$ (5+9=14) |
| 3 | (t, 8) | 0 | **8** | 5 | 9 | $\infty$ | (x, 9), (t, 10), (x, 14) | $t \to y$: 8+2=10, not < 5, no change; relax $t \to x$ (8+1=9 < 14) |
| 4 | (x, 9) | 0 | 8 | 5 | **9** | 13 | (t, 10), (z, 13), (x, 14) | Relax $x \to z$ (9+4=13) |
| 5 | (t, 10) | 0 | 8 | 5 | 9 | 13 | (z, 13), (x, 14) | $t$ already visited: stale entry, skip |
| 6 | (z, 13) | 0 | 8 | 5 | 9 | **13** | (x, 14) | $z \to x$: 13+6=19, not < 9; $z \to s$: 13+7=20, not < 0; no change |
| 7 | (x, 14) | 0 | 8 | 5 | 9 | 13 | empty | $x$ already visited: stale entry, skip |

Final shortest-path distances: $d[s]=0$, $d[y]=5$, $d[t]=8$, $d[x]=9$, $d[z]=13$. Steps 5 and 7 show the lazy approach at work: the entries (t, 10) and (x, 14) became obsolete when steps 2 and 3 found shorter paths to $t$ and $x$, and they are discarded when they reach the front of the queue. The parent pointers give the shortest paths, for example $s \to y \to t \to x \to z$ for $z$.

### Complexity

We count the work of the implementation as written, with its lazy priority queue.

- **Queue operations.** An entry is inserted for the source and then once per successful relaxation. Each vertex is visited at most once, and the edges out of a vertex are relaxed only when it is visited, so each edge is relaxed at most once and causes at most one insertion. Hence at most $E + 1$ entries are ever inserted, and since each dequeue removes one of them, there are at most $E + 1$ dequeues, including the stale ones. (In an undirected graph each edge is stored in both directions and can be relaxed twice; the bounds change only by a constant factor.) The queue therefore never holds more than $E + 1$ entries, and each operation on it costs $O(\log(E + 1))$ (Chapter 11; for insertions the bound is amortized, which is enough for a bound on the total). Our `Graph` stores at most one edge per ordered pair of vertices, so $E \leq V^2$ and $\log(E + 1) \leq \log(2V^2) = 1 + 2 \log V$. All queue operations together cost $O(E \log V)$.
- **Everything else.** Initializing `dist` takes $O(V)$, and scanning the adjacency lists of the visited vertices takes $O(V + E)$ in total.

Adding these up:

- **Time:** $O(V + E \log V)$ in the worst case, which is within the bound $O((V + E) \log V)$ usually quoted for Dijkstra's algorithm with a binary heap.
- **Space:** $O(V + E)$ in addition to the graph: $O(V)$ for `dist`, `parent`, and `visited`, and up to $E + 1$ queue entries. The queue really can grow that large: there are graphs on which a constant fraction of all edges have an entry in the queue at the same time, most of them stale. One is the DAG on the vertices $0, 1, \ldots, n - 1$ with an edge $(i, j)$ of weight $2(j - i) - 1$ for every $i < j$, with source $0$: each vertex $i$ is visited with $d[i] = i$, every relaxation succeeds, and at one point about two thirds of all edges have an entry in the queue.

With a priority queue that supports decrease-key in $O(\log V)$ time (a binary heap together with a map from each vertex to its position in the heap, as described in Chapter 11), each vertex has at most one entry, so the queue holds at most $V$ entries; there are at most $V$ extractions and at most $E$ decrease-keys, and the time is again $O((V + E) \log V)$. With a Fibonacci heap, whose decrease-key takes $O(1)$ amortized time, the time complexity improves to $O(V \log V + E)$, but Fibonacci heaps are complex to implement and have high constant factors. For most practical purposes, the binary-heap version is preferred.

### Correctness argument

Dijkstra's algorithm is correct when all edge weights are non-negative. Then there is no negative-weight cycle, so by Lemma 13.1 every vertex reachable from $s$ has a shortest path, and $\delta(s, s) = 0$. Two facts about the lazy queue are used below:

- **Queue invariant.** Every vertex $v$ that has not been visited and has a finite estimate $d[v]$ has an entry with priority exactly $d[v]$ in the queue. Indeed, each time $d[v]$ is set, an entry with the new value is inserted, and the first time any entry of $v$ is dequeued, $v$ becomes visited.
- **The dequeued entry of $u$ is not below $d[u]$.** Every entry of a vertex $u$ holds a value that $d[u]$ had at some time, and estimates never increase, so its priority is at least the current $d[u]$.

**Claim.** When a vertex $u$ is visited, $d[u] = \delta(s, u)$.

*Proof.* Suppose, for contradiction, that $u$ is the first vertex visited with $d[u] \neq \delta(s, u)$; by Lemma 13.2, $d[u] > \delta(s, u)$. Since $d[u]$ is finite ($u$ had an entry in the queue), $\delta(s, u)$ is finite too, so $u$ is reachable from $s$. Also $u \neq s$, because $s$ is visited first, with $d[s] = 0 = \delta(s, s)$. Let $p$ be a shortest path from $s$ to $u$, and consider the moment just before $u$ is visited. At that moment $s$ is visited and $u$ is not, so walking along $p$ from $s$ we meet a first vertex $y$ that is not visited; let $x$ be the vertex just before $y$ on $p$, which is visited.

- Every prefix of a shortest path is itself a shortest path: if there were a lighter path to some vertex of $p$, replacing the part of $p$ up to that vertex with it would give a path to $u$ lighter than $p$. So $\delta(s, x)$ and $\delta(s, y)$ are the weights of the parts of $p$ up to $x$ and up to $y$, and $\delta(s, y) = \delta(s, x) + w(x, y)$.
- $x$ was visited before $u$, so $d[x] = \delta(s, x)$ by the choice of $u$, and the edge $(x, y)$ was relaxed when $x$ was visited. From then on, $d[y] \leq \delta(s, x) + w(x, y) = \delta(s, y)$.
- The edges of $p$ after $y$ have non-negative weights, so $\delta(s, y) \leq w(p) = \delta(s, u)$.
- $y$ is not visited and $d[y]$ is finite, so by the queue invariant $y$ has an entry with priority $d[y]$. The queue hands out its entry with the smallest priority, and it hands out an entry of $u$, whose priority is at least $d[u]$. Hence $d[u] \leq d[y]$.

Together: $d[u] \leq d[y] \leq \delta(s, y) \leq \delta(s, u) < d[u]$, a contradiction. (The argument also covers $y = u$.) $\square$

The third step is the only place where the proof needs non-negative weights, apart from guaranteeing that shortest paths exist: each edge on the part of $p$ from $y$ to $u$ contributes a non-negative amount.

Finally, the algorithm visits every vertex reachable from $s$. When a vertex is visited, each of its out-neighbors gets a finite estimate, so by the queue invariant it is either visited already or has an entry in the queue; the loop runs until the queue is empty, so it is visited eventually. By induction along a path from $s$, every reachable vertex is visited, and by the claim and Lemma 13.2 its estimate is final from then on. Unreachable vertices keep $d[v] = \infty = \delta(s, v)$. The loop does end, because at most $E + 1$ entries are ever inserted. So when the loop ends, $d[v] = \delta(s, v)$ for every vertex $v$.

### When Dijkstra fails

With negative edge weights, the greedy assumption breaks down: the third step of the proof fails. A vertex $u$ may be visited with a distance estimate that is later revealed to be too high, because a path that leaves the visited vertices and comes back through a negative edge reaches $u$ more cheaply. Our implementation may still lower $d[u]$ afterwards, since it also relaxes edges into visited vertices, but it never processes $u$ again, so the improvement does not reach the vertices after $u$. For this reason, Dijkstra's algorithm can produce incorrect results on graphs with negative edges. It does not always do so, which makes the error easy to miss in testing; Exercise 13.2 gives a graph on which it does.

## Bellman-Ford algorithm

The Bellman-Ford algorithm (1958) solves the single-source shortest-paths problem for graphs with **arbitrary** edge weights — including negative weights. It also detects negative-weight cycles reachable from the source.

### Algorithm

1. Initialize $d[s] = 0$ and $d[v] = \infty$ for all other vertices.
2. Repeat $|V| - 1$ times: relax every edge in the graph.
3. Check for negative cycles: scan all edges once more. If any edge can still be relaxed, the graph has a negative-weight cycle reachable from the source.

Why $|V| - 1$ iterations? If no negative-weight cycle is reachable from $s$, every reachable vertex $v$ has a shortest path with at most $|V| - 1$ edges (Lemma 13.1). Iteration $i$ relaxes every edge, in particular the $i$-th edge of that path, so after $|V| - 1$ iterations the edges of the path have been relaxed in order, and $d[v] = \delta(s, v)$ by Lemma 13.3. The correctness proof below spells this out.

### Implementation

```typescript
import { Graph } from '../12-graphs-and-traversal/graph';
import type { ShortestPathResult } from './dijkstra';

export interface BellmanFordResult<T> extends ShortestPathResult<T> {
  hasNegativeCycle: boolean;
}

export function bellmanFord<T>(
  graph: Graph<T>,
  source: T,
): BellmanFordResult<T> {
  if (!graph.directed) {
    throw new Error(
      'Bellman-Ford is intended for directed graphs; model undirected edges ' +
        'as two directed edges instead',
    );
  }
  if (!graph.hasVertex(source)) {
    throw new Error('Source vertex is not in the graph');
  }

  const vertices = graph.getVertices();
  const dist = new Map<T, number>();
  const parent = new Map<T, T | undefined>();

  for (const v of vertices) {
    dist.set(v, Infinity);
  }
  dist.set(source, 0);
  parent.set(source, undefined);

  // Relax all edges V-1 times.
  const V = vertices.length;
  for (let i = 0; i < V - 1; i++) {
    let changed = false;
    for (const u of vertices) {
      const du = dist.get(u)!;
      if (du === Infinity) continue; // No path to u yet.
      for (const [v, weight] of graph.getNeighbors(u)) {
        const newDist = du + weight;
        if (newDist < dist.get(v)!) {
          dist.set(v, newDist);
          parent.set(v, u);
          changed = true;
        }
      }
    }
    // Early termination: if no distance was updated, we are done.
    if (!changed) break;
  }

  // Check for negative-weight cycles: if any edge can still be relaxed,
  // a negative cycle is reachable from the source.
  let hasNegativeCycle = false;
  for (const u of vertices) {
    const du = dist.get(u)!;
    if (du === Infinity) continue;
    for (const [v, weight] of graph.getNeighbors(u)) {
      if (du + weight < dist.get(v)!) {
        hasNegativeCycle = true;
        break;
      }
    }
    if (hasNegativeCycle) break;
  }

  return { dist, parent, hasNegativeCycle };
}
```

The function rejects undirected graphs because, as noted at the start of the chapter, every negative undirected edge gives a negative-weight cycle; an undirected graph without negative edges is better served by Dijkstra's algorithm.

**Early termination:** If no distance estimate changes in an entire pass, all distances are final and we can stop early. Indeed, the next pass would see exactly the same estimates, so it would change nothing either, and neither would any later pass; stopping early therefore ends in the same state as running all $|V| - 1$ passes. This optimization does not improve the worst-case complexity but can significantly speed up the algorithm on graphs where shortest paths have few edges.

### Trace-through

Consider the CLRS example graph (directed, with negative edges):

| Edge | Weight |
|------|--------|
| s → t | 6 |
| s → y | 7 |
| t → x | 5 |
| t → y | 8 |
| t → z | −4 |
| y → x | −3 |
| y → z | 9 |
| x → t | −2 |
| z → s | 2 |
| z → x | 7 |

Our implementation scans the vertices in the order in which they were added to the graph, and the edges out of each vertex in the order in which they were added. If the edges are added in the order listed above, the vertices are scanned in the order $s, t, y, x, z$. With $|V| = 5$ there are at most 4 passes. Running Bellman-Ford from source $s$, each row shows the successful relaxations of one pass, in the order they happen, and the estimates at the end of the pass:

| Pass | Successful relaxations | $d[s]$ | $d[t]$ | $d[x]$ | $d[y]$ | $d[z]$ |
|-------------|-----------------------------------------------|------|------|------|------|------|
| Init | — | 0 | $\infty$ | $\infty$ | $\infty$ | $\infty$ |
| 1 ($i = 0$) | $s \to t$: 0+6=6; $s \to y$: 0+7=7; $t \to x$: 6+5=11; $t \to z$: 6−4=2; $y \to x$: 7−3=4; $x \to t$: 4−2=2 | 0 | 2 | 4 | 7 | 2 |
| 2 ($i = 1$) | $t \to z$: 2−4=−2 | 0 | 2 | 4 | 7 | −2 |
| 3 ($i = 2$) | none, so the loop stops early | 0 | 2 | 4 | 7 | −2 |

In pass 1, $t \to z$ is relaxed while $d[t]$ is still 6, before $x \to t$ lowers $d[t]$ to 2 later in the same pass; pass 2 relaxes $t \to z$ again with the new $d[t]$. Pass 3 changes nothing, so the loop stops after 3 of the at most 4 passes, and the final check finds no edge that can still be relaxed. The result:

| Vertex | $d[v]$ | Shortest path from $s$ |
|--------|--------|------------------------|
| s | 0 | — |
| t | 2 | s → y → x → t |
| x | 4 | s → y → x |
| y | 7 | s → y |
| z | −2 | s → y → x → t → z |

The shortest path to $z$ has weight $7 - 3 - 2 - 4 = -2$, using three negative edges ($y \to x$, $x \to t$, and $t \to z$).

### Correctness

**Claim.** If no negative-weight cycle is reachable from $s$, then after the relaxation passes $d[v] = \delta(s, v)$ for every vertex $v$, and the final check finds no edge that can be relaxed, so `hasNegativeCycle` is `false`.

*Proof.* By the remark on early termination, we may assume that all $|V| - 1$ passes run. Let $v$ be reachable from $s$. By Lemma 13.1, $v$ has a shortest path $p = \langle v_0, v_1, \ldots, v_k \rangle$ with $k \leq |V| - 1$ edges. Pass $i$ relaxes every edge, in particular $(v_{i-1}, v_i)$, so the edges of $p$ are relaxed in order during passes $1, 2, \ldots, k$, and by Lemma 13.3, $d[v] = \delta(s, v)$ after pass $k$; by Lemma 13.2, it stays so. A vertex $v$ that is not reachable from $s$ keeps $d[v] = \infty = \delta(s, v)$ by Lemma 13.2. Finally, take any edge $(u, v)$ with $d[u]$ finite. A shortest path to $u$ followed by $(u, v)$ is a path to $v$, so $\delta(s, v) \leq \delta(s, u) + w(u, v)$, that is, $d[v] \leq d[u] + w(u, v)$: the edge cannot be relaxed. $\square$

### Complexity

- **Time:** $O(V (V + E))$. Initialization takes $O(V)$. Each pass scans all $|V|$ adjacency lists and the $|E|$ edges in them, which takes $O(V + E)$, and there are at most $|V| - 1$ passes, plus the final check, which costs the same as a pass. When every vertex is reachable from $s$, each vertex other than $s$ has an incoming edge, so $E \geq V - 1$, and the bound becomes the familiar $O(V E)$. Without that assumption the $V^2$ term is real: if the only edge is a negative self-loop at $s$, every pass lowers $d[s]$, so all $|V| - 1$ passes run, each scanning $|V|$ vertices, for $\Theta(V^2)$ work while $VE = V$. The bound is tight: on a path $v_1 \to v_2 \to \cdots \to v_n$ with edges of weight 1 and source $v_1$, whose vertices are scanned in the order $v_n, \ldots, v_1$, each pass finds the correct distance of just one more vertex, so all $|V| - 1$ passes are needed. Further edges of weight $n$ between any two vertices change neither a distance nor the number of passes; if they include an edge from $v_1$ to every other vertex, every pass after the first scans every edge. So for every number of edges between $|V| - 1$ and $|V|^2$ there are graphs on which Bellman-Ford takes $\Theta(V (V + E))$ time.
- **Space:** $O(V)$ for distances and parent pointers.

### Negative cycle detection

The check in the final pass is both necessary and sufficient: `hasNegativeCycle` is `true` exactly when a negative-weight cycle is reachable from $s$. If no such cycle is reachable, the claim above shows that no edge can be relaxed. Conversely, let $c = \langle v_0, v_1, \ldots, v_k \rangle$, with $v_k = v_0$, be a negative-weight cycle reachable from $s$. Every vertex of $c$ is reachable from $s$, by a simple path with at most $|V| - 1$ edges, so by Lemma 13.3 every $d[v_i]$ is finite after the passes (again, early termination does not change the final state). Suppose no edge of $c$ could be relaxed, that is, $d[v_i] \leq d[v_{i-1}] + w(v_{i-1}, v_i)$ for $i = 1, \ldots, k$. Adding these $k$ inequalities gives

$$\sum_{i=1}^{k} d[v_i] \leq \sum_{i=1}^{k} d[v_{i-1}] + \sum_{i=1}^{k} w(v_{i-1}, v_i).$$

Because $v_0 = v_k$, the two sums of estimates contain the same terms, and they are finite, so they cancel and leave $0 \leq w(c)$, which contradicts $w(c) < 0$. So some edge of $c$ can still be relaxed, and the final check reports the cycle.

When `hasNegativeCycle` is `true`, the distances of the vertices reachable from the cycle are not shortest-path weights (those are $-\infty$), and the parent pointers may form a cycle, so `reconstructPath` must not be called on such a result: it could follow the cycle forever.

## DAG shortest paths

When the input graph is a **directed acyclic graph** (DAG), we can find shortest paths in $O(V + E)$ time — even with negative edge weights. The idea is simple: process vertices in **topological order**.

### Algorithm

1. Compute a topological ordering of the DAG (using Kahn's algorithm or DFS, as described in Chapter 12).
2. Initialize $d[s] = 0$ and $d[v] = \infty$ for all other vertices.
3. For each vertex $u$ in topological order: relax all outgoing edges of $u$.

Since vertices are processed in topological order, when we relax the edges of $u$, all vertices that could provide a shorter path to $u$ have already been processed. Every edge is relaxed exactly once.

### Implementation

```typescript
import { Graph } from '../12-graphs-and-traversal/graph';
import { topologicalSortKahn }
  from '../12-graphs-and-traversal/topological-sort';
import type { ShortestPathResult } from './dijkstra';

export function dagShortestPaths<T>(
  graph: Graph<T>,
  source: T,
): ShortestPathResult<T> {
  if (!graph.directed) {
    throw new Error('DAG shortest paths requires a directed graph');
  }
  if (!graph.hasVertex(source)) {
    throw new Error('Source vertex is not in the graph');
  }

  const order = topologicalSortKahn(graph);
  if (order === null) {
    throw new Error(
      'Graph contains a cycle; DAG shortest paths requires a DAG'
    );
  }

  const dist = new Map<T, number>();
  const parent = new Map<T, T | undefined>();

  for (const v of graph.getVertices()) {
    dist.set(v, Infinity);
  }
  dist.set(source, 0);
  parent.set(source, undefined);

  // Process vertices in topological order.
  for (const u of order) {
    const du = dist.get(u)!;
    if (du === Infinity) continue; // Unreachable from source.

    for (const [v, weight] of graph.getNeighbors(u)) {
      const newDist = du + weight;
      if (newDist < dist.get(v)!) {
        dist.set(v, newDist);
        parent.set(v, u);
      }
    }
  }

  return { dist, parent };
}
```

### Trace-through

Consider the following DAG with source $s$; it has negative edges, and one vertex, $r$, that $s$ cannot reach:

| Edge | Weight |
|------|--------|
| r → s | 5 |
| r → t | 3 |
| s → t | 2 |
| s → x | 6 |
| t → x | 7 |
| t → y | 4 |
| t → z | 2 |
| x → y | −1 |
| x → z | 1 |
| y → z | −2 |

Kahn's algorithm returns the topological order $r, s, t, x, y, z$. Processing the vertices in this order:

| $u$ | Relaxations of the edges out of $u$ | $d[r]$ | $d[s]$ | $d[t]$ | $d[x]$ | $d[y]$ | $d[z]$ |
|----|--------------------------------------------------|------|------|------|------|------|------|
| Init | — | $\infty$ | 0 | $\infty$ | $\infty$ | $\infty$ | $\infty$ |
| $r$ | skipped, since $d[r] = \infty$ | $\infty$ | 0 | $\infty$ | $\infty$ | $\infty$ | $\infty$ |
| $s$ | $s \to t$: 0+2=2; $s \to x$: 0+6=6 | $\infty$ | 0 | 2 | 6 | $\infty$ | $\infty$ |
| $t$ | $t \to x$: 2+7=9, not < 6, no change; $t \to y$: 2+4=6; $t \to z$: 2+2=4 | $\infty$ | 0 | 2 | 6 | 6 | 4 |
| $x$ | $x \to y$: 6−1=5 < 6; $x \to z$: 6+1=7, not < 4, no change | $\infty$ | 0 | 2 | 6 | 5 | 4 |
| $y$ | $y \to z$: 5−2=3 < 4 | $\infty$ | 0 | 2 | 6 | 5 | 3 |
| $z$ | no outgoing edges | $\infty$ | 0 | 2 | 6 | 5 | 3 |

Vertex $r$ comes before the source in the order, so no path from $s$ reaches it, and it keeps $d[r] = \infty$. The shortest path to $z$ is $s \to x \to y \to z$, of weight $6 - 1 - 2 = 3$.

### Why this works

**Claim.** If the graph is a DAG, then after the loop $d[v] = \delta(s, v)$ for every vertex $v$.

*Proof.* A DAG has no cycles at all, in particular no negative-weight cycle, so Lemma 13.1 applies. Let $v$ be reachable from $s$, and let $p = \langle v_0, v_1, \ldots, v_k \rangle$ be a shortest path from $s$ to $v$. A topological order puts $u$ before $v$ for every edge $(u, v)$, so $v_0, v_1, \ldots, v_k$ appear in the order in this sequence. The loop relaxes the edges out of each vertex when it reaches that vertex, so it relaxes $(v_0, v_1), (v_1, v_2), \ldots, (v_{k-1}, v_k)$ in this order, and by Lemma 13.3, $d[v] = \delta(s, v)$ afterwards. A vertex $v$ that is not reachable from $s$ keeps $d[v] = \infty = \delta(s, v)$ by Lemma 13.2. $\square$

This argument does not require non-negative weights. Even if edge $(u, v)$ has a negative weight, when we process $u$ we have the correct $d[u]$, so the relaxation computes the correct contribution of this edge.

### Applications

DAG shortest paths are useful for:

- **Critical path analysis** (PERT/CPM): find the longest path in a project task graph to determine the minimum project duration. (Use negated weights to convert longest-path to shortest-path. This is safe only because a DAG has no cycles: in a general graph, negating the weights would turn every positive-weight cycle into a negative-weight one.)
- **Dynamic programming on DAGs:** many DP problems can be modeled as shortest or longest paths in a DAG.
- **Pipeline scheduling:** determine minimum latency through a pipeline of processing stages.

### Complexity

- **Time:** $O(V + E)$ — topological sort takes $O(V + E)$, and relaxing all edges takes $O(V + E)$.
- **Space:** $O(V)$ for the distances, parent pointers, and topological order, and for the in-degree map and queue inside Kahn's algorithm.

This is asymptotically optimal. The output has one entry per vertex, and when every vertex is reachable from $s$, an algorithm that never looks at some edge $(u, v)$ cannot be correct, because giving that edge a very negative weight would lower $\delta(s, v)$. So every algorithm needs $\Omega(V + E)$ time in the worst case.

## Floyd-Warshall algorithm

The previous three algorithms solve the **single-source** shortest-paths problem: shortest paths from one specific source vertex. The **Floyd-Warshall algorithm** (1962) solves a different problem: **all-pairs shortest paths** — the shortest distance between every pair of vertices simultaneously.

Of course, if all edge weights are non-negative, we could run Dijkstra's algorithm $|V|$ times (once from each vertex) to get all-pairs shortest paths in $O(V(V + E) \log V)$ time. But Floyd-Warshall uses a different approach that runs in $O(V^3)$ time, which is simpler to implement, competitive for dense graphs where $E \approx V^2$, and allows negative edge weights. The approach is **dynamic programming**, the subject of Chapter 16: we define a family of subproblems, here indexed by $k = 0, 1, \ldots, |V|$, and solve them in order, each from the answers to the previous one.

### The dynamic programming formulation

Number the vertices $0, 1, \ldots, |V| - 1$ (our code uses their positions in the `vertices` array), and assume for now that the graph has no negative-weight cycle; we return to negative cycles below. The **intermediate** vertices of a path are all its vertices except the first and the last. For $0 \leq k \leq |V|$, define $d^{(k)}[i][j]$ as the weight of a shortest path from vertex $i$ to vertex $j$ whose intermediate vertices all lie in $\{0, 1, \ldots, k - 1\}$, the first $k$ vertices, or $\infty$ if there is no such path. (Such a shortest path exists, and can be taken simple, by the argument of Lemma 13.1: cutting a cycle out of a path does not add intermediate vertices.) The recurrence is:

$$d^{(k+1)}[i][j] = \min\bigl(d^{(k)}[i][j],\;\; d^{(k)}[i][k] + d^{(k)}[k][j]\bigr)$$

In words: the shortest path from $i$ to $j$ with intermediate vertices in $\{0, \ldots, k\}$ either avoids vertex $k$ as an intermediate vertex (first term) or goes through $k$ (second term).

To see why, take such a shortest path $p$, chosen simple. If $k$ is not an intermediate vertex of $p$, all intermediate vertices of $p$ lie in $\{0, \ldots, k - 1\}$, so $w(p) \geq d^{(k)}[i][j]$. Otherwise $k$ occurs on $p$ exactly once and splits it into a path from $i$ to $k$ and a path from $k$ to $j$, both with intermediate vertices in $\{0, \ldots, k - 1\}$, so $w(p) \geq d^{(k)}[i][k] + d^{(k)}[k][j]$. Either way, $d^{(k+1)}[i][j] = w(p)$ is at least the minimum of the two terms. Conversely, each finite term is the weight of some path from $i$ to $j$ with intermediate vertices in $\{0, \ldots, k\}$ (for the second term, a shortest path from $i$ to $k$ followed by one from $k$ to $j$), so $d^{(k+1)}[i][j]$ is at most each term.

**Base case:** $d^{(0)}[i][j] = w(i, j)$ if edge $(i, j)$ exists, $\infty$ if not, and $0$ if $i = j$. With $k = 0$ no intermediate vertex is allowed, so the only candidates are the single edge from $i$ to $j$ and, when $i = j$, the path $\langle i \rangle$ with no edges. A self-loop $(i, i)$ cannot beat that empty path, since without negative cycles its weight is non-negative.

**Final answer:** $d^{(|V|)}[i][j] = \delta(i, j)$ for all pairs $(i, j)$, because with $k = |V|$ every vertex may be an intermediate vertex.

### Space optimization

The three nested loops can update a single matrix in place instead of keeping $|V| + 1$ matrices. Round $k$ (the iteration of the outer loop that lets vertex $k$ be an intermediate vertex) updates each entry $d[i][j]$ using only $d[i][j]$ itself, $d[i][k]$ from column $k$, and $d[k][j]$ from row $k$. It never changes row $k$ or column $k$: by the recurrence, $d^{(k+1)}[i][k] = \min(d^{(k)}[i][k],\, d^{(k)}[i][k] + d^{(k)}[k][k]) = d^{(k)}[i][k]$, because $d^{(k)}[k][k] = 0$ when there is no negative cycle, and in the same way $d^{(k+1)}[k][j] = d^{(k)}[k][j]$. So it makes no difference whether round $k$ reads these entries before or after they are updated in that round, and a single 2D matrix produces exactly the values $d^{(k+1)}$ after round $k$.

### Implementation

```typescript
import { Graph } from '../12-graphs-and-traversal/graph';

export interface FloydWarshallResult<T> {
  dist: number[][];
  next: number[][];
  vertices: T[];
}

export function floydWarshall<T>(
  graph: Graph<T>,
): FloydWarshallResult<T> {
  if (!graph.directed) {
    throw new Error(
      'Floyd-Warshall is intended for directed graphs; model undirected ' +
        'edges as two directed edges instead',
    );
  }

  const vertices = graph.getVertices();
  const V = vertices.length;
  const indexOf = new Map<T, number>();
  for (let i = 0; i < V; i++) {
    indexOf.set(vertices[i]!, i);
  }

  // Initialize distance and next-hop matrices.
  const dist: number[][] = Array.from({ length: V }, () =>
    Array.from({ length: V }, () => Infinity),
  );
  const next: number[][] = Array.from({ length: V }, () =>
    Array.from({ length: V }, () => -1),
  );

  // Distance from every vertex to itself is 0.
  for (let i = 0; i < V; i++) {
    dist[i]![i] = 0;
    next[i]![i] = i;
  }

  // Seed with direct edges.
  for (const v of vertices) {
    const u = indexOf.get(v)!;
    for (const [neighbor, weight] of graph.getNeighbors(v)) {
      const w = indexOf.get(neighbor)!;
      if (weight < dist[u]![w]!) {
        dist[u]![w] = weight;
        next[u]![w] = w;
      }
    }
  }

  // DP: consider each vertex k as a potential intermediate.
  for (let k = 0; k < V; k++) {
    for (let i = 0; i < V; i++) {
      for (let j = 0; j < V; j++) {
        const through_k = dist[i]![k]! + dist[k]![j]!;
        if (through_k < dist[i]![j]!) {
          dist[i]![j] = through_k;
          next[i]![j] = next[i]![k]!;
        }
      }
    }
  }

  return { dist, next, vertices };
}
```

The matrix `dist` is the matrix $d$ of the recurrence, and the line computing `through_k` evaluates its second term. The `next` matrix tracks the first hop on the shortest path from $i$ to $j$: when an edge $(i, j)$ is seeded, the first hop is $j$ itself, and when the path through $k$ wins, the new path starts like the path from $i$ to $k$, so its first hop is `next[i][k]`. Following these first hops from $i$ until we reach $j$ reconstructs the path:

```typescript
export function reconstructPathFW(
  next: number[][],
  i: number,
  j: number,
): number[] | null {
  if (next[i]![j] === -1) return null;

  const path = [i];
  let current = i;
  while (current !== j) {
    current = next[current]![j]!;
    if (current === -1) return null;
    path.push(current);
  }
  return path;
}
```

When the graph has no negative-weight cycle, the path returned is a shortest path from $i$ to $j$. We do not prove this here; the argument resembles the one for parent pointers in the optional note under "Shared result type", with extra care for the in-place updates.

### Trace-through

Consider the directed graph with vertices $a, b, c, d$, numbered 0 to 3 in this order, and the edges $a \to b$ (3), $b \to a$ (8), $b \to c$ (−2), $a \to d$ (7), $c \to a$ (5), $c \to d$ (1), and $d \to a$ (2). It has a negative edge but no negative-weight cycle. After seeding, the matrix holds $d^{(0)}$; row $i$ lists the distances from $i$, column $j$ the distances to $j$:

| | $a$ | $b$ | $c$ | $d$ |
|---|---|---|---|---|
| $a$ | 0 | 3 | $\infty$ | 7 |
| $b$ | 8 | 0 | −2 | $\infty$ |
| $c$ | 5 | $\infty$ | 0 | 1 |
| $d$ | 2 | $\infty$ | $\infty$ | 0 |

Round $k$ allows vertex $k$ as an intermediate vertex. The entries that improve in each round, in the order the loops visit them, with the value $d[i][k] + d[k][j]$ that replaces the old one:

| Round | Intermediate | Improvements |
|-------|--------------|--------------------------------------------|
| $k = 0$ | $a$ | $d[b][d]$: $8 + 7 = 15$; $d[c][b]$: $5 + 3 = 8$; $d[d][b]$: $2 + 3 = 5$ |
| $k = 1$ | $b$ | $d[a][c]$: $3 + (-2) = 1$; $d[d][c]$: $5 + (-2) = 3$ |
| $k = 2$ | $c$ | $d[a][d]$: $1 + 1 = 2$ (was 7); $d[b][a]$: $-2 + 5 = 3$ (was 8); $d[b][d]$: $-2 + 1 = -1$ (was 15) |
| $k = 3$ | $d$ | $d[b][a]$: $-1 + 2 = 1$ (was 3); $d[c][a]$: $1 + 2 = 3$ (was 5); $d[c][b]$: $1 + 5 = 6$ (was 8) |

Entry $d[b][a]$ improves twice: in round 2 through $c$ ($b \to c \to a$, weight 3), and in round 3, once $d$ is allowed as well ($b \to c \to d \to a$, weight 1). The final matrix is $d^{(4)}$:

| | $a$ | $b$ | $c$ | $d$ |
|---|---|---|---|---|
| $a$ | 0 | 3 | 1 | 2 |
| $b$ | 1 | 0 | −2 | −1 |
| $c$ | 3 | 6 | 0 | 1 |
| $d$ | 2 | 5 | 3 | 0 |

All diagonal entries are 0, so there is no negative-weight cycle (see below). Following `next` from $b$ to $a$ gives the path $b \to c \to d \to a$, of weight $-2 + 1 + 2 = 1$.

### Negative cycle detection

After running Floyd-Warshall, a negative-weight cycle exists if and only if some diagonal entry is negative: $d[i][i] < 0$ for some vertex $i$. One direction is easy. As with relaxation (Lemma 13.2), every finite entry $d[i][j]$ is at all times the weight of some path from $i$ to $j$: a seeded entry is an edge (or, on the diagonal, the empty path), and an updated entry joins a path from $i$ to $k$ and one from $k$ to $j$. So $d[i][i] < 0$ means that there is a path from $i$ back to $i$ with negative total weight, that is, a negative-weight cycle. The other direction, that every negative-weight cycle makes some diagonal entry negative, is shown in the note below. Unlike Bellman-Ford, which detects only the negative cycles reachable from its source, this check detects a negative cycle anywhere in the graph.

> **Why does every negative cycle show up on the diagonal?**
>
> This note can be skipped. We cannot use the recurrence here, because it assumed that there is no negative cycle; we argue about the code directly. Entries never increase. By induction on $k$, after round $k$ (and, for $k = -1$, after seeding), $d[i][j] \leq w(p)$ for every simple path $p$ from $i$ to $j$ whose intermediate vertices lie in $\{0, \ldots, k\}$. For $k = -1$, such a path is a single edge or the empty path, and seeding handles both. For $k \geq 0$, if $k$ is not an intermediate vertex of $p$, the bound held after round $k - 1$ already. Otherwise $k$ splits $p$ into simple paths $p_1$ from $i$ to $k$ and $p_2$ from $k$ to $j$ with intermediate vertices in $\{0, \ldots, k - 1\}$; when round $k$ processes the pair $(i, j)$, it ensures $d[i][j] \leq d[i][k] + d[k][j] \leq w(p_1) + w(p_2) = w(p)$.
>
> Now let $c$ be a negative-weight cycle. If $c$ passes through some vertex twice (apart from returning to its start), it splits at that vertex into two shorter cycles whose weights add up to $w(c)$, so one of them is negative; repeating this, we may assume that $c$ is a simple cycle. If $c$ is a self-loop $(i, i)$, seeding already sets $d[i][i] \leq w(i, i) < 0$. Otherwise let $k$ be the highest-numbered vertex on $c$ and $i \neq k$ another vertex on $c$. The cycle consists of a simple path from $i$ to $k$ and a simple path from $k$ to $i$, both with intermediate vertices in $\{0, \ldots, k - 1\}$. When round $k$ processes the pair $(i, i)$, it ensures $d[i][i] \leq w(c) < 0$, and entries never increase afterwards.

```typescript
export function hasNegativeCycle(
  result: FloydWarshallResult<unknown>
): boolean {
  for (let i = 0; i < result.vertices.length; i++) {
    if (result.dist[i]![i]! < 0) return true;
  }
  return false;
}
```

When the check returns `true`, the entries of `dist` for pairs of vertices connected by a path through a negative-weight cycle are not shortest-path weights (those are $-\infty$), and the `next` pointers can lead around a cycle without ever reaching $j$, so `reconstructPathFW` must not be called on such a result.

### Complexity

- **Time:** $\Theta(V^3)$ — three nested loops, each iterating over $V$ vertices, perform exactly $|V|^3$ iterations of constant work; initialization adds $O(V^2)$ and seeding $O(V + E)$.
- **Space:** $O(V^2)$ for the distance and next-hop matrices.

For dense graphs ($E = \Theta(V^2)$) with non-negative weights, running Dijkstra from every vertex costs $O(V \cdot (V + V^2) \log V) = O(V^3 \log V)$, so Floyd-Warshall is faster by a factor of $\log V$. For sparse graphs ($E = O(V)$) with non-negative weights, running Dijkstra from each vertex, $O(V^2 \log V)$ in total, is preferable.

## Choosing the right algorithm

| Algorithm | Weights | Negative cycles | Source | Time | Space |
|-----------|---------|-----------------|--------|------|-------|
| Dijkstra | $\geq 0$ | N/A | Single | $O((V+E) \log V)$ | $O(V + E)$ |
| Bellman-Ford | Any | Detects | Single | $O(V (V + E))$ | $O(V)$ |
| DAG shortest paths | Any | N/A (no cycles) | Single | $O(V + E)$ | $O(V)$ |
| Floyd-Warshall | Any | Detects | All pairs | $\Theta(V^3)$ | $O(V^2)$ |

The times are worst-case bounds for our implementations; Bellman-Ford's is the familiar $O(V \cdot E)$ when every vertex is reachable from the source. The space column counts memory used in addition to the graph; Dijkstra's $O(V + E)$ comes from the lazy priority queue.

Decision guide:

- **Non-negative weights, single source:** Use **Dijkstra**. Of the algorithms in this chapter, it is the fastest for this common case, unless the graph is a DAG.
- **Negative weights possible, single source:** Use **Bellman-Ford**. It handles negative weights and detects negative cycles.
- **DAG with any weights, single source:** Use **DAG shortest paths**. It is the fastest possible, running in linear time.
- **All-pairs shortest paths, dense graph:** Use **Floyd-Warshall**. Simple to implement and efficient for dense graphs.
- **All-pairs shortest paths, sparse graph:** With non-negative weights, run **Dijkstra** from each vertex ($O(V(V+E) \log V)$). With negative weights, Johnson's algorithm (which combines Bellman-Ford reweighting with Dijkstra, and is not covered in this book) runs in $O(V^2 \log V + VE)$ time when its Dijkstra uses a Fibonacci heap.

## Summary

The **shortest-path problem** asks for minimum-weight paths in weighted graphs. Four algorithms address different variants of this problem.

**Dijkstra's algorithm** uses a greedy strategy with a priority queue, extracting vertices in order of increasing distance. It runs in $O((V + E) \log V)$ time but requires non-negative edge weights. It is the standard choice for road networks, routing protocols, and other practical applications.

**Bellman-Ford** relaxes every edge in up to $V - 1$ passes, running in $O(V(V + E))$ time, which is $O(VE)$ when every vertex is reachable from the source. It handles negative edge weights and detects negative-weight cycles reachable from the source. It is slower than Dijkstra but more general.

**DAG shortest paths** exploits the absence of cycles by processing vertices in topological order, achieving optimal $O(V + E)$ time. It handles negative weights and is useful for scheduling and critical-path analysis.

**Floyd-Warshall** computes all-pairs shortest paths using dynamic programming in $O(V^3)$ time and $O(V^2)$ space. It handles negative weights and detects negative cycles. It is simple to implement and efficient for dense graphs.

All four algorithms use **relaxation** as the core operation. They differ in the order of relaxations (greedy by distance, repeated over all edges, topological order, or systematic DP over intermediate vertices) and the resulting time-space trade-offs. In Chapter 14, we will see a related problem — finding **minimum spanning trees**. Prim's algorithm there grows a tree with a priority queue much as Dijkstra's algorithm does, but it optimizes a different objective.

## Exercises

**Exercise 13.1.** Run Dijkstra's algorithm on the following undirected graph from source $a$. Show the state of the priority queue and the distance estimates after each extraction.

```
    a ---3--- b ---1--- c
    |         |         |
    7         2         5
    |         |         |
    d ---4--- e ---6--- f
```

**Exercise 13.2.** Explain why Dijkstra's algorithm produces incorrect results on the following graph with source $s$:

```
    s --2--> a --(-5)--> b --3--> c
    |                    ^
    +--------1---------->+
```

Show the distances our implementation computes and the correct distances, and explain which of its distances are wrong and why.

**Exercise 13.3.** Run Bellman-Ford on the graph from Exercise 13.2 and verify that it produces the correct shortest-path distances. Our implementation scans the vertices in the order in which they were added to the graph. How many passes does it make if that order is $s, a, b, c$? How many if it is $c, b, a, s$? Explain the difference.

**Exercise 13.4.** Consider a directed graph representing course prerequisites at a university. Each edge $(u, v)$ has a weight representing the "effort" of completing course $v$ after $u$. Give an $O(V + E)$ algorithm to find the minimum-effort path from a starting course to a target course. What property of this graph makes this possible?

**Exercise 13.5.** The **transitive closure** of a directed graph $G = (V, E)$ is a graph $G^* = (V, E^*)$ where $(u, v) \in E^*$ if and only if there is a path from $u$ to $v$ in $G$. Show how to compute the transitive closure using Floyd-Warshall. What is the time complexity? Can you modify the algorithm to use Boolean operations (AND, OR) instead of arithmetic for a constant-factor speedup?
