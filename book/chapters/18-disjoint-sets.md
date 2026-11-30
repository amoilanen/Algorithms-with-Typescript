# Disjoint Sets

_In Chapter 14 we introduced the **Union-Find** data structure as a tool for Kruskal's minimum spanning tree algorithm. We showed the code and stated that, with path compression and union by rank, each operation runs in amortized near-constant time. In this chapter we give the data structure the thorough treatment it deserves: we motivate the problem, build up from naive solutions, add the two key optimizations one at a time, prove the $O(\log n)$ bound that the first of them guarantees on its own, state the remarkable $O(\alpha(n))$ amortized bound of the combined structure and explain where it comes from, and survey the wide range of problems where Union-Find is the right tool._

## The disjoint-set problem

Many algorithms need to maintain a collection of **disjoint sets** — a partition of elements into non-overlapping groups — and answer questions about which group an element belongs to. The **disjoint-set** (or **union-find**) abstract data type supports three operations:

- **makeSet(x)** — create a new set containing only $x$.
- **find(x)** — return the **representative** (canonical element) of the set containing $x$. As long as no union modifies that set, `find` returns the same representative for every element of it, so two elements are in the same set if and only if `find` returns the same representative for both. (After a union, the merged set may have a different representative.)
- **union(x, y)** — merge the set containing $x$ and the set containing $y$ into a single set.

The operations may be intermixed in any order, as long as each element is created by `makeSet` before it is used. We measure the cost of a whole sequence of operations in terms of two numbers: $n$, the number of `makeSet` operations (that is, the number of elements), and $m$, the total number of operations, `makeSet` included, so $m \geq n$. Each union that merges two different sets reduces the number of sets by one, so at most $n - 1$ unions in a sequence can change anything. Our goal is a data structure that processes the entire sequence as quickly as possible.

### Where disjoint sets arise

The disjoint-set problem appears in a surprising number of settings:

- **Kruskal's MST algorithm** (Chapter 14): determine whether adding an edge creates a cycle by checking if two vertices are already in the same component, and merge components when an edge is added.
- **Dynamic connectivity**: given a stream of edge insertions in an undirected graph, answer "Are vertices $u$ and $v$ connected?" after each insertion.
- **Image processing**: in connected-component labeling, pixels are grouped into regions by unioning adjacent pixels that satisfy a similarity criterion.
- **Equivalence classes**: in compilers, type unification during type inference is modeled as a union-find problem.
- **Percolation**: in physics simulations, determining whether a path exists from top to bottom of a grid is equivalent to checking whether some open cell in the top row and some open cell in the bottom row share a component.
- **Least common ancestors** (offline): Tarjan's offline LCA algorithm uses union-find to batch-process ancestor queries on a tree.
- **Network redundancy**: determining the number of connected components in a network, or detecting when a network becomes fully connected.

## Naive implementations

Before introducing the optimized structure, let us consider two naive approaches. Each is fast for one operation but slow for the other, and understanding their limitations motivates the optimizations.

### Array-based (quick-find)

Store an array `id[]` where `id[x]` is the representative of $x$'s set. Two elements are in the same set if and only if they have the same `id` value.

- **find(x)** — return `id[x]`. This is $O(1)$.
- **union(x, y)** — let $a$ = `id[x]` and $b$ = `id[y]`, read before the scan (the scan overwrites `id[x]` itself); then scan the entire array, changing every entry equal to $a$ to $b$. This is $\Theta(n)$.

A sequence of $n - 1$ union operations (enough to merge $n$ singletons into one set) costs $\Theta(n^2)$ time, because each of them scans all $n$ entries. For large $n$, this is too slow.

### Tree-based (quick-union, unoptimized)

Represent each set as a rooted tree using a `parent[]` array; the trees together form a **forest**. The representative of a set is the root of its tree: the element $r$ with `parent[r] = r`.

- **find(x)** — follow parent pointers from $x$ to the root. Time is $O(d + 1)$, where $d$ is the **depth** of $x$: the number of parent pointers between $x$ and the root, as in Chapter 9.
- **union(x, y)** — set `parent[find(x)] = find(y)`. This is $O(d_x + d_y + 1)$.

