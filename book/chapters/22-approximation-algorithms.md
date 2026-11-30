# Approximation Algorithms

_Throughout this book we have designed algorithms that solve problems exactly and efficiently. But in the previous chapter we saw that many important optimization problems — minimum vertex cover, set cover, traveling salesman — are NP-hard: no polynomial-time algorithm is known, and most researchers believe none exists. Approximation algorithms offer a powerful middle ground: polynomial-time algorithms that produce solutions provably close to optimal. Instead of finding the best solution, we settle for one that is guaranteed to be within a known factor of the best. In this chapter we formalize approximation ratios, then study three classical algorithms: a 2-approximation for vertex cover, a greedy $O(\log n)$-approximation for set cover, and a 2-approximation for metric TSP via minimum spanning trees._

## When exact solutions are infeasible

Chapter 21 demonstrated that brute-force approaches to NP-hard problems are impractical for all but the smallest inputs. A brute-force TSP solver exhausts $(n-1)!$ permutations, which is infeasible beyond about 12–15 cities. A brute-force subset sum examines $2^n$ subsets, limiting us to roughly 30 elements.

For real-world instances — routing delivery trucks through hundreds of stops, selecting facilities to cover a service region, or allocating resources across a network — we need algorithms that:

1. **Run in polynomial time** (ideally $O(n^2)$ or $O(n^3)$, not $O(2^n)$).
2. **Provide a quality guarantee** — we can bound how far the solution is from optimal.

Approximation algorithms deliver both.

## Approximation ratios

An **optimization problem** asks, for each instance $I$, for a feasible solution of minimum cost (a **minimization problem**, such as finding a smallest vertex cover) or of maximum value (a **maximization problem**, such as satisfying as many clauses of a formula as possible). Let $\text{OPT}(I)$ denote the cost (or value) of an optimal solution for instance $I$, and, for an algorithm $\mathcal{A}$, let $\mathcal{A}(I)$ denote the cost (or value) of the solution that $\mathcal{A}$ returns on $I$. We assume that costs and values are positive, so that the ratios below are defined.

**Definition.** A polynomial-time algorithm $\mathcal{A}$ for an optimization problem has **approximation ratio** $\rho(n)$ if, for every instance $I$ of size $n$:

$$\max\left(\frac{\mathcal{A}(I)}{\text{OPT}(I)},\; \frac{\text{OPT}(I)}{\mathcal{A}(I)}\right) \leq \rho(n)$$

For a minimization problem, $\mathcal{A}(I) \geq \text{OPT}(I)$, because no feasible solution costs less than an optimal one. So the maximum is the first ratio, and the condition says $\mathcal{A}(I) \leq \rho(n) \cdot \text{OPT}(I)$. For a maximization problem, $\mathcal{A}(I) \leq \text{OPT}(I)$, the maximum is the second ratio, and the condition says $\mathcal{A}(I) \geq \text{OPT}(I) / \rho(n)$. In both cases the ratio is $\geq 1$, and a ratio of exactly 1 means that the algorithm always finds an optimal solution. (The multiplied-out form $\mathcal{A}(I) \leq \rho(n) \cdot \text{OPT}(I)$ also makes sense when $\text{OPT}(I) = 0$, as for a vertex cover of a graph with no edges; it is the form our proofs establish. Some authors state the ratio of a maximization algorithm as the reciprocal, a number $\leq 1$: what they call a $\frac{7}{8}$-approximation is an $\frac{8}{7}$-approximation in our convention.)

An algorithm with approximation ratio $\rho$ is called a **$\rho$-approximation algorithm**.

Some important distinctions:

- A **constant-factor approximation** has $\rho(n) = c$ for some constant $c$ (e.g., the 2-approximation for vertex cover).
- A **logarithmic approximation** has $\rho(n) = O(\log n)$ (e.g., greedy set cover).
- A **polynomial-time approximation scheme (PTAS)** is a family of algorithms, one for each constant $\epsilon > 0$, where the algorithm for $\epsilon$ has ratio $1 + \epsilon$. Each of them runs in time polynomial in $n$, but the degree of the polynomial may grow with $1/\epsilon$ (for example, $O(n^{1/\epsilon})$).
- A **fully polynomial-time approximation scheme (FPTAS)** is a PTAS whose running time is polynomial in both $n$ and $1/\epsilon$.

Not all NP-hard problems can be approximated equally well. The best ratios known today, and the limits that hold unless P = NP:

| Problem | Best known ratio | Hardness of approximation |
|------------|:-------------------:|------------------------------|
| Vertex cover | 2 | Cannot do better than $\sqrt{2} \approx 1.41$ unless P = NP |
| Set cover | $\ln n + 1$ | Cannot do better than $\ln n$ unless P = NP |
| Metric TSP | 1.5 (Christofides), slightly less since 2021 | Cannot do better than $\frac{123}{122}$ unless P = NP |
| General TSP | — | No constant-factor approximation unless P = NP |
| MAX-E3SAT | $\frac{8}{7}$ | Cannot do better than $\frac{8}{7}$ unless P = NP |
| Knapsack | FPTAS | Has a $(1 + \epsilon)$-approximation for any $\epsilon > 0$ |

