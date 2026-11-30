# Trees and Binary Search Trees

_Hash tables give us expected $O(1)$ lookups, but they cannot answer order-based queries efficiently: what is the smallest key? What is the next key after $k$? What are all keys in the range $[a, b]$? A hash table can answer each of these only by scanning all of its entries. Trees restore this capability. A binary search tree stores elements in a way that mirrors binary search: at every node, all smaller elements are to the left and all larger elements are to the right. This gives us $O(h)$ search, insert, and delete operations, where $h$ is the height of the tree. In this chapter we develop the fundamental vocabulary of trees, study the four standard traversal orders, and build a binary search tree implementation that supports all of these operations._

## Tree terminology

A **tree** is a collection of **nodes** joined by **edges** so that there is exactly one path between any two nodes. In the language of graphs, which we study in Chapter 12, a tree is a connected, acyclic graph. In Computer Science we almost always work with **rooted trees**, where one node is designated as the **root** and all other nodes are arranged in a parent-child hierarchy descending from it.

Key definitions:

- **Node**: an element of the tree, containing a value and links to its children.
- **Root**: the topmost node; it has no parent.
- **Parent**: the node directly above a given node. Every node except the root has exactly one parent.
- **Child**: a node directly below a given node.
- **Leaf**: a node with no children (also called an **external node**).
- **Internal node**: a node with at least one child.
- **Sibling**: nodes that share the same parent.
- **Ancestor** of a node $x$: any node on the path from the root to $x$, including $x$ itself. A **proper ancestor** of $x$ is an ancestor other than $x$. Node $y$ is a (**proper**) **descendant** of $x$ if $x$ is a (proper) ancestor of $y$.
- **Subtree**: the tree rooted at a given node, consisting of that node and all its descendants.
- **Depth** of a node: the number of edges from the root to that node. The root has depth 0.
- **Height** of a node: the number of edges on the longest path from that node down to a leaf. A leaf has height 0.
- **Height of the tree**: the height of the root. An empty tree has height $-1$ by convention.
- **Level** $k$: the set of all nodes at depth $k$.
- **Degree** of a node: the number of children it has.

For example, consider this tree, which we will also use to illustrate traversals:

```
     1
    / \
   2   3
  / \   \
 4   5   6
```

Node 1 is the root. Nodes 2 and 3 are its children, and therefore siblings. Nodes 4, 5, and 6 are leaves, and 1, 2, and 3 are internal nodes; node 3 has degree 1. Node 5 has depth 2, and its ancestors are 5, 2, and 1. Node 2 has height 1 and the root has height 2, so the tree has height 2. Level 1 is $\{2, 3\}$, and the subtree rooted at 2 consists of 2, 4, and 5.

## Binary trees

A **binary tree** is a tree in which every node has at most two children, called the **left child** and the **right child**. A child is a left or a right child even when it is the only one: a root whose only child hangs to its left and a root whose only child hangs to its right are two different binary trees. Binary trees are the most fundamental tree structure in Computer Science, underpinning search trees, heaps, expression parsers, and many other data structures.

### Representations

There are two common ways to represent a binary tree:

**Linked representation.** Each node is an object with a value and two pointers (`left` and `right`). This is the most flexible representation and the one we use in this chapter and the next:

```typescript
class BinaryTreeNode<T> {
  constructor(
    public value: T,
    public left: BinaryTreeNode<T> | null = null,
    public right: BinaryTreeNode<T> | null = null,
  ) {}
}
```

**Array representation.** For a **complete** binary tree (every level except possibly the last is completely filled, and the nodes on the last level are as far left as possible), we can store the $n$ nodes in an array level by level, from left to right. The root is at index 0, and for a node at index $i$:

- Left child: $2i + 1$ (if this index is less than $n$; otherwise there is no left child)
- Right child: $2i + 2$ (likewise)
- Parent: $\lfloor (i - 1) / 2 \rfloor$ (for $i > 0$; the root has no parent)

This representation avoids pointer overhead and is used by heap sort (Chapter 5) and binary heaps (Chapter 11). It suits only complete trees: for any other shape, some array slots stay empty. A right-skewed tree of height $h$, for instance, has only $h + 1$ nodes, but its deepest node lands at index $2^{h+1} - 2$.

### Properties of binary trees

A binary tree of height $h$ has:

- At most $2^{h+1} - 1$ nodes, with equality exactly when every level is full: a **perfect** binary tree.
- At least $h + 1$ nodes, with equality exactly when every internal node has exactly one child: a **degenerate** tree, which is in effect a linked list. When all of these children are left children (or all are right children), the tree is also called **left-skewed** (or **right-skewed**).
- At most $2^h$ leaves.

To see the first bound, note that level 0 holds only the root, and each node on level $k$ has at most two children on level $k + 1$, so by induction level $k$ holds at most $2^k$ nodes. A tree of height $h$ has levels $0$ through $h$, so by the geometric series it has at most