The problem is that trees can become arbitrarily deep. If we perform $n - 1$ unions in an unlucky order, always attaching the larger tree beneath the smaller one's root, the tree degenerates into a chain. For example, `union(0, 1)`, `union(1, 2)`, ..., `union(n-2, n-1)` makes each element the parent of the one before it, giving the chain $0 \to 1 \to \cdots \to n - 1$, where each arrow points from a node to its parent. The **height** of a tree is the largest depth of any of its nodes, so this chain has height $n - 1$. Each of these unions is cheap, because $i$ and $i + 1$ are both roots when `union(i, i+1)` runs, but afterwards `find(0)` follows $n - 1$ pointers. Since `find` does not change the tree, every further `find(0)` costs $\Theta(n)$ as well. A sequence that ends with $k \geq n$ such calls has $m = 2n - 1 + k < 3k$ operations and costs $\Theta(kn)$, which is $\Theta(mn)$.

We need two ideas to fix this: **union by rank** to keep trees shallow, and **path compression** to flatten them over time.

## Union by rank

The first optimization controls tree height by always attaching the **shorter** tree beneath the **taller** one during a union.

Each node $x$ has a **rank** — an upper bound on the height of the subtree rooted at $x$. Initially, every node has rank 0 (it is a leaf). We will prove that, as long as we use union by rank alone, the rank of a node is exactly the height of its subtree. Why not store the height itself, then? Because the second optimization, path compression, can make trees shallower, and finding out by how much would cost extra work. Ranks are never recomputed; they stay valid upper bounds. When we merge two trees:

- If the roots have different ranks, we attach the lower-rank root beneath the higher-rank root. The rank of the new root does not change.
- If the roots have equal rank $r$, we attach one beneath the other and increment the new root's rank to $r + 1$.

```
union(x, y):
    rootX = find(x)
    rootY = find(y)
    if rootX == rootY: return       // already same set
    if rank[rootX] < rank[rootY]:
        parent[rootX] = rootY
    else if rank[rootX] > rank[rootY]:
        parent[rootY] = rootX
    else:
        parent[rootY] = rootX
        rank[rootX] = rank[rootX] + 1
```

### Why union by rank helps

We show that every tree stays shallow in two steps: the rank of a root bounds the height of its tree, and a root of large rank must have many nodes below it.

**Lemma 18.1.** With union by rank and no path compression, the rank of every node equals the height of the subtree rooted at it.

_Proof._ By induction on the number of operations. `makeSet` creates a single-node tree, of height 0 and rank 0. A `find` without path compression changes nothing. Consider a `union` that links two different roots $r_x$ and $r_y$ of ranks $a$ and $b$, and suppose that $a \geq b$, so that $r_y$ becomes a child of $r_x$ (the case $a < b$ is symmetric). By the inductive hypothesis, the two trees had heights $a$ and $b$. The tree of $r_y$ now hangs one level below $r_x$, so the new height of $r_x$'s subtree is $\max(a, b + 1)$. If $a > b$, this is $a$, and `union` leaves the rank of $r_x$ at $a$. If $a = b$, this is $a + 1$, and `union` increments the rank of $r_x$ to $a + 1$. No other node's subtree or rank changes ($r_x$ is a root, so it has no ancestors whose subtrees could grow). $\square$

**Lemma 18.2.** With union by rank, a root of rank $r$ has at least $2^r$ nodes in its tree.

_Proof._ By induction on the number of operations. `makeSet` creates a root of rank 0 whose tree has $2^0 = 1$ node. A `find` changes no rank and does not move any node into a different tree. (Without path compression it changes nothing at all; we will check below that this remains true with path compression.) Consider a `union` that links two different roots $r_x$ and $r_y$ of ranks $a \geq b$ whose trees have $s_x$ and $s_y$ nodes, so that $r_y$ becomes a child of $r_x$. The node $r_y$ is no longer a root, so the lemma no longer says anything about it. If $a > b$, the rank of $r_x$ stays $a$ and its tree grows to $s_x + s_y > s_x \geq 2^a$ nodes. If $a = b$, the rank of $r_x$ becomes $a + 1$, and its tree has $s_x + s_y \geq 2^a + 2^a = 2^{a+1}$ nodes. $\square$

**Corollary 18.3.** With union by rank, every node has rank at most $\lfloor \log_2 n \rfloor$, where $n$ is the number of elements.

_Proof._ A root of rank $r$ has at least $2^r$ nodes in its tree by Lemma 18.2, and no tree can have more than $n$ nodes, so $2^r \leq n$, that is, $r \leq \log_2 n$. Since $r$ is an integer, $r \leq \lfloor \log_2 n \rfloor$. A node that is not a root received its rank while it was still a root, and `union` changes only the ranks of roots, so the bound holds for it too. $\square$