Here "cannot do better than $r$" means that, for every constant $\epsilon > 0$, no polynomial-time algorithm achieves ratio $r - \epsilon$ (for set cover, where $r$ grows with $n$: ratio $(1 - \epsilon) \ln n$). MAX-E3SAT is the maximization version of SAT (Chapter 21) in which every clause has exactly three literals on three distinct variables, and we want to satisfy as many clauses as possible; Exercise 22.4 analyzes a simple algorithm with ratio $\frac{8}{7}$. Knapsack is the 0/1 knapsack problem of Chapter 16.

## Vertex cover: 2-approximation

### Problem definition

Given an undirected graph $G = (V, E)$, a **vertex cover** is a subset $C \subseteq V$ such that every edge in $E$ has at least one endpoint in $C$. The **minimum vertex cover** problem asks for a cover of smallest size.

Vertex cover is one of Karp's 21 NP-complete problems (1972), and in Chapter 21 we proved that its decision version, VERTEX COVER, is NP-complete by a reduction from 3-SAT. It has a natural relationship to the independent set problem: $S$ is an independent set if and only if $V \setminus S$ is a vertex cover.

### The algorithm

The 2-approximation is elegantly simple:

1. Start with an empty cover $C$ and the full edge set $E'$.
2. Pick an arbitrary edge $(u, v)$ from $E'$.
3. Add **both** endpoints $u$ and $v$ to $C$.
4. Remove all edges incident to $u$ or $v$ from $E'$.
5. Repeat until $E'$ is empty.

At every moment, $E'$ holds exactly the edges that are still **uncovered**, that is, have neither endpoint in $C$: step 4 removes an edge precisely when one of its endpoints has just entered $C$.

The key insight is that the edges we pick in step 2 form a **matching** $M$: a set of edges no two of which share an endpoint (we met matchings in bipartite graphs in Chapter 15). Every vertex cover must include at least one endpoint of each matching edge, so $\text{OPT} \geq |M|$. Our algorithm adds exactly 2 vertices per matching edge, giving $|C| = 2|M| \leq 2 \cdot \text{OPT}$.

### Pseudocode

```
APPROX-VERTEX-COVER(G):
    C ← ∅
    E' ← E
    while E' ≠ ∅:
        pick any edge (u, v) ∈ E'
        C ← C ∪ {u, v}
        remove all edges incident to u or v from E'
    return C
```

### Proof of the 2-approximation

**Claim:** The algorithm returns a vertex cover $C$ with $|C| \leq 2 \cdot \text{OPT}$.

**Proof.** Let $M$ be the set of edges selected in step 2.

1. $C$ is a vertex cover. The loop ends only when $E'$ is empty, and an edge leaves $E'$ only when one of its endpoints is added to $C$. So every edge has an endpoint in $C$.
2. $M$ is a matching. When we select an edge $(u, v)$, we remove from $E'$ every edge incident to $u$ or $v$, so no edge selected later shares an endpoint with $(u, v)$.
3. $|C| = 2|M|$. The vertices of $C$ are the endpoints of the edges in $M$, and these $2|M|$ endpoints are distinct because $M$ is a matching.
4. $\text{OPT} \geq |M|$. Any vertex cover $C^*$ contains at least one endpoint of each edge of $M$, and no vertex is an endpoint of two edges of $M$, so these are $|M|$ distinct vertices of $C^*$. Hence every vertex cover, an optimal one included, has at least $|M|$ vertices.
5. Therefore $|C| = 2|M| \leq 2 \cdot \text{OPT}$. $\square$

The proof never compares $C$ with an optimal cover directly; we could not compute one. Instead it compares both with the matching $M$, which gives a **lower bound** on $\text{OPT}$ (step 4) and an **upper bound** on $|C|$ (step 3). The proof for metric TSP later in this chapter follows the same pattern.

The matching $M$ is also **maximal**: no other edge of the graph can be added to it, because by step 1 every edge has an endpoint in $C$, that is, shares an endpoint with some edge of $M$. So the algorithm can be summarized as "take both endpoints of every edge of a maximal matching".

### TypeScript implementation

```typescript
import { Graph } from '../12-graphs-and-traversal/graph';

export interface VertexCoverResult<T> {
  cover: Set<T>;
  size: number;
}

export function vertexCover<T>(graph: Graph<T>): VertexCoverResult<T> {
  if (graph.directed) {
    throw new Error('Vertex cover requires an undirected graph');
  }

  const cover = new Set<T>();
  const edges = graph.getEdges();

  for (const edge of edges) {
    // If neither endpoint is already covered, add both.
    if (!cover.has(edge.from) && !cover.has(edge.to)) {
      cover.add(edge.from);
      cover.add(edge.to);
    }
  }

  return { cover, size: cover.size };
}
```

Instead of maintaining $E'$, the implementation goes through the edges once, in the order in which `getEdges` returns them, and uses the observation above: an edge is still in $E'$ exactly when neither of its endpoints is in `cover`. Selecting each edge that passes this test when its turn comes is one particular way of "picking any edge from $E'$". An edge that fails the test is already covered, and it stays covered because `cover` only grows. So when the loop ends, every edge is covered, just as when $E'$ becomes empty in the pseudocode.

**Complexity:**

- **Time:** $O(V + E)$ expected. `getEdges` takes $O(V + E)$ time, and the loop does a constant number of `Set` operations for each of the $E$ edges, each taking $O(1)$ expected time (`Set` is a hash table, Chapter 8).
- **Space:** $O(V + E)$ for the edge list and the cover set.

### Worked example

Consider this graph:

```
    1 --- 2
    |     |
    3 --- 4 --- 5
```

Edges: (1,2), (1,3), (2,4), (3,4), (4,5).

If we add the edges to a `Graph` in this order, `getEdges` returns them in the same order, and the algorithm processes them as follows:

1. Pick (1,2): add 1 and 2 to $C$. Remove (1,2), (1,3), (2,4).
2. Remaining edges: (3,4), (4,5). Pick (3,4): add 3 and 4 to $C$. Remove (3,4), (4,5).
3. No edges remain. $C = \{1, 2, 3, 4\}$, $|C| = 4$.

The matching was $M = \{(1,2), (3,4)\}$, so $|M| = 2$, and by step 4 of the proof $\text{OPT} \geq 2$.

An optimal cover is $\{1, 4\}$: it covers all five edges, while no single vertex does, so $\text{OPT} = 2$. (It is the only optimal cover: $\{2, 4\}$, for example, misses the edge (1,3).) Our algorithm returned $|C| = 4 = 2 \cdot \text{OPT}$, which is exactly the worst case of the 2-approximation guarantee.

### Tightness of the bound

The factor of 2 is tight for this algorithm: there are graphs of every size on which it returns exactly $2 \cdot \text{OPT}$ vertices, in whatever order it picks the edges. Consider the complete bipartite graph $K_{n,n}$: $n$ vertices on the left, $n$ on the right, and an edge between every left vertex and every right vertex. The left side alone is a vertex cover, so $\text{OPT} \leq n$; and $K_{n,n}$ contains a matching of $n$ edges (pair the $i$-th left vertex with the $i$-th right vertex), so by step 4 of the proof $\text{OPT} \geq n$. Thus $\text{OPT} = n$. The algorithm, on the other hand, selects $n$ edges: if it had selected fewer, some left vertex $u$ and some right vertex $v$ would both still be outside $C$, and the edge $(u, v)$ would still be in $E'$. So $|C| = 2n = 2 \cdot \text{OPT}$.

Whether vertex cover can be approximated with a ratio better than 2 in polynomial time is a major open problem. Unless P = NP, no polynomial-time algorithm achieves a ratio below $\sqrt{2}$ (Khot, Minzer, and Safra, 2018). If the **Unique Games Conjecture**, an unproven but widely studied conjecture in complexity theory, holds, then even a ratio of $2 - \epsilon$, for any constant $\epsilon > 0$, is impossible unless P = NP (Khot and Regev, 2008).

## Greedy set cover: $O(\log n)$-approximation

### Problem definition

Given a universe $U = \{e_1, e_2, \ldots, e_n\}$ and a collection $\mathcal{S} = \{S_1, S_2, \ldots, S_m\}$ of subsets of $U$ whose union is $U$, the **set cover** problem asks for the smallest sub-collection of $\mathcal{S}$ that covers every element of $U$. Throughout this section, $n = |U|$ and $m = |\mathcal{S}|$.

Set cover is a fundamental NP-hard problem that generalizes vertex cover (each vertex corresponds to a "set" of its incident edges, and the universe is the edge set).

### The greedy algorithm

The greedy strategy is intuitive: at each step, select the subset that covers the most currently-uncovered elements.

```
GREEDY-SET-COVER(U, S):
    C ← ∅                  // selected subsets
    uncovered ← U
    while uncovered ≠ ∅:
        select S_i ∈ S maximizing |S_i ∩ uncovered|
        C ← C ∪ {S_i}
        uncovered ← uncovered \ S_i
    return C
```

When several subsets cover the same number of uncovered elements, any of them may be selected; our implementation takes the one with the smallest index. Because the union of the subsets is $U$, some subset always contains an uncovered element, so every iteration covers at least one new element, and the loop ends after at most $n$ iterations.

### Proof of the $O(\log n)$-approximation

The bound involves the $n$-th **harmonic number** $H_n = 1 + \frac{1}{2} + \cdots + \frac{1}{n}$, which we met in the analysis of quicksort in Chapter 5. It satisfies $H_n \leq \ln n + 1$: for $k \geq 2$, the term $\frac{1}{k}$ is at most the area under the curve $\frac{1}{x}$ between $x = k - 1$ and $x = k$, so $H_n \leq 1 + \int_1^n \frac{dx}{x} = 1 + \ln n$.

**Theorem.** The greedy algorithm selects at most $H_n \cdot \text{OPT}$ subsets, where $n = |U|$ and $\text{OPT}$ is the number of subsets in a smallest set cover. Since $H_n \leq \ln n + 1$, it is an $(\ln n + 1)$-approximation algorithm.

**Proof.** We use a **charging argument**: we spread the number of selected subsets over the elements, and then bound the share of each element. When the greedy algorithm selects a subset that covers $k$ new elements, we charge each of these $k$ elements $\frac{1}{k}$. Every element is charged exactly once, in the iteration that covers it, and each iteration hands out a total charge of $k \cdot \frac{1}{k} = 1$. So the total charge equals the number of selected subsets:

$$|C| = \sum_{e \in U} \text{charge}(e).$$

