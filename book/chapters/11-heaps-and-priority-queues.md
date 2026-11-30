# Heaps and Priority Queues

_In the previous two chapters we studied binary search trees and their balanced variants — structures that maintain a total ordering of their elements for efficient search, insertion, and deletion. In this chapter we turn to a different kind of tree-based structure: the **binary heap**. A heap does not maintain a full sorted order; instead, it maintains a weaker **heap property** that ensures the minimum (or maximum) element is always at the root. This partial ordering is cheaper to maintain and gives us an efficient implementation of the **priority queue** abstract data type — a collection where we can always extract the highest-priority element in $O(\log n)$ time, insert new elements in $O(\log n)$ time, and peek at the top element in $O(1)$ time._

## The priority queue abstraction

Many algorithms need a data structure that answers the question: _"What is the most urgent item?"_ Consider these examples:

- **Dijkstra's algorithm** (Chapter 13) repeatedly extracts the vertex with the smallest tentative distance.
- **Prim's algorithm** (Chapter 14) repeatedly extracts the lightest edge that connects the tree built so far to a new vertex.
- **Huffman coding** (Chapter 17) repeatedly extracts the two trees of lowest total frequency (at the start, these are single symbols).
- **Operating system schedulers** select the highest-priority process to run next.
- **Event-driven simulations** process events in chronological order.

In all these cases, the key operation is _extract the element with the highest priority_. A sorted array could answer this in $O(1)$ time (and, if the highest-priority element is kept at the end, also remove it in $O(1)$ time), but insertion would cost $O(n)$, because the elements after the insertion point must shift. An unsorted array allows $O(1)$ amortized insertion (Chapter 7) but $O(n)$ extraction, because finding the highest-priority element requires a scan. We want $O(\log n)$ for both — and that is exactly what a binary heap provides.

A **priority queue** supports the following operations:

| Operation | Description |
|-----------|-------------|
| `enqueue(value, priority)` | Insert a value with a given priority |
| `dequeue()` | Remove and return the highest-priority value |
| `peek()` | Return the highest-priority value without removing it |
| `changePriority(value, newPriority)` | Update the priority of an existing value |

Which element counts as the highest-priority one is a convention. Our `PriorityQueue` gives the highest priority to the smallest priority number, which makes it a **min-priority queue**: this is what Dijkstra's, Prim's, and Huffman's algorithms need. A max-priority queue is the mirror image.

The binary heap is the most common implementation of a priority queue, and the one we study in this chapter.

## Binary heaps

We met the binary heap briefly in Chapter 5, where heapsort kept a max-heap inside the array being sorted. Here we study it as a data structure in its own right. A **binary heap** is a complete binary tree stored in an array. It satisfies two properties:

1. **Shape property:** The tree is a _complete binary tree_ — every level is fully filled except possibly the last, which is filled from left to right. This guarantees that a heap of $n \geq 1$ elements has height $\lfloor \log_2 n \rfloor$: if the height is $H$, levels $0$ through $H - 1$ are full and hold $2^H - 1$ nodes, and level $H$ holds between $1$ and $2^H$ nodes, so $2^H \leq n \leq 2^{H+1} - 1$, which means $H = \lfloor \log_2 n \rfloor$.

2. **Heap property:** For every node $i$ (other than the root), the value at $i$'s parent is less than or equal to the value at $i$ (for a min-heap) or greater than or equal (for a max-heap).

The shape property means we can represent the tree as a flat array with no pointers. The heap property means the root always holds the minimum (or maximum) element: walking up from any node to the root, every step in a min-heap leads to a value that is less than or equal, so the root's value is less than or equal to every value in the tree.

### Array representation

Because the tree is complete, we can map between tree positions and array indices using simple arithmetic. For a node at index $i$ (using 0-based indexing):

$$\text{parent}(i) = \left\lfloor \frac{i - 1}{2} \right\rfloor$$

$$\text{left}(i) = 2i + 1$$

$$\text{right}(i) = 2i + 2$$

For example, the min-heap containing the values 1, 3, 5, 7, 4, 8, 6 is stored as:

```
Array:   [1, 3, 5, 7, 4, 8, 6]
Index:    0  1  2  3  4  5  6

Tree view:
            1          (index 0)
          /   \
        3       5      (indices 1, 2)
       / \     / \
      7   4   8   6    (indices 3, 4, 5, 6)
```

Node 1 (at index 0) is the root. Its children are at indices 1 and 2. Node 3 (index 1) has children at indices 3 and 4. No pointers are needed — the parent-child relationships are computed from the index.

Why do these formulas hold? The array lists the nodes level by level, and each level from left to right (level $d$ is the set of nodes at depth $d$, as in Chapter 9). Levels $0$ through $d - 1$ are full and hold $1 + 2 + \cdots + 2^{d-1} = 2^d - 1$ nodes, so level $d$ starts at index $2^d - 1$. Suppose the node at index $i$ is node number $k$ of level $d$, counting from $0$, so that $i = 2^d - 1 + k$, and suppose it has children. Because the levels are filled from the left, each of the $k$ nodes to its left then has two children, and these $2k$ children come first on level $d + 1$. So the left child of node $i$ is node number $2k$ of level $d + 1$, at index $2^{d+1} - 1 + 2k = 2(2^d - 1 + k) + 1 = 2i + 1$, and the right child follows at $2i + 2$. The parent formula undoes both: $\lfloor (2i + 1 - 1)/2 \rfloor = i$ and $\lfloor (2i + 2 - 1)/2 \rfloor = \lfloor i + 1/2 \rfloor = i$. The same counting tells us on which level a node lies: level $d$ occupies indices $2^d - 1$ through $2^{d+1} - 2$, that is, the indices with $2^d \leq i + 1 < 2^{d+1}$, so the node at index $i$ has depth $\lfloor \log_2 (i + 1) \rfloor$.

In TypeScript:

```typescript
function parentIndex(i: number): number {
  return Math.floor((i - 1) / 2);
}

function leftIndex(i: number): number {
  return 2 * i + 1;
}

function rightIndex(i: number): number {
  return 2 * i + 2;
}
```

### The heap class

Our `BinaryHeap<T>` class stores elements in a flat array and accepts a comparator function to define the ordering. By default it uses ascending numeric comparison, producing a min-heap. Passing `(a, b) => b - a` produces a max-heap. In terms of the comparator, the heap property says that `compare(parentValue, childValue) <= 0` for every parent-child pair. For the rest of the chapter we describe a min-heap of numbers, where this reads "parent $\leq$ child"; for a max-heap, read "larger" for "smaller".

The default comparator only makes sense for numbers. For any other element type, a comparator must be passed: because of the `as` cast in the constructor, the compiler does not report a missing one. For strings or plain objects the subtraction then yields `NaN`, which no comparison treats as "less", so the heap silently never reorders anything.

```typescript
export class BinaryHeap<T> {
  private data: T[] = [];
  private readonly compare: Comparator<T>;

  constructor(comparator?: Comparator<T>) {
    this.compare = (comparator ?? numberComparator) as Comparator<T>;
  }

  get size(): number {
    return this.data.length;
  }

  get isEmpty(): boolean {
    return this.data.length === 0;
  }

  peek(): T | undefined {
    return this.data[0];
  }
  // ...
}
```

The `peek` operation simply returns the root element at index 0 in $O(1)$ time. For an empty heap, reading index 0 of the empty array gives `undefined`.

## Heap operations

### Sift-up (swim)

When we insert a new element at the end of the array, it may violate the heap property by being smaller than its parent (in a min-heap). **Sift-up** fixes this by repeatedly swapping the element with its parent until the heap property is restored or the element reaches the root.

```
Insert 2 into [1, 3, 5, 7, 4, 8, 6]:

Step 0: [1, 3, 5, 7, 4, 8, 6, 2]    ← 2 appended at index 7
                                        index = 7, parent = 3 holds 7
                                        2 < 7, so swap

Step 1: [1, 3, 5, 2, 4, 8, 6, 7]    ← 2 now at index 3
                                        index = 3, parent = 1 holds 3
                                        2 < 3, so swap

Step 2: [1, 2, 5, 3, 4, 8, 6, 7]    ← 2 now at index 1
                                        index = 1, parent = 0 holds 1
                                        2 > 1, stop
```