By Lemma 18.1 and Corollary 18.3, every tree has height at most $\lfloor \log_2 n \rfloor$. So `find(x)` follows at most $\lfloor \log_2 n \rfloor$ parent pointers and costs $O(\log n)$ in the worst case; `union` makes two `find` calls plus a constant amount of work, so it also costs $O(\log n)$; and `makeSet` costs $O(1)$. A sequence of $m$ operations therefore costs $O(m \log n)$, already a major improvement over the $\Theta(mn)$ of the unlucky quick-union sequence above.

The bound is tight. If $n = 2^k$ and we merge the singletons in pairs, then the resulting pairs in pairs, and so on, every union links two trees of equal rank, and we end with a single tree of height $k = \log_2 n$ (the trace later in this chapter does this for $n = 8$). Without path compression, every `find` on its deepest node then costs $\Theta(\log n)$.

## Path compression

The second optimization speeds up `find` by making every node on the find path point directly to the root:

```
find(x):
    root = x
    while parent[root] != root:
        root = parent[root]
    // Path compression: point every node on path directly to root
    while x != root:
        next = parent[x]
        parent[x] = root
        x = next
    return root
```

After `find(x)` completes, every node on the path from $x$ to the root, $x$ included, has the root as its immediate parent. Until a later `union` attaches this root below another root, a `find` on any of these nodes follows a single pointer.

Path compression is safe: it only changes the parent of a node to the root of the node's own tree. Every tree keeps the same nodes and the same root, so every `find` keeps returning the same representative.

For the same reason, path compression changes no rank and moves no node into a different tree, so Lemma 18.2 and Corollary 18.3 still hold when we combine it with union by rank. Lemma 18.1 becomes an inequality. Compression can only make subtrees shallower, and in the `union` step of its proof the new height is at most $\max(a, b + 1)$, which is at most the new rank. So with both optimizations the rank of a node is an upper bound on the height of its subtree, as its definition promised, every tree still has height at most $\lfloor \log_2 n \rfloor$, and a single `find` still costs $O(\log n)$ in the worst case.

Path compression alone, with arbitrary linking instead of union by rank, brings the amortized cost down to $O(\log n)$ per operation, even though a single `find` can then cost $\Theta(n)$ (Exercise 18.3). There are sequences of operations for which this bound is tight. We do not prove these facts: CLRS, Chapter 19, states the exact bound without proof, and the proof is in Tarjan and van Leeuwen (1984). The real power comes from combining both optimizations.

### A variant: path halving

An alternative to full path compression is **path halving**, where every other node on the find path is made to skip its parent and point to its grandparent:

```
find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]   // skip to grandparent
        x = parent[x]
    return x
```

Each iteration redirects $x$ to its grandparent and then moves $x$ there, so the nodes that get updated are $x$, its former grandparent, that node's former grandparent, and so on: every other node on the path. On the chain $0 \to 1 \to \cdots \to 8$, for example, `find(0)` makes 0 point to 2, 2 to 4, 4 to 6, and 6 to 8, which halves the length of the path from 0 to the root.

Combined with union by rank, path halving achieves the same asymptotic amortized bound as full path compression (Tarjan and van Leeuwen, 1984), and it requires only a single pass through the path (no second loop). In practice, both variants perform similarly.

## Combined complexity: the inverse Ackermann function

**Theorem 18.4.** With union by rank and path compression, any sequence of $m$ operations, $n$ of which are `makeSet`, runs in $O(m \cdot \alpha(n))$ time, where $\alpha$ is the **inverse Ackermann function** defined below.

This remarkable result was proved by Tarjan in 1975; Tarjan and van Leeuwen (1984) later extended the analysis to path halving and other variants. We state the theorem without proof: the proof is several pages of careful amortized analysis, beyond the scope of this book. A complete proof is in CLRS, Chapter 19. In the rest of this section we define $\alpha$, see how slowly it grows, and give the intuition behind the bound.

### What is the Ackermann function?

The **Ackermann function** $A(k, j)$ is defined for integers $k, j \geq 0$ recursively:

$$A(0, j) = j + 1$$
$$A(k, 0) = A(k - 1, 1) \quad \text{for } k \geq 1$$
$$A(k, j) = A(k - 1, A(k, j - 1)) \quad \text{for } k \geq 1, j \geq 1$$