$$\sum_{k=0}^{h} 2^k = 2^{h+1} - 1$$

nodes. For the second bound, a tree of height $h$ has a node at depth $h$, and the path from the root to that node already contains $h + 1$ distinct nodes. For the third, we use induction on $h$. A tree of height 0 is a single node, which is $2^0 = 1$ leaf. In a tree of height $h \geq 1$ the root is not a leaf, so the leaves of the tree are the leaves of the root's (at most two) subtrees. Each subtree has height at most $h - 1$, and so, by the induction hypothesis, at most $2^{h-1}$ leaves, which gives at most $2 \cdot 2^{h-1} = 2^h$ leaves in total.

Turning the first two bounds around gives the possible heights of a binary tree with $n \geq 1$ nodes. From $n \leq 2^{h+1} - 1 < 2^{h+1}$ we get $\log_2 n < h + 1$, so $\lfloor \log_2 n \rfloor < h + 1$, and since both sides are integers, $\lfloor \log_2 n \rfloor \leq h$. From $n \geq h + 1$ we get $h \leq n - 1$. Hence

$$\lfloor \log_2 n \rfloor \leq h \leq n - 1.$$

Both ends are attained. A degenerate tree has height $n - 1$. A complete binary tree of height $h$ has levels $0$ through $h - 1$ full, which is $2^h - 1$ nodes, plus at least one node on level $h$, so $2^h \leq n \leq 2^{h+1} - 1$, which means $h = \lfloor \log_2 n \rfloor$.

The search tree operations later in this chapter take time proportional to the height of the tree, so the gap between these two extremes, $\log_2 n$ versus $n$, is what matters most. We informally call a tree **balanced** when its height is $O(\log n)$, that is, within a constant factor of the smallest possible height. Chapter 10 turns this idea into precise rules that a tree can maintain.

## Tree traversals

A **traversal** visits every node in the tree exactly once. The order of visitation defines the traversal type. For a binary tree, there are four standard traversals. We illustrate each of them on the example tree from the terminology section.

### Inorder traversal (left, root, right)

Visit the left subtree, then the root, then the right subtree. For a binary search tree (defined later in this chapter), inorder traversal produces values in sorted order.

```
     1
    / \
   2   3
  / \   \
 4   5   6

Inorder: 4, 2, 5, 1, 3, 6
```

```typescript
inorder(): T[] {
  const result: T[] = [];
  this.inorderHelper(this.root, result);
  return result;
}

private inorderHelper(node: BinaryTreeNode<T> | null, result: T[]): void {
  if (node === null) return;
  this.inorderHelper(node.left, result);
  result.push(node.value);
  this.inorderHelper(node.right, result);
}
```

The recursion mirrors the traversal definition directly: recurse left, process the current node, recurse right.

### Preorder traversal (root, left, right)

Visit the root first, then the left subtree, then the right subtree. Preorder traversal is useful for serializing a tree (e.g., to reconstruct it later) because the root always comes before its children. The sequence of values alone does not determine the shape, though: a root 1 with only a left child 2 and a root 1 with only a right child 2 both give 1, 2. A serialization therefore also records where the subtrees are empty, for example with null markers. (For a binary search tree, the preorder sequence alone is enough, as Exercise 9.1 illustrates.)

```
Preorder: 1, 2, 4, 5, 3, 6
```

```typescript
private preorderHelper(node: BinaryTreeNode<T> | null, result: T[]): void {
  if (node === null) return;
  result.push(node.value);
  this.preorderHelper(node.left, result);
  this.preorderHelper(node.right, result);
}
```

### Postorder traversal (left, right, root)

Visit the left subtree, then the right subtree, then the root. Postorder traversal processes children before their parent, making it useful for deleting a tree in languages with manual memory management, such as C (free children before the parent), or evaluating expression trees (evaluate operands before the operator).

```
Postorder: 4, 5, 2, 6, 3, 1
```

```typescript
private postorderHelper(node: BinaryTreeNode<T> | null, result: T[]): void {
  if (node === null) return;
  this.postorderHelper(node.left, result);
  this.postorderHelper(node.right, result);
  result.push(node.value);
}
```

### Level-order traversal (breadth-first)

Visit nodes level by level, from left to right. The three traversals above are called **depth-first**, because they follow each path down as far as it goes before backtracking. Level-order traversal uses a queue instead of recursion. We use the linked-list-based `Queue` from Chapter 7, whose `enqueue` and `dequeue` both take $O(1)$ time:

```
Level-order: 1, 2, 3, 4, 5, 6
```