Number the elements $e_1, e_2, \ldots, e_n$ in the order in which they are covered (elements covered in the same iteration in any order). Consider $e_j$, and let $t$ be the number of uncovered elements at the start of the iteration that covers it. The elements $e_j, e_{j+1}, \ldots, e_n$ are all uncovered at that point, so $t \geq n - j + 1$. An optimal cover consists of $\text{OPT}$ subsets that together contain all $t$ uncovered elements, so one of them contains at least $t / \text{OPT}$ of them (if each contained fewer, all of them together would contain fewer than $\text{OPT} \cdot t / \text{OPT} = t$). The greedy algorithm selects a subset that covers at least as many uncovered elements as that one, so $k \geq t / \text{OPT}$ and

$$\text{charge}(e_j) = \frac{1}{k} \leq \frac{\text{OPT}}{t} \leq \frac{\text{OPT}}{n - j + 1}.$$

Summing over all elements:

$$|C| = \sum_{j=1}^{n} \text{charge}(e_j) \leq \text{OPT} \cdot \left(\frac{1}{n} + \frac{1}{n - 1} + \cdots + \frac{1}{1}\right) = \text{OPT} \cdot H_n \leq \text{OPT} \cdot (\ln n + 1). \quad \square$$

> **A sharper bound (optional).** The same charges show that the greedy algorithm selects at most $H_d \cdot \text{OPT}$ subsets, where $d = \max_i |S_i|$ is the size of the largest subset. Since $d \leq n$, this is never worse than the theorem, and it is much better when all subsets are small: if no subset has more than 3 elements, greedy is within a factor $H_3 = \frac{11}{6}$ of optimal. The rest of the chapter does not use this bound.
>
> Fix a subset $S$ of an optimal cover, and list its elements $s_1, s_2, \ldots, s_{|S|}$ in the order in which greedy covers them. At the start of the iteration that covers $s_j$, the elements $s_j, \ldots, s_{|S|}$ are uncovered, so $S$ itself would cover at least $|S| - j + 1$ new elements. Greedy selects a subset covering at least as many, so $\text{charge}(s_j) \leq \frac{1}{|S| - j + 1}$. Summing over $j$, the elements of $S$ carry a total charge of at most $H_{|S|} \leq H_d$. Every element of $U$ lies in at least one of the $\text{OPT}$ subsets of the optimal cover, so the total charge, which is $|C|$, is at most $\text{OPT} \cdot H_d$.

### TypeScript implementation

```typescript
export interface SetCoverResult<T> {
  selectedIndices: number[];
  selectedSets: ReadonlySet<T>[];
  count: number;
}

export function setCover<T>(
  universe: ReadonlySet<T>,
  subsets: readonly ReadonlySet<T>[],
): SetCoverResult<T> {
  if (universe.size === 0) {
    return { selectedIndices: [], selectedSets: [], count: 0 };
  }

  const uncovered = new Set<T>(universe);
  const selectedIndices: number[] = [];
  const selectedSets: ReadonlySet<T>[] = [];

  while (uncovered.size > 0) {
    // Find the subset covering the most uncovered elements.
    let bestIndex = -1;
    let bestCount = 0;

    for (let i = 0; i < subsets.length; i++) {
      let count = 0;
      for (const elem of subsets[i]!) {
        if (uncovered.has(elem)) count++;
      }

      if (count > bestCount) {
        bestCount = count;
        bestIndex = i;
      }
    }

    // No subset contains an uncovered element.
    if (bestIndex === -1) {
      throw new Error(
        'Subsets do not cover the entire universe; ' +
          `${uncovered.size} element(s) remain uncovered`,
      );
    }

    // Select this subset.
    selectedIndices.push(bestIndex);
    selectedSets.push(subsets[bestIndex]!);

    // Remove newly covered elements.
    for (const elem of subsets[bestIndex]!) {
      uncovered.delete(elem);
    }
  }

  return { selectedIndices, selectedSets, count: selectedIndices.length };
}
```

Each iteration of the `while` loop counts, for every subset, how many of its elements are still uncovered, and keeps the first subset with the largest count: the comparison `count > bestCount` is strict, so ties go to the smallest index. A subset that was already selected has no uncovered elements left, so it is never selected again. If no subset contains an uncovered element, `bestIndex` stays $-1$; this happens only when the subsets do not cover the universe, and the function throws.

**Complexity:**

- **Time:** $O(\min(n, m) \cdot N)$ expected, where $N = \sum_i |S_i|$ is the total size of the subsets. Each iteration of the `while` loop covers at least one new element and selects a subset that was not selected before, so there are at most $\min(n, m)$ iterations. Each iteration examines every element of every subset once, with a `Set` lookup of $O(1)$ expected time each, which takes $O(N)$ expected time. Copying the universe into `uncovered` adds $O(n)$.
- **Space:** $O(n + m)$ besides the input: `uncovered` holds at most $n$ elements, and the two result arrays hold at most $m$ entries each.

### Worked example

Universe: $U = \{1, 2, 3, 4, 5, 6\}$

Subsets:

| Set | Elements |
|-----|----------|
| $S_1$ | $\{1, 2, 3\}$ |
| $S_2$ | $\{2, 4\}$ |
| $S_3$ | $\{3, 4, 5\}$ |
| $S_4$ | $\{5, 6\}$ |

**Iteration 1:** Uncovered = $\{1, 2, 3, 4, 5, 6\}$.

- $S_1$ covers 3 elements, $S_2$ covers 2, $S_3$ covers 3, $S_4$ covers 2.
- Tie between $S_1$ and $S_3$; pick $S_1$, the one with the smaller index.
- Uncovered = $\{4, 5, 6\}$.