This function grows extraordinarily fast. A few values:

| $k$ | $A(k, 1)$ |
|-----|-----------|
| 0 | 2 |
| 1 | 3 |
| 2 | 5 |
| 3 | 13 |
| 4 | 65533 |
| 5 | $2^{2^{2^{\cdots}}} - 3$ (a tower of 65536 twos) |

> **How are these values computed?** For each fixed $k$, the two recursive rules give a closed form for $A(k, j)$, which we prove by induction on $j$.
>
> - $k = 1$: $A(1, 0) = A(0, 1) = 2$ and $A(1, j) = A(0, A(1, j-1)) = A(1, j-1) + 1$, so $A(1, j) = j + 2$.
> - $k = 2$: $A(2, 0) = A(1, 1) = 3$ and $A(2, j) = A(1, A(2, j-1)) = A(2, j-1) + 2$, so $A(2, j) = 2j + 3$.
> - $k = 3$: $A(3, 0) = A(2, 1) = 5$ and $A(3, j) = 2A(3, j-1) + 3$. Adding 3 to both sides gives $A(3, j) + 3 = 2\,(A(3, j-1) + 3)$, and $A(3, 0) + 3 = 8 = 2^3$, so $A(3, j) = 2^{j+3} - 3$.
> - $k = 4$: $A(4, 0) = A(3, 1) = 13$ and $A(4, j) = 2^{A(4, j-1) + 3} - 3$, that is, $A(4, j) + 3 = 2^{A(4, j-1) + 3}$. Each step puts one more 2 at the base of a tower of exponents, and $A(4, 0) + 3 = 16 = 2^{2^2}$ is a tower of three 2s, so $A(4, j) + 3$ is a tower of $j + 3$ twos. In particular, $A(4, 1) = 2^{2^{2^2}} - 3 = 2^{16} - 3 = 65533$.
> - $k = 5$: $A(5, 0) = A(4, 1) = 65533$, so $A(5, 1) = A(4, A(5, 0)) = A(4, 65533)$, which is a tower of $65533 + 3 = 65536$ twos, minus 3.

Already $A(4, 2) = 2^{65536} - 3$, a number with 19,729 decimal digits, dwarfs the number of atoms in the observable universe ($\approx 10^{80}$), and $A(5, 1)$ is incomparably larger.

### The inverse Ackermann function

The **inverse Ackermann function** $\alpha(n)$ is defined as:

$$\alpha(n) = \min\{k : A(k, 1) \geq n\}$$

Since $A$ grows so fast, $\alpha$ grows inconceivably slowly:

- $\alpha(n) = 0$ for $n \leq 2$
- $\alpha(n) = 1$ for $n = 3$
- $\alpha(n) = 2$ for $4 \leq n \leq 5$
- $\alpha(n) = 3$ for $6 \leq n \leq 13$
- $\alpha(n) = 4$ for $14 \leq n \leq 65533$
- $\alpha(n) = 5$ for $65534 \leq n \leq A(5, 1)$

So $\alpha(n) \leq 4$ for $n \leq 65533$, and $\alpha(n) \leq 5$ for every $n$ that could arise in practice, or indeed in any computation on physical hardware. This is why we say union-find operations run in "effectively constant" amortized time.

Books differ slightly in how they define the Ackermann function. CLRS uses a variant $A_k(j)$ that grows even faster: $A_0(j) = j + 1$, and for $k \geq 1$, $A_k(j)$ is obtained by starting from $j$ and applying $A_{k-1}$ to it $j + 1$ times in a row. Its values $A_k(1)$ for $k = 0, 1, 2, 3$ are 2, 3, 7, and 2047, and $A_4(1)$ is far larger than $10^{80}$. With that variant, $\alpha(n) \leq 4$ for every practical $n$, which is the form usually quoted. Applying our third rule $j$ times and then the second shows that, for $k \geq 1$, $A(k, j)$ is obtained by starting from 1 and applying $A(k - 1, \cdot)$ to it, also $j + 1$ times. Both functions increase with $j$, so an induction on $k$ shows that $A_k(j) \geq A(k, j)$ for all $k \geq 0$ and $j \geq 1$: the CLRS version starts from $j \geq 1$ instead of 1 and applies a function that is, by the inductive hypothesis, at least as large. In particular $A_k(1) \geq A(k, 1)$, so the CLRS version of $\alpha$ is never larger than ours, and the bound proved there implies Theorem 18.4 as we stated it.