```typescript
import { Queue } from '../07-arrays-linked-lists-stacks-queues/queue';

// ... in class BinaryTree<T>:
levelOrder(): T[] {
  if (this.root === null) return [];

  const result: T[] = [];
  const queue = new Queue<BinaryTreeNode<T>>();
  queue.enqueue(this.root);

  while (!queue.isEmpty) {
    const node = queue.dequeue()!;
    result.push(node.value);
    if (node.left !== null) queue.enqueue(node.left);
    if (node.right !== null) queue.enqueue(node.right);
  }

  return result;
}
```

We enqueue the root, then repeatedly dequeue a node, process it, and enqueue its children. Nodes leave the queue in the order in which they entered it, and the nodes of level $k + 1$ are enqueued by their parents on level $k$, from left to right; so all of level $k$ is processed before any node of level $k + 1$, and each level is processed from left to right. Since every node is enqueued and dequeued exactly once, at $O(1)$ cost each, the traversal is $O(n)$. A plain array with `shift()` as the dequeue operation would not guarantee this bound: `shift()` moves every remaining element one position to the left, so it can take time proportional to the length of the queue (Chapter 7).

### Complexity of traversals

All four traversals visit every node exactly once and do a constant amount of work per visit, so they run in $\Theta(n)$ time. For the recursive traversals we must also count the calls on empty subtrees. A binary tree with $n$ nodes has $2n$ child pointers, and $n - 1$ of them point to nodes (each node except the root has exactly one parent), so the other $n + 1$ are `null`. The helper is therefore called $n + (n + 1) = 2n + 1$ times, and each call does $O(1)$ work besides its recursive calls. The space complexity depends on the traversal:

- **Recursive traversals** (inorder, preorder, postorder): $O(h)$ stack space, where $h$ is the tree height. The active calls always form a single path from the root downwards, so at most $h + 2$ of them are active at once: one for each node on a root-to-leaf path, plus one for an empty child. For a balanced tree this is $O(\log n)$; for a degenerate tree it is $O(n)$.
- **Level-order traversal**: $O(w)$ space for the queue, where $w$ is the maximum width (number of nodes at any single level). At any moment the queue holds the not yet processed nodes of one level and some nodes of the next level, so never more than $2w$ nodes. For a perfect binary tree, the last level holds $(n + 1)/2$ nodes, so the space is $\Theta(n)$.

### Computing height and size

The **height** of a tree is computed recursively: the height of an empty tree is $-1$, and the height of a non-empty tree is one plus the maximum of the heights of its subtrees:

```typescript
private heightHelper(node: BinaryTreeNode<T> | null): number {
  if (node === null) return -1;
  return 1 + Math.max(
    this.heightHelper(node.left),
    this.heightHelper(node.right)
  );
}
```

The **size** (number of nodes) is similarly recursive:

```typescript
private sizeHelper(node: BinaryTreeNode<T> | null): number {
  if (node === null) return 0;
  return 1 + this.sizeHelper(node.left) + this.sizeHelper(node.right);
}
```

Both run in $O(n)$ time by visiting every node.

## Binary search trees

A **binary search tree** (BST) is a binary tree that satisfies the **BST property**: for every node $x$,

- all values in $x$'s left subtree are less than $x$'s value, and
- all values in $x$'s right subtree are greater than $x$'s value.

It follows that the values in a BST are distinct. By storing a key-value pair in each node and ordering the nodes by key, a BST implements the dictionary abstract data type (Chapter 8), with the added ability to answer order-based queries. To keep the code focused, our implementation stores bare values, so it implements a sorted set: inserting a value that is already in the tree leaves the tree unchanged, just as a dictionary keeps a single entry per key.

```
       10
      /  \
     5    15
    / \   / \
   3   7 12  20
```

Every node in the left subtree of 10 (namely 3, 5, 7) is less than 10, and every node in the right subtree (12, 15, 20) is greater. The property holds at the other nodes too: $3 < 5 < 7$ and $12 < 15 < 20$.

**Inorder traversal visits the values of a BST in increasing order.** We prove this by induction on the number of nodes. An empty tree gives the empty sequence, which is increasing. For a non-empty tree with root $x$, inorder traversal produces the inorder sequence of the left subtree, then $x$'s value, then the inorder sequence of the right subtree. Both subtrees are BSTs with fewer nodes, so by the induction hypothesis both sequences are increasing. By the BST property every value in the first sequence is less than $x$'s value, and every value in the last one is greater than it, so the whole sequence is increasing. For the tree above, inorder traversal gives 3, 5, 7, 10, 12, 15, 20.

### BST node structure

Our BST nodes carry parent pointers, which simplify the successor and predecessor algorithms, and deletion:

```typescript
class BSTNode<T> {
  constructor(
    public value: T,
    public left: BSTNode<T> | null = null,
    public right: BSTNode<T> | null = null,
    public parent: BSTNode<T> | null = null,
  ) {}
}
```

