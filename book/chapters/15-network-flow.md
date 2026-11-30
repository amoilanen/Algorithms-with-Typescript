# Network Flow

_In Chapters 12–14 we studied graphs from the perspective of connectivity and distance — traversals, shortest paths, and spanning trees. In this chapter we shift focus to a fundamentally different question: **how much "stuff" can we push through a network?** Imagine oil flowing through a pipeline, data packets traversing a computer network, or goods moving through a supply chain. Each link has a limited capacity, and we want to maximize the total throughput from a designated **source** to a designated **sink**. This is the **maximum flow** problem, one of the most versatile tools in combinatorial optimization. We develop the **Ford-Fulkerson method**, prove the celebrated **max-flow min-cut theorem**, and implement the efficient **Edmonds-Karp** variant that guarantees polynomial running time. We then show how maximum flow solves the **maximum bipartite matching** problem — assigning jobs to workers, students to projects, or organs to patients._

## Flow networks

A **flow network** is a directed graph $G = (V, E)$ in which each edge $(u, v) \in E$ has a non-negative **capacity** $c(u, v) \geq 0$. Two distinguished vertices are the **source** $s$ and the **sink** $t$, where $s \neq t$. We assume that every vertex lies on some path from $s$ to $t$ (otherwise it is irrelevant to the flow problem).

If $(u, v) \notin E$, we define $c(u, v) = 0$ for convenience. Both $(u, v)$ and $(v, u)$ may be edges of $E$ (the example network later in this chapter has such a pair of **antiparallel** edges); this will matter when we define residual capacities.

### Flows

A **flow** in $G$ is a function $f : V \times V \to \mathbb{R}$ satisfying two constraints:

1. **Capacity constraint.** For all $u, v \in V$:
$$0 \leq f(u, v) \leq c(u, v)$$

2. **Flow conservation.** For every vertex $u \in V \setminus \{s, t\}$:
$$\sum_{v \in V} f(v, u) = \sum_{v \in V} f(u, v)$$

In words, the flow into any internal vertex equals the flow out of it — flow is neither created nor destroyed except at the source and sink. Since $c(u, v) = 0$ when $(u, v) \notin E$, the capacity constraint forces $f(u, v) = 0$ there: flow travels only along edges.

The **value** of a flow $f$ is the net flow leaving the source:

$$|f| = \sum_{v \in V} f(s, v) - \sum_{v \in V} f(v, s)$$

(Here the vertical bars denote the value of a flow, not the size of a set.)

The **maximum flow problem** asks: find a flow $f$ of maximum value $|f|$.

### Where network flow appears

Network flow arises in a remarkable variety of applications:

- **Transportation and logistics.** Routing goods through a supply chain with capacity-limited links.
- **Computer networks.** Maximizing data throughput between two hosts.
- **Bipartite matching.** Assigning workers to jobs, students to projects, or donated organs to compatible patients (we cover this later in the chapter).
- **Image segmentation.** Partitioning an image into foreground and background by finding a minimum cut.
- **Baseball elimination.** Determining whether a team has been mathematically eliminated from contention.
- **Project selection.** Choosing which projects to fund when some projects depend on others.

The power of network flow lies not just in the max-flow problem itself, but in the large number of combinatorial problems that **reduce** to it.

## The Ford-Fulkerson method

The Ford-Fulkerson method (1956) is a general strategy for computing maximum flow. It repeatedly finds **augmenting paths** — paths from source to sink along which more flow can be pushed — and increases the flow until no augmenting path remains.

### Residual graphs

Given a flow network $G$ and a flow $f$, how much more flow can we send directly from a vertex $u$ to a vertex $v$? There are two ways to do it:

1. **Use unused capacity.** If $(u, v)$ is an edge, it can carry $c(u, v) - f(u, v)$ more units.

2. **Cancel flow going the other way.** If $(v, u)$ is an edge carrying $f(v, u) > 0$ units, we can push some of that flow back, reducing $f(v, u)$ by up to $f(v, u)$ units. For the flow balance of $u$ and $v$, cancelling an amount of flow from $v$ to $u$ has the same effect as sending that amount from $u$ to $v$, and it lets the algorithm undo an earlier choice and reroute the flow through a better path.

The **residual capacity** of an ordered pair of vertices $(u, v)$ is the sum of the two:

$$c_f(u, v) = \big(c(u, v) - f(u, v)\big) + f(v, u)$$

Both terms are non-negative by the capacity constraint, so $c_f(u, v) \geq 0$. In the common case where $(u, v)$ is an edge but $(v, u)$ is not, we have $c(v, u) = f(v, u) = 0$, and the formula gives:

- **Forward edge** $(u, v)$ with residual capacity $c_f(u, v) = c(u, v) - f(u, v)$, representing unused capacity that can still carry more flow.
- **Reverse edge** $(v, u)$ with residual capacity $c_f(v, u) = f(u, v)$, representing flow that can be "cancelled" — pushed back — to reroute it through a better path.

When both $(u, v)$ and $(v, u)$ are edges, the two contributions simply add up.

The **residual graph** (also called the **residual network**) $G_f = (V, E_f)$ has the same vertex set as $G$ and an edge for every ordered pair with positive residual capacity:

$$E_f = \{(u, v) : c_f(u, v) > 0\}$$

If $c_f(u, v) > 0$, then $c(u, v) > 0$ or $f(v, u) > 0$, so $(u, v)$ or $(v, u)$ is an edge of $G$. Hence every edge of $G_f$ is an edge of $G$ or the reverse of one, and $|E_f| \leq 2|E|$.

### Augmenting paths

An **augmenting path** is a simple path from $s$ to $t$ in the residual graph $G_f$. The **bottleneck capacity** of the path is the minimum residual capacity along its edges:

$$c_f(p) = \min_{(u,v) \in p} c_f(u, v)$$

Every edge of $G_f$ has positive residual capacity, so $c_f(p) > 0$.