### Intuition for the amortized bound

The proof in CLRS uses the **potential method**, a technique of amortized analysis more powerful than the aggregate method we used for dynamic arrays in Chapter 7. We imagine that the data structure stores "prepaid" work, called its potential, which cheap operations build up and expensive operations spend. Here is the intuition:

1. **Union by rank** ensures that tree heights are at most $\lfloor \log_2 n \rfloor$ (Corollary 18.3), so the "starting point" for find costs is logarithmic.

2. **Path compression** does not change ranks, so the rank-based height bound still holds as a worst case. However, after a find operation, the compressed nodes have much shorter paths to the root. Ranks also strictly increase along every path toward a root: a union makes a root the child of a root of larger rank, or of equal rank that is then incremented, and compression only gives a node a new parent of even larger rank.

3. The key insight is that path compression "pays for itself." A find that traverses a long path is expensive, but it compresses that path, making all subsequent finds along it cheap. The total cost of $m$ operations is only $O(m \cdot \alpha(n))$, so the amortized cost per operation is $O(\alpha(n))$.

To formalize this, the proof gives each node a potential that depends on how much larger the rank of its parent is than its own rank, measured on the scale of the Ackermann function. Every find that compresses a path gives the nodes on it parents of larger rank, which lowers their potential; on a long path, this decrease pays for most of the walk, and what remains is $O(\alpha(n))$ per operation.

### Is this optimal?

Yes, in the worst case. Tarjan (1979) proved a matching lower bound for a broad class of pointer-based algorithms: for every $n$, there are sequences of $m = O(n)$ operations on $n$ elements that force any algorithm in that class to spend $\Omega(m \cdot \alpha(n))$ time. Fredman and Saks (1989) proved the same lower bound for every disjoint-set data structure in the **cell-probe model**, which counts only the memory cells, of $O(\log n)$ bits each, that a program reads and writes, and so also covers programs that use arrays and arithmetic freely. (Both results are stated with a variant of $\alpha$ that takes $m$ as a second argument; for $m = O(n)$ it is within a constant of $\alpha(n)$.) So no data structure can guarantee $O(1)$ amortized time per operation, and the union-find structure with path compression and union by rank is **asymptotically optimal**.

## Implementation