The resulting heap as a tree:

```
            1
          /   \
        2       5
       / \     / \
      3   4   8   6
     /
    7
```

The implementation:

```typescript
private siftUp(index: number): void {
  while (index > 0) {
    const parent = parentIndex(index);
    if (this.compare(this.data[index]!, this.data[parent]!) < 0) {
      this.swap(index, parent);
      index = parent;
    } else {
      break;
    }
  }
}
```

**Why sift-up restores the heap property.** In a heap, the values along any path down from the root never decrease. Sift-up touches only the path from the root to the new element $x$, and on that path it does what one pass of insertion sort (Chapter 4) does: $x$ moves up past the values larger than it, each of which moves one step down, so the path is in order again. Every other parent-child pair either lies entirely off the path, and is unchanged, or has its parent on the path and its child off it. Such a parent now holds its old value, its own parent's old value, or $x$, all no larger than the value it held before, while the child keeps its value; so this pair stays in order too.

**Cost.** Each swap moves the element one level up, so a sift-up that starts at index $i$ makes at most $\lfloor \log_2 (i + 1) \rfloor$ swaps (the depth of $i$) and at most one comparison more than it swaps. Since no node is deeper than the height $\lfloor \log_2 n \rfloor$, sift-up takes $O(\log n)$ time.

### Sift-down (sink)

When we remove the root, we replace it with the last element in the array. This element is likely too large for the root position. **Sift-down** fixes this by repeatedly swapping the element with its smaller child (in a min-heap) until the heap property is restored or the element reaches a leaf.

```
Extract min from [1, 2, 5, 3, 4, 8, 6, 7]:

Step 0: Remove root (1), move last element (7) to root:
        [7, 2, 5, 3, 4, 8, 6]                  n = 7

Step 1: index = 0. Children: 2 at left = 1, 5 at right = 2.
        Smallest of 7, 2, 5 is 2, so best = 1. Swap.
        [2, 7, 5, 3, 4, 8, 6]

Step 2: index = 1. Children: 3 at left = 3, 4 at right = 4.
        Smallest of 7, 3, 4 is 3, so best = 3. Swap.
        [2, 3, 5, 7, 4, 8, 6]

Step 3: index = 3. left = 7 is not less than n = 7, so there
        are no children and best = index. Stop.
```

The resulting heap as a tree:

```
            2
          /   \
        3       5
       / \     / \
      7   4   8   6
```

The implementation:

```typescript
private siftDown(index: number): void {
  const n = this.data.length;
  while (true) {
    let best = index;
    const left = leftIndex(index);
    const right = rightIndex(index);

    if (left < n && this.compare(this.data[left]!, this.data[best]!) < 0) {
      best = left;
    }
    if (right < n && this.compare(this.data[right]!, this.data[best]!) < 0) {
      best = right;
    }
    if (best === index) break;
    this.swap(index, best);
    index = best;
  }
}
```

The variable `best` ends up as the index of the smallest of the (up to three) values at `index`, `left`, and `right`. On ties it keeps the earlier candidate, so an element is never swapped with a child that is merely equal to it.

**Why sift-down restores the heap property.** `siftDown` is the min-heap counterpart of `heapify` from Chapter 5, written as a loop instead of a recursion (`best` plays the role of `indexOfMaximum`, with the comparison reversed). It relies on the same precondition: the two subtrees below `index` are heaps, so only the value at `index` may be out of place. In extraction this holds, because nothing but the root has changed. If the value at `index` is no larger than its children, the subtree rooted at `index` is a heap, and the loop stops. Otherwise the smallest of the three values, call it $m$, moves up to `index`. There it is no larger than anything below it: each subtree held only values at least $m$, because it was a heap whose root was at least $m$, and the only value that enters a subtree is the one $m$ swapped with, which is larger than $m$. The subtree on the other side is untouched, and the subtree rooted at `best` is in the situation we started with, one level lower: its two subtrees are heaps, and only its root may be out of place. The next iteration deals with it.