To **push** $\Delta$ units from $u$ to $v$, where $0 < \Delta \leq c_f(u, v)$, we first cancel flow going from $v$ to $u$ and send the rest forward:

$$x = \min(\Delta, f(v, u)), \qquad f(v, u) \leftarrow f(v, u) - x, \qquad f(u, v) \leftarrow f(u, v) + (\Delta - x)$$

Substituting the new values into the definition of residual capacity shows the effect of a push on the residual graph: $c_f(u, v)$ decreases by $\Delta$, $c_f(v, u)$ increases by $\Delta$, and no other residual capacity changes.

We **augment** $f$ along an augmenting path $p$ by pushing $c_f(p)$ units along every edge of $p$. When $G$ has no antiparallel edges, this is the familiar rule: for each forward edge, increase the flow; for each reverse edge, decrease the flow on the corresponding original edge.

**Lemma (Augmentation).** Let $p$ be an augmenting path in $G_f$, and let $f'$ be the result of augmenting $f$ along $p$. Then $f'$ is a flow, and $|f'| = |f| + c_f(p)$.

_Proof._ Write $\Delta = c_f(p)$ and $p = (s = u_0, u_1, \ldots, u_k = t)$. Since $p$ is simple, no two of its edges join the same pair of vertices, so each pair of vertices is affected by at most one push.

_Capacity constraint._ Consider the push of $\Delta \leq c_f(u, v)$ units from $u$ to $v$. The new value of $f(v, u)$ lies between $0$ and the old value, so it is within $[0, c(v, u)]$. The new value of $f(u, v)$ is at least the old one, hence non-negative. If $x = \Delta$, then $f(u, v)$ does not change. Otherwise $x = f(v, u)$, and the new value $f(u, v) + \Delta - f(v, u)$ is at most $c(u, v)$, because that inequality is just $\Delta \leq c_f(u, v)$ rearranged.

_Flow conservation._ The push from $u$ to $v$ increases the net flow $f(u, v) - f(v, u)$ by $(\Delta - x) + x = \Delta$. So it increases the net outflow of $u$, $\sum_{w} f(u, w) - \sum_{w} f(w, u)$, by $\Delta$, decreases the net outflow of $v$ by $\Delta$, and changes no other vertex's net outflow. An internal vertex $u_i$ of the path ($0 < i < k$) is the head of exactly one edge of $p$, $(u_{i-1}, u_i)$, and the tail of exactly one, $(u_i, u_{i+1})$, so its net outflow changes by $-\Delta + \Delta = 0$. Vertices not on $p$ are not affected. So conservation still holds at every vertex other than $s$ and $t$.

_Value._ $|f|$ is the net outflow of $s$. The source is the tail of the first edge of $p$ and, because $p$ is simple, the head of none, so $|f'| = |f| + \Delta$. $\square$

### The Ford-Fulkerson algorithm

```
FordFulkerson(G, s, t):
    Initialize f(u, v) = 0 for all u, v in V
    while there exists an augmenting path p in G_f:
        Δ = c_f(p)                         // bottleneck capacity
        for each edge (u, v) in p:         // push Δ units from u to v
            x = min(Δ, f(v, u))
            f(v, u) = f(v, u) - x          // cancel flow from v to u first
            f(u, v) = f(u, v) + (Δ - x)    // send the rest forward
    return f
```

By the augmentation lemma, $f$ remains a flow, and its value grows with every iteration. The method does not specify **how** to find the augmenting path, and different choices lead to very different running times. In the next section we prove that whenever the method stops, the flow is maximum, and then we examine when it is guaranteed to stop.

## The max-flow min-cut theorem

Before presenting Edmonds-Karp, let us establish the theoretical foundation that justifies the Ford-Fulkerson approach.

### Cuts

A **cut** $(S, T)$ of a flow network is a partition of $V$ into two sets $S$ and $T = V \setminus S$ such that $s \in S$ and $t \in T$. The **capacity** of a cut is the sum of capacities of edges crossing from $S$ to $T$:

$$c(S, T) = \sum_{u \in S} \sum_{v \in T} c(u, v)$$

Note that we only count edges from $S$ to $T$, not from $T$ to $S$. A **minimum cut** is a cut whose capacity is the smallest among all cuts of the network.

The **net flow across a cut** is:

$$f(S, T) = \sum_{u \in S} \sum_{v \in T} f(u, v) - \sum_{u \in S} \sum_{v \in T} f(v, u)$$

**Lemma (Flow across a cut).** For any flow $f$ and any cut $(S, T)$, the net flow across the cut equals the value of the flow: $f(S, T) = |f|$.

_Proof._ The net outflow $\sum_{v \in V} f(u, v) - \sum_{v \in V} f(v, u)$ of a vertex $u$ is $|f|$ for $u = s$ and, by flow conservation, 0 for every other $u \in S$ (such a $u$ is not $t$, because $t \in T$). Summing the net outflows over all $u \in S$, and splitting the inner sum over $V = S \cup T$:

$$|f| = \sum_{u \in S} \sum_{v \in V} \big(f(u, v) - f(v, u)\big) = \sum_{u \in S} \sum_{v \in S} \big(f(u, v) - f(v, u)\big) + \sum_{u \in S} \sum_{v \in T} \big(f(u, v) - f(v, u)\big)$$

In the first double sum, each value $f(x, y)$ with $x, y \in S$ appears twice: with a plus sign (for $u = x$, $v = y$) and with a minus sign (for $u = y$, $v = x$). So the first double sum is 0, and the second one is $f(S, T)$. $\square$

The net flow across a cut cannot exceed the cut's capacity. Using $f(u, v) \leq c(u, v)$ and $f(v, u) \geq 0$, we get:

$$|f| = f(S, T) = \sum_{u \in S} \sum_{v \in T} f(u, v) - \sum_{u \in S} \sum_{v \in T} f(v, u) \leq \sum_{u \in S} \sum_{v \in T} c(u, v) = c(S, T)$$

This holds for **every** flow and **every** cut — so the maximum flow is at most the minimum cut capacity.

