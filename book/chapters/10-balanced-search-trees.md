# Balanced Search Trees

_In Chapter 9 we built a binary search tree that provides $O(h)$ operations — fast when balanced, but potentially $O(n)$ when degenerate. Inserting $n$ keys in sorted order produces a tree that is indistinguishable from a linked list. Balanced search trees solve this problem by restructuring the tree after every insert and delete, guaranteeing that the height remains $O(\log n)$ regardless of the input order. In this chapter we study two classic self-balancing trees: **AVL trees**, which enforce a strict balance factor constraint, and **red-black trees**, which use node coloring to maintain a looser but equally effective bound. We close with **B-trees**, the many-way balanced trees used for data stored on disk._

## The problem with unbalanced BSTs

Recall from Chapter 9 that every BST operation follows a single root-to-leaf path, giving $O(h)$ time. For a balanced tree of $n$ nodes, $h = O(\log n)$, so all operations are logarithmic. But the height depends entirely on the insertion order.

Consider inserting the values 1, 2, 3, 4, 5 in order:

```
1
 \
  2
   \
    3
     \
      4
       \
        5
```

The tree has height 4 (one less than $n$), and every operation degrades to $O(n)$. Even if the average-case height for random insertions is $O(\log n)$, we cannot rely on the input being random — an adversary, a sorted file, or even a partially ordered stream can produce the worst case.

We need a tree that **automatically rebalances** after modifications. The key tool is the **rotation** — a local restructuring operation that changes the shape of a subtree without altering the in-order sequence of elements.

## Rotations

A rotation rearranges a parent-child pair while preserving the BST property. There are two kinds:

**Right rotation** around node $y$:

```
      y            x
     / \          / \
    x   C  →    A   y
   / \              / \
  A   B            B   C
```

Here $A$, $B$, and $C$ stand for whole subtrees, any of which may be empty. Node $x$ (the left child of $y$) becomes the new root of the subtree. The subtree $B$, which was $x$'s right child, becomes $y$'s left child. Both trees have the same inorder sequence: the values of $A$, then $x$, then the values of $B$, then $y$, then the values of $C$. So the rotation keeps the values in sorted order: $A < x < B < y < C$ before and after.

**Left rotation** around node $x$:

```
    x              y
   / \            / \
  A   y    →    x   C
     / \       / \
    B   C     A   B
```

This is the mirror image: $y$ (the right child of $x$) becomes the new root of the subtree.

Both rotations run in $O(1)$ time — they only reassign a constant number of pointers. The critical insight is that rotations change the height of a subtree while keeping the sorted order intact. A right rotation moves $x$ and the subtree $A$ one level up, moves $y$ and $C$ one level down, and leaves $B$ at the same depth; a left rotation does the opposite. So if $A$ is taller than both $B$ and $C$, a right rotation reduces the height of the subtree by one, and a left rotation does the same when $C$ is taller than both $A$ and $B$. This is how balanced trees reduce height after an insertion or deletion disturbs the balance. We show the code for rotations in the next section, once AVL nodes have given us all the fields a rotation must update.

**Distinct values.** Like the BST of Chapter 9, the trees in this chapter store each value at most once: inserting a value that is already present returns `false` and leaves the tree unchanged. Rotations rely on this. A rotation preserves the inorder sequence, and for a tree with distinct values, an increasing inorder sequence is exactly the BST property. With repeated values this would fail: if $x$ and its right child $y$ held equal values, a left rotation around $x$ would put $x$ into the *left* subtree of an equal value, which the BST property of Chapter 9 forbids.

## AVL trees

The **AVL tree** (named after its inventors Adelson-Velsky and Landis, 1962) is the oldest self-balancing BST. It maintains the following invariant:

> **AVL property:** For every node, the heights of its left and right subtrees differ by at most 1.

The **balance factor** of a node is $\text{height}(\text{left}) - \text{height}(\text{right})$, where, as in Chapter 9, height counts edges and an empty subtree has height $-1$. The AVL property requires that the balance factor of every node is $-1$, $0$, or $+1$.

### Height bound

The AVL property only compares the two subtrees of each node, yet it bounds the height of the whole tree. To see why, we ask the opposite question: what is the **fewest** number of nodes an AVL tree of height $h$ can have? Call this number $N(h)$. A tree of height 0 is a single node, and a tree of height 1 needs a root and at least one child, so $N(0) = 1$ and $N(1) = 2$.

Now let $h \geq 2$. The root of an AVL tree of height $h$ has one subtree of height $h - 1$ (otherwise the tree would be shorter), and by the AVL property the other subtree has height $h - 1$ or $h - 2$. Both subtrees are AVL trees, so the first has at least $N(h-1)$ nodes and the second at least $N(h-2)$. (An AVL tree of height $h - 1$ contains an AVL subtree of height $h - 2$, so $N(h-1) > N(h-2)$, and $N(h-2)$ is a lower bound in both cases.) Conversely, a root with a smallest AVL tree of height $h - 1$ on one side and a smallest AVL tree of height $h - 2$ on the other is an AVL tree of height $h$ with exactly $1 + N(h-1) + N(h-2)$ nodes. Therefore

$$N(0) = 1, \quad N(1) = 2, \quad N(h) = 1 + N(h-1) + N(h-2) \quad \text{for } h \geq 2.$$

The first values are 1, 2, 4, 7, 12, 20, 33, 54. Adding 1 to both sides of the recurrence gives $N(h) + 1 = \bigl(N(h-1) + 1\bigr) + \bigl(N(h-2) + 1\bigr)$, so the numbers $N(h) + 1$, which are 2, 3, 5, 8, 13, 21, 34, 55, follow the recurrence of the Fibonacci numbers $F(0) = 0$, $F(1) = 1$, $F(k) = F(k-1) + F(k-2)$ that we met in Chapter 3. They also start like $F(3) = 2$ and $F(4) = 3$, so $N(h) = F(h+3) - 1$ for all $h$, and the smallest AVL trees are called **Fibonacci trees**.

Fibonacci numbers grow exponentially, as powers of the **golden ratio** $\phi = (1 + \sqrt{5})/2 \approx 1.618$, the positive solution of $\phi^2 = \phi + 1$. We only need a lower bound: $N(h) + 1 \geq \phi^{h+1}$ for every $h \geq 0$. We prove it by induction on $h$. For $h = 0$ and $h = 1$, we have $N(0) + 1 = 2 \geq \phi$ and $N(1) + 1 = 3 \geq \phi^2 \approx 2.618$. For $h \geq 2$, the induction hypothesis for $h - 1$ and $h - 2$ gives

$$N(h) + 1 = \bigl(N(h-1) + 1\bigr) + \bigl(N(h-2) + 1\bigr) \geq \phi^{h} + \phi^{h-1} = \phi^{h-1}(\phi + 1) = \phi^{h-1} \cdot \phi^2 = \phi^{h+1}.$$

An AVL tree with $n$ nodes and height $h$ has $n \geq N(h)$ nodes, so $n + 1 \geq \phi^{h+1}$. Taking logarithms to base $\phi$, and converting to base 2 with $\log_\phi x = \log_2 x / \log_2 \phi$ and $1/\log_2 \phi = 1.4404\ldots$:

$$h \leq \log_\phi(n + 1) - 1 = \frac{\log_2(n + 1)}{\log_2 \phi} - 1 < 1.4405 \log_2(n + 1).$$

Every binary tree with $n$ nodes has height at least $\lfloor \log_2 n \rfloor$ (Chapter 9), so an AVL tree is at most about 44% taller than the shortest possible tree, and all operations that follow a root-to-leaf path take $O(\log n)$ time. For example, an AVL tree with a million nodes has height at most 27, while the shortest binary tree with a million nodes has height 19. Exercise 10.2 derives a slightly sharper bound from an exact formula for $F(k)$.

### Node structure

Each AVL node stores its height explicitly, which makes computing balance factors a constant-time operation. Apart from the `height` field, nodes and the tree class (with its fields `root`, `count`, and `compare`) are the same as in the BST of Chapter 9:

```typescript
export class AVLNode<T> {
  public left: AVLNode<T> | null = null;
  public right: AVLNode<T> | null = null;
  public parent: AVLNode<T> | null = null;
  public height = 0;

  constructor(public value: T) {}
}
```

Helper functions for height and balance factor:

```typescript
private h(node: AVLNode<T> | null): number {
  return node === null ? -1 : node.height;
}

private balanceFactor(node: AVLNode<T>): number {
  return this.h(node.left) - this.h(node.right);
}

private updateHeight(node: AVLNode<T>): void {
  node.height = 1 + Math.max(this.h(node.left), this.h(node.right));
}
```

A new node is a leaf and starts with height 0. `updateHeight` computes a node's height from the stored heights of its children, so after any change to the tree we must call it on every node whose subtree changed, children before parents.

With these helpers we can write the rotations. Here is the right rotation around `y` from the diagram above; `rotateLeft` is its mirror image:

```typescript
private rotateRight(y: AVLNode<T>): AVLNode<T> {
  const x = y.left!;
  const B = x.right;

  // Perform rotation
  x.right = y;
  y.left = B;

  // Update parents
  x.parent = y.parent;
  y.parent = x;
  if (B !== null) B.parent = y;

  // Update parent's child pointer
  if (x.parent === null) {
    this.root = x;
  } else if (x.parent.left === y) {
    x.parent.left = x;
  } else {
    x.parent.right = x;
  }

  // Update heights (y first, then x, since x is now y's parent)
  this.updateHeight(y);
  this.updateHeight(x);

  return x;
}
```

Besides the two child pointers, a rotation must fix three parent pointers (of $x$, $y$, and the root of $B$) and the child pointer of $y$'s former parent, or `root` if $y$ was the root. Inside the rotated subtree only $x$ and $y$ get new children, so only their heights need to be recomputed; the heights of the ancestors are updated by the walk up the tree that we describe next.

### Insertion

Insertion in an AVL tree starts with the BST insertion of Chapter 9: `insert` runs the same loop to attach the new leaf (or returns `false` if the value is already present) and then calls `rebalanceUp(newNode.parent)`, which walks back up the tree from the new node's parent to the root, updating the height and checking and fixing the balance factor at each ancestor.

Only the ancestors of the new leaf get a changed subtree, and the height of each of their subtrees grows by at most 1. So a balance factor changes by at most 1, and a node that violates the AVL property after the insertion has balance factor $+2$ or $-2$. The walk goes bottom-up, so when it reaches such a node $z$, both subtrees of $z$ already satisfy the AVL property and have correct stored heights. There are four cases, each resolved by one or two rotations:

**Case 1: Left-Left (balance factor = +2, left child's balance factor $\geq 0$).**
The left subtree is too tall, and the imbalance is on the left side of the left child. A single right rotation fixes it. (After an insertion, the left child's balance factor here is always $+1$. It cannot be $0$: $z$ became unbalanced because the height of its left child grew, and if the left child's two subtrees now had equal heights, then, since only one of them grew, its own height would not have grown. The value $0$ can occur after a deletion, which we discuss later.)

```
        z (+2)            y
       / \               / \
    y (+1)  D    →      x   z
     / \               / \ / \
    x   C             A  B C  D
   / \
  A   B
```

**Case 2: Right-Right (balance factor = -2, right child's balance factor $\leq 0$).**
The mirror of Case 1. A single left rotation fixes it.

**Case 3: Left-Right (balance factor = +2, left child's balance factor = -1).**
The left subtree is too tall, but the imbalance is on the *right* side of the left child. A single rotation would not fix it — we need a **double rotation**: first left-rotate the left child, then right-rotate the node:

```
      z (+2)          z (+2)          x
     / \             / \             / \
  y (-1)  D   →    x   D    →     y   z
   / \             / \            / \ / \
  A   x           y   C         A  B C  D
     / \         / \
    B   C       A   B
```

**Case 4: Right-Left (balance factor = -2, right child's balance factor = +1).**
The mirror of Case 3: right-rotate the right child, then left-rotate the node.

**Why the rotations restore balance.** We check the heights in Cases 1 and 3; Cases 2 and 4 are their mirror images. In both cases, let $k$ be the height of $D$. Since $z$ has balance factor $+2$, its left child $y$ has height $k + 2$.

- **Case 1.** The balance factor of $y$ is $+1$ or $0$, so $x$ has height $k + 1$ and $C$ has height $k$ or $k + 1$. After the rotation, $z$ has the subtrees $C$ and $D$, so it has balance factor $0$ or $+1$ and height $k + 1$ or $k + 2$. Its sibling $x$ has height $k + 1$, so $y$, the new root of the subtree, has balance factor $0$ or $-1$.
- **Case 3.** The balance factor of $y$ is $-1$, so $A$ has height $k$ and $x$ has height $k + 1$, which means that $B$ and $C$ have height $k$ or $k - 1$ (at least one of them $k$). After the double rotation, $y$ has the subtrees $A$ and $B$ and $z$ has the subtrees $C$ and $D$. Each of them has height $k + 1$ and a balance factor between $-1$ and $+1$, and $x$, with two subtrees of height $k + 1$, has balance factor $0$.

The subtrees $A$, $B$, $C$, and $D$ are not changed, so every node in the rotated subtree satisfies the AVL property again.

After an insertion, the rotation does more: it returns the subtree to the height it had before the insertion. In Case 1 the balance factor of $y$ is $+1$ (as explained above), so the new subtree has height $k + 2$. Before the insertion, $y$ was one level shorter, with height $k + 1$, and $z$ had height $k + 2$. In Case 3 the new subtree also has height $k + 2$, for the same reason. So no ancestor above the rotated subtree sees any change of height, and no further rotation is needed: **an insertion rotates at most once**, with a single or a double rotation, which is at most two rotations in total. (The code still walks all the way to the root, which costs only $O(1)$ per ancestor.)

The rebalance procedure:

```typescript
private rebalance(node: AVLNode<T>): AVLNode<T> {
  this.updateHeight(node);
  const bf = this.balanceFactor(node);

  if (bf > 1) {
    // Left-heavy
    if (this.balanceFactor(node.left!) < 0) {
      // Left-Right case: first rotate the left child left
      this.rotateLeft(node.left!);
    }
    // Left-Left case (or Left-Right reduced to Left-Left)
    return this.rotateRight(node);
  }

  if (bf < -1) {
    // Right-heavy
    if (this.balanceFactor(node.right!) > 0) {
      // Right-Left case: first rotate the right child right
      this.rotateRight(node.right!);
    }
    // Right-Right case (or Right-Left reduced to Right-Right)
    return this.rotateLeft(node);
  }

  return node;
}
```

After insertion, we walk up from the new node's parent to the root, calling `rebalance` at each ancestor:

```typescript
private rebalanceUp(node: AVLNode<T> | null): void {
  let current = node;
  while (current !== null) {
    const parent = current.parent; // save before possible rotation
    this.rebalance(current);
    current = parent;
  }
}
```

A rotation at `current` moves `current` one level down, so `current.parent` afterwards is the new root of the rotated subtree. The loop therefore saves the parent first: that node is still the parent of the rotated subtree, and it is the next node whose height must be updated.

### Tracing AVL insertions

Let us insert 1, 2, 3, 4, 5 — the sequence that degenerates a plain BST into a linked list.

**Insert 1:** Single node, height 0.

```
  1
```

**Insert 2:** Standard BST insert to the right. Balance factors are all valid.

```
  1
   \
    2
```

**Insert 3:** Insert to the right of 2. Now node 1 has balance factor $-2$ (Right-Right case). Left-rotate around 1:

```
  1 (-2)          2
   \             / \
    2    →      1   3
     \
      3
```

**Insert 4:** Insert to the right of 3. Balance factors are valid (root 2 has balance factor $-1$).

```
    2
   / \
  1   3
       \
        4
```

**Insert 5:** Insert to the right of 4. Now node 3 has balance factor $-2$ (Right-Right case). Left-rotate around 3:

```
    2                2
   / \              / \
  1   3 (-2)  →   1   4
       \              / \
        4            3   5
```

After 5 insertions, the tree has height 2 — the minimum possible. A plain BST would have height 4. Sorted input always makes the right side too tall, so this trace used only Case 2 (Right-Right). The deletion trace below includes Case 3, and Exercise 10.1 leads to Cases 1 and 4.

### Deletion

Deletion in an AVL tree uses the same three-case BST deletion algorithm from Chapter 9, with the same `transplant` helper, followed by a rebalance walk from the lowest node whose subtree changed up to the root. That node, `rebalanceStart`, depends on the case:

- **Cases 1 and 2** (the node has at most one child): the parent of the removed node, which gets a new child.
- **Case 3a** (the successor is the node's right child): the successor itself, which gets the node's left subtree.
- **Case 3b** (the successor lies deeper): the successor's former parent, whose left child, the successor, is replaced by the successor's right subtree. That node now lies in the successor's right subtree, so the walk passes through the successor on its way up.

```typescript
private deleteNode(node: AVLNode<T>): void {
  let rebalanceStart: AVLNode<T> | null;

  if (node.left === null) {
    // Cases 1 and 2a: no left child, replace with right child (maybe null)
    rebalanceStart = node.parent;
    this.transplant(node, node.right);
  } else if (node.right === null) {
    // Case 2b: no right child, replace with left child
    rebalanceStart = node.parent;
    this.transplant(node, node.left);
  } else {
    // Case 3: two children, replace with in-order successor
    const successor = this.minNode(node.right)!;
    if (successor.parent !== node) {
      // Case 3b: successor lies deeper, detach it first
      rebalanceStart = successor.parent;
      this.transplant(successor, successor.right);
      successor.right = node.right;
      successor.right.parent = successor;
    } else {
      // Case 3a: successor is the node's right child
      rebalanceStart = successor;
    }
    this.transplant(node, successor);
    successor.left = node.left;
    successor.left.parent = successor;
  }

  this.rebalanceUp(rebalanceStart);
}
```

Every node whose subtree changed lies on the path from `rebalanceStart` to the root, and the height of each of its subtrees decreased by at most 1. So, as after an insertion, an unbalanced node has balance factor $+2$ or $-2$, and the same four cases apply, with two differences.

First, the child on the taller side may now have balance factor $0$. In Case 1 this means that $x$ and $C$ both have height $k + 1$. A single rotation still works, as the height check above shows (it covered the balance factor $0$): $z$ ends with balance factor $+1$ and $y$ with $-1$. A double rotation would not always work here: in the notation of Case 3, $A$ would have height $k + 1$, and if $B$ had height $k - 1$, $y$ would end up with balance factor $+2$. This is why `rebalance` tests `balanceFactor(node.left!) < 0` rather than `<= 0` before choosing the Left-Right case, and symmetrically on the right.

Second, a rotation after a deletion may leave the subtree one level shorter than it was before the deletion. In Case 1 with $y$'s balance factor $+1$, for instance, $z$ had height $k + 3$ before the deletion shortened $D$ to height $k$, but the rotated subtree has height $k + 2$. Then the next ancestor may become unbalanced and need a rotation of its own, and so on up to the root. This really happens. If every node of a Fibonacci tree of height $h$ has its taller subtree on the right, deleting the minimum causes rotations at $\lfloor h/2 \rfloor$ different ancestors. So, unlike insertion, a deletion may need $\Theta(\log n)$ rotations.

### Tracing AVL deletions

Let us delete 1 and then 5 from the tree built by the insertion trace.

**Delete 1:** Node 1 is a leaf (Case 1 of the BST deletion), so it is simply removed, and the walk starts at its parent, 2. Node 2 now has an empty left subtree (height $-1$) and a right subtree of height 1, so its balance factor is $-2$. Its right child 4 has balance factor $0$, which can happen only after a deletion. This is Case 2 (Right-Right), and a single left rotation around 2 suffices:

```
  2 (-2)                  4 (+1)
   \                    /    \
    4 (0)     →     2 (-1)      5
   / \               \
  3   5               3
```

The subtree still has height 2, the same as before the deletion, and 4 is now the root.

**Delete 5:** Node 5 is a leaf, and the walk starts at its parent, 4. Node 4 has a left subtree of height 1 and an empty right subtree: balance factor $+2$. Its left child 2 has balance factor $-1$, so this is Case 3 (Left-Right). We left-rotate 2, then right-rotate 4:

```
    4 (+2)          4 (+2)          3
   /               /               / \
  2 (-1)    →     3         →     2   4
   \             /
    3           2
```

This time the rotation leaves the tree one level shorter: its height drops from 2 to 1.

### AVL complexity

| Operation | Time | Space |
|-----------|:----:|:-----:|
| Search | $O(\log n)$ | $O(1)$ |
| Insert | $O(\log n)$ | $O(1)$ |
| Delete | $O(\log n)$ | $O(1)$ |
| Min / Max | $O(\log n)$ | $O(1)$ |
| Successor / Predecessor | $O(\log n)$ | $O(1)$ |
| Inorder traversal | $O(n)$ | $O(\log n)$ |
| Space (tree) | — | $O(n)$ |

All time bounds are worst-case. Search, min, max, successor, and predecessor are the BST operations of Chapter 9, which take $O(h)$ time. Insertion and deletion follow one path down the tree and then walk back up the same path, doing $O(1)$ work per node, so they take $O(h)$ time as well. By the height bound, $h = O(\log n)$. The space column gives the extra space beyond the tree itself: every operation except the traversal uses loops and a constant number of variables, while the recursive inorder traversal keeps at most $h + 2$ calls active at once (Chapter 9).

Each node stores one extra field (height), so the per-node overhead is small. Search does zero rotations. Insert does at most 2 rotations (one rotation point), but deletion may rotate at $\Theta(\log n)$ ancestors in the worst case. All rotations are $O(1)$ each.

## Red-black trees

A **red-black tree** is a BST where each node carries a one-bit color attribute — red or black — and five properties constrain how colors can be arranged. Red-black trees allow a less strict balance than AVL trees: the height can be up to $2 \log_2(n + 1)$ versus AVL's $1.4405 \log_2(n + 1)$. In exchange, they restructure less. Both trees need at most two rotations per insertion, but a red-black deletion needs at most three, while an AVL deletion may need $\Theta(\log n)$. Red-black trees are a popular choice in practice: Java's `TreeMap` and the `std::map` of the major C++ standard library implementations are red-black trees, and the Linux kernel uses them in many places, including its CPU scheduler.

### Red-black properties

Following CLRS, we treat every missing child as a **leaf**: a special black node called NIL that holds no value. So in this section the leaves are the NILs, and all $n$ nodes that hold values are internal nodes. (This differs from Chapter 9, where a leaf is a node without children.) A valid red-black tree satisfies all five of these properties:

1. **Every node is either red or black.**
2. **The root is black.**
3. **Every leaf (NIL) is black.** We use a sentinel NIL node rather than null pointers, which simplifies the algorithms.
4. **If a node is red, both its children are black.** Equivalently, no path from root to leaf has two consecutive red nodes.
5. **For each node, all simple paths from that node to descendant leaves contain the same number of black nodes.**

The **black-height** $\text{bh}(x)$ of a node $x$ is the number of black nodes on any simple path from $x$ down to a leaf, not counting $x$ itself; by Property 5, every such path gives the same number. The NIL at the end of the path does count, so $\text{bh}(\text{NIL}) = 0$, and a node whose children are both NIL has black-height 1.

These properties together guarantee that no root-to-leaf path is more than twice as long as any other: all of them contain the same number of black nodes, and by Property 4 at most as many red ones. This gives the height bound.

### Height bound

Let $n$ be the number of internal nodes and $h$ the height of the tree, counted, as before, in edges between internal nodes. The proof has two steps.

**A subtree with a large black-height has many nodes.** We show by induction on the height of $x$ that the subtree rooted at any node $x$ contains at least $2^{\text{bh}(x)} - 1$ internal nodes. If $x$ is NIL, then $\text{bh}(x) = 0$, and the subtree indeed contains at least $2^0 - 1 = 0$ internal nodes. Otherwise $x$ is an internal node with two children. A child $c$ has $\text{bh}(c) = \text{bh}(x)$ if $c$ is red and $\text{bh}(c) = \text{bh}(x) - 1$ if $c$ is black, so in both cases $\text{bh}(c) \geq \text{bh}(x) - 1$. The children are lower than $x$, so by the induction hypothesis each of their subtrees has at least $2^{\text{bh}(x) - 1} - 1$ internal nodes. Together with $x$ itself, the subtree of $x$ has at least

$$2 \left(2^{\text{bh}(x) - 1} - 1\right) + 1 = 2^{\text{bh}(x)} - 1$$

internal nodes.

**A tall tree has a large black-height.** Take a path from the root down to a deepest internal node, and continue it to one of that node's NIL children. Not counting the root, the path has $h + 1$ nodes: $h$ internal nodes and a NIL at the end. Each red node on it is followed by a black node: its child on the path, which is black by Property 4. So the path has at least as many black nodes as red ones, and $\text{bh}(\text{root}) \geq (h + 1)/2 > h/2$.

Combining the two steps for the root gives $n \geq 2^{\text{bh}(\text{root})} - 1 \geq 2^{h/2} - 1$. Adding 1 and taking logarithms:

$$h \leq 2 \log_2(n + 1)$$

This guarantees $O(\log n)$ operations.

### Node structure and sentinel

Red-black tree implementations use a sentinel NIL node to represent all external leaves. This avoids null-checks throughout the rotation and fixup code:

```typescript
export enum Color {
  Red = 'RED',
  Black = 'BLACK',
}

export class RBNode<T> {
  public left: RBNode<T>;
  public right: RBNode<T>;
  public parent: RBNode<T>;
  public color: Color;

  constructor(
    public value: T,
    nil: RBNode<T> | 'self',
    color: Color = Color.Red,
  ) {
    // When constructing the sentinel itself, nil === 'self'
    const sentinel = nil === 'self' ? this : nil;
    this.left = sentinel;
    this.right = sentinel;
    this.parent = sentinel;
    this.color = color;
  }
}
```

A new node starts with all three links pointing to the sentinel. The tree creates the sentinel itself in its constructor; the sentinel cannot be passed to its own constructor, so it is told to point to itself (`'self'`):

```typescript
export class RedBlackTree<T> {
  readonly NIL: RBNode<T>;
  private root: RBNode<T>;
  private count = 0;
  private readonly compare: Comparator<T>;

  constructor(comparator?: Comparator<T>) {
    this.compare = comparator ?? (numberComparator as unknown as Comparator<T>);
    // Create sentinel with a dummy value; its color is black.
    this.NIL = new RBNode<T>(undefined as unknown as T, 'self', Color.Black);
    this.root = this.NIL;
  }

  // ... operations
}
```

The sentinel is a single black node that serves as every leaf and as the parent of the root; an empty tree has `root === NIL`. When we write `node.left === this.NIL`, we are checking whether the node has no left child. The sentinel's `left`, `right`, and `parent` fields are never needed to describe the tree, but the deletion algorithm below temporarily uses its `parent` field.

The rotations `rotateLeft` and `rotateRight` are those of the AVL tree, with `this.NIL` in place of `null` and without the height updates (they follow CLRS's `LEFT-ROTATE` and `RIGHT-ROTATE`). Like the AVL version, which sets `B.parent` only if `B !== null`, they set the parent of the middle subtree only if it is not NIL, so a rotation never changes the sentinel's `parent` field.

### Insertion

Insertion follows the CLRS `RB-INSERT` algorithm:

1. Walk down the tree as in the BST insertion of Chapter 9 (if the value is already in the tree, `insert` returns `false` without changing anything) and put the new node $z$ in place of the NIL where the walk ends. The new node is red, and both of its children are NIL.
2. Call `insertFixup(z)` to restore the red-black properties.

The new node is colored red because inserting a black node would violate Property 5: the paths through the new node would contain one more black node than the other paths from its ancestors. A red node does not change any black count, so it might violate only Property 4 (if its parent is also red) or Property 2 (if it becomes the root), and these are easier to fix.

We call the parent of $z$ $P$, its grandparent $G$, and its uncle $U$ (the other child of $G$). The fixup is a loop that keeps the following **invariant**: $z$ is red, and the only property that may be violated is Property 4 between $z$ and $P$, or Property 2 if $z$ is the root. The loop runs while $P$ is red. Then $P$ is not the root, because the root is black (it can be red only if it is $z$ itself, and then $P$ is NIL, which is black). So $G$ exists, and $G$ is black, because its child $P$ is red and $z$ and $P$ are the only adjacent red nodes. The fixup handles three cases, described here for $P$ being the left child of $G$; when $P$ is a right child, the cases are mirror images, with left and right exchanged.

**Case 1: Uncle is red.** Both the parent and uncle are red. Recolor the parent and uncle black and the grandparent red, then move up to the grandparent and repeat ($z$ may be either child of $P$):

```
        G (black)            G (red)
       / \                  / \
   P (red) U (red)  →  P (black) U (black)
    |                    |
  z (red)              z (red)
```

Every path through $G$ still contains the same number of black nodes: it lost $G$'s black and gained the black of $P$ or $U$. This fixes the local violation but may create a new red-red violation at $G$ and its parent. So $z$ moves up to $G$, and the loop repeats two levels higher.

**Case 2: Uncle is black, $z$ is an inner child.** $z$ is the right child of $P$, which is a left child (in the mirror case, $z$ is the left child of a right child). Left-rotate around $P$:

```
         G (black)                  G (black)
        /         \                /         \
    P (red)     U (black)  →   z (red)     U (black)
    /     \                    /     \
   a    z (red)            P (red)    c
        /    \             /     \
       b      c           a       b
```

Here $a$, $b$, and $c$ are subtrees, possibly NIL. Both $z$ and $P$ are red, so the rotation does not change the number of black nodes on any path. Now $P$ is the left child of $z$, which is a left child: this is Case 3 with the roles of $z$ and $P$ exchanged. The code moves `node` up to $P$ before rotating, so that it again names the lower of the two red nodes.

**Case 3: Uncle is black, $z$ is an outer child.** $z$ is the left child of $P$, which is a left child. Color $P$ black and $G$ red, then right-rotate around $G$:

```
          G (black)                  P (black)
         /         \                /         \
     P (red)     U (black)  →   z (red)      G (red)
     /     \                                 /     \
  z (red)   c                               c     U (black)
```

Again $c$ is a subtree, possibly NIL, and the subtrees of $z$ do not move. Every path that passed through $G$ still passes through exactly one of $P$ and $G$ that is black, so the black counts are unchanged. $G$'s new children $c$ and $U$ are black ($c$ because its old parent $P$ was red), so there are no two adjacent red nodes left. After Case 3, the subtree root is black with two red children — no further fixing is needed, and the loop ends because $z$'s parent is now black.

The fixup terminates when:

- The parent is black (no violation), or
- We reach the root (color it black to satisfy Property 2).

Case 1 moves $z$ two levels up, so it runs at most $O(h)$ times. Cases 2 and 3 happen at most once, at the end. So an insertion performs at most two rotations and $O(\log n)$ recolorings. Coloring the root black at the end handles the case in which Case 1 has made the root red; it adds one black node to every path, so Property 5 still holds.

```typescript
private insertFixup(z: RBNode<T>): void {
  let node = z;
  while (node.parent.color === Color.Red) {
    if (node.parent === node.parent.parent.left) {
      const uncle = node.parent.parent.right;
      if (uncle.color === Color.Red) {
        // Case 1: uncle is red, recolor and move up
        node.parent.color = Color.Black;
        uncle.color = Color.Black;
        node.parent.parent.color = Color.Red;
        node = node.parent.parent;
      } else {
        if (node === node.parent.right) {
          // Case 2: node is a right child, rotate it into Case 3
          node = node.parent;
          this.rotateLeft(node);
        }
        // Case 3: node is a left child, rotate the grandparent
        node.parent.color = Color.Black;
        node.parent.parent.color = Color.Red;
        this.rotateRight(node.parent.parent);
      }
    } else {
      // Symmetric: parent is a right child
      // ... the same three cases with left and right exchanged
    }
  }
  this.root.color = Color.Black;
}
```

### Tracing red-black insertion

Let us insert the same sequence 1, 2, 3, 4, 5 into a red-black tree, and then 6. Whenever this sequence needs a fixup, the parent of the new node is a right child, so the cases appear as mirror images: the rotations go left instead of right.

**Insert 1:** New node is red, but it is the root, so color it black.

```
  1(B)
```

**Insert 2:** Insert as right child of 1. Node 2 is red, parent 1 is black — no violation.

```
  1(B)
   \
    2(R)
```

**Insert 3:** Insert as right child of 2. Now 2 (red) has a red child 3 — violation of Property 4. Uncle of 3 is NIL (black), and 3 is a right child of a right child: the mirror image of Case 3. Color 2 black and 1 red, then left-rotate around the grandparent 1:

```
  1(B)             2(B)
   \              / \
    2(R)   →    1(R) 3(R)
     \
      3(R)
```

**Insert 4:** Insert as right child of 3. Now 3 (red) has red child 4 — violation. Uncle of 4 is 1 (red) — Case 1. Recolor: 1 and 3 become black, 2 becomes red. Now $z$ is 2, whose parent is NIL (black), so the loop ends, and since 2 is the root, the last line of `insertFixup` colors it black again:

```
    2(B)
   / \
  1(B) 3(B)
         \
          4(R)
```

**Insert 5:** Insert as right child of 4. Now 4 (red) has red child 5 — violation. Uncle of 5 is NIL (black), and 5 is a right child of a right child: the mirror image of Case 3 again. Color 4 black and 3 red, then left-rotate around the grandparent 3:

```
      2(B)                2(B)
     / \                 / \
   1(B) 3(B)    →     1(B) 4(B)
          \                / \
           4(R)          3(R) 5(R)
            \
             5(R)
```

After 5 insertions, the tree has height 2 — well-balanced, with valid red-black properties.

**Insert 6:** Insert as right child of 5. Now 5 (red) has red child 6. Uncle of 6 is 3 (red): Case 1. Recolor: 3 and 5 become black, 4 becomes red. Now $z$ is 4, whose parent 2 is black, so the loop ends. This time the grandparent stays red:

```
      2(B)                     2(B)
     /    \                   /    \
   1(B)   4(B)       →      1(B)   4(R)
         /    \                   /    \
       3(R)   5(R)              3(B)   5(B)
                 \                        \
                 6(R)                     6(R)
```

The tree now has height 3, below the bound $2 \log_2 7 \approx 5.6$, while an AVL tree with six nodes would have height 2.

### Deletion

> **A note to the reader.** Red-black deletion is the most intricate case analysis in this chapter, and nothing later in the book depends on its details. A reader who skips ahead to the trace in the next section should keep the results: a deletion takes $O(\log n)$ time and performs at most three rotations, whereas an AVL deletion may need $\Theta(\log n)$ rotations.

Red-black deletion is the most complex operation. The algorithm follows CLRS `RB-DELETE`:

1. Perform the BST deletion of Chapter 9 to remove the node $z$. Keep track of two nodes: $y$, the node that leaves its position in the tree, and $x$, the node that moves into $y$'s old position. Remember $y$'s original color.
2. If $y$'s original color was black, call `deleteFixup(x)` to restore the properties.

Which nodes $y$ and $x$ are depends on the case of the BST deletion. If $z$ has at most one child (Cases 1 and 2 of Chapter 9), then $y$ is $z$ itself, and $x$ is $z$'s only child, or NIL if $z$ has no children. If $z$ has two children (Case 3), then $y$ is the in-order successor of $z$. It moves into $z$'s position and takes over $z$'s color as well, so nothing changes there. What the tree loses is a node of $y$'s original color at $y$'s old position, and $y$'s right child $x$, possibly NIL, moves up into that position. In both cases the colors change only at $y$'s old position.

The code is the deletion of Chapter 9 written with CLRS's names ($z$ for the node and $y$ for its successor), plus the bookkeeping for $x$ and the color:

```typescript
private transplant(u: RBNode<T>, v: RBNode<T>): void {
  if (u.parent === this.NIL) {
    this.root = v;
  } else if (u === u.parent.left) {
    u.parent.left = v;
  } else {
    u.parent.right = v;
  }
  v.parent = u.parent;
}

private deleteNode(z: RBNode<T>): void {
  let y = z;
  let yOriginalColor = y.color;
  let x: RBNode<T>;

  if (z.left === this.NIL) {
    // Cases 1 and 2a: no left child, replace with right child (maybe NIL)
    x = z.right;
    this.transplant(z, z.right);
  } else if (z.right === this.NIL) {
    // Case 2b: no right child, replace with left child
    x = z.left;
    this.transplant(z, z.left);
  } else {
    // Case 3: two children, y is the in-order successor
    y = this.minNode(z.right);
    yOriginalColor = y.color;
    x = y.right;
    if (y.parent === z) {
      // Case 3a: x might be NIL; set its parent for the fixup
      x.parent = y;
    } else {
      // Case 3b: successor lies deeper, detach it first
      this.transplant(y, y.right);
      y.right = z.right;
      y.right.parent = y;
    }
    this.transplant(z, y);
    y.left = z.left;
    y.left.parent = y;
    y.color = z.color;
  }

  if (yOriginalColor === Color.Black) {
    this.deleteFixup(x);
  }
}
```

Unlike Chapter 9's version, `transplant` sets `v.parent` even when `v` is the sentinel, and in Case 3a the code sets `x.parent` explicitly. The fixup must know the parent of $x$, and $x$ may be NIL. There is only one sentinel, so its `parent` field is meaningful only during a deletion, where it names the parent of the NIL that $x$ stands for. Rotations do not change this field, so it keeps naming that parent while the fixup rotates.

**If $y$ was red**, all properties still hold. No path lost a black node, and a red $y$ was not the root. The node $x$ is black, being a child of the red $y$, so no two red nodes have become adjacent at $y$'s old position.

**If $y$ was black**, every path that went through $y$'s old position now has one black node fewer than before, so Property 5 fails. Property 4 also fails if $x$ and its new parent are both red, and Property 2 fails if $x$ is red and has become the root. To repair this, we pretend that $x$ carries an **extra black**. With the extra black counted, every path has its old number of black nodes again, and Property 5 holds. The price is that $x$ is now "doubly black" (if it is black) or "red-and-black" (if it is red), which Property 1 does not allow. The extra black is not stored anywhere; it is wherever the variable `node` in `deleteFixup` points. The fixup moves it up the tree until one of three things happens:

- $x$ is red-and-black. Then we simply color $x$ black.
- $x$ is the root. Then we drop the extra black, which removes one black node from every path at once.
- A rotation and recoloring absorb it (Case 4 below).

The loop condition and the last line of `deleteFixup` handle the first two endings. In the loop, $x$ is black and not the root, so it has a parent $p$ and a sibling $w$. The sibling is never NIL. With the extra black counted, every path from $p$ down through $x$ contains at least two black nodes, so by Property 5 every path from $p$ down through $w$ does too, and a lone NIL would provide only one. (This also makes the test `node === node.parent.left` safe when $x$ is the sentinel: $x$ is the left child exactly when $p$'s left child is NIL.) We call $w$'s child on $x$'s side its **near** child $n$ and the other one its **far** child $f$. There are four cases, described here for $x$ being a left child; when $x$ is a right child they are mirror images, with left and right exchanged. In the diagrams, `x*` marks the node that carries the extra black, $a$ and $b$ are subtrees, and `c` stands for a color that may be either red or black.

**Case 1: Sibling $w$ is red.** Then $p$, $n$, and $f$ are black by Property 4. Recolor $w$ black and the parent red, then left-rotate around $p$:

```
        p (B)                        w (B)
       /     \                      /     \
     x*      w (R)        →      p (R)    f (B)
            /     \             /     \
         n (B)    f (B)       x*     n (B)
```

Every path keeps its number of black nodes, and $x$'s new sibling is $n$, which is black. This converts to one of Cases 2–4 with a black sibling, and with a red parent.

**Case 2: Sibling $w$ is black, both of $w$'s children are black.** Take one black away from both $x$ and $w$: $x$ loses its extra black and $w$ becomes red. To keep the black counts, $p$ takes the extra black, so $p$ becomes the new $x$:

```
        p (c)                        p* (c)
       /     \                      /      \
     x*      w (B)        →       x        w (R)
            /     \                       /     \
         n (B)    f (B)                n (B)    f (B)
```

If $p$ is red, which is always so when we arrive from Case 1, the loop ends and $p$ is colored black. If $p$ is the root, the loop ends as well, and the extra black is dropped. Otherwise the loop repeats one level higher.

**Case 3: Sibling $w$ is black, $w$'s far child is black, near child is red.** Swap the colors of $w$ and $n$, then rotate around $w$ (right, for $x$ a left child):

```
        p (c)                        p (c)
       /     \                      /     \
     x*      w (B)        →       x*      n (B)
            /     \                      /     \
         n (R)    f (B)                 a      w (R)
         /   \                                /     \
        a     b                              b      f (B)
```

The black counts do not change, and $x$'s new sibling is $n$: black, with the red node $w$ as its far child. This converts to Case 4.

**Case 4: Sibling $w$ is black, $w$'s far child is red.** $w$ takes $p$'s color, $p$ and the far child become black, and we left-rotate around $p$:

```
        p (c)                        w (c)
       /     \                      /     \
     x*      w (B)        →       p (B)    f (B)
            /     \              /     \
           n      f (R)         x       n
```

The paths through $x$ now pass through one more black node, $p$, which replaces the extra black. The paths through $n$ and through $f$ keep their counts: before, they passed through $p$ (color `c`) and the black $w$; now they pass through $w$ (color `c`) and the black $p$ or $f$. No two red nodes have become adjacent. This absorbs the extra black and terminates the fixup: the code sets `node` to the root to leave the loop.

```typescript
private deleteFixup(x: RBNode<T>): void {
  let node = x;
  while (node !== this.root && node.color === Color.Black) {
    if (node === node.parent.left) {
      let w = node.parent.right;
      if (w.color === Color.Red) {
        // Case 1: sibling is red
        w.color = Color.Black;
        node.parent.color = Color.Red;
        this.rotateLeft(node.parent);
        w = node.parent.right;
      }
      if (w.left.color === Color.Black && w.right.color === Color.Black) {
        // Case 2: sibling's children are both black
        w.color = Color.Red;
        node = node.parent;
      } else {
        if (w.right.color === Color.Black) {
          // Case 3: sibling's right child is black
          w.left.color = Color.Black;
          w.color = Color.Red;
          this.rotateRight(w);
          w = node.parent.right;
        }
        // Case 4: sibling's right child is red
        w.color = node.parent.color;
        node.parent.color = Color.Black;
        w.right.color = Color.Black;
        this.rotateLeft(node.parent);
        node = this.root;
      }
    } else {
      // Symmetric: node is a right child
      // ... the same four cases with left and right exchanged
    }
  }
  node.color = Color.Black;
}
```

Only Case 2 can repeat, and each time it moves $x$ one level up without rotating, so the loop runs $O(h)$ times. Case 1 is followed by Case 2, which then ends the loop because $p$ is red, or by Case 3 or 4. Case 3 is followed by Case 4, and Case 4 ends the loop. So a deletion performs at most 3 rotations (Cases 1, 3, and 4), fewer than AVL deletion's potential $\Theta(\log n)$ rotations.

### Tracing red-black deletion

Let us delete 1, 5, and 6 from the tree built by the insertion trace.

**Delete 1:** Node 1 has no children, so $y$ is node 1 itself, which is black, and $x$ is NIL. `transplant(1, NIL)` makes NIL the left child of 2 and sets the sentinel's parent to 2. Since $y$ was black, the fixup starts at $x$. Its sibling 4 is red: Case 1. Node 4 becomes black, 2 becomes red, and we left-rotate around 2. Now $x$'s sibling is 3, which is black and has two black (NIL) children: Case 2. Node 3 becomes red and $x$ moves up to 2, which is red, so the loop ends and 2 is colored black:

```
    2(B)                     4(B)                       4(B)
   /    \                   /    \                     /    \
 x*     4(R)       →     2(R)    5(B)       →       2(B)    5(B)
       /    \           /    \       \                 \       \
     3(B)   5(B)      x*     3(B)    6(R)              3(R)    6(R)
               \
               6(R)
```

**Delete 5:** Node 5 has only a right child, so $y$ is node 5, which is black, and $x$ is its child 6, which takes its place. Here $x$ is red, so the loop does not run at all, and the last line of `deleteFixup` colors 6 black:

```
      4(B)                     4(B)
     /    \                   /    \
   2(B)   5(B)       →      2(B)   6(B)
      \       \                \
      3(R)    6(R)             3(R)
```

**Delete 6:** Node 6 is a black node without children, so $x$ is NIL, which becomes the right child of 4. As $x$ is a right child, the mirror images of the cases apply: $x$'s sibling is 2, its far child is 2's left child (NIL, black), and its near child is 2's right child 3 (red). This is the mirror image of Case 3: 3 becomes black, 2 becomes red, and we left-rotate around 2. Now $x$'s sibling is 3, whose far child 2 is red: the mirror image of Case 4. Node 3 takes the color of 4 (black), 4 and 2 become black, and we right-rotate around 4:

```
      4(B)                     4(B)                  3(B)
     /    \                   /    \                /    \
   2(B)    x*      →        3(B)    x*     →      2(B)   4(B)
      \                    /
      3(R)               2(R)
```

All three resulting trees satisfy the five properties.

### Verifying red-black properties

For testing and debugging, it is valuable to have a verification method that checks the properties. Property 1 needs no check, because `color` has the type `Color`; `verify` checks the other four:

```typescript
verify(): boolean {
  // Property 3: every leaf is the sentinel, which must be black
  if (this.NIL.color !== Color.Black) return false;

  // Property 2: root is black
  if (this.root !== this.NIL && this.root.color !== Color.Black) return false;

  return this.verifyNode(this.root) >= 0;
}

private verifyNode(node: RBNode<T>): number {
  if (node === this.NIL) return 0;

  // Property 4: red node must have black children
  if (node.color === Color.Red) {
    if (node.left.color === Color.Red || node.right.color === Color.Red) {
      return -1;
    }
  }

  const leftBH = this.verifyNode(node.left);
  const rightBH = this.verifyNode(node.right);

  // Subtree violation
  if (leftBH < 0 || rightBH < 0) return -1;

  // Property 5: equal black-height on both sides
  if (leftBH !== rightBH) return -1;

  return leftBH + (node.color === Color.Black ? 1 : 0);
}
```

For each subtree, `verifyNode` returns the number of black nodes on every path from its root down to a leaf, counting the root but not the NIL at the end, or $-1$ if it finds a violation. (For a black root this number is the black-height of the root; for a red root it is one less.) Every path from `node` down to a leaf continues through one of its two subtrees, so Property 5 holds at `node` exactly when `leftBH` equals `rightBH`. The procedure thus checks Properties 4 and 5 at every node, and it visits each node once, in $O(n)$ time.

### Red-black complexity

| Operation | Time | Rotations (worst case) |
|-----------|:----:|:----------------------:|
| Search | $O(\log n)$ | 0 |
| Insert | $O(\log n)$ | 2 |
| Delete | $O(\log n)$ | 3 |
| Min / Max | $O(\log n)$ | 0 |
| Successor / Predecessor | $O(\log n)$ | 0 |
| Inorder traversal | $O(n)$ | 0 |

All time bounds are worst-case. Search, min, max, successor, and predecessor are the BST operations of Chapter 9 with NIL in place of `null`, so they take $O(h)$ time. An insertion walks down one path and then runs `insertFixup`, whose loop moves $z$ two levels up per iteration; a deletion walks down to the successor and then runs `deleteFixup`, whose loop moves $x$ one level up per iteration. Each iteration takes $O(1)$ time, so both operations take $O(h)$ time, which is $O(\log n)$ by the height bound $h \leq 2 \log_2(n + 1)$. As for AVL trees, the extra space is $O(1)$ for every operation except the recursive traversal, which uses $O(h)$.

The per-node overhead is a single bit for the color. Our implementation spends a whole field on it for clarity, while C implementations such as the Linux kernel's store it in the lowest bit of the parent pointer, which is always 0 because nodes are aligned in memory.

## B-trees

B-trees are balanced search trees designed for **external storage** — disks, SSDs, and databases — where the cost of each node access is high. Instead of binary branching, a B-tree of order $m$ allows each node to have up to $m$ children and store up to $m - 1$ keys. This high branching factor means fewer levels and fewer disk accesses.

We describe B-trees as Knuth does, with the convention of the red-black section: the leaves are empty and hold no keys, so every node that holds keys is an internal node. A B-tree of order $m \geq 3$ satisfies:

- Every node has at most $m$ children.
- Every non-root internal node has at least $\lceil m/2 \rceil$ children.
- The root has at least 2 children (unless it is a leaf, which happens only in the empty tree).
- All leaves are at the same depth.
- An internal node with $k$ children stores $k - 1$ keys, in sorted order. They separate the keys of its subtrees: the first subtree holds the keys below the node's first key, the $i$-th subtree the keys between its $(i-1)$-st and $i$-th key, and the last subtree the keys above its last key.

A search starts at the root, finds the right subtree among the keys of the node, and descends into it, so it visits one internal node per level. These rules keep the number of levels small. Let $t = \lceil m/2 \rceil$, and consider a non-empty B-tree with $n$ keys whose leaves are at depth $l$. Every node except the root is the child of exactly one internal node, so counting the children of all internal nodes counts every node except the root once. Each internal node has one more child than it has keys, so this count is also $n$ plus the number of internal nodes. Hence the number of leaves is $n + 1$. On the other hand, the root has at least 2 children and every other internal node at least $t$, so there are at least $2$ nodes at depth 1, at least $2t$ at depth 2, and at least $2t^{l-1}$ at depth $l$, all of them leaves. So $n + 1 \geq 2t^{l-1}$, and the height $h = l - 1$ of the tree of internal nodes satisfies

$$h \leq \log_t \frac{n + 1}{2}.$$

For a B-tree of order 1000 ($t = 500$) storing one billion keys, $h \leq \log_{500}\bigl((10^9 + 1)/2\bigr) \approx 3.2$, so $h \leq 3$: a search visits at most 4 internal nodes, which means at most 4 disk reads. Inside each node, a binary search over the sorted keys takes $O(\log m)$ comparisons, so a search makes $O(\log m \cdot \log_t n) = O(\log n)$ comparisons in total, the same order as in a balanced binary search tree; what the B-tree saves is node accesses. This is why most relational database systems keep their indexes in B-trees, usually in the variant called **B+ trees**, which store all keys in the lowest level of internal nodes and use the levels above only to guide the search. Many filesystems use them as well.

We do not implement B-trees in this book because their primary benefit is I/O efficiency, which is difficult to demonstrate in an in-memory setting. The same reasoning applies on a smaller scale to main memory, where the expensive step is a cache miss rather than a disk read; Rust's standard library, for example, implements its ordered map `BTreeMap` as a B-tree. The interested reader is referred to CLRS Chapter 18 or Wirth's *Algorithms + Data Structures = Programs* for detailed treatments.

## Comparison of balanced tree variants

| Property | AVL tree | Red-black tree | B-tree |
|------------|:-------------------:|:-------------------:|:-----------------------:|
| Height bound | $< 1.4405 \log_2(n+1)$ | $\leq 2 \log_2(n+1)$ | $\leq \log_{\lceil m/2\rceil} ((n+1)/2)$ |
| Strictness | Tight (BF $\in \{-1,0,1\}$) | Loose (path ratio $\leq 2$) | All leaves same depth |
| Search cost | $O(\log n)$ | $O(\log n)$ | $O(\log_m n)$ node reads |
| Insert rotations | $\leq 2$ | $\leq 2$ | 0 (splits instead) |
| Delete rotations | $O(\log n)$ | $\leq 3$ | 0 (merges/redistributes) |
| Per-node overhead | Height (integer) | Color (1 bit) | Variable-size key arrays |
| Best use case | Lookup-heavy workloads | Insert/delete-heavy | Disk-based storage |

**When to use which:**

- **AVL trees** have the lower worst-case height. If your workload is search-heavy with few modifications, AVL trees can save a few comparisons per search, although on random input the two trees end up with almost the same average depth (Exercise 10.5 asks you to measure this).
- **Red-black trees** restructure less in the worst case: a deletion performs at most three rotations, against $\Theta(\log n)$ for an AVL tree. If your workload involves frequent insertions and deletions, this makes red-black trees a common default; the ordered maps of the C++ and Java standard libraries are red-black trees.
- **B-trees** are the right choice when data lives on disk and minimizing I/O operations is the priority.

## Summary

Balanced search trees solve the fundamental problem of unbalanced BSTs by maintaining height invariants through automatic restructuring. **AVL trees** enforce a strict balance factor constraint (at most 1 difference between subtree heights), achieving a height below $1.4405 \log_2(n + 1)$ through four rotation cases applied during insertion and deletion. **Red-black trees** use a coloring scheme with five properties to maintain a height bound of $2 \log_2(n + 1)$, trading slightly taller trees for fewer rotations during modifications — at most 2 per insertion and 3 per deletion.

Both trees guarantee $O(\log n)$ worst-case time for search, insert, delete, min, max, successor, and predecessor. AVL trees are preferred for lookup-heavy workloads due to shorter tree heights, while red-black trees are preferred for modification-heavy workloads due to fewer structural changes. **B-trees**, though not implemented here, extend the balancing concept to high-branching-factor trees optimized for disk access.

The rotations and rebalancing strategies studied in this chapter are fundamental techniques that appear throughout advanced data structures. In the next chapter, we turn to **heaps and priority queues** — another tree-based structure that maintains a different invariant (the heap property) for efficient extraction of minimum or maximum elements.

## Exercises

**Exercise 10.1.** Insert the values 14, 17, 11, 7, 53, 4, 13, 12, 8 into an initially empty AVL tree. After each insertion, draw the tree and show any rotations that occur. Identify which of the four rotation cases (LL, RR, LR, RL) applies in each case.

**Exercise 10.2.** The text bounds the height of an AVL tree using only the inequality $N(h) + 1 \geq \phi^{h+1}$. An exact formula for the Fibonacci numbers gives a sharper bound. (a) Let $\psi = (1 - \sqrt{5})/2 \approx -0.618$, the other solution of $x^2 = x + 1$. Prove by induction on $k$ that $F(k) = (\phi^k - \psi^k)/\sqrt{5}$ for all $k \geq 0$. (b) Use (a) and $N(h) = F(h+3) - 1$ to show that an AVL tree with $n$ nodes has height $h < \log_\phi\bigl(\sqrt{5}\,(n + 2)\bigr) - 3$, and convert this to $h < 1.4405 \log_2(n + 2) - 1.3277$. (c) For which $n$ is the bound of (b) smaller than the bound $\log_\phi(n + 1) - 1$ proved in the text?

**Exercise 10.3.** Let $k \geq 1$. What are the smallest and the largest possible numbers of internal nodes in a red-black tree whose root has black-height $k$? Describe trees that attain both numbers, and conclude that the bound $2^{\text{bh}(x)} - 1$ in the proof of the height bound cannot be improved. (Hint: for the largest number, first bound the height of the tree using the second step of that proof.)

**Exercise 10.4.** Consider a red-black tree where you insert the keys 1 through 15 in order. Draw the tree after all insertions. What is the resulting height? How does this compare to the height bound $2 \log_2(n + 1)$?

**Exercise 10.5.** AVL trees and red-black trees both guarantee $O(\log n)$ operations, but they make different trade-offs. Design an experiment to compare their performance: insert $n$ random integers, then perform $n$ searches, measuring the total number of comparisons for each tree type. Run the experiment for $n = 10^3, 10^4, 10^5$ and report the average number of comparisons per search. Which tree type performs fewer comparisons per search? Which performs fewer rotations per insertion? Discuss when each tree would be preferred.