**Cost.** Each swap moves the element one level down, so a sift-down that starts at a node makes at most as many swaps as the node's height (the number of edges on the longest path from it down to a leaf, Chapter 9), and at most $\lfloor \log_2 n \rfloor$. Each loop iteration makes at most two comparisons, and there is one iteration more than there are swaps, so sift-down takes $O(\log n)$ time.

### Insert

Insertion appends the new element to the end of the array (maintaining the shape property) and then sifts up to restore the heap property:

```typescript
insert(value: T): void {
  this.data.push(value);
  this.siftUp(this.data.length - 1);
}
```

Time: $O(\log n)$ amortized. The `push` is $O(1)$ amortized (Chapter 7), and sift-up traverses at most $\lfloor \log_2 n \rfloor$ levels, where $n$ counts the new element.

### Extract

Extraction removes the root (the minimum element in a min-heap), replaces it with the last element, and sifts down:

```typescript
extract(): T | undefined {
  if (this.data.length === 0) return undefined;
  if (this.data.length === 1) return this.data.pop()!;

  const root = this.data[0]!;
  this.data[0] = this.data.pop()!;
  this.siftDown(0);
  return root;
}
```

The `pop` removes the last element and returns it, and writing it to index 0 overwrites the root. A heap with a single element needs its own case: there the root is the last element, so popping it and writing it back to index 0 would leave it in the heap.

Time: $O(\log n)$. Moving the last element to the root is $O(1)$, and sift-down traverses at most $\lfloor \log_2 n \rfloor$ levels.

### Decrease-key

The **decrease-key** operation replaces the element at a given index with a value of higher or equal priority, which in a min-heap means a smaller or equal value (hence the name; for a max-heap the same operation is called increase-key), and sifts up to restore order. The classic formulations of Dijkstra's and Prim's algorithms use it when they find a shorter path or a lighter edge to a vertex and need to lower its tentative distance or cost.

```typescript
decreaseKey(index: number, newValue: T): void {
  if (index < 0 || index >= this.data.length) {
    throw new RangeError(
      `Index ${index} out of bounds [0, ${this.data.length})`
    );
  }
  if (this.compare(newValue, this.data[index]!) > 0) {
    throw new Error('New value has lower priority than the current value');
  }
  this.data[index] = newValue;
  this.siftUp(index);
}
```

The first check rejects an index outside the heap. The second rejects a new value of lower priority, because such an element might have to move _down_, which sift-up cannot do. Otherwise sift-up works exactly as after an insertion: the values on the path from the root to `index` were in order before the change, and the children of `index` were no smaller than its old value, so they are no smaller than the new one.

Time: $O(\log n)$, since sift-up traverses at most the height of the tree.

Note that decrease-key requires knowing the index of the element to update, and that index changes with every swap. In practice, algorithms that use decrease-key maintain a separate map from elements to their heap indices, updating it during every swap. Our `BinaryHeap` keeps no such map, and its swaps are private, so a caller can only find the index by a linear search such as `toArray().indexOf(value)`, which takes $O(n)$ time. The graph algorithms of Chapters 13 and 14 therefore do without decrease-key, as we explain in the section on the priority queue interface below.

## Building a heap in $O(n)$

The naive approach to building a heap from $n$ elements is to insert them one at a time: $n$ insertions at $O(\log n)$ each, for $O(n \log n)$ total. But we can do better.

**Floyd's build-heap algorithm** (1964) starts with the elements in arbitrary order and applies sift-down to every non-leaf node, from the last one back to the root. It is the `buildHeap` procedure that Chapter 5 uses in heapsort, with `siftDown` in place of `heapify`:

```typescript
static from<T>(elements: T[], comparator?: Comparator<T>): BinaryHeap<T> {
  const heap = new BinaryHeap<T>(comparator);
  heap.data = elements.slice();
  heap.buildHeap();
  return heap;
}

// ... the public methods and the other private helpers

private buildHeap(): void {
  for (let i = parentIndex(this.data.length - 1); i >= 0; i--) {
    this.siftDown(i);
  }
}
```