**Iteration 2:** $S_2$ covers 1 ($\{4\}$), $S_3$ covers 2 ($\{4, 5\}$), $S_4$ covers 2 ($\{5, 6\}$). Tie between $S_3$ and $S_4$; pick $S_3$.

- Uncovered = $\{6\}$.

**Iteration 3:** $S_2$ covers 0, $S_4$ covers 1 ($\{6\}$). Pick $S_4$.

- Uncovered = $\emptyset$.

Result: $\{S_1, S_3, S_4\}$, 3 subsets. (The code numbers the subsets from 0, so it returns `selectedIndices` $= [0, 2, 3]$.) The optimal solution also has 3 subsets: $S_1$ is the only subset containing 1 and $S_4$ the only one containing 6, so every cover contains both, and $S_1 \cup S_4$ misses 4. So the greedy algorithm found an optimal solution in this case; $\{S_1, S_2, S_4\}$ is another one.

In the charging argument of the proof, elements 1, 2, and 3 are charged $\frac{1}{3}$ each, elements 4 and 5 are charged $\frac{1}{2}$ each, and element 6 is charged 1. The charges add up to 3, the number of selected subsets, and the theorem's bound is $H_6 \cdot \text{OPT} = 2.45 \cdot 3 = 7.35$.

### Optimality of the greedy bound

The analysis of the greedy algorithm is tight up to a constant factor: there are instances with $\text{OPT} = 2$ on which greedy selects $\Theta(\log n)$ subsets (Exercise 22.5). And no other polynomial-time algorithm can do much better: unless P = NP, no polynomial-time algorithm achieves a ratio of $(1 - \epsilon) \ln n$ for any constant $\epsilon > 0$. So the $O(\log n)$ approximation ratio is essentially the best possible for set cover.

## Metric TSP: 2-approximation via MST

### Problem definition

The **Traveling Salesman Problem (TSP)** asks for the shortest Hamiltonian cycle (a tour visiting every vertex exactly once and returning to the start) in a complete weighted graph. We call the vertices cities, write $n$ for their number, and write $d(u, v)$ for the weight of the edge between $u$ and $v$, the distance between the two cities.

General TSP is not only NP-hard but also hard to approximate: unless P = NP, no polynomial-time algorithm achieves any constant approximation ratio $\rho$. Suppose such an algorithm existed. Given a graph $G = (V, E)$ with $n$ vertices, build a TSP instance on the same vertices, with distance 1 between vertices that are adjacent in $G$ and distance $\rho n + 1$ between all other pairs. If $G$ has a Hamiltonian cycle, that cycle is a tour of cost $n$, and no tour is cheaper because each of its $n$ edges costs at least 1; so $\text{OPT} = n$, and the algorithm returns a tour of cost at most $\rho n$. If $G$ has no Hamiltonian cycle, every tour uses at least one pair of vertices that are not adjacent in $G$, so it costs at least $(\rho n + 1) + (n - 1) > \rho n$. Comparing the cost of the returned tour with $\rho n$ would therefore decide the NP-complete HAMILTONIAN CYCLE problem (Chapter 21) in polynomial time.

However, many practical TSP instances are **metric**: the distances are non-negative and symmetric ($d(u, v) = d(v, u)$), $d(u, u) = 0$, and they satisfy the **triangle inequality**: for all vertices $u, v, w$:

$$d(u, w) \leq d(u, v) + d(v, w)$$

In words, going directly is never longer than making a detour through a third city. This holds for Euclidean distances, shortest-path distances in networks (Chapter 13), and most other natural distance metrics. The resulting **metric TSP** admits constant-factor approximations. The instances built in the previous paragraph are not metric: if $u$ and $w$ are not adjacent in $G$ but have a common neighbor $v$, then $d(u, w) = \rho n + 1 > 2 = d(u, v) + d(v, w)$.

### The MST-based algorithm

The algorithm exploits a fundamental relationship between MSTs and optimal tours:

1. **Compute an MST** of the complete graph.
2. **Perform a DFS preorder traversal** of the MST: run DFS (Chapter 12) on the tree from a root vertex, and list the vertices in the order in which DFS first discovers them. Every vertex is listed before the vertices below it in the tree, as in the preorder traversal of binary trees in Chapter 9.
3. **The preorder sequence**, with a return edge to the start, forms the tour.

```
APPROX-METRIC-TSP(G, d):
    T ← MST(G)                           // Prim's or Kruskal's
    tour ← DFS-PREORDER(T, starting from vertex 0)
    return tour
```

### Why this works: the shortcutting argument

Consider the **full walk** of the MST $T$: the sequence of vertices that DFS passes through, listing a vertex when DFS first enters it and again each time DFS returns to it from a child. The walk starts and ends at the root and traverses every tree edge exactly twice, once going down to a child and once coming back up. Since distances are symmetric, its total cost is exactly $2 \cdot w(T)$, where $w(T)$ is the MST weight (Chapter 14). The walk visits every vertex, but most vertices more than once.

The preorder sequence is what remains of the full walk when we keep only the first occurrence of each vertex, and the tour is this sequence followed by a return to the root. In other words, wherever the walk would pass through vertices that were already visited, the tour **shortcuts** directly to the next new vertex. Shortcutting never increases the cost. Applying the triangle inequality repeatedly (by induction on $k$) gives, for any vertices $x_0, x_1, \ldots, x_k$:

$$d(x_0, x_k) \leq d(x_0, x_1) + d(x_1, x_2) + \cdots + d(x_{k-1}, x_k)$$

Each step of the tour, from one vertex of the preorder to the next, or from the last one back to the root, replaces a stretch of the full walk by a direct jump between the two ends of the stretch, and by this inequality the jump costs at most the stretch. These stretches are consecutive, non-overlapping pieces of the full walk, which together make up the whole walk. Adding up over all steps, the tour costs at most $2 \cdot w(T)$. This is the only place where the algorithm relies on the triangle inequality.

### Proof of the 2-approximation

**Claim:** For a metric instance, the MST-based tour has cost at most $2 \cdot \text{OPT}$.

**Proof.**

1. **MST $\leq$ OPT:** Removing any edge from an optimal tour leaves a path through all vertices, which is a spanning tree. Its weight is at most $\text{OPT}$, because the removed edge has non-negative weight. The MST weighs no more than any spanning tree, so $w(T) \leq \text{OPT}$.
2. **Tour $\leq$ 2 $\cdot$ MST:** The full walk costs $2 \cdot w(T)$, and the shortcutted preorder tour costs at most this (by the triangle inequality, as shown above).
3. Combining: $\text{Tour} \leq 2 \cdot w(T) \leq 2 \cdot \text{OPT}$. $\square$

As for vertex cover, the proof never computes $\text{OPT}$: the MST weight is a lower bound on $\text{OPT}$ (step 1), and twice the MST weight is an upper bound on the cost of the tour (step 2). The factor 2 is tight for this algorithm: there are metric instances on which the tour costs nearly $2 \cdot \text{OPT}$ (Exercise 22.5).

### TypeScript implementation

```typescript
import type { DistanceMatrix } from '../21-complexity/tsp-brute-force';
import { Graph } from '../12-graphs-and-traversal/graph';
import { prim } from '../14-minimum-spanning-trees/prim';

export interface MetricTSPResult {
  tour: number[];
  distance: number;
}

export function metricTSP(dist: DistanceMatrix): MetricTSPResult {
  const n = dist.length;

  // ... (validation: throws if the matrix is empty or not square)

  // Build a complete undirected graph with the given distances.
  const graph = new Graph<number>(false);
  for (let i = 0; i < n; i++) {
    graph.addVertex(i);
  }
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      graph.addEdge(i, j, dist[i]![j]!);
    }
  }

  // Step 1: Compute MST using Prim's algorithm.
  const mst = prim(graph, 0);

  // Build an adjacency list for the MST.
  const mstAdj = new Map<number, number[]>();
  for (let i = 0; i < n; i++) {
    mstAdj.set(i, []);
  }
  for (const edge of mst.edges) {
    mstAdj.get(edge.from)!.push(edge.to);
    mstAdj.get(edge.to)!.push(edge.from);
  }

  // Step 2: DFS preorder traversal of the MST starting at vertex 0.
  const tour: number[] = [];
  const visited = new Set<number>();

  function dfsPreorder(v: number): void {
    visited.add(v);
    tour.push(v);
    for (const neighbor of mstAdj.get(v)!) {
      if (!visited.has(neighbor)) {
        dfsPreorder(neighbor);
      }
    }
  }

  dfsPreorder(0);

  // Step 3: Compute the total tour distance (including return to start).
  let distance = 0;
  for (let i = 0; i < tour.length - 1; i++) {
    distance += dist[tour[i]!]![tour[i + 1]!]!;
  }
  distance += dist[tour[tour.length - 1]!]![tour[0]!]!;

  return { tour, distance };
}
```

The code reuses the `Graph` class of Chapter 12 and the `prim` function of Chapter 14. It builds the graph from the entries `dist[i][j]` with $i < j$ only, so it relies on the matrix being symmetric. The tour is returned as the preorder sequence, without repeating city 0 at the end, and `distance` includes the return to city 0. For $n = 1$ and $n = 2$ the same code gives the tours $[0]$ and $[0, 1]$, so no special case is needed.

**Complexity:**

- **Time:** $O(n^2 \log n)$. Building the complete graph adds $n(n-1)/2$ edges, in $O(n^2)$ time. Prim's algorithm with a binary heap takes $O(E \log V)$ time (Chapter 14), which for the complete graph, with $V = n$ and $E = n(n-1)/2$, is $O(n^2 \log n)$. Building the MST adjacency lists, the DFS, and the tour cost take $O(n)$ time.
- **Space:** $O(n^2)$ for the adjacency lists of the complete graph and for Prim's heap.

The $\log n$ factor comes only from the heap. A version of Prim's algorithm that keeps, for each city outside the tree, its distance to the tree in a plain array, and scans the array for the minimum, takes $O(n^2)$ time on a complete graph. With it, the whole algorithm would run in $O(n^2)$ time, linear in the size of the distance matrix. We reuse the heap-based `prim` of Chapter 14 for simplicity.

### Worked example

Consider 4 cities at the corners of a unit square:

```
  1 -------- 2
  |          |
  |          |
  0 -------- 3
```

Distance matrix (Euclidean):

| | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| **0** | 0 | 1 | $\sqrt{2}$ | 1 |
| **1** | 1 | 0 | 1 | $\sqrt{2}$ |
| **2** | $\sqrt{2}$ | 1 | 0 | 1 |
| **3** | 1 | $\sqrt{2}$ | 1 | 0 |