### The theorem

**Theorem (Max-Flow Min-Cut).** Let $f$ be a flow in a flow network $G$ with source $s$ and sink $t$. The following three conditions are equivalent:

1. $f$ is a maximum flow.
2. The residual graph $G_f$ contains no augmenting path from $s$ to $t$.
3. $|f| = c(S, T)$ for some cut $(S, T)$.

_Proof._ $(1 \Rightarrow 2)$: If $G_f$ contained an augmenting path $p$, then by the augmentation lemma, augmenting $f$ along $p$ would give a flow of value $|f| + c_f(p) > |f|$, contradicting maximality.

$(2 \Rightarrow 3)$: Suppose $G_f$ contains no augmenting path. Then it contains no path at all from $s$ to $t$, because removing the cycles from such a path would leave a simple one. Let $S$ be the set of vertices reachable from $s$ in $G_f$, and $T = V \setminus S$. Then $s \in S$ and $t \notin S$, so $(S, T)$ is a cut. Take any $u \in S$ and $v \in T$. If $c_f(u, v)$ were positive, $(u, v)$ would be an edge of $G_f$ and $v$ would be reachable from $s$. So

$$c_f(u, v) = \big(c(u, v) - f(u, v)\big) + f(v, u) = 0$$

Both terms are non-negative, so both are 0: $f(u, v) = c(u, v)$, that is, every edge from $S$ to $T$ is saturated, and $f(v, u) = 0$, that is, every edge from $T$ to $S$ carries no flow. By the cut lemma:

$$|f| = f(S, T) = \sum_{u \in S} \sum_{v \in T} c(u, v) - 0 = c(S, T)$$

$(3 \Rightarrow 1)$: Every flow $f'$ satisfies $|f'| \leq c(S, T) = |f|$, so no flow has a larger value than $f$. $\square$

This theorem has a profound consequence: **the maximum flow through a network equals the minimum capacity of any cut separating source from sink**. Indeed, if $f$ is a maximum flow, condition 3 gives a cut with $c(S, T) = |f|$, and no cut has a smaller capacity, because every cut has capacity at least $|f|$. It also tells us that when the Ford-Fulkerson method terminates (no augmenting path exists), the flow is guaranteed to be maximum. As a bonus, the vertices reachable from the source in the final residual graph form the source side of a minimum cut, as the proof of $(2 \Rightarrow 3)$ shows.

### Termination and integrality

The theorem tells us that the Ford-Fulkerson method is correct _if_ it stops. Whether it stops depends on the capacities.

**Integer capacities.** Suppose every capacity is an integer. Then every flow value $f(u, v)$ stays an integer, by induction on the number of augmentations: initially all are 0; if they are integers, so is every residual capacity, so the bottleneck $c_f(p)$ is a positive integer, and pushing an integer amount keeps every flow value an integer. Each augmentation therefore increases $|f|$ by at least 1. On the other hand, $|f|$ is bounded: for the cut $(\{s\}, V \setminus \{s\})$ the inequality above gives $|f| \leq \sum_{v \in V} c(s, v)$, the total capacity of the edges leaving $s$. So the method stops after at most that many augmentations. More precisely, if $f^*$ is the flow it stops with, which is maximum by the theorem, it performs at most $|f^*|$ augmentations. This argument also proves the following.

**Theorem (Integrality).** If all capacities are integers, there is a maximum flow in which every $f(u, v)$ is an integer, and the Ford-Fulkerson method finds one, whichever augmenting paths it chooses.

Rational capacities can be multiplied by a common denominator to make them integers, so the method stops for them as well.

**Irrational capacities.** Here the argument fails, because the increments $c_f(p)$ can become smaller and smaller. In fact, there are small networks with irrational capacities on which an unlucky choice of augmenting paths makes the method run forever, with flow values that converge to a limit strictly below the maximum flow value. We do not construct such an example here; Zwick (1995) describes the smallest networks on which this can happen. The **Edmonds-Karp** variant, next, chooses its augmenting paths with BFS, and we will prove that it stops after at most $|V||E|$ augmentations, whatever the capacities. That also settles a question the consequence above took for granted: a maximum flow always exists, because Edmonds-Karp ends with a flow that has no augmenting path, which is maximum by the theorem.

## Edmonds-Karp algorithm

The Edmonds-Karp algorithm (1972) is a refinement of Ford-Fulkerson that uses **breadth-first search** (BFS, Chapter 12) to find augmenting paths. By always choosing a **shortest** augmenting path (fewest edges), it guarantees termination in $O(VE)$ augmenting path iterations, whatever the capacities, giving a total running time of $O(VE^2)$.

### Why shortest augmenting paths?

The key insight is that when we always augment along shortest paths, the distances in the residual graph never decrease over successive iterations. More precisely:

**Lemma (Monotone distances).** Let $\delta_f(s, v)$ denote the shortest-path distance (number of edges) from $s$ to $v$ in the residual graph $G_f$, or $\infty$ if $v$ is not reachable from $s$ in $G_f$. If Edmonds-Karp augments flow $f$ along a shortest augmenting path to obtain flow $f'$, then $\delta_{f'}(s, v) \geq \delta_f(s, v)$ for all $v \in V$.

Call an edge $(u, v)$ of an augmenting path $p$ **critical** if its residual capacity is the bottleneck, $c_f(u, v) = c_f(p)$. Every augmenting path has at least one critical edge, and augmenting along $p$ reduces the residual capacity of each critical edge to 0, so it disappears from the residual graph (it may come back later). This observation, combined with the monotonicity, yields:

**Theorem (Number of augmentations).** For any non-negative real capacities, the Edmonds-Karp algorithm performs at most $|V||E|$ augmentations.