`BinaryHeap.from` copies the input, so the caller's array is left unchanged. The loop starts at `parentIndex(n - 1)`, the parent of the last element. A node $i$ has a child exactly when its left child index $2i + 1$ is at most $n - 1$, that is, when $i \leq \lfloor (n - 2)/2 \rfloor = \text{parent}(n - 1)$. So the loop starts at the last node that has a child; all later nodes are leaves, where sift-down would do nothing. (Chapter 5's `buildHeap` starts at $\lfloor (n + 1)/2 \rfloor - 1$, which for odd $n$ is one leaf further right; both are correct.) For $n \leq 1$ there is nothing to do, and indeed the start index, `parentIndex(-1)` or `parentIndex(0)`, is $-1$ (`Math.floor` rounds $-0.5$ down to $-1$), so the loop body never runs.

The bottom-up order is what makes the algorithm correct, as Chapter 5 explains: when the loop reaches node $i$, every node below $i$ has a larger index and has already been processed, so both subtrees of $i$ are heaps, which is exactly the precondition of sift-down. Chapter 5 also traces the procedure on an example (for a max-heap); Exercise 11.2 asks you to trace it for a min-heap.

### Why is this $O(n)$?

The key insight is that most nodes are near the bottom of the tree, where sift-down is cheap. The naive bound, about $n/2$ sift-downs at $O(\log n)$ each, is correct but not tight, because it charges every node as if it could sink from the root to the bottom. Chapter 5 sketched a sharper count by grouping the nodes by height, quoting the number of nodes of each height and the value of the series $\sum_h h/2^h$ without proof. Here we carry out the argument in full. We group the nodes by level instead, which makes the size of each group easy to bound.

Let $H = \lfloor \log_2 n \rfloor$ be the height of the heap, and consider a node on level $d$. Each swap of its sift-down moves the element one level down, and there is no level below $H$, so the sift-down makes at most $H - d$ swaps. Every level $d < H$ is full and holds $2^d$ nodes. The nodes on level $H$ are leaves and are never sifted, so only levels $0$ through $H - 1$ contribute, and the total number of swaps is at most

$$\sum_{d=0}^{H-1} 2^d \, (H - d).$$

We substitute $j = H - d$, the number of levels below level $d$. As $d$ runs from $0$ to $H - 1$, $j$ runs from $H$ down to $1$, and $2^d = 2^{H-j}$:

$$\sum_{d=0}^{H-1} 2^d \, (H - d) = \sum_{j=1}^{H} 2^{H-j} \, j = 2^H \sum_{j=1}^{H} \frac{j}{2^j}.$$

A node $j$ levels above the bottom level may cost $j$ swaps, but the number of such nodes, $2^{H-j}$, halves with every level we go up, and halving wins over the linear growth of $j$. To evaluate $S = \sum_{j=1}^{H} j/2^j$, we subtract half of it from itself. We write $S/2 = \sum_{j=1}^{H} j/2^{j+1}$ with the index shifted by one, as $\sum_{j=2}^{H+1} (j-1)/2^j$, and subtract term by term:

$$S - \frac{S}{2} = \sum_{j=1}^{H} \frac{j}{2^j} - \sum_{j=2}^{H+1} \frac{j - 1}{2^j} = \frac{1}{2} + \sum_{j=2}^{H} \frac{1}{2^j} - \frac{H}{2^{H+1}} = \sum_{j=1}^{H} \frac{1}{2^j} - \frac{H}{2^{H+1}}.$$

Here the $j = 1$ term, $1/2$, occurs only in the first sum; for $2 \leq j \leq H$ the two terms with denominator $2^j$ differ by exactly $1/2^j$; and the $j = H + 1$ term, $H/2^{H+1}$, occurs only in the second sum. What remains is a geometric series, $\sum_{j=1}^{H} 1/2^j = 1 - 1/2^H$, so

$$\frac{S}{2} = 1 - \frac{1}{2^H} - \frac{H}{2^{H+1}}, \qquad S = 2 - \frac{H + 2}{2^H} < 2.$$