Our TypeScript implementation uses two `Map`s in place of the `parent` and `rank` arrays, so the elements can be values of any type `T`, not just the integers $0, 1, \ldots, n - 1$.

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

  get size(): number {
    return this.parent.size;
  }
}
```

`find` is the two-pass procedure from the section on path compression: the first loop walks up to the root, and the second points every node on the path at it. `union` is the union-by-rank procedure, applied to the two roots that `find` returns. The `!` after `this.parent.get(...)` and `this.rank.get(...)` tells TypeScript that the value is defined. This is safe because every element stored in `parent` has a parent and a rank, and the guard at the top of `find` rejects elements that were never added.

### Design decisions

**Generic type parameter.** The `UnionFind<T>` class works with any element type (numbers, strings, or objects), comparing elements the way `Map` compares keys: primitives such as numbers and strings by value, objects by reference, so two distinct objects with equal fields are different elements. This is more flexible than an array-based implementation that requires elements to be integer indices. The one value to avoid is `NaN`: `Map` treats `NaN` as equal to itself (Chapter 8), but the `!==` test in `find` does not, so `find(NaN)` would never terminate.

**Idempotent `makeSet`.** Calling `makeSet(x)` when `x` is already in a set is a no-op. This simplifies client code that may process elements from an unknown source.

**Unknown elements.** `find`, and therefore `union` and `connected`, throws an error for an element that was never passed to `makeSet`, instead of silently treating it as a new singleton.

**Return value of `union`.** The method returns `true` if a merge actually happened and `false` if the elements were already in the same set. Kruskal's algorithm can use it to test and merge in one call: an edge belongs to the MST exactly when `union` on its endpoints returns `true`.

**Component count.** The `componentCount` property tracks the number of disjoint sets, which is useful for dynamic connectivity queries ("How many connected components remain?").

### Complexity summary

| Operation | Worst case | Amortized |
|-----------|------------|-----------|
| `makeSet` | $O(1)$ | $O(1)$ |
| `find` | $O(\log n)$ | $O(\alpha(n))$ |
| `union` | $O(\log n)$ | $O(\alpha(n))$ |
| `connected` | $O(\log n)$ | $O(\alpha(n))$ |
| `componentCount`, `size` | $O(1)$ | $O(1)$ |

The worst-case column holds because every tree has height at most $\lfloor \log_2 n \rfloor$, even with path compression (see the section on path compression). The amortized column is Theorem 18.4: a sequence of $m$ operations, $n$ of them `makeSet`, costs $O(m \cdot \alpha(n))$ in total. Both columns count each `Map` operation as $O(1)$, which holds in expectation for the hash tables that JavaScript engines use (Chapter 8); an array-based implementation for the integers $0, \ldots, n - 1$ needs no such assumption.

Space: $O(n)$ for $n$ elements, one entry in each of the two maps per element.

## Trace through an example

Let us trace through a sequence of operations on integers $\{0, 1, 2, 3, 4, 5, 6, 7\}$. We show the parent array and rank array after each operation. An arrow $x \to y$ means `parent[x] = y`; a self-loop means $x$ is a root.

**After makeSet(0) through makeSet(7):**

```
parent: 0→0  1→1  2→2  3→3  4→4  5→5  6→6  7→7
rank:   0:0  1:0  2:0  3:0  4:0  5:0  6:0  7:0
components: 8
```

Every element is its own root with rank 0.

**union(0, 1):** Roots 0 and 1 both have rank 0, so attach 1 under 0. Increment rank of 0.

```
parent: 0→0  1→0  2→2  3→3  4→4  5→5  6→6  7→7
rank:   0:1  1:0  2:0  3:0  4:0  5:0  6:0  7:0
components: 7
```

**union(2, 3):** Attach 3 under 2. Increment rank of 2.

```
parent: 0→0  1→0  2→2  3→2  4→4  5→5  6→6  7→7
rank:   0:1  1:0  2:1  3:0  4:0  5:0  6:0  7:0
components: 6
```

**union(4, 5):** Attach 5 under 4. Increment rank of 4.

```
parent: 0→0  1→0  2→2  3→2  4→4  5→4  6→6  7→7
rank:   0:1  1:0  2:1  3:0  4:1  5:0  6:0  7:0
components: 5
```

**union(6, 7):** Attach 7 under 6. Increment rank of 6.

```
parent: 0→0  1→0  2→2  3→2  4→4  5→4  6→6  7→6
rank:   0:1  1:0  2:1  3:0  4:1  5:0  6:1  7:0
components: 4
```

**union(0, 2):** Roots 0 and 2 both have rank 1. Attach 2 under 0. Increment rank of 0.

```
parent: 0→0  1→0  2→0  3→2  4→4  5→4  6→6  7→6
rank:   0:2  1:0  2:1  3:0  4:1  5:0  6:1  7:0
components: 3
```

**union(4, 6):** Roots 4 and 6 both have rank 1. Attach 6 under 4. Increment rank of 4.

```
parent: 0→0  1→0  2→0  3→2  4→4  5→4  6→4  7→6
rank:   0:2  1:0  2:1  3:0  4:2  5:0  6:1  7:0
components: 2
```

**union(0, 4):** Roots 0 and 4 both have rank 2. Attach 4 under 0. Increment rank of 0.

```
parent: 0→0  1→0  2→0  3→2  4→0  5→4  6→4  7→6
rank:   0:3  1:0  2:1  3:0  4:2  5:0  6:1  7:0
components: 1
```

Drawn as a tree, with each node above its children, the single set now looks like this:

```
        0
  +-----+-----+
  |     |     |
  1     2     4
        |   +-+-+
        |   |   |
        3   5   6
                |
                7
```

Every union linked two roots of equal rank, as in the tightness example after Corollary 18.3: the root has rank 3, the tree has exactly $2^3 = 8$ nodes, and its height is 3 (node 7 is at depth 3). So Lemma 18.2 and Corollary 18.3 hold with equality here, and the rank of every node equals the height of its subtree, as Lemma 18.1 says.

**find(7):** Follow the path $7 \to 6 \to 4 \to 0$. The root is 0. Path compression sets `parent[7] = 0`, `parent[6] = 0`, and `parent[4] = 0` (4 was already pointing to 0).

```
parent: 0→0  1→0  2→0  3→2  4→0  5→4  6→0  7→0
rank:   (unchanged — path compression does not alter ranks)
```

After this find, the next call to `find(7)` completes in a single step. Node 4 keeps rank 2, although its subtree now contains only 4 and 5 and has height 1: after path compression, a rank is only an upper bound on the height.

**find(3):** Follow $3 \to 2 \to 0$. Path compression sets `parent[3] = 0`.

```
parent: 0→0  1→0  2→0  3→0  4→0  5→4  6→0  7→0
```

Now every node except 5 points directly to the root:

```
            0
  +---+---+-+-+---+---+
  |   |   |   |   |   |
  1   2   3   4   6   7
              |
              5