The `parent` pointer costs one extra reference per node but eliminates the need to maintain an explicit stack when walking up the tree.

The tree itself holds the root, the number of nodes, and the comparator that defines the order. As in the sorting chapters (Chapter 4), a `Comparator<T>` returns a negative number, zero, or a positive number when its first argument is less than, equal to, or greater than its second, and by default we compare numbers:

```typescript
export class BinarySearchTree<T> {
  private root: BSTNode<T> | null = null;
  private count = 0;
  private readonly compare: Comparator<T>;

  constructor(comparator?: Comparator<T>) {
    this.compare =
      comparator ?? (numberComparator as unknown as Comparator<T>);
  }

  get size(): number {
    return this.count;
  }

  // ... the operations below; traversals and height as in BinaryTree
}
```

### Search

To search for a value $v$, start at the root and compare $v$ with the current node's value. If $v$ is smaller, go left; if larger, go right; if equal, the node is found. If we reach a null pointer, the value is not in the tree.

```typescript
search(value: T): BSTNode<T> | null {
  let current = this.root;
  while (current !== null) {
    const cmp = this.compare(value, current.value);
    if (cmp === 0) return current;
    current = cmp < 0 ? current.left : current.right;
  }
  return null;
}
```

This is exactly binary search applied to a tree structure. At each step we eliminate one subtree, following a single root-to-leaf path. The loop maintains the invariant that if $v$ is in the tree, then it is in the subtree rooted at `current`. This holds at the start, when `current` is the root. It is preserved by each step: if $v$ is less than `current.value`, it cannot be in the right subtree, where all values are greater; if $v$ is greater, it cannot be in the left subtree, where all values are smaller. So when `current` becomes `null`, the subtree is empty and $v$ is not in the tree. Each iteration moves one level down, so the loop runs at most $h + 1$ times: the running time is $O(h)$ where $h$ is the height of the tree, and the extra space is $O(1)$.

### Insert

To insert a value, we search for it. If the search finds the value, it is already in the tree, and `insert` returns `false` without changing anything. Otherwise the search ends at a null position, which is exactly where the value belongs, and we place the new node there:

```typescript
insert(value: T): boolean {
  let parent: BSTNode<T> | null = null;
  let current = this.root;
  let cmp = 0;
  while (current !== null) {
    cmp = this.compare(value, current.value);
    if (cmp === 0) return false; // already in the tree
    parent = current;
    current = cmp < 0 ? current.left : current.right;
  }

  const newNode = new BSTNode(value, null, null, parent);
  if (parent === null) {
    this.root = newNode;
  } else if (cmp < 0) {
    parent.left = newNode;
  } else {
    parent.right = newNode;
  }
  this.count++;
  return true;
}
```

The loop is the search loop, with `parent` one step behind `current`. When it ends, `current` is `null` and `parent` is the last node visited, or `null` if the tree is empty; `cmp` holds the result of comparing the value with `parent.value`, so it tells us on which side of `parent` the new node goes. At every proper ancestor $a$ of the new node, the new value went into $a$'s left subtree exactly when it is less than $a$'s value, so the BST property still holds. Like search, the loop moves one level down per iteration, so insertion takes $O(h)$ time.

Each successful insertion adds a new leaf, so the tree's shape depends on the order of insertions. Inserting values in sorted order creates a degenerate (right-skewed) tree of height $n - 1$, while inserting $n$ distinct values in random order (each of the $n!$ orders equally likely) produces a tree of expected height $O(\log n)$, as we discuss in the performance analysis below.

### Tracing through insertions

Let us trace the insertion of values 10, 5, 15, 3, 7, 12, 20 into an empty tree. Each row lists the comparisons made on the way down, starting at the root:

| Insert | Comparisons on the path | New node becomes |
|--------|-------------------------|------------------|
| 10 | none (the tree is empty) | the root |
| 5  | $5 < 10$: left | left child of 10 |
| 15 | $15 > 10$: right | right child of 10 |
| 3  | $3 < 10$: left; $3 < 5$: left | left child of 5 |
| 7  | $7 < 10$: left; $7 > 5$: right | right child of 5 |
| 12 | $12 > 10$: right; $12 < 15$: left | left child of 15 |
| 20 | $20 > 10$: right; $20 > 15$: right | right child of 15 |

The result is a perfect binary tree of height 2, the smallest possible height for 7 nodes ($\lfloor \log_2 7 \rfloor = 2$):

```
       10
      /  \
     5    15
    / \   / \
   3   7 12  20
```

If instead we inserted 3, 5, 7, 10, 12, 15, 20 (sorted order), each value would become the right child of the previous one, producing a right-skewed tree, in effect a linked list, of height 6. This is why balanced BST variants (Chapter 10) are important.

### Minimum and maximum

The minimum value in a BST is the leftmost node; the maximum is the rightmost:

```typescript
private minNode(node: BSTNode<T> | null): BSTNode<T> | null {
  if (node === null) return null;
  while (node.left !== null) {
    node = node.left;
  }
  return node;
}

private maxNode(node: BSTNode<T> | null): BSTNode<T> | null {
  if (node === null) return null;
  while (node.right !== null) {
    node = node.right;
  }
  return node;
}
```

To see why the leftmost node holds the minimum, consider any node $x$ on the way down. If $x$ has a left child, every value in $x$'s left subtree is smaller than $x$'s value, and every value in its right subtree is greater, so the minimum of $x$'s subtree lies in its left subtree. If $x$ has no left child, all other values in its subtree are in the right subtree, so $x$ holds the minimum. The argument for the maximum is symmetric. Both loops move one level down per iteration, from the given node to a node without a left (respectively right) child, which need not be a leaf, so they run in $O(h)$ time. The public methods `min()` and `max()` return the value of `minNode(this.root)` and `maxNode(this.root)`, or `undefined` for an empty tree.

### Successor and predecessor

The **in-order successor** of a node $x$ is the node that comes right after $x$ in an inorder traversal. Since inorder traversal visits the values in increasing order, this is the node with the smallest value greater than $x$'s value: the next element in sorted order. The **in-order predecessor** is the node that comes right before $x$, the one with the largest value smaller than $x$'s.

Finding the successor has two cases:

1. **If $x$ has a right subtree**, the successor is the minimum of that subtree (the leftmost node in the right subtree). Inorder traversal visits $x$, then $x$'s right subtree, and it starts that subtree at its leftmost node.
2. **If $x$ has no right subtree**, the successor is the lowest ancestor of $x$ whose left child is also an ancestor of $x$ (recall that $x$ counts as its own ancestor). To find it, we walk up from $x$ for as long as we arrive at each node from its right child. The first node we arrive at from its left child is the successor. If we reach the root without that happening, $x$ is the last node in inorder (it holds the maximum) and has no successor.

Why is the node $y$ found in case 2 the successor? Inorder traversal visits the whole left subtree of $y$ and then $y$ itself. On the way up from $x$ to $y$'s left child we only arrived from right children, so the path from $y$'s left child down to $x$ turns right at every step. Since $x$ has no right child either, $x$ is the rightmost node of $y$'s left subtree, which is the last node of that subtree that inorder traversal visits. Hence $y$ is visited right after $x$.

```typescript
private successorNode(node: BSTNode<T>): BSTNode<T> | null {
  if (node.right !== null) {
    return this.minNode(node.right);
  }
  let current: BSTNode<T> | null = node;
  let parent = current.parent;
  while (parent !== null && current === parent.right) {
    current = parent;
    parent = parent.parent;
  }
  return parent;
}
```

The predecessor is symmetric: if $x$ has a left subtree, the predecessor is the maximum of that subtree; otherwise we walk up for as long as we arrive from left children, and the first node we arrive at from its right child is the predecessor.

```typescript
private predecessorNode(node: BSTNode<T>): BSTNode<T> | null {
  if (node.left !== null) {
    return this.maxNode(node.left);
  }
  let current: BSTNode<T> | null = node;
  let parent = current.parent;
  while (parent !== null && current === parent.left) {
    current = parent;
    parent = parent.parent;
  }
  return parent;
}
```

In case 1 both operations only move down from $x$, and in case 2 they only move up, so each follows at most $h$ edges and takes $O(h)$ time.

The public methods `successor(value)` and `predecessor(value)` first `search` for the value. They return `undefined` if the value is not in the tree or if its node has no successor (predecessor), and otherwise the value of the successor (predecessor) node. The search adds another $O(h)$.

### Tracing successor and predecessor

Consider the tree:

```
       10
      /  \
     5    15
    / \   / \
   3   7 12  20
```

- **Successor of 7**: 7 has no right subtree. Walk up: 7 is the right child of 5, so continue. 5 is the left child of 10 — stop. The successor is 10.
- **Successor of 10**: 10 has a right subtree rooted at 15. The minimum of that subtree is 12. The successor is 12.
- **Successor of 20**: 20 has no right subtree. Walk up: 20 is the right child of 15, 15 is the right child of 10, 10 has no parent. No successor exists (20 is the maximum).
- **Successor of 3**: 3 has no right subtree. Walk up: 3 is the left child of 5, so we stop at once. The successor is 5.
- **Predecessor of 12**: 12 has no left subtree. Walk up: 12 is the left child of 15, so continue. 15 is the right child of 10, so stop. The predecessor is 10.
- **Predecessor of 10**: 10 has a left subtree rooted at 5. The maximum of that subtree is 7. The predecessor is 7.

### Delete

Deletion is the most complex BST operation because removing a node must preserve the BST property. There are three cases:

**Case 1: The node is a leaf (no children).** Simply remove it by setting the parent's pointer to null.

**Case 2: The node has one child.** Replace the node with its only child. The child takes the node's position in the tree, together with its whole subtree. The values in that subtree were already on the correct side of every ancestor of the deleted node, so the BST property still holds.

**Case 3: The node has two children.** Let $z$ be the node and $y$ its in-order successor, the minimum of $z$'s right subtree. Node $y$ has no left child (a left child would hold a smaller value), so we can take $y$ out of its position as in Case 1 or 2, and then put it in $z$'s place, where it takes over both of $z$'s subtrees. The BST property holds at $y$ in its new position: every value in $z$'s left subtree is less than $z$'s value, which is less than $y$'s value, and every value remaining in $z$'s right subtree is greater than $y$'s value, because $y$ was its minimum. (Exercise 9.3 asks you to complete the argument for the rest of the tree.)

Notice that we move the successor node itself into $z$'s place. A common alternative copies $y$'s value into $z$ and then deletes $y$. We avoid it because `search` returns nodes, so callers may hold references to them: with value copying, node $z$, which was supposed to be deleted, would stay in the tree and silently start holding $y$'s value, while node $y$ would leave the tree although its value is still there. Moving nodes leaves every remaining node with its own value. The AVL trees of Chapter 10 reuse this procedure.

The implementation uses a helper called `transplant` (following CLRS) that replaces one subtree with another:

```typescript
private transplant(u: BSTNode<T>, v: BSTNode<T> | null): void {
  if (u.parent === null) {
    this.root = v;
  } else if (u === u.parent.left) {
    u.parent.left = v;
  } else {
    u.parent.right = v;
  }
  if (v !== null) {
    v.parent = u.parent;
  }
}
```

`transplant(u, v)` replaces the subtree rooted at $u$ with the subtree rooted at $v$: the parent of $u$ (or `root`, if $u$ is the root) now points to $v$, and $v$'s parent pointer is set to $u$'s parent. It does not change the children of $u$ or $v$; the caller takes care of those.

The full deletion procedure, together with the public `delete`, which first finds the node to delete:

```typescript
delete(value: T): boolean {
  const node = this.search(value);
  if (node === null) return false;
  this.deleteNode(node);
  this.count--;
  return true;
}

private deleteNode(node: BSTNode<T>): void {
  if (node.left === null) {
    // Cases 1 and 2a: no left child, replace with right child (maybe null)
    this.transplant(node, node.right);
  } else if (node.right === null) {
    // Case 2b: no right child, replace with left child
    this.transplant(node, node.left);
  } else {
    // Case 3: two children, replace with in-order successor
    const successor = this.minNode(node.right)!;
    if (successor.parent !== node) {
      // Case 3b: successor lies deeper, detach it first
      this.transplant(successor, successor.right);
      successor.right = node.right;
      successor.right.parent = successor;
    }
    this.transplant(node, successor);
    successor.left = node.left;
    successor.left.parent = successor;
  }
}
```

The code arranges the three cases by which children are missing:

- **No left child** (first branch). This covers Case 1 and the half of Case 2 where the only child is a right child (Case 2a): the right child, which is `null` for a leaf, takes the node's place.
- **No right child** (second branch). The other half of Case 2 (Case 2b): the left child takes the node's place.
- **Two children** (third branch). `successor` is the minimum of the right subtree, and there are two sub-cases.
  - **Case 3a: the successor is the node's right child.** It has no left child, so it can move up directly: `transplant(node, successor)` puts it in the node's place, it keeps its own right subtree, and it adopts the node's left subtree.
  - **Case 3b: the successor lies deeper in the right subtree.** We first detach it by transplanting its right child (possibly `null`) into its place, which is Case 1 or 2a applied to the successor, and then make the node's right subtree the successor's right subtree. Now the successor is in the same position as in Case 3a, and the last three lines finish the job.

`search` walks down from the root to the node, and in Case 3 `minNode` continues down from the node to its successor. Together they follow one downward path of at most $h + 1$ nodes, and everything else takes $O(1)$ time, so deletion takes $O(h)$ time.

### Tracing deletion

Starting with the tree built by inserting 15, 5, 20, 18, 25, 16, 19, 17:

```
       15
      /  \
     5    20
         /  \
       18    25
      /  \
    16    19
      \
       17
```

**Delete 15** (two children, successor = 16, Case 3b):

1. Successor of 15 is 16, the minimum of its right subtree: from 20 we go left to 18, then left to 16, which has no left child.
2. 16 is not the right child of 15, so we first detach it: `transplant(16, 17)` makes 17 the left child of 18 (this is Case 2a applied to 16).
3. Connect 15's right subtree to 16: `16.right = 20`, `20.parent = 16`.
4. Transplant 16 into 15's position: `transplant(15, 16)` makes 16 the root.
5. Connect 15's left subtree to 16: `16.left = 5`, `5.parent = 16`.