As $H$ grows, $S$ approaches $2$: this is the value of the series $\sum_{h=0}^{\infty} h/2^h$ that Chapter 5 used. Finally, $2^H \leq n$, because $H = \lfloor \log_2 n \rfloor \leq \log_2 n$. Putting everything together,

$$\text{number of swaps} \leq 2^H \cdot S < 2^H \cdot 2 \leq 2n.$$

So build-heap makes fewer than $2n$ swaps in total. Each of its $\lfloor n/2 \rfloor$ calls to `siftDown` runs one loop iteration more than it swaps, with at most two comparisons per iteration, so build-heap makes fewer than $2(n/2 + 2n) = 5n$ comparisons and runs in $O(n)$ time. Up to the constant factor this is tight: each of those $\lfloor n/2 \rfloor$ calls starts at a node with a child and makes at least one comparison, so the running time is $\Theta(n)$.

This is a remarkable result: building a heap is **linear**, not $O(n \log n)$. The intuition is that the expensive sift-downs (for nodes near the root) apply to very few nodes, while the cheap sift-downs (for nodes near the bottom) apply to many.

### Why not sift-up?

Building the heap by $n$ insertions, each followed by a sift-up, takes $\Theta(n \log n)$ time in the worst case. The cost of a sift-up is bounded by the _depth_ of the node where it starts, not by its height, and in a complete tree most nodes are deep. The last $\lceil n/2 \rceil$ positions, $i = \lfloor n/2 \rfloor, \ldots, n - 1$, have $i + 1 > n/2$, so they lie at depth $\lfloor \log_2 (i + 1) \rfloor \geq \lfloor \log_2 n \rfloor - 1$. If the input is in strictly decreasing order, every new element is smaller than all elements already in the heap and rises all the way to the root, so these positions alone account for at least $\lceil n/2 \rceil \, (\lfloor \log_2 n \rfloor - 1) = \Omega(n \log n)$ swaps. Since no element makes more than $\lfloor \log_2 n \rfloor$ swaps, the total is also $O(n \log n)$.

Sift-down turns this picture around. Its cost is bounded by the height of the node, and the many nodes near the bottom have small height: the last $\lceil n/2 \rceil$ positions are leaves and need no work at all.

## The priority queue interface

Our `PriorityQueue<T>` class wraps a `BinaryHeap` to provide a cleaner interface for the common case where each value has an associated numeric priority:

```typescript
export interface PQEntry<T> {
  value: T;
  priority: number;
}

/** Orders entries by ascending priority: lower numbers are dequeued first. */
function byPriority<T>(a: PQEntry<T>, b: PQEntry<T>): number {
  return a.priority - b.priority;
}

export class PriorityQueue<T> {
  private heap: BinaryHeap<PQEntry<T>>;

  constructor() {
    this.heap = new BinaryHeap<PQEntry<T>>(byPriority);
  }

  // ... size and isEmpty, which return those of the heap

  enqueue(value: T, priority: number): void {
    this.heap.insert({ value, priority });
  }

  dequeue(): T | undefined {
    const entry = this.heap.extract();
    return entry?.value;
  }

  peek(): T | undefined {
    return this.heap.peek()?.value;
  }

  changePriority(value: T, newPriority: number): boolean {
    const arr = this.heap.toArray();
    const idx = arr.findIndex((e) => Object.is(e.value, value));
    if (idx === -1) return false;

    arr[idx] = { value, priority: newPriority };
    this.heap = BinaryHeap.from(arr, byPriority);
    return true;
  }

  // ... toArray, which returns the entries in heap (array) order
}
```

Lower numeric priority values are dequeued first. To create a max-priority queue, negate the priorities when enqueuing (and when calling `changePriority`).