```

The tree is nearly flat, and future finds will be very fast.

## Applications

All of the applications below rely on one fact. Think of each call `union(u, v)` as adding the edge $\{u, v\}$ to an undirected graph whose vertices are the elements. Then, at every moment, the sets are exactly the connected components of this graph. Initially there are no edges, and every element is a component of its own, just as `makeSet` creates singletons. Adding the edge $\{u, v\}$ merges the components of $u$ and $v$ into one, or changes nothing if they are already the same component, which is exactly what `union(u, v)` does to the sets.

### Kruskal's minimum spanning tree

The most classic application of Union-Find is in Kruskal's algorithm (Chapter 14). The algorithm sorts edges by weight and processes them in order. For each edge $(u, v)$:

1. Call `find(u)` and `find(v)` to check if $u$ and $v$ are in the same component.
2. If not, call `union(u, v)` and add the edge to the MST.

Without Union-Find, cycle detection would require a traversal of the forest of edges chosen so far for each edge. That forest has fewer than $V$ edges, so each traversal costs $O(V)$, and all of them together cost $O(EV)$. With Union-Find, the $V$ `makeSet` calls and the $O(E)$ calls to `find` and `union` cost $O((V + E) \cdot \alpha(V))$ in total, which is effectively linear and, for a connected graph ($E \geq V - 1$), much less than the $O(E \log E)$ cost of sorting the edges.

### Dynamic connectivity

In the **dynamic connectivity** problem, we process a stream of edge insertions in an undirected graph and must answer connectivity queries: "Are vertices $u$ and $v$ connected?"

Union-Find handles this directly: when edge $(u, v)$ is inserted, call `union(u, v)`. To answer a connectivity query, call `connected(u, v)`. Each operation runs in amortized $O(\alpha(n))$ time.

Note that standard Union-Find only supports **incremental** connectivity — edges can be added but not removed. Supporting deletions as well requires considerably more sophisticated data structures, which are beyond the scope of this book. (Link-cut trees and Euler tour trees solve the special case in which the graph always remains a forest.)

### Connected components in an image

In image processing, **connected-component labeling** groups pixels into regions. Two adjacent pixels are in the same component if they share some property (e.g., similar color).

The standard **two-pass** labeling algorithm scans the image twice in raster order (left to right, top to bottom):

1. **First pass.** For each pixel, call `makeSet` for it. Then check its two neighbors that have already been scanned, the pixel above and the pixel to the left; for each of them that has a similar value, call `union` to merge the current pixel's set with the neighbor's set. Every pair of horizontally or vertically adjacent pixels is checked exactly once, when the later of the two is scanned.
2. **Second pass.** Label each pixel with `find(pixel)`. By the fact at the start of this section, each connected component corresponds to one disjoint set, so two pixels get the same label exactly when they lie in the same component.

For an image of $P$ pixels this is $P$ `makeSet` calls and $O(P)$ calls to `find` and `union`, so Union-Find makes the whole algorithm run in $O(P \cdot \alpha(P))$ time, nearly linear.

### Percolation

In a percolation simulation, we model a grid of cells where each cell is independently "open" with probability $p$ or "blocked" with probability $1 - p$. The question is: does an open path exist from the top row to the bottom row?

We model this with Union-Find:

1. Create a "virtual top" node connected to all open cells in the top row.
2. Create a "virtual bottom" node connected to all open cells in the bottom row.
3. For each open cell, union it with its open neighbors.
4. The system percolates if `connected(virtualTop, virtualBottom)`.

This allows efficient simulation of percolation for many values of $p$, enabling Monte Carlo estimation of the **percolation threshold**: the critical probability $p^*$ such that, on large grids, percolation is very likely when $p > p^*$ and very unlikely when $p < p^*$.

## Union by rank vs. union by size

An alternative to union by rank is **union by size**, which attaches the tree with fewer nodes beneath the tree with more nodes. Both strategies keep every tree's height at most $\lfloor \log_2 n \rfloor$ without path compression (for union by size, see Exercise 18.2) and achieve $O(\alpha(n))$ amortized time with path compression. The choice between them is largely a matter of taste:

- **Union by rank** stores smaller numbers: a rank never exceeds $\lfloor \log_2 n \rfloor$ (Corollary 18.3), so it fits in a single byte for any realistic $n$, while a size can be as large as $n$. In both strategies, only the value stored at a root is ever used or changed, and path compression does not affect it.
- **Union by size** provides additional information: after the union, the root's size equals the total number of elements in the merged set. This is useful when you need to know component sizes.

Our implementation uses union by rank, following the approach in CLRS.

## Summary

The **disjoint-set** (Union-Find) data structure maintains a partition of elements into disjoint sets, supporting `makeSet`, `find`, and `union` operations. Each of the naive implementations, quick-find and unoptimized quick-union, has an operation that takes $\Theta(n)$ time in the worst case.

**Union by rank** keeps trees shallow by always attaching the shorter tree beneath the taller one, guaranteeing a maximum height of $\lfloor \log_2 n \rfloor$, because a root of rank $r$ has at least $2^r$ nodes in its tree.

**Path compression** flattens trees during `find` operations by pointing every traversed node directly at the root, making subsequent finds faster.

Together, union by rank and path compression achieve $O(\alpha(n))$ amortized time per operation, where $\alpha$ is the inverse Ackermann function, a function so slow-growing that $\alpha(n) \leq 5$ for any practically conceivable input size ($\leq 4$ with the variant used in CLRS). We stated this bound with a reference to its proof rather than proving it. The bound is **optimal**: no disjoint-set data structure can guarantee a better amortized bound in the worst case.

Union-Find is a fundamental building block in algorithm design. Its primary application is **Kruskal's MST algorithm** (Chapter 14), where it provides efficient cycle detection. It also appears in dynamic connectivity, image processing, percolation, type unification in compilers, and many other settings. In Chapter 22, the 2-approximation for metric TSP starts from a minimum spanning tree, which Kruskal's algorithm, and hence Union-Find, can compute (our implementation there uses Prim's algorithm).

## Exercises

**Exercise 18.1.** Starting from eight singleton sets $\{0\}, \{1\}, \ldots, \{7\}$, perform the following operations using union by rank and path compression, breaking ties as our `union` does (when the ranks are equal, the root of $y$'s tree goes under the root of $x$'s tree). Draw the forest after each operation and show how path compression modifies the tree structure.

```
union(0, 1), union(2, 3), union(0, 2),
union(4, 5), union(6, 7), union(4, 6),
union(0, 4), find(7), find(3), find(5)
```

**Exercise 18.2.** In **union by size**, every root stores the number of nodes in its tree, and `union` attaches the root of the smaller tree beneath the root of the larger one (breaking ties arbitrarily). Prove that, without path compression, every node has depth at most $\lfloor \log_2 n \rfloor$, so `find` costs $O(\log n)$. (_Hint: follow a fixed node $x$. Its depth grows only when the root of its tree is attached beneath another root. Show that each time this happens, the tree containing $x$ at least doubles in size._)

**Exercise 18.3.** Consider implementing union-find with path compression but **without** union by rank: `union(x, y)` always attaches the root of $y$'s tree under the root of $x$'s tree, regardless of tree heights.

(a) Give a sequence of $n - 1$ unions on $n$ singletons that costs $O(n)$ in total and after which a single `find` costs $\Theta(n)$.

(b) Draw the tree after that `find`. What do $n$ further `find` calls on elements of this set cost in total?

(c) Explain why (a) does not contradict the $O(\log n)$ amortized bound for path compression alone stated in this chapter, and why (b) does not show that the amortized cost is $O(1)$.

**Exercise 18.4.** Describe how to use Union-Find to detect whether an undirected graph has a cycle. Process the edges one by one; what condition indicates a cycle? Analyze the time complexity.

**Exercise 18.5.** A social network has $n$ users. Friendships arrive as a stream of pairs $(a, b)$. You want to determine the **exact moment** when all users become connected (directly or transitively). Describe an algorithm using Union-Find and analyze its complexity.

(_Hint: maintain a component count and check when it reaches 1._)