Result:

```
       16
      /  \
     5    20
         /  \
       18    25
      /  \
    17    19
```

The BST property is preserved: 5 < 16, and all of 17, 18, 19, 20, 25 are greater than 16.

**Delete 20** (two children, Case 3a): its successor is 25, the minimum of its right subtree, and 25 is 20's own right child. So `transplant(20, 25)` makes 25 the right child of 16, and 25 adopts 20's left subtree: `25.left = 18`, `18.parent = 25`.

```
       16
      /  \
     5    25
         /
       18
      /  \
    17    19
```

**Delete 25** (only a left child, Case 2b): `transplant(25, 18)` makes 18 the right child of 16. **Delete 5** (a leaf, Case 1): `transplant(5, null)` sets the left child of 16 to `null`. The tree is now:

```
     16
       \
        18
       /  \
     17    19
```

## BST performance analysis

Every operation (search, insert, delete, min, max, successor, predecessor) follows at most one root-to-leaf path, going down it (and, for successor and predecessor, possibly back up), so all run in $O(h)$ time where $h$ is the tree height. The bound is reached: an unsuccessful search that ends below a node of depth $h$ makes $h + 1$ comparisons.

The height depends on the insertion order:

| Scenario | Height $h$ | Operation time |
|----------|:----------:|:--------------:|
| Balanced tree ($n$ nodes) | $O(\log n)$ | $O(\log n)$ |
| Random insertion order (expected) | $O(\log n)$ | $O(\log n)$ |
| Sorted insertion order (worst case) | $n - 1$ | $O(n)$ |

By a random insertion order we mean that $n$ distinct values are inserted in an order chosen uniformly at random from all $n!$ possible orders. Under this assumption the expected height of the tree grows as $4.311 \ln n \approx 2.99 \log_2 n$, about three times the smallest possible height. This asymptotic result is due to Devroye (1986), and Reed (2003) refined it (both are listed in the bibliography); its proof is beyond the scope of this book. The average depth of a node, which is what a typical successful search pays, is smaller still: about $2 \ln n \approx 1.39 \log_2 n$, as the optional note below derives. For $n = 100{,}000$, for instance, the formula below gives an average depth of about 20.2, and random trees built by our implementation have heights of about 40, compared with the smallest possible height of 16. This means that on average, a plain BST performs well. However, the worst case is $O(n)$, which is no better than a linked list.

> **Optional: the average depth of a node in a random BST.** This derivation reuses the quicksort analysis of Chapter 5 and can be skipped. The conclusion to keep is that the average depth is about $2 \ln n \approx 1.39 \log_2 n$.
>
> Let $P(n)$ be the sum of the depths of all nodes of a BST built by inserting $n$ distinct values in random order. The first value inserted becomes the root, and since all orders are equally likely, it is the $k$-th smallest value with probability $1/n$ for each $k = 1, \ldots, n$. The $k - 1$ smaller values all go into the left subtree. They arrive in a uniformly random relative order, and each of them, after passing the root, is inserted into the left subtree exactly as if that subtree were a tree of its own. So the left subtree is a random BST with $k - 1$ nodes, and likewise the right subtree is a random BST with $n - k$ nodes. Every node other than the root is one level deeper in the whole tree than in its subtree, which adds $n - 1$ to the sum of depths. Hence, with $\mathbb{E}[P(0)] = 0$,
>
> $$\mathbb{E}[P(n)] = (n - 1) + \frac{1}{n}\sum_{k=1}^{n}\bigl(\mathbb{E}[P(k - 1)] + \mathbb{E}[P(n - k)]\bigr).$$
>
> Writing $j = k - 1$, this is exactly the recurrence for the expected number of comparisons of quicksort in Chapter 5, $\mathbb{E}[C(n)] = (n - 1) + \frac{1}{n}\sum_{j=0}^{n-1}\bigl(\mathbb{E}[C(j)] + \mathbb{E}[C(n - 1 - j)]\bigr)$, with the same starting values, so it has the same solution: $\mathbb{E}[P(n)] = 2(n + 1)H_n - 4n$. This is no coincidence. The root plays the role of the first pivot: inserting a value compares it with each of its proper ancestors, just as quicksort compares an element with the pivot of every subarray that contains it. Dividing by $n$, the expected average depth of a node is
>
> $$\frac{\mathbb{E}[P(n)]}{n} = 2\left(1 + \frac{1}{n}\right)H_n - 4,$$
>
> which grows as $2 \ln n \approx 1.39 \log_2 n$, because $H_n \approx \ln n$. A search for a node at depth $d$ makes $d + 1$ comparisons.