Entries with equal priority come out in no particular order. If we enqueue `'a'`, `'b'`, and `'c'`, all with priority 1, they are dequeued as `'a'`, `'c'`, `'b'`: when `'a'` is removed, `'c'` moves from the end of the array to the root, and sift-down leaves it there because its child `'b'` is not strictly smaller. A binary heap is not stable, for the same reason that heapsort is not (Chapter 5). When first-in, first-out order among equal priorities matters, as it often does in simulations, we can use a `BinaryHeap` directly, give each entry an increasing sequence number, and let the comparator compare sequence numbers when the priorities are equal.

The `changePriority` method finds the entry by value identity (`Object.is`), replaces it with a new entry, and rebuilds the heap with `BinaryHeap.from`. If the same value has been enqueued more than once, only the first matching entry in the heap's array changes. Rebuilding is simpler than working out whether the entry must move up or down, and it costs no more asymptotically: the linear scan alone takes $O(n)$ time, and copying the array and rebuilding it with Floyd's algorithm take $O(n)$ more.

An algorithm that changes priorities often cannot afford $O(n)$ per change. Our implementations in Chapters 13 and 14 avoid changing priorities altogether. Dijkstra's algorithm in Chapter 13 enqueues a vertex again each time it finds a shorter path to it, and Prim's algorithm in Chapter 14 enqueues every edge that leaves the tree built so far; when an entry for a vertex that has already been processed comes out of the queue, it is simply skipped. The queue may then hold more entries than there are vertices, up to one per edge, but each operation still takes time logarithmic in the number of entries. The alternative, a true $O(\log n)$ decrease-key, would need a map from values to their current heap indices, updated on every swap, which our `BinaryHeap` does not maintain.

## Min-heap vs. max-heap

Our implementation uses the comparator pattern to support both min-heaps and max-heaps without separate classes:

```typescript
// Min-heap (default): smallest element at root
const minHeap = new BinaryHeap<number>();

// Max-heap: largest element at root
const maxHeap = new BinaryHeap<number>((a, b) => b - a);
```

The only difference is the comparator. When `compare(a, b) < 0`, element `a` has higher priority: it may sit above `b` in the tree, but never below it on a path from the root. For a min-heap, we want the smallest element at the root, so `compare(a, b) = a - b` makes smaller values "win." For a max-heap, `compare(a, b) = b - a` reverses the ordering.

This is the same pattern used by `Array.prototype.sort` in JavaScript and by the `Comparator<T>` type used throughout this book.

## Applications

### Heap sort

We saw heap sort in Chapter 5: build a max-heap from the input, then repeatedly extract the maximum and place it at the end of the array. Chapter 5's `heapSort` does not use the `BinaryHeap` class: it keeps the heap inside the input array, with its own `heapify` (a recursive max-heap version of `siftDown`) and `buildHeap`, and that is what lets it achieve $O(n \log n)$ worst-case time with $O(1)$ extra space. Sorting with a `BinaryHeap` instead, by building it with `BinaryHeap.from` and extracting $n$ times, also takes $O(n \log n)$ time, but needs $O(n)$ extra space for the heap's own array.

### Running median

Given a stream of numbers, maintain the median at all times. Use two heaps:

- A **max-heap** for the lower half of the numbers.
- A **min-heap** for the upper half.

When a new number arrives, insert it into the appropriate heap and rebalance so the heaps differ in size by at most 1. The median is the root of the larger heap (or the average of both roots if they are equal in size). Each insertion takes $O(\log n)$.

### Event-driven simulation

Model a system as a series of events, each with a timestamp. Store events in a min-heap ordered by time. At each step, extract the earliest event, process it (which may generate new events), and insert any new events. The heap ensures events are always processed in chronological order.

### $k$ smallest / largest elements

To find the $k$ smallest elements in an unsorted array of $n$ elements:

1. Build a min-heap in $O(n)$.
2. Extract $k$ times for a total of $O(k \log n)$.

The total is $O(n + k \log n)$. If $k \ll n$, this is much faster than sorting the entire array.

Alternatively, maintain a max-heap of size $k$. Insert the first $k$ elements into it, then scan the rest of the array; whenever an element is smaller than the heap's maximum, extract the max and insert the new element. The heap always holds the $k$ smallest elements seen so far, so at the end it holds the $k$ smallest elements of the array. This uses $O(k)$ space and $O(n \log k)$ time, and it also works on a stream whose elements cannot all be kept in memory.