> **Why do distances never decrease, and why does that bound the number of augmentations?**
>
> A note to the reader: you may skip these proofs on a first reading. The conclusion to keep is the theorem: at most $|V||E|$ augmentations, no matter how large or irrational the capacities are.
>
> We use two facts about shortest-path distances in a graph, which hold in particular for the distances that BFS computes in $G_f$. First, if $(x, y)$ is an edge, then $\delta_f(s, y) \leq \delta_f(s, x) + 1$, because a shortest path to $x$ followed by the edge $(x, y)$ is a path to $y$. Second, if $s = u_0, u_1, \ldots, u_k$ is a shortest path, then $\delta_f(s, u_i) = i$ for every $i$, because a part $u_0, \ldots, u_i$ of a shortest path that starts at $s$ is itself a shortest path (a shorter path to $u_i$ would give a shorter path to $u_k$).
>
> _Proof of the lemma._ Write $d(v) = \delta_f(s, v)$ for the distances before the augmentation. We show that every edge $(x, y)$ of $G_{f'}$ satisfies $d(y) \leq d(x) + 1$. There are two cases:
>
> - $(x, y)$ is also an edge of $G_f$. Then $d(y) \leq d(x) + 1$ by the first fact.
> - $(x, y)$ is not an edge of $G_f$: $c_f(x, y) = 0$ but $c_{f'}(x, y) > 0$. Augmenting along $p$ changes residual capacities only by pushes, and a push from $u$ to $v$ increases only $c_f(v, u)$. So $c_f(x, y)$ can increase only if $(y, x)$ is an edge of $p$. Since $p$ is a shortest path, the second fact gives $d(x) = d(y) + 1$, so $d(y) = d(x) - 1 \leq d(x) + 1$.
>
> Now let $v$ be reachable from $s$ in $G_{f'}$, and let $s = x_0, x_1, \ldots, x_k = v$ be a shortest path to it in $G_{f'}$, so $k = \delta_{f'}(s, v)$. Applying the inequality to each of its $k$ edges gives $d(v) \leq d(s) + k = k$, that is, $\delta_f(s, v) \leq \delta_{f'}(s, v)$. If $v$ is not reachable in $G_{f'}$, then $\delta_{f'}(s, v) = \infty$ and there is nothing to prove. $\square$
>
> _Proof of the theorem._ Suppose $(u, v)$ is critical when the algorithm augments a flow $f$ along a shortest path $p$. Since $(u, v)$ lies on $p$, the second fact gives $\delta_f(s, v) = \delta_f(s, u) + 1$. After the augmentation, $(u, v)$ is not in the residual graph. It can only come back when a later augmentation, of some flow $g$, pushes flow from $v$ to $u$, that is, when $(v, u)$ lies on a shortest augmenting path in $G_g$. Then $\delta_g(s, u) = \delta_g(s, v) + 1$, and by the lemma $\delta_g(s, v) \geq \delta_f(s, v)$. Together:
>
> $$\delta_g(s, u) = \delta_g(s, v) + 1 \geq \delta_f(s, v) + 1 = \delta_f(s, u) + 2$$
>
> By the lemma, distances do not decrease after that either, so each time $(u, v)$ is critical, the distance from $s$ to $u$ is at least 2 larger than the previous time. This distance is at least 0 the first time, and at most $|V| - 2$ every time: $v$ lies on a shortest path from $s$ to $t$, which is simple and so has at most $|V| - 1$ edges, hence $\delta(s, v) \leq |V| - 1$ and $\delta(s, u) = \delta(s, v) - 1 \leq |V| - 2$. Therefore $(u, v)$ is critical at most $(|V| - 2)/2 + 1 = |V|/2$ times. Every edge of a residual graph is an edge of $G$ or the reverse of one, so at most $2|E|$ different ordered pairs can ever be critical, and every augmentation has at least one critical edge. Hence the number of augmentations is at most $2|E| \cdot |V|/2 = |V||E|$. $\square$

Each augmentation costs one BFS, which takes $O(V + E) = O(E)$ time (we derive this in the complexity analysis below), so the total running time is $O(VE^2)$. For dense graphs ($E = \Theta(V^2)$) this is $O(V^5)$; for sparse graphs ($E = O(V)$) it is $O(V^3)$.

### Pseudocode

```
EdmondsKarp(G, s, t):
    Initialize f(u, v) = 0 for all u, v in V
    maxFlow = 0
    repeat:
        // BFS in residual graph to find shortest augmenting path
        parent = BFS(G_f, s, t)
        if t is not reachable: break

        // Find bottleneck capacity
        bottleneck = infinity
        v = t
        while v != s:
            u = parent[v]
            bottleneck = min(bottleneck, c_f(u, v))
            v = u

        // Augment flow along the path
        v = t
        while v != s:
            u = parent[v]
            push bottleneck units from u to v
            v = u

        maxFlow = maxFlow + bottleneck

    return maxFlow
```

### Trace through an example

Consider the following flow network (based on the classic CLRS example):

| Edge | Capacity |
|------|----------|
| s → v1 | 16 |
| s → v2 | 13 |
| v1 → v2 | 4 |
| v1 → v3 | 12 |
| v2 → v1 | 10 |
| v2 → v4 | 14 |
| v3 → v2 | 9 |
| v3 → t | 20 |
| v4 → v3 | 7 |
| v4 → t | 4 |

![The example flow network. The source s is on the left, v1 and v3 on the top row, v2 and v4 on the bottom row, and the sink t on the right. Edges and capacities: s → v1 16, s → v2 13, v1 → v2 4, v2 → v1 10, v1 → v3 12, v2 → v4 14, v3 → v2 9, v4 → v3 7, v3 → t 20, v4 → t 4. A dashed line separates the shaded source side S = {s, v1, v2, v4} of the minimum cut from the sink side T = {v3, t}. It crosses the edges v1 → v3, v4 → v3 and v4 → t, which leave S, and the edge v3 → v2, which enters S.](figures/ch15-example-network.svg)

The edges v1 → v2 and v2 → v1 are antiparallel. When several shortest paths exist, the one BFS returns depends on the order in which it scans the neighbors of each vertex; our implementation (below) scans them in the order in which the edges touching the vertex appear in the input, here the order of the table.

**Iteration 1.** The flow is zero, so $G_f$ is $G$ itself. BFS discovers v1 and v2 (distance 1), then v3 from v1 and v4 from v2 (distance 2), then t from v3 (distance 3). It finds the shortest path s → v1 → v3 → t (3 edges). Bottleneck = min(16, 12, 20) = 12. Push 12 units. Total flow = 12.

After augmentation, the residual capacities along the path have changed:

- s → v1: residual 4 (was 16, used 12); reverse edge v1 → s: residual 12
- v1 → v3: residual 0 (saturated, so it leaves the residual graph); reverse edge v3 → v1: residual 12
- v3 → t: residual 8 (was 20, used 12); reverse edge t → v3: residual 12

**Iteration 2.** BFS again discovers v1 and v2 at distance 1. From v1 it can no longer reach v3, and its other residual edges lead back to s and to v2, which are already discovered. From v2 it discovers v4 (distance 2), and from v4 both v3 and t (distance 3). It finds s → v2 → v4 → t (3 edges). Bottleneck = min(13, 14, 4) = 4. Push 4 units. Total flow = 16. Now v4 → t is saturated as well.

**Iteration 3.** BFS discovers v1 and v2 (distance 1), v4 (distance 2), v3 from v4 (distance 3), and t from v3 (distance 4). It finds s → v2 → v4 → v3 → t (4 edges). Bottleneck = min(9, 10, 7, 8) = 7, where 9 = 13 − 4 and 10 = 14 − 4 are the residual capacities that iteration 2 left on s → v2 and v2 → v4. Push 7 units. Total flow = 23.

**Iteration 4.** From s, BFS reaches v1 (residual 4) and v2 (residual 13 − 11 = 2), and from v2 it reaches v4 (residual 14 − 11 = 3). It cannot go further: v1 → v3, v4 → v3 and v4 → t are saturated, and v2 → v3 has residual capacity 0 too, since it is not an edge of $G$ and the edge v3 → v2 carries no flow. So no augmenting path exists in the residual graph. The **maximum flow is 23**.

The distance from s to t in the residual graph was 3, 3 and 4 in the three augmentations: it never decreased, as the monotone distances lemma requires. The algorithm needed 3 augmentations, far fewer than the bound $|V||E| = 6 \cdot 10 = 60$. The final flow on each edge is:

| Edge | Flow / capacity |
|------|-----------------|
| s → v1 | 12 / 16 |
| s → v2 | 11 / 13 |
| v1 → v2 | 0 / 4 |
| v1 → v3 | 12 / 12 |
| v2 → v1 | 0 / 10 |
| v2 → v4 | 11 / 14 |
| v3 → v2 | 0 / 9 |
| v3 → t | 19 / 20 |
| v4 → v3 | 7 / 7 |
| v4 → t | 4 / 4 |

The vertices that the last BFS reached give the minimum cut $S = \{s, v1, v2, v4\}$, $T = \{v3, t\}$, drawn as the dashed line in the figure. The cut edges and their capacities are:

| Cut edge | Capacity |
|----------|----------|
| v1 → v3 | 12 |
| v4 → v3 | 7 |
| v4 → t | 4 |
| **Total** | **23** |

Every edge from $S$ to $T$ is saturated, and the only edge from $T$ to $S$, v3 → v2, carries no flow, just as in the proof of the theorem. This confirms the max-flow min-cut theorem: the minimum cut capacity equals the maximum flow.

### TypeScript implementation

Our implementation uses a self-contained residual graph structure with efficient integer-keyed maps. Vertices of any type are supported — each vertex is assigned a unique integer ID, and edge capacities are stored in a compact map keyed by Cantor-paired vertex IDs.

The result type captures the max flow value, the per-edge flow assignment, and the min-cut:

```typescript
export interface FlowEdge<T> {
  from: T;
  to: T;
  capacity: number;
  flow: number;
}

export interface MaxFlowResult<T> {
  maxFlow: number;
  flowEdges: FlowEdge<T>[];
  minCut: Set<T>;
}
```

The residual graph stores a single number for every ordered pair of vertices joined by an edge in either direction: the residual capacity $c_f(u, v)$. It never stores the flow itself. As we saw when we defined a push, pushing $\Delta$ units from $u$ to $v$ decreases $c_f(u, v)$ by $\Delta$ and increases $c_f(v, u)$ by $\Delta$, and that is all `pushFlow` does. Antiparallel edges need no special treatment: the capacity of $(u, v)$ simply starts in $c_f(u, v)$ and that of $(v, u)$ in $c_f(v, u)$.

```typescript
class ResidualGraph<T> {
  /** adjacency list: vertex → vertices joined to it by an edge of G */
  private adj = new Map<T, Set<T>>();
  /** residual capacity c_f(u, v), keyed by the pair (u, v) */
  private cap = new Map<number, number>();
  /** original capacity c(u, v), keyed by the pair (u, v) */
  private origCap = new Map<number, number>();

  // ... vertex ids, key(from, to), addVertex and getNeighbors are omitted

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

  pushFlow(from: T, to: T, amount: number): void {
    const fwdKey = this.key(from, to);
    const revKey = this.key(to, from);
    this.cap.set(fwdKey, this.cap.get(fwdKey)! - amount);
    this.cap.set(revKey, this.cap.get(revKey)! + amount);
  }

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

  // ... getFlowEdges, described below
}
```

`addEdge` adds the capacities of parallel edges together, so the input may list the same edge more than once. `bfs` is the BFS of Chapter 12 restricted to edges with positive residual capacity, with a `head` index into an array as the queue. It stops as soon as it discovers the sink and returns the BFS parent of every vertex it discovered (the source maps to `null`). If the sink is among them, following the parents back from the sink gives a shortest augmenting path. If not, the search ran until the queue was empty, so the discovered vertices are exactly the vertices reachable from $s$ in $G_f$.

The core algorithm follows the Edmonds-Karp approach — BFS for augmenting paths, bottleneck computation, and flow augmentation:

```typescript
export function edmondsKarp<T>(
  edges: { from: T; to: T; capacity: number }[],
  source: T,
  sink: T,
): MaxFlowResult<T> {
  if (source === sink) {
    throw new Error('Source and sink must be different vertices');
  }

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
```

The residual graph internally maps each vertex to a sequential integer ID and uses Cantor pairing to compute a single numeric key for each edge: the pair of IDs $(a, b)$ gets the key $(a + b)(a + b + 1)/2 + b$, and different pairs get different keys. This ensures correct behavior even when vertices are objects (where `String()` would not produce unique keys).

When the loop ends, the last BFS has failed to reach the sink, so the vertices it discovered are exactly those reachable from the source in the final residual graph. They form the source side $S$ of a **minimum cut**, exactly as in the proof of the max-flow min-cut theorem, so `minCut` costs no extra search.

Finally, `getFlowEdges` recovers the flow on each original edge from the residual capacities. Since $c_f(u, v) = c(u, v) - f(u, v) + f(v, u)$, the difference $c(u, v) - c_f(u, v)$ is the net flow $f(u, v) - f(v, u)$ from $u$ to $v$, and the implementation reports its positive part, $\max(0, c(u, v) - c_f(u, v))$, as the flow on $(u, v)$. This is a valid flow of the same value: it has the same net flow between every pair of vertices, and $c_f(u, v) \geq 0$ keeps it within capacity. When the input lists parallel edges, their combined flow is shared out greedily, filling each edge up to its capacity in input order.

### Correctness

Edmonds-Karp is the Ford-Fulkerson method with a particular choice of augmenting path, so the results of the previous sections apply. Each pass of the loop augments the flow along a path of $G_f$ by its bottleneck capacity, so by the augmentation lemma the flow stays valid and `maxFlow` stays equal to its value. The loop ends after at most $|V||E|$ augmentations (theorem on the number of augmentations), and only when BFS finds no path from $s$ to $t$ in $G_f$. By the max-flow min-cut theorem, the flow is then maximum and `minCut` is the source side of a minimum cut.

### Complexity analysis

- **Time:** $O(VE^2)$ in the worst case. Building the residual graph takes $O(V + E)$ time. Each pass of the loop runs one BFS, which takes $O(V + E)$ time because the residual graph has $|V|$ vertices and at most $2|E|$ edges (as in Chapter 12, each `Map` and `Set` operation takes $O(1)$ expected time, Chapter 8, so this and the other time bounds of this chapter are expected bounds); finding the bottleneck and augmenting walk the path twice, in $O(V)$ time. There are at most $|V||E|$ augmentations, plus one final BFS that finds no path, so the loop takes $O(VE \cdot (V + E))$ time. Since every vertex lies on a path from $s$ to $t$, every vertex other than $s$ has an entering edge, so $|E| \geq |V| - 1$ and $O(V + E) = O(E)$, which gives $O(VE^2)$. Recovering the flows on the edges takes $O(E)$ more. This is an upper bound for the worst case; on many networks the algorithm needs far fewer augmentations than $|V||E|$, as in our example.

- **Space:** $O(V + E)$ for the residual graph, adjacency lists, and BFS data structures.

## Application: maximum bipartite matching

One of the most elegant applications of network flow is solving the **maximum bipartite matching** problem.

### The matching problem

A **bipartite graph** $G = (L \cup R, E)$ has two disjoint vertex sets $L$ (left) and $R$ (right), with edges only between $L$ and $R$. A **matching** is a subset $M \subseteq E$ such that no vertex appears in more than one edge of $M$. A **maximum matching** is a matching of largest possible size. A vertex is **matched** if it belongs to an edge of $M$, and a matching is **perfect** if every vertex is matched.

Bipartite matching models many real-world assignment problems:

- **Job assignment.** $L$ = workers, $R$ = jobs, edge $(w, j)$ means worker $w$ is qualified for job $j$. Maximum matching assigns the most workers to jobs.
- **Project assignment.** $L$ = students, $R$ = projects, each of which can be taken by one student, and edge $(x, p)$ means student $x$ is willing to do project $p$. Maximum matching gives projects to the most students.
- **Organ donation.** $L$ = donors, $R$ = patients, edge $(d, p)$ means the organ of donor $d$ is compatible with patient $p$. Maximum matching makes the largest number of transplants possible.

### Reduction to max flow

We reduce bipartite matching to max flow by constructing a flow network:

1. Add a **super-source** $s$ and a **super-sink** $t$.
2. For each left vertex $l \in L$, add edge $(s, l)$ with capacity 1.
3. For each right vertex $r \in R$, add edge $(r, t)$ with capacity 1.
4. For each bipartite edge $(l, r) \in E$, add edge $(l, r)$ with capacity 1.

For example, the bipartite graph with edges L1–R1, L1–R2, L2–R2, L2–R3 and L3–R3 becomes the following flow network, in which every edge has capacity 1 and is directed from left to right:

```
        ┌───▶ L1 ───▶ R1 ───┐
        │         ╲         ▼
    s ──┼───▶ L2 ───▶ R2 ─▶ t
        │         ╲         ▲
        └───▶ L3 ───▶ R3 ───┘
```

**Why it works.** Since all capacities are 1, any integer flow corresponds to a matching, and the other way round:

- **From a matching to a flow.** Given a matching $M$, send one unit along $s \to l \to r \to t$ for every edge $(l, r) \in M$. No two edges of $M$ share a vertex, so every edge of the network carries at most 1 unit, and conservation holds at every $l$ and $r$. The value of this flow is $|M|$.
- **From an integer flow to a matching.** Let $f$ be a flow in which every $f(u, v)$ is an integer, hence 0 or 1, and let $M$ be the set of edges $(l, r)$ that carry flow 1. The capacity-1 edge $(s, l)$ is the only edge entering a left vertex $l$, so $l$ receives at most 1 unit and, by conservation, at most one edge leaving $l$ carries flow: $l$ is matched to at most one right vertex. Likewise, the capacity-1 edge $(r, t)$ is the only edge leaving a right vertex $r$, so $r$ is matched to at most one left vertex. Thus $M$ is a matching. Its size is $|f|$, by the cut lemma applied to the cut $(\{s\} \cup L, R \cup \{t\})$: the only edges crossing it are the edges $(l, r)$, and they all go from the source side to the sink side.

By the **integrality theorem**, the network has a maximum flow that is integral, and Edmonds-Karp, being a Ford-Fulkerson method, finds one. That flow gives a matching whose size is the maximum flow value, and no matching is larger, since every matching gives a flow of the same value. Therefore the maximum flow value equals the maximum matching size, and the edges $(l, r)$ that carry flow 1 in an integral maximum flow form a maximum matching.

### TypeScript implementation

```typescript
export interface BipartiteMatchingResult<L, R> {
  size: number;
  matches: [L, R][];
}

/** Wrapper type for super-source/super-sink vertices in the flow network. */
type FlowVertex<L, R> =
  | { kind: 'source' }
  | { kind: 'sink' }
  | { kind: 'left'; value: L }
  | { kind: 'right'; value: R };

export function bipartiteMatching<L, R>(
  left: L[],
  right: R[],
  edges: [L, R][],
): BipartiteMatchingResult<L, R> {
  // Create tagged vertices for the flow network to avoid name collisions.
  const source: FlowVertex<L, R> = { kind: 'source' };
  const sink: FlowVertex<L, R> = { kind: 'sink' };

  // Map left and right vertices to their tagged representations.
  const leftVertices = new Map<L, FlowVertex<L, R>>();
  const rightVertices = new Map<R, FlowVertex<L, R>>();

  for (const l of left) {
    leftVertices.set(l, { kind: 'left', value: l });
  }
  for (const r of right) {
    rightVertices.set(r, { kind: 'right', value: r });
  }

  // Build the flow network edges.
  const flowEdges: {
    from: FlowVertex<L, R>;
    to: FlowVertex<L, R>;
    capacity: number;
  }[] = [];

  // Source → each left vertex (capacity 1).
  for (const lv of leftVertices.values()) {
    flowEdges.push({ from: source, to: lv, capacity: 1 });
  }

  // Each right vertex → sink (capacity 1).
  for (const rv of rightVertices.values()) {
    flowEdges.push({ from: rv, to: sink, capacity: 1 });
  }

  // Each bipartite edge: left → right (capacity 1).
  for (const [l, r] of edges) {
    const lv = leftVertices.get(l);
    const rv = rightVertices.get(r);
    if (lv && rv) {
      flowEdges.push({ from: lv, to: rv, capacity: 1 });
    }
  }

  // Run Edmonds-Karp on the flow network.
  const result = edmondsKarp(flowEdges, source, sink);

  // Extract the matching: edges from left to right with flow = 1.
  const matches: [L, R][] = [];
  for (const { from, to, flow } of result.flowEdges) {
    if (flow === 1 && from.kind === 'left' && to.kind === 'right') {
      matches.push([from.value, to.value]);
    }
  }

  return { size: result.maxFlow, matches };
}
```

The implementation uses tagged vertex objects (`{ kind: 'left', value: l }`) to prevent name collisions between left vertices, right vertices, the source, and the sink. Since our Edmonds-Karp implementation uses identity-based vertex comparison (via `Map`), these object vertices are compared by reference — exactly what we need. TypeScript infers the vertex type of `edmondsKarp` from `flowEdges` as `FlowVertex<L, R>`, so the test `from.kind === 'left'` narrows `from` to the left variant, and `from.value` has type `L`. An edge whose endpoints are not both listed in `left` and `right` is ignored.

### Complexity analysis

The flow network has $|L| + |R| + 2$ vertices and $|L| + |R| + |E|$ edges. The flow stays integral, and every augmenting path starts with an edge $(s, l)$, whose residual capacity is 0 or 1; so every bottleneck is exactly 1, and each augmentation adds 1 to the flow. The flow value is at most $\min(|L|, |R|)$, the smaller of the capacities of the cuts $(\{s\}, V \setminus \{s\})$ and $(V \setminus \{t\}, \{t\})$, so there are at most $\min(|L|, |R|)$ augmentations, far fewer than the general bound. Each one is found by a BFS in $O(|L| + |R| + |E|)$ time, and one more BFS finds that no augmenting path is left. Writing $V = |L| + |R|$ and $E$ for the number of bipartite edges, and using $\min(|L|, |R|) \leq V/2$:

- **Time:** $O(V \cdot (V + E))$. This is $O(V \cdot E)$ when no vertex is isolated, because then every vertex has an edge and $V \leq 2E$.
- **Space:** $O(V + E)$ for the flow network.

### Trace through an example

Consider assigning workers to jobs:

| Worker | Qualified for |
|--------|---------------|
| Alice  | Job 1, Job 2  |
| Bob    | Job 1          |
| Carol  | Job 2, Job 3  |

The bipartite graph has $L = \{\text{Alice}, \text{Bob}, \text{Carol}\}$ and $R = \{\text{Job 1}, \text{Job 2}, \text{Job 3}\}$. We pass its edges in the order of the table: Alice–Job 1, Alice–Job 2, Bob–Job 1, Carol–Job 2, Carol–Job 3.

**Iteration 1.** BFS finds s → Alice → Job 1 → t. Push 1 unit. Flow = 1.

**Iteration 2.** The edge s → Alice is now saturated, so BFS continues from Bob and Carol. From Bob it discovers Job 1, and from Carol it discovers Job 2 and Job 3. Job 1 → t is saturated, so from Job 1 BFS can only follow the reverse edge Job 1 → Alice (residual capacity 1); but from Job 2 it reaches t directly. It finds s → Carol → Job 2 → t (3 edges, the fewest possible; s → Carol → Job 3 → t would be just as short). Push 1 unit. Flow = 2.

**Iteration 3.** Alice and Carol are matched, and Bob is not. A greedy algorithm would stop here: Bob's only job, Job 1, is taken. But the residual graph still has an augmenting path, which BFS finds:

s → Bob → Job 1 → Alice → Job 2 → Carol → Job 3 → t

It uses two reverse edges: Job 1 → Alice cancels the flow on Alice → Job 1, and Job 2 → Carol cancels the flow on Carol → Job 2. Push 1 unit. Flow = 3.

This rerouting is the power of augmenting paths in matching: Bob takes Job 1 from Alice, Alice moves to Job 2 and takes it from Carol, and Carol moves to Job 3. A single augmentation reassigns two workers and adds one matched pair.

**Iteration 4.** All three edges leaving s are saturated, so BFS finds no augmenting path, and the algorithm stops.

**Result:** Maximum matching of size 3: {Bob → Job 1, Alice → Job 2, Carol → Job 3}.

Notice how the algorithm found a perfect matching even though a greedy approach (match Alice → Job 1 first) would have left Bob unmatched. The augmenting path through reverse edges enabled the rerouting.

## Beyond Edmonds-Karp

The Edmonds-Karp algorithm is a clean, practical choice for many applications, but faster max-flow algorithms exist:

| Algorithm | Time complexity | Notes |
|----------------------|----------------------|------------------------------------|
| Ford-Fulkerson (DFS) | $O(E \cdot \vert f^* \vert)$ | Integer capacities; $\vert f^* \vert$ = max flow value; not polynomial |
| Edmonds-Karp (BFS) | $O(VE^2)$ | Polynomial; simple to implement |
| Dinic's algorithm | $O(V^2 E)$ | Uses blocking flows; faster in practice |
| Push-relabel | $O(V^2 E)$ or $O(V^3)$ | No augmenting paths; local operations |
| Orlin's algorithm | $O(VE)$ | Of theoretical interest; complex |

For bipartite matching specifically, **Hopcroft-Karp** achieves $O(E \sqrt{V})$ by finding multiple augmenting paths simultaneously.

Edmonds-Karp and Dinic's algorithm are short, and they are the ones most often implemented by hand; general-purpose libraries more often use push-relabel. Dinic's algorithm is particularly effective on networks like the one of our bipartite matching reduction, in which every capacity is 1 and every vertex other than $s$ and $t$ has a single entering edge or a single leaving edge. There it runs in $O(E \sqrt{V})$ time, matching Hopcroft-Karp.

## Summary

In this chapter we studied network flow — a rich framework for maximizing throughput in capacity-constrained networks.

- A **flow network** is a directed graph with edge capacities, a source, and a sink. A **flow** assigns values to edges satisfying capacity and conservation constraints.
- The **Ford-Fulkerson method** finds maximum flow by iteratively discovering **augmenting paths** in the **residual graph** and pushing flow along them.
- The **max-flow min-cut theorem** proves that the maximum flow equals the minimum cut capacity — a deep duality result that connects a maximization problem over flows with a minimization problem over cuts.
- **Edmonds-Karp** uses BFS to find shortest augmenting paths, guaranteeing $O(VE^2)$ time. This polynomial bound makes it practical for moderately sized networks.
- **Maximum bipartite matching** reduces elegantly to max flow: add a super-source and super-sink with unit-capacity edges, and the max flow equals the maximum matching size. The integrality theorem ensures integer solutions.
- The min-cut computed as a by-product of max flow identifies the source-reachable vertices in the final residual graph — useful for applications like image segmentation and network reliability analysis.

Network flow is one of the most versatile tools in algorithm design. Many problems that seem unrelated — assignment, scheduling, connectivity, and partitioning — can be modeled as flow problems and solved efficiently with the algorithms in this chapter.

## Exercises

**Exercise 15.1.** Consider the following flow network with edges: s → A (capacity 5), s → B (capacity 3), A → t (capacity 4), A → C (capacity 2), B → C (capacity 5), C → t (capacity 6).

(a) Find the maximum flow by tracing Edmonds-Karp (BFS-based augmenting paths).
(b) Identify the minimum cut and verify that its capacity equals the max flow.
(c) What flow does each edge carry at the end of your trace? Is this the only maximum flow?

**Exercise 15.2.** Prove that for any flow $f$, the net flow into the sink, $\sum_{v \in V} f(v, t) - \sum_{v \in V} f(t, v)$, equals the value $|f|$. (Hint: sum the flow conservation constraints over all vertices except $s$ and $t$.)

**Exercise 15.3.** A company has 4 workers and 4 tasks. The qualification matrix is:

| | Task A | Task B | Task C | Task D |
|---|---|---|---|---|
| Worker 1 | Yes | Yes | | |
| Worker 2 | | Yes | Yes | |
| Worker 3 | Yes | | Yes | Yes |
| Worker 4 | | | | Yes |

(a) Model this as a bipartite matching problem and find the maximum matching.
(b) Is a perfect matching possible? If so, find one. If not, explain why.

**Exercise 15.4.** Suppose each edge $(u, v)$ has, besides its capacity $c(u, v)$, a **lower bound** $\ell(u, v)$ with $0 \leq \ell(u, v) \leq c(u, v)$, and a flow must satisfy $\ell(u, v) \leq f(u, v) \leq c(u, v)$ in place of the capacity constraint. Such a flow need not exist. Show how to decide whether one exists by computing a maximum flow in a standard flow network built from $G$. (Hint: introduce excess supply and demand at vertices based on the lower bounds, and connect them to a new source and a new sink; an edge from $t$ to $s$ with a large capacity lets the flow circulate.)

**Exercise 15.5.** A **vertex cover** of a graph is a set of vertices that contains at least one endpoint of every edge. König's theorem states that in a bipartite graph, the size of a maximum matching equals the size of a minimum vertex cover. Using the max-flow min-cut theorem applied to the bipartite matching reduction, prove König's theorem. (Hint: show how the minimum cut in the flow network corresponds to a minimum vertex cover in the bipartite graph.)