To guarantee $O(\log n)$ operations regardless of insertion order, we need **balanced binary search trees** — trees that automatically restructure themselves to maintain low height. AVL trees and red-black trees (Chapter 10) achieve this guarantee with a constant-factor overhead per operation.

### BST vs hash table

| Property | BST | Hash table |
|----------|:---:|:----------:|
| Search | $O(h)$ | $O(1)$ expected |
| Insert | $O(h)$ | $O(1)$ expected amortized |
| Delete | $O(h)$ | $O(1)$ expected |
| Min / Max | $O(h)$ | $O(n + m)$ |
| Successor / Predecessor | $O(h)$ | $O(n + m)$ |
| Sorted traversal | $O(n)$ | $O(m + n \log n)$ (sort first) |
| Range query $[a, b]$ | $O(h + k)$ | $O(n + m)$ |

Here $m$ is the number of buckets or slots of the hash table (Chapter 8), and $k$ is the number of values the range query reports. The order-based queries on a hash table have to scan the whole table, including its empty buckets or slots. The $O(h + k)$ range query for a BST is Exercise 9.5.

Hash tables are faster for pure lookup workloads, but BSTs support order-based operations that hash tables cannot efficiently provide. When you need sorted iteration, range queries, or finding the nearest key, a BST (especially a balanced one) is the right choice.

## Complexity summary

| Operation | Time (average) | Time (worst) | Extra space |
|-----------|:-:|:-:|:-:|
| Search | $O(\log n)$ | $O(n)$ | $O(1)$ |
| Insert | $O(\log n)$ | $O(n)$ | $O(1)$ |
| Delete | $O(\log n)$ | $O(n)$ | $O(1)$ |
| Min / Max | $O(\log n)$ | $O(n)$ | $O(1)$ |
| Successor / Predecessor | $O(\log n)$ | $O(n)$ | $O(1)$ |
| Inorder traversal | $O(n)$ | $O(n)$ | $O(h)$ |
| Space (tree itself) | — | — | $O(n)$ |

The "average" column is the expected time for a tree built by inserting distinct values in random order. It does not cover long sequences that interleave insertions and deletions, whose effect on the shape of the tree is much harder to analyze. The "worst" column covers sorted or adversarial insertion order, which produces a degenerate tree. The "extra space" column counts memory beyond the tree itself: all operations except the traversal are loops that use $O(1)$ extra space, while the recursive traversal needs $O(h)$ stack space.

## Summary

Trees are hierarchical data structures where each node has a value and links to its children. Binary trees restrict each node to at most two children, and support four standard traversals: inorder (left-root-right), preorder (root-left-right), postorder (left-right-root), and level-order (breadth-first). All traversals run in $O(n)$ time.

A **binary search tree** augments the binary tree with the BST property: left subtree values are less than the node's value, and right subtree values are greater. This enables $O(h)$ search, insert, delete, min, max, successor, and predecessor operations by following a single root-to-leaf path.

The critical limitation of a plain BST is that its height $h$ depends on insertion order. Random insertions yield an expected height of $O(\log n)$, but sorted insertions produce a degenerate tree of height $n - 1$, reducing all operations to linear time. In the next chapter, we study **balanced search trees** — AVL trees and red-black trees — that maintain $O(\log n)$ height through automatic rotations, guaranteeing efficient operations regardless of the input order.

## Exercises

**Exercise 9.1.** Given the preorder traversal `[8, 3, 1, 6, 4, 7, 10, 14, 13]` of a BST, reconstruct the tree and write out the inorder and postorder traversals. Verify that the inorder traversal is sorted.

**Exercise 9.2.** Write an iterative (non-recursive) inorder traversal using an explicit stack. Compare its space usage with the recursive version. Under what circumstances might the iterative version be preferable?

**Exercise 9.3.** Prove that `deleteNode` preserves the BST property in all cases. The text checked the property at the node that takes the deleted node's place; complete the argument for every other node, in particular for the ancestors of the deleted node and, in Case 3b, for the successor's former parent. (Hint: show that the inorder sequence after the deletion is the old sequence with the deleted value removed, and that a binary tree whose inorder sequence is strictly increasing is a BST.)

**Exercise 9.4.** Write a function `isBST(root)` that checks whether a given binary tree satisfies the BST property. Your solution should run in $O(n)$ time. Be careful with the common pitfall of only checking immediate children — for example, the tree with root 10, left child 5, and left child's right child 15 violates the BST property even though each parent-child relationship individually looks correct.

**Exercise 9.5.** Add a method `rangeQuery(low, high)` to `BinarySearchTree` that returns all values in the tree that fall within $[\texttt{low}, \texttt{high}]$, in sorted order. Your solution should run in $O(h + k)$ time where $k$ is the number of values in the range, not $O(n)$. (Hint: adapt the inorder traversal to skip subtrees that cannot contain values in the range.)