## Complexity summary

| Operation | Time | Space |
|-----------|------|-------|
| `peek` | $O(1)$ | $O(1)$ |
| `insert` | $O(\log n)$ amortized | $O(1)$ amortized |
| `extract` | $O(\log n)$ | $O(1)$ |
| `decreaseKey` | $O(\log n)$ | $O(1)$ |
| `BinaryHeap.from` (build-heap) | $O(n)$ | $O(n)$ for copy |
| `size` / `isEmpty` | $O(1)$ | $O(1)$ |

The bounds for `insert` are amortized because `push` occasionally has to grow the array (Chapter 7); the same can apply to the `pop` in `extract` if the JavaScript engine shrinks the array. Apart from that, the bounds are worst case. The `PriorityQueue` methods cost the same as the heap methods they call: `enqueue` $O(\log n)$ amortized, `dequeue` $O(\log n)$, and `peek` $O(1)$, while `changePriority` takes $O(n)$ time and $O(n)$ extra space for the copied array.

The space for the entire heap is $O(n)$, since it is stored as a contiguous array.

Compared to balanced BSTs, heaps trade away sorted-order iteration and efficient search ($O(n)$ to find an arbitrary element) in exchange for simpler implementation, better constant factors, and array storage without pointers, which is more compact and more cache-friendly than a linked tree (though less so than a sequential scan, as Chapter 5 noted for heapsort). If you only need insert and extract-min, a heap is the right choice.

## Summary

A **binary heap** is a complete binary tree stored in an array that maintains the heap property: no child has higher priority than its parent. This partial ordering — weaker than a sorted order — is cheaper to maintain and provides $O(\log n)$ insertion and extraction of the highest-priority element, with $O(1)$ peek.

The two fundamental operations are **sift-up** (restore order after insertion at the bottom) and **sift-down** (restore order after removal from the root). Floyd's **build-heap** algorithm constructs a heap from an arbitrary array in $O(n)$ time — a result that follows from the observation that most nodes in a complete tree are near the bottom where sift-down is cheap.

The **priority queue** abstraction — enqueue with a priority, dequeue the highest-priority element — is directly implemented by a binary heap and is central to many graph algorithms (Dijkstra, Prim, Huffman). In the next chapters, we will put priority queues to work: Chapter 12 introduces graphs and graph traversal, and Chapter 13 uses priority queues as the backbone of Dijkstra's shortest-path algorithm.

## Exercises

**Exercise 11.1.** Starting from an empty min-heap, insert the values 15, 10, 20, 8, 25, 12, 5, 18 one at a time. After each insertion, draw the heap as both a tree and an array. Verify the heap property holds at every step.

**Exercise 11.2.** Use Floyd's build-heap algorithm to construct a min-heap from the array $[16, 14, 10, 8, 7, 9, 3, 2, 4, 1]$. Show the array after processing each non-leaf node (from right to left). How many total swaps are performed? Compare this with the number of swaps that would result from inserting the elements one by one.

**Exercise 11.3.** Prove that the number of leaves in a complete binary tree stored in an array of length $n$ is $\lceil n/2 \rceil$. (Hint: for $n \geq 2$, the last non-leaf node is at index $\text{parent}(n - 1) = \lfloor (n-2)/2 \rfloor$.)

**Exercise 11.4.** Design a data structure that supports `insert`, `extractMin`, and `extractMax` in $O(\log n)$ time, and `findMin` and `findMax` in $O(1)$ time. (Hint: maintain both a min-heap and a max-heap over the same elements, with cross-references between corresponding entries. When one heap gives up an element, the other must delete its copy at a known index: move the last element of that heap into the position, then sift it up or down.)

**Exercise 11.5.** Implement a _running median_ data structure that supports `insert(x)` in $O(\log n)$ and `median()` in $O(1)$. Use two heaps: a max-heap for the lower half and a min-heap for the upper half. Write tests that insert a stream of 1000 random numbers and verify the median is correct after each insertion by comparing with a sorted-array baseline.