**Step 1: MST** (using Prim's from vertex 0):

- Add edge 0–1 (weight 1)
- Add edge 0–3 (weight 1)
- Add edge 1–2 (weight 1)

At every step, two frontier edges have the smallest weight 1 (first 0–1 and 0–3, then 0–3 and 1–2, then 1–2 and 3–2); the order above is the one in which our binary heap returns them. A different tie-break would give a different MST of the same weight.

MST weight = 3. MST edges: 0–1, 0–3, 1–2.

**Step 2: DFS preorder from 0:**

In the MST adjacency lists, vertex 0 has the neighbors 1 and 3, in this order, and vertex 1 has the neighbors 0 and 2.

Visit 0 → visit 1 → visit 2 → backtrack to 1 → backtrack to 0 → visit 3 → backtrack to 0.

The full walk is 0, 1, 2, 1, 0, 3, 0, of cost $6 = 2 \cdot w(T)$. Preorder: [0, 1, 2, 3].

**Step 3: Tour cost:**

The tour follows the walk from 0 to 1 to 2, then shortcuts the stretch 2, 1, 0, 3 (cost $1 + 1 + 1 = 3$) by the direct edge from 2 to 3 (cost 1), and returns from 3 to 0:

$d(0,1) + d(1,2) + d(2,3) + d(3,0) = 1 + 1 + 1 + 1 = 4$.

The optimal tour is also 4 (the perimeter of the square; the brute-force solver of Chapter 21 confirms it), so the approximation is exact in this case.

$\text{OPT} = 4$, MST weight = 3, and $2 \times 3 = 6 \geq 4$: the guarantee holds.

The tour is not always optimal. Consider six cities on a $3 \times 2$ grid, at unit distance from their horizontal and vertical neighbors, with Euclidean distances:

```
  3 --- 4 --- 5
  |     |     |
  0 --- 1 --- 2
```

Prim's algorithm from 0 (again breaking ties as our heap does) builds the MST with edges 0–1, 0–3, 1–2, 3–4, 2–5, of weight 5. DFS from 0 first follows the branch 1, 2, 5, then returns to 0 and visits 3 and 4, so the preorder is [0, 1, 2, 5, 3, 4]. The tour costs

$d(0,1) + d(1,2) + d(2,5) + d(5,3) + d(3,4) + d(4,0) = 1 + 1 + 1 + 2 + 1 + \sqrt{2} = 6 + \sqrt{2} \approx 7.41$,

while the optimal tour, around the perimeter, costs 6. The ratio is about 1.24, within the guarantee of 2.

### Christofides' algorithm: a better bound

While we implemented the 2-approximation for its simplicity, a better algorithm exists. **Christofides' algorithm** (1976) achieves a $\frac{3}{2}$-approximation for metric TSP:

1. Compute an MST $T$.
2. Find the set $O$ of vertices with odd degree in $T$.
3. Compute a minimum-weight **perfect matching** $M$ on the vertices in $O$: a matching that pairs up all vertices of $O$, of minimum total distance.
4. Combine $T$ and $M$ to get a multigraph (a graph that may contain two copies of the same edge) in which every vertex has even degree.
5. Find an **Eulerian circuit** of this multigraph: a closed walk that uses every edge exactly once.
6. Shortcut to a Hamiltonian cycle.

Here is a sketch of why this works. A perfect matching of $O$ exists because $|O|$ is even: the degrees of all vertices of $T$ add up to twice the number of edges, an even number, so the number of odd degrees is even. Adding $M$ raises the degree of each vertex of $O$ by one, so in $T \cup M$ every degree is even, and since $T \cup M$ is also connected, it has an Eulerian circuit (a classical theorem of Euler, which we do not prove here). The circuit costs $w(T) + w(M)$, and shortcutting it, as in the MST-based algorithm, does not increase the cost. Finally, $w(M) \leq \frac{1}{2} \text{OPT}$: shortcutting an optimal tour so that it visits only the vertices of $O$ gives, by the triangle inequality, a cycle through $O$ of cost at most $\text{OPT}$, and taking every other edge of this cycle splits it into two perfect matchings of $O$, the cheaper of which costs at most $\frac{1}{2} \text{OPT}$. So the tour costs at most $w(T) + \frac{1}{2} \text{OPT} \leq \frac{3}{2} \text{OPT}$. Step 3 needs an algorithm for minimum-weight perfect matching in general graphs (Edmonds' blossom algorithm, which can be implemented to run in $O(n^3)$ time), which is beyond the scope of this book.

Christofides' algorithm remained the best known approximation for metric TSP for more than four decades, until Karlin, Klein, and Oveis Gharan found, in 2021, an algorithm whose ratio is below $\frac{3}{2}$ by a tiny amount (about $10^{-36}$).

## Comparison of approximation algorithms

| Problem | Algorithm | Ratio | Time | Approach |
|------------|--------------|:----------:|-------------------|--------------------|
| Vertex cover | Matching-based | 2 | $O(V + E)$ | Pick both endpoints of each edge of a maximal matching |
| Set cover | Greedy | $H_n \leq \ln n + 1$ | $O(\min(n, m) \cdot N)$ | Pick set covering most uncovered elements |
| Metric TSP | MST-based | 2 | $O(n^2 \log n)$ | MST + DFS preorder + shortcutting |
| Metric TSP | Christofides | 1.5 | $O(n^3)$ | MST + minimum matching + Euler tour |

For set cover, $n = |U|$, $m$ is the number of subsets, and $N$ is their total size; for TSP, $n$ is the number of cities.

## Beyond the algorithms in this chapter

Approximation algorithms form a rich and active area of research. Some important topics we have not covered include:

- **LP relaxation and rounding:** Many approximation algorithms work by solving a linear programming relaxation of an integer program and then rounding the fractional solution to an integer one. This technique gives, for example, a 2-approximation for weighted vertex cover, in which every vertex has a cost and we want a cover of minimum total cost.

- **Semidefinite programming:** For problems like MAX-CUT, the Goemans-Williamson algorithm uses semidefinite programming to find a cut whose expected weight is at least about 0.878 times the maximum (a ratio of about 1.14 in our convention), which is optimal assuming the Unique Games Conjecture.

- **Primal-dual methods:** These construct both a feasible solution and a lower bound simultaneously, useful for network design problems.

- **The PCP theorem:** The celebrated PCP (Probabilistically Checkable Proofs) theorem provides the theoretical foundation for hardness of approximation results, showing that for many problems even achieving certain approximation ratios is NP-hard.

## Summary

Approximation algorithms provide a principled approach to NP-hard optimization problems: polynomial-time algorithms with **provable guarantees** on solution quality.

We studied three classical examples:

- **Vertex cover 2-approximation:** Pick an arbitrary uncovered edge, add both endpoints. The selected edges form a matching, and any cover needs at least one vertex per matching edge, giving a factor-2 guarantee. Runs in $O(V + E)$ time.

- **Greedy set cover $O(\log n)$-approximation:** Repeatedly select the subset covering the most uncovered elements. A charging argument shows the greedy cost is at most $H_n$ times optimal, where $H_n \leq \ln n + 1$ is the $n$-th harmonic number. This ratio is essentially tight: no polynomial-time algorithm can do significantly better unless P = NP.

- **Metric TSP 2-approximation via MST:** Compute a minimum spanning tree, perform a DFS preorder traversal, and return the resulting tour. The MST provides a lower bound on OPT, and the triangle inequality ensures the shortcutted tour costs at most twice the MST weight. Christofides' algorithm improves this to a $\frac{3}{2}$-approximation.

The study of approximation algorithms reveals a rich structure within NP-hard problems. Some problems (like knapsack) admit $(1 + \epsilon)$-approximations for any $\epsilon > 0$. Others (like vertex cover) admit constant-factor approximations but resist improvements below specific thresholds. Still others (like general TSP) cannot be approximated within any constant factor unless P = NP. Understanding where a problem falls in this landscape guides us toward the most effective algorithmic approach.

## Exercises

**Exercise 22.1.** Show that the minimum vertex cover of a tree can be computed exactly in polynomial time using dynamic programming (Chapter 16). (Hint: root the tree and compute, for each vertex, the minimum cover of its subtree with and without including that vertex.) Does this contradict the NP-hardness of vertex cover?

**Exercise 22.2.** In the weighted set cover problem, each subset $S_i$ has a cost $c_i > 0$, and we want to minimize the total cost of the selected subsets. Generalize the greedy algorithm to this case: repeatedly select the subset with the smallest cost per newly covered element, $c_i / |S_i \cap \text{uncovered}|$. Show that the total cost of its cover is at most $H_n \cdot \text{OPT}$, where $\text{OPT}$ is now the minimum total cost. (Hint: when a subset of cost $c_i$ covers $k$ new elements, charge each of them $c_i / k$, and adapt the proof of this chapter.)

**Exercise 22.3.** Construct a symmetric $4 \times 4$ distance matrix that violates the triangle inequality and on which `metricTSP` returns a tour whose cost exceeds $2 \cdot \text{OPT}$ (`tspBruteForce` from Chapter 21 computes $\text{OPT}$). Explain why the shortcutting argument fails.

**Exercise 22.4.** In MAX-SAT we are given a CNF formula (Chapter 21) with $m$ clauses and want a truth assignment that satisfies as many clauses as possible. Consider the following simple algorithm: independently set each variable to true with probability $\frac{1}{2}$. Show that this randomized algorithm satisfies at least $\frac{m}{2}$ clauses in expectation when each clause has at least one literal, and at least $\frac{7m}{8}$ clauses in expectation when each clause has exactly 3 literals on 3 distinct variables. What approximation ratios, in the sense of this chapter, do these bounds give? (Hint: $\text{OPT} \leq m$.) Can you derandomize this algorithm? (Hint: set the variables one at a time, each time choosing the value that does not decrease the expected number of satisfied clauses, given the values already chosen.)

**Exercise 22.5.** On $K_{n,n}$ the vertex cover algorithm returns exactly $2 \cdot \text{OPT}$ vertices, so its bound cannot be improved. Find families of instances that show the same for the other two algorithms: set cover instances on which the greedy algorithm selects $\Omega(\log n) \cdot \text{OPT}$ subsets, and metric TSP instances on which the MST-based tour costs more than $(2 - \epsilon) \cdot \text{OPT}$, for any given $\epsilon > 0$. (Hints: for set cover, let two disjoint subsets cover $U$, so that $\text{OPT} = 2$, and add subsets that greedy prefers. For TSP, any matrix whose distances between distinct cities all lie between 1 and 2 satisfies the triangle inequality; try a city at distance 1 from all others.)
